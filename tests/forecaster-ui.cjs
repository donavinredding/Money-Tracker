const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.MONEY_TRACKER_URL||'http://127.0.0.1:8765/';
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox']});
 try{
  for (const width of [320,390,844,1440]){
   const page=await browser.newPage({viewport:{width,height:width===844?390:850}});
   let issues=[];page.on('pageerror',e=>issues.push(e.message));
   page.on('console',m=>{if(/Tab render error|Content Security Policy/.test(m.text()))issues.push(m.text());});
   await page.goto(url);
   const planner=page.locator('#moneyPlanner');
   await page.locator('#tabStrip [data-tab=forecaster]').click();
   assert.equal(await planner.getByRole('button',{name:'Compare',exact:true}).getAttribute('aria-pressed'),'true');
   await planner.getByRole('button',{name:'Try sample'}).click();
   const now=planner.locator('article').filter({has:page.getByRole('heading',{name:'Buy now',exact:true})});
   const later=planner.locator('article').filter({has:page.getByRole('heading',{name:'Buy after payday',exact:true})});
   assert.match(await now.innerText(),/\$40\.00.*\$60\.00 under buffer/s);
   assert.match(await later.innerText(),/\$340\.00/);
   if(process.env.MP_SNAPDIR)await page.screenshot({path:process.env.MP_SNAPDIR+"/compare-"+width+".png",fullPage:false});
   await now.getByRole('button',{name:'View timeline'}).click();
   assert.equal(await planner.getByRole('button',{name:'Timeline',exact:true}).getAttribute('aria-pressed'),'true');
   for(const unit of ['day','week','month']){
    await planner.locator('[name=grain]').selectOption(unit);
    assert.match(await planner.locator('.mp-table').innerText(),/\$40\.00/);
   }
   await planner.getByRole('button',{name:'Calendar',exact:true}).click();
   await planner.locator('[name=grain]').selectOption('day');
   assert.match(await planner.innerText(),/Upcoming bills/);
   await planner.getByRole('button',{name:'Use my profile'}).click();
   await planner.locator('[name=buffer]').fill('125');
   await planner.locator('[name=buffer]').press('Tab');
   await page.waitForFunction(()=>app.state.planningBufferCents===12500);
   await planner.getByRole('button',{name:'Compare',exact:true}).click();
   await planner.getByRole('button',{name:'Try a plan'}).click();
   await planner.locator('[name=name]').fill('Pay the car');
   await planner.locator('[name=kind]').selectOption('debt');
   await planner.locator('[name=amount]').fill('150');
   await planner.locator('[name=primaryName]').fill('Car');
   await planner.locator('[name=primaryBalance]').fill('1000');
   await planner.locator('[name=primaryRate]').fill('0');
   await planner.locator('[name=primaryMin]').fill('100');
   await planner.getByRole('button',{name:'Save plan'}).click();
   const car=planner.locator('article').filter({has:page.getByRole('heading',{name:'Pay the car',exact:true})});
   await car.getByText(/^Car · \$150\.00 extra/).click();
   assert.match(await car.innerText(),/months|monthly payments sooner/);
   assert.equal(await page.evaluate(()=>app.state.transactions.length),0);
   assert.equal(await page.evaluate(()=>app.state.planningScenarios.length),1);
   // Reload immediately, flushing pagehide; the plan and the buffer should persist.
   await page.reload();
   await page.locator('#tabStrip [data-tab=forecaster]').click();
   await planner.getByRole('heading',{name:'Pay the car',exact:true}).waitFor();
   assert.equal(await planner.locator('[name=buffer]').inputValue(),'125');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   assert.deepEqual(issues,[]);
   console.log(width+'px: Compare → Timeline → Calendar, sample buffer, plan persistence and car payoff quote');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
