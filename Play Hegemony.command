#!/bin/bash
# ============================================================================
#  HEGEMONY — local launcher (macOS)
#
#  Double-click this file. It starts the game's own server on this Mac and
#  opens it in your browser. Nothing goes over the internet: the game is
#  served from this folder, so a blocked website or a dead wifi makes no
#  difference. Friends on the same network can join at the address printed
#  below. Close this window (or press Ctrl+C) to stop the server.
# ============================================================================

cd "$(dirname "$0")" || { echo "Could not find the game folder."; read -r _; exit 1; }

say()  { printf '%s\n' "$1"; }
rule() { printf '%s\n' "────────────────────────────────────────────────────────────"; }

clear
rule
say "  ⚔️   H E G E M O N Y  —  local server"
rule
say ""

# ---- find node -------------------------------------------------------------
# A double-clicked .command gets a bare PATH, so Homebrew/nvm/Volta installs
# are invisible unless we go looking for them.
find_node() {
  _c="$(command -v node 2>/dev/null)"
  if [ -x "$_c" ]; then printf '%s' "$_c"; return 0; fi
  for _c in /opt/homebrew/bin/node /usr/local/bin/node "$HOME/.volta/bin/node" /opt/local/bin/node; do
    if [ -x "$_c" ]; then printf '%s' "$_c"; return 0; fi
  done
  if [ -s "$HOME/.nvm/nvm.sh" ]; then
    # shellcheck disable=SC1090
    . "$HOME/.nvm/nvm.sh" >/dev/null 2>&1
    _c="$(command -v node 2>/dev/null)"
    if [ -x "$_c" ]; then printf '%s' "$_c"; return 0; fi
  fi
  return 1
}

NODE="$(find_node)"
if [ -z "$NODE" ]; then
  say "✘  Node.js isn't installed on this Mac (or I can't find it)."
  say ""
  say "   Install it once from  https://nodejs.org  (the big green LTS button),"
  say "   then double-click this file again."
  say ""
  say "   Press Return to close."
  read -r _
  exit 1
fi
say "✓  Node $("$NODE" -v 2>/dev/null)"

# ---- dependencies ----------------------------------------------------------
if [ ! -d node_modules ]; then
  say "•  First run — installing the game's libraries (about a minute)…"
  NPM="$(dirname "$NODE")/npm"
  [ -x "$NPM" ] || NPM="npm"
  if ! "$NPM" install --no-audit --no-fund; then
    say ""
    say "✘  That install failed. You need internet for this ONE step."
    say "   Try again on a home connection; after that the game runs offline."
    say "   Press Return to close."
    read -r _
    exit 1
  fi
fi

# ---- pick a free port ------------------------------------------------------
PORT=3000
while lsof -nP -iTCP:"$PORT" -sTCP:LISTEN >/dev/null 2>&1; do
  PORT=$((PORT + 1))
  if [ "$PORT" -gt 3020 ]; then
    say "✘  Ports 3000–3020 are all busy. Close some apps and try again."
    read -r _
    exit 1
  fi
done

# ---- this Mac's address on the local network -------------------------------
lan_ip() {
  for _i in en0 en1 en2 en3; do
    _ip="$(ipconfig getifaddr "$_i" 2>/dev/null)"
    if [ -n "$_ip" ]; then printf '%s' "$_ip"; return 0; fi
  done
  return 1
}
LAN="$(lan_ip)"

say ""
rule
say "  PLAY HERE          http://localhost:$PORT"
if [ -n "$LAN" ]; then
  say "  FRIENDS JOIN AT    http://$LAN:$PORT"
  say "                     (same wifi — send them that line)"
else
  say "  FRIENDS JOIN AT    — not on a network right now —"
fi
rule
say ""
say "  Host a game, give your friends the 4-letter room code,"
say "  and they open the address above in their browser."
say ""
say "  Keep this window open while you play. Ctrl+C to stop."
say ""

# ---- run -------------------------------------------------------------------
PORT="$PORT" "$NODE" server.js &
SERVER_PID=$!

cleanup() {
  say ""
  say "Stopping the server…"
  kill "$SERVER_PID" 2>/dev/null
  wait "$SERVER_PID" 2>/dev/null
  exit 0
}
trap cleanup INT TERM

# give the server a moment to bind, then open the browser
sleep 2
open "http://localhost:$PORT" 2>/dev/null

wait "$SERVER_PID"
say ""
say "The server stopped. Press Return to close this window."
read -r _
