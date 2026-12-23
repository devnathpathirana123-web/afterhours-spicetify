# Afterhours

A listening room for Spotify desktop on macOS. Afterhours takes over Home while Vinyl mode is enabled. Three.js renders the moving vinyl, printed center label, platter and pickup over three AI-generated interiors. GSAP lifts the jacket, slides out the LP and lowers it onto the player.

![The listening room](preview.jpg)

## Install

Use macOS 14.4 or newer, Spotify in /Applications, a recent Swift compiler with the Core Audio SDK, and an already working Spicetify installation. Download this repository, open Terminal in its folder and run `bash install.command`. Spotify restarts. The installer saves your previous config under ~/Library/Application Support/Afterhours, sets the theme, checks and enables a pinned Liquid Lyrics download, and starts a per-user login helper. Allow system audio capture if macOS prompts you and you want the meter.

## Home and playback

Use **↗** for standard Spotify. Click **Vinyl mode** above the bottom-right player controls from regular Home, a playlist or Search to go back. Afterhours remembers your selection.

- **Rooms** switches between rainy Manhattan, the Alpine fireplace and the moonlit Kyoto garden. Choose Ring, Oscilloscope or Off for the laptop, and toggle window motion. These settings persist locally.
- **Player** gives you shuffle, previous, play, next and repeat. Click repeat to cycle between off, repeat all and repeat one. Click the vinyl for Turntable. Click the time display to play or pause. Drag or scroll the brass knobs to seek on the left and change volume on the right.
- **Shelves** opens recent records, Liked Songs, playlists, nested shelves and Spotify search. Click a cover to play it or **+** to queue it. Scroll over covers or focus the grid and use Page Down. Choose More records at the bottom to load another page. Back restores your position. Search and playback use Spotify desktop APIs which may change with Spotify updates. The theme keeps the last 32 tracks locally.

![Alpine room with a simulated oscilloscope signal](alpine-preview.jpg)

## Vinyl queue

Open **Queue**. Browse by clicking neighboring records, swiping, dragging, scrolling or using the arrow keys. Click the center LP or Play now to skip to it. Play next moves the record to the front. Earlier and Later move it one place. Remove removes it from playback only. If Spotify supplies indistinguishable duplicates without unique IDs, ambiguous edits are disabled. The carousel shows the upcoming entries that Spotify currently exposes.

![Queue with simulated records](queue-preview.jpg)

## The Afterhours Gazette

Click the laptop or Lyrics for a paged newspaper. Prev and Next switch to manual paging. Follow Song resumes automatic page turns. The reader uses saved Liquid Lyrics custom timing, then Spotify lyrics, then LRCLIB. When needed, LRCLIB receives track title, artist, duration and album. The active word enlarges while a full-height ink highlight sweeps across individual characters. Syllable timings take precedence. Character timing is interpolated within each syllable or word. Line-only timestamps also require estimated word timing. The reader labels this distinction. Plain text uses manual pages. Some tracks have no lyrics.

![Gazette with synthetic test text](gazette-preview.jpg)

## Audio

The Mac helper listens on loopback port 48726 and the installed client sends a per-install key. During local playback with the room visible, a Core Audio tap targets processes inside /Applications/Spotify.app. Ring sends 64 stereo power levels for a mirrored spectrum with a 2048-sample Hann window and 512-sample hop. Oscilloscope sends a 160-point averaged trace of the stronger channel, aligned to a rising zero crossing. These frames stay local. No audio files are created. Off, leaving the room or pausing disconnects the meter. The helper remains idle between connections. Remote Spotify Connect playback has no local audio. With no signal, the visuals stay still.

## Development

Run `npm ci` and `npx playwright install chromium --only-shell`, then `npm run verify`. The command builds the theme, runs the Swift signal tests and exercises the UI with mock data. See the [release checklist](WORKFLOW.md) for live checks. Rerun the installer after changes.

## Removal

Switch to another installed theme and apply it. To disable Liquid Lyrics too, run `spicetify config extensions liquid-lyrics.js-` before applying. Stop the helper with `launchctl bootout "gui/$UID/local.afterhours.meter"` and move ~/Library/LaunchAgents/local.afterhours.meter.plist to Trash to prevent login startup.

## Credits

The close-up adapts the [Turntable theme](https://github.com/spicetify/spicetify-themes/tree/78a2b38413c2b4fb64b44ffeab2bc41b04dd11ce/Turntable) by Grason Chan under the included MIT notice. [Liquid Lyrics](https://github.com/NMWplays/Liquid-Lyrics/tree/7fa5a2fb78489c0ddc0316d374a3a074dfc67783) by NMWplays is a separate AGPL extension fetched at installation. The newspaper reads its custom sync data. Built with Three.js and GSAP, subject to their respective licenses. Unofficial, independent of Spotify.
