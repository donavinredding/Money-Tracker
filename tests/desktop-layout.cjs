'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {chromium}=require('playwright');
const widths=[390,849,850,1024,1321,1440];
const origin='http://tracker.test/';
(async()=>{
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox']});
try{
for(const width of widths){
 const page=await browser.newPage({viewport:{width,height:950}});page.setDefaultTimeout(6000);
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 page.on('console',m=>{if(/Tab render error|Calendar error/.test(m.text()))errors.push(m.text());});
 await page.route('**/*',route=>{
   if(!route.request().url().startsWith(origin))return route.abort();
   const filename=new URL(route.request().url()).pathname.slice(1)||'index.html';
   if(!/^[a-z0-9-]+\.(html|js|css|webp)$/.test(filename))return route.abort();
   return route.fulfill({path:path.join(__dirname,'..',filename)});
 });
 await page.goto(origin);
 await page.evaluate(()=>{
   const today=MoneyPlan.localDate(), month=today.slice(0,7);
   const profile=structuredClone(INITIAL_EMPTY_STATE);
   Object.assign(profile.accounts.CHECKING,{verifiedBalance:2250,baselineSet:true});
   Object.assign(profile.accounts.SAVINGS,{verifiedBalance:5000,baselineSet:true,apy:3});
   profile.transactions=Array.from({length:31},(_,i)=>({account:'CHECKING',id:'sample-'+i,date:month+'-'+String(i%10+1).padStart(2,'0'),amount:-20-i*2,status:'POSTED',category:['Groceries','Bills and Utilities','Miscellaneous','Fees and Interest'][i%4],description:['Corner market','Home utilities','Household supplies','Monthly bank fee'][i%4]}));
   profile.transactions.push({id:'salary_0',groupId:'salary',isTemplate:true,account:'CHECKING',date:today,description:'Sample payroll',category:'Income',amount:1220,status:'estimated',ruleConfig:{interval:2,freq:'weeks',endType:'forever'}});
   profile.loans=[{id:'auto',name:'Auto loan',balance:5600,initialBalance:5600,rate:6,minPayment:275,term:36,termUnit:'months'},{id:'home',name:'Home loan',balance:98000,initialBalance:98000,rate:5,minPayment:725,term:180,termUnit:'months'}];
   app.restoreProfileCopy(profile,'Design test');
 });
 const labels=await page.locator('#tabStrip > button:visible').evaluateAll(buttons=>buttons.map(b=>b.innerText.trim()));
 assert.deepEqual(labels,width>=850?['Dashboard','Checking','Savings','Calendar','Forecaster','Debt','Net Worth']:['Today','Accounts','Calendar','Forecaster','Debt'],'nav labels at '+width);
 const topRows=await page.locator('#tabStrip > button:visible').evaluateAll(buttons=>[...new Set(buttons.map(b=>Math.round(b.getBoundingClientRect().top)))]);
 if(width<850)assert.equal(await page.locator('#tabStrip > button:visible svg').count(),5);
 if(width>=850){
  assert.equal(topRows.length,1,'one desktop nav row at '+width);
  assert.equal(await page.locator('.desktop-monthly-card[open]').count(),1);
 }
 for(const tab of ['dashboard','checking','savings','calendar','forecaster','debts','networth']){
   await page.evaluate(t=>app.switchTab(t),tab);
   if(width>=850)assert.equal(await page.locator('#accountStrip').isVisible(),false,'no repeat nav: '+tab);
   if(width<850&&tab==='checking')assert.equal(await page.locator('#accountStrip').isVisible(),true);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,'no page overflow '+width+' '+tab);
   if(tab==='dashboard'){
    await page.locator('#dashCategoryLegend .legend-item').first().waitFor();
    assert.ok(await page.locator('#dashCategoryLegend').evaluate(n=>n.scrollWidth<=n.clientWidth+1),'no legend clipping');
    if(width<850){
      await page.locator('#paydayDetails > summary').click();
      assert.ok(await page.locator('#paydayBuffer').isVisible());
      await page.locator('#paydayBuffer').fill('0');
      await page.getByRole('button',{name:'Save buffer'}).click();
      assert.match(await page.locator('#paydayDetails').innerText(),/Your buffer\s*\$0\.00/);
      await page.locator('#tabStrip').getByRole('button',{name:'Accounts',exact:true}).click();
      await page.locator('#accountStrip').waitFor();
      await page.getByRole('button',{name:'Today',exact:true}).click();
      await page.locator('#tabStrip').getByRole('button',{name:'Forecaster',exact:true}).click();
      await page.getByRole('heading',{name:'Forecaster',exact:true}).waitFor();
    }
   }
   if(tab==='calendar'){
    assert.ok(await page.locator('#calendarGrid .calendar-cell').count()>=28);
    const items=page.locator('.desktop-transactions .remake-transaction');
    if(width>=850){
     assert.equal(await items.count(),12);
     await page.getByRole('button',{name:'Show more'}).click();
     assert.equal(await items.count(),24);
    }else {
     assert.equal(await items.count(),12);
     await page.getByRole('button',{name:'Show more'}).click();
     assert.equal(await items.count(),24);
    }
    if(width>=850)await page.getByLabel('Calendar transactions',{exact:true}).selectOption('posted');
    else await page.getByRole('button',{name:'Posted',exact:true}).click();
    assert.ok(await items.count()>0);
    assert.match(await items.first().innerText(),/Posted/);
    await items.first().click();
    await page.locator('#dayDrawer.active').waitFor();
    await page.keyboard.press('Escape');
    await page.locator('#dayDrawer.active').waitFor({state:'hidden'});
   }
   if(tab==='forecaster'){
    await page.locator('[data-try-plan]').click();
    await page.getByRole('dialog').waitFor();
    await page.keyboard.press('Escape');
    await page.getByRole('dialog').waitFor({state:'hidden'});
   }
   if(tab==='savings'){
    await page.getByRole('button',{name:'Compare APY'}).click();
    await page.getByLabel('Comparison APY (%)').fill('4');
    assert.match(await page.getByRole('dialog').innerText(),/\$50.00 more interest/);
    await page.keyboard.press('Escape');
   }
   if(width===1321&&process.env.MT_DESKTOP_SHOTS){fs.mkdirSync(process.env.MT_DESKTOP_SHOTS,{recursive:true});await page.evaluate(()=>{window.scrollTo(0,0);document.getElementById('toastContainer').replaceChildren();});await page.screenshot({path:path.join(process.env.MT_DESKTOP_SHOTS,tab+'.png'),animations:'disabled'});}
 }
 assert.deepEqual(errors,[]);
 console.log(width+'px layout and navigation passed');await page.close();
}
} finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
