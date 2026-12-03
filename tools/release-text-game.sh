#!/usr/bin/env bash
# One-shot publish for the text game ("1776: The Road to Independence").
#
#   tools/release-text-game.sh [commit message]
#
# Does the whole publish in a single pass:
#   1. builds the Vite app in sources/
#   2. syncs the built site into the Pages repo (index.html + assets/ + delegate-images/)
#   3. commits + pushes the Pages repo (main -> GitHub Pages)
#   4. pushes this repo's master to the Pages repo's "source" branch (source of truth)
#   5. waits for GitHub Pages and verifies the live bundle
#
# No second copy of the source tree is kept in the Pages repo any more: the source
# lives here and is pushed as the "source" branch.
set -euo pipefail

WS="/home/brandon/.openclaw/workspace/Declaration Game"
PAGES="/home/brandon/apps/1776TheRoadToIndependence"
MSG="${1:-Publish text game build}"
LIVE="https://olikahren.github.io/1776TheRoadToIndependence/"

export GIT_SSH_COMMAND="ssh -F /dev/null -i ~/.ssh/id_ed25519_github_declaration -o IdentitiesOnly=yes -o StrictHostKeyChecking=accept-new"

step() { printf '\n=== %s ===\n' "$1"; }

step "build"
cd "$WS/sources"
npm run build

step "sync built site into the Pages repo"
rm -rf "$PAGES/assets" "$PAGES/delegate-images"
cp -r dist/assets "$PAGES/assets"
cp -r dist/delegate-images "$PAGES/delegate-images"
cp dist/index.html "$PAGES/index.html"
cp dist/original-thirteen-colonies.png "$PAGES/original-thirteen-colonies.png"

step "check the built page uses relative asset paths"
# The site is a GitHub Pages *project* page under /1776TheRoadToIndependence/. Absolute
# "/assets/..." links would point at the domain root and 404, leaving a blank page.
if grep -q '"/assets/\|"/delegate-images/\|"/original-thirteen' "$PAGES/index.html"; then
  echo "FAIL: the built index.html uses absolute asset paths; it would not load on the Pages sub-path"
  grep -o '"/[a-z-]*/[^"]*"' "$PAGES/index.html" | head -5
  exit 1
fi
echo "  asset paths are relative"

step "commit + push the Pages repo"
cd "$PAGES"
git add -A
if git diff --cached --quiet; then
  echo "no site changes to publish"
else
  git commit -q -m "$MSG"
fi
git push -q origin main

step "push the source branch (source of truth)"
git -C "$WS" push -q pages master:refs/heads/source

step "verify the live site"
BUNDLE=$(grep -o 'index-[A-Za-z0-9_-]*\.js' "$PAGES/index.html" | head -1)
OK=0
for i in $(seq 1 12); do
  sleep 10
  LIVE_BUNDLE=$(curl -s "$LIVE" | grep -o 'index-[A-Za-z0-9_-]*\.js' | head -1 || true)
  CODE=$(curl -s -o /dev/null -w '%{http_code}' "$LIVE/assets/$BUNDLE" || true)
  echo "  live bundle: ${LIVE_BUNDLE:-none}  (want $BUNDLE, http $CODE)"
  if [ "$LIVE_BUNDLE" = "$BUNDLE" ] && [ "$CODE" = "200" ]; then OK=1; break; fi
done
[ "$OK" = "1" ] || { echo "LIVE VERIFY FAILED"; exit 1; }
echo
echo "published $BUNDLE -> $LIVE"

step "boot the live game in a browser"
# A 200 from the CDN only says the file exists. Load the page and check the app really mounts.
node "$WS/tools/verify-live.mjs" "$LIVE" || { echo "the live page does not work"; exit 1; }
echo
echo "published $BUNDLE -> $LIVE"
