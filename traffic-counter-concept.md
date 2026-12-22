# Traffic counter concept for Michael's profile website

Status: implemented and deployed 2026-12-22 with the public footer counter from day one, at Michael's choice. Counting started clean at 0 after Muse's test hit was reset. Amendment 2026-12-22 evening: Michael directed that the counter counts all visitors, so the ?notrack opt-out and the Do-Not-Track exception described below were removed again; every rendered page view counts, including Michael's own.
Site: https://phone-router-phone.taila03a31.ts.net/ — static pages served by
`server.py` in Termux on the phone (127.0.0.1:18080) behind Tailscale Funnel.

## Goal

Michael wants to know how much traffic his employer profile website gets:
how many visits and page views, which pages employers actually open, where
visitors come from (LinkedIn, GitHub, an application link, direct), and
whether the Arbeitszeugnis PDFs get downloaded. The counter must fit the
existing setup: everything runs on the phone, there is no extra server, no
third-party analytics company receives visitor data, and the privacy page's
promise of no tracking cookies stays true.

## Recommendation in one paragraph

Build a small self-hosted counter into the existing `server.py`, fed by a
tiny JavaScript beacon in `app.js` and stored as aggregates in a SQLite
database on the phone outside the served directory. Count privately first,
with a public footer counter as an optional second step once the number is
worth showing. Do not use Google Analytics or a similar cloud service, and
do not install a full analytics suite such as Plausible or GoatCounter on
the phone, because both are heavier than this site needs and a cloud service
would contradict the privacy page and hand employer-visit data to a third
party.

## How it works

```
[Visitor browser] --1 page load--> [Tailscale Funnel] --2 HTTPS tunnel-->
[phone-web server.py :18080] --3 static HTML/CSS/JS--> [Visitor browser]
[Visitor browser] --4 POST /api/hit (sendBeacon, ~100 bytes)--> [server.py]
[server.py] --5 validate, classify, aggregate--> [SQLite ~/phone-web-data/stats.db]
[Footer in browser] --6 GET /api/stats/public--> [server.py] --7 totals JSON--> [Footer]
[Michael / Muse] --8 GET /api/stats/private + token, or SSH sqlite query-->
[server.py / stats.db] --9 daily series, top pages, referrers--> [Michael]
```

1. A visitor opens a page exactly as today; nothing about delivery changes.
2. The request reaches the phone through the existing Funnel tunnel.
3. The server returns the static page with the existing cache headers.
4. After the page loads, `app.js` sends one small beacon per page view with
   `navigator.sendBeacon`, which never blocks rendering and still fires when
   the visitor navigates away quickly.
5. `server.py` validates the beacon, classifies it, and increments aggregate
   counters in SQLite. No raw event log with IP addresses is kept.
6. If the public counter is enabled, the footer asks for the public totals.
7. The server answers with totals only, cached in memory for a minute.
8. Michael reads the detailed numbers through a token-protected endpoint or
   directly over SSH; Muse can include them in a morning check.
9. The private view shows visits per day, top pages, referrer sources,
   language split, and PDF downloads.

## What gets counted

- **Page view**: one beacon per HTML page a real browser renders. Counting
  in the browser instead of in the server log avoids counting crawlers,
  uptime checks, Muse's own curl verification, and the 304 revalidations
  that the no-cache HTML headers produce on every repeat visit.
- **Visit**: the first page view of a browser session. `app.js` keeps a flag
  in `sessionStorage`, so reloading a page adds a page view but not a new
  visit, and closing the tab ends the visit. The flag never leaves the
  device except as a yes/no "new visit" bit in the beacon.
- **Daily unique visitors (approximate)**: the server hashes the visitor IP
  and a coarse browser family with a salt that rotates every day and is
  deleted afterwards. Only the hash is stored, only for that day, so the
  same person can be recognised within one day but never across days, and
  no IP address is ever written to disk. This needs one check during
  implementation: whether Funnel passes the real visitor address in an
  `X-Forwarded-For` header to `server.py`. If it does not, daily uniques are
  dropped and visits remain the headline number, which is honest enough for
  this site.
- **Page**: the normalised path, for example `/projects.html` or
  `/herdr/socket-only-machines.html`. For `detail.html`, the `type` and
  index are kept, so Michael can see which job or project tile employers
  open. All other query parameters are stripped.
- **Source**: only the hostname of the referrer, classified as direct,
  LinkedIn, GitHub, Google, Stepstone, Instaffo, or other. The full
  referrer URL, which can contain search terms or tokens, is never stored.
  An optional `?ref=` code on links Michael sends out (for example
  `?ref=linkedin`, `?ref=application`) is counted the same way, so he can
  tell whether application links get opened. Per-company codes are possible
  but visible in the URL, so generic source codes are the better default.
- **Language**: whether the page was shown in English or German, from the
  site's existing language setting.
- **PDF downloads**: counted server-side when a document under `/docs/` is
  delivered, deduplicated per visitor and file per hour, because browsers
  fetch PDFs in several range requests that must not inflate the number.

What is deliberately not collected: no cookies, no fingerprinting, no raw
IP addresses, no full user-agent strings, no mouse or scroll tracking, no
cross-site or cross-day visitor identity.

## Storage

One SQLite file at `~/phone-web-data/stats.db` on the phone. It lives
outside `~/phone-web` for two reasons: the deploy script syncs the site
directory, and anything inside it would be downloadable through Funnel.
The schema is aggregate counters, not an event log:

- `daily(day, pageviews, visits, uniques)` — one row per day.
- `daily_page(day, path, pageviews)` — top pages per day.
- `daily_source(day, source, visits)` — where visits came from.
- `daily_lang(day, lang, pageviews)` — English/German split.
- `daily_pdf(day, file, downloads)` — document downloads.
- `seen_hash(day, hash)` — today's unique-visitor hashes only; yesterday's
  rows are deleted when the day rolls over, after the unique count has been
  written into `daily`.

SQLite in WAL mode with one short write per page view is negligible load
for the phone, and the data survives restarts and redeploys because neither
the boot script nor `deploy.sh` touches `~/phone-web-data`.

## Endpoints in server.py

- `POST /api/hit` — accepts the beacon. It enforces a small body limit,
  same-origin requests only, a whitelist of known page paths, bot
  user-agent filtering, and a per-visitor rate cap so nobody can inflate
  the counter with a script. It answers `204` with no body.
- `GET /api/stats/public` — returns total visits, total page views, visits
  today, and the counting start date. Only needed if the public footer
  counter is switched on.
- `GET /api/stats/private` — returns the detailed aggregates and requires a
  bearer token stored in a `0600` file outside the served directory. There
  is no public dashboard page; a small private stats page can be added
  later, or Muse reports the numbers on request or each morning.

## Public counter or private only

A classic visible counter in the footer ("1,234 visits since 22 December
2026", bilingual, counting up in the site's existing animated style) is a
nice fit for a site that proudly runs on a phone, and `app.js` can inject
it into every page's footer without editing each HTML file. The risk is
that a small number in the first weeks signals "nobody looks at this" to
employers, which is the opposite of what the site is for. The recommendation
is therefore to start counting privately now, and to switch the public
footer on later, either when the total looks respectable or simply when
Michael decides he likes it regardless. Counting starts clean on the day it
is switched on; backfilling from the old server log would mix bots and
revalidations into the number and is not worth it.

## Excluding Michael's own visits

Michael and Muse visit the site constantly while working on it, and those
visits must not count. Visiting any page once with `?notrack=1` sets a flag
in that browser's local storage that suppresses the beacon from then on,
and `?notrack=0` removes it. Muse's automated checks use curl and never
run JavaScript, so they are excluded automatically.

## Privacy page changes

The privacy page currently says the site uses no analytics, so it must be
updated in English and German when the counter goes live: aggregate,
cookie-free counting on the phone itself, IP address processed only
transiently to form a daily-rotating hash and never stored, no third-party
recipients, legitimate interest under Art. 6(1)(f) GDPR as the basis, and
daily hashes deleted after the day ends. Because there are no cookies and
no cross-day tracking, no consent banner is needed.

## Rollout

1. **Phase 1, private counting**: beacon in `app.js`, endpoints and SQLite
   in `server.py`, privacy page updated, `?notrack=1` set in Michael's
   browsers. Verify end to end: a visit counts once, a reload adds only a
   page view, a notrack browser and a curl request count nothing, the
   database is not reachable through Funnel, and the numbers survive a
   server restart and a redeploy. Also verify the Funnel
   `X-Forwarded-For` question for daily uniques.
2. **Phase 2, reading the numbers**: a private stats view, either a small
   token-protected page with 30-day bars, top pages, and sources, or a
   short report from Muse on request or in the morning check.
3. **Phase 3, optional public counter**: footer display with the animated
   count-up, switched on when Michael wants it.

## Alternatives considered

- **Server log analysis**: the existing `server.log` could be parsed, but
  it counts crawlers, 304 revalidations, and asset requests, and it stores
  addresses. The beacon counts what a human actually saw.
- **GoatCounter or Plausible, self-hosted**: solid privacy-friendly tools,
  but another service to run, update, and keep alive in Termux on the phone
  for a site with a handful of pages. The custom counter is roughly 150
  lines in the server that already exists.
- **Cloud analytics (Google Analytics, Plausible Cloud, Umami Cloud)**:
  sends employer visit data to a third party, needs privacy-page disclosure
  and possibly consent, and may cost money. Rejected.
- **A third-party hit-counter image**: the classic 2000s counter badge
  leaks every visitor's IP to its provider and looks dated on an employer
  site. Rejected.

## Decisions for Michael

1. Start private and add the public footer counter later (recommended), or
   show the public counter from day one?
2. Use generic `?ref=` source codes on links in applications and profiles,
   so application-driven visits are visible as their own source?
3. Read the numbers through a private stats page, through Muse's reports,
   or both?
