/**
 * Copyright:   © 2026 Magnata, Inc. All rights reserved.
 * File:        lock_admin.js
 * Author:      Sudha Mantri
 * Company:     Magnata, Inc.
 * Date:        2026-12-08
 * Version:     1.0
 * Description: Locks admin_data.js (real names) into admin_locked.js with
 *              AES-256-GCM. A new random key every run, wrapped once for each
 *              user in logins.json - so a removed user is locked out after
 *              the next ./update.sh. admin_locked.js is safe to put online.
 * Usage:       node lock_admin.js   (update.sh runs it)
 */
const fs = require('fs'), crypto = require('crypto'), path = require('path');
const here = f => path.join(__dirname, f);
const logins = fs.existsSync(here('logins.json')) ? JSON.parse(fs.readFileSync(here('logins.json'), 'utf8')) : {};
if (!Object.keys(logins).length) { console.log('No logins yet (node logins.js add <name>) - admin_locked.js not made.'); process.exit(0); }
const raw = fs.readFileSync(here('admin_data.js'), 'utf8').replace(/^window\.ADMIN=/, '').replace(/;\s*$/, '');
const gcm = (key, data) => {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ct = Buffer.concat([c.update(data), c.final(), c.getAuthTag()]);   // WebCrypto wants the tag at the end
  return { iv: iv.toString('base64'), ct: ct.toString('base64') };
};
const master = crypto.randomBytes(32), users = {};
for (const [u, x] of Object.entries(logins)) users[u] = { salt: x.salt, iter: x.iter, ...gcm(Buffer.from(x.key, 'base64'), master) };
const out = { users, data: gcm(master, Buffer.from(raw)) };
fs.writeFileSync(here('admin_locked.js'), 'window.ADMIN_LOCKED=' + JSON.stringify(out) + ';\n');
console.log(`admin_locked.js locked for: ${Object.keys(users).join(', ')}`);
