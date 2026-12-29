import { chromium } from 'playwright-core';
import { existsSync } from 'node:fs';

const URL = process.env.QA_URL || 'http://127.0.0.1:4173/';
const candidates = [
  'C:/Program Files (x86)/Microsoft/EdgeCore/151.0.4129.72/msedge.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
];
const executablePath = candidates.find((p) => existsSync(p));
if (!executablePath) throw new Error('No Chromium-based browser found');

const browser = await chromium.launch({
  executablePath, headless: true,
  args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--disable-gpu-sandbox'],
});

const logs = [];
async function openPage(viewport, name) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  const page = await context.newPage();
  page.on('console', (m) => { if (['error', 'warning'].includes(m.type())) logs.push(`[${name}][${m.type()}] ${m.text()}`); });
  page.on('pageerror', (e) => logs.push(`[${name}][pageerror] ${e.message}`));
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__READY__ === true, null, { timeout: 45000 }).catch((e) => logs.push(`[${name}] READY timeout: ${e.message}`));
  await page.waitForTimeout(4200);
  return { context, page };
}

// ── Desktop pass ────────────────────────────────────────────────────────────
{
  const { context, page } = await openPage({ width: 1440, height: 900 }, 'desktop');
  const info = await page.evaluate(() => (window.__WONDERLAND__ ? window.__WONDERLAND__.debug() : { error: 'no api' }));
  console.log('DESKTOP INFO', JSON.stringify(info));
  await page.screenshot({ path: 'shots/desktop-1440.png' });

  // Tap the globe to stir the snow
  const cx = 720, cy = 404;
  await page.mouse.click(cx, cy);
  await page.waitForTimeout(700);
  const storm1 = await page.evaluate(() => window.__WONDERLAND__.debug());
  console.log('AFTER CLICK', JSON.stringify(storm1));
  await page.screenshot({ path: 'shots/desktop-storm.png' });
  await page.waitForTimeout(3200);
  const storm2 = await page.evaluate(() => window.__WONDERLAND__.debug());
  console.log('AFTER 3.9s', JSON.stringify(storm2));

  // Orbit drag + zoom
  await page.mouse.move(860, 470);
  await page.mouse.down();
  await page.mouse.move(1080, 430, { steps: 14 });
  await page.mouse.up();
  await page.mouse.wheel(0, -520);
  await page.waitForTimeout(1100);
  const moved = await page.evaluate(() => window.__WONDERLAND__.debug());
  console.log('AFTER DRAG+ZOOM', JSON.stringify(moved));
  await page.screenshot({ path: 'shots/desktop-orbit.png' });

  // Shake button
  await page.click('#shakeBtn');
  await page.waitForTimeout(600);
  console.log('AFTER BUTTON', JSON.stringify(await page.evaluate(() => window.__WONDERLAND__.debug())));
  await context.close();
}

// ── Tablet pass ─────────────────────────────────────────────────────────────
{
  const { context, page } = await openPage({ width: 1024, height: 768 }, 'tablet');
  await page.screenshot({ path: 'shots/tablet-1024.png' });
  console.log('TABLET INFO', JSON.stringify(await page.evaluate(() => window.__WONDERLAND__?.debug())));
  await context.close();
}

// ── Mobile pass ─────────────────────────────────────────────────────────────
{
  const { context, page } = await openPage({ width: 390, height: 844 }, 'mobile');
  await page.screenshot({ path: 'shots/mobile-390.png' });
  console.log('MOBILE INFO', JSON.stringify(await page.evaluate(() => window.__WONDERLAND__?.debug())));
  // Tap globe on mobile
  await page.mouse.click(195, 430);
  await page.waitForTimeout(650);
  console.log('MOBILE AFTER TAP', JSON.stringify(await page.evaluate(() => window.__WONDERLAND__?.debug())));
  await page.screenshot({ path: 'shots/mobile-storm.png' });
  await context.close();
}

console.log('CONSOLE_ISSUES', logs.length);
for (const l of logs.slice(0, 20)) console.log(l);
await browser.close();
