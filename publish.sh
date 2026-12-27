#!/bin/zsh
# Copyright:   © 2026 Magnata, Inc. All rights reserved.
# File:        publish.sh
# Author:      Sudha Mantri
# Company:     Magnata, Inc.
# Date:        2026-12-08
# Version:     1.0
# Description: Puts the guest page online (GitHub Pages, gh-pages branch).
#              Sends ONLY the files below. Admin/planner go up LOCKED
#              (admin_locked.js, login needed) - never admin_data.js,
#              logins.json, moves.json or any Excel/CSV.
#              Checks data.js has no readable names, then asks before sending.
# Usage:       ./publish.sh   (run ./update.sh first)
cd "${0:A:h}"
FILES=(index.html app.js floor.js sha256.js styles.css data.js couple.jpg g maps program
       admin.html planner.html staff.js login.js admin_locked.js)   # admin: names locked, login needed

remote=$(git remote get-url origin 2>/dev/null)
if [[ -z $remote ]]; then
  echo "  No GitHub repo connected yet - nothing sent."
  exit 1
fi
for f in $FILES; do [[ -e $f ]] || { echo "  Missing $f - nothing sent."; exit 1; }; done
if grep -rq '"n":' data.js g admin_locked.js; then           # admin data has readable names under "n"
  echo "  STOP: data.js or g/ has readable names in it. Nothing sent."; exit 1
fi

echo ""
echo "  Publishing to the INTERNET: $remote"
echo "  Files: $FILES"
echo "  data.js built: $(date -r data.js '+%a %b %d %I:%M %p')"
read "ok?  Are you sure? Guests will see this. (y/n) "
[[ $ok == [yY]* ]] || { echo "  Stopped. Nothing sent."; exit 0; }

tmp=$(mktemp -d)
cp -R $FILES "$tmp"/
cd "$tmp"
git init -q && git checkout -q -b gh-pages
git add -A
git -c user.name="Sudha Mantri" commit -q -m "Seating update $(date '+%Y-%m-%d %H:%M')"
git push -q -f "$remote" gh-pages && echo "  Done. Live in a minute or two." || echo "  Push failed - nothing changed online."
cd / && rm -rf "$tmp"
