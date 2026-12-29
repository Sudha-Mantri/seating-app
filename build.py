"""
Copyright:   © 2026 Magnata, Inc. All rights reserved.
File:        build.py
Author:      Sudha Mantri
Company:     Magnata, Inc.
Date:        2026-12-08
Version:     1.0
Description: Seats everyone (gather_guests.py: newest withjoy export + moves.json)
             and writes the data files the pages read. No Excel needed.
               data.js        -> guest page (index.html): events + table plans.
               g/<code>.js    -> one small file per guest, named with a SHA-256
                                 code of their "first last" name. A phone only
                                 downloads the files of the names typed on it.
               admin_data.js  -> admin page (admin.html). Has real names.
                                 Keep it on this laptop. NEVER publish it.
Usage:       python3 build.py
"""
import base64, hashlib, json, re, unicodedata, pathlib, openpyxl
import gather_guests

HERE = pathlib.Path(__file__).parent


def norm(first, last):
    s = unicodedata.normalize("NFKD", f"{first} {last}").encode("ascii", "ignore").decode()
    s = re.sub(r"[^a-z ]", "", s.lower())
    return re.sub(r"\s+", " ", s).strip()


def lock(text, k):
    """XOR the text with a SHA-256 keystream made from the guest's name; base64 out."""
    data = text.encode()
    stream = b"".join(hashlib.sha256(f"roster|{k}|{i}".encode()).digest()
                      for i in range(len(data) // 32 + 1))
    return base64.b64encode(bytes(x ^ y for x, y in zip(data, stream))).decode()


# Which event each dance is at. The guest page shows a dance only on that
# event's tab; a dance not listed here shows on every tab.
DANCE_EVENT = {
    "Family Dance Set": "Sangeet",
    "Friends Dance Set": "Sangeet",
    "Father Daughter Dance": "Reception",
    "Bride and Groom Dance": "Reception",
}


def dance_event(name, events):
    for k, ev in DANCE_EVENT.items():
        if name.startswith(k) and ev in events:
            return events.index(ev)
    return -1


PHOTO_SPECIAL = {51: "Sandhya", 53: "Sachi & Dia", 55: "Bride Family", 61: "Bride and Groom Parents"}


def main():
    wb = gather_guests.main()      # newest withjoy export + moves.json -> seating, in memory
    rows = list(wb["Seating"].iter_rows(values_only=True))
    head = [str(h).strip() if h else "" for h in rows[0]]
    ds_col = head.index("Dance Set")
    first_ev = ds_col + 1                         # event columns start after Dance Set
    tag_col = head.index("Tags")
    party_col = head.index("Party")
    events = [h for h in head[first_ev:] if h]

    layout = {e: {"L": [], "R": [], "type": {}, "seats": {}} for e in events}
    for r in list(wb["Layout"].iter_rows(values_only=True))[1:]:
        _, ev, t, typ, seats, s = r[:6]
        if ev in layout and t is not None:
            t = str(t)
            layout[ev]["L" if str(s).lower().startswith("l") else "R"].append(t)
            layout[ev]["type"][t] = typ or "Round"
            layout[ev]["seats"][t] = int(seats or 10)
    # how the plan is drawn (floor.js): open seating, or a small circle in the middle
    for ev in gather_guests.OPEN_EVENTS:
        if ev in layout:
            layout[ev]["open"] = True
    if "Sangeet" in layout:
        layout["Sangeet"]["center"] = "circle"

    # Moments (dance / speech times): moments.xlsx, one row per withjoy tag,
    # e.g.  Dance Set 1 | Sangeet | 8:15 PM | Your dance - come to the dance floor
    moments = []
    mf = HERE / "moments.xlsx"
    if mf.exists():
        for r in list(openpyxl.load_workbook(mf, data_only=True)["Moments"].iter_rows(values_only=True))[1:]:
            _, tag, ev, when, what = (list(r) + [None] * 5)[:5]
            if tag and ev in events:
                moments.append((str(tag).strip().lower(), events.index(ev), str(when or "").strip(), str(what or "").strip()))

    admin, keys = [], []
    for r in rows[1:]:
        first, last, grp = (r[1] or "").strip(), (r[2] or "").strip(), r[tag_col] or ""
        if not first and not last:
            continue
        tables = ["" if v is None else str(v) for v in r[first_ev:first_ev + len(events)]]
        name = re.sub(r"\s+", " ", f"{first} {last}").strip()
        tag_list = [x.strip() for x in str(grp).split("|") if x.strip()]
        tag_list += [x.strip() for x in str(r[ds_col] or "").split(",") if x.strip()]
        shown = ", ".join(x[2:] if x.startswith("0 ") else x for x in tag_list if x not in ("Room", "NEW") and "Dance" not in x)
        mine = [[e, w, what] for tag, e, w, what in moments if tag in [x.lower() for x in tag_list]]
        dance = str(r[ds_col] or "").strip()
        if dance:
            shown = (shown + " · " if shown else "") + dance   # admin search finds dance sets
        dances = [[dance_event(d.strip(), events), d.strip()] for d in dance.split(",") if d.strip()]
        party = str(r[party_col] or "").strip()   # exactly as withjoy has it, incl. person-invitee-… ids
        # Photo groups (Sudha 12/28): a bride-side guest's group = their Reception table (3-19),
        # plus the special groups tagged in withjoy "Photo 51/53/55/61".
        # Old tags still read until withjoy is retagged: Photo 1 -> 51, 3 -> 55 (family), 5 -> 53, 59 -> 61.
        recep = tables[events.index("Reception")] if "Reception" in events else ""
        photo = {int(recep)} if recep.isdigit() and int(recep) in gather_guests.BRIDE_TABLES else set()   # bride's tables only (3-19)
        for x in tag_list:
            m = re.fullmatch(r"Photo\s*(\d+)", x, re.I)
            if m:
                n = {1: 51, 3: 55, 5: 53, 59: 61}.get(int(m.group(1)), int(m.group(1)))
                if n in PHOTO_SPECIAL:
                    photo.add(n)
        photo = sorted(photo)
        admin.append({"n": name, "g": shown, "p": party, "t": tables, "x": mine, "d": dances, "ph": photo})
        keys.append(norm(first, last))

    # Tablemates: for each guest and event, the full names at their table,
    # locked with a key made from that guest's own name. The list only opens
    # after someone types a real name at that table.
    people = {}
    for a, k in zip(admin, keys):
        rosters = []
        for j in range(len(events)):
            t = a["t"][j]
            mates = sorted(b["n"] for b in admin if t and b["t"][j] == t)
            rosters.append(lock(json.dumps(mates), k) if t and t not in gather_guests.OPEN else "")   # open seating: no list
        people.setdefault(k, []).append(
            {"g": a["g"], "p": lock(json.dumps(a["p"]), k) if a["p"] else "",   # Party, locked like the rosters
             "t": a["t"], "m": rosters, "x": a["x"], "d": a["d"], "ph": a["ph"]})

    # data.js = events + table plans only, NO guests. Each guest is a separate
    # small file g/<code>.js; a phone downloads only the files for the names
    # typed on it. <code> = SHA-256 of "first last", so file names say nothing.
    pub = {"events": events, "layout": layout, "people": {}}
    (HERE / "data.js").write_text("window.SEATING=" + json.dumps(pub, separators=(",", ":")) + ";\n")
    gdir = HERE / "g"
    gdir.mkdir(exist_ok=True)
    for old in gdir.glob("*.js"):
        old.unlink()
    # One file per person. Same name twice (two Kiran Patels): the 1st is
    # sha256("kiran patel"), the 2nd sha256("kiran patel#2"), and so on.
    for k, recs in people.items():
        for n, r in enumerate(recs, 1):
            h = hashlib.sha256((k if n == 1 else f"{k}#{n}").encode()).hexdigest()
            (gdir / f"{h}.js").write_text(f'SEAT_LOAD("{h}",' + json.dumps([r], separators=(",", ":")) + ");\n")
    adm = {"events": events, "layout": layout, "guests": admin}
    (HERE / "admin_data.js").write_text("window.ADMIN=" + json.dumps(adm, separators=(",", ":")) + ";\n")
    print(f"{len(moments)} moments, {sum(1 for a in admin if a['x'])} guests with a moment")
    print(f"{len(admin)} guests, {len(events)} events -> data.js + g/ ({sum(len(v) for v in people.values())} guest files, public), "
          f"admin_data.js (private)")


if __name__ == "__main__":
    main()
