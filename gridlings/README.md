# Gridlings

A game that teaches a child of about seven to multiply three-digit numbers,
and to understand why it works. The child hatches a friendly monster of
their own (a Gridling), walks a trail of 22 short stages, answers on a big
number pad, and watches the Gridling grow big and clever on the sparks
their answers make. No clock, no ads, no trackers, no sign-in.

**Play:** <https://makingmusic.github.io/games/gridlings/>

**Status, 20 December 2026:** version 0.2.4 (shown at the bottom of the
game's Grown-ups page). [Design](docs/design.md) ·
[Rules for working on it](AGENTS.md)

The **All games** button returns to the games list without browser
navigation. During a round it asks before leaving; completed progress stays
saved.

## What is in this folder

```
gridlings/
  index.html, favicon.svg, assets/   the built page: this is what players get
  app/                               the source it is built from (not published)
  docs/design.md                     the goal, the learning progression, the decisions
  AGENTS.md                          rules for people and coding agents
```

Unlike the other games in this repository, Gridlings is built from source
(TypeScript, React, Vite). The built page is committed next to the source,
so the website needs no build step; `tools/build-site.sh` publishes the
folder without `app/`. **Do not edit `index.html` or `assets/` by hand.**

## Work on it

```sh
cd gridlings/app
npm ci
npm run dev        # http://localhost:5192/
```

To try it on an iPad or phone on the same Wi-Fi, run `npm run dev -- --host`
and open the "Network" address it prints.

`npm run check` runs lint, types, the tests and a production build.

## Publish a new version

```sh
cd gridlings/app
# bump "version" in package.json and VERSION in src/version.ts
npm run site       # check, build, and copy the build into gridlings/
cd ../..
git add gridlings
git commit
tools/build-site.sh   # refreshes the date on the landing-page card
git add index.html && git commit --amend --no-edit
git push              # live in about a minute
```

Progress on a device carries over between versions, because the save key
does not change.

## What a child does

0. **Their own Gridling.** The first visit starts with three eggs: pick
   one, tap it three times to crack it, and meet your Gridling. One screen
   then says what the game is for: solve puzzles to make sparks, and sparks
   make your Gridling grow big and clever.
1. **The trail.** Five lands, 22 stages. Tap the glowing stage. The child's
   Gridling and its brain bar sit at the top.
2. **A stage** is 6 questions (up to 2 more if some went badly). There is no
   clock. A lesson card explains the idea the first time.
3. **Answer** on the number pad and tap **Check**. Sparks pop into the
   brain bar at once, with a bonus from three right in a row. Tap the
   **speaker** to hear the buddy's words, and poke the Gridling to make it
   giggle.
4. **The lamp** shows the sum a different way every time it is tapped: 4
   rows of 9, then 9 rows of 4, then hops on a number line, then the 9
   broken into 5 and 4. Boxes get sticks of ten, squares of a hundred and
   repeated adding; puzzles get a new clue each time.
5. **Finish** to earn 1 to 3 stars, feed the sparks to the Gridling (it
   levels up through ten levels and gets glasses, a thinking cap, a medal
   and a crown), and tap open the stage's egg for a new friend.
6. **The Den** shows the child's Gridling with its ten levels, and every
   friend collected. **Feeding time** is extra practice that leans towards
   whatever went wrong most.

Grown-ups: hold the button at the bottom of the trail for two seconds to
see how each skill is going, open every stage for a look around, or start
again.

## What it teaches, in order

| Land | Stages | Idea |
| --- | --- | --- |
| Hatchling Hill | Tiny times, Tens trick, Hundreds trick, Break it up | Small tables; 30 × 4 is 12 tens; 246 = 200 + 40 + 6 |
| Boxwood | Two boxes, Bigger boxes, In your head, Lost digit | Two-digit × one-digit as two boxes, first with dots |
| Three-Peak | Three boxes, Big boxes, Zero inside, On your own, Lost digit 2 | Three-digit × one-digit as three boxes (× 2 to 5) |
| Big Times Bay | Big tables, Big times boxes, Big times solo, Lost multiplier | The 6 to 9 tables, then the same boxes with them |
| Puzzle Peaks | Two lost digits, Tile puzzle, Four boxes, Six boxes, Grand mix | Puzzles with one answer; two-digit multipliers |

The method throughout is place value and the area model: 246 × 3 is three
boxes, 200 × 3, 40 × 3 and 6 × 3, added up.

## Hints

A first miss gets a sentence about the likely slip (added instead of
multiplied, a carried ten left behind, place value forgotten, one part off;
"too big" or "too small" in a missing-digit puzzle). Each miss after that
shows the sum a different way (the same pictures the lamp gives), so a
child who did not get it one way sees another. After three misses on a box
(four on a single-answer question) the answer is filled in, and a similar,
gentler question is added to the end of the round.

## The source (`app/`)

```
app/
  shared/            the maths, no DOM, tested in Node
    rng.ts           seeded random numbers
    place.ts         place value and the area model (boxes)
    generate.ts      a question for a stage's Spec, a tier and a seed
    puzzle.ts        missing-digit and tile puzzles, with a brute-force solver
    check.ts         checking answers and naming slips
    numeric.ts       how a number question plays out: the hint ladder and
                     the different ways of seeing a sum (HelpView)
    puzzleplay.ts    how a puzzle plays out, and its clues
    round.ts         a round: tiers, second chances, stars, sparks
    progress.ts      the save, rewards, skill memory, the Gridling's levels
    curriculum.ts    the 5 lands and 22 stages
    creatures.ts     the 3 starter Gridlings and the 25 friends
  src/               the page (React)
    screens/         Intro, Trail, Play, NumberQuestion, PuzzleQuestion, Reward, Den, GrownUps
    components/      Gridling (drawn by code), HelpPicture, Boxes and Dots, Keypad, Buddy, PetBar, Icon
    words.ts         the buddy's sentences
    sound.ts         synthesised cues and the one sound switch
    speech.ts        "read to me"
    storage.ts       localStorage
  scripts/site.mjs   copies a build into the game folder
```

## Saving and privacy

Progress is kept in the browser's `localStorage` under
`gridlings:save:v1` (which Gridling is theirs, stars, sparks, per-skill and
per-fact statistics) and `gridlings:sound`. No name or email is asked for
or stored, and the page makes no request to anywhere but its own address.
Clearing the browser's site data clears the game.

## Not here yet

Progress shared between devices, the written column method, and testing on
a physical iPad. See "Later" in the [design](docs/design.md).
