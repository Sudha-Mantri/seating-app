"""
Copyright:   © 2026 Magnata, Inc. All rights reserved.
File:        gather_guests.py
Author:      Sudha Mantri
Company:     Magnata, Inc.
Date:        2026-12-08
Version:     1.0
Description: Builds the full guest list for seating = everyone who RSVP'd
             "Joyfully Accept" + everyone in a booked room (Christian's RL,
             New Bookings, Bride/Groom/Guest Rooms tabs), plus their party
             members. Writes a SAMPLE seating.xlsx with guessed tables:
             19 tables, 10 left of the dance floor (odd 1-19, bride's side)
             and 9 right (even 2-18, groom's side). Parties stay together.
             The "Check" tab lists room names not found on the withjoy list.
Usage:       build.py calls main() - the seating is worked out in memory, no
             file needed. python3 export_excel.py saves it as seating.xlsx
             when you want to look at it in Excel.
"""
import csv, json, re, unicodedata, pathlib, openpyxl
from openpyxl.styles import Font, PatternFill

HERE = pathlib.Path(__file__).parent
ROOT = HERE.parent / "Krishna And Yashan Wedding"   # guest exports + room tracking live here
# Always guests/seating_app_guest_list_latest.csv: update.sh copies each new withjoy export there.
GUESTS = ROOT / "guests" / "seating_app_guest_list_latest.csv"
ROOMS = ROOT / "Room Tracking" / "room requests.xlsx"
EVENTS = ["Welcome Dinner", "Haldi & Holi", "Sangeet", "Wedding Ceremony", "Wedding Lunch", "Reception"]
CEREMONY = "Wedding Ceremony"

# ---- Seating plan agreed with Sudha 12/27 (guests/Seating_Plan.png) ----
# The bride sits on the groom's left; they face the guests, so on the plan the
# groom and his guests are on the LEFT and the bride and hers on the RIGHT.
# Table events: groom even 2-22 (left), bride odd 3-19 (right), numbered top
# to bottom in columns; 2/4 and 3/5 are the long family tables by the couple.
TABLE_EVENTS = ["Reception"]   # numbered tables are for the Reception ONLY (Sudha 12/27)
GROOM_TABLES = list(range(2, 23, 2))     # 2..22
BRIDE_TABLES = list(range(3, 22, 2))     # 3..21 (21 = extra table for bride-side guests with no withjoy table, Sudha 12/28)
LONG_TABLES = {2, 3, 4, 5}
# who sits where at the table events (front tables first)
BUCKETS = [  # (groups, tables)
    ({"Groom Family", "Groom Extended Family", "Groom Family Friends"}, list(range(2, 19, 2))),
    ({"Groom Friends"}, [20, 22]),
    ({"Bride Family", "Bride Extended Family", "Bride Family Friends"}, [21]),   # bride side is all tagged in withjoy;
    (None, [21]),   # anyone on the bride side without a Table tag goes to the extra table 21
]
# Open-seating events: no table numbers. About 20 seats next to the couple are
# reserved for each family, everyone else sits anywhere.
OPEN_EVENTS = ["Welcome Dinner", "Haldi & Holi", "Sangeet", CEREMONY, "Wedding Lunch"]
OPEN_SEATS = {"Welcome Dinner": 200, "Haldi & Holi": 40, "Sangeet": 200, CEREMONY: 140, "Wedding Lunch": 140}
RESERVED_SEATS = 20
RES_GROOM, RES_BRIDE, OPEN_GROOM, OPEN_BRIDE = "RG", "RB", "OG", "OB"
OPEN = (OPEN_GROOM, OPEN_BRIDE)   # open seating always says which side
# withjoy table codes (even = groom, odd = bride); 1-22 are regular tables
WITHJOY_CODE = {"100": RES_GROOM, "101": RES_BRIDE, "102": OPEN_GROOM, "103": OPEN_BRIDE}

def withjoy_spot(code):
    """withjoy table -> app spot: '7' -> '7', '103' -> 'OB', blank -> ''."""
    c = str(code or "").strip()
    if c.endswith(".0"):
        c = c[:-2]
    return WITHJOY_CODE.get(c, c)
BRIDE_FAMILY = {"Bride Family", "Bride Extended Family", "Bride Family Friends"}
# Events seated in rows of chairs (Haldi faces the pergola, the ceremony faces the mandap)
ROW_EVENTS = ["Haldi & Holi", CEREMONY]
ROW_SIZE = 10   # chairs per row on each side of the aisle
TABLE_SIZE = 10
MIN_TABLES = 19   # every meal = 19 round-table equivalents (by seats: snake 2, square 1.2) (Sudha, 12/8)
# Fixed tables per event from the LINE rental quotes + decor v6:
#   (type, how many, seats each). Round tables of 10 are then added until
#   everyone fits with at least one spare seat.
FIXED = {
    "Welcome Dinner": [("Rectangular", 10, 10)],   # LN Feb 25: 10 Mora rectangular (seats not stated -> 10)
    "Sangeet":        [("Square", 6, 12)],         # LN Feb 26: 6 square Mora "for 12 people"
    "Wedding Lunch":  [],
    "Reception":      [("Serpentine", 2, 20)],     # decor v6: 2 serpentine "for 20 people"
}


COUPLE_TABLE = 1   # the bride and groom's own table, on the stage, at every meal


def event_tables(ev, n_left, n_right):
    """[(table#, type, seats, side)] for one meal.
    Both sides of the dance floor get the SAME number of tables (Sudha, 12/8).
    Fixed tables (snake / square / rectangular) are split evenly, front first;
    round tables of 10 are added in pairs until everyone fits (with a spare
    seat) and there are at least MIN_TABLES round-table equivalents.
    The bigger side's extra guests fill the back tables on the other side.
    Table 1 is always the couple's table on the stage, so guest tables start
    at 2 and alternate: 2 left, 3 right, 4 left, ..."""
    L, R = [], []
    for typ, count, seats in FIXED.get(ev, []):
        for k in range(count):
            (L if k % 2 == 0 else R).append((typ, seats))

    def seats_of(tables):
        return sum(seats for _, seats in tables)

    def units(tables):   # round-table equivalents by seats: snake 20 = 2, square 12 = 1.2, round 10 = 1
        return seats_of(tables) / TABLE_SIZE

    while (len(L) != len(R) or seats_of(L + R) < n_left + n_right + 1
           or units(L + R) < MIN_TABLES):
        (L if len(L) <= len(R) else R).append(("Round", TABLE_SIZE))
    out = []
    for k in range(len(L)):
        out += [L[k] + ("L",), R[k] + ("R",)]
    return [(i + 2, typ, seats, side) for i, (typ, seats, side) in enumerate(out)]


SKIP = {"tbd", "weddingfeb", "yashankrishna", "dr"}


def toks(s):
    s = unicodedata.normalize("NFKD", s or "").encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z ]", " ", s).split()


def room_names():
    wb = openpyxl.load_workbook(ROOMS, read_only=True, data_only=True)
    out = []

    def add(raw, where):
        for part in re.split(r"/|;|&| and ", str(raw or "")):
            part = part.strip().lstrip("*")
            if part:
                out.append((part, where))

    for sh in ["Christian RL 19 Nov", "Christian RL 19 Nov (2)"]:
        for r in wb[sh].iter_rows(values_only=True):
            if isinstance(r[0], (int, float)) and r[3]:
                add(r[3], sh); add(r[10], sh)
    for r in list(wb["New Bookings"].iter_rows(values_only=True))[2:]:
        if r[1]:
            add(r[1], "New Bookings"); add(r[2], "New Bookings")
    for sh in ["Bride Rooms", "Groom Rooms", "Guest Rooms"]:
        for r in list(wb[sh].iter_rows(values_only=True))[1:]:
            if r[3]:
                add(r[3], sh); add(r[10], sh)
    return out


def candidates(raw):
    """Possible (first, last) readings of 'Cole,Jeffrey,Mr' or 'Rekha manhar patel'."""
    if "," in raw:
        p = [x.strip() for x in raw.split(",")]
        a, b = toks(p[1] if len(p) > 1 else ""), toks(p[0])
        yield from [(a, b), (b, a)]
    else:
        w = toks(raw)
        yield (w[:1], w[1:])
        for f in w[:-1]:
            yield ([f], w[-1:])


def main(save=False):
    print("Using", GUESTS.name)
    g = list(csv.DictReader(open(GUESTS, encoding="utf-8-sig")))
    by_full, by_fl = {}, {}
    for x in g:
        f, l = toks(x["First Name"]), toks(x["Last Name"])
        by_full.setdefault((" ".join(f), " ".join(l)), []).append(x)
        if f and l:
            by_fl.setdefault((f[0], l[-1]), []).append(x)

    def tags(x):
        """withjoy tags as a list: "Bride Friends|Room|Dance Set 1" -> [...]"""
        return [t.strip() for t in x["Tags (Optional)"].split("|") if t.strip()]

    def has_room_tag(x):
        return "Room" in tags(x)
    # Seated = RSVP'd "Joyfully Accept" OR withjoy "Room" tag OR a booking in
    # the room sheet (theirs or their party's), unless they declined (Sudha, 12/8).
    # A withjoy "Table …" tag comes first: anyone with one is seated, whatever
    # their RSVP (Sudha 12/27). Everyone else: the rules below.
    has_table_tag = lambda x: any(t.startswith("Table ") for t in tags(x))
    chosen = {x["ID"]: x for x in g
              if has_table_tag(x) or x["RSVP"] == "Joyfully Accept"
              or (x["RSVP"] != "Regretfully Decline" and has_room_tag(x))}
    unmatched, booked = [], []
    for raw, where in room_names():
        hit = None
        for f, l in candidates(raw):
            if not f or not l or set(f + l) & SKIP:
                continue
            m = by_full.get((" ".join(f), " ".join(l))) or by_fl.get((f[0], l[-1]))
            if m and len(m) == 1:
                hit = m[0]; break
        if hit:
            booked.append(hit)
            if hit["RSVP"] != "Regretfully Decline":
                chosen[hit["ID"]] = hit           # booked in the room sheet
        elif not set(toks(raw)) & SKIP:
            unmatched.append((raw, where))

    parties = {}
    for x in g:
        if x["Party (Optional)"]:
            parties.setdefault(x["Party (Optional)"], []).append(x)

    # A room = a table: everyone in the withjoy party of someone booked in the
    # room sheet OR Room-tagged shares that room, so they are seated too
    # (unless they declined). Sudha 12/8.
    for x in booked + [x for x in g if has_room_tag(x) and x["RSVP"] != "Regretfully Decline"]:
        for y in parties.get(x["Party (Optional)"], []):
            if y["RSVP"] != "Regretfully Decline":
                chosen[y["ID"]] = y

    # Not coming, whatever withjoy says (Sudha 12/29).
    NOT_COMING = {"Mayra Baez", "Niharika Vaish", "SriLakshmi Uppalapati", "Venu Uppalapati"}
    chosen = {k: x for k, x in chosen.items()
              if f'{x["First Name"].strip()} {x["Last Name"].strip()}' not in NOT_COMING}

    def group(x):
        """Seating group = the last Bride.../Groom... tag. Other tags (Room, NEW,
        Dance Set 1, Speech...) are ignored, so adding them never moves anyone."""
        t = [p[2:] if p.startswith("0 ") else p for p in tags(x)]
        t = [p.replace("Be=rude", "Bride") for p in t]   # withjoy typo
        t = [p for p in t if p.startswith(("Bride", "Groom")) and "Dance" not in p]   # "Bride and Groom Dance" is a dance, not a side
        if t:
            return t[-1]
        # plus-one with no Bride/Groom tag (e.g. Ali Lin): use their party partner's group
        for y in parties.get(x["Party (Optional)"], []):
            if y is not x and any(q.startswith(("Bride", "Groom", "0 ")) for q in tags(y)):
                return group(y)
        return "Guest"

    # vendors (planners, DJ, photographer, pandit) are working, not seated guests
    # none of the 13 vendors (planners, DJ, photo, pandit...) get a table
    guests = [x for x in chosen.values() if not any(t.startswith("Vendor") for t in tags(x))]
    # the bride and groom have their own seats: the couple's table in front of
    # the stage at meals, at the pergola / mandap for Haldi and the ceremony.
    couple = [x for x in guests if {"Bride", "Groom"} & set(tags(x))]
    groups = {}
    for x in guests:
        if x not in couple:
            groups.setdefault(x["Party (Optional)"] or x["ID"], []).append(x)

    # The couple sit together at table 1 (left, front) with the bride's family;
    # the groom's family is at table 2 (right, front). Then each side fills
    # outward group by group, so family sits with family and friends with friends.
    COUPLE = {"Bride", "Groom"}
    ORDER = {"L": ["Bride", "Bride Family", "Bride Extended Family", "Bride Family Friends",
                   "Bride Friends", "Bride Abhyasi Friends"],
             "R": ["Groom Family", "Groom Extended Family", "Groom Family Friends", "Groom Friends"]}

    def side_of(p):
        g0 = group(p[0])
        return "L" if g0 in COUPLE or g0.startswith("Bride") else "R"

    def rank(p):
        s, g0 = side_of(p), group(p[0])
        g0 = "Bride" if g0 in COUPLE else g0
        return ORDER[s].index(g0) if g0 in ORDER[s] else len(ORDER[s])

    seat = {x["ID"]: [""] * len(EVENTS) for x in guests}
    # the couple: table 1 at the meals and the lunch, at the pergola / mandap otherwise
    for x in couple:
        seat[x["ID"]] = ["" if ev in ("Haldi & Holi", CEREMONY) else COUPLE_TABLE for ev in EVENTS]

    # ---- withjoy table tags (Sudha 12/27): "Table 7" = table at Welcome Dinner,
    # Sangeet and Reception; "Table Reserved – Bride's Family", "Table Open
    # Seating – Groom's Side" etc. = spot at Haldi, Ceremony and Lunch.
    def table_tag(x):
        for t in tags(x):
            n = t[6:].strip() if t.startswith("Table ") else ""
            if n.isdigit() and n != str(COUPLE_TABLE):
                return int(n)
        return None

    def open_tag(x):
        for t in tags(x):
            s = t[6:].lower() if t.startswith("Table ") else ""
            if "reserved" in s:
                return RES_BRIDE if "bride" in s else RES_GROOM
            if "open" in s:
                return OPEN_BRIDE if "bride" in s else OPEN_GROOM
        return None

    # ---- Table events (Seating_Plan.png): fixed tables, groups to their tables ----
    sort_key = lambda p: (rank(p), group(p[0]), -len(p), p[0]["Last Name"].lower())
    tables_by_event = {}
    for ei, ev in enumerate(TABLE_EVENTS):
        ei = EVENTS.index(ev)
        tables = [(t, "Rectangular" if t in LONG_TABLES else "Round", TABLE_SIZE, "L") for t in GROOM_TABLES] + \
                 [(t, "Rectangular" if t in LONG_TABLES else "Round", TABLE_SIZE, "R") for t in BRIDE_TABLES]
        tables_by_event[ev] = tables
        fill = {t: 0 for t, *_ in tables}
        # withjoy "Table N" tags win; only people without one are seated automatically
        for p in groups.values():
            for x in p:
                t = table_tag(x)
                if t is not None:
                    seat[x["ID"]][ei] = t
                    fill[t] = fill.get(t, 0) + 1
        for grps, own in BUCKETS:
            if grps is None:
                ps = [p for p in groups.values() if side_of(p) == "L" and group(p[0]) not in BRIDE_FAMILY | COUPLE]
            else:
                ps = [p for p in groups.values() if group(p[0]) in grps]
            ps = [[x for x in p if table_tag(x) is None] for p in ps]
            ps = [p for p in ps if p]
            side = BRIDE_TABLES if own[0] % 2 else GROOM_TABLES
            for p in sorted(ps, key=sort_key):
                # its own tables first, then any table on the same side with room, front to back
                t = next((t for t in own + side if fill[t] + len(p) <= TABLE_SIZE), own[-1])
                fill[t] += len(p)
                for x in p:
                    seat[x["ID"]][ei] = t

    # ---- Open-seating events: ~20 reserved per family next to the couple ----
    # Groom's reserved = immediate family (tag Groom Family) + the Thakkars and
    # their party. Bride's reserved = bride's family + family friends (Sudha 12/27).
    # Reserved = withjoy tag "Reserved" on the person (any case). Side = their
    # side (bride = L internally, groom = R). Until the first export with a
    # Reserved tag arrives, the old group rule below is used.
    # withjoy "Table Reserved – …" / "Table Open Seating – …" tags win; untagged
    # people get the old rule below (Sudha 12/27).
    tagged_side = {side_of(p) for p in groups.values() for x in p if open_tag(x)}
    def reserved(p, x):
        bride = side_of(p) == "L"
        if open_tag(x):
            return open_tag(x)
        if bride:
            res = group(p[0]) in BRIDE_FAMILY
        else:
            res = any(group(y) == "Groom Family" or "thakkar" in y["Last Name"].lower() for y in p)
        if res:
            return RES_BRIDE if bride else RES_GROOM
        return OPEN_BRIDE if bride else OPEN_GROOM
    for ev in OPEN_EVENTS:
        ei = EVENTS.index(ev)
        for p in groups.values():
            for x in p:
                seat[x["ID"]][ei] = reserved(p, x)

    # ---- old automatic seating (kept, not used any more) ----
    for ei, ev in enumerate(EVENTS):
        if True:   # replaced by the plan above (12/27)
            continue
        n_side = {s: sum(len(p) for p in groups.values() if side_of(p) == s) for s in "LR"}
        tables = event_tables(ev, n_side["L"], n_side["R"])
        tables_by_event[ev] = tables
        cap = {t: seats for t, _, seats, _ in tables}
        left = [t for t, _, _, side in tables if side == "L"]
        right = [t for t, _, _, side in tables if side == "R"]
        fill = {t: 0 for t in cap}
        for s, own, other in (("L", left, right), ("R", right, left)):
            ps = sorted([p for p in groups.values() if side_of(p) == s],
                        key=lambda p: (rank(p), group(p[0]), -len(p), p[0]["Last Name"].lower()))
            for p in ps:
                # first table on this side (front to back) with room; overflow to the other side.
                # Tables 2-3 (front, next to the stage) only take immediate family.
                t = next((t for t in own + [o for o in other if o > 3]
                          if fill[t] + len(p) <= cap[t] and (t > 3 or rank(p) <= 1)), own[-1])
                fill[t] += len(p)
                for x in p:
                    seat[x["ID"]][ei] = t

    # Row events (Haldi, Wedding ceremony): rows facing the pergola / mandap.
    # Bride's side (L) = bride's family in front, then bride's friends;
    # groom's side (R) the same. Rows hold 10; a party stays in one row.
    # The couple are at the front (pergola / mandap).
    # Both sides get the same number of rows; a side's extra parties take
    # the back rows on the other side.
    rows_used = {}
    for ev in []:   # rows replaced by open seating (12/27)
        ci = EVENTS.index(ev)
        front = [x for p in groups.values() if group(p[0]) in COUPLE | {"Vendor Pandit"} for x in p]
        for x in front:
            seat[x["ID"]][ci] = ""                    # at the pergola / mandap
        order = {s: sorted([p for p in groups.values() if side_of(p) == s
                            and group(p[0]) not in COUPLE | {"Vendor Pandit"}],
                           key=lambda p: (rank(p), group(p[0]), -len(p), p[0]["Last Name"].lower()))
                 for s in "LR"}
        n = -(-sum(len(p) for s in "LR" for p in order[s]) // (2 * ROW_SIZE))   # rows per side, first try
        while True:
            fill = {s: [0] * n for s in "LR"}
            where, left_over = {}, []
            for s in "LR":
                for p in order[s]:
                    r = next((i for i in range(n) if fill[s][i] + len(p) <= ROW_SIZE), None)
                    if r is None:
                        left_over.append((s, p))
                    else:
                        fill[s][r] += len(p); where[id(p)] = (s, r)
            for s, p in left_over:                     # overflow: back rows, other side
                o = "R" if s == "L" else "L"
                r = next((i for i in reversed(range(n)) if fill[o][i] + len(p) <= ROW_SIZE), None)
                if r is None:
                    break
                fill[o][r] += len(p); where[id(p)] = (o, r)
            else:
                break
            n += 1
        for s in "LR":
            for p in order[s]:
                side, r = where[id(p)]
                for x in p:
                    seat[x["ID"]][ci] = f"{side}{r + 1}"
        rows_used[ev] = {"L": n, "R": n}

    # withjoy friend-set tags ARE the friends dance sets:
    #   "Bride College Friend Set 1" -> Friends Dance Set 1, "... Friend Set 2" -> 2, ...
    # "Family Dance Set N" tags are used as they are.
    def dance_set(x):
        sets = {f"Friends Dance Set {m.group(1)}" for t in tags(x)
                for m in [re.search(r"Friend Set (\d+)", t)] if m}
        sets |= {t for t in tags(x) if "Dance" in t}
        return ", ".join(sorted(sets))

    # Bride's family (Sudha 12/8): the elders all at one table/row, the
    # youngsters (tag "Family Dance Set 3") all at the next one.
    fam = [x for x in guests if group(x) in ("Bride Family", "Bride Extended Family")]
    young = [x for x in fam if "Family Dance Set 3" in tags(x)]
    old = [x for x in fam if x not in young]
    spot = lambda v: (str(v)[:1].isalpha(), int(re.sub(r"\D", "", str(v)) or 0))
    for e in range(len(EVENTS)):
        used = sorted({seat[x["ID"]][e] for x in fam if seat[x["ID"]][e] != ""}, key=spot)
        if len(used) >= 2 and old and young:
            for x in old:
                seat[x["ID"]][e] = used[0]
            for x in young:
                seat[x["ID"]][e] = used[1]
        # rows hold 10: if the youngsters' row is now over, move the extra
        # non-family guests (last first) up into the elders' row
        if len(used) >= 2 and str(used[0])[:1].isalpha():
            # only people sitting there alone (no party member in that row), so couples stay together
            row = [x for x in guests if seat[x["ID"]][e] == used[1]]
            others = [x for x in row if x not in fam and not (x["Party (Optional)"] and
                      sum(1 for y in row if y["Party (Optional)"] == x["Party (Optional)"]) > 1)]
            while sum(1 for x in guests if seat[x["ID"]][e] == used[1]) > 10 and others \
                    and sum(1 for x in guests if seat[x["ID"]][e] == used[0]) < 10:
                seat[others.pop()["ID"]][e] = used[0]

    # Table moves made on the admin page (✏️ -> moves.json), applied on top of
    # the automatic seating so they survive every new export. "" = no table.
    mf = HERE / "moves.json"
    if mf.exists():
        moves = json.loads(mf.read_text() or "{}")
        # key = "First Last | Party" (or just the name if no Party): name + Party is the primary key
        def mkey(x):
            n = re.sub(r"\s+", " ", f"{x['First Name']} {x['Last Name']}").strip()
            p = x["Party (Optional)"].strip()
            return f"{n} | {p}" if p else n
        by_name = {mkey(x): x for x in guests}
        done, gone = 0, []
        for name, evs in moves.items():
            x = by_name.get(name)
            if not x:
                gone.append(name); continue          # declined / removed on withjoy: move is dropped
            for ev, t in evs.items():
                if ev in EVENTS:
                    seat[x["ID"]][EVENTS.index(ev)] = int(t) if str(t).isdigit() else t; done += 1
        print(f"{done} table moves applied from moves.json" + (f"; not on the guest list any more: {', '.join(gone)}" if gone else ""))

    wb = openpyxl.Workbook()
    hf, hfill = Font(bold=True, color="FFE591"), PatternFill("solid", fgColor="06425A")
    ws = wb.active; ws.title = "Seating"
    ws.append(["#", "First Name", "Last Name", "Tags", "Party", "Dance Set"] + EVENTS)
    guests.sort(key=lambda x: (x["Last Name"].lower(), x["First Name"].lower()))
    for i, x in enumerate(guests, 1):
        ws.append([i, x["First Name"].strip(), x["Last Name"].strip(),
                   x["Tags (Optional)"].strip(),
                   x["Party (Optional)"].strip(), dance_set(x)] + seat[x["ID"]])   # exactly as withjoy has it
    for col, w in zip("ABCDEFGHIJKL", [5, 16, 18, 30, 30, 20, 15, 13, 10, 17, 14, 11]):
        ws.column_dimensions[col].width = w

    lay = wb.create_sheet("Layout")
    lay.append(["#", "Event", "Table", "Type", "Seats", "Side of dance floor"])
    n = 0
    for ev in EVENTS:
        if ev in OPEN_EVENTS:
            for t, typ, seats, side in ((RES_GROOM, "Reserved", RESERVED_SEATS, "Left"),
                                        (RES_BRIDE, "Reserved", RESERVED_SEATS, "Right"),
                                        (OPEN_GROOM, "Open", OPEN_SEATS[ev] // 2, "Left"),
                                        (OPEN_BRIDE, "Open", OPEN_SEATS[ev] // 2, "Right")):
                n += 1
                lay.append([n, ev, t, typ, seats, side])
            continue
        for t, typ, seats, side in tables_by_event[ev]:
            n += 1
            lay.append([n, ev, t, typ, seats, "Left" if side == "L" else "Right"])
    for col, w in zip("ABCDEF", [5, 16, 8, 14, 8, 20]):
        lay.column_dimensions[col].width = w

    notes = wb.create_sheet("Notes")
    notes.append(["#", "Note"])
    for i, n in enumerate([
        "Vendors: 13 people in 6 rooms (Christian's RL 19 Nov). They are working, NOT seated with guests.",
        "Planners: 2 rooms, 4 people - Jennyfer Reyes, Lilly Cruz, Jorge Espinoza, Paulina Romero.",
        "Photography: 1 room, 2 people - Gareth Davies, Luis Alberto Vazquez Alvarez.",
        "Room 70420557: 3 people - Pedro Chagoya Balam, David Rivero Ek, Vanessa Cuxin Dominguez (vendor not stated - ask).",
        "DJ: 1 room, 3 people - Samir Thaker, Ravjeet Singh, Rajin Saini.",
        "No tables are assigned to any of the 13 vendors, including Pandit Dharmasetu (he can sit with Sudha if needed).",
        "Seated count = 180 guests (144 accepted + 36 with a room but no RSVP). Tables per event differ - see Layout tab.",
    ], 1):
        notes.append([i, n])
    notes.column_dimensions["B"].width = 110

    chk = wb.create_sheet("Check")
    chk.append(["#", "Room name not found on the guest list", "Room source"])
    for i, (raw, where) in enumerate(sorted(set(unmatched)), 1):
        chk.append([i, raw, where])
    chk.column_dimensions["B"].width = 42; chk.column_dimensions["C"].width = 24

    for s in wb.worksheets:
        for c in s[1]:
            c.font, c.fill = hf, hfill
        s.freeze_panes = "B2"
    if save:
        wb.save(HERE / "seating.xlsx")

    acc = sum(1 for x in guests if x["RSVP"] == "Joyfully Accept")
    print(f"{len(guests)} guests ({acc} accepted + {len(guests)-acc} room/party without RSVP)")
    for ev, tables in tables_by_event.items():
        nl = sum(1 for *_, side in tables if side == "L")
        print(f"  {ev}: {len(tables)} tables ({nl} groom side, {len(tables) - nl} bride side), "
              f"{sum(s for _, _, s, _ in tables)} seats")
    for ev, ru in rows_used.items():
        print(f"  {ev}: {ru['L']} bride's rows + {ru['R']} groom's rows")
    print(f"{len(set(unmatched))} room names to check (Check tab)")
    return wb


if __name__ == "__main__":
    main(save=True)
