#!/bin/bash
# ============================================================================
#  HEGEMONY — make it fully offline
#
#  Run this ONCE, on a connection that isn't filtered (home wifi). It copies
#  the last three things the game fetches from the internet into this folder:
#
#     · the national flags      (flagcdn.com)      → vendor/flags/
#     · the map typefaces       (Google Fonts)     → vendor/fonts/
#     · the parchment texture   (transparenttextures.com) → vendor/
#
#  After it finishes, the game never touches the internet again — so it looks
#  exactly the same on a school network that blocks those sites.
#
#  Safe to re-run. Nothing is deleted; existing files are simply replaced.
# ============================================================================

cd "$(dirname "$0")/.." || { echo "Could not find the game folder."; read -r _; exit 1; }

say() { printf '%s\n' "$1"; }
UA='Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'

clear
say "────────────────────────────────────────────────────────"
say "  Making Hegemony work without the internet"
say "────────────────────────────────────────────────────────"
say ""

mkdir -p vendor/flags vendor/fonts

# ---- 1. flags --------------------------------------------------------------
# Read the codes out of index.html so this can never drift from the game.
CODES="$(sed -n 's/.*const FLAG_CODES = {//,/};/p' index.html 2>/dev/null \
  | tr ',' '\n' | sed -n 's/.*: *"\([a-z][a-z-]*\)".*/\1/p' | sort -u)"
[ -z "$CODES" ] && CODES="ar at bg bo br ch cl co cu cz de dk dz ec eg es fr gb gb-eng gb-sct gr gt hr ht hu ie it ma me mx nl no pa pe pl pt rs ru se sr su tr ua uy ve"

say "• Flags…"
FOK=0; FBAD=0
for c in $CODES; do
  if curl -fsS -A "$UA" "https://flagcdn.com/w160/$c.png" -o "vendor/flags/$c.png" 2>/dev/null; then
    FOK=$((FOK + 1))
  else
    FBAD=$((FBAD + 1)); rm -f "vendor/flags/$c.png"
  fi
done
say "   $FOK saved${FBAD:+, $FBAD unavailable}"

# ---- 2. fonts --------------------------------------------------------------
say "• Typefaces…"
FONTS_URL='https://fonts.googleapis.com/css2?family=Playfair+Display:wght@700;800&family=Playfair+Display+SC:wght@700&family=Cinzel:wght@600;700&family=IM+Fell+English+SC&family=Bodoni+Moda:wght@700&family=Old+Standard+TT:wght@700&family=Libre+Baskerville:wght@700&family=EB+Garamond:wght@700&family=Marcellus&display=swap'
if curl -fsS -A "$UA" "$FONTS_URL" -o vendor/fonts/_remote.css 2>/dev/null; then
  : > vendor/fonts/fonts.css
  n=0
  # Pull every font file down and point the stylesheet at the local copy.
  while IFS= read -r url; do
    [ -z "$url" ] && continue
    n=$((n + 1))
    ext="${url##*.}"; [ ${#ext} -gt 5 ] && ext="woff2"
    file="f$n.$ext"
    curl -fsS -A "$UA" "$url" -o "vendor/fonts/$file" 2>/dev/null || continue
    # escape the URL for sed
    esc=$(printf '%s' "$url" | sed 's/[\/&]/\\&/g')
    sed -i '' "s/$esc/$file/g" vendor/fonts/_remote.css 2>/dev/null \
      || sed -i "s/$esc/$file/g" vendor/fonts/_remote.css
  done <<EOF
$(grep -o 'https://fonts.gstatic.com[^)]*' vendor/fonts/_remote.css | sort -u)
EOF
  mv vendor/fonts/_remote.css vendor/fonts/fonts.css
  say "   $n font files saved"
else
  say "   ✘ couldn't reach Google Fonts — the game will fall back to"
  say "     Baskerville / Hoefler Text, which ship with macOS."
fi

# ---- 3. parchment ----------------------------------------------------------
say "• Parchment texture…"
if curl -fsS -A "$UA" "https://www.transparenttextures.com/patterns/parchment.png" \
     -o vendor/parchment.png 2>/dev/null; then
  # repoint the two CSS references at the local copy
  if grep -q "transparenttextures.com/patterns/parchment.png" index.html; then
    sed -i '' "s|https://www.transparenttextures.com/patterns/parchment.png|vendor/parchment.png|g" index.html 2>/dev/null \
      || sed -i "s|https://www.transparenttextures.com/patterns/parchment.png|vendor/parchment.png|g" index.html
  fi
  say "   saved"
else
  say "   ✘ couldn't fetch it (the game just loses a faint paper grain)"
fi

say ""
say "────────────────────────────────────────────────────────"
say "  Done. Hegemony now runs with no internet at all."
say "  Double-click 'Play Hegemony.command' to play."
say "────────────────────────────────────────────────────────"
say ""
say "Press Return to close."
read -r _
