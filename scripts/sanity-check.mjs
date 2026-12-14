import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--enable-webgl', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const bad = [];
page.on('response', r => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); });
await page.goto('http://127.0.0.1:4173/index.html', { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(500);
const result = await page.evaluate(() => {
  const ids = [...document.querySelectorAll('[id]')].map(el => el.id);
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
  const missingRefs = [];
  for (const el of document.querySelectorAll('[aria-labelledby],[aria-describedby],[aria-controls]')) {
    for (const attr of ['aria-labelledby','aria-describedby','aria-controls']) {
      const val = el.getAttribute(attr); if (!val) continue;
      for (const id of val.split(/\s+/)) if (!document.getElementById(id)) missingRefs.push({attr, id, tag:el.tagName, cls:el.className});
    }
  }
  const imgs = [...document.images].map(i => ({src:i.getAttribute('src'), alt:i.getAttribute('alt')}));
  const noAlt = imgs.filter(i => i.alt === null);
  const links = [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href'));
  const missingHashes = [...new Set(links.filter(h => h.startsWith('#') && h.length>1 && !document.querySelector(h)))];
  const unlabeledControls = [...document.querySelectorAll('input,textarea,select')].filter(el => {
    if (el.type === 'hidden' || el.type === 'radio' || el.type === 'checkbox') {
      return !el.closest('label') && !el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby');
    }
    return !document.querySelector('label[for="' + el.id + '"]') && !el.getAttribute('aria-label') && !el.getAttribute('aria-labelledby');
  }).map(el => el.id || el.name || el.outerHTML.slice(0,80));
  const headingOrder = [...document.querySelectorAll('h1,h2,h3,h4')].map(h => h.tagName + ':' + h.textContent.replace(/\s+/g,' ').trim().slice(0,24));
  return {dup:[...new Set(dup)], missingRefs, noAlt, missingHashes, unlabeledControls, h1:document.querySelectorAll('h1').length, headingOrder};
});
console.log(JSON.stringify(result, null, 1).slice(0,5000));
console.log('HTTP >=400', JSON.stringify(bad));
await browser.close();
