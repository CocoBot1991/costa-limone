import { chromium } from 'playwright-core';
import fs from 'node:fs';
fs.mkdirSync('preview/responsive', { recursive: true });
const browser = await chromium.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--enable-webgl', '--ignore-gpu-blocklist']
});
const widths = [1440, 1280, 1024, 900, 768, 600, 480, 390, 360, 320];
for (const width of widths) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('http://127.0.0.1:4173/index.html', { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(650);
  const res = await page.evaluate(() => {
    const vw = innerWidth;
    const hsel = ['.hero__title', '.hero__lede', '.section-head h2', '#trail h3', '#grotto h3', '#limone h3', '.closing h2', '.postcard__text', '.hero__title'];
    const badHeads = [];
    for (const el of document.querySelectorAll('h1,h2,h3,h4,p,a,button,label,textarea,input')) {
      const r = el.getBoundingClientRect();
      if (r.width <= 0 || r.height <= 0) continue;
      const cs = getComputedStyle(el);
      if (cs.visibility === 'hidden' || cs.opacity === '0') continue;
      if (r.left < -1 || r.right > vw + 1) {
        if (!el.closest('.ribbon-wrap') && !el.closest('.atlas__scroller') && !el.closest('[hidden]') && !el.closest('.mobile-menu')) {
          badHeads.push({tag: el.tagName, cls: (el.className||'').toString().split(' ').slice(0,2).join('.'), text: el.textContent.trim().slice(0,24), l: Math.round(r.left), r: Math.round(r.right)});
        }
      }
      if ((el.tagName === 'H1' || el.tagName === 'H2' || el.tagName === 'H3') && el.scrollWidth > el.clientWidth + 2) {
        badHeads.push({tag: el.tagName, cls: el.className, text: el.textContent.trim().slice(0,24), sw: el.scrollWidth, cw: el.clientWidth});
      }
    }
    return {
      sw: document.documentElement.scrollWidth,
      vw,
      sh: document.documentElement.scrollHeight,
      headerH: Math.round(document.querySelector('.site-header__inner').getBoundingClientRect().height),
      heroTitle: (()=>{const el=document.querySelector('.hero__title'); const r=el.getBoundingClientRect(); return {l:Math.round(r.left), r:Math.round(r.right), w:Math.round(r.width), h:Math.round(r.height), fs:getComputedStyle(el).fontSize};})(),
      badHeads: badHeads.slice(0, 25)
    };
  });
  console.log(width, JSON.stringify(res), errors.length ? 'ERRORS '+errors.join(' | ') : '');
  if ([1024,768,360].includes(width)) {
    await page.screenshot({ path: 'preview/responsive/hero-' + width + '.png' });
  }
  await context.close();
}
await browser.close();
