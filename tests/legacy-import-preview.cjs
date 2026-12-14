'use strict';
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {chromium}=require('playwright');
const site='http://127.0.0.1:8765/';
const priv=process.env.MT_PRIVATE_FIXTURE;
const synthetic={version:2,accounts:{CHECKING:{id:'CHECKING',name:'Test checking',verifiedBalance:111},SAVINGS:{id:'SAVINGS',name:'Test savings',verifiedBalance:5000,apy:3}},transactions:[],vaults:[{id:'v1',name:'Goal',balance:10}],pendingItems:[],scenarios:[],loans:[]};
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||'/usr/bin/chromium',args:['--no-sandbox']});
 try{
 for(const width of [390,1440]){
  const page=await browser.newPage({viewport:{width,height:920}}), errors=[],outbound=[];
  page.on('pageerror',()=>errors.push('script error'));
  page.on('console',m=>{if(/Tab render error|Calendar error:/.test(m.text()))errors.push('view render error');});
  await page.route('**/*',r=>{
   if(!r.request().url().startsWith(site)){outbound.push('external');return r.abort();}
   const file=new URL(r.request().url()).pathname.slice(1)||'index.html';
   if(!/^[a-z0-9-]+\.(?:html|js|css|webp)$/.test(file))return r.abort();
   return r.fulfill({path:path.join(__dirname,'..',file)});
  });
  await page.goto(site);
  await page.evaluate(()=>localStorage.setItem('MONEY_TRACKER_PROFILES','unchanged production sentinel'));
  const raw=priv?JSON.parse(fs.readFileSync(priv,'utf8')):synthetic;
  const baseline=await page.evaluate(()=>app.activeProfile);
  await page.locator('.money-manage-disclosure summary').click();
  await page.locator('[data-action=openTransferModal]').click();
  const [chooser]=await Promise.all([page.waitForEvent('filechooser'),page.getByRole('button',{name:'Import File',exact:true}).click()]);
  await chooser.setFiles({name:'DnT.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(raw))});
  await page.waitForFunction(()=>app.activeProfile==='DnT');
  const originals=raw.transactions.filter(t=>String(t.status).toLowerCase()==='posted').map(t=>t.id);
  const preserved=await page.evaluate(ids=>{const posted=new Set(app.state.transactions.filter(t=>String(t.status).toLowerCase()==='posted').map(t=>t.id));return ids.every(id=>posted.has(id));},originals);
  assert.ok(preserved,'posted transactions retained');
  const stashed=await page.evaluate(({base,rawCounts})=>({baseline:!!app.loadProfiles()[base], production:localStorage.getItem('MONEY_TRACKER_PROFILES'), vaults:app.state.vaults.length===rawCounts.vaults, loans:app.state.loans.length===rawCounts.loans, scenarios:app.state.scenarios.length===rawCounts.scenarios}),{base:baseline,rawCounts:{vaults:raw.vaults?.length||0,loans:raw.loans?.length||0,scenarios:raw.scenarios?.length||0}});
  assert.deepEqual(stashed,{baseline:true,production:'unchanged production sentinel',vaults:true,loans:true,scenarios:true});
  await page.reload();await page.waitForFunction(()=>app.activeProfile==='DnT');
  for(const tab of ['dashboard','calendar','checking','savings','forecaster','debts']){await page.evaluate(t=>app.switchTab(t),tab);assert.ok(await page.locator('#mainContent').innerText());}
  assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);
  if(!priv){
    await page.evaluate(()=>{
      const d=MoneyPlan.localDate(), dated=(days)=>MoneyPlan.addDays(d,days);
      app.state.transactions=[
        {id:'salary_0',groupId:'salary',isTemplate:true,account:'CHECKING',date:dated(1),description:'Fixture payroll',category:'Income',amount:500,status:'estimated',ruleConfig:{interval:1,freq:'weeks',endType:'forever'}},
        {id:'stream_0',groupId:'stream',isTemplate:true,account:'CHECKING',date:dated(1),description:'Fixture subscription',category:'Subscriptions',amount:-40,status:'estimated',ruleConfig:{interval:1,freq:'months',endType:'forever'}}
      ];
      app.expandRecurringTemplates();app.recalculateBalances();app.switchTab('forecaster');
    });
    await page.locator('[data-try-plan]').click();
    await page.locator('[name=kind]').selectOption('job-replace');
    const dlg=page.locator('.remake-dialog');
    await dlg.getByRole('button',{name:'Use Paycheck Calculator'}).click();
    await dlg.getByLabel('Hourly rate ($)').fill('25');
    await dlg.getByRole('button',{name:'Use in this scenario'}).click();
    assert.ok(Number(await dlg.getByLabel('Take-home per paycheck ($)').inputValue())>0);
    await dlg.locator('[name=targetGroup]').selectOption('salary');
    await dlg.locator('[name=name]').fill('Fixture replacement');
    const first=await page.evaluate(()=>MoneyPlan.addDays(MoneyPlan.localDate(),14));
    await dlg.locator('[name=firstNewPayday]').fill(first);
    await dlg.locator('[data-save-scenario]').click();
    await dlg.waitFor({state:'detached'});
    const plan=await page.evaluate(()=>app.state.planningScenarios.find(p=>p.name==='Fixture replacement'));
    assert.equal(plan.groupId,'salary');
    assert.equal(plan.firstNewPayday,first);
    assert.ok(plan.paycheckInputs&&plan.cents>0);
    assert.equal(await page.evaluate(()=>app.state.transactions.find(t=>t.id==='salary_0').amount),500);
    await page.locator('[data-try-plan]').click();
    await page.locator('[name=kind]').selectOption('bill-end');
    await page.locator('[name=targetGroup]').selectOption('stream');
    await page.locator('[data-save-scenario]').click();
    await page.locator('.remake-dialog').waitFor({state:'detached'});
    assert.equal(await page.evaluate(()=>app.state.planningScenarios.filter(p=>p.enabled).length),2);
    await page.evaluate(()=>app.switchTab('savings'));
    await page.getByRole('button',{name:'Compare APY',exact:true}).click();
    await page.getByLabel('Comparison APY (%)').fill('4');
    await page.getByLabel('Starting amount ($)').fill('5000');
    assert.match(await page.getByRole('dialog').innerText(),/\$50.00 more interest/);
    await page.keyboard.press('Escape');
    await page.getByRole('dialog').waitFor({state:'detached'});
    await page.evaluate(()=>{
      app.state.loans=[{id:'x',name:'Fixture auto',balance:1000,initialBalance:1000,rate:6,minPayment:100,term:12,termUnit:'months'}];app.switchTab('debts');
    });
    await page.locator('#remakeDebtCompare').getByLabel('Extra payment · add $/month').fill('200');
    const dot=page.locator('.remake-marker[aria-label^="Extra payment"]').first();
    await dot.focus();await page.keyboard.press('Enter');
    await page.locator('#remakeDebtCompare').getByText(/Extra payment · Fixture auto final payment/).first().waitFor();
    assert.deepEqual(errors,[]);assert.deepEqual(outbound,[]);
  }
  await page.close();
 }
 console.log(priv?'Actual DnT.json: import, reload, and six views passed at mobile and desktop widths.':'Synthetic v2: import, reload, and six views passed at mobile and desktop widths.');
 }finally{await browser.close();}
})().catch(e=>{if(!priv)console.error(e);else console.error('Legacy import test failed at '+(e.stack?.match(/legacy-import-preview\.cjs:\d+/)?.[0]||'browser launch')+'; private values suppressed.');process.exitCode=1;});
