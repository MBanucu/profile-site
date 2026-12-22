#!/bin/sh
# Deploy the profile site to the phone with automatic asset versioning.
# Stamps ?v=<content-hash> for style.css and app.js into every HTML page
# (in the deployed copies only, never in the source), syncs site/ plus
# server.py to ~/phone-web on the phone, and restarts only the website
# server via the boot script's own path.
set -eu
SRC="$HOME/workspace/profile-site/site"
SSH="$HOME/workspace/phone-ssh/phone-ts-ssh.sh"
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT

cp -a "$SRC/." "$TMP/"
cp "$HOME/workspace/profile-site/server.py" "$TMP/server.py"

css_v=$(sha256sum "$SRC/style.css" | cut -c1-12)
js_v=$(sha256sum "$SRC/app.js" | cut -c1-12)
echo "style.css?v=$css_v  app.js?v=$js_v"
find "$TMP" -name '*.html' -exec sed -i \
  -e "s|style\.css?v=[^\"' ]*|style.css?v=$css_v|g" \
  -e "s|app\.js?v=[^\"' ]*|app.js?v=$js_v|g" \
  -e "s|style\.css\"|style.css?v=$css_v\"|g" \
  -e "s|app\.js\"|app.js?v=$js_v\"|g" {} +

# Sync (no --delete: phone keeps docs/, server.log and backups)
tar -C "$TMP" -cf - . | "$SSH" 'mkdir -p ~/phone-web && tar -C ~/phone-web -xf - && echo synced'

# Restart only the website server, same way the boot script starts it
# Bracket trick so pkill/pgrep do not match this remote shell itself
"$SSH" '
pkill -f "[h]ttp.server 18080" 2>/dev/null || true
pkill -f "[p]hone-web/server.py 18080" 2>/dev/null || true
sleep 1
~/.termux/boot/start-phone-web
sleep 1
curl -s -o /dev/null -w "local: %{http_code}\n" http://127.0.0.1:18080/projects.html
pgrep -af "[p]hone-web/server.py 18080"
'
