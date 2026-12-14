# games

A workspace for small games. Each game lives in its own subfolder.

```
games/
  shared/     # All games navigation, published beside every game
  <game-name>/
    docs/       # specs and coding-agent prompts
    app/        # only for a game built from source: the source (never published)
```

## Games

- **99nights** — "99 Nights": a forest rescue survival game. Original spec in `99nights/docs/original_specs.md`, build prompt in `99nights/docs/leprompt.md`.
- **100playermememaze** — "100-Player Meme Maze": a first-person 3D maze for kids — you + 99 helpers, one giant surprised meme cat, lava, plank bridges, lasers, a hidden button and a MASSIVE trophy. Design record in `100playermememaze/docs/`.
- **escapethecatinsidetheforest** — "Escape the Cat Inside the Forest": shoo the Cat with a flashlight, free 4 kids, survive 85 nights. Spec in `escapethecatinsidetheforest/docs/`, build prompt in `escapethecatinsidetheforest/leprompt.md`.
- **elephanto** — "Elephanto": a first-person arena brawler in the evil metal base. Design notes in `elephanto/docs/`.
- **gridlings** — "Gridlings": a maths game for a child of about seven. Hatch a monster of your own and help it grow clever: three-digit multiplication with boxes (the area model) and missing-digit puzzles, 22 stages. Built from source in `gridlings/app/` (TypeScript, React, Vite); the built page is committed beside it. Design in `gridlings/docs/design.md`, rules in `gridlings/AGENTS.md`.
- **memory44** — "Signal & Steel": an original two-player hex tactics game with pass-and-play and temporary online rooms. Product notes are in `memory44/docs/`. **Work in progress — not published.**

## Play online

Published to GitHub Pages from `main`. The landing page is the inventory:
it lists every published game with the date it was last published.

- Landing page: https://makingmusic.github.io/games/
- 99 Nights: https://makingmusic.github.io/games/99nights/
- Escape the Cat Inside the Forest: https://makingmusic.github.io/games/escapethecatinsidetheforest/
- Elephanto: https://makingmusic.github.io/games/elephanto/
- Barry's Prison Run: https://makingmusic.github.io/games/barrysprisonrun/
- 100-Player Meme Maze: https://makingmusic.github.io/games/100playermememaze/
- Gridlings: https://makingmusic.github.io/games/gridlings/

Only games with a card on the landing page (`index.html`) are put on the
site; everything else in the repo stays unpublished. Every published game
has an **All games** button that works without browser navigation, including
in an iPad web app. See [HOSTING.md](HOSTING.md) for the navigation contract
and how to publish a new game.

## Publishing

See [HOSTING.md](HOSTING.md) — GitHub Pages, Cloudflare Pages, and app
stores, same process for every game.
