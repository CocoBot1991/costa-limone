import { chromium } from 'playwright-core';
import crypto from 'node:crypto';
import fs from 'node:fs';
fs.mkdirSync('preview/responsive', { recursive: true });
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--enable-webgl', '--ignore-gpu-blocklist'] });
const out = {};

// Reduced motion
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
  const page = await context.newPage();
  const errs = [];
  page.on('pageerror', e => errs.push(e.message));
  await page.goto('http://127.0.0.1:4173/index.html', { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  out.reduced = await page.evaluate(() => ({
    isIn: document.querySelectorAll('[data-reveal].is-in').length,
    total: document.querySelectorAll('[data-reveal]').length,
    will: document.querySelectorAll('.will-reveal').length,
    heroOpacity: getComputedStyle(document.querySelector('.hero__line')).opacity,
    heroAnim: getComputedStyle(document.querySelector('.hero__line')).animationName,
    heroAt: Math.round(document.querySelector('.hero__title').getBoundingClientRect().top),
    errors: []
  }));
  out.reduced.errors = errs;
  const lb = await page.locator('#lemon-stage').boundingBox();
  if (lb) {
    const c1 = await page.screenshot({ clip: lb });
    await page.waitForTimeout(700);
    const c2 = await page.screenshot({ clip: lb });
    out.reduced.lemonStill = crypto.createHash('sha1').update(c1).digest('hex') === crypto.createHash('sha1').update(c2).digest('hex');
  }
  await page.screenshot({ path: 'preview/responsive/reduced-hero-1440.png' });
  await context.close();
}

// JavaScript disabled
{
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:4173/index.html', { waitUntil: 'networkidle' });
  await page.screenshot({ path: 'preview/responsive/nojs-hero-1440.png' });
  await context.close();
}

// Mobile menu link navigation
{
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:4173/index.html', { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  await page.locator('.menu-toggle').click();
  await page.waitForTimeout(250);
  await page.locator('#mobile-menu a[href="#guide"]').click();
  await page.waitForTimeout(1600);
  out.menuLink = await page.evaluate(() => ({
    hidden: document.querySelector('#mobile-menu').hidden,
    menuOpen: document.body.classList.contains('menu-open'),
    guideTop: Math.round(document.querySelector('#guide').getBoundingClientRect().top),
    y: Math.round(scrollY)
  }));
  await page.screenshot({ path: 'preview/responsive/mobile-guide-anchor.png' });
  await context.close();
}

console.log(JSON.stringify(out, null, 1));
await browser.close();
