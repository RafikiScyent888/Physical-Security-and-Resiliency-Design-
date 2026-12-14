# PSRDM Study Hub — project context

Read this first in any session touching this repo. The global rules in
`/root/.claude/CLAUDE.md` apply here and win over anything below.

**What it is:** a study guide and a 160-question test bank for the VA
*Physical Security and Resiliency Design Manual* (PSRDM). Static HTML/CSS/JS,
no build step, GitHub Pages from `main`:
https://rafikiscyent888.github.io/Physical-Security-and-Resiliency-Design-/
(the repo name ends in "Design-"; an address without "Design" goes nowhere).
It is the first link on the Command Center's Supplementary Certs tile and on
the Supplementary-Certs page.

**Pause and resume (added 16 October 2026).** The owner: "Add a pause button
... for the quiz. It is hard to do all 160 questions in one sitting. This way
I go back to the study guide to reenforce the knowledge."
- Saved on the device after every answer, under `psrdm-testbank-progress-v1`
  with a fingerprint of the question bank (`PRINT`), so an edited bank never
  resumes onto the wrong questions. Every github.io site of this owner shares
  one origin, so the key is deliberately specific.
- Pause shows where you are and links to `study-guide.html#ch<N>` for the
  question you stopped on; keys do nothing while paused (guarded in the key
  handler and in back/next).
- Back on the page, Welcome back resumes (question, answers, score, chapter
  filter, shuffle, retake round, a finished round's results) or starts over,
  which asks first. A chapter chip or Shuffle with answers saved asks before
  starting a new quiz.
- The new controls carry their own colours (`--act` / `--act-on` in
  `assets/test-bank.css`) because the site's blue doesn't reach AAA: 5.58:1 as
  text on white, 3.2:1 under white text in the dark theme. Light: #0f3fa8,
  9.14:1. Dark: #a9c6ff, 9.88:1 on the card, navy on it 10.96:1.

**AAA, the program footer, fonts on the site (14 December 2026).** The owner, 14 December 2026: "Yes, start on
the single study sites" (the accreditation fixes); this is the restyle the October note above waited for.
- `assets/aaa.css`, loaded last on every page, holds it all. The header band is a deeper royal blue in both themes
  (white on its light end was 5.6:1, 3.9:1 in the dark theme; the gold eyebrow 3.7:1). In the light theme the blue,
  red, green and grey are deeper on white; in the dark theme they are lighter, with dark lettering on the blue, green
  and red badges, buttons and answer letters (white on them was 3.2-3.5:1). The red badges and buttons are one deep red
  in both themes. Before: 178 of 1,177 runs under the floor as the pages opened (light theme), 127 in the dark; 103
  kinds after presses. After: none, light, dark and a dark device, and none in any state the drive reaches.
- **An answered question** says which is right and which was yours in words (✓ Correct answer, ✗ Your answer) with a
  thicker or dashed edge, not colour alone; the other options are no longer faded (they were at 55%).
- **Back and Next**, when they can't be pressed, are solid silver with a dashed edge (faded, they were 1.2-1.8:1).
- **The program footer** on all three pages; the source line stays above it as an aside.
- **Fonts**: Barlow Condensed and Source Sans 3 are in `assets/fonts/` (Fontsource 5.1.0, Latin, SIL Open Font
  License); nothing is fetched from Google any more.

**Checks:** `bash verify/all.sh` runs them all and exits non-zero on any failure: the program's tools (see
CySA-Sims' and Network-Sims' CLAUDE.md for how each works and was calibrated), `aaa-theme.mjs` (the theme saved as
light, as dark, and a device set to dark with nothing saved), `psrdmdrive.mjs` (the Test Bank played in both themes: a
wrong answer, a right one, the results, a retake, paused, Welcome back; marks in words, nothing faded; the original
pages fail 16 of its checks), and the site's own `verify/pause.mjs` (and `--plant`: eleven planted
mistakes, all caught). It found the "clear them and start over" confirmation showing before Start over was pressed (a
`display:flex` overriding `[hidden]`), which the first version of the check had missed; both are fixed.
