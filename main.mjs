// Fastest Bulk IBAN Checksum Validator in Node — make.fun entry.
// main.ts is the one-line shim the bounty rules prescribe for keeping a
// main.mjs; all the work lives here. Node.js standard library only,
// deterministic: no network, no random, no clock.
//
// Method: read the whole input once as bytes and answer every line in a
// single left-to-right pass. Spaces are skipped and letters are valued
// 10..35 in either case as they come; nothing per line is allocated and
// the line is never stored or re-scanned.
//
// The rearrangement is folded into one multiply: the first four
// characters always expand to exactly six digits (two letters at two
// digits each, plus the two check digits), so with A the expanded head
// and B the expanded rest, the checked number is B * 10^6 + A and
// 10^6 mod 97 = 27. The pass accumulates B mod 97 and finishes with
// (B * 27 + A) mod 97 == 1.
//
// The accumulator is reduced whenever it passes 2e7, so it never leaves
// V8's small-integer range (r * 100 + 35 stays below 2^31); letting it
// grow into a double was measurably slower than the extra remainders.
// A line that is certainly invalid — a digit or other character among
// the two leading letters, a letter among the check digits, any other
// character, or a 35th non-space character — is abandoned at once and
// the rest of the line is skipped with a native search for the next LF.
// Answers are written as bytes into a preallocated buffer that doubles
// if a test of mostly empty lines outgrows it.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const name = readdirSync(inDir).find((f) => f.endsWith('.in')) || '';
const buf = readFileSync(inDir + '/' + name);
const n = buf.length;

let cap = (n >> 1) + 65536;
let out = Buffer.allocUnsafe(cap);
let o = 0;
let i = 0;
while (i < n) {
  if (o + 11 > cap) {
    const nb = Buffer.allocUnsafe(cap * 2);
    out.copy(nb);
    out = nb;
    cap *= 2;
  }
  let len = 0; // non-space characters seen on this line
  let c0 = 88; // 'X'
  let c1 = 88;
  let cc = 0; // leading ASCII letters seen (0, 1 or 2)
  let bad = false;
  let r = 0; // expanded rest of the line, mod 97 once reduced
  let A = 0; // expanded first four characters
  let head = 0;
  while (i < n) {
    const b = buf[i++];
    let v;
    if (b >= 48 && b <= 57) v = b - 48; // digit
    else if ((b >= 65 && b <= 90) || (b >= 97 && b <= 122)) v = (b & 223) - 55; // letter, either case
    else if (b === 32) continue; // space: stripped
    else if (b === 10) break; // LF: end of line
    else {
      // Any other byte (punctuation, or part of a non-ASCII letter):
      // the line can no longer be valid, skip to its end.
      bad = true;
      const j = buf.indexOf(10, i);
      i = j < 0 ? n : j + 1;
      break;
    }
    len++;
    if (len <= 2) {
      if (v < 10) {
        // A digit where a leading letter belongs: XX INVALID.
        bad = true;
        const j = buf.indexOf(10, i);
        i = j < 0 ? n : j + 1;
        break;
      }
      if (len === 1) c0 = b & 223;
      else c1 = b & 223;
      cc++;
      head = head * 100 + v;
    } else if (len <= 4) {
      if (v > 9) {
        // A letter among the check digits.
        bad = true;
        const j = buf.indexOf(10, i);
        i = j < 0 ? n : j + 1;
        break;
      }
      head = head * 10 + v;
      if (len === 4) A = head;
    } else {
      if (len > 34) {
        bad = true;
        const j = buf.indexOf(10, i);
        i = j < 0 ? n : j + 1;
        break;
      }
      r = v < 10 ? r * 10 + v : r * 100 + v;
      if (r > 20000000) r %= 97;
    }
  }
  const valid =
    cc === 2 && !bad && len >= 15 && len <= 34 && ((r % 97) * 27 + A) % 97 === 1;
  out[o] = cc === 2 ? c0 : 88;
  out[o + 1] = cc === 2 ? c1 : 88;
  out[o + 2] = 32;
  if (valid) {
    out[o + 3] = 86; // V
    out[o + 4] = 65; // A
    out[o + 5] = 76; // L
    out[o + 6] = 73; // I
    out[o + 7] = 68; // D
    out[o + 8] = 10;
    o += 9;
  } else {
    out[o + 3] = 73; // I
    out[o + 4] = 78; // N
    out[o + 5] = 86; // V
    out[o + 6] = 65; // A
    out[o + 7] = 76; // L
    out[o + 8] = 73; // I
    out[o + 9] = 68; // D
    out[o + 10] = 10;
    o += 11;
  }
}

// One answer line per input line, in order, empty lines included; the
// output file mirrors the input name with .in replaced by .out.
mkdirSync(outDir, { recursive: true });
writeFileSync(outDir + '/' + name.replace(/\.in$/, '.out'), out.subarray(0, o));
