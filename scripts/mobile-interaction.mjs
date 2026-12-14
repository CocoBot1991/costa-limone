import { chromium } from 'playwright-core';
import fs from 'node:fs';
fs.mkdirSync('preview/interactions', { recursive: true });

const browser = await chromium.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--enable-webgl', '--ignore-gpu-blocklist']
});
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await context.newPage();
const errors = [];
page.on('pageerror', (error) => errors.push(error.message));
page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()); });
await page.goto('http://127.0.0.1:4173/index.html', { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(700);

const atlas = async () => page.evaluate(() => ({
  name: document.querySelector('#stop-name').textContent,
  left: Math.round(document.querySelector('#atlas-scroller').scrollLeft),
  max: document.querySelector('#atlas-scroller').scrollWidth - document.querySelector('#atlas-scroller').clientWidth
}));

await page.locator('#route').scrollIntoViewIfNeeded();
await page.waitForTimeout(400);
const before = await atlas();
await page.locator('.stop-tab[data-stop="5"]').click();
await page.waitForTimeout(1100);
const salerno = await atlas();
await page.screenshot({ path: 'preview/interactions/mobile-stop-salerno.jpg', type: 'jpeg', quality: 88 });
await page.locator('.stop-tab[data-stop="1"]').click();
await page.waitForTimeout(900);
const positano = await atlas();
await page.locator('.stop-tab[data-stop="0"]').click();
await page.waitForTimeout(900);

await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(300);
await page.locator('.menu-toggle').click();
await page.waitForTimeout(250);
const openFocus = await page.evaluate(() => ({ open: document.body.classList.contains('menu-open'), href: document.activeElement.getAttribute('href') }));
for (let i = 0; i < 4; i += 1) await page.keyboard.press('Tab');
const afterTabs = await page.evaluate(() => ({ cls: document.activeElement.className, aria: document.activeElement.getAttribute('aria-label') }));
await page.keyboard.press('Tab');
const loop = await page.evaluate(() => document.activeElement.getAttribute('href'));
await page.keyboard.press('Escape');
await page.waitForTimeout(200);
const closed = await page.evaluate(() => ({ open: document.body.classList.contains('menu-open'), hidden: document.querySelector('#mobile-menu').hidden, aria: document.querySelector('.menu-toggle').getAttribute('aria-expanded'), cls: document.activeElement.className }));
await page.locator('.menu-toggle').click();
await page.waitForTimeout(200);
await page.locator('#mobile-menu a[href="#guide"]').click();
await page.waitForTimeout(1500);
const nav = await page.evaluate(() => ({ hidden: document.querySelector('#mobile-menu').hidden, open: document.body.classList.contains('menu-open'), guideTop: Math.round(document.querySelector('#guide').getBoundingClientRect().top), y: Math.round(scrollY) }));

console.log(JSON.stringify({ before, salerno, positano, openFocus, afterTabs, loop, closed, nav, errors }, null, 1));
await browser.close();
