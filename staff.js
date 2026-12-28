/**
 * Copyright:   © 2026 Magnata, Inc. All rights reserved.
 * File:        staff.js
 * Author:      Sudha Mantri
 * Company:     Magnata, Inc.
 * Date:        2026-12-08
 * Version:     1.0
 * Description: Add-on for admin.html and planner.html. Loads before app.js
 *              and turns the staff data (admin_data.js / planner_data.js)
 *              into the same shape the guest page uses, so all three pages
 *              run the SAME app.js. Staff extras: tap any table on the plan
 *              to see who sits there; seat counts on the plan.
 *              ✏️ next to a guest = change their table (dropdown, full tables
 *              greyed out, "— No table" to free a seat); moves go to moves.json.
 */
(function () {
  const A = window.ADMIN, enc = new TextEncoder();
  const norm = s => s.normalize('NFKD').replace(/[^\x00-\x7f]/g, '').toLowerCase()
    .replace(/[^a-z ]/g, '').replace(/\s+/g, ' ').trim();
  const hexBytes = h => { const b = []; for (let i = 0; i < h.length; i += 2) b.push(parseInt(h.substr(i, 2), 16)); return b; };
  // same lock as build.py (XOR with a SHA-256 keystream), so app.js can open it
  const lock = (text, k) => {
    const data = enc.encode(text), out = new Uint8Array(data.length);
    for (let blk = 0; blk * 32 < data.length; blk++) {
      const ks = hexBytes(sha256('roster|' + k + '|' + blk));
      for (let j = 0; j < 32 && blk * 32 + j < data.length; j++) out[blk * 32 + j] = data[blk * 32 + j] ^ ks[j];
    }
    let s = ''; out.forEach(b => s += String.fromCharCode(b)); return btoa(s);
  };
  // Table moves made on this page (✏️). Kept in this browser and written to
  // moves.json in the Seating App folder; gather_guests.py applies them after
  // the automatic seating, so they survive every new withjoy export.
  // {"Sudha Mantri": {"Reception": "3"}}   "" = no table
  const MOVES_KEY = 'ky_moves_v2';   // v2: only moves that were really saved to moves.json
  let moves = JSON.parse(localStorage.getItem(MOVES_KEY) || '{}');
  // primary key = name + withjoy Party (two Kiran Patels are different people)
  A.guests.forEach(g => { g.key = g.p ? g.n + ' | ' + g.p : g.n; });
  A.guests.forEach(g => Object.entries(moves[g.key] || {}).forEach(([ev, t]) => {
    const e = A.events.indexOf(ev); if (e >= 0) g.t[e] = t;
  }));
  const mates = (e, t) => A.guests.filter(g => t && String(g.t[e]) === String(t)).map(g => g.n).sort();
  // withjoy Party shown (and searchable) for staff, e.g. two "Kiran Patel"s
  A.guests.forEach(g => { if (g.p) g.g = (g.g ? g.g + ' · ' : '') + 'Party: ' + g.p; });
  const people = {};
  A.guests.forEach(g => {
    const k = norm(g.n);
    const m = A.events.map((_, e) => g.t[e] ? lock(JSON.stringify(mates(e, g.t[e])), k) : '');
    const r = { n: g.n, key: g.key, g: g.g, p: g.p || '', t: g.t, m, x: g.x || [], d: g.d || [], ph: g.ph || [] };
    (people[sha256(k)] = people[sha256(k)] || []).push(r);
    const first = norm(g.n.split(' ')[0]);                       // also findable by first name alone
    if (first !== k) (people[sha256(first)] = people[sha256(first)] || []).push({ ...r, k });
  });
  window.SEATING = { events: A.events, layout: A.layout, people };
  window.STAFF = true;
  window.STAFF_MATES = (e, t) => { const m = mates(e, t); return m.length ? m : null; };
  // under each name in a table's list: only the Reception table and photo group(s)
  const recep = A.events.indexOf('Reception'), tags = {};
  A.guests.forEach(g => { tags[g.n] = [g.t[recep] ? 'Table ' + g.t[recep] : '', (g.ph || []).length ? '📸 Photo group: ' + g.ph.join(', ') : ''].filter(Boolean).join(' · '); });
  window.STAFF_TAGS = n => tags[n] || '';
  window.STAFF_COUNTS = e => { const c = {}; A.guests.forEach(g => { const t = g.t[e]; if (t) c[t] = (c[t] || 0) + 1; }); return c; };
  const isRowEv = e => Object.values(A.layout[A.events[e]].type || {}).some(x => String(x).toLowerCase() === 'row');
  window.STAFF_NOTABLE = e => isRowEv(e) ? [] : A.guests.filter(g => !g.t[e] && !g.t.includes('1')).map(g => g.key);   // the couple: at the pergola / mandap

  // ✏️ -> dropdown: "— No table" + every table / row with its count; full ones greyed out
  window.STAFF_PICKER = (key, e) => {
    const g = A.guests.find(x => x.key === key), L = A.layout[A.events[e]], c = STAFF_COUNTS(e), cur = String(g.t[e] || '');
    const spots = [...(isRowEv(e) ? [] : ['1']), ...L.L, ...L.R].map(String).sort(spotSort);
    const cap = t => t === '1' ? 2 : (L.seats || {})[t] || 10;
    const sel = document.createElement('select');
    sel.className = 'pick';
    sel.innerHTML = `<option value="">— No table</option>` + spots.map(t => {
      const full = c[t] >= cap(t) && t !== cur;
      return `<option value="${t}"${t === cur ? ' selected' : ''}${full ? ' disabled' : ''}>${spotName(t)} · ${c[t] || 0}/${cap(t)}${full ? ' full' : ''}</option>`;
    }).join('');
    if (!cur) sel.value = '';
    sel.onclick = ev => ev.stopPropagation();
    // the move happens right away (kept in this browser); moves.json is written
    // silently once the folder is connected (📁 button, one time only)
    sel.onchange = () => {
      g.t[e] = sel.value;
      (moves[key] = moves[key] || {})[A.events[e]] = sel.value;
      localStorage.setItem(MOVES_KEY, JSON.stringify(moves));
      if (sel.value) state.tab = sel.value;
      save(); render(); saveMovesFile(false);
    };
    setTimeout(() => sel.focus(), 0);
    return sel;
  };

  // write moves.json into the Seating App folder (Chrome asks once which folder)
  const DB = () => new Promise(ok => {
    try { const r = indexedDB.open('ky_seating', 1); r.onupgradeneeded = () => r.result.createObjectStore('h'); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); }
    catch (err) { ok(null); }
  });
  const getDir = async () => { const db = await DB(); if (!db) return null; return new Promise(ok => { const q = db.transaction('h').objectStore('h').get('dir'); q.onsuccess = () => ok(q.result); q.onerror = () => ok(null); }); };
  const putDir = async d => { const db = await DB(); if (db) db.transaction('h', 'readwrite').objectStore('h').put(d, 'dir'); };
  // ask = true only from the 📁 button (Chrome's folder picker needs a tap)
  async function saveMovesFile(ask) {
    const bar = document.getElementById('movebar'), n = Object.keys(moves).length;
    try {
      let dir = await getDir();
      const ok = dir && (await dir.queryPermission({ mode: 'readwrite' })) === 'granted'
        || dir && ask && (await dir.requestPermission({ mode: 'readwrite' })) === 'granted';
      if (!ok) {
        if (!ask) throw new Error('not connected');
        dir = await showDirectoryPicker({ id: 'seating', mode: 'readwrite' }); await putDir(dir);
      }
      const f = await (await dir.getFileHandle('moves.json', { create: true })).createWritable();
      await f.write(JSON.stringify(moves, null, 1)); await f.close();
      bar.textContent = n ? `✓ ${n} moved · saved · run ./update.sh to update the guest page` : '';
    } catch (err) {
      if (!n) { bar.textContent = ''; return; }
      bar.innerHTML = `${n} moved · <button type="button" id="savemoves">📁 Save moves</button>`;
      document.getElementById('savemoves').onclick = () => saveMovesFile(true);
    }
  }
  const bar = document.createElement('div');
  bar.id = 'movebar'; bar.className = 'movebar';
  document.getElementById('f').after(bar);
  saveMovesFile(false);

  // tap a name in "No table: ..." -> add them to the list, ready for ✏️
  document.addEventListener('click', ev => {
    const a = ev.target.closest('[data-add]'); if (!a) return;
    const g = A.guests.find(x => x.key === a.dataset.add), k = norm(g.n), recs = window.SEATING.people[sha256(k)] || [];
    addPerson(g.n, k, Math.max(0, recs.findIndex(r => r.n === g.n && r.t === g.t)));
  });

  document.getElementById('ln').required = false;   // a first name is enough on staff pages

  // Same name entry as the guest page (First, Last, Find / + Add guest), PLUS
  // suggestions while typing: part of a first or last name (or a tag such as
  // "dance set 2") lists matching guests with their table; tap one to add them.
  const fn = document.getElementById('fn'), ln = document.getElementById('ln'), out = document.getElementById('out');
  document.getElementById('tip').textContent = 'Type a first and/or last name and tap Find, or tap a suggestion as you type (part of a name or a tag like "dance set 2" works). '
    + 'Tap any table on the plan to see who sits there. Red dots = open seats.';
  const suggest = () => {
    const q = (fn.value + ' ' + ln.value).trim().toLowerCase().replace(/\s+/g, ' '), e = Math.min(state.ev, A.events.length - 1);
    if (q.length < 2) { out.innerHTML = ''; return; }
    const words = q.split(' ');
    const hits = A.guests.filter(g => { const h = (g.n + ' ' + g.g).toLowerCase(); return words.every(w => h.includes(w)); }).slice(0, 50);
    out.innerHTML = hits.length ? '<ul class="people hits">' + hits.map(g =>
      `<li data-g="${A.guests.indexOf(g)}"><span>${g.n}${g.p ? ` <small>(${g.p})</small>` : ''}</span><span class="tbl">${g.t[e] ? spotName(g.t[e]) : '–'}</span></li>`).join('') + '</ul>'
      : '<div class="msg">No match</div>';
    out.querySelectorAll('li').forEach(li => li.onclick = () => {
      const g = A.guests[+li.dataset.g], k = norm(g.n), recs = window.SEATING.people[sha256(k)] || [];
      addPerson(g.n, k, Math.max(0, recs.findIndex(r => r.n === g.n && r.t === g.t)));
      if (g.t[e]) { state.tab = String(g.t[e]); save(); render(); }
    });
  };
  fn.addEventListener('input', suggest);
  ln.addEventListener('input', suggest);
})();
