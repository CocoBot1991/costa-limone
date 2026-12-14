import { chromium } from 'playwright-core';
import path from 'node:path';
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--enable-webgl', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto('http://127.0.0.1:4173/index.html', { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(800);
const height = await page.evaluate(() => document.documentElement.scrollHeight);
for (let y = 0; y < height; y += 700) { await page.evaluate(yy => window.scrollTo(0, yy), y); await page.waitForTimeout(70); }
await page.waitForTimeout(400);
await page.addScriptTag({ path: path.resolve('node_modules/axe-core/axe.min.js') });
const results = await page.evaluate(async () => {
  const r = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa'] } });
  return {
    violations: r.violations.map(v => ({ id:v.id, impact:v.impact, help:v.help, nodes:v.nodes.slice(0,15).map(n=>({html:n.html.slice(0,220), target:n.target, summary:n.failureSummary?.slice(0,400)})) })),
    incomplete: r.incomplete.map(v => ({ id:v.id, count:v.nodes.length, help:v.help, nodes:v.nodes.slice(0,8).map(n=>({html:n.html.slice(0,200), target:n.target, summary:n.failureSummary?.slice(0,300)})) }))
  };
});
console.log(JSON.stringify(results, null, 1).slice(0, 24000));
await browser.close();
