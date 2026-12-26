# Hosting & Publishing Guide (all games)

This repo mostly holds small static games. Each game is a self-contained folder
with an `index.html` entry point. Signal & Steel (`memory44/`) is the exception:
its pass-and-play mode is static, while temporary online rooms use its small
Node server. Static games can be published through three channels:

A game is only published when it has a card on the landing page
(`index.html`). Games without a card stay in the repo but off the site, so
work in progress can be committed and backed up without going live.

1. **GitHub Pages** — free public link, good for playtesting.
2. **Cloudflare Pages** — free public link on a global CDN, good as the
   permanent home + custom domain.
3. **App stores (iOS / Android)** — native wrapper around the same folder.

Recommended rollout per game: GitHub Pages first (share + test), then
Cloudflare Pages as the canonical URL, then app stores once the game has
touch controls and saving.

Below, `<game>` means the game folder, e.g. `99nights`.

## 0. Per-game readiness checklist

A game is ready to publish when:

- [ ] It runs by serving its folder over HTTP, not just `file://`.
  Test locally with `python3 -m http.server` from the repo root, then open
  `http://localhost:8000/<game>/`.
- [ ] All asset/script paths are relative (no absolute `/...` paths, no
  localhost URLs), so the game works under any domain or sub-path.
- [ ] An **All games** control links same-tab to `../` and remains available
  during play, including in an iPad web app with no browser Back button.
  Static games include `../shared/site-home.css` and
  `../shared/site-home.js`; source-built apps provide the same behaviour in
  their app shell. The control and its exit actions are at least 56 × 56 CSS
  px and respect the safe-area insets.
- [ ] Mobile-ready (required for app stores, nice for web): touch controls,
  responsive viewport, no page scroll/zoom during play, audio unlocks on
  first touch.
- [ ] Progress can be saved (localStorage) — expected by store players.
- [ ] No third-party trackers/ads, especially for kids games (keeps Apple
  Kids-category review and privacy labels trivial).

## 1. GitHub Pages (free, fastest)

Best for: instant shareable link for testers.

- Repo must be public (private repos need a paid plan for Pages).
- We deploy with GitHub Actions (`.github/workflows/publish.yml`), not
  straight from the branch, so that only finished games go live. One-time
  setup: Settings → Pages → Build and deployment → Source: **GitHub Actions**.
- On every push to `main` the workflow runs `tools/build-site.sh`, which:
  1. reads the landing page and collects every card's `data-game` folder;
  2. stamps each card with the date of the last commit that touched that
     folder (`docs/` and `test/` don't count);
  3. copies `index.html`, the shared All games navigation assets and those
     folders into `_site/`, which is what gets published. A game's `app/`
     folder is left out (see "Games built from source" below). The build
     refuses a static published game that omits the shared navigation;
     source-built apps are checked in their own browser tests.
- A game is then live at `https://<user>.github.io/<repo>/<game>/`.
- HTTPS and a `<user>.github.io` domain are included. Custom domains are
  supported via a `CNAME` file + DNS record.
- Soft limits (~1 GB site, ~100 GB bandwidth/month) — plenty for these
  games. No preview URLs per pull request on the free flow.

To publish a new game: add its card to `index.html` with
`data-game="<folder>"` and an empty `<time datetime=""></time>`, run
`tools/build-site.sh` to fill in the date, commit, push. To unpublish a
game: remove its card. Actions in the workflow are pinned to commit SHAs;
bump them deliberately.

Deploy flow per release: merge to `main` → live in ~1 minute.

### Check the live site from Codex Cloud

Start a fresh **Games** task with Git limited to this repository. The only
extra host needed for this check is `makingmusic.github.io`. Keep general
internet access off. The site is public and needs no API key. These games
have no shared player database to query.

> Which games are live on our GitHub Pages site right now? Fetch the landing
> page and every linked game from this cloud computer. Report titles, dates,
> HTTP status and any differences from remote main. Check shared navigation
> and Gridlings assets too. Include the revision and UTC time. Read only.

1. Resolve `git ls-remote origin refs/heads/main` and compare with the
   [Pages run](https://github.com/makingmusic/games/actions/workflows/publish.yml)
   for the intended commit. Use a clean checkout with full history.
2. Run `bash tools/build-site.sh` in a disposable checkout. It refreshes
   `index.html` and replaces `_site/`. Compare the bytes served at the
   [live site](https://makingmusic.github.io/games/) with that output.
   Follow every card, the shared CSS and JS, and the favicon and hashed
   assets referenced by Gridlings. Derive the paths from the current build.
3. Check for HTTP 200 and matching content. Record redirects, missing
   files and mismatches. Check that remote main stayed at the same commit.
   A matching response alone cannot identify a documentation-only release.
   Verify the successful workflow run and its commit separately.
4. If the proxy returns 403, check the saved Games environment's additional
   domains for the exact host above. After any approved repair, save, reload
   and repeat in a new chat. A one-time exception applies only to that task.

Every push to `main` runs the public deployment, including documentation
changes. Use a review branch until release approval. After deployment,
repeat the checks and play through the changed games. For a bad release,
revert the change through the same reviewed workflow and verify again.

### Games built from source

Most games here are hand-written files that are served as they are. A game
that needs a build step (Gridlings: TypeScript, React, Vite) keeps its
source in `<game>/app/` and commits the built page (`index.html`, `assets/`)
beside it in `<game>/`. The website never runs a build: `tools/build-site.sh`
publishes the game folder without `app/`, and the card's date ignores
commits that touch only `app/`. Rebuild with the game's own script
(`npm run site` in `gridlings/app/`) and commit the source and the build
together. Dependencies are pinned to exact versions and installed with
`npm ci`.

## 2. Cloudflare Pages (free, permanent home)

Best for: the canonical public URL, custom domain, unlimited bandwidth.

Why it fits for each game's static mode: Pages serves static assets with
unlimited bandwidth on the free plan, plus free SSL, preview
deployments, and up to 100 projects per account — one project per game.

Setup (one Pages project per game):

1. Dashboard → Workers & Pages → Create application → Pages.
2. Either connect the GitHub repo (**Git integration**, auto-deploys on
   push — recommended) or use **Direct Upload** (drag-and-drop /
   `wrangler pages deploy` — note: a Direct Upload project cannot be
   converted to Git integration later, so prefer Git integration).
3. For Git integration in this monorepo: set the project's **Root
   directory** to `<game>` (e.g. `99nights`), build command empty, output
   directory `/`. Each game gets `https://<project>.pages.dev`.
4. CLI equivalent for manual deploys:
   `wrangler pages deploy <game> --project-name=<project>`
   after `wrangler login`.
5. Custom domain: Pages → Custom domains → add `play.<domain>` (or the
   apex). Free SSL certificate is automatic.

Free-tier limits that matter here: 20,000 files per site, 25 MiB per file,
500 Cloudflare-built builds/month (direct uploads don't count). Our games
are a dozen small files — nowhere near any limit.

Suggested URL scheme for all games:

- `https://<game>.pages.dev` (automatic), then
- `https://play.<yourdomain>/<game>/` or one domain per game.

## 3. App stores — iOS App Store + Google Play

Best for: iPad/iPhone/Android players; required for real mobile reach.

Approach: **Capacitor** wraps the existing game folder into a native app
with a fullscreen WebView. No rewrite — the web build stays the source of
truth, and web + store releases stay in sync.

Prerequisites (strict — stores will reject without these):

- Touch controls and mobile layout fully working (section 0 checklist).
- Save/resume via localStorage (WebView storage persists per app).
- App icons, splash screens, display name, and version per game.
- Privacy: no data collection → "No Data Collected" label (keep it that
  way — no analytics SDKs, no ads, especially for kids games).
- Apple's Kids category forbids third-party ads/analytics — our games
  comply by design; just don't add any.

iOS path:

1. One-time: Apple Developer Program enrollment ($99/year).
2. `npm install` Capacitor in a small wrapper per game pointing
   `webDir` at `<game>/`, `npx cap add ios`, open in Xcode.
3. TestFlight for testers, then App Store review (~1–3 days typical).

Android path:

1. One-time: Google Play developer account ($25 once).
2. Same Capacitor wrapper: `npx cap add android`, build signed AAB in
   Android Studio, Play review.

Stepping stone (optional, free): ship each game as an installable PWA
(manifest + icons + service worker — trivial here since games are fully
offline) so mobile players can Add to Home Screen without store review.

## 4. Release checklist (every game, every release)

- [ ] Played start-to-win on desktop + one mobile browser.
- [ ] Version bumped (visible in-game or filename, so testers confirm).
- [ ] Pushed to `main` → GitHub Pages updated.
- [ ] Cloudflare Pages production deploy green (or auto-deployed).
- [ ] If store build: Capacitor sync, TestFlight/Play internal track first.

## 5. Costs summary

| Channel          | Cost                                   |
|------------------|----------------------------------------|
| GitHub Pages     | free (public repo)                     |
| Cloudflare Pages | free (unlimited static bandwidth)      |
| Custom domain    | ~$10/year per domain (registrar)       |
| Apple App Store  | $99/year                               |
| Google Play      | $25 one-time                           |

## 6. Current games

| Game       | Folder      | Web status | Store status |
|------------|-------------|------------|--------------|
| 99 Nights  | `99nights/` | GitHub Pages: https://makingmusic.github.io/games/99nights/ | not yet |
| Escape the Cat Inside the Forest | `escapethecatinsidetheforest/` | GitHub Pages: https://makingmusic.github.io/games/escapethecatinsidetheforest/ | not yet |
| Elephanto | `elephanto/` | GitHub Pages: https://makingmusic.github.io/games/elephanto/ | not yet |
| Signal & Steel | `memory44/` | **not published** (work in progress; no card on the landing page). When ready: pass-and-play on GitHub Pages, Node host required for online rooms | not yet |
| Barry's Prison Run | `barrysprisonrun/` | GitHub Pages: https://makingmusic.github.io/games/barrysprisonrun/ | not yet |
| 100-Player Meme Maze | `100playermememaze/` | GitHub Pages: https://makingmusic.github.io/games/100playermememaze/ | not yet |
| Gridlings | `gridlings/` (built page, with its source in `gridlings/app/`) | GitHub Pages: https://makingmusic.github.io/games/gridlings/ | not yet |

Update this table as each game ships somewhere.
