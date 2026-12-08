#!/bin/zsh
# Copyright:   © 2026 Magnata, Inc. All rights reserved.
# File:        update.sh
# Author:      Sudha Mantri
# Company:     Magnata, Inc.
# Date:        2026-12-08
# Version:     1.0
# Description: Moves a new withjoy export from Downloads into guests/ (named
# downloaded_guest-list-DATE.csv), then rebuilds the seating.
# Same-day re-export: the earlier file is kept as "... old HHMM.csv".
# Asks before building. Puts nothing online (publish.sh does that).
cd "${0:A:h}"
for f in ~/Downloads/{downloaded_,}guest-list-20??-??-??.csv(N); do
  n=${f:t}; [[ $n == downloaded_* ]] || n="downloaded_$n"
  d="../Krishna And Yashan Wedding/guests/$n"
  if [[ -e $d ]]; then
    mv -n "$d" "../Krishna And Yashan Wedding/guests/${n:r} old $(date -r "$d" +%H%M).csv"
  fi
  mv -n "$f" "$d"
done
G="../Krishna And Yashan Wedding/guests"
latest=$(ls -t "$G"/downloaded_guest-list-20??-??-??.csv(N) 2>/dev/null | head -1)
moves=$(python3 -c "import json,pathlib;p=pathlib.Path('moves.json');print(len(json.loads(p.read_text() or '{}')) if p.exists() else 0)")
echo ""
echo "  withjoy export: ${latest:t}"
echo "  table moves:    $moves people (moves.json)"
read "ok?  Build data.js from these? (y/n) "
[[ $ok == [yY]* ]] || { echo "  Stopped. Nothing changed."; exit 0; }
python3 build.py && node lock_admin.js   # withjoy export + moves.json -> data.js (no Excel; python3 export_excel.py makes one)
echo "  Done. Check admin.html, then run ./publish.sh to put it online.
