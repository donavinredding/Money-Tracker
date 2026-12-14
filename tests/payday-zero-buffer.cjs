'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const site='http://tracker.test/';
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox']});
try{
for(const width of [320,390,1321]){
 const page=await browser.newPage({viewport:{width,height:850}});
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/*',r=>r.request().url().startsWith(site)?r.fulfill({path:path.join(__dirname,'..',new URL(r.request().url()).pathname.slice(1)||'index.html')}):r.abort());
 await page.goto(site);
 await page.evaluate(()=>{
  const p=structuredClone(INITIAL_EMPTY_STATE);
  p.accounts.CHECKING.verifiedBalance=-55.11;p.accounts.CHECKING.baselineSet=true;p.planningBufferCents=0;
  app.restoreProfileCopy(p,'Zero buffer test');
 });
 const shown=width<850?page.locator('.today-room'):page.locator('.payday-plan-result');
 assert.equal((await shown.locator('strong').innerText()).trim(),'-$55.11');
 assert.match(await shown.innerText(),/Lowest projected balance/);
 assert.doesNotMatch(await shown.innerText(),/short of your buffer/i);
 if(width<850){
   const assertFits=async()=>assert.ok(await shown.locator('strong').evaluate(n=>{const r=document.createRange();r.selectNodeContents(n);return r.getClientRects().length===1&&r.getBoundingClientRect().right<=n.getBoundingClientRect().right+1;}),'amount fits on one line');
   assert.ok(await shown.locator('strong').evaluate(n=>parseFloat(getComputedStyle(n).fontSize)>innerWidth*.1),'larger headline amount');
   await assertFits();
   const centered=await shown.evaluate(n=>{
     const panel=n.getBoundingClientRect(), amount=n.querySelector('strong').getBoundingClientRect();
     const label=n.querySelector('.today-amount-caption').getBoundingClientRect();
     return Math.abs(amount.x+amount.width/2-panel.x-panel.width/2)<2&&
       Math.abs((amount.top+label.bottom)/2-panel.y-panel.height/2)<2&&
       label.top>=amount.bottom;
   });
   assert.ok(centered,'standalone amount centered horizontally and vertically in its column');
   await page.evaluate(()=>{app.state.accounts.CHECKING.verifiedBalance=12543.21;app.renderPaydayPlan();});
   await assertFits();
   await page.evaluate(()=>{app.state.accounts.CHECKING.verifiedBalance=-55.11;app.renderPaydayPlan();});
 }
 await page.locator('#paydayDetails>summary').click();
 assert.match(await page.locator('#paydayDetails').innerText(),/Your buffer\s*\$0\.00/);
 await page.locator('#paydayBuffer').fill('100');
 await page.getByRole('button',{name:'Save buffer',exact:true}).click();
 assert.match(await shown.innerText(),/short of your buffer/i);
 assert.match(await shown.innerText(),/\$155\.11/);
 await page.locator('#paydayBuffer').fill('0');
 await page.getByRole('button',{name:'Save buffer',exact:true}).click();
 assert.equal((await shown.locator('strong').innerText()).trim(),'-$55.11');
 assert.match(await shown.innerText(),/Lowest projected balance/);
 assert.doesNotMatch(await shown.innerText(),/short of your buffer/i);
 await page.evaluate(()=>{app.state.accounts.CHECKING.verifiedBalance=25;app.renderPaydayPlan();});
 assert.match(await shown.innerText(),/\$25\.00/);
 assert.match(await shown.innerText(),/safe to spend/i);
 assert.deepEqual(errors,[]);
 console.log(width+'px: signed zero-buffer shortfall, normal buffered warning, and positive amount');
 await page.close();
}
}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
