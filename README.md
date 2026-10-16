# Physical Security and Resiliency Design Manual — Study Hub

Study guide and interactive test bank for the VA *Physical Security and Resiliency Design Manual* (PSRDM), Oct 1, 2020, revised May 1, 2024.

- **Study Guide** (`study-guide.html`): all ten chapters summarized, with a key-numbers table.
- **Test Bank** (`test-bank.html`): 160 multiple-choice questions with an explanation for every wrong answer, chapter filters, shuffle, and one-click retake of missed questions.
- **Pause and resume**: the Test Bank saves your place on this device after every answer. **Pause** stops on a screen that links to the study guide chapter of the question you were on; come back to the Test Bank any time and **Welcome back** picks up the same question, answers, score, chapter filter, shuffle and retake round. Start over asks before clearing anything.

Works on phones, follows the device's light/dark setting, and has a manual theme toggle.

Source: [VA PSRDM (PDF)](https://www.cfm.va.gov/til/PhysicalSecurity/dmPhySec.pdf). Study material for training use; the manual governs.

## Checks

`node verify/pause.mjs` drives the Test Bank in Chromium the way a student uses
it: answers saved as you go, Pause (your place, the study guide chapter link,
keys blocked while paused), the study guide and back, Welcome back resuming the
same question, score, chapter, shuffle, retake round and finished results, Start
over asking first, a save from an edited question bank ignored, AAA contrast on
painted pixels for the new controls (light and dark, desk and phone), and no
sideways scroll. `--plant` runs eleven planted mistakes and confirms every one is
caught. Not needed to run the site.
