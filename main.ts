// Whitespace Squeezer: in-place byte compaction, no decode, no regex.
// A blank is only space (32) or tab (9); a line ends only at LF (10).
// Every other byte (UTF-8 bytes, NBSP, VT, FF, BOM, ...) is ordinary
// text copied unchanged, so raw bytes are exact for valid UTF-8.
//
// State: 0 = line start (nothing written yet), 1 = in text,
// 2 = pending blank run after text. A pending run becomes one space
// only when more text follows on the line; before an LF or at EOF it
// is simply never written, which trims trailing blanks for free.
//
// Two passes share that state machine. The plain per-byte loop wins
// on wordy text. When sampled windows show long ordinary runs or
// long blank runs, a SWAR pass wins instead: it tests four bytes at
// once for 32/9/10 with the haszero trick and copies whole words,
// and skips blank runs in a tight loop. Sampling four 4 KiB windows
// costs well under 1% of a large file and picks between them.
const fs = require("node:fs");

const name = fs.readdirSync("/input")[0];
const buf = fs.readFileSync("/input/" + name);
const b = new Uint8Array(buf.buffer, buf.byteOffset, buf.length);
const n = b.length;
let w = 0;

let swar = false;
if (n >= 262144 && buf.byteOffset % 4 === 0) {
  let ordBytes = 0, ordRuns = 0, blankBytes = 0, blankRuns = 0;
  for (let s = 0; s < 4; s++) {
    const start = (n >> 2) * s;
    const end = Math.min(n, start + 4096);
    let prev = -1; // 1 ordinary, 2 blank, 0 other (LF / low byte)
    for (let i = start; i < end; i++) {
      const c = b[i];
      const k = c > 32 ? 1 : c === 32 || c === 9 ? 2 : 0;
      if (k === 1) { ordBytes++; if (prev !== 1) ordRuns++; }
      else if (k === 2) { blankBytes++; if (prev !== 2) blankRuns++; }
      prev = k;
    }
  }
  swar = ordBytes >= ordRuns * 12 || blankBytes >= blankRuns * 8;
}

if (!swar) {
  let st = 0;
  for (let i = 0; i < n; i++) {
    const c = b[i];
    if (c > 32) {
      if (st === 2) b[w++] = 32;
      b[w++] = c;
      st = 1;
    } else if (c === 32 || c === 9) {
      if (st === 1) st = 2;
    } else if (c === 10) {
      b[w++] = 10;
      st = 0;
    } else {
      if (st === 2) b[w++] = 32;
      b[w++] = c;
      st = 1;
    }
  }
} else {
  const u = new Uint32Array(buf.buffer, buf.byteOffset, n >> 2);
  let st = 0;
  let i = 0;
  while (i < n) {
    const c = b[i];
    if (c > 32) {
      if (st === 2) b[w++] = 32;
      st = 1;
      while (i < n && b[i] > 32 && (i & 3) !== 0) b[w++] = b[i++];
      if ((i & 3) === 0) {
        while (i + 4 <= n) {
          const x = u[i >> 2];
          let y = x ^ 0x20202020;
          if (((y - 0x01010101) & ~y & 0x80808080) !== 0) break;
          y = x ^ 0x09090909;
          if (((y - 0x01010101) & ~y & 0x80808080) !== 0) break;
          y = x ^ 0x0a0a0a0a;
          if (((y - 0x01010101) & ~y & 0x80808080) !== 0) break;
          if ((w & 3) === 0) u[w >> 2] = x;
          else { b[w] = b[i]; b[w + 1] = b[i + 1]; b[w + 2] = b[i + 2]; b[w + 3] = b[i + 3]; }
          w += 4;
          i += 4;
        }
      }
      while (i < n && b[i] > 32) b[w++] = b[i++];
    } else if (c === 32 || c === 9) {
      if (st === 1) st = 2;
      do i++; while (i < n && (b[i] === 32 || b[i] === 9));
    } else if (c === 10) {
      b[w++] = 10;
      st = 0;
      i++;
    } else {
      if (st === 2) b[w++] = 32;
      b[w++] = c;
      st = 1;
      i++;
    }
  }
}
fs.writeFileSync("/output/" + name.slice(0, -3) + ".out", buf.subarray(0, w));
