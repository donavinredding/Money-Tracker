'use strict';
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const site='http://tracker.test/';
const cases=[{width:320,zone:'America/Los_Angeles'},{width:1321,zone:'Pacific/Auckland'}];
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox']});
 try{
  for(const {width,zone} of cases){
   const page=await browser.newPage({viewport:{width,height:850},timezoneId:zone});page.setDefaultTimeout(6000);
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.clock.setFixedTime(new Date('2026-12-31T01:00:00Z'));
   await page.route('**/*',r=>{
    if(!r.request().url().startsWith(site))return r.abort();
    const file=new URL(r.request().url()).pathname.slice(1)||'index.html';
    if(!/^[a-z0-9-]+\.(js|css|html|webp)$/.test(file))return r.abort();
    return r.fulfill({path:path.join(__dirname,'..',file)});
   });
   await page.goto(site);
   await page.evaluate(()=>{
    const profile=structuredClone(INITIAL_EMPTY_STATE);
    profile.transactions=[{id:'date-test',account:'CHECKING',date:'2026-12-28',description:'Date fixture',status:'POSTED',category:'Groceries',amount:-21},{id:'sav-date-test',account:'SAVINGS',date:'2026-12-27',description:'Travel funds',status:'POSTED',category:'Income',amount:45}];
    app.restoreProfileCopy(profile,'Date fixture');
    app.calendarMonth=new Date(2026,11,1);
    app.switchTab('calendar');
   });
   const list=page.locator('.remake-transaction');
   assert.match(await list.first().getAttribute('aria-label'),/Dec 28, 2026/);
   assert.match(await list.nth(1).getAttribute('aria-label'),/Dec 27, 2026/);
   await page.locator('[data-calendar-date="2026-12-28"]').click();
   await page.getByRole('heading',{name:'Details for Dec 28, 2026'}).waitFor();
   await page.locator('#dayDrawer').getByRole('button',{name:'Close',exact:true}).click();
   await page.evaluate(()=>app.switchTab('checking'));
   await page.locator('#checkingTableBody').getByText('Dec 28, 2026',{exact:true}).waitFor();
   await page.evaluate(()=>app.switchTab('savings'));
   await page.locator('#savingsTableBody').getByText('Dec 27, 2026',{exact:true}).waitFor();
   assert.deepEqual(await page.evaluate(()=>app._getExportState().transactions.map(t=>t.date)),['2026-12-28','2026-12-27']);
   if(width===320){
    const rail=page.locator('#tabStrip>button:visible');
    assert.deepEqual(await rail.evaluateAll(b=>b.map(n=>n.innerText.trim())),['Today','Accounts','Calendar','Forecaster','Debt']);
    assert.equal(await rail.locator('svg').count(),5);
    let rows=await rail.evaluateAll(buttons=>new Set(buttons.map(b=>Math.round(b.getBoundingClientRect().top))).size);
    assert.equal(rows,1);
    await rail.getByText('Accounts',{exact:true}).click();
    await page.locator('#accountStrip').getByText('Net worth',{exact:true}).click();
    await page.locator('#networthStats').waitFor();
    await rail.getByText('Forecaster',{exact:true}).click();
    await page.getByRole('heading',{name:'Forecaster',exact:true}).waitFor();
   }
   assert.deepEqual(errors,[]);
   console.log(width+'px '+zone+': month-first visible dates, original stored dates, and accessible tabs verified');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
