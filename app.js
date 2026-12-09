/**
 * Copyright:   © 2026 Magnata, Inc. All rights reserved.
 * File:        app.js
 * Author:      Sudha Mantri
 * Company:     Magnata, Inc.
 * Date:        2026-12-08
 * Version:     1.0
 * Description: The seating app - shared by index.html (guests), admin.html
 *              and planner.html. Same page, same code; the staff pages just
 *              load staff.js first (all names + tap any table on the plan).
 */
const D = window.SEATING, STAFF = !!window.STAFF, KEY = STAFF ? 'ky_staff_v1' : 'ky_seating_v2', $ = id => document.getElementById(id);
const INFO = {
  'Welcome Dinner': { short: 'Thu, Feb 25', when: 'Thursday, February 25 · 6:00 PM', where: 'Beachside Garden, JW Marriott' },
  'Haldi & Holi':   { short: 'Fri, Feb 26', when: 'Friday, February 26 · 10:00 AM',  where: 'Delphina Beach, Marriott All-Inclusive' },
  'Sangeet':        { short: 'Fri, Feb 26', when: 'Friday, February 26 · 6:00 PM',   where: 'La Isla Events Terrace, Marriott All-Inclusive' },
  'Wedding Ceremony': { short: 'Sat, Feb 27', when: 'Saturday, February 27 · 9:30 AM', where: 'On the beach in front of Beachside Garden, JW Marriott' },
  'Wedding Lunch':  { short: 'Sat, Feb 27', when: 'Saturday, February 27 · 12:00 PM', where: '' },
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
// Important Info + Resort Maps: one copy here for every page (guest, admin,
// planner). Two buttons top right in the header open each as its own page;
// "Back to seating" (or the same button again) returns. Styles: styles.css.
document.querySelector('.hero').insertAdjacentHTML('beforeend',
  '<div class="topnav"><button type="button" data-view="info">&#8505;&#65039; Info</button>' +
  '<button type="button" data-view="maps">&#128506;&#65039; Maps</button>' +
  '<a class="btn" href="https://withjoy.com/krishna-weds-yashan" target="_blank" rel="noopener">&#127760; Website</a></div>');
$('f').insertAdjacentHTML('beforebegin', `
<!-- Guest information (Sudha 12/9), word for word from the card -->
  <section class="box ginfo" id="view-info" hidden>
    <button type="button" class="back" data-view="">&larr; Back to seating</button>
    <h2>Important Info</h2>
    <h3>Dining at Our Events</h3>
    <p>Enjoy a variety of international and Indian cuisines, with both vegetarian and non-vegetarian options. The wedding lunch will be exclusively vegetarian.</p>
    <p>Dietary and allergy information provided during your RSVP has been shared with the resort. Individually prepared and plated meals will be available at wedding events for guests who have reported food allergies. Guests are also welcome to enjoy the buffet, mindful of their individual dietary needs. For any special requirements, please speak directly with the resort staff.</p>
    <h3>Resort Dining</h3>
    <p>Throughout your stay, you are welcome to enjoy the resort&rsquo;s all-inclusive restaurants and bars. Some specialty restaurants may require reservations, which can be made up to seven days in advance through the concierge or front desk.</p>
    <h3>Resort Information</h3>
    <p>Check-out: 12:00 noon. Your all-inclusive benefits continue until 3:00 PM on your departure day.</p>
    <p>All-inclusive privileges apply exclusively to Marriott Canc&uacute;n All-Inclusive and do not extend to the neighboring JW Marriott Canc&uacute;n.</p>
    <h3>Important Contacts</h3>
    <ul class="contacts">
      <li>Jennyfer Reyes &middot; Wedding Planner<br><a href="tel:+529842158539">+52 984 215 8539</a></li>
      <li>Lilly Cruz &middot; Wedding Planner<br><a href="tel:+529981360120">+52 998 136 0120</a></li>
      <li>Prince Riviera &middot; Transportation<br><a href="tel:+529981319674">+52 998 131 9674</a></li>
      <li>Marriott &middot; Front Desk<br><a href="tel:+529988812000">+52 998 881 2000</a></li>
      <li>Christian Moreno &middot; Marriott Manager<br><a href="tel:+529988489600,6620">+52 998 848 9600 ext. 6620</a></li>
      <li>General Emergency &middot; <a href="tel:911">911</a></li>
    </ul>
  </section>
  <section class="box ginfo" id="view-maps" hidden>
    <button type="button" class="back" data-view="">&larr; Back to seating</button>
    <h2>Resort Maps</h2>
    <h3>Marriott Canc&uacute;n All-Inclusive</h3>
    <a href="maps/marriott_all_inclusive.jpg" target="_blank"><img class="map" src="maps/marriott_all_inclusive.jpg" alt="Marriott All-Inclusive map" loading="lazy"></a>
    <h3>JW Marriott Canc&uacute;n</h3>
    <a href="maps/jw_marriott.jpg" target="_blank"><img class="map" src="maps/jw_marriott.jpg" alt="JW Marriott map" loading="lazy"></a>
    <p class="hint">Tap a map to open it full size and zoom in.</p>
  </section>
`);
function showView(v) {
  document.body.dataset.view = v || '';
  ['info', 'maps'].forEach(x => { $('view-' + x).hidden = x !== v; });
  document.querySelectorAll('.topnav button').forEach(b => b.classList.toggle('on', b.dataset.view === v));
  window.scrollTo(0, 0);
}
document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-view]'); if (!b) return;
  const v = b.dataset.view;
  showView(v && document.body.dataset.view !== v ? v : '');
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
  $('evbox').hidden = $('people').hidden = $('evinfo').hidden = !has && !STAFF;
  $('gobtn').textContent = has ? '+ Add guest' : 'Find';
  if (!has && !STAFF) { $('tables').innerHTML = ''; return; }

  $('events').innerHTML = D.events.map((x, j) =>
    `<button class="ev${j === e ? ' on' : ''}" data-e="${j}" style="--c:${theme(x).c}"><span class="ic">${theme(x).ic}</span>${theme(x).tab || x}<small>${(INFO[x] || {}).short || ''}</small></button>`).join('');
  const inf = INFO[ev] || {};
  // one line: icon + event + short date/time; venue (if any) on a small second line
  const time = (inf.when || '').split(' · ')[1] || '';
  $('evinfo').innerHTML = `<b>${theme(ev).ic} ${esc(ev)}</b> <span class="evwhen">${esc([inf.short, time].filter(Boolean).join(' · '))}</span>` +
    (inf.where ? `<span class="evline">${esc(inf.where)}</span>` : '');
  document.querySelectorAll('.ev').forEach(b => b.onclick = () => { state.ev = +b.dataset.e; state.tab = null; save(); render(); });
  const C = theme(ev).c;
  document.body.style.setProperty('--c', C);
  document.body.style.setProperty('--hi', theme(ev).hi || '#FAF2DB');   // bright event header

  // Added guests (under the name fields), with their table for this event
  const mine = state.people.map((p, idx) => ({ p, idx, r: rec(p) })).filter(x => x.r);
  $('people').innerHTML = mine.map(({ p, idx, r }) =>
    `<li class="${r.t[e] && String(r.t[e]) === String(state.tab) ? 'sel' : ''}" data-t="${esc(r.t[e] || '')}"><span>${esc(p.name)}${(r.d || []).filter(d => d[0] === e || d[0] === -1).map(d => `<span class="dset">💃 ${esc(d[1])}</span>`).join('')}</span><span><span class="tbl${!r.t[e] && STAFF && !STAGE[ev] ? ' none' : ''}">${r.t[e] ? esc(spotName(r.t[e])) : (STAGE[ev] ? 'At the ' + STAGE[ev].toLowerCase() : STAFF ? 'No table' : '—')}</span>
      ${STAFF ? `<button type="button" class="pen" data-n="${esc(r.key || p.name)}" title="Change table">✏️</button>` : ''}<button type="button" class="x" data-r="${idx}" title="Remove">×</button></span>${(r.x || []).filter(m => m[0] === e).map(m =>
      `<div class="moment">⭐ <b>${esc(m[1])}</b> ${esc(m[2])}</div>`).join('')}</li>`).join('');
  document.querySelectorAll('.x').forEach(b => b.onclick = e2 => { e2.stopPropagation(); state.people.splice(+b.dataset.r, 1); save(); render(); });
  document.querySelectorAll('.people li').forEach(li => li.onclick = () => { if (li.dataset.t) { state.tab = li.dataset.t; save(); render(); } });
  if (STAFF) document.querySelectorAll('.pen').forEach(b => b.onclick = e2 => { e2.stopPropagation(); b.replaceWith(STAFF_PICKER(b.dataset.n, e)); });

  // One card per table my people sit at
  const byTable = {};
  mine.forEach(({ p, r }) => { const t = r.t[e]; if (t) (byTable[t] = byTable[t] || { names: new Set(), mates: [] }).names.add(p.name.toLowerCase()); });
  mine.forEach(({ p, r }) => { const t = r.t[e]; if (t && !byTable[t].mates.length) byTable[t].mates = STAFF ? STAFF_MATES(e, t) || [] : unlock(r.m[e], p.k); });
  const L = D.layout[ev];
  if (STAFF && state.tab && !byTable[state.tab] && STAFF_MATES(e, state.tab))       // staff: any table tapped on the plan
    byTable[state.tab] = { names: new Set(), mates: STAFF_MATES(e, state.tab) };
  const spots = Object.keys(byTable).sort(spotSort);
  $('evinfo').hidden = spots.length > 0;   // the table card's header shows the event instead
  if (!spots.length && STAFF) {   // staff, nothing picked yet: just the plan + totals (tap a table or search)
    $('evinfo').hidden = true;
    $('tables').innerHTML = `<div class="box tcard" style="border-radius:16px"><div class="thead"><h2><span class="hic">${theme(ev).ic}</span> ${esc(ev)}</h2>
        <div class="twhen">${esc([inf.short, time].filter(Boolean).join(' · '))}${inf.where ? '<br>' + esc(inf.where) : ''}</div></div>
      ${planSVG(L, null, { accent: '#06425A', stage: STAGE[ev], plain: NO_STAGE[ev], dark: true, click: true, counts: STAFF_COUNTS(e) })}
      ${staffSum(e, L)}</div>`;
    document.querySelectorAll('.tcard [data-t]').forEach(el => el.onclick = () => { state.tab = el.dataset.t; save(); render(); });
    return;
  }
  if (!spots.length) { $('tables').innerHTML = ''; return; }
  if (!spots.includes(String(state.tab))) state.tab = spots[0];
  const t = String(state.tab), info = byTable[t];
  const mates = info.mates.map(n => `<li class="${info.names.has(n.toLowerCase()) ? 'mine' : ''}">${esc(n)}${
    STAFF && STAFF_TAGS(n) ? `<small>${esc(STAFF_TAGS(n))}</small>` : ''}</li>`).join('');
  // staff: "Table 7 · left of the dance floor · 8 of 10 seats" above a numbered list with tags
  const staffHead = STAFF ? `<div class="tsum"><b>${esc(spotName(t))}</b> · ${esc(spotSide(L, t))} · ${info.mates.length} of ${String(t) === '1' ? 2 : (L.seats || {})[t] || 10} seats</div>` : '';
  $('tables').innerHTML = `<div class="ttabs">${spots.map(x =>
      `<button class="ttab${x === t ? ' on' : ''}" data-t="${esc(x)}">${esc(spotName(x))}</button>`).join('')}</div>
    <div class="box tcard"><div class="thead"><h2><span class="hic">${theme(ev).ic}</span> ${esc(ev)}</h2>
        <div class="twhen">${esc([inf.short, time].filter(Boolean).join(' · '))}${inf.where ? '<br>' + esc(inf.where) : ''}</div></div>
      ${planSVG(L, t, { accent: '#06425A', stage: STAGE[ev], plain: NO_STAGE[ev], dark: true, click: STAFF, counts: STAFF ? STAFF_COUNTS(e) : null,
        also: mine.map(x => String(x.r.t[e] || '')).filter(Boolean) })}
      ${STAFF ? staffSum(e, L) : ''}
      ${staffHead}<${STAFF ? 'ol' : 'ul'} class="mates${STAFF ? ' staff-list' : ''}">${mates}</${STAFF ? 'ol' : 'ul'}></div>`;
  document.querySelectorAll('.ttab').forEach(b => b.onclick = () => { state.tab = b.dataset.t; save(); render(); });
  if (STAFF) document.querySelectorAll('.tcard [data-t]').forEach(el => el.onclick = () => { state.tab = el.dataset.t; save(); render(); });
}

// staff pages: "181 seated · 200 seats · 20 tables" (+ any table over capacity)
// "20 tables (16 round + 2 snake)": a snake seats 20 so it counts as 2 tables
function tableCount(L, n) {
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

$('f').onsubmit = async ev => {
  ev.preventDefault();
  const name = title($('fn').value + ' ' + $('ln').value), k = norm($('fn').value, $('ln').value);
  const recs = await loadPerson(k);
  if (!recs) {
    $('out').innerHTML = `<div class="msg">We couldn't find that name. Please check the spelling.</div>`;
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
