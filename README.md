# Michael Banucu — profile website

Public employer profile site, served from Michael's Android phone:
https://phone-router-phone.taila03a31.ts.net/

The stack is also documented on the site itself, on the
"How this site works" page (`site/diagrams.html#stack`).

## Stack

- **Frontend:** hand-written vanilla HTML, CSS, and JavaScript, multi-page,
  one shared `site/style.css` and one shared `site/app.js`. No framework,
  static-site generator, bundler, package manager, or CMS. Architecture
  diagrams are inline SVG; English/German texts are paired `data-en`/`data-de`
  attributes plus JavaScript data structures; language and theme persist in
  `localStorage`.
- **Backend:** `server.py`, a custom Python 3 server using only the standard
  library (`ThreadingHTTPServer`). It serves the static files with cache /
  ETag revalidation headers and provides the self-hosted traffic counter
  (`/api/hit`, `/api/stats/public`, token-protected `/api/stats/private`).
  Counter aggregates live in SQLite in `~/phone-web-data/` on the phone,
  outside the served directory and outside this repository; no cookies, no
  stored IP addresses, no fingerprinting.
- **Hosting:** Termux on a Blackview XPLORE 2, server on `127.0.0.1:18080`
  in `~/phone-web`, restarted by `~/.termux/boot/start-phone-web`.
  Tailscale Funnel publishes it over public HTTPS because the phone's
  freenet FUNK uplink has no public inbound address.
- **Deployment:** `./deploy.sh` stamps content-hash `?v=` versions onto
  `style.css`/`app.js` in the deployed copies, syncs `site/` plus
  `server.py` to the phone over SSH (tar, no `--delete`, so the phone keeps
  its `docs/`, logs, and backups), restarts only the website server, and
  checks that it answers locally. Verify the live page in a browser after
  deploying, in both languages.

## Layout

- `site/` — the website source that gets deployed (pages, `style.css`,
  `app.js`, `docs/` PDFs, diagrams, GIFs).
- `server.py` — the phone web server and traffic counter.
- `deploy.sh` — deployment to the phone.
- `traffic-counter-concept.md` — design note for the traffic counter.
- `index.html` — legacy single-page version, kept for reference; the live
  site is `site/index.html`.

## Notes

- There is no build step: edit the files in `site/` directly, deploy, and
  verify live. Keep `data-en` and `data-de` counts balanced on every page.
- The PDFs in `site/docs/` are Michael's application documents and are
  intentionally not part of this public repository (see `.gitignore`).
  They live only in the local working copy and on the phone; deployment
  never deletes files on the phone, so they keep being served. From a
  fresh clone, copy the PDFs into `site/docs/` before deploying if the
  document links should work.
- Secrets and runtime data (stats database, stats token, server log) live
  only on the phone and must never be committed here.
