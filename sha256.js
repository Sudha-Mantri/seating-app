/**
 * Copyright:   © 2026 Magnata, Inc. All rights reserved.
 * File:        sha256.js
 * Author:      Sudha Mantri
 * Company:     Magnata, Inc.
 * Date:        2026-12-08
 * Version:     1.0
 * Description: Small SHA-256 (ASCII input) so name lookups work on every
 *              phone, even when the page is opened as a local file.
 */
function sha256(ascii) {
  function r(v, a) { return (v >>> a) | (v << (32 - a)); }
  var mw = Math.pow(2, 32), res = '', w = [], bl = ascii.length * 8, i, j;
  var h = sha256.h = sha256.h || [], k = sha256.k = sha256.k || [], pl = k.length, ic = {};
  for (var c = 2; pl < 64; c++) {
    if (!ic[c]) {
      for (i = 0; i < 313; i += c) ic[i] = c;
      h[pl] = (Math.pow(c, .5) * mw) | 0;
      k[pl++] = (Math.pow(c, 1 / 3) * mw) | 0;
    }
  }
  ascii += '\x80';
  while (ascii.length % 64 - 56) ascii += '\x00';
  for (i = 0; i < ascii.length; i++) { j = ascii.charCodeAt(i); w[i >> 2] |= j << ((3 - i) % 4) * 8; }
  w[w.length] = ((bl / mw) | 0); w[w.length] = bl;
  for (j = 0; j < w.length;) {
    var W = w.slice(j, j += 16), oh = h;
    h = h.slice(0, 8);
    for (i = 0; i < 64; i++) {
      var w15 = W[i - 15], w2 = W[i - 2], a = h[0], e = h[4];
      var t1 = h[7] + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + ((e & h[5]) ^ ((~e) & h[6])) + k[i] +
        (W[i] = (i < 16) ? W[i] : (W[i - 16] + (r(w15, 7) ^ r(w15, 18) ^ (w15 >>> 3)) + W[i - 7] +
          (r(w2, 17) ^ r(w2, 19) ^ (w2 >>> 10))) | 0);
      var t2 = (r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & h[1]) ^ (a & h[2]) ^ (h[1] & h[2]));
      h = [(t1 + t2) | 0].concat(h); h[4] = (h[4] + t1) | 0;
    }
    for (i = 0; i < 8; i++) h[i] = (h[i] + oh[i]) | 0;
  }
  for (i = 0; i < 8; i++) for (j = 3; j + 1; j--) { var b = (h[i] >> (j * 8)) & 255; res += ((b < 16) ? 0 : '') + b.toString(16); }
  return res;
}
