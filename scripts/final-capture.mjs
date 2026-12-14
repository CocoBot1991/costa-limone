import { chromium } from 'playwright-core';
import fs from 'node:fs';

const BASE = 'http://127.0.0.1:4173/index.html';
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const ARGS = ['--enable-webgl', '--ignore-gpu-blocklist'];
fs.rmSync('preview', { recursive: true, force: true });
fs.mkdirSync('preview/desktop', { recursive: true });
fs.mkdirSync('preview/mobile', { recursive: true });

const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ARGS });
const logs = [];
function watch(page, label) {
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.type() === 'warning') logs.push(label + ' [' + msg.type() + '] ' + msg.text());
  });
  page.on('pageerror', (err) => logs.push(label + ' [pageerror] ' + err.message));
  page.on('requestfailed', (req) => logs.push(label + ' [requestfailed] ' + req.url()));
}

async function loadReady(page) {
  await page.goto(BASE, { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(1500);
}

async function walk(page) {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += 650) {
    await page.evaluate((yy) => window.scrollTo(0, yy), y);
    await page.waitForTimeout(80);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(400);
}

async function atSection(page, selector, offset) {
  await page.evaluate(({ sel, off }) => {
    const el = document.querySelector(sel);
    if (!el) return;
    window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - off);
  }, { sel: selector, off: offset });
  await page.waitForTimeout(650);
}

const sections = [
  ['01-route-top', '#route', 82],
  ['02-route-atlas', '#route .atlas', 88],
  ['03-route-stop', '#route .stop-spread', 88],
  ['04-slow-top', '#slow', 82],
  ['05-trail', '#trail', 82],
  ['06-grotto', '#grotto', 82],
  ['07-limone', '#limone', 82],
  ['08-guide-top', '#guide', 82],
  ['09-guide-spread', '#guide .guide__spread', 82],
  ['10-guide-phrases', '#guide .phrases', 82],
  ['11-postcard-top', '#postcard', 82],
  ['12-postcard-studio', '#postcard .studio', 82],
  ['13-closing', '.closing', 82],
  ['14-footer', '.site-footer', 82],
];

// Desktop 1440
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  watch(page, 'desktop');
  await loadReady(page);
  await page.screenshot({ path: 'preview/desktop-hero.png' });
  await walk(page);

  const summary = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth,
    scrollHeight: document.documentElement.scrollHeight,
    fonts: {
      fraunces: document.fonts.check('600 24px Fraunces'),
      noto400: document.fonts.check('400 17px "Noto Serif SC"'),
      noto900: document.fonts.check('900 60px "Noto Serif SC"')
    },
    unrevealed: document.querySelectorAll('[data-reveal]:not(.is-in)').length,
    brokenImages: [...document.images].filter((i) => i.complete && !i.naturalWidth).map((i) => i.src),
    lemon: document.querySelector('#lemon-stage').className,
    grotto: document.querySelector('.feature--grotto').className,
    postcardReady: document.querySelector('.studio__preview').classList.contains('is-ready')
  }));
  console.log('DESKTOP', JSON.stringify(summary));

  await page.screenshot({ path: 'preview/desktop-full.jpg', fullPage: true, type: 'jpeg', quality: 85 });
  for (const [name, sel, off] of sections) {
    await atSection(page, sel, off);
    await page.screenshot({ path: 'preview/desktop/' + name + '.jpg', type: 'jpeg', quality: 88 });
  }

  await page.evaluate(() => window.scrollTo(0, document.querySelector('#postcard').getBoundingClientRect().top + scrollY - 82));
  await page.waitForTimeout(600);
  const dataUrl = await page.evaluate(() => document.querySelector('#postcard-canvas').toDataURL('image/png'));
  fs.writeFileSync('preview/postcard-default.png', Buffer.from(dataUrl.split(',')[1], 'base64'));
  await context.close();
}

// Mobile 390 (retina for top / menu / section shots)
{
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  watch(page, 'mobile');
  await loadReady(page);
  await page.screenshot({ path: 'preview/mobile-hero.png' });

  await page.locator('.menu-toggle').click();
  await page.waitForTimeout(250);
  await page.screenshot({ path: 'preview/mobile-menu.png' });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  await page.evaluate(() => { if (document.activeElement) document.activeElement.blur(); });

  await walk(page);
  for (const [name, sel, off] of sections) {
    await atSection(page, sel, 64);
    await page.screenshot({ path: 'preview/mobile/' + name + '.jpg', type: 'jpeg', quality: 88 });
  }
  const summary = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth,
    scrollHeight: document.documentElement.scrollHeight,
    unrevealed: document.querySelectorAll('[data-reveal]:not(.is-in)').length,
    brokenImages: [...document.images].filter((i) => i.complete && !i.naturalWidth).map((i) => i.src)
  }));
  console.log('MOBILE', JSON.stringify(summary));
  await context.close();
}

// Mobile full page at 1x (smaller file)
{
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  watch(page, 'mobile-full');
  await loadReady(page);
  await walk(page);
  await page.screenshot({ path: 'preview/mobile-full.jpg', fullPage: true, type: 'jpeg', quality: 84 });
  await context.close();
}

console.log('LOGS', JSON.stringify(logs));
await browser.close();
