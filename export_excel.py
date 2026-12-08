"""
Copyright:   © 2026 Magnata, Inc. All rights reserved.
File:        export_excel.py
Author:      Sudha Mantri
Company:     Magnata, Inc.
Date:        2026-12-08
Version:     1.0
Description: Saves the current seating as seating.xlsx (Seating, Layout,
             Notes, Check tabs) to look at in Excel. Only for looking: the
             app does not read it, and edits in it change nothing.
             Change tables with the pencil on admin.html instead.
Usage:       python3 export_excel.py
"""
import gather_guests

if __name__ == "__main__":
    if (gather_guests.HERE / "seating.xlsx").exists():
        if not input("seating.xlsx already exists. Overwrite it? (y/n) ").lower().startswith("y"):
            raise SystemExit("Stopped. Nothing changed.")
    gather_guests.main(save=True)
    print("-> seating.xlsx (for looking only - change tables with the pencil on admin.html)")
