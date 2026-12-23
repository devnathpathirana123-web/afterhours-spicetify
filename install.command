#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
export PATH="$HOME/.spicetify:/opt/homebrew/bin:$PATH"
config=$(spicetify -c)
theme="$(dirname "$config")/Themes/Afterhours"
app="$HOME/Library/Application Support/Afterhours"
agent="$HOME/Library/LaunchAgents/local.afterhours.meter.plist"
mkdir -p "$theme" "$app" "$(dirname "$agent")"
cp "$config" "$app/config-$(date +%Y%m%d-%H%M%S).ini"
bash compile.sh
key=$(uuidgen)
sed "s/AFTERHOURS_LOCAL_KEY/$key/g" theme.js > "$theme/theme.js"
cp user.css color.ini "$theme/"
spicetify config current_theme Afterhours inject_theme_js 1 inject_css 1 replace_colors 0
bash liquid.sh
spicetify apply -n
launchctl bootout "gui/$UID/local.afterhours.meter" 2>/dev/null || true
cp meter "$app/meter"
cat > "$agent" <<PLIST
<plist version="1.0"><dict>
<key>Label</key><string>local.afterhours.meter</string>
<key>ProgramArguments</key><array><string>$app/meter</string><string>$key</string></array>
<key>RunAtLoad</key><true/>
</dict></plist>
PLIST
chmod 600 "$agent"
launchctl bootstrap "gui/$UID" "$agent"
spicetify restart
