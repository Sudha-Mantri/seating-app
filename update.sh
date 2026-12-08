#!/bin/zsh
# Copyright:   © 2026 Magnata, Inc. All rights reserved.
# File:        update.sh
# Author:      Sudha Mantri
# Company:     Magnata, Inc.
# Date:        2026-12-08
# Version:     1.0
# Description: Moves every withjoy export in Downloads (guest-list-*.csv) into
# guests/ as guest-list-DATE-HHMM.csv, and copies the newest one to
# guests/seating_app_guest_list_latest.csv. The program only ever reads seating_app_guest_list_latest.csv.
# Asks before building. Puts nothing online (publish.sh does that).
cd "${0:A:h}"
G="../Krishna And Yashan Wedding/guests"
for f in ~/Downloads/{downloaded_,}guest-list-*.csv(N.Om); do   # oldest first
  d="$G/guest-list-$(date -r "$f" +%Y-%m-%d-%H%M).csv"
  mv -n "$f" "$d" && cp "$d" "$G/seating_app_guest_list_latest.csv"
done
[[ -e "$G/seating_app_guest_list_latest.csv" ]] || { echo "  No seating_app_guest_list_latest.csv yet. Download the withjoy export first."; exit 1; }
latest="$G/seating_app_guest_list_latest.csv"
moves=$(python3 -c "import json,pathlib;p=pathlib.Path('moves.json');print(len(json.loads(p.read_text() or '{}')) if p.exists() else 0)")
echo ""
echo "  withjoy export: ${latest:t}"
echo "  table moves:    $moves people (moves.json)"
read "ok?  Build data.js from these? (y/n) "
[[ $ok == [yY]* ]] || { echo "  Stopped. Nothing changed."; exit 0; }
python3 build.py && node lock_admin.js   # withjoy export + moves.json -> data.js (no Excel; python3 export_excel.py makes one)
echo "  Done. Check admin.html, then run ./publish.sh to put it online."
