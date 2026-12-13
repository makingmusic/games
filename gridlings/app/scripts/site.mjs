// Put the built page where the website publishes it from: the game folder
// one level up (games/gridlings/). Run by `npm run site` after a build.
// Replaces index.html, favicon.svg and assets/ there, and nothing else:
// README.md, docs/ and this app/ folder are left alone.
import { cpSync, existsSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const app = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(app, 'dist');
const site = join(app, '..');

if (!existsSync(join(dist, 'index.html'))) {
  console.error('No build found: run `npm run build` first (or use `npm run site`).');
  process.exit(1);
}

for (const name of ['index.html', 'favicon.svg', 'assets']) rmSync(join(site, name), { recursive: true, force: true });
for (const name of readdirSync(dist)) cpSync(join(dist, name), join(site, name), { recursive: true });
console.log(`Copied the build to ${site}: ${readdirSync(dist).join(', ')}`);
