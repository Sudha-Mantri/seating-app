/**
 * Copyright:   © 2026 Magnata, Inc. All rights reserved.
 * File:        logins.js
 * Author:      Sudha Mantri
 * Company:     Magnata, Inc.
 * Date:        2026-12-08
 * Version:     1.0
 * Description: Usernames + passwords for admin.html / planner.html.
 *              Passwords are never stored: only a key made from them
 *              (PBKDF2-SHA256), kept in logins.json on this laptop only.
 * Usage:       node logins.js add sudha      (asks for the password, hidden)
 *              node logins.js remove jennyfer
 *              node logins.js list
 *              Then run ./update.sh so the locked admin file uses the new list.
 */
const fs = require('fs'), crypto = require('crypto'), path = require('path'), readline = require('readline');
const FILE = path.join(__dirname, 'logins.json'), ITER = 250000;
const load = () => fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : {};
const store = d => fs.writeFileSync(FILE, JSON.stringify(d, null, 1));

function askHidden(q) {
  return new Promise(ok => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    rl._writeToOutput = s => { if (s.includes(q)) process.stdout.write(s); };   // hide what is typed
    rl.question(q, a => { rl.close(); process.stdout.write('\n'); ok(a); });
  });
}

(async () => {
  const [cmd, user] = process.argv.slice(2), d = load();
  const u = (user || '').trim().toLowerCase();
  if (cmd === 'add' && u) {
    const p1 = await askHidden(`Password for ${u}: `), p2 = await askHidden('Again: ');
    if (p1 !== p2) return console.log('Passwords do not match. Nothing changed.');
    if (p1.length < 8) return console.log('Use at least 8 characters. Nothing changed.');
    const salt = crypto.randomBytes(16);
    const key = crypto.pbkdf2Sync(`${u}:${p1}`, salt, ITER, 32, 'sha256');
    d[u] = { salt: salt.toString('base64'), key: key.toString('base64'), iter: ITER };
    store(d); console.log(`${u} saved. Run ./update.sh to apply.`);
  } else if (cmd === 'remove' && u) {
    if (!d[u]) return console.log(`No user ${u}.`);
    delete d[u]; store(d); console.log(`${u} removed. Run ./update.sh - their old password stops working.`);
  } else if (cmd === 'list') {
    const n = Object.keys(d); console.log(n.length ? n.map((x, i) => `${i + 1}. ${x}`).join('\n') : 'No users yet.');
  } else console.log('node logins.js add <name> | remove <name> | list');
})();
