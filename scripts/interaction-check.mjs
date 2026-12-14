import { chromium } from 'playwright-core';
import fs from 'node:fs';
import crypto from 'node:crypto';

fs.mkdirSync('preview/interactions', { recursive: true });
const browser = await chromium.launch({
  executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  headless: true,
  args: ['--enable-webgl', '--ignore-gpu-blocklist']
});
const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const page = await context.newPage();
const logs = [];
page.on('console', (msg) => logs.push('[console.' + msg.type() + '] ' + msg.text()));
page.on('pageerror', (err) => logs.push('[pageerror] ' + err.message));
await page.goto('http://127.0.0.1:4173/index.html', { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(1400);

const report = [];
const assert = (name, cond, extra = '') => { report.push((cond ? 'PASS ' : 'FAIL ') + name + (extra ? ' | ' + extra : '')); console.log(report[report.length - 1]); };

// Anchor navigation and sticky header offset
await page.locator('.primary-nav a[href="#route"]').click();
await page.waitForTimeout(1000);
const anchor = await page.evaluate(() => ({top: Math.round(document.querySelector('#route').getBoundingClientRect().top), y: Math.round(scrollY), header: document.querySelector('[data-header]').classList.contains('is-scrolled')}));
assert('nav anchor lands below header', anchor.top >= 70 && anchor.top <= 115, JSON.stringify(anchor));
assert('header switches to scrolled surface', anchor.header === true);

// Stops
const activeState = async () => page.evaluate(() => ({
  name: document.querySelector('#stop-name').textContent,
  count: document.querySelector('#stop-count').textContent,
  pressedTab: [...document.querySelectorAll('.stop-tab')].findIndex(b => b.getAttribute('aria-pressed') === 'true'),
  pressedPin: [...document.querySelectorAll('.pin')].findIndex(b => b.getAttribute('aria-pressed') === 'true'),
  activeImg: [...document.querySelectorAll('[data-stop-img]')].findIndex(i => i.classList.contains('is-active')),
  caption: document.querySelector('#stop-caption').textContent,
  aria: document.querySelector('#stop-panel').getAttribute('aria-label')
}));
let st = await activeState();
assert('initial stop is Sorrento', st.name === '索伦托' && st.activeImg === 0 && st.pressedTab === 0);
await page.locator('.stop-tab[data-stop="3"]').click();
await page.waitForTimeout(700);
st = await activeState();
assert('tab 4 selects Amalfi', st.name === '阿马尔菲' && st.count === '第 4 站 / 6' && st.pressedTab === 3 && st.pressedPin === 3 && st.activeImg === 3, JSON.stringify(st));
assert('panel aria label updates', st.aria.includes('阿马尔菲'));
await page.locator('.stop-tab[data-stop="3"]').focus();
await page.keyboard.press('ArrowRight');
await page.waitForTimeout(500);
st = await activeState();
assert('keyboard arrow selects Ravello', st.name === '拉韦洛' && st.pressedTab === 4);
await page.locator('#stop-next').click();
await page.waitForTimeout(500);
st = await activeState();
assert('next selects Salerno', st.name === '萨莱诺' && st.count === '第 6 站 / 6');
await page.locator('#stop-next').click();
await page.waitForTimeout(500);
st = await activeState();
assert('next wraps to Sorrento', st.name === '索伦托' && st.pressedTab === 0);
await page.locator('.pin[data-stop="2"]').click();
await page.waitForTimeout(500);
st = await activeState();
assert('pin click selects Praiano', st.name === '普拉亚诺' && st.activeImg === 2);
await page.screenshot({ path: 'preview/interactions/route-praiano.png' });

// Packing
await page.locator('#guide').scrollIntoViewIfNeeded();
await page.waitForTimeout(700);
await page.locator('#packing-reset').click();
await page.locator('input[value="shoes"]').check();
await page.locator('input[value="swim"]').check();
assert('packing count and bar update', (await page.locator('#packing-count').textContent()) === '2' && (await page.locator('#packing-status').textContent()).includes('第一点夏天'));
const stored = await page.evaluate(() => localStorage.getItem('costa-limone-packing-v1'));
assert('packing saved to localStorage', JSON.parse(stored).length === 2, stored);
await page.reload({ waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(700);
const persisted = await page.evaluate(() => ({shoes: document.querySelector('input[value=shoes]').checked, swim: document.querySelector('input[value=swim]').checked, count: document.querySelector('#packing-count').textContent}));
assert('packing persists after reload', persisted.shoes && persisted.swim && persisted.count === '2', JSON.stringify(persisted));
await page.locator('#packing-reset').click();

// Postcard
await page.locator('#postcard').scrollIntoViewIfNeeded();
await page.waitForTimeout(700);
await page.locator('#postcard').evaluate(el => window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 82));
await page.waitForTimeout(800);
const previewReady = await page.evaluate(() => document.querySelector('.studio__preview').classList.contains('is-ready'));
assert('postcard initial render ready', previewReady === true);
let dataUrl = await page.evaluate(() => document.querySelector('#postcard-canvas').toDataURL('image/png'));
fs.writeFileSync('/tmp/postcard-initial.png', Buffer.from(dataUrl.split(',')[1], 'base64'));
const beforeAria = await page.locator('#postcard-canvas').getAttribute('aria-label');
await page.locator('label.scene').filter({ has: page.locator('input[value="amalfi"]') }).click();
await page.locator('#pc-message').fill('把夏天的风，折进这封信里。');
await page.locator('#pc-sign').fill('阿青');
await page.waitForTimeout(700);
const ariaNow = await page.locator('#postcard-canvas').getAttribute('aria-label');
assert('postcard preview updates after edits', beforeAria !== ariaNow && ariaNow.includes('Amalfi') && ariaNow.includes('夏天的风'), ariaNow);
assert('postcard character count updates', (await page.locator('#pc-count').textContent()) === '13 / 72', await page.locator('#pc-count').textContent());
dataUrl = await page.evaluate(() => document.querySelector('#postcard-canvas').toDataURL('image/png'));
fs.writeFileSync('/tmp/postcard-amalfi.png', Buffer.from(dataUrl.split(',')[1], 'base64'));
const downloadPromise = page.waitForEvent('download', { timeout: 15000 });
await page.locator('#pc-download').click();
const download = await downloadPromise;
const dlPath = await download.path();
if (dlPath) {
  fs.copyFileSync(dlPath, '/tmp/postcard-download.png');
  const size = fs.statSync('/tmp/postcard-download.png').size;
  assert('postcard download is a PNG', download.suggestedFilename() === 'costa-limone-postcard.png' && size > 100000, 'bytes=' + size);
} else {
  assert('postcard download path exists', false);
}
await page.waitForTimeout(600);
assert('postcard status after download', (await page.locator('#pc-status').textContent()).includes('已保存'), await page.locator('#pc-status').textContent());
await page.screenshot({ path: 'preview/interactions/postcard-edited.png' });

// 3D lemon: drag and keyboard
await page.locator('#lemon-stage').scrollIntoViewIfNeeded();
await page.waitForTimeout(900);
const lb = await page.locator('#lemon-stage').boundingBox();
if (lb) {
  await page.mouse.move(lb.x + lb.width / 2, lb.y + lb.height / 2);
  await page.mouse.down();
  for (let i = 1; i <= 8; i += 1) await page.mouse.move(lb.x + lb.width / 2 + i * 14, lb.y + lb.height / 2 + i * 2);
  await page.mouse.up();
  await page.waitForTimeout(500);
  await page.locator('#lemon-stage').focus();
  await page.keyboard.press('ArrowRight');
  await page.waitForTimeout(400);
  await page.screenshot({ path: 'preview/interactions/lemon-after-drag.png' });
  assert('lemon stage is still interactive', await page.evaluate(() => !document.querySelector('#lemon-stage').classList.contains('is-fallback')));
}

// Grotto animation / pointer light changes frames
await page.locator('#grotto').scrollIntoViewIfNeeded();
await page.waitForTimeout(700);
await page.locator('#grotto').evaluate(el => window.scrollTo(0, el.getBoundingClientRect().top + scrollY - 82));
await page.waitForTimeout(800);
const clip = await page.locator('#grotto').boundingBox();
if (clip) {
  const g1 = await page.screenshot({ clip: { x: clip.x, y: clip.y, width: clip.width, height: clip.height } });
  await page.waitForTimeout(800);
  const g2 = await page.screenshot({ clip: { x: clip.x, y: clip.y, width: clip.width, height: clip.height } });
  const h1 = crypto.createHash('sha1').update(g1).digest('hex');
  const h2 = crypto.createHash('sha1').update(g2).digest('hex');
  assert('grotto water animates', h1 !== h2);
  await page.mouse.move(clip.x + 1050, clip.y + clip.height * .6);
  await page.waitForTimeout(900);
  await page.screenshot({ path: 'preview/interactions/grotto-light.png' });
}

console.log('\nSUMMARY\n' + report.join('\n'));
console.log('\nLOGS (' + logs.length + ')\n' + logs.slice(0, 50).join('\n'));
await browser.close();
