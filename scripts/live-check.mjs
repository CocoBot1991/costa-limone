import { chromium } from 'playwright-core';
const browser = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', headless: true, args: ['--enable-webgl', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs=[]; const fails=[];
page.on('pageerror',e=>errs.push(e.message));
page.on('console',m=>{if(m.type()==='error') errs.push(m.text())});
page.on('requestfailed', r=>fails.push(r.url()+' '+(r.failure()?.errorText||'')));
const t0=Date.now();
try {
  const resp = await page.goto('https://sylviabio.github.io/costa-limone/', {waitUntil:'domcontentloaded', timeout:90000});
  console.log('domcontentloaded', resp.status(), Date.now()-t0);
  await page.waitForSelector('#hero-title', {timeout:60000});
  await page.evaluate(()=>document.fonts.ready);
  await page.waitForTimeout(2000);
  console.log(JSON.stringify({status:resp.status(), title:await page.title(), url:page.url(), h1:await page.locator('h1').innerText(), fonts:await page.evaluate(()=>document.fonts.check('900 40px "Noto Serif SC"')), lemon:await page.evaluate(()=>document.querySelector('#lemon-stage').className), postcard:await page.evaluate(()=>document.querySelector('.studio__preview').className), errors:errs, fails, sw:await page.evaluate(()=>document.documentElement.scrollWidth), imgs:await page.evaluate(()=>[...document.images].filter(i=>i.complete&&!i.naturalWidth).length)}));
  await page.screenshot({path:'preview/live-pages-hero.png'});
} catch(e) {
  console.log('ERR', e.message.slice(0,500));
  console.log('fails', fails.slice(0,20));
  try { await page.screenshot({path:'preview/live-pages-hero.png'}); } catch {}
}
await browser.close();
