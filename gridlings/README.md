# Gridlings

A game that teaches a child of about seven to multiply three-digit numbers
with boxes (the area model) and missing-digit puzzles, hatching a friendly
monster at every stage. No clock, no ads, no trackers; progress is saved in
the browser.

This folder holds the **built page only**. The source, tests and plan live
in the `mygames` repository, folder `gridlings/`. Do not edit the files
here by hand. To publish a new version:

```sh
# in mygames/gridlings
npm ci
npm run check
npm run build:static
# then replace this folder's index.html, assets/ and gridlings/ with the
# contents of mygames/gridlings/dist-static/, keep this README, commit, push
```

Published 13 December 2026 (version 0.2.0; the version is shown at the bottom of the game's Grown-ups page).
