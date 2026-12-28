/**
 * Copyright:   © 2026 Magnata, Inc. All rights reserved.
 * File:        login.js
 * Author:      Sudha Mantri
 * Company:     Magnata, Inc.
 * Date:        2026-12-08
 * Version:     1.0
 * Description: Username + password gate for admin.html and planner.html.
 *              The names file (admin_locked.js) is encrypted; the right login
 *              unlocks it in the browser, then staff.js + app.js load as
 *              before. A wrong login unlocks nothing. Stays logged in until
 *              the browser tab is closed.
 */
(function () {
  const L = window.ADMIN_LOCKED, b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const SKEY = 'ky_admin_session';
  async function open(master) {
    const k = await crypto.subtle.importKey('raw', master, 'AES-GCM', false, ['decrypt']);
    const txt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(L.data.iv) }, k, b64(L.data.ct));
    window.ADMIN = JSON.parse(new TextDecoder().decode(txt));
    sessionStorage.setItem(SKEY, btoa(String.fromCharCode(...new Uint8Array(master))));
    document.getElementById('gate').remove();
    if (location.hash) history.replaceState(null, '', location.pathname + location.search);   // after login: always start on Seating
    const who = sessionStorage.getItem('ky_admin_user'), badge = document.querySelector('.adminbadge');   // badge = who is logged in
    if (badge) {   // red badge: who is logged in; tap it to log out
      badge.textContent = who || 'admin';
      badge.hidden = false;   // only once logged in
      badge.insertAdjacentHTML('afterend', '<button type="button" class="logout" hidden>Log out</button>');
      const out = badge.nextElementSibling;
      badge.onclick = ev => { ev.stopPropagation(); out.hidden = !out.hidden; };
      document.addEventListener('click', () => { out.hidden = true; });
      out.onclick = () => { sessionStorage.clear(); location.reload(); };   // straight back to the login
    }
    const gi = document.getElementById('gateinfo'); if (gi) gi.remove();
    for (const f of ['staff.js', 'app.js']) await new Promise(ok => {   // then the normal admin app
      const s = document.createElement('script'); s.src = f + '?v=' + Date.now(); s.onload = ok; document.body.appendChild(s);
    });
  }
  async function login(user, pass) {
    const u = L.users[user.trim().toLowerCase()];
    if (!u) return false;
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(`${user.trim().toLowerCase()}:${pass}`), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64(u.salt), iterations: u.iter, hash: 'SHA-256' },
      base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    try { return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64(u.iv) }, key, b64(u.ct))); }
    catch (e) { return false; }
  }
  if (!L) {   // no logins made yet on this laptop
    document.getElementById('f').outerHTML = '<div class="box msg">No logins set up yet. In Terminal: node logins.js add sudha, then ./update.sh</div>';
    return;
  }
  const gate = document.createElement('form');
  gate.id = 'gate'; gate.className = 'box gate';
  gate.innerHTML = `<input id="gu" placeholder="Username" autocomplete="username" autocapitalize="none" required>
    <span class="pw"><input id="gp" type="password" placeholder="Password" autocomplete="current-password" required><button type="button" id="eye" aria-label="Show password">&#128065;</button></span>
    <button class="go" type="submit">Log in</button><div id="gmsg" class="msg"></div>`;
  document.getElementById('f').before(gate);
  // what this page is, under the login box (gone once logged in)
  gate.insertAdjacentHTML('afterend', `<div id="gateinfo" class="gateinfo">
    <h2>Admin Page &middot; Krishna Weds Yashan</h2>
    <p class="gwhen">Cancún &middot; Feb 25&ndash;27, 2027 &middot; JW Marriott &amp; Marriott All-Inclusive</p>
    <ul>
      <li>&#127869;&#65039; Every guest's seat at all 6 events</li>
      <li>&#128203; Tap any table or area on a plan to see who is there</li>
      <li>&#128248; Photo groups and who is in each</li>
      <li>&#128202; Seat counts per table and per event</li>
    </ul>
    <p class="gnote">For the wedding family and planners only. Please don't share this login.</p>
  </div>`);
  document.getElementById('f').hidden = true;
  document.getElementById('eye').onclick = () => {   // 👁 show / hide the password
    const p = document.getElementById('gp'); p.type = p.type === 'password' ? 'text' : 'password';
    document.getElementById('eye').style.opacity = p.type === 'text' ? 1 : .55;
  };
  gate.onsubmit = async ev => {
    ev.preventDefault();
    document.getElementById('gmsg').textContent = 'Checking…';
    const m = await login(document.getElementById('gu').value, document.getElementById('gp').value);
    if (!m) { document.getElementById('gmsg').textContent = 'Wrong username or password.'; return; }
    sessionStorage.setItem('ky_admin_user', document.getElementById('gu').value.trim());
    document.getElementById('f').hidden = false; open(m);
  };
  const saved = sessionStorage.getItem(SKEY);   // same tab, already logged in
  if (saved) { document.getElementById('f').hidden = false; open(b64(saved)).catch(() => { sessionStorage.removeItem(SKEY); location.reload(); }); }
})();
