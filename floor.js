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
/** soft gold glow + a pulsing ring behind the guest's own table */
const pulse = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#FFE591" opacity=".6"/>
  <circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#FFF6C8" stroke-width="2.5"/>
  <circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#FFE591" stroke-width="4">
    <animate attributeName="r" values="${r};${r * 1.35};${r}" dur="1.4s" repeatCount="indefinite"/>
    <animate attributeName="opacity" values="1;0;1" dur="1.4s" repeatCount="indefinite"/></circle>`;

/** pulsing gold outline around a highlighted box (reserved / open seating areas) */
const boxPulse = (x, y, w, h) => `<rect x="${x - 4}" y="${y - 4}" width="${w + 8}" height="${h + 8}" rx="13" fill="none" stroke="#FFE591" stroke-width="4">
    <animate attributeName="opacity" values="1;.1;1" dur="1.4s" repeatCount="indefinite"/></rect>`;

function floorSVG(layout, highlight, opts) {
  opts = opts || {};
  const gold = '#FFE591', deep = '#c9a24f', teal = opts.accent || '#06425A';
  // opts.dark (guest page): dark floor, light tables, the chosen table in gold
  const cream = opts.dark ? '#0D4C62' : '#FAF2DB', ink = opts.dark ? '#E9D9A6' : '#8a7448';
  const hi = opts.dark ? gold : teal, hiText = opts.dark ? '#06425A' : gold;
  const L = layout.L || [], R = layout.R || [];
  // Seating_Plan.png (12/27): groom's tables on the left (L), bride's on the
  // right (R). Each side goes in columns of 3, top to bottom; the first column
  // is next to the middle (2-4-6 | 3-5-7), the next one further out.
  const place = list => ({ out: list.map((t, i) => ({ t, row: i % 3, col: Math.floor(i / 3) })),
                           rows: Math.min(3, list.length) || 1, cols: Math.ceil(list.length / 3) || 1 });
  const PL = place(L), PR = place(R);
  const rows = Math.max(PL.rows, PR.rows, 1), cols = Math.max(PL.cols, PR.cols, 1);
  const step = 52, mid = 34;   // column spacing; half of the empty middle (tight, so the plan draws bigger)
  const W = opts.plain ? 356 : Math.max(356, 2 * (mid + 30 + (cols - 1) * step + 26)), CX = W / 2;
  const top = 146, gap = 64, H = top + (rows - 1) * gap + 50;
  const xsL = [...Array(cols)].map((_, c) => CX - mid - 28 - c * step);
  const xsR = [...Array(cols)].map((_, c) => CX + mid + 28 + c * step);
  const uid = 'f' + Math.random().toString(36).slice(2, 7);
  // guest page: once a table is highlighted, the other tables fade so it stands out
  const fade = opts.dark && highlight != null && !opts.counts, FADE = '#2E6A7E', fadeInk = '#E9D9A6';
  const fx = n => n.toFixed(1);

  let s = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block">
  <defs>
    <radialGradient id="${uid}g"><stop offset="0" stop-color="${gold}" stop-opacity="1"/><stop offset=".55" stop-color="${gold}" stop-opacity=".55"/><stop offset="1" stop-color="${gold}" stop-opacity="0"/></radialGradient>
    <linearGradient id="${uid}w" x1="0" x2="1"><stop offset="0" stop-color="#c79a6b"/><stop offset="1" stop-color="#a87a4c"/></linearGradient>
    <linearGradient id="${uid}d" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#efe8d8"/></linearGradient>
    <filter id="${uid}s" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="1.2" stdDeviation="1.2" flood-color="#5a4a2a" flood-opacity=".28"/></filter>
  </defs>
  <rect x="0" y="0" width="${W}" height="${H}" rx="14" fill="${cream}"/>
  ${String(highlight) === '1' ? boxPulse(CX - 83, 6, 166, 78) : ''}<rect x="${CX - 83}" y="6" width="166" height="78" rx="12" fill="${teal}" stroke="${opts.dark ? gold : teal}" stroke-width="${String(highlight) === '1' ? 3 : 1}"/>
  <text x="${CX}" y="24" text-anchor="middle" font-family="Georgia,serif" font-size="15" fill="${gold}" letter-spacing="2">\u2726 STAGE \u2726</text>
  <text x="${CX - 41}" y="${opts.plain ? 0 : 47}" text-anchor="middle" font-family="Georgia,serif" font-size="11" fill="${gold}">Groom</text>
  <text x="${CX + 41}" y="${opts.plain ? 0 : 47}" text-anchor="middle" font-family="Georgia,serif" font-size="11" fill="${gold}">Bride</text>
  <text x="${xsL[0] - (cols - 1) * step / 2}" y="108" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="10" fill="${ink}">Groom's guests</text>
  <text x="${xsR[0] + (cols - 1) * step / 2}" y="108" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="10" fill="${ink}">Bride's guests</text>`;
  s += `<g transform="translate(${CX} 64) scale(1.38) translate(${-CX} -64)">${coupleTable(CX, 64, highlight, opts)}</g>`;   // x1.38 = same size on screen as Haldi / Welcome (492 vs 356 wide)
  // Sangeet: a small circle in the middle (the dance floor), nothing else in between
  if (layout.center === 'circle')
    s += `<circle cx="${CX}" cy="${top + (rows - 1) * gap / 2}" r="22" fill="none" stroke="${deep}" stroke-width="1.4"/>`;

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
    const cloth = me ? hi : fade ? FADE : '#fff', edge = me ? '#FFF6C8' : deep, sw = me ? 2 : 1;
    let shape;
    if (t === 'rectangular') {
      const per = Math.ceil(total / 2), h = 46;
      for (let i = 0; i < per; i++) {
        const yy = y - h / 2 + h * (i + .5) / per;
        seats.push([x - 14, yy, 0], [x + 14, yy, Math.PI]);
      }
      shape = `<rect x="${x - 8}" y="${y - h / 2 - 2}" width="16" height="${h + 4}" rx="2.5" fill="${me ? hi : fade ? FADE : '#fbf6ea'}" stroke="${edge}" stroke-width="${sw}"/>`;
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
      if (me) p += pulse(fx(x), fx(y), 32);
      p += `<g ${click}>`;
      seats.forEach(([sx, sy, ang, rr], i) => { p += chair(sx, sy, ang, me, opts.counts && i >= n, rr); });
      p += shape + `</g>` + (also ? `<circle cx="${fx(x)}" cy="${fx(y)}" r="11" fill="${gold}" stroke="${deep}" stroke-width="1.2"/>` : '') + `<text ${click} x="${fx(x)}" y="${fx(y + (me ? 5 : 4))}" text-anchor="middle" font-family="Georgia,serif"
        font-size="${me ? 15 : 12}" font-weight="${me ? 700 : 500}" fill="${me ? hiText : fade ? fadeInk : teal}">${t}</text>`;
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
    if (me) s += pulse(x, y, 34);
    s += `<g ${click}>`;
    seats.forEach(([sx, sy, ang, r], i) => { s += chair(sx, sy, ang, me, opts.counts && i >= n, r); });
    s += shape + `</g>`;
    if (also) s += `<circle cx="${x}" cy="${y}" r="11" fill="${gold}" stroke="${deep}" stroke-width="1.2"/>`;
    s += `<text ${click} x="${x}" y="${y + (me ? 5 : 4)}" text-anchor="middle" font-family="Georgia,serif" font-size="${me ? 15 : 12}"
      font-weight="${me || also ? 700 : 500}" fill="${me ? hiText : fade ? fadeInk : teal}">${t}</text>`;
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
  return `<g ${click}>${me ? pulse(x, y - 2, 26) : ''}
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

/**
 * openSVG: open-seating events (Haldi, ceremony, lunch). The couple at the
 * top, the two reserved family areas right next to them (groom's left,
 * bride's right), and the open seating behind. highlight: 'RG' | 'RB' | 'OG' | 'OB'.
 */
function openSVG(layout, highlight, opts) {
  opts = opts || {};
  const gold = '#FFE591', deep = '#c9a24f', teal = opts.accent || '#06425A';
  const cream = opts.dark ? '#0D4C62' : '#FAF2DB', ink = opts.dark ? '#E9D9A6' : '#8a7448';
  const on = t => String(highlight) === t || (opts.also || []).includes(t);
  const click = t => opts.click ? `data-t="${t}" style="cursor:pointer"` : '';
  const word = opts.stage || (opts.plain ? 'HANA' : 'STAGE');
  const area = (t, x, y, w, h, l1, l2) => `<g ${click(t)}>${on(t) ? boxPulse(x, y, w, h) : ''}<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10"
      fill="${on(t) ? gold : 'transparent'}" stroke="${deep}" stroke-width="${on(t) ? 2 : 1.2}"${t[0] === 'O' ? ' stroke-dasharray="5 4"' : ''}/>
    <text x="${x + w / 2}" y="${y + h / 2 - 3}" text-anchor="middle" font-family="Georgia,serif" font-size="12.5" font-weight="700" fill="${on(t) ? teal : ink}">${l1}</text>
    <text x="${x + w / 2}" y="${y + h / 2 + 13}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10" fill="${on(t) ? teal : ink}">${l2}</text></g>`;
  return `<svg viewBox="0 0 356 250" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block">
  <rect x="0" y="0" width="356" height="250" rx="14" fill="${cream}"/>
  ${on('1') ? boxPulse(118, 6, 120, 56) : ''}<rect x="118" y="6" width="120" height="56" rx="9" fill="${teal}" stroke="${on('1') ? gold : opts.dark ? gold : teal}" stroke-width="${on('1') ? 3 : 1}"/>
  <text x="178" y="21" text-anchor="middle" font-family="Georgia,serif" font-size="11" fill="${gold}" letter-spacing="2">${word}</text>
  <text x="148" y="34" text-anchor="middle" font-family="Georgia,serif" font-size="8" fill="${gold}">Groom</text>
  <text x="208" y="34" text-anchor="middle" font-family="Georgia,serif" font-size="8" fill="${gold}">Bride</text>
  ${coupleTable(178, 46, highlight, opts)}
  ${area('RG', 12, 72, 154, 62, "Groom's family", 'Reserved')}
  ${area('RB', 190, 72, 154, 62, "Bride's family", 'Reserved')}
  ${area('OG', 12, 146, 154, 92, 'Open seating', "Groom's side")}
  ${area('OB', 190, 146, 154, 92, 'Open seating', "Bride's side")}
</svg>`;
}

/**
 * lunchSVG: Wedding Lunch at the round restaurant (Hana). Round tables with
 * no numbers: the couple in the middle, the two reserved family tables next
 * to them, every other table open - the left half is the groom's side, the
 * right half the bride's. The guest's group lights up.
 */
function lunchSVG(layout, highlight, opts) {
  opts = opts || {};
  const gold = '#FFE591', deep = '#c9a24f', teal = opts.accent || '#06425A';
  const cream = opts.dark ? '#0D4C62' : '#FAF2DB', ink = opts.dark ? '#E9D9A6' : '#8a7448';
  const on = t => String(highlight) === t || (opts.also || []).includes(t);
  const click = t => opts.click ? `data-t="${t}" style="cursor:pointer"` : '';
  const C = 178, fx = n => n.toFixed(1);
  // once something is highlighted, the other tables fade so the guest's area stands out
  const dim = highlight != null && opts.dark ? '#2E6A7E' : '#fff', dimInk = highlight != null && opts.dark ? ink : teal;
  const tbl = (x, y, t) => (on(t) ? `<circle cx="${fx(x)}" cy="${fx(y)}" r="20" fill="${gold}" opacity=".35"><animate attributeName="r" values="17;22;17" dur="1.4s" repeatCount="indefinite"/></circle>` : '') +
    `<circle ${click(t)} cx="${fx(x)}" cy="${fx(y)}" r="14" fill="${on(t) ? gold : dim}" stroke="${on(t) ? '#FFF6C8' : deep}" stroke-width="${on(t) ? 2.5 : 1}"/>`;
  let s = `<svg viewBox="0 0 356 376" xmlns="http://www.w3.org/2000/svg" style="width:100%;height:auto;display:block">
  <rect x="0" y="0" width="356" height="376" rx="14" fill="${cream}"/>
  <text x="70" y="22" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="11" fill="${ink}">Groom's side</text>
  <text x="286" y="22" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="11" fill="${ink}">Bride's side</text>
  <circle cx="${C}" cy="${C + 8}" r="99" fill="${opts.dark ? '#0A3F52' : '#f3e9cf'}" stroke="${deep}" stroke-width="2"/>
  <text x="${C}" y="${C - 70}" text-anchor="middle" font-family="Georgia,serif" font-size="12" letter-spacing="2" fill="${ink}">HANA</text>
  <line x1="${C}" y1="34" x2="${C}" y2="${C - 84}" stroke="${deep}" stroke-dasharray="3 4"/><line x1="${C}" y1="${C + 112}" x2="${C}" y2="352" stroke="${deep}" stroke-dasharray="3 4"/>
  ${coupleTable(C, C + 8, highlight, opts)}`;
  // the reserved family tables, right next to the couple
  [['RG', C - 52, "Groom's", 'family'], ['RB', C + 52, "Bride's", 'family']].forEach(([t, x, a, b]) => {
    s += `<g ${click(t)}>${on(t) ? boxPulse(x - 40, C - 56, 80, 40) : ''}<rect x="${x - 40}" y="${C - 56}" width="80" height="40" rx="9" fill="${on(t) ? gold : dim}" stroke="${deep}" stroke-width="${on(t) ? 2 : 1}"/>
      <text x="${x}" y="${C - 39}" text-anchor="middle" font-family="Georgia,serif" font-size="8.5" font-weight="700" fill="${on(t) ? teal : dimInk}">${a} ${b}</text>
      <text x="${x}" y="${C - 25}" text-anchor="middle" font-family="system-ui,sans-serif" font-size="8.5" fill="${on(t) ? teal : dimInk}">Reserved</text></g>`;
  });
  // open tables inside (below the couple) and in a ring outside
  [[C - 60, C + 56, 'OG'], [C - 22, C + 82, 'OG'], [C + 22, C + 82, 'OB'], [C + 60, C + 56, 'OB']].forEach(([x, y, t]) => { s += tbl(x, y, t); });
  for (let i = 0; i < 14; i++) {
    const a = -Math.PI / 2 + (i + .5) * 2 * Math.PI / 14, x = C + 138 * Math.cos(a), y = C + 8 + 138 * Math.sin(a);
    s += tbl(x, y, x < C ? 'OG' : 'OB');
  }
  const lab = (x, t, txt) => `<text x="${x}" y="368" text-anchor="middle" font-family="system-ui,sans-serif" font-size="10.5" font-weight="${on(t) ? 700 : 400}" fill="${on(t) ? '#FFE591' : ink}">${txt}</text>`;
  return s + lab(90, 'OG', "Open seating · groom's side") + lab(266, 'OB', "Open seating · bride's side") + `</svg>`;
}

/** planSVG: open seating, ceremony rows or meal tables, whichever this event uses. */
function planSVG(layout, highlight, opts) {
  if (layout.open && (opts || {}).plain) return lunchSVG(layout, highlight, opts);
  if (layout.open) return openSVG(layout, highlight, opts);
  const isRows = Object.values(layout.type || {}).some(t => String(t).toLowerCase() === 'row');
  return isRows ? ceremonySVG(layout, highlight, opts) : floorSVG(layout, highlight, opts);
}
/** spot label helpers shared by the pages */
const isRowSpot = t => /^[LR]\d+$/.test(String(t));
const OPEN_NAME = { RG: "Reserved – Groom's Family", RB: "Reserved – Bride's Family",
                    OG: "Open Seating – Groom's Side", OB: "Open Seating – Bride's Side" };
const spotName = t => OPEN_NAME[t] ? OPEN_NAME[t] : String(t) === '1' ? "Table 1 (couple)" : isRowSpot(t) ? (String(t)[0] === 'L' ? 'Left ' : 'Right ') + String(t).slice(1) : 'Table ' + t;
const spotSide = (layout, t) => t === 'OG' || t === 'OB' ? 'sit anywhere' : OPEN_NAME[t] ? 'next to the couple' : String(t) === '1' ? 'Bride and groom, on the stage' : isRowSpot(t)
  ? (String(t)[0] === 'L' ? 'Left side' : 'Right side')
  : ((layout.type || {})[t] || 'Round') + ' table · ' + ((layout.L || []).includes(String(t)) ? "groom's side" : "bride's side");
const spotSort = (a, b) => String(a).localeCompare(String(b), undefined, { numeric: true });
