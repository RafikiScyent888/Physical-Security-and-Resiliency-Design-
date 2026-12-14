// psrdmdrive.mjs SITE: the PSRDM Test Bank, played, in the light theme and then the dark (14 December 2026). AAA (aaa-detail's measure)
// in the states only play reaches: a question answered wrong, one answered right, the results with what was missed, a retake round,
// the paused screen, and "Welcome back" with Start over asked. On an answered question, right and wrong are told in marks and words
// (not colour alone) and no option is faded. No page errors. Prints ok/FAIL and PSRDM DRIVE FAILURES n.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const ROOT = process.argv[2] || '.';
process.argv[1] = 'psrdmdrive-lib';
const { measure } = await import('./aaa-detail.mjs?lib');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { const rel = decodeURIComponent(q.url.split('?')[0]).slice(1) || 'index.html'; fs.readFile(path.join(ROOT, rel), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': T[path.extname(rel)] || 'application/octet-stream' }); r.end(e ? '' : b); }); }).listen(0);
const pw = await import('/opt/node22/lib/node_modules/playwright/index.mjs'); const { chromium } = pw.default || pw;
const B = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--headless=new', '--no-sandbox'] });
let bad = 0; const ok = (c, m) => { console.log(`${c ? 'ok  ' : 'FAIL'} ${m}`); if (!c) bad++; };
for (const theme of ['light', 'dark']) {
  const ctx = await B.newContext({ viewport: { width: 1400, height: 900 }, reducedMotion: 'reduce' }); const p = await ctx.newPage(); const errs = [];
  p.on('pageerror', e => errs.push(e.message.split('\n')[0])); p.on('dialog', d => d.accept().catch(() => {}));
  await ctx.addInitScript(t => { try { if (!sessionStorage.getItem('drv')) { localStorage.clear(); sessionStorage.setItem('drv', '1'); } localStorage.setItem('psrdm-theme', t); } catch (e) {} }, theme);
  await p.goto('http://127.0.0.1:' + srv.address().port + '/test-bank.html', { waitUntil: 'load' }); await p.waitForTimeout(300);
  const aaa = async label => { const m = await measure(p); ok(m.bad.length === 0, `${theme}: ${label}: ${m.bad.length} of ${m.runs} runs under the floor` + (m.bad.length ? ' (' + m.bad.slice(0, 3).map(b => `"${b.text}" ${b.fg} on ${b.bg} ${b.ratio}:1`).join('; ') + ')' : '')); };
  // the index of the right answer for the question on screen, found by its words in the bank
  const right = () => p.evaluate(() => { const q = document.querySelector('#card .q').textContent; const x = window.QUESTIONS.find(y => y.q === q); return x ? x.a : -1; });
  const pick = async want => { const a = await right(); const k = want ? a : (a === 0 ? 1 : 0); await p.click(`#card .opt[data-k="${k}"]`); await p.waitForTimeout(80); };
  ok(await p.evaluate(() => document.documentElement.getAttribute('data-theme')), `${theme}: the page opens in the ${theme} theme`);
  await p.click('#chips .chip[data-ch="9"]'); await p.waitForTimeout(100);
  const n = await p.evaluate(() => document.querySelectorAll('#card .meta span')[1].textContent.match(/of (\d+)/)[1]);
  await pick(false);
  const marks = await p.evaluate(() => { const c = s => { const e = document.querySelector(s); return e ? getComputedStyle(e, '::after').content : 'none'; };
    return { r: c('#card .opt.right'), w: c('#card .opt.wrong'), faded: [...document.querySelectorAll('#card .opt')].filter(o => +getComputedStyle(o).opacity < 1).length }; });
  ok(/Correct answer/.test(marks.r) && /Your answer/.test(marks.w), `${theme}: right and wrong told in words (${marks.r}; ${marks.w})`);
  ok(marks.faded === 0, `${theme}: no option faded once answered (${marks.faded} faded)`);
  await aaa('a question answered wrong');
  await p.click('#next'); await p.waitForTimeout(80); await pick(true); await aaa('a question answered right');
  for (let i = 2; i < +n; i++) { await p.click('#next'); await p.waitForTimeout(60); await pick(false); }
  await p.click('#next'); await p.waitForTimeout(200);
  ok(await p.evaluate(() => !!document.querySelector('#card .results .missed li')), `${theme}: the results list what was missed (chapter 9, ${n} questions)`);
  await aaa('the results, with what was missed');
  await p.click('#retry'); await p.waitForTimeout(150); await aaa('a retake round');
  await pick(false);   // one answer in the retake, so there is something saved to come back to
  await p.click('#pause'); await p.waitForTimeout(150); await aaa('paused');
  await p.reload({ waitUntil: 'load' }); await p.waitForTimeout(300);
  ok(await p.evaluate(() => /Welcome back/.test(document.querySelector('#card').textContent)), `${theme}: back on the page, Welcome back offers the saved quiz`);
  if (await p.$('#fresh')) { await p.click('#fresh'); await p.waitForTimeout(100); await aaa('Welcome back, Start over asked'); }
  ok(!errs.length, `${theme}: no page errors${errs.length ? ' (' + errs[0] + ')' : ''}`);
  await ctx.close();
}
console.log('PSRDM DRIVE FAILURES', bad); await B.close(); srv.close(); process.exit(bad ? 1 : 0);
