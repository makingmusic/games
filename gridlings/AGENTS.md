# Gridlings project rules

Gridlings is a single-player game that teaches a child of about seven to
multiply three-digit numbers. These rules apply to every person and every
coding agent working on it. The goal and the decisions behind it are in
[docs/design.md](docs/design.md); how to run and publish it is in
[README.md](README.md).

## The child comes first

- No timers, no lives, no failing a stage, nothing taken away. Every
  finished round earns at least one star and opens the next stage.
- The buddy never says "wrong". A missed answer gets a hint that teaches
  (`app/src/words.ts`); a test fails if the word appears.
- The point of the game is said up front and kept in view: the child's own
  Gridling grows big and clever on sparks. Every right answer must pay out
  where the child can see it, at once.
- Help shows another way, not the same way louder: each lamp tap and each
  miss moves to the next `HelpView` (`app/shared/numeric.ts`). A view may
  never state the answer.
- Text a child reads is short sentences in plain words. One idea each.
- Every button is at least 56 CSS pixels in both directions (keypad keys at
  least 60), problem digits at least 32 px, answer digits at least 28 px.
  No dragging, double tap or long press in play (the grown-ups door is the
  only hold).
- Colour is never the only signal. `prefers-reduced-motion` must leave a
  still, complete picture.
- The **All games** control stays available on every screen, including
  active rounds and lessons, so the game can be left from an iPad web app
  without browser navigation. It links same-tab to `../`; active rounds ask
  before leaving. Keep its hit area at least 56 × 56 CSS px and keep it clear
  of the safe area and the game's own controls.

## The maths must be right

- Everything about questions lives in `app/shared/`: plain TypeScript, no
  DOM, the same question from the same seed. The page only draws state and
  passes taps to the reducers (`numeric.ts`, `puzzleplay.ts`).
- A missing-digit or tile puzzle is shown only if `solvePuzzle` finds
  **exactly one** answer. Never hand-write a puzzle or skip the solver. The
  tests count answers with a second, separate method
  (`app/shared/generate.test.ts`).
- An answer is checked by arithmetic (`checkPuzzle`, `checkAnswer`), never
  by comparing with a stored string.
- A new stage or question kind needs its limits added to `obeys` in
  `app/shared/generate.test.ts` and a play-through in a browser.

## What must never change

- Stage ids, Gridling ids (the three starters included: a save names the
  child's own), the save key `gridlings:save:v1` and the sound key
  `gridlings:sound`: children's progress hangs on them. Names and text may
  change.
- Stars never go down and sparks are never taken away (`applyRound`).
- A level, once reached, is never lost: `PET_LEVELS` thresholds may only be
  lowered or have levels added on top.
- A save must always load: `parseSave` checks every field and keeps what is
  good. Add fields in a way an old save still reads; change `v` only with a
  migration.

## Private, static and public

- The save holds no name, no email, nothing personal, and the page makes no
  request outside its own origin. Keep both true: no analytics, no ads, no
  web fonts, no third-party scripts.
- It is a plain static page with no server and no sign-in. Do not add a
  backend, an account or a database.
- This repository and the published page are public. Nothing private may be
  written into the source, the docs or the build.

## Original work only

Every name, Gridling, drawing, sentence and sound is our own. Gridlings are
drawn by code from `app/shared/creatures.ts`; sounds are synthesised in
`app/src/sound.ts`. Take mechanics from other children's games if they
help, never their names, characters, art, sounds or levels.

## Working here

- Node 24.18.0 (`app/.nvmrc`). Dependencies are pinned to exact versions;
  install with `npm ci` only, inside `app/`. A new dependency needs a reason
  written in the design.
- The built page (`index.html`, `favicon.svg`, `assets/`) is made by
  `npm run site` in `app/`. Never edit it by hand, and never commit a
  source change without the build that goes with it.
- Run `npm run check` before handing off, and play any changed screen in a
  browser at a phone and an iPad size.
- Bump the version (in `app/package.json` and `app/src/version.ts`) with
  every published change, so a device's build can be told from the
  Grown-ups page.
- Write dates as `DD Month` or `DD Month YYYY`.
