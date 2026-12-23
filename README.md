# Afterhours

A rainy listening room for Spotify desktop on macOS. Three.js renders the moving vinyl, platter and pickup over an AI-generated still interior. GSAP handles the sleeve and drop animation.

![The listening room](preview.jpg)

## Install

Use macOS 14.4 or newer, Spotify in /Applications, a recent Swift compiler with the Core Audio SDK, and an already working Spicetify installation. Download this repository, open Terminal in its folder and run `bash install.command`. Spotify restarts. The installer saves your previous config under ~/Library/Application Support/Afterhours, sets the theme, checks and enables a pinned Liquid Lyrics download, and starts a per-user login helper. Allow system audio capture if macOS prompts you and you want the meter.

## In the room

- Click the record for the rotating Turntable view. Click the time display to play or pause. Drag the left knob to seek and the right knob to change volume. Both support scrolling and arrow keys.
- Open the crate or Shelves for recent records, Liked Songs, playlists, nested shelves and Spotify search. Search uses Spotify desktop’s internal query, which can change with Spotify updates. The theme keeps the last 32 tracks locally.
- Click the laptop or Lyrics for the Gazette. Prev and Next take over paging. Follow Song resumes automatic page turns. The reader uses saved Liquid Lyrics custom timing, then Spotify lyrics, then LRCLIB. When needed, LRCLIB receives track title, artist, duration and album. Line timing produces estimated word highlights. Plain text uses manual pages. Some tracks have no lyrics.
- Atmosphere dims the room and stops the animated rain. Queue switches to native Spotify. The top-right arrow keeps regular Home selected until you click Studio on Home.

![Gazette with synthetic test text](gazette-preview.jpg)

## Audio

The Mac helper listens on loopback port 48726. The installed client sends a per-install key. While the room is visible and playing, a Core Audio tap targets processes inside /Applications/Spotify.app. The helper sends only 64 level bytes per frame. It saves no audio. The spectrum mirrors 64 bands around a circle using a Hann window, 2048 samples, a 512-sample hop and stereo power. Remote Spotify Connect playback has no local audio. A disconnected meter leaves the ring still.

## Development

Run `npm ci`, `npm run build`, then `npm test` for Swift frequency checks. Run `npx playwright install chromium --only-shell` and `node check.cjs` for the browser smoke test with mock Spotify data. Rerun the installer after changes.

## Removal

Switch to another installed theme and apply it. To disable Liquid Lyrics too, run `spicetify config extensions liquid-lyrics.js-` before applying. Stop the helper with `launchctl bootout "gui/$UID/local.afterhours.meter"` and move ~/Library/LaunchAgents/local.afterhours.meter.plist to Trash to prevent login startup.

## Credits

The close-up adapts the [Turntable theme](https://github.com/spicetify/spicetify-themes/tree/78a2b38413c2b4fb64b44ffeab2bc41b04dd11ce/Turntable) by Grason Chan under the included MIT notice. [Liquid Lyrics](https://github.com/NMWplays/Liquid-Lyrics/tree/7fa5a2fb78489c0ddc0316d374a3a074dfc67783) by NMWplays is a separate AGPL extension fetched at installation. The newspaper reads its custom sync data. Built with Three.js and GSAP, subject to their respective licenses. Unofficial, independent of Spotify.
