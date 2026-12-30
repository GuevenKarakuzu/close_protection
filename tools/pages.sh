#!/bin/sh
# Stellt den aktuellen Stand auf GitHub Pages (Zweig gh-pages, immer genau ein Commit). Aufruf: sh tools/pages.sh
set -e
cd "$(dirname "$0")/.."; python3 tools/dist.py --web >/dev/null
export GIT_INDEX_FILE="$PWD/.git/index-pages"; rm -f "$GIT_INDEX_FILE"
git --work-tree=dist-web add -A -f .
C=$(git commit-tree "$(git write-tree)" -m "Webfassung von $(git rev-parse --short HEAD)"); rm -f "$GIT_INDEX_FILE"
git push -q --force origin "$C:refs/heads/gh-pages"; echo "gh-pages: $C"
