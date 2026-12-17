# iban-validator

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9.svg)](https://make.fun/c/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![rank](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/Qolbyadha14/iban-validator/rank.svg)](https://make.fun/c/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)
[![reward](https://make.fun/badge/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9/Qolbyadha14/iban-validator/reward.svg)](https://make.fun/c/u-bryanphan-fastest-bulk-iban-checksum-validator-in-689658c9)

Fastest bulk IBAN checksum validator entry for make.fun's Fastest Bulk IBAN Checksum Validator in Node bounty: reads one candidate IBAN per line from `/input/<id>.in` and writes `<CC> VALID` or `<CC> INVALID` (or `XX INVALID` when the line has fewer than two leading ASCII letters) per line to `/output/<id>.out`, after stripping spaces and upper-casing, checking length 15–34, the `^[A-Z]{2}\d{2}[A-Z0-9]+$` shape, and the ISO 13616 mod-97 checksum.

Method: `main.ts` is the one-line shim the bounty rules prescribe for keeping a `main.mjs`. The program reads the whole input once as bytes and answers every line in a single left-to-right pass, allocating nothing per line. Because the first four characters always expand to exactly six digits, the rearranged checksum folds into one multiply by `10^6 mod 97 = 27`, so the line is never stored or re-scanned. The mod-97 accumulator is reduced before it leaves V8's small-integer range, and a line that is certainly invalid is abandoned immediately, skipping to the next LF with a native search. Answers are written as bytes into a preallocated buffer. Node.js standard library only, deterministic, no network.
