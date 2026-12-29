/**
 * Copyright:   © 2026 Magnata, Inc. All rights reserved.
 * File:        app.js
 * Author:      Sudha Mantri
 * Company:     Magnata, Inc.
 * Date:        2026-12-08
 * Version:     1.0
 * Description: The seating app - shared by index.html (guests) and admin.html.
 *              Same page, same code; the admin page just
 *              loads staff.js first (all names + tap any table on the plan).
 */
const D = window.SEATING, STAFF = !!window.STAFF, KEY = STAFF ? 'ky_staff_v1' : 'ky_seating_v2', $ = id => document.getElementById(id);
const INFO = {
  'Welcome Dinner': { short: 'Thu, Feb 25', when: 'Thursday, February 25 · 6:00 PM', where: 'Beachside Garden, JW Marriott' },
  'Haldi & Holi':   { short: 'Fri, Feb 26', when: 'Friday, February 26 · 10:00 AM',  where: 'Delphina Beach, Marriott All-Inclusive' },
  'Sangeet':        { short: 'Fri, Feb 26', when: 'Friday, February 26 · 6:00 PM',   where: 'La Isla Events Terrace, Marriott All-Inclusive' },
  'Wedding Ceremony': { short: 'Sat, Feb 27', when: 'Saturday, February 27 · 9:30 AM', where: 'Beach, JW Marriott' },
  'Wedding Lunch':  { short: 'Sat, Feb 27', when: 'Saturday, February 27 · 12:00 PM', where: 'Hana / Toscanni, Marriott All-Inclusive' },
  'Reception':      { short: 'Sat, Feb 27', when: 'Saturday, February 27 · 7:00 PM',  where: 'Maya Ballroom, Marriott All-Inclusive' },
};
// event colors + icons = the star colors used on the resort maps
const THEME = {
  // c = background of the event card only (the rest of the app stays teal + gold)
  'Welcome Dinner': { c: '#B5541C', hi: '#FF9F43', ic: '🌼', tab: 'Welcome' }, 'Haldi & Holi': { c: '#8A6D12', hi: '#7ED957', ic: '🍋', tab: 'Haldi' },
  'Sangeet': { c: '#352040', hi: '#E879F9', ic: '🌈', tab: 'Sangeet' },
  'Wedding Ceremony': { c: '#005B50', hi: '#2EE6C0', ic: '☀️', tab: 'Ceremony' }, 'Wedding Lunch': { c: '#780B32', hi: '#FF6B9A', ic: '🌿', tab: 'Lunch' },
  'Reception': { c: '#23408E', hi: '#C3A6FF', ic: '💎', tab: 'Reception' },
};
const theme = ev => THEME[ev] || { c: '#06425A', ic: '' };
let state = JSON.parse(localStorage.getItem(KEY) || '{"ev":0,"people":[]}');   // people: [{name,k,i}]
const save = () => localStorage.setItem(KEY, JSON.stringify(state));
const norm = (f, l) => (f + ' ' + l).normalize('NFKD').replace(/[^\x00-\x7f]/g, '').toLowerCase()
  .replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();
const title = s => s.trim().replace(/\s+/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function hexBytes(h) { const b = []; for (let i = 0; i < h.length; i += 2) b.push(parseInt(h.substr(i, 2), 16)); return b; }
function unlock(b64, k) {
  if (!b64) return [];
  const data = Uint8Array.from(atob(b64), c => c.charCodeAt(0)), out = new Uint8Array(data.length);
  for (let blk = 0; blk * 32 < data.length; blk++) {
    const ks = hexBytes(sha256('roster|' + k + '|' + blk));
    for (let j = 0; j < 32 && blk * 32 + j < data.length; j++) out[blk * 32 + j] = data[blk * 32 + j] ^ ks[j];
  }
  try { return JSON.parse(new TextDecoder().decode(out)); } catch (e) { return []; }
}
const rec = p => (D.people[sha256(p.k)] || [])[p.i];

// Guest page: each guest is a small file g/<code>.js, downloaded only when
// their name is typed here (staff pages already have everyone).
// Top navigation, one copy for every page (guest, admin):
// Seating · Contacts · Maps · Website, all at the same level. Each page has
// its own address (#contacts, #maps, #map-Reception), so the phone's own
// back / forward buttons work. Tapping an event's 📍 location opens the map
// on that event's marker; tapping a marker goes to that event's seating.
// the program card maps (stars already printed on them)
const MAPS = { mai: ['Marriott Cancún All-Inclusive', 'program/5_master_all_inclusive_map.webp'],
               jw:  ['JW Marriott Cancún', 'program/4_master_jw_map.webp'] };
// tap spots over the printed stars: map, x %, y % of the map picture, icon, star color
// (invisible until an event's 📍 is tapped, then that star is highlighted)
const SPOT = {
  'Welcome Dinner':    ['jw', 85.9, 48.6, '🌼', '#13264B'],
  'Haldi & Holi':      ['mai', 50.2, 23.7, '🍋', '#06425A'],
  'Sangeet':           ['mai', 42.3, 43.1, '🌈', '#352040'],
  'Baraat':            ['mai', 41.1, 22.7, '🚘', '#005B50'],
  'Wedding Ceremony':  ['jw', 84.4, 23.7, '☀️', '#06425A'],
  'Wedding Lunch':     ['mai', 32.6, 50.1, '🌿', '#780B32'],
  'Vidaai':            ['mai', 43.4, 69.9, '🪷', '#13264B'],
  'Cocktail':          ['jw', 91.1, 61.9, '🥂', '#352040'],
  'Reception':         ['mai', 12.0, 67.5, '💎', '#352040'],
  'Farewell Breakfast':['mai', 25.9, 45.2, '☕', '#780B32'] };
const CONTACTS = [['Jennyfer Reyes', 'Wedding Planner', '+52 984 215 8539'],
                  ['Lilly Cruz', 'Wedding Planner', '+52 998 136 0120'],
                  ['Prince Riviera', 'Transportation', '+52 998 131 9674'],
                  ['Marriott', 'Front Desk', '+52 998 881 2000'],
                  ['Christian Moreno', 'Marriott Manager', '+52 998 848 9600 ext. 6620'],
                  ['General Emergency', '', '911']];
// the printed program cards (Invitation/Program Cards 2600x3000, shrunk to 1300 wide)
const PROGRAM = [['program/1_master_festivities.webp', 'Festivities & Sacred Vows'],
                 ['program/2_new_beginnings.webp', 'New Beginnings'],
                 ];
const INFO_CARD = ['program/3_master_information.webp', 'Together in Celebration'];   // its own Info tab
// the two map cards (JW Marriott, All-Inclusive) are on the Maps tab, not repeated here
const tel = n => 'tel:' + n.replace(/ ext\. /, ',').replace(/[^\d+,]/g, '');
document.querySelector('.hero').insertAdjacentHTML('afterend', `<nav class="topnav">
  <a href="#" data-nav="">&#127869;&#65039;<span>Seating</span></a>
  <a href="#maps" data-nav="maps">&#128506;&#65039;<span>Maps</span></a>
  <a href="#events" data-nav="events">&#128220;<span>Events</span></a>
  <a href="#info" data-nav="info">&#8505;&#65039;<span>Guide</span></a>
  <a href="https://withjoy.com/krishna-weds-yashan" target="_blank" rel="noopener">&#127760;<span>K&amp;Y</span></a>
  <a href="#contacts" data-nav="contacts">&#128222;<span>Contacts</span></a></nav>`);
$('f').insertAdjacentHTML('beforebegin', `
  <section class="box ginfo" id="view-contacts" hidden>
    <ul class="contacts">${CONTACTS.map(([who, role, n]) =>
      `<li><span>${who}${role ? `<small>${role}</small>` : ''}</span><a href="${tel(n)}">${n}</a></li>`).join('')}</ul>
  </section>
  <section class="box ginfo" id="view-maps" hidden>
    ${Object.entries(MAPS).map(([k, [name, src]]) => `<h2>${name} <a class="mapfull" href="${src}" target="_blank" rel="noopener">Full screen &#8599;</a></h2>
      <div class="mapwrap" id="map-${k}"><img class="map" src="${src}" alt="${name} map">${
        Object.entries(SPOT).filter(([, s]) => s[0] === k).map(([ev, s]) =>
          `<a class="mark" data-ev="${ev}" style="left:${s[1]}%;top:${s[2]}%;--c:${s[4]}"><b><i>${s[3]}</i></b><span>${ev}</span></a>`).join('')}</div>`).join('')}
  </section>
  <section class="box ginfo" id="view-events" hidden>
    ${PROGRAM.map(([src, alt]) => `<a class="pcard" href="${src}" target="_blank" rel="noopener"><img src="${src}" alt="${alt}" loading="lazy"></a>`).join('')}
    <p class="ptip">Tap a card to open it full screen, then pinch to zoom.</p>
  </section>
  <section class="box ginfo" id="view-info" hidden>
    <a class="pcard" href="${INFO_CARD[0]}" target="_blank" rel="noopener"><img src="${INFO_CARD[0]}" alt="${INFO_CARD[1]}" loading="lazy"></a>
    <p class="ptip">Tap the card to open it full screen, then pinch to zoom.</p>
  </section>`);
// photo groups (Sudha 12/28): 1-22 = that Reception table; special groups have names
const PHOTO_NAME = { 101: 'Sandhya', 103: 'Sachi & Dia', 105: 'Family', 107: 'Bride & Groom Parents' };
const BARAAT_PHOTO = [101, 103];   // also shot at the Baraat
const photoName = n => PHOTO_NAME[n] ? `${n} · ${PHOTO_NAME[n]}` : `${n}`;
// Admin only: Photos tab = every withjoy "Photo N" group and who is in it
if (STAFF && window.ADMIN) {
  const grp = {};
  window.ADMIN.guests.forEach(g => (g.ph || []).forEach(n => (grp[n] = grp[n] || []).push(g.n)));
  const ns = Object.keys(grp).map(Number).sort((a, b) => (b > 100) - (a > 100) || a - b);   // special groups (101+) first, then tables
  document.querySelector('.topnav [data-nav="events"]').insertAdjacentHTML('afterend', `<a href="#photos" data-nav="photos">&#128248;<span>Photos</span></a>`);
  $('view-info').insertAdjacentHTML('afterend', `<section class="box ginfo photos" id="view-photos" hidden>
    <p class="ptip">${ns.length} photo groups · ${new Set(Object.values(grp).flat()).size} people (withjoy tags "Photo N")</p>
    ${ns.map(n => `<details class="pgrp"><summary><i>${n}</i><span>Photo group: ${photoName(n)}<small>${grp[n].length} ${grp[n].length === 1 ? 'person' : 'people'} · ${BARAAT_PHOTO.includes(n) ? 'Ceremony + Baraat' : 'Ceremony'}</small></span></summary><ul class="people">${grp[n].sort().map(x => `<li><span>${esc(x)}</span></li>`).join('')}</ul></details>`).join('') || '<p>No "Photo N" tags in withjoy yet.</p>'}
  </section>`);
}
function showView() {
  const h = decodeURIComponent(location.hash.slice(1)), v = h.startsWith('map') ? 'maps' : h;
  document.body.dataset.view = v;
  document.querySelectorAll('[id^="view-"]').forEach(x => { x.hidden = x.id !== 'view-' + v; });
  document.querySelectorAll('.topnav [data-nav]').forEach(a => a.classList.toggle('on', a.dataset.nav === v));
  document.querySelectorAll('.mark').forEach(m => m.classList.toggle('hl', h === 'map-' + m.dataset.ev));
  const hl = document.querySelector('.mark.hl');
  if (hl) hl.scrollIntoView({ block: 'center' }); else { window.scrollTo(0, 0); document.querySelector('main').scrollTop = 0; }   // computer: main scrolls, not the window
}
window.addEventListener('hashchange', showView);
showView();
document.addEventListener('click', ev => {
  const loc = ev.target.closest('[data-spot]');      // 📍 location -> its marker on the map
  if (loc) { ev.preventDefault(); location.hash = 'map-' + loc.dataset.spot; return; }
  const m = ev.target.closest('.mark');              // marker -> that event's seating
  if (m && D.events.includes(m.dataset.ev)) {
    state.ev = D.events.indexOf(m.dataset.ev); state.tab = null; save(); location.hash = ''; render();
  }
});

D.people = D.people || {};
const waiting = {};
window.SEAT_LOAD = (h, recs) => { D.people[h] = recs; (waiting[h] || []).forEach(f => f()); delete waiting[h]; };
// One file per person; a 2nd person with the same name is "name#2", then "#3"...
async function loadPerson(k) {
  const h = sha256(k);
  if (STAFF || (D.people[h] && D.people[h].full)) return D.people[h];
  const first = await loadGuest(h);
  if (!first) return null;
  const all = [...first];
  for (let n = 2; ; n++) {
    const more = await loadGuest(sha256(k + '#' + n));
    if (!more) break;
    all.push(...more);
  }
  all.full = true; D.people[h] = all;
  return all;
}
function loadGuest(h) {
  return new Promise(ok => {
    if (STAFF || D.people[h]) return ok(D.people[h]);
    (waiting[h] = waiting[h] || []).push(() => ok(D.people[h]));
    const s = document.createElement('script');
    s.src = 'g/' + h + '.js?v=' + Date.now();
    s.onerror = () => { delete waiting[h]; s.remove(); ok(null); };   // no such guest
    document.head.appendChild(s);
  });
}

function render() {
  const has = state.people.length > 0, e = Math.min(state.ev, D.events.length - 1), ev = D.events[e];
  // events are always shown; the name list only once someone is added
  $('evbox').hidden = false;
  $('people').hidden = $('evinfo').hidden = !has && !STAFF;
  $('gobtn').textContent = has ? '+ Add guest' : 'Find';
  if ($('lunchnote')) $('lunchnote').hidden = true;

  $('events').innerHTML = D.events.map((x, j) =>
    `<button class="ev${j === e ? ' on' : ''}" data-e="${j}" style="--c:${theme(x).c}"><span class="ic">${theme(x).ic}</span>${theme(x).tab || x}<small>${(INFO[x] || {}).short || ''}</small></button>`).join('');
  const inf = INFO[ev] || {};
  // one line: icon + event + short date/time; venue (if any) on a small second line
  const time = (inf.when || '').split(' · ')[1] || '';
  $('evinfo').innerHTML = `<b>${theme(ev).ic} ${esc(ev)}</b> <span class="evwhen">${esc([inf.short, time].filter(Boolean).join(' · '))}</span>` +
    (inf.where ? `<a class="evline loc" data-spot="${esc(ev)}">&#128205; ${esc(inf.where)}</a>` : '');
  document.querySelectorAll('.ev').forEach(b => b.onclick = () => { state.ev = +b.dataset.e; state.tab = null; save(); render(); });
  const C = theme(ev).c;
  document.body.style.setProperty('--c', C);
  document.body.style.setProperty('--hi', theme(ev).hi || '#FAF2DB');   // bright event header

  // no name typed yet: the event's plan (nothing highlighted) + a prompt to type a name
  if (!has && !STAFF) {
    $('evinfo').hidden = true;
    const L0 = D.layout[ev];
    $('tables').innerHTML = `<div class="box tcard"><div class="thead"><h2><span class="hic">${theme(ev).ic}</span> ${esc(ev)}</h2>
        <div class="twhen">${esc([inf.short, time].filter(Boolean).join(' · '))}${inf.where ? `<br><a class="loc" data-spot="${esc(ev)}">&#128205; ${esc(inf.where)}</a>` : ''}</div></div>
      <p class="prompt">&#128071; Type your <b>first and last name</b> above and tap <b>Find</b> to see where you sit.</p>
      ${L0.open ? `<p class="openmsg">Open seating, with spots up front reserved for family.</p>` : ''}
      ${planSVG(L0, null, { accent: '#06425A', stage: STAGE[ev], plain: NO_STAGE[ev], dark: true })}</div>`;
    return;
  }

  // dance lines under a name; padded with invisible lines up to that person's busiest
  // event, so a row is the same height on every event and nothing below shifts
  // every name row is the same fixed height: name + one dance line (empty if none),
  // several dances share that one line, so rows never grow and nothing shifts
  const dances = r => {
    const here = (r.d || []).filter(d => d[0] === e || d[0] === -1).map(d => esc(d[1]));
    const bits = [(r.ph || []).length ? `📸 Photo group: ${r.ph.join(', ')}` : '', here.length ? `💃 ${here.join(' · ')}` : ''].filter(Boolean);
    return bits.length ? `<span class="dset">${bits.join(' · ')}</span>` : '';
  };
  // the couple have no spot at Haldi / the ceremony: show them at the pergola / mandap ('1' = couple)
  const spotOf = r => r.t[e] || (STAGE[ev] && (r.t || []).includes('1') ? '1' : (STAGE[ev] && !STAFF ? '1' : ''));
  // Added guests (under the name fields), with their table for this event
  const mine = state.people.map((p, idx) => ({ p, idx, r: rec(p) })).filter(x => x.r);
  $('people').innerHTML = mine.map(({ p, idx, r }) =>
    `<li class="${spotOf(r) && String(spotOf(r)) === String(state.tab) ? 'sel' : ''}" data-t="${esc(spotOf(r))}"><span>${esc(p.name)}${dances(r)}</span><span><span class="tbl${!r.t[e] && STAFF && !STAGE[ev] ? ' none' : ''}">${r.t[e] ? esc(spotName(r.t[e])) : (STAGE[ev] ? 'At the ' + STAGE[ev].toLowerCase() : STAFF ? 'No table' : '—')}</span>
      <button type="button" class="x" data-r="${idx}" title="Remove">×</button></span>${(r.x || []).filter(m => m[0] === e).map(m =>
      `<div class="moment">⭐ <b>${esc(m[1])}</b> ${esc(m[2])}</div>`).join('')}</li>`).join('');
  document.querySelectorAll('.x').forEach(b => b.onclick = e2 => { e2.stopPropagation(); state.people.splice(+b.dataset.r, 1); save(); render(); });
  document.querySelectorAll('.people li').forEach(li => li.onclick = () => { if (li.dataset.t) { state.tab = li.dataset.t; save(); render(); } });

  // One card per table my people sit at
  const byTable = {};
  // the couple have no spot at Haldi / the ceremony: show them at the pergola / mandap ('1' = couple)
  mine.forEach(({ p, r }) => { const t = spotOf(r); if (t) (byTable[t] = byTable[t] || { names: new Set(), mates: [] }).names.add(p.name.toLowerCase()); });
  mine.forEach(({ p, r }) => { const t = spotOf(r); if (t && !byTable[t].mates.length) byTable[t].mates = STAFF ? STAFF_MATES(e, t) || [] : (r.m[e] ? unlock(r.m[e], p.k) : []); });
  const L = D.layout[ev];
  if (STAFF && state.tab && !byTable[state.tab] && STAFF_MATES(e, state.tab))       // staff: any table tapped on the plan
    byTable[state.tab] = { names: new Set(), mates: STAFF_MATES(e, state.tab) };
  const spots = Object.keys(byTable).sort(spotSort);
  $('evinfo').hidden = spots.length > 0;   // the table card's header shows the event instead
  if (!spots.length && STAFF) {   // staff, nothing picked yet: just the plan + totals (tap a table or search)
    $('evinfo').hidden = true;
    $('tables').innerHTML = `<div class="box tcard" style="border-radius:16px"><div class="thead"><h2><span class="hic">${theme(ev).ic}</span> ${esc(ev)}</h2>
        <div class="twhen">${esc([inf.short, time].filter(Boolean).join(' · '))}${inf.where ? `<br><a class="loc" data-spot="${esc(ev)}">&#128205; ${esc(inf.where)}</a>` : ''}</div></div>
      ${planSVG(L, null, { accent: '#06425A', stage: STAGE[ev], plain: NO_STAGE[ev], dark: true, click: true, counts: STAFF_COUNTS(e) })}
      ${staffSum(e, L)}</div>`;
    document.querySelectorAll('.tcard [data-t]').forEach(el => el.onclick = () => { state.tab = el.dataset.t; save(); render(); });
    return;
  }
  if (!spots.length) { $('tables').innerHTML = ''; return; }
  if (!spots.includes(String(state.tab))) state.tab = spots[0];
  const t = String(state.tab), info = byTable[t];
  // one pane per tab, all built now and stacked in the same spot; only the chosen one is
  // visible, so the card is always as tall as the tallest tab and nothing jumps
  const pane = x => {
    const inf2 = byTable[x];
    const mates = inf2.mates.map(n => `<li class="${inf2.names.has(n.toLowerCase()) ? 'mine' : ''}">${esc(n)}${
      STAFF && STAFF_TAGS(n) ? `<small>${esc(STAFF_TAGS(n))}</small>` : ''}</li>`).join('');
    // staff: "Table 7 · groom's side · 8 of 10 seats" above a numbered list with tags
    const staffHead = STAFF ? `<div class="tsum"><b>${esc(spotName(x))}</b> · ${esc(spotSide(L, x))} · ${inf2.mates.length} of ${String(x) === '1' ? 2 : (L.seats || {})[x] || 10} seats</div>` : '';
    return `${planSVG(L, x, { accent: '#06425A', stage: STAGE[ev], plain: NO_STAGE[ev], dark: true, click: STAFF, counts: STAFF ? STAFF_COUNTS(e) : null, also: [] })}
      ${STAFF ? staffSum(e, L) : ''}
      ${staffHead}${(x === 'OG' || x === 'OB') && !STAFF ? `<p class="openmsg">${x === 'OG' ? "Open Seating – Groom's Side" : "Open Seating – Bride's Side"} &ndash; sit anywhere there!</p>`
        : `<${STAFF ? 'ol' : 'ul'} class="mates${STAFF ? ' staff-list' : ''}">${mates}</${STAFF ? 'ol' : 'ul'}>`}`;
  };
  $('tables').innerHTML = `${spots.length > 1 ? '<p class="ttip">&#128073; Tap a tab below to highlight that seating area.</p>' : ''}<div class="ttabs">${spots.map(x =>
      `<button class="ttab${x === t ? ' on' : ''}" data-t="${esc(x)}">${esc(x === '1' && STAGE[ev] ? 'At the ' + STAGE[ev].toLowerCase() : spotName(x))}</button>`).join('')}</div>
    <div class="box tcard"><div class="thead"><h2><span class="hic">${theme(ev).ic}</span> ${esc(ev)}</h2>
        <div class="twhen">${esc([inf.short, time].filter(Boolean).join(' · '))}${inf.where ? `<br><a class="loc" data-spot="${esc(ev)}">&#128205; ${esc(inf.where)}</a>` : ''}</div></div>
      <div class="tpanes">${spots.map(x => `<div class="tpane${x === t ? ' on' : ''}">${pane(x)}</div>`).join('')}</div></div>`;
  document.querySelectorAll('.ttab').forEach((b, k) => b.onclick = () => {
    state.tab = b.dataset.t; save();
    document.querySelectorAll('.ttab').forEach((x, j) => x.classList.toggle('on', j === k));
    document.querySelectorAll('.tpane').forEach((x, j) => x.classList.toggle('on', j === k));
    document.querySelectorAll('#people li').forEach(li => li.classList.toggle('sel', li.dataset.t === state.tab));
  });
  if (STAFF) document.querySelectorAll('.tcard [data-t]').forEach(el => el.onclick = () => { state.tab = el.dataset.t; save(); render(); });
}

// staff pages: "181 seated · 200 seats · 20 tables" (+ any table over capacity)
// "20 tables (16 round + 2 snake)": a snake seats 20 so it counts as 2 tables
function tableCount(L, n) {
  if (L.open) return `<b>open</b> seating`;
  if (isRowSpot(L.L[0] || L.R[0])) return `<b>${n}</b> rows`;
  const SHORT = { Serpentine: 'snake', Round: 'round', Rectangular: 'long', Square: 'square' }, by = {};
  let eq = 0;
  for (const t of [...L.L, ...L.R]) { const k = SHORT[L.type[t]] || String(L.type[t]).toLowerCase(); by[k] = (by[k] || 0) + 1; eq += (L.seats[t] || 10) / 10; }
  const parts = Object.entries(by).map(([k, v]) => `${v} ${k}`);
  return `<b>${Math.round(eq * 2) / 2}</b> tables` + (parts.length > 1 ? ` <small>(${parts.join(' + ')})</small>` : '');
}

function staffSum(e, L) {
  const c = STAFF_COUNTS(e), seated = Object.values(c).reduce((a, b) => a + b, 0);
  const seats = Object.values(L.seats).reduce((a, b) => a + b, 0) + (c['1'] || 0), n = L.L.length + L.R.length;   // + table 1, the couple's 2 seats
  const over = Object.keys(c).filter(t => c[t] > (L.seats[t] || 10)).filter(t => t !== '1').map(spotName);
  return `<div class="sum"><span><b>${seated}</b> seated</span><span><b>${seats}</b> seats</span>
    <span>${tableCount(L, n)}</span>
    <span><i class="dot"></i> <b>${seats - seated}</b> open</span>` +
    (over.length ? `<span class="over">Over capacity: ${over.join(', ')}</span>` : '') +
    (STAFF_NOTABLE(e).length ? `<span class="over">No table (tap to add): ${STAFF_NOTABLE(e).map(n => `<a class="addme" data-add="${esc(n)}">${esc(n.split(' | ')[0])}</a>`).join(', ')}</span>` : '') + `</div>`;
}

// the little "i": tap to show / hide the help bubble
$('infobtn').onclick = () => { $('tip').hidden = !$('tip').hidden; };

function addPerson(name, k, i) {
  if (!state.people.some(p => p.k === k && p.i === i)) state.people.push({ name, k, i });
  save(); $('fn').value = ''; $('ln').value = ''; $('out').innerHTML = ''; render();
}

// the "couldn't find" message goes away as soon as they start retyping
['fn', 'ln'].forEach(id => $(id).addEventListener('input', () => { if ($('out').querySelector('.msg')) $('out').innerHTML = ''; }));
$('f').onsubmit = async ev => {
  ev.preventDefault();
  const name = title($('fn').value + ' ' + $('ln').value), k = norm($('fn').value, $('ln').value);
  const recs = await loadPerson(k);
  if (!recs) {
    $('out').innerHTML = `<div class="msg">We couldn't find &ldquo;${esc(name)}&rdquo;. Please type it exactly as on your invitation.</div>`;
    return;
  }
  // staff first-name matches carry the full name (r.n) and its own key (r.k)
  const pick = i => recs[i].k ? addPerson(recs[i].n, recs[i].k, 0) : addPerson(recs[i].n || name, k, i);
  if (recs.length === 1) return pick(0);
  $('out').innerHTML = `<div class="msg">More than one guest has this name. Which one?</div>` +
    recs.map((r, i) => `<button type="button" class="pick" data-i="${i}">${esc(r.n || name)}${r.p ? ' · Party: ' + esc(STAFF ? r.p : unlock(r.p, k)) : ''}</button>`).join('');
  document.querySelectorAll('.pick').forEach(b => b.onclick = () => pick(+b.dataset.i));
};
// guests already added on this phone: fetch just their files, then draw
Promise.all([...new Set(state.people.map(p => p.k))].map(loadPerson)).then(render);
