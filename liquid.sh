#!/bin/bash
set -euo pipefail
export PATH="$HOME/.spicetify:/opt/homebrew/bin:$PATH"
ext="$(dirname "$(spicetify -c)")/Extensions/liquid-lyrics.js"
tmp=$(mktemp)
trap 'unlink "$tmp"' EXIT
curl -fsSL https://raw.githubusercontent.com/NMWplays/Liquid-Lyrics/7fa5a2fb78489c0ddc0316d374a3a074dfc67783/liquid-lyrics.js -o "$tmp"
echo "4b547627f487b431863d370e757b55b5fd16a888557d159243c6ef2e9f7778c5  $tmp" | shasum -a 256 -c -
if [ -f "$ext" ] && ! cmp -s "$tmp" "$ext"; then
  echo "Keeping your existing Liquid Lyrics version."
else
  cp "$tmp" "$ext"
fi
spicetify config extensions liquid-lyrics.js
