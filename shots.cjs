// Take Slackwater's 4 entry screenshots (real renders via ?shot= staging)
// and run a click-through QA pass: menu -> cast -> bite -> hook -> reel
// fight -> catch counted -> shop -> sell.
const puppeteer = require('/home/hatch/workspace/makefun/token-radar-01/node_modules/puppeteer-core');
const fs = require('fs');

const BASE = 'http://localhost:8092';
const SHOTS = [
  { file: 'screenshots/1-cover.jpg', url: `${BASE}/?shot=cover&seed=7` },
  { file: 'screenshots/2-caught.jpg', url: `${BASE}/?shot=caught&seed=7` },
  { file: 'screenshots/3-shop.jpg', url: `${BASE}/?shot=shop&seed=7` },
  { file: 'screenshots/4-dusk.jpg', url: `${BASE}/?shot=dusk&seed=7` },
];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  const browser = await puppeteer.launch({
    executablePath: '/home/hatch/.cache/puppeteer/chrome/linux-158.0.8127.91/chrome-linux64/chrome',
    headless: 'shell',
    args: ['--no-sandbox', '--disable-gpu-sandbox', '--use-gl=swiftshader',
      '--enable-unsafe-swiftshader', '--window-size=1280,720'],
  });
  const errors = [];
  for (const shot of SHOTS) {
    const page = await browser.newPage();
    page.on('pageerror', (e) => errors.push(`${shot.file}: ${e.message}`));
    await page.setViewport({ width: 1280, height: 720 });
    await page.goto(shot.url, { waitUntil: 'load' });
    await sleep(1100);
    await page.screenshot({ path: shot.file, type: 'jpeg', quality: 84 });
    console.log(shot.file, 'bytes:', fs.statSync(shot.file).size);
    await page.close();
  }

  // QA playtest: a real day, start to shop.
  const page = await browser.newPage();
  page.on('pageerror', (e) => errors.push(`qa: ${e.message}`));
  await page.setViewport({ width: 1280, height: 720 });
  await page.goto(`${BASE}/?seed=7`, { waitUntil: 'load' });
  await sleep(600);
  await page.click('#btn-start');
  await sleep(400);
  console.log('QA phase after start:', await page.evaluate(() => window.__slack.S.phase));
  // Aim up-right, hold Space to charge, release to cast.
  await page.mouse.move(900, 180);
  await page.keyboard.down(' ');
  await sleep(620);
  await page.keyboard.up(' ');
  await sleep(1600);
  const afterCast = await page.evaluate(() => ({
    phase: window.__slack.S.phase, zone: window.__slack.S.bobber?.zone,
    x: Math.round(window.__slack.S.bobber?.x || 0) }));
  console.log('QA after cast:', JSON.stringify(afterCast));
  // Bring the bite on, then strike inside the window.
  await page.evaluate(() => window.__slack.forceBite());
  await sleep(350);
  console.log('QA bite phase:', await page.evaluate(() => window.__slack.S.phase));
  await page.keyboard.press(' ');
  await sleep(400);
  console.log('QA fight:', await page.evaluate(() => ({
    phase: window.__slack.S.phase,
    fish: window.__slack.S.fight?.species.name,
    dist: Math.round(window.__slack.S.fight?.dist || 0) })));
  // Reel like a human: hold while tension is safe, ease off on surges.
  let holding = false;
  for (let i = 0; i < 220; i++) {
    const st = await page.evaluate(() => {
      const S = window.__slack.S;
      return { phase: S.phase, tension: S.fight?.tension ?? 0, surge: S.fight?.surge ?? 0,
               dist: S.fight?.dist ?? 0, caught: S.log.length };
    });
    if (st.phase !== 'fight') { console.log('QA fight ended:', JSON.stringify(st)); break; }
    const want = st.surge <= 0 && st.tension < 62;
    if (want && !holding) { await page.keyboard.down(' '); holding = true; }
    if (!want && holding) { await page.keyboard.up(' '); holding = false; }
    await sleep(120);
  }
  if (holding) await page.keyboard.up(' ');
  await sleep(500);
  const caught = await page.evaluate(() => ({
    phase: window.__slack.S.phase, log: window.__slack.S.log.length,
    last: window.__slack.S.lastCatch?.species.name,
    card: document.querySelector('.caught-name')?.textContent,
    hud: document.getElementById('hud').textContent }));
  console.log('QA caught:', JSON.stringify(caught));
  // Into the shop, sell the fish, back out.
  await page.click('#btn-caught-shop');
  await sleep(500);
  const shop = await page.evaluate(() => ({
    phase: window.__slack.S.phase,
    sell: document.getElementById('btn-sell')?.textContent,
    gear: document.querySelectorAll('.gear-card').length,
    rows: document.querySelectorAll('.log-row').length }));
  console.log('QA shop:', JSON.stringify(shop));
  await page.click('#btn-sell');
  await sleep(400);
  console.log('QA after sell:', await page.evaluate(() => ({
    coins: window.__slack.S.coins, earned: window.__slack.S.earnedToday })));
  await page.keyboard.press('Escape');
  await sleep(300);
  console.log('QA back to:', await page.evaluate(() => window.__slack.S.phase));
  await browser.close();
  console.log('PAGEERRORS:', errors.length ? errors : 'none');
})().catch((e) => { console.error('ERR', e); process.exit(1); });
