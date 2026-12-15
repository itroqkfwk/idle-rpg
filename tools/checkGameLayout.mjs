// Run after npm run build. Optionally supply a separate build directory.
import assert from 'node:assert/strict';
import { preview } from 'vite';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright-core');
const server = await preview({
  build: { outDir: process.argv[2] || 'dist' },
  preview: { host: '127.0.0.1', port: 0 },
});
let browser;
try {
  browser = await chromium.launch({ channel: 'chrome' });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => {
    if (response.status() >= 400) errors.push(response.url());
  });
  await page.route('https://**/*', route => route.abort());
  await page.goto(server.resolvedUrls.local[0]);
  await page.waitForFunction(() => window.__applyCombatTestPreset);
  await page.evaluate(() => window.__applyCombatTestPreset('warrior'));
  await page.locator('.nav-dock-item').first().waitFor();
  for (const [width, height] of [[320,568], [430,932], [768,1024], [1024,768], [1440,900], [360,800], [390,844], [600,880], [960,1080], [1180,710], [1280,900], [1920,1080]]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => {
      window.__v29TestHelpers.jumpToStage(4,10,true);
      window.__v29TestHelpers.setMonsterHpRatio(1,100000000);
    });
    await page.locator('.boss-alert-badge').waitFor();
    for (const tab of ['adventure', 'hero']) {
      await page.locator('.nav-dock-item').nth(tab === 'hero' ? 2 : 0).click();
      await page.locator('[data-tab="' + tab + '"]').waitFor();
      await page.waitForTimeout(320);
      const conflicts = await page.evaluate(() => {
        const issues = [];
        const bounds = selector => document.querySelector(selector)?.getBoundingClientRect();
        function separate(a,b) {
          const x = bounds(a), y = bounds(b);
          if (x && y && x.left < y.right && x.right > y.left && x.top < y.bottom && x.bottom > y.top) {
            issues.push([a,b]);
          }
        }
        if (bounds('.mobile-frame').width < innerWidth - 1) issues.push('letterbox');
        for (const hud of ['.nav-dock-container','.battle-bottom-floating-bar button']) {
          separate(hud,'.skill-hud-container');
        }
        for (const hud of ['.battle-live-dps-hud','.floating-quest-card','.nav-dock-container']) {
          separate(hud,'.boss-alert-badge');
        }
        separate('.half-sheet-drawer','.nav-dock-container');
        if (innerWidth >= 768 && innerHeight >= 710) {
          separate('.half-sheet-drawer','.enemy-slot');
          separate('.half-sheet-drawer','.skill-hud-container');
          separate('.nav-dock-container','.hero-slot');
        }
        if (document.querySelectorAll('.skill-hud-container [data-skill-art]').length !== 5) issues.push('skill art');
        for (const item of document.querySelectorAll('.wallet-item-chip')) {
          if (item.scrollWidth > item.clientWidth + 1) issues.push('wallet overflow');
        }
        for (const hit of document.querySelectorAll('.monster-dmg-pop')) {
          const box = hit.getBoundingClientRect();
          if (!box.width || !document.querySelector('[data-tab=adventure]')) continue;
          for (const hud of ['.boss-alert-badge', '.battle-live-dps-hud', '.floating-quest-card']) {
            const panel = bounds(hud);
            if (panel && box.top < panel.bottom && box.right > panel.left && box.left < panel.right) issues.push([hud,'damage']);
          }
        }
        return issues;
      });
      assert.deepEqual(conflicts, [], width + ' ' + tab + ' ' + JSON.stringify(conflicts));
      if (process.env.UI_CAPTURE) await page.screenshot({ path: process.env.UI_CAPTURE + '/' + width + '-' + tab + '.png' });
    }
    await page.locator('.drawer-close-btn').click();
    console.log(width, height, 'OK');
  }
  assert.deepEqual(errors, []);
} finally {
  await browser?.close();
  server.httpServer.close();
}
