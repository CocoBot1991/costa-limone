import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--enable-webgl', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs=[]; const fails=[];
page.on('pageerror',e=>errs.push(e.message));
page.on('console',m=>{if(m.type()==='error') errs.push(m.text())});
page.on('requestfailed', r=>fails.push(r.url()+' '+(r.failure()?.errorText||'')));
const resp = await page.goto('https://sylviabio.github.io/costa-limone/', {waitUntil:'domcontentloaded', timeout:90000});
await page.waitForSelector('#hero-title', {timeout:60000});
await page.evaluate(()=>document.fonts.ready);
let postcardReady = false;
try { await page.waitForSelector('.studio__preview.is-ready', {timeout:45000}); postcardReady = true; } catch {}
await page.waitForTimeout(1200);
console.log(JSON.stringify({status:resp.status(), title:await page.title(), url:page.url(), h1:(await page.locator('h1').innerText()).replace(/\n/g,' / '), fonts:await page.evaluate(()=>document.fonts.check('900 40px "Noto Serif SC"')), lemon:await page.evaluate(()=>document.querySelector('#lemon-stage').className), postcardReady, grotto:await page.evaluate(()=>document.querySelector('.feature--grotto').className), errors:errs, fails, sw:await page.evaluate(()=>document.documentElement.scrollWidth), brokenImgs:await page.evaluate(()=>[...document.images].filter(i=>i.complete&&!i.naturalWidth).length)}));
await page.screenshot({path:'preview/live-pages-hero.png'});
await browser.close();
