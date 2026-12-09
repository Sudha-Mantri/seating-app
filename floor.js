/**
 * Copyright:   © 2026 Magnata, Inc. All rights reserved.
 * File:        floor.js
 * Author:      Sudha Mantri
 * Company:     Magnata, Inc.
 * Date:        2026-12-08
 * Version:     1.0
 * Description: Draws the floor plan as an SVG, with table shapes modeled on
 *              the decor proposal (v6) and LINE rental quotes:
 *                Round       - round table, chairs all around
 *                Square      - square table, chairs on all four sides
 *                Rectangular - long wooden table, chairs on both long sides
 *                Serpentine  - long curvy S-shaped table, chairs both sides
 *                Sofa        - lounge sofa set
 *              Stage on top; white dance floor with a gold circle and rays in
 *              the middle; odd tables left, even right, lowest numbers nearest
 *              the stage. The chosen table glows gold.
 *              floorSVG(layout, highlight, opts) -> SVG string
 *                layout:      {L:[...], R:[...], type:{t:type}, seats:{t:n}}
 *                highlight:   table number to glow, or null
 *                opts.also:   other tables to mark (the rest of the people you added)
 *                opts.counts: {table: people} -> empty chairs show (admin)
 *                opts.click:  true -> tables get data-t for click handling
 */
function floorSVG(layout, highlight, opts) {
  opts = opts || {};
  const gold = '#FFE591', deep = '#c9a24f', teal = opts.accent || '#06425A';
  // opts.dark (guest page): dark floor, light tables, the chosen table in gold
  const cream = opts.dark ? '#0D4C62' : '#FAF2DB', ink = opts.dark ? '#E9D9A6' : '#8a7448';
  const hi = opts.dark ? gold : teal, hiText = opts.dark ? '#06425A' : gold;
  const L = layout.L || [], R = layout.R || [];
  // Place tables 3 per row on each side, front to back (col 0 = next to the
  // dance floor). A snake (serpentine) table runs alongside the dance floor,
  // parallel to it, so it takes the inner column for 2 rows.
  const typeOf = t => String((layout.type || {})[t] || 'Round').toLowerCase();
  const place = list => {
    const used = new Set(), out = [], key = (r, c) => r + ',' + c;
    list.filter(t => typeOf(t) === 'serpentine').forEach(t => {
      let r = 0;
      while (used.has(key(r, 0)) || used.has(key(r + 1, 0))) r++;
      used.add(key(r, 0)); used.add(key(r + 1, 0));
      out.push({ t, row: r + .5, col: 0 });
    });
    let i = 0;
    list.filter(t => typeOf(t) !== 'serpentine').forEach(t => {
      while (used.has(key(Math.floor(i / 3), i % 3))) i++;
      used.add(key(Math.floor(i / 3), i % 3));
      out.push({ t, row: Math.floor(i / 3), col: i % 3 }); i++;
    });
    const rows = Math.max(0, ...[...used].map(k => +k.split(',')[0])) + 1;
    return { out, rows };
  };
  const PL = place(L), PR = place(R);
  const rows = Math.max(PL.rows, PR.rows, 1);
  const W = 356, top = 98, gap = 70, H = top + (rows - 1) * gap + 70;
  const xsL = [133, 81, 29], xsR = [223, 275, 327];
  const uid = 'f' + Math.random().toString(36).slice(2, 7);
  const fx = n => n.toFixed(1);

  let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block">
  <defs>
    <radialGradient id="${uid}g"><stop offset="0" stop-color="${gold}" stop-opacity="1"/><stop offset=".55" stop-color="${gold}" stop-opacity=".55"/><stop offset="1" stop-color="${gold}" stop-opacity="0"/></radialGradient>
    <linearGradient id="${uid}w" x1="0" x2="1"><stop offset="0" stop-color="#c79a6b"/><stop offset="1" stop-color="#a87a4c"/></linearGradient>
    <linearGradient id="${uid}d" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#efe8d8"/></linearGradient>
    <filter id="${uid}s" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="1.2" stdDeviation="1.2" flood-color="#5a4a2a" flood-opacity=".28"/></filter>
  </defs>
  <rect x="0" y="0" width="${W}" height="${H}" rx="14" fill="${cream}"/>
  <rect x="98" y="6" width="160" height="50" rx="9" fill="${teal}" stroke="${opts.dark ? gold : teal}"/>
  <text x="178" y="22" text-anchor="middle" font-family="Georgia,serif" font-size="12" fill="${gold}" letter-spacing="2">\u2726 STAGE \u2726</text>`;
  s += coupleTable(178, 40, highlight, opts);

  // dance floor: glossy white square, gold circle in the centre, gold rays (decor v6)
  const dfY = 66, dfH = H - 104, cx = 178, cy = dfY + dfH / 2;
  s += `<rect x="160" y="${dfY}" width="36" height="${dfH}" rx="6" fill="url(#${uid}d)" stroke="${deep}" stroke-width="1.2" filter="url(#${uid}s)"/>`;
  s += `<circle cx="${cx}" cy="${cy}" r="11" fill="none" stroke="${deep}" stroke-width=".8"/>
  <circle cx="${cx}" cy="${cy}" r="6" fill="${gold}" stroke="${deep}" stroke-width=".8"/>
  <text x="${cx}" y="${dfY + 15}" text-anchor="middle" font-family="Georgia,serif" font-size="8.5" fill="#8a7448">Dance</text><text x="${cx}" y="${dfY + 25}" text-anchor="middle" font-family="Georgia,serif" font-size="8.5" fill="#8a7448">floor</text>`;

  // a chair: little rounded seat with a backrest, turned to face the table
  const chair = (x, y, ang, me, empty, r) => {
    r = r || 3.3;
    if (empty) return `<circle cx="${fx(x)}" cy="${fx(y)}" r="${r - .2}" fill="${OPEN_SEAT}"/>`;   // open seat = red dot
    return `<circle cx="${fx(x)}" cy="${fx(y)}" r="${r}" fill="${me ? hi : '#dcc89a'}"/>`;
  };

  // centrepiece: tiny flower cluster
  const flower = (x, y, me) => {
    let f = '';
    for (let i = 0; i < 5; i++) {
      const a = i * 2 * Math.PI / 5;
      f += `<circle cx="${fx(x + 2.6 * Math.cos(a))}" cy="${fx(y + 2.6 * Math.sin(a))}" r="1.8" fill="${me ? '#fff' : '#f0b54a'}"/>`;
    }
    return f + `<circle cx="${x}" cy="${y}" r="1.4" fill="${me ? hi : '#b8651d'}"/>`;
  };

  // chair positions + table shape for each type
  function table(type, x, y, total, me) {
    const t = (type || 'round').toLowerCase(), seats = [];
    const cloth = me ? hi : '#fff', edge = me ? hi : deep, sw = me ? 1.5 : 1;
    let shape;
    if (t === 'rectangular') {
      const per = Math.ceil(total / 2), h = 40;
      for (let i = 0; i < per; i++) {
        const yy = y - h / 2 + h * (i + .5) / per;
        seats.push([x - 14, yy, 0], [x + 14, yy, Math.PI]);
      }
      shape = `<rect x="${x - 8}" y="${y - h / 2 - 2}" width="16" height="${h + 4}" rx="2.5" fill="${me ? hi : '#fbf6ea'}" stroke="${edge}" stroke-width="${sw}"/>`;
    } else if (t === 'serpentine') {
      // long smooth S-wave running front-to-back, beside the dance floor; chairs on both sides
      const per = Math.ceil(total / 2), h = 118, amp = 5;
      const xOff = yy => amp * Math.sin((yy - y) / h * 2 * Math.PI);
      for (let i = 0; i < per; i++) {
        const yy = y - h / 2 + h * (i + .5) / per;
        seats.push([x + xOff(yy) - 12.5, yy, 0], [x + xOff(yy) + 12.5, yy, Math.PI]);
      }
      let top = '', bot = '';
      for (let i = 0; i <= 24; i++) {
        const yy = y - h / 2 - 1 + (h + 2) * i / 24;
        top += `${i ? 'L' : 'M'}${fx(x + xOff(yy) - 6.5)} ${fx(yy)} `;
        bot = `L${fx(x + xOff(yy) + 6.5)} ${fx(yy)} ` + bot;
      }
      shape = `<path d="${top}${bot}Z" fill="${cloth}" stroke="${edge}" stroke-width="${sw}" stroke-linejoin="round"/>`;
    } else if (t === 'square') {
      const per = Math.ceil(total / 4), side = 26;
      const sides = [[0, -1, Math.PI / 2], [1, 0, Math.PI], [0, 1, -Math.PI / 2], [-1, 0, 0]];
      sides.forEach(([dx, dy, ang], k) => {
        const n = Math.min(per, total - k * per);
        for (let i = 0; i < n; i++) {
          const o = -side / 2 + side * (i + .5) / n;
          seats.push([x + dx * 21 + (dy ? o : 0), y + dy * 21 + (dx ? o : 0), ang]);
        }
      });
      shape = `<rect x="${x - side / 2}" y="${y - side / 2}" width="${side}" height="${side}" rx="2.5" fill="${cloth}" stroke="${edge}" stroke-width="${sw}"/>`;
    } else if (t === 'sofa') {
      for (let i = 0; i < Math.min(total, 6); i++) seats.push([x - 15 + 6 * i, y - 12, Math.PI / 2]);
      shape = `<rect x="${x - 20}" y="${y - 8}" width="40" height="16" rx="7" fill="${cloth}" stroke="${edge}" stroke-width="${sw}"/>`;
    } else {
      for (let i = 0; i < total; i++) {
        const a = -Math.PI / 2 + i * 2 * Math.PI / total;
        seats.push([x + 22 * Math.cos(a), y + 22 * Math.sin(a), a + Math.PI]);
      }
      shape = `<circle cx="${x}" cy="${y}" r="15" fill="${cloth}" stroke="${edge}" stroke-width="${sw}"/>
`;
    }
    return { seats, shape };
  }

  // Restaurant (Hana, Wedding Lunch): a round building - a ring of tables
  // inside it and a bigger ring of tables outside. No stage, no dance floor.
  if (opts.plain) {
    const all = [...L, ...R].sort((a, b) => a - b);
    const nIn = Math.min(6, Math.floor(all.length / 3)), C = 178, rIn = 60, rOut = 138, HH = 356;
    let p = `<svg viewBox="0 0 ${W} ${HH}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block">
  <rect x="0" y="0" width="${W}" height="${HH}" rx="14" fill="${cream}"/>
  <circle cx="${C}" cy="${C}" r="99" fill="${opts.dark ? '#0A3F52' : '#f3e9cf'}" stroke="${deep}" stroke-width="2"/>
  <text x="${C}" y="${C - 14}" text-anchor="middle" font-family="Georgia,serif" font-size="12" letter-spacing="2" fill="${ink}">HANA</text>
  ${coupleTable(C, C + 8, highlight, opts)}
  <text x="${C}" y="${C - 104}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="8" letter-spacing="1" fill="${ink}">INSIDE</text>
  <text x="${C}" y="${HH - 4}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="8" letter-spacing="1" fill="${ink}">OUTSIDE</text>`;
    all.forEach((t, k) => {
      const inside = k < nIn, m = inside ? nIn : all.length - nIn, j = inside ? k : k - nIn;
      const a = -Math.PI / 2 + (j + (inside ? 0 : .5)) * 2 * Math.PI / m, r = inside ? rIn : rOut;
      const x = C + r * Math.cos(a), y = C + r * Math.sin(a);
      const me = highlight != null && String(t) === String(highlight), also = !me && (opts.also || []).includes(String(t));
      const total = (layout.seats || {})[t] || 10, n = opts.counts ? (opts.counts[t] || 0) : total;
      const click = opts.click ? `data-t="${t}" style="cursor:pointer"` : '';
      const { seats, shape } = table('Round', x, y, total, me);
      p += `<g ${click}>`;
      seats.forEach(([sx, sy, ang, rr], i) => { p += chair(sx, sy, ang, me, opts.counts && i >= n, rr); });
      p += shape + `</g>` + (also ? `<circle cx="${fx(x)}" cy="${fx(y)}" r="11" fill="${gold}" stroke="${deep}" stroke-width="1.2"/>` : '') + `<text ${click} x="${fx(x)}" y="${fx(y + (me ? 5 : 4))}" text-anchor="middle" font-family="Georgia,serif"
        font-size="${me ? 15 : 12}" font-weight="${me ? 700 : 500}" fill="${me ? hiText : teal}">${t}</text>`;
    });
    return p + `</svg>`;
  }

  const draw = (P, xs) => P.out.forEach(({ t, row, col }) => {
    const x = xs[col], y = top + row * gap;
    const me = highlight != null && String(t) === String(highlight);
    const also = !me && (opts.also || []).includes(String(t));   // another collected person's table
    const type = (layout.type || {})[t] || 'Round', total = (layout.seats || {})[t] || 10;
    const n = opts.counts ? (opts.counts[t] || 0) : total;
    const click = opts.click ? `data-t="${t}" style="cursor:pointer"` : '';
    const { seats, shape } = table(type, x, y, total, me);
    s += `<g ${click}>`;
    seats.forEach(([sx, sy, ang, r], i) => { s += chair(sx, sy, ang, me, opts.counts && i >= n, r); });
    s += shape + `</g>`;
    if (also) s += `<circle cx="${x}" cy="${y}" r="11" fill="${gold}" stroke="${deep}" stroke-width="1.2"/>`;
    s += `<text ${click} x="${x}" y="${y + (me ? 5 : 4)}" text-anchor="middle" font-family="Georgia,serif" font-size="${me ? 15 : 12}"
      font-weight="${me || also ? 700 : 500}" fill="${me ? hiText : teal}">${t}</text>`;
  });
  draw(PL, xsL);
  draw(PR, xsR);
  s += `</svg>`;
  return s;
}

/**
 * ceremonySVG(layout, highlight, opts) -> SVG string
 * Wedding ceremony: mandap on top, aisle down the middle, rows of chairs
 * facing the mandap. Left = bride's side (rows L1, L2...), right = groom's
 * side (R1, R2...). The chosen row glows.
 */
function ceremonySVG(layout, highlight, opts) {
  opts = opts || {};
  const gold = '#FFE591', deep = '#c9a24f';
  const cream = opts.dark ? '#0D4C62' : '#FAF2DB', ink = opts.dark ? '#E9D9A6' : '#8a7448';
  const accent = opts.accent || '#06425A', hi = opts.dark ? '#06425A' : accent;   // chosen row: dark chairs on a gold band
  const L = layout.L || [], R = layout.R || [];
  const rows = Math.max(L.length, R.length, 1);
  const W = 356, top = 112, gap = 17, H = top + rows * gap + 30;
  const stage = opts.stage || 'MANDAP', signW = 22 + stage.length * 9;   // sign grows with the word
  const fx = n => n.toFixed(1);
  let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block">
  <rect x="0" y="0" width="${W}" height="${H}" rx="14" fill="${cream}"/>
  <path d="M128 40 Q178 6 228 40" fill="none" stroke="${deep}" stroke-width="2"/>
  <rect x="126" y="40" width="104" height="6" rx="2" fill="${accent}"/>
  <rect x="132" y="46" width="4" height="36" fill="${deep}"/><rect x="220" y="46" width="4" height="36" fill="${deep}"/>
  <rect x="${178 - signW / 2}" y="58" width="${signW}" height="24" rx="4" fill="${gold}" stroke="${deep}"/>
  <text x="178" y="74" text-anchor="middle" font-family="Georgia,serif" font-size="10" fill="${accent}" letter-spacing="2">${stage}</text>
  <rect x="168" y="${top - 18}" width="20" height="${H - top - 6}" fill="#fff" stroke="${deep}" stroke-width=".6"/>`;
  for (let y = top - 12; y < H - 30; y += 11)
    s += `<circle cx="${172 + (y % 3) * 4}" cy="${y}" r="1.4" fill="#f0b54a" opacity=".8"/>`;
  s += ``;
  const draw = (list, x0, dir) => list.forEach((r, k) => {
    const y = top + k * gap + 6, me = highlight != null && String(r) === String(highlight);
    const n = opts.counts ? (opts.counts[r] || 0) : 10, total = (layout.seats || {})[r] || 10;
    const click = opts.click ? `data-t="${r}" style="cursor:pointer"` : '';
    const also = !me && (opts.also || []).includes(String(r));
    if (me) s += `<rect x="${dir > 0 ? x0 - 6 : x0 - total * 14 - 2}" y="${y - 9}" width="${total * 14 + 8}" height="18" rx="9" fill="${gold}"/>`;
    if (also) s += `<rect x="${dir > 0 ? x0 - 6 : x0 - total * 14 - 2}" y="${y - 9}" width="${total * 14 + 8}" height="18" rx="9" fill="none" stroke="${gold}" stroke-width="2"/>`;
    s += `<g ${click}><rect x="${dir > 0 ? x0 - 6 : x0 - total * 14 - 2}" y="${y - 9}" width="${total * 14 + 8}" height="18" fill="transparent"/>`;
    for (let i = 0; i < total; i++) {
      const cx = x0 + dir * (i * 14 + 4), empty = opts.counts && i >= n;
      s += `<rect x="${fx(cx - 5)}" y="${y - 5}" width="10" height="9" rx="2.5" fill="${me ? hi : empty ? OPEN_SEAT : '#dcc89a'}"
/>
        <rect x="${fx(cx - 5)}" y="${y + 3}" width="10" height="2" rx="1" fill="${me ? hi : deep}"/>`;
    }
    s += `</g><text ${click} x="${dir > 0 ? x0 + total * 14 + 6 : x0 - total * 14 - 8}" y="${y + 3.5}" text-anchor="middle"
      font-family="Georgia,serif" font-size="${me ? 11 : 9}" font-weight="${me ? 700 : 400}" fill="${me ? (opts.dark ? gold : accent) : ink}">${String(r).slice(1)}</text>`;
  });
  draw(L, 160, -1);
  draw(R, 196, 1);
  return s + `</svg>`;
}

/**
 * coupleTable: Table 1, the bride and groom's own small table, two chairs
 * behind it facing the guests. Gold with a heart; glows when it is the chosen spot.
 */
function coupleTable(x, y, highlight, opts) {
  const me = String(highlight) === '1' || (opts && (opts.also || []).includes('1')), gold = '#FFE591', deep = '#c9a24f';
  const click = opts && opts.click ? `data-t="1" style="cursor:pointer"` : '';
  return `<g ${click}>${me ? `<rect x="${x - 30}" y="${y - 15}" width="60" height="28" rx="8" fill="${gold}" opacity=".35"/>` : ''}
    <circle cx="${x - 7}" cy="${y - 8}" r="3.6" fill="${me ? '#fff' : '#dcc89a'}"/><circle cx="${x + 7}" cy="${y - 8}" r="3.6" fill="${me ? '#fff' : '#dcc89a'}"/>
    <rect x="${x - 20}" y="${y - 4}" width="40" height="10" rx="3" fill="${me ? gold : '#fff'}" stroke="${deep}" stroke-width="${me ? 1.5 : 1}"/>
    <text x="${x}" y="${y + 4.5}" text-anchor="middle" font-size="8" fill="#B23A48">\u2665</text></g>`;
}

/** colour of an open (empty) seat on the staff pages */
const OPEN_SEAT = '#E5534B';

/** events at a restaurant: no stage or dance floor on the plan */
const NO_STAGE = { 'Wedding Lunch': true };

/** what the rows face, per event */
const STAGE = { 'Haldi & Holi': 'PERGOLA', 'Wedding Ceremony': 'MANDAP' };

/** planSVG: ceremony rows or meal tables, whichever this event uses. */
function planSVG(layout, highlight, opts) {
  const isRows = Object.values(layout.type || {}).some(t => String(t).toLowerCase() === 'row');
  return isRows ? ceremonySVG(layout, highlight, opts) : floorSVG(layout, highlight, opts);
}
/** spot label helpers shared by the pages */
const isRowSpot = t => /^[LR]\d+$/.test(String(t));
const spotName = t => String(t) === '1' ? "Table 1 (couple)" : isRowSpot(t) ? (String(t)[0] === 'L' ? 'Left ' : 'Right ') + String(t).slice(1) : 'Table ' + t;
const spotSide = (layout, t) => String(t) === '1' ? 'Bride and groom, on the stage' : isRowSpot(t)
  ? (String(t)[0] === 'L' ? 'Left side' : 'Right side')
  : ((layout.type || {})[t] || 'Round') + ' table · ' + ((layout.L || []).includes(String(t)) ? 'left' : 'right') + ' of the dance floor';
const spotSort = (a, b) => String(a).localeCompare(String(b), undefined, { numeric: true });
