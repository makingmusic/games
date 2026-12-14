#!/usr/bin/env bash
# Build the GitHub Pages site into _site/.
#
# The landing page (index.html) is the inventory: every card with a
# data-game="<folder>" attribute is published, along with the shared All games
# navigation assets. To publish a game, add its card; to keep a game off the
# site, leave it off.
#
# Each card's <time> is stamped with the date of the last commit that
# touched the game's folder. docs/, test/ and app/ don't count: they don't
# change what players get.
#
# A game that is built from source keeps that source in <game>/app/ and
# commits the built page beside it. app/ is never published.
#
# Run locally to refresh the dates before committing; the publish workflow
# runs it again on every push to main.
set -euo pipefail
cd "$(dirname "$0")/.."

games=$(grep -o 'data-game="[^"]*"' index.html | cut -d'"' -f2)

for g in $games; do
  [ -f "$g/index.html" ] || { echo "error: $g/index.html not found" >&2; exit 1; }
  if [ ! -d "$g/app" ] && ! grep -q 'src="../shared/site-home.js"' "$g/index.html"; then
    echo "error: $g is missing the shared All games navigation" >&2
    exit 1
  fi
  iso=$(git log -1 --format=%cs -- "$g" ":!$g/docs" ":!$g/test" ":!$g/app")
  human=$(git log -1 --date=format:'%d %B %Y' --format=%cd -- "$g" ":!$g/docs" ":!$g/test" ":!$g/app")
  G="$g" ISO="$iso" HUMAN="$human" perl -0777 -pi -e \
    's|(data-game="\Q$ENV{G}\E".*?<time datetime=")[^"]*(">)[^<]*(</time>)|${1}$ENV{ISO}${2}Published $ENV{HUMAN}${3}|s' \
    index.html
  echo "$g: published $human"
done

rm -rf _site
mkdir _site
cp index.html _site/
cp -R shared _site/
for g in $games; do
  mkdir "_site/$g"
  # Everything in the game's folder except app/ (source, and its node_modules).
  find "$g" -mindepth 1 -maxdepth 1 ! -name app -exec cp -R {} "_site/$g/" \;
done
echo "_site/ built with: $(echo $games | tr '\n' ' ')"
