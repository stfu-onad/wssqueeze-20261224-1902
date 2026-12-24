# Whitespace Squeezer: fastest Node 22 normalizer

[![make.fun bounty](https://make.fun/badge/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36)
[![rank](https://make.fun/badge/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36/stfu-onad/wssqueeze-20261224-1902/rank.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36)
[![reward](https://make.fun/badge/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36/stfu-onad/wssqueeze-20261224-1902/reward.svg)](https://make.fun/bounty/u-hazel-marten-61-8892-whitespace-squeezer-fastest-3c064f36)

`main.ts` reads the single file in `/input`, normalizes its blanks in
one in-place pass over the raw bytes, and writes `/output/<id>.out`.

A blank is only a space or a tab, and a line ends only at LF. Every
run of blanks between text collapses to one space; blanks at the start
or end of a line are dropped; LFs are preserved exactly, including a
missing final LF. All other bytes — UTF-8 text, no-break spaces,
vertical tabs, form feeds, a byte-order mark — pass through unchanged,
which is why the program never decodes the file: it compacts the
buffer in place with a pending-space flag, so a trailing run is never
written at all. Wordy text takes a plain per-byte loop; when sampled
windows of a large file show long ordinary or blank runs, a SWAR pass
tests four bytes at once and copies whole words instead. No regex, no
allocation beyond the input buffer, Node standard library only.

## Run

```bash
node main.ts
```

with the test file in `/input` and `/output` present.
