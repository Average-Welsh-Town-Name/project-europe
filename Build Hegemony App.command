#!/bin/bash
# ============================================================================
#  HEGEMONY — build the standalone Mac app
#
#  Double-click this ONCE at home (it needs internet the first time, to fetch
#  the app engine — about 100 MB). When it finishes, Hegemony.app is on your
#  Desktop. That app is the whole game: its own server and its own browser
#  engine, so it runs anywhere — including on a school network where Chrome
#  is filtered — and never touches the internet.
#
#  Re-run it whenever you change the game and want the app to catch up.
# ============================================================================

cd "$(dirname "$0")/app" || { echo "Could not find the app folder."; read -r _; exit 1; }

say()  { printf '%s\n' "$1"; }
rule() { printf '%s\n' "────────────────────────────────────────────────────────────"; }

clear
rule
say "  ⚔️   H E G E M O N Y  —  building the Mac app"
rule
say ""

# ---- find node -------------------------------------------------------------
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
export PATH="$(dirname "$NODE"):$PATH"
NPM="$(dirname "$NODE")/npm"; [ -x "$NPM" ] || NPM="npm"

# ---- the app engine --------------------------------------------------------
ENGINE=node_modules/electron/dist/Electron.app/Contents/MacOS/Electron
# An older engine from a previous build is replaced, not reused.
WANT="$(sed -n 's/.*"electron": *"^\([0-9]*\).*/\1/p' package.json)"
HAVE="$("$NODE" -p "require('./node_modules/electron/package.json').version.split('.')[0]" 2>/dev/null)"
if [ -n "$WANT" ] && [ "$HAVE" != "$WANT" ]; then rm -rf node_modules/electron; fi
if [ ! -x "$ENGINE" ] || [ ! -d node_modules/@electron/packager ]; then
  say "•  Fetching the app engine (Electron) — needs internet, about a minute…"
  "$NPM" install --no-audit --no-fund || true
  # The engine itself is a separate ~100 MB download that can be cut off
  # mid-way on a flaky connection; give it a couple more goes before giving up.
  for _try in 1 2 3; do
    [ -x "$ENGINE" ] && break
    say "   …retrying the engine download ($_try)"
    "$NODE" node_modules/electron/install.js || true
  done
  if [ ! -x "$ENGINE" ]; then
    say ""
    say "✘  That download failed. Try again on a home connection."
    say "   Press Return to close."
    read -r _
    exit 1
  fi
fi
say "✓  App engine ready"
say ""

# ---- build -----------------------------------------------------------------
if "$NODE" build.js "$@"; then
  say ""
  rule
  say "  ✓  Hegemony.app is on your Desktop."
  say ""
  say "     · Double-click it to play. If macOS complains the first time,"
  say "       right-click → Open (or System Settings → Privacy & Security"
  say "       → Open Anyway)."
  say "     · Friends on the same wifi: send them the address in your"
  say "       title bar (Game → Copy My LAN Address). They open it in a"
  say "       browser — or in their own copy of the app (Game → Join a"
  say "       Friend's Game…) if their browser is filtered too."
  say "     · To hand the app to a friend, give them"
  say "       app/dist/Hegemony-mac-*.zip. On their Mac: unzip, then"
  say "       right-click → Open the first time."
  rule
else
  say ""
  say "✘  The build failed — the messages above say why."
fi
say ""
say "Press Return to close."
read -r _
