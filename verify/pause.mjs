/* =====================================================================
   PSRDM TEST BANK — pause and resume, checked the way a student uses it

   1. SAVE      every answer is saved on this device as you go
   2. PAUSE     Pause stops on a screen that says where you are, links to
                the study guide chapter of the question you stopped on, and
                blocks every answer and move key while paused
   3. RESUME    back on the Test Bank (after the study guide, or a reload),
                Welcome back resumes the same question, answers and score;
                a chapter filter, shuffle and a retake round come back too;
                a finished round comes back to its results
   4. FRESH     Start over asks first, then clears; a save from a different
                question bank is ignored
   5. CONTRAST  WCAG AAA on painted pixels (7:1 body, 4.5:1 large) for the
                Pause button and both screens, light and dark, desk and phone
   6. PHONE     nothing scrolls sideways at 360px

   Run:        node verify/pause.mjs
   Calibrate:  node verify/pause.mjs --plant   (every plant must be caught)
   Needs Playwright and Chromium (paths below, or PW / CHROME env vars).
   ===================================================================== */
import { readFileSync, writeFileSync, mkdtempSync, cpSync } from "fs";
import { join, dirname, extname } from "path";
import { fileURLToPath } from "url";
import { tmpdir } from "os";
import { createServer } from "http";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const PW = process.env.PW || "/opt/node22/lib/node_modules/playwright/index.mjs";
const CHROME = process.env.CHROME || "/opt/pw-browsers/chromium-1194/chrome-linux/chrome";
const KEY = "psrdm-testbank-progress-v1";
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".jpg": "image/jpeg" };

const lum = ([r, g, b]) => { const f = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };

function serve(dir, port) {
  return createServer((q, s) => {
    const rel = decodeURIComponent(q.url.split("?")[0].split("#")[0]).slice(1) || "index.html";
    let b; try { b = readFileSync(join(dir, rel)); } catch (e) { s.writeHead(404); s.end(); return; }
    s.writeHead(200, { "content-type": MIME[extname(rel)] || "application/octet-stream" }); s.end(b);
  }).listen(port);
}

/* paint-sample the text inside the given selectors: hide the glyphs, screenshot, compare */
async function contrast(page, sel) {
  const runs = await page.evaluate((sel) => {
    const out = [];
    document.querySelectorAll(sel).forEach(root => {
      const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
      while ((n = w.nextNode())) {
        if (!n.textContent.trim()) continue;
        const el = n.parentElement, cs = getComputedStyle(el);
        if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
        let op = 1; for (let a = el; a && a.nodeType === 1; a = a.parentElement) op *= parseFloat(getComputedStyle(a).opacity);
        const rg = document.createRange(); rg.selectNodeContents(n);
        for (const r of rg.getClientRects()) if (r.width > 2 && r.height > 2)
          out.push({ t: n.textContent.trim().slice(0, 40), c: cs.color, op, s: parseFloat(cs.fontSize), b: parseInt(cs.fontWeight) >= 700, x: r.x + scrollX, y: r.y + scrollY, w: r.width, h: r.height });
      }
    });
    return out;
  }, sel);
  const st = await page.addStyleTag({ content: "*{color:transparent!important;text-shadow:none!important;caret-color:transparent!important}" });
  const png = (await page.screenshot({ fullPage: true })).toString("base64");
  await st.evaluate(n => n.remove());
  const grounds = await page.evaluate(async ({ png, runs }) => {
    const im = new Image(); im.src = "data:image/png;base64," + png; await im.decode();
    const c = document.createElement("canvas"); c.width = im.width; c.height = im.height;
    const g = c.getContext("2d"); g.drawImage(im, 0, 0);
    return runs.map(r => {
      const x0 = Math.max(0, Math.floor(r.x)), y0 = Math.max(0, Math.floor(r.y));
      const d = g.getImageData(x0, y0, Math.max(1, Math.min(Math.floor(r.w), im.width - x0)), Math.max(1, Math.min(Math.floor(r.h), im.height - y0))).data;
      const px = []; for (let i = 0; i < d.length; i += 4) px.push([d[i], d[i + 1], d[i + 2]]);
      return px;
    });
  }, { png, runs });
  const bad = [];
  runs.forEach((r, i) => {
    const m = r.c.match(/\d+(\.\d+)?/g).map(Number), al = (m.length > 3 ? m[3] : 1) * r.op;
    const need = (r.s >= 24 || (r.b && r.s >= 18.66)) ? 4.5 : 7;
    let worst = 99; for (const p of grounds[i]) { const fg = [0, 1, 2].map(k => al * m[k] + (1 - al) * p[k]); worst = Math.min(worst, ratio(fg, p)); }
    if (worst < need) bad.push(`${worst.toFixed(2)}:1 < ${need} "${r.t}"`);
  });
  return { n: runs.length, bad };
}

async function run(dir, port) {
  const srv = serve(dir, port);
  const pw = await import(PW); const { chromium } = pw.default || pw;
  const browser = await chromium.launch({ executablePath: CHROME, args: ["--headless=new", "--no-sandbox"] });
  const fails = []; const fail = (rule, msg) => fails.push(`${rule} — ${msg}`);
  const base = `http://127.0.0.1:${port}/`;
  try {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await ctx.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());   /* no network here: the page falls back to its system fonts */
    const page = await ctx.newPage(); page.setDefaultTimeout(5000);
    const errs = []; page.on("pageerror", e => errs.push(e.message));
    const saved = () => page.evaluate(k => JSON.parse(localStorage.getItem(k) || "null"), KEY);
    const card = () => page.$eval("#card", n => n.textContent.replace(/\s+/g, " "));
    const qtext = () => page.$eval("#card .q", n => n.textContent).catch(() => "");
    const answerAndNext = async (k) => { await page.click(`#card .opt[data-k="${k}"]`); await page.click("#next"); };
    await page.goto(base + "test-bank.html"); await page.waitForTimeout(150);
    await page.evaluate(k => localStorage.removeItem(k), KEY); await page.reload(); await page.waitForTimeout(150);

    /* 1. save as you go */
    if (/Welcome back/.test(await card())) fail("resume", "a fresh visit with nothing saved shows Welcome back");
    for (const k of [0, 1, 2]) await answerAndNext(k);
    let s = await saved();
    if (!s || Object.keys(s.ans).length !== 3 || s.pos !== 3) fail("save", `after three answers the save holds ${s ? Object.keys(s.ans).length + " answers at position " + s.pos : "nothing"}`);
    const q4 = await qtext(), score4 = await page.$eval("#score", n => n.textContent);

    /* 2. pause */
    await page.click("#pause"); await page.waitForTimeout(80);
    const pc = await card();
    if (!/Paused/.test(pc) || !/question 4 of 160/.test(pc)) fail("pause", `the paused screen doesn't say where you are: "${pc.slice(0, 90)}"`);
    if (await page.isVisible("#pause")) fail("pause", "the Pause button still shows while paused");
    const chHere = await page.evaluate(k => { const d = JSON.parse(localStorage.getItem(k)); return window.QUESTIONS[d.pool[d.pos]].ch; }, KEY);
    const href = await page.getAttribute("#guide-ch", "href");
    if (href !== "study-guide.html#ch" + chHere) fail("pause", `the study guide link goes to ${href}, expected study-guide.html#ch${chHere}`);
    const before = JSON.stringify(await saved()), screen = await card();
    await page.focus("body");
    for (const key of ["a", "1", "ArrowRight", "ArrowLeft", "d"]) await page.keyboard.press(key);
    if (JSON.stringify(await saved()) !== before || (await card()) !== screen) fail("pause", "a key answered or moved something while paused");

    /* 3. to the study guide and back */
    await page.click("#guide-ch"); await page.waitForTimeout(200);
    if (!page.url().endsWith("study-guide.html#ch" + chHere) || !(await page.$("#ch" + chHere))) fail("pause", `the study guide link didn't land on chapter ${chHere} (${page.url()})`);
    await page.goto(base + "test-bank.html"); await page.waitForTimeout(150);
    const wc = await card();
    if (!/Welcome back/.test(wc) || !/question 4 of 160/.test(wc) || !/3 missed|2 missed|1 missed|0 missed/.test(wc)) fail("resume", `coming back doesn't offer the saved quiz: "${wc.slice(0, 100)}"`);
    await page.click("#resume"); await page.waitForTimeout(80);
    if ((await qtext()) !== q4) fail("resume", "Resume doesn't come back to the question you stopped on");
    if ((await page.$eval("#score", n => n.textContent)) !== score4) fail("resume", "Resume doesn't bring the score back");
    /* a reload without pausing keeps the answer just given too */
    await page.click('#card .opt[data-k="3"]'); await page.reload(); await page.waitForTimeout(150);
    if (!/Welcome back/.test(await card()) || Object.keys((await saved()).ans).length !== 4) fail("save", "an answer given just before a reload was lost");

    /* 4. start over asks first, then clears: the "clear them" button isn't there until Start over is pressed */
    if (await page.isVisible("#fresh-yes")) fail("fresh", "the \"Yes, clear them\" button shows before Start over is pressed");
    await page.click("#fresh"); await page.waitForTimeout(40);
    if (!/Welcome back/.test(await card()) || !(await page.isVisible("#fresh-yes"))) fail("fresh", "Start over clears at once instead of asking first");
    await page.click("#fresh-yes"); await page.waitForTimeout(80);
    s = await saved();
    if (!/Question 1 of 160/.test(await card()) || (s && Object.keys(s.ans).length)) fail("fresh", "after Yes, the quiz didn't start over clean");

    /* a chapter and shuffle come back; a chip asks before throwing answers away */
    await page.click('#chips .chip[data-ch="3"]'); await page.click("#shuf"); await page.waitForTimeout(40);
    const n3 = await page.evaluate(() => window.QUESTIONS.filter(x => x.ch === 3).length);
    await answerAndNext(0); await answerAndNext(0);
    page.once("dialog", d => d.dismiss()); await page.click('#chips .chip[data-ch="4"]'); await page.waitForTimeout(60);
    if ((await saved()).filter !== "3" || Object.keys((await saved()).ans).length !== 2) fail("resume", "a chapter chip threw away saved answers without asking (or after being told no)");
    await page.reload(); await page.waitForTimeout(150);
    if (!/Chapter 3 · Site, shuffled/.test(await card())) fail("resume", `Welcome back doesn't name the chapter and shuffle: "${(await card()).slice(0, 110)}"`);
    await page.click("#resume"); await page.waitForTimeout(60);
    const chip = await page.$eval('#chips .chip[aria-pressed="true"]', n => n.dataset.ch), shuf = await page.getAttribute("#shuf", "aria-pressed");
    if (chip !== "3" || shuf !== "true" || !new RegExp(`Question 3 of ${n3}`).test(await card())) fail("resume", `resumed on chip ${chip}, shuffle ${shuf}, "${(await card()).slice(0, 60)}"`);

    /* a retake round, and a finished round, come back */
    const total = n3; let k = 2;
    while (k < total) { await answerAndNext(k % 2 ? 1 : 0); k++; }
    if (!/Results/.test(await card())) fail("resume", "the round didn't finish");
    await page.reload(); await page.waitForTimeout(150);
    if (!/you finished this round/.test(await card())) fail("resume", "a finished round doesn't come back as finished");
    await page.click("#resume"); await page.waitForTimeout(60);
    if (!/Results/.test(await card())) fail("resume", "See my results doesn't show the results");
    if (await page.$("#retry")) {
      const missN = +(await page.$eval("#retry", n => n.textContent)).match(/\d+/)[0];
      await page.click("#retry"); await page.waitForTimeout(60); await answerAndNext(0);
      await page.reload(); await page.waitForTimeout(150);
      if (!/retake round 2/.test(await card()) || !new RegExp(`question 2 of ${missN}`).test(await card())) fail("resume", `a retake round doesn't come back: "${(await card()).slice(0, 120)}"`);
      await page.click("#resume"); await page.waitForTimeout(60);
    }

    /* a save from a different question bank is ignored */
    await page.evaluate(k => { const d = JSON.parse(localStorage.getItem(k)); d.p = "999:1"; localStorage.setItem(k, JSON.stringify(d)); }, KEY);
    await page.reload(); await page.waitForTimeout(150);
    if (/Welcome back/.test(await card())) fail("fresh", "a save from a different question bank was offered");
    if (errs.length) fail("page", "script errors: " + errs.join(" | "));
    await ctx.close();

    /* 5 and 6. contrast and phone, on the Pause button and both screens */
    for (const theme of ["light", "dark"]) for (const vp of [{ name: "desk", width: 1280, height: 900 }, { name: "phone", width: 360, height: 800 }]) {
      const c2 = await browser.newContext({ viewport: { width: vp.width, height: vp.height } });
      await c2.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
      await c2.addInitScript(t => { try { localStorage.setItem("psrdm-theme", t); } catch (e) {} }, theme);
      const p = await c2.newPage();
      await p.goto(base + "test-bank.html"); await p.waitForTimeout(150);
      await p.evaluate(k => localStorage.removeItem(k), KEY); await p.reload(); await p.waitForTimeout(150);
      const tag = `${theme}, ${vp.name}`;
      let r = await contrast(p, "#pause"); r.bad.forEach(b => fail("contrast", `${tag}, Pause button: ${b}`));
      await p.hover("#pause"); await p.waitForTimeout(80);
      r = await contrast(p, "#pause"); r.bad.forEach(b => fail("contrast", `${tag}, Pause button hovered: ${b}`));
      await p.click('#card .opt[data-k="0"]'); await p.click("#next"); await p.click("#pause"); await p.waitForTimeout(80);
      r = await contrast(p, ".pause-panel"); r.bad.forEach(b => fail("contrast", `${tag}, paused screen: ${b}`));
      if (r.n < 5) fail("contrast", `${tag}: only ${r.n} text runs on the paused screen; the sweep isn't seeing it`);
      await p.hover("#guide-ch"); await p.waitForTimeout(80);
      r = await contrast(p, ".pause-panel"); r.bad.forEach(b => fail("contrast", `${tag}, paused screen, link hovered: ${b}`));
      if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) fail("phone", `${tag}: the paused screen scrolls sideways`);
      await p.reload(); await p.waitForTimeout(150); await p.click("#fresh"); await p.waitForTimeout(40);
      r = await contrast(p, ".pause-panel"); r.bad.forEach(b => fail("contrast", `${tag}, Welcome back: ${b}`));
      if (await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) fail("phone", `${tag}: Welcome back scrolls sideways`);
      await c2.close();
    }
  } catch (e) { fail("run", "stopped early: " + String(e.message).split("\n")[0]); }
  finally { await browser.close(); srv.close(); }
  return fails;
}

const PLANTS = {
  nosave: { catches: "save", fn: f => f["assets/test-bank.js"] = f["assets/test-bank.js"].replace("try{localStorage.setItem(KEY,", "try{0&&localStorage.setItem(KEY,") },
  /* the pause is guarded twice (the key handler, and back/next themselves), so the plant removes both or it proves nothing */
  keyswork: { catches: "pause", fn: f => f["assets/test-bank.js"] = f["assets/test-bank.js"].replace('if(view==="paused"||view==="resume")return;   /*', 'if(false)return;   /*').replace('if(view!=="q")return;if(pos>0){pos--;render()}', 'if(pos>0){pos--;render()}') },
  wrongchapter: { catches: "pause", fn: f => f["assets/test-bank.js"] = f["assets/test-bank.js"].replace('href="study-guide.html#ch${ch}"', 'href="study-guide.html#ch1"') },
  resumetostart: { catches: "resume", fn: f => f["assets/test-bank.js"] = f["assets/test-bank.js"].replace("pool=d.pool;pos=d.pos;", "pool=d.pool;pos=0;") },
  noconfirm: { catches: "fresh", fn: f => f["assets/test-bank.js"] = f["assets/test-bank.js"].replace('$("fresh").onclick=()=>{$("fresh-q").hidden=false;$("fresh-yes").focus()};', '$("fresh").onclick=()=>{held=null;forget();build();render()};') },
  confirmshowing: { catches: "fresh", fn: f => f["assets/test-bank.css"] = f["assets/test-bank.css"].replace(".pause-confirm[hidden]{display:none}", "") },
  anybank: { catches: "fresh", fn: f => f["assets/test-bank.js"] = f["assets/test-bank.js"].replace("if(!d||d.p!==PRINT||", "if(!d||") },
  chipwipes: { catches: "resume", fn: f => f["assets/test-bank.js"] = f["assets/test-bank.js"].replace("if(!okToRestart())return;\n    filter=", "filter=") },
  sitesblue: { catches: "contrast", fn: f => f["assets/test-bank.css"] = f["assets/test-bank.css"].replace(":root{--act:#0f3fa8; --act-on:#ffffff}", ":root{--act:#1d5fe0; --act-on:#ffffff}") },
  darkwhite: { catches: "contrast", fn: f => f["assets/test-bank.css"] = f["assets/test-bank.css"].replace(':root[data-theme="dark"]{--act:#a9c6ff; --act-on:#0a1120}', ':root[data-theme="dark"]{--act:#4d8dff; --act-on:#ffffff}') },
  sideways: { catches: "phone", fn: f => f["assets/test-bank.css"] = f["assets/test-bank.css"].replace(".pause-panel{display:grid;gap:12px}", ".pause-panel{display:grid;gap:12px;min-width:620px}") },
};

if (process.argv.includes("--plant")) {
  let all = true, port = 8971;
  for (const [name, p] of Object.entries(PLANTS)) {
    const dir = mkdtempSync(join(tmpdir(), "psrdm-")); cpSync(ROOT, dir, { recursive: true, filter: s => !s.includes("/.git") });
    const files = {}; for (const f of ["assets/test-bank.js", "assets/test-bank.css"]) files[f] = readFileSync(join(dir, f), "utf8");
    const was = JSON.stringify(files); p.fn(files);
    if (JSON.stringify(files) === was) { console.log(`  MISSED  ${name.padEnd(14)} (the plant did not apply — it tests nothing)`); all = false; continue; }
    for (const f in files) writeFileSync(join(dir, f), files[f]);
    const fails = await run(dir, port++);
    const caught = fails.some(f => f.startsWith(p.catches + " —"));
    console.log(`  ${caught ? "caught " : "MISSED "} ${name.padEnd(14)} (expected a "${p.catches}" failure)`);
    if (!caught) { all = false; console.log("      got: " + (fails.slice(0, 2).join(" | ") || "nothing")); }
  }
  console.log(all ? `\nall ${Object.keys(PLANTS).length} plants caught.` : "\nA PLANT WAS MISSED.");
  process.exit(all ? 0 : 1);
} else {
  const fails = await run(ROOT, 8970);
  if (fails.length) { console.log("FAILURES:\n  " + fails.join("\n  ")); process.exit(1); }
  console.log("PSRDM Test Bank: every answer saved as you go; Pause stops on a screen with your place and the study guide chapter, keys blocked; Welcome back resumes the same question, score, chapter, shuffle, retake round and finished results; Start over asks first; a save from another bank is ignored; AAA on painted pixels for the Pause button and both screens, light and dark, desk and phone; no sideways scroll.");
}
