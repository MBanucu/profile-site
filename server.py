#!/usr/bin/env python3
"""Static file server for Michael's profile site with proper cache headers
and a self-hosted, cookie-free traffic counter.

- HTML: Cache-Control: no-cache with ETag/Last-Modified, so browsers always
  revalidate and unchanged pages answer 304.
- Versioned assets (?v=... in the query, stamped at deploy time from a
  content hash): cached for a year, immutable.
- Everything else: short cache with revalidation.
- Traffic counter: app.js posts one beacon per rendered page view to
  /api/hit. Only aggregate counters are stored, in a SQLite database in
  ~/phone-web-data (outside the served directory, so it is neither synced
  by deploy.sh nor downloadable through Funnel). No cookies, no raw IP
  addresses, no full user-agent strings: daily unique visitors are counted
  through an HMAC hash whose salt rotates daily and is then discarded.
  /api/stats/public returns the totals shown in the page footer;
  /api/stats/private returns the detailed aggregates and needs the bearer
  token from ~/phone-web-data/stats-token.
Serves the directory it is started in (~/phone-web) on 127.0.0.1:18080.
"""
import hashlib
import hmac
import ipaddress
import json
import os
import re
import secrets
import sqlite3
import sys
import threading
import time
from contextlib import closing
from datetime import date, timedelta
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, urlsplit

VERSIONED = "public, max-age=31536000, immutable"
HTML = "no-cache"
OTHER = "public, max-age=3600, must-revalidate"
REDIRECTS = {
    "/herdr/accessible-terminal.html": "/projects/herdr-rtui/accessible-terminal.html",
}

DATA_DIR = os.environ.get(
    "PHONE_WEB_DATA_DIR", os.path.expanduser("~/phone-web-data"))
DB_PATH = os.path.join(DATA_DIR, "stats.db")
TOKEN_PATH = os.path.join(DATA_DIR, "stats-token")
SALT_PATH = os.path.join(DATA_DIR, "daily-salt")

BOT_RE = re.compile(
    r"bot|crawl|spider|slurp|headless|lighthouse|pingdom|uptime|monitor|"
    r"curl|wget|python-requests|python-urllib|go-http-client|okhttp|"
    r"facebookexternalhit|preview|scrapy|httpclient", re.I)
PATH_RE = re.compile(r"^/[A-Za-z0-9/_.\-]+\.html$")
HOST_RE = re.compile(r"^[a-z0-9.\-]{1,80}$")
REF_RE = re.compile(r"^[a-z0-9_\-]{1,32}$")
SOURCE_HOSTS = [
    ("linkedin.com", "linkedin"),
    ("github.com", "github"),
    ("google.", "google"),
    ("stepstone.de", "stepstone"),
    ("instaffo.com", "instaffo"),
    ("xing.com", "xing"),
    ("duckduckgo.com", "duckduckgo"),
    ("bing.com", "bing"),
]

_lock = threading.RLock()
_rate = {}          # visitor hash -> [window_start, hits]
_pdf_seen = {}      # (visitor hash, file, hour) -> True


def _connect():
    os.makedirs(DATA_DIR, exist_ok=True)
    db = sqlite3.connect(DB_PATH, timeout=5)
    db.execute("PRAGMA journal_mode=WAL")
    db.executescript(
        """
        CREATE TABLE IF NOT EXISTS daily(
            day TEXT PRIMARY KEY, pageviews INTEGER NOT NULL DEFAULT 0,
            visits INTEGER NOT NULL DEFAULT 0,
            uniques INTEGER NOT NULL DEFAULT 0);
        CREATE TABLE IF NOT EXISTS daily_page(
            day TEXT NOT NULL, path TEXT NOT NULL,
            pageviews INTEGER NOT NULL DEFAULT 0,
            PRIMARY KEY(day, path));
        CREATE TABLE IF NOT EXISTS daily_source(
            day TEXT NOT NULL, source TEXT NOT NULL,
            visits INTEGER NOT NULL DEFAULT 0,
            PRIMARY KEY(day, source));
        CREATE TABLE IF NOT EXISTS daily_lang(
            day TEXT NOT NULL, lang TEXT NOT NULL,
            pageviews INTEGER NOT NULL DEFAULT 0,
            PRIMARY KEY(day, lang));
        CREATE TABLE IF NOT EXISTS daily_pdf(
            day TEXT NOT NULL, file TEXT NOT NULL,
            downloads INTEGER NOT NULL DEFAULT 0,
            PRIMARY KEY(day, file));
        CREATE TABLE IF NOT EXISTS seen_hash(
            day TEXT NOT NULL, hash TEXT NOT NULL,
            PRIMARY KEY(day, hash));
        """)
    return db


def _token():
    os.makedirs(DATA_DIR, exist_ok=True)
    try:
        with open(TOKEN_PATH) as f:
            token = f.read().strip()
        if token:
            return token
    except OSError:
        pass
    token = secrets.token_urlsafe(32)
    fd = os.open(TOKEN_PATH, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w") as f:
        f.write(token + "\n")
    return token


def _daily_salt(today):
    """Salt for today's unique-visitor hashes; rotated and discarded daily."""
    try:
        with open(SALT_PATH) as f:
            day, _, salt = f.read().strip().partition(" ")
        if day == today and salt:
            return salt
    except OSError:
        pass
    salt = secrets.token_hex(32)
    fd = os.open(SALT_PATH, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w") as f:
        f.write("%s %s\n" % (today, salt))
    return salt


def _coarse_ua(ua):
    ua = ua or ""
    browser = ("Firefox" if "Firefox" in ua else
               "Edge" if "Edg/" in ua else
               "Chrome" if "Chrome" in ua or "Chromium" in ua else
               "Safari" if "Safari" in ua else "other")
    system = ("Android" if "Android" in ua else
              "iOS" if "iPhone" in ua or "iPad" in ua else
              "Windows" if "Windows" in ua else
              "macOS" if "Macintosh" in ua else
              "Linux" if "Linux" in ua else "other")
    return browser + "/" + system


class Handler(SimpleHTTPRequestHandler):
    server_version = "PhoneWeb/1.0"

    # -- static files ----------------------------------------------------
    def _target(self):
        parts = urlsplit(self.path)
        path = self.translate_path(parts.path)
        if os.path.isdir(path):
            path = os.path.join(path, "index.html")
        return parts, path

    def _etag(self, path, st):
        return '"%x-%x"' % (st.st_mtime_ns, st.st_size)

    def _cache_control(self, parts, path):
        if path.endswith((".html", ".htm")):
            return HTML
        if "v" in parse_qs(parts.query):
            return VERSIONED
        return OTHER

    def send_head(self):
        parts, path = self._target()
        if parts.path in REDIRECTS:
            target = REDIRECTS[parts.path]
            if parts.query:
                target += "?" + parts.query
            self.send_response(301)
            self.send_header("Location", target)
            self.send_header("Cache-Control", "public, max-age=86400")
            self.send_header("Content-Length", "0")
            self.end_headers()
            return None
        if not os.path.isfile(path):
            return super().send_head()
        st = os.stat(path)
        etag = self._etag(path, st)
        inm = self.headers.get("If-None-Match")
        ims = self.headers.get("If-Modified-Since")
        if inm and etag in [t.strip() for t in inm.split(",")]:
            self.send_response(304)
            self.send_header("ETag", etag)
            self.send_header("Cache-Control", self._cache_control(parts, path))
            self.end_headers()
            return None
        if ims and not inm:
            try:
                from email.utils import parsedate_to_datetime
                if int(st.st_mtime) <= int(parsedate_to_datetime(ims).timestamp()):
                    self.send_response(304)
                    self.send_header("ETag", etag)
                    self.send_header("Cache-Control",
                                     self._cache_control(parts, path))
                    self.end_headers()
                    return None
            except Exception:
                pass
        if (self.command == "GET" and parts.path.startswith("/docs/")
                and parts.path.endswith(".pdf")):
            self._count_pdf(parts.path)
        f = open(path, "rb")
        self.send_response(200)
        self.send_header("Content-Type", self.guess_type(path))
        self.send_header("Content-Length", str(st.st_size))
        self.send_header("Last-Modified", self.date_time_string(st.st_mtime))
        self.send_header("ETag", etag)
        self.send_header("Cache-Control", self._cache_control(parts, path))
        self.end_headers()
        return f

    # -- traffic counter -------------------------------------------------
    def _client_ip(self):
        # The server only listens on localhost; the one proxy in front of
        # it is Tailscale Funnel, which passes the visitor address in
        # X-Forwarded-For. Trusting it is safe here because nothing else
        # can reach this port.
        forwarded = self.headers.get("X-Forwarded-For", "")
        candidate = forwarded.split(",")[0].strip() or self.client_address[0]
        try:
            return str(ipaddress.ip_address(candidate))
        except ValueError:
            return self.client_address[0]

    def _visitor_hash(self, today):
        salt = _daily_salt(today)
        material = self._client_ip() + "|" + _coarse_ua(
            self.headers.get("User-Agent", ""))
        return hmac.new(salt.encode(), material.encode(),
                        hashlib.sha256).hexdigest()[:32]

    def _is_bot(self):
        return bool(BOT_RE.search(self.headers.get("User-Agent", "")))

    def _rate_ok(self, visitor):
        now = time.time()
        with _lock:
            window, hits = _rate.get(visitor, (now, 0))
            if now - window > 3600:
                window, hits = now, 0
            hits += 1
            _rate[visitor] = (window, hits)
            if len(_rate) > 10000:
                for key in [k for k, v in _rate.items()
                            if now - v[0] > 3600]:
                    del _rate[key]
            return hits <= 120

    def _normalise_path(self, raw):
        if not isinstance(raw, str) or len(raw) > 200:
            return None
        parts = urlsplit(raw)
        path = parts.path
        if path == "/":
            path = "/index.html"
        if ".." in path or not PATH_RE.match(path):
            return None
        # Only count pages that really exist in the served directory.
        if not os.path.isfile(os.path.join(os.getcwd(), path.lstrip("/"))):
            return None
        if path == "/detail.html":
            query = parse_qs(parts.query)
            kind = (query.get("type") or [""])[0]
            index = (query.get("i") or [""])[0]
            if kind in ("job", "project", "edu") and index.isdigit() \
                    and int(index) < 100:
                return "/detail.html?type=%s&i=%s" % (kind, index)
            return "/detail.html"
        return path

    def _source(self, payload):
        ref = payload.get("ref")
        if isinstance(ref, str) and REF_RE.match(ref):
            return "ref:" + ref
        host = payload.get("referrer_host")
        if not isinstance(host, str) or not host:
            return "direct"
        host = host.lower()
        if not HOST_RE.match(host):
            return "other"
        if host == (self.headers.get("Host", "").split(":")[0].lower()):
            return "direct"
        for needle, name in SOURCE_HOSTS:
            if needle in host:
                return name
        return host

    def _record_hit(self, payload):
        path = self._normalise_path(payload.get("path"))
        if path is None:
            return False
        lang = payload.get("lang") if payload.get("lang") in ("en", "de") \
            else "en"
        new_visit = payload.get("new_visit") is True
        today = date.today().isoformat()
        visitor = self._visitor_hash(today)
        if not self._rate_ok(visitor):
            return True  # silently ignore floods, answer stays 204
        source = self._source(payload)
        with _lock, closing(_connect()) as db, db:
            db.execute("DELETE FROM seen_hash WHERE day < ?", (today,))
            fresh = db.execute(
                "INSERT OR IGNORE INTO seen_hash(day, hash) VALUES (?, ?)",
                (today, visitor)).rowcount
            db.execute(
                """INSERT INTO daily(day, pageviews, visits, uniques)
                   VALUES (?, 1, ?, ?)
                   ON CONFLICT(day) DO UPDATE SET
                     pageviews = pageviews + 1,
                     visits = visits + excluded.visits,
                     uniques = uniques + excluded.uniques""",
                (today, 1 if new_visit else 0, fresh))
            db.execute(
                """INSERT INTO daily_page(day, path, pageviews)
                   VALUES (?, ?, 1)
                   ON CONFLICT(day, path) DO UPDATE SET
                     pageviews = pageviews + 1""", (today, path))
            db.execute(
                """INSERT INTO daily_lang(day, lang, pageviews)
                   VALUES (?, ?, 1)
                   ON CONFLICT(day, lang) DO UPDATE SET
                     pageviews = pageviews + 1""", (today, lang))
            if new_visit:
                db.execute(
                    """INSERT INTO daily_source(day, source, visits)
                       VALUES (?, ?, 1)
                       ON CONFLICT(day, source) DO UPDATE SET
                         visits = visits + 1""", (today, source))
        return True

    def _count_pdf(self, path):
        # Browsers fetch PDFs in range requests; count only a fresh fetch
        # and deduplicate per visitor, file and hour.
        if self._is_bot():
            return
        range_header = self.headers.get("Range", "")
        if range_header and not range_header.startswith("bytes=0-"):
            return
        today = date.today().isoformat()
        visitor = self._visitor_hash(today)
        key = (visitor, path, time.strftime("%Y-%m-%dT%H"))
        with _lock:
            if key in _pdf_seen:
                return
            _pdf_seen[key] = True
            if len(_pdf_seen) > 10000:
                _pdf_seen.clear()
                _pdf_seen[key] = True
            try:
                with closing(_connect()) as db, db:
                    db.execute(
                        """INSERT INTO daily_pdf(day, file, downloads)
                           VALUES (?, ?, 1)
                           ON CONFLICT(day, file) DO UPDATE SET
                             downloads = downloads + 1""",
                        (today, os.path.basename(path)))
            except Exception:
                pass  # counting must never break document delivery

    def _send_json(self, obj, status=200):
        body = json.dumps(obj).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def _public_stats(self):
        today = date.today().isoformat()
        with _lock, closing(_connect()) as db, db:
            total = db.execute(
                """SELECT COALESCE(SUM(pageviews),0),
                          COALESCE(SUM(visits),0), MIN(day) FROM daily"""
            ).fetchone()
            row = db.execute(
                "SELECT pageviews, visits FROM daily WHERE day = ?",
                (today,)).fetchone()
        return {
            "pageviews": total[0],
            "visits": total[1],
            "since": total[2] or today,
            "today_pageviews": row[0] if row else 0,
            "today_visits": row[1] if row else 0,
        }

    def _private_stats(self):
        since = (date.today() - timedelta(days=29)).isoformat()
        with _lock, closing(_connect()) as db, db:
            daily = db.execute(
                """SELECT day, pageviews, visits, uniques FROM daily
                   WHERE day >= ? ORDER BY day""", (since,)).fetchall()
            pages = db.execute(
                """SELECT path, SUM(pageviews) AS n FROM daily_page
                   WHERE day >= ? GROUP BY path ORDER BY n DESC LIMIT 30""",
                (since,)).fetchall()
            sources = db.execute(
                """SELECT source, SUM(visits) AS n FROM daily_source
                   WHERE day >= ? GROUP BY source ORDER BY n DESC""",
                (since,)).fetchall()
            langs = db.execute(
                """SELECT lang, SUM(pageviews) AS n FROM daily_lang
                   WHERE day >= ? GROUP BY lang ORDER BY n DESC""",
                (since,)).fetchall()
            pdfs = db.execute(
                """SELECT file, SUM(downloads) AS n FROM daily_pdf
                   WHERE day >= ? GROUP BY file ORDER BY n DESC""",
                (since,)).fetchall()
        return {
            "public": self._public_stats(),
            "daily": [dict(zip(("day", "pageviews", "visits", "uniques"), r))
                      for r in daily],
            "top_pages": [{"path": r[0], "pageviews": r[1]} for r in pages],
            "sources": [{"source": r[0], "visits": r[1]} for r in sources],
            "languages": [{"lang": r[0], "pageviews": r[1]} for r in langs],
            "pdf_downloads": [{"file": r[0], "downloads": r[1]}
                              for r in pdfs],
        }

    # -- routing ---------------------------------------------------------
    def do_GET(self):
        path = urlsplit(self.path).path
        if path == "/api/stats/public":
            self._send_json(self._public_stats())
        elif path == "/api/stats/private":
            auth = self.headers.get("Authorization", "")
            if hmac.compare_digest(auth, "Bearer " + _token()):
                self._send_json(self._private_stats())
            else:
                self._send_json({"error": "unauthorized"}, status=401)
        elif path.startswith("/api/"):
            self._send_json({"error": "not found"}, status=404)
        else:
            super().do_GET()

    def do_POST(self):
        if urlsplit(self.path).path != "/api/hit":
            self._send_json({"error": "not found"}, status=404)
            return
        # Same-origin only: browsers always send Origin on a POST fetch.
        origin = self.headers.get("Origin", "")
        if origin and urlsplit(origin).netloc != self.headers.get("Host", ""):
            self._send_json({"error": "forbidden"}, status=403)
            return
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            length = 0
        if length <= 0 or length > 1024:
            self._send_json({"error": "bad request"}, status=400)
            return
        try:
            payload = json.loads(self.rfile.read(length))
            if not isinstance(payload, dict):
                raise ValueError
        except (ValueError, UnicodeDecodeError):
            self._send_json({"error": "bad request"}, status=400)
            return
        if not self._is_bot():
            try:
                self._record_hit(payload)
            except Exception:
                pass  # counting must never break the page
        self.send_response(204)
        self.send_header("Content-Length", "0")
        self.send_header("Cache-Control", "no-store")
        self.end_headers()

    def log_message(self, fmt, *args):
        # Keep beacon and stats requests out of the log; they carry no
        # information worth storing about visitors.
        if args and isinstance(args[0], str) and "/api/" in args[0]:
            return
        sys.stderr.write("%s - %s\n" % (self.address_string(), fmt % args))


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 18080
    _token()  # create data dir and private-stats token at startup
    ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()
