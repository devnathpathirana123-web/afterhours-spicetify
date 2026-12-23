# Afterhours release checks

Start each change by writing down the requested behavior, what must stay working and a way to verify each item. Add follow-up requests to that list. Keep unfinished items visible until verified or explicitly marked as blocked.

## Repeatable checks

Run `npm run verify` after changes to code or assets. The browser tests use simulated tracks and local test data. They must never edit an account’s queue.

| Area | Automated checks | Desktop verification |
| --- | --- | --- |
| Home | Open the room, exit, restore from Home and another route, keep the current panel across window visibility changes | Use ↗ and Vinyl mode, then reopen Home |
| Room art | Switch rooms and store preferences, render captured previews | Inspect the tabletop, pending sleeve, screen and knobs at the target size |
| Playback | Exercise knob input and open Turntable, cycle repeat, toggle shuffle | Compare visible states with the Spotify player |
| Shelves | Search, navigate a nested shelf, scroll over covers, page through 130 items, restore scroll position | Open Liked Songs, scroll and load more |
| Queue | Add from Shelves, browse, reorder earlier and later, promote, remove a duplicate by uid and skip | Browse the real queue without changing its contents |
| Lyrics | Check individual letters including grouped syllables, timed page turns, manual pages and resume | Check the timing credit and highlight on an available song |
| Audio | Test silence, 94 Hz, 1 kHz, 8 kHz and a 440 Hz waveform. Check the browser connection for Ring, Oscilloscope and Off | Check the installed helper, local playback and the disconnected state |

## Release

1. Review previews, fix regressions, and rerun any affected tests.
2. Preserve the prior installation. Apply the build, verify the installed script and check the helper starts.
3. Separate observed desktop results from mock tests. Note any missing timing data or unverified behavior.
4. Check the staged files for local keys, user library data, account-specific screenshots and binaries. Publish only the distributable source, build, synthetic previews and documentation.
5. Compare the remote commit with the local commit and report remaining limitations.
