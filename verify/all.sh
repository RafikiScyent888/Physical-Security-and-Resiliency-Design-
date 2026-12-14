#!/bin/bash
# verify/all.sh: every check on every page, run from the repository root (needs Playwright and Chromium; not needed to run the site).
#   AAA on painted pixels as each page opens, desk and phone (aaa-detail), then after pressing every tab, button and card (aaa-click), in both themes (aaa-theme),
#   the program footer (footcheck), nothing under the Easier reading button or a pinned header (covers), nothing wider than a phone or
#   off the left edge (wide), no words hidden by the page's own layout (overlap), nothing fetched from outside the site and no missing
#   file (outside), and the page's own drive. Exits non-zero if any page fails. Pages are listed in verify/pages.txt.
#   Then the site's own pause-and-resume check (verify/pause.mjs, 16 October 2026; --plant runs its 11 plants).
cd "$(dirname "$0")/.." || exit 2
mapfile -t PS < verify/pages.txt; fail=0
for P in "${PS[@]}"; do
  out=$(node verify/aaa-detail.mjs . "$P" both 2>&1); echo "$out" | grep "^== \| x "; echo "$out" | grep -q "^== .*: [1-9][0-9]* of" && fail=1
  out=$(node verify/aaa-click.mjs . "$P" 2>&1); echo "$out" | grep "^== \| x "; echo "$out" | grep -q "; [1-9][0-9]* failing" && fail=1
  out=$(node verify/aaa-theme.mjs . "$P" psrdm-theme light 2>&1); echo "$out" | grep "^== \|:1 "; echo "$out" | grep -q "^== .*: [1-9][0-9]* of" && fail=1
  out=$(node verify/aaa-theme.mjs . "$P" psrdm-theme dark 2>&1); echo "$out" | grep "^== \|:1 "; echo "$out" | grep -q "^== .*: [1-9][0-9]* of" && fail=1
  out=$(node verify/aaa-theme.mjs . "$P" - - --dark-device 2>&1); echo "$out" | grep "^== \|:1 "; echo "$out" | grep -q "^== .*: [1-9][0-9]* of" && fail=1
done
out=$(node verify/footcheck.mjs . "${PS[@]}"); echo "$out" | grep -v "^ok"; echo "$out" | grep -q "FOOTER FAILURES 0" || fail=1
out=$(node verify/covers.mjs . "${PS[@]}"); echo "$out" | grep -v ": clear"; echo "$out" | grep -q "COVERED 0" || fail=1
out=$(node verify/overlap.mjs . "${PS[@]}"); echo "$out" | grep -v ": clear"; echo "$out" | grep -q "HIDDEN BY LAYOUT 0" || fail=1
out=$(node verify/wide.mjs . "${PS[@]}"); echo "$out" | grep -v "+0px"; echo "$out" | grep -q "+[1-9]\|LEFT OF THE WINDOW" && fail=1
out=$(node verify/outside.mjs . "${PS[@]}"); echo "$out" | grep -v "^ok"; echo "$out" | grep -q "OUTSIDE FAILURES 0" || fail=1
out=$(node verify/psrdmdrive.mjs .); echo "$out" | grep -v "^ok"; echo "$out" | grep -q "PSRDM DRIVE FAILURES 0" || fail=1
out=$(node verify/pause.mjs 2>&1); echo "$out" | tail -3; echo "$out" | grep -q "^PSRDM Test Bank: every answer saved" || fail=1
echo "ALL CHECKS: $([ $fail = 0 ] && echo PASS || echo FAIL)"; exit $fail
