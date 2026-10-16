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

**Known, not changed (measured on painted pixels and reported to the owner,
16 October 2026):** the rest of the Test Bank page predates this and falls
below the program's AAA floor in 24 text runs in the light theme and 18 in
the dark, with a question answered. The worst: in dark, the header band (the
"Test Bank" title 3.83:1 against 4.5, its eyebrow 2.73:1, the intro 3.8 to
4.1:1, "← Study Hub" 3.68:1), the A–D letter badges (3.03:1) and the chapter
chips (3.20:1); in light, the header band (eyebrow 4.30:1, intro and links
about 5.7 to 5.9:1), the chapter chips (5.58:1), the chapter tag (4.87:1) and
the grey score and question captions (6.6 to 6.9:1). Fixing them is a
restyle of the site's own colours, so it waits for the owner's word.

**Checks:** `node verify/pause.mjs` and `--plant` (eleven planted mistakes,
all caught). It found the "clear them and start over" confirmation showing
before Start over was pressed (a `display:flex` overriding `[hidden]`), which
the first version of the check had missed; both are fixed.
