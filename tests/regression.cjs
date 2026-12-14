const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const site=process.env.MONEY_TRACKER_URL||'http://127.0.0.1:8765/';
const uploaded=process.env.MONEY_TRACKER_PRIVATE_TEST_FILE;
const example={version:2,accounts:{CHECKING:{id:'CHECKING',name:'Checking',verifiedBalance:100},SAVINGS:{id:'SAVINGS',name:'Savings',verifiedBalance:250}},vaults:[],pendingItems:[],scenarios:[],suggestedVaults:['A'],loans:[],transactions:[]};
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox']});
 try{
  for(const width of [320,390,1440]){
   const page=await browser.newPage({viewport:{width,height:850}});
   try {
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   page.on('console',m=>{if(/Content Security Policy|Tab render error/.test(m.text()))errors.push(m.text());});
   let row=null,blocked=false,sessions=0;
   await page.route('https://gxlpmwepweujpbumyqvb.supabase.co/**',async route=>{
    const req=route.request(),url=new URL(req.url());
    if(req.method()==='OPTIONS')return route.fulfill({status:204,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'GET,POST,PATCH,OPTIONS'}});
    const reply=(json,status=200)=>route.fulfill({status,headers:{'access-control-allow-origin':'*'},json});
    if(url.pathname.includes('/auth/')){sessions++;return reply({access_token:'test-token',user:{id:'00000000-0000-0000-0000-000000000100'}});}
    assert.equal(req.headers().authorization,'Bearer test-token');
    if(req.method()==='GET')return reply(row?[row]:[]);
    if(blocked)return reply([]);
    const blob=req.postDataJSON();
    assert.ok(!JSON.stringify(blob).includes('Example shop'));
    assert.equal(atob(blob.salt).length,16);
    assert.equal(atob(blob.iv).length,12);
    row={...blob,updated_at:'2026-12-13T18:00:00Z'};
    return reply([row]);
   });
   // Exercise the production backup UI against the mocked endpoint only.
   await page.route(site, async route => {
    const response=await route.fetch();
    await route.fulfill({response,body:(await response.text()).replace(' data-remake-preview','')});
   });
   await page.goto(site);
   const go=async tab=>{
    if(['savings','networth','debts'].includes(tab)){
      await page.locator('#tabStrip [data-tab=checking]').click();
      return page.locator('#accountStrip [data-tab='+tab+']').click();
    }
    if(['paycheck','apy'].includes(tab)){
      await page.locator('.money-manage-disclosure summary').click();
      return page.locator('.money-header-actions [data-tab='+tab+']').click();
    }
    await page.locator('#tabStrip [data-tab='+tab+']').click();
   };
   const header=async selector=>{const link=page.locator(selector);if(!(await link.isVisible()))await page.locator('.money-manage-disclosure summary').click();await link.click();};
   await page.locator('.remake-report summary').first().click();
   await page.locator('#moneyMonthly').getByText('Monthly cash flow').waitFor();
   assert.equal(await page.evaluate(()=>Math.round(document.documentElement.scrollWidth)),width);
   for(const tab of ['calendar','checking','savings','forecaster','paycheck','networth','debts','apy','dashboard']){
    await go(tab);
    assert.ok(await page.locator('#mainContent').innerText());
   }
   // Version 2 real profile stays local; all requests are intercepted, and no live sync is attempted.
   if(uploaded && width===390) {
     const real=fs.readFileSync(uploaded);
     await page.locator('#jsonInput').evaluate(e=>{e.onchange=event=>app.importProfile(event);});
     await page.locator('#jsonInput').setInputFiles({name:'Private test copy.json',mimeType:'application/json',buffer:real});
     await page.waitForFunction(()=>app.activeProfile==='Private test copy');
     assert.ok(await page.evaluate(()=>app.state.transactions.length>2000));
     await go('networth');
     await page.locator('#tabStrip [data-tab=dashboard]').click();
   }
   await page.evaluate(base=>app.restoreProfileCopy(base,'Synthetic test'),example);
   await page.evaluate(()=>{
     const check=(test,msg)=>{if(!test)throw Error(msg);};
     const csv='Date,Description,Type,Amount,Balance\r\n2026-12-01,"Example, shop",Debit,"($1,113.25)",0\r\n2026-12-02,"Two\nlines",Credit,10,10\r\n2026-02-31,Invalid,Debit,-10,0';
     const data=readMoneyCsv(csv,app.normalizeDateToISO.bind(app));
     check(data.transactions.length===2&&data.skipped===1&&data.transactions[0].amount===-1113.25&&data.transactions[0].bank===0&&data.transactions[1].description.includes('\n'),'CSV parser');
     const d='2026-03-14';
     const totals=moneyMonthlyTotals([{date:d,amount:100.03,status:'posted'},{date:d,amount:-19.99,status:'POSTED'},{date:d,amount:999,status:'posted',flow:'Internal Transfer'},{date:d,amount:100,status:'estimated'},{date:d,amount:100,status:'posted',deletedAt:'yes'}],'2026-04-01').get('2026-03');
     check(totals.income===10003&&totals.spending===1999&&totals.count===2,'Monthly cash flow');
   });
   // User-facing controls should update their view without a reload.
   await page.evaluate(()=>{
     const now=new Date();
     const day=(offset)=>{const d=new Date(now.getFullYear(),now.getMonth(),now.getDate()+offset);return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');};
     app.state.transactions=[
       {id:'planned_0',groupId:'planned',isTemplate:true,account:'CHECKING',date:day(1),description:'Fixture planned bill',category:'Bills and Utilities',amount:-25,status:'estimated',ruleConfig:{interval:1,freq:'weeks',endType:'count',endVal:3}},
       {id:'test_checking',account:'CHECKING',date:day(0),description:'Fixture transfer',category:'Transfers',flow:'Internal Transfer',amount:-12,status:'POSTED'}
     ];
     app.expandRecurringTemplates();app.recalculateBalances();app.switchTab('dashboard');
   });
   await page.locator('.remake-report summary').first().click();
   await page.locator('#dashSpendingRange').selectOption('last_week');
   const fixtureDate=await page.evaluate(()=>app.state.transactions.find(t=>t.id==='planned_0').date);
   await go('calendar');
   await page.locator('#calendarGrid [data-calendar-date="'+fixtureDate+'"]').click();
   const drawer=page.locator('#dayDrawer.active');
   await drawer.getByRole('button',{name:'Mark as Paid',exact:true}).click();
   assert.equal(await drawer.getByRole('button',{name:'Mark as Paid',exact:true}).count(),0);
   await drawer.getByRole('button',{name:'Close',exact:true}).click();
   await page.locator('#tabStrip [data-tab=checking]').click();
   await page.locator('tr[data-tx-row=test_checking] select').selectOption('Dining');
   assert.equal(await page.evaluate(()=>app.state.transactions.find(t=>t.id==='test_checking').flow),'Flexible Spending');
   await page.locator('#tabStrip [data-tab=dashboard]').click();
   assert.equal(await page.locator('#dashSpendingRange').inputValue(),'last_week');
   await page.locator('.remake-report summary').first().click();
   assert.match(await page.locator('#moneyMonthly').innerText(),/\$37\.00/);
   await header('#moneyBackupButton');
   await page.getByText('How to move a profile to another device').click();
   await page.getByText('On the other device:',{exact:true}).waitFor();
   const xyz=await page.locator('.money-backup-dialog').boundingBox();
   assert.ok(Math.abs(xyz.x+xyz.width/2-width/2)<2,'Cloud dialog is centered horizontally');
   assert.ok(Math.abs(xyz.y+xyz.height/2-850/2)<2,'Cloud dialog is centered vertically');
   await page.locator('#money-cloud-close').click();
   if(width===390){
    await page.evaluate(()=>{
      app.openReconcileModal();
      document.querySelector('#reconcileTargetBalance').value='41';
    });
    await page.locator('#modalContainer [data-action=closeModal]').first().click();
    assert.equal(await page.locator('#reconcileTargetBalance').count(),0);
    assert.equal(await page.evaluate(()=>app.state.pendingItems.length),0);
    await page.evaluate(()=>app.restoreProfileCopy({version:2, accounts:{CHECKING:{id:'CHECKING',name:'Checking',verifiedBalance:100},SAVINGS:{id:'SAVINGS',name:'Savings',verifiedBalance:250}},transactions:[]},'Clean backup test'));
    await header('[data-action=openImportWizard]');
    const csv=Buffer.from('Date,Description,Type,Amount,Balance\n2026-12-01,Example shop,Debit,-10,0\n2026-12-01,Example shop,Debit,-10,-10');
    async function csvImport(){
     await page.locator('#csvInput').setInputFiles({name:'sample.csv',mimeType:'text/csv',buffer:csv});
     await page.locator('#money-import-account-0').selectOption('SAVINGS');
     await page.locator('#commitImportBtn').click();
     await page.waitForFunction(()=>!app.moneyImportBusy);
    }
    await csvImport();
    assert.equal(await page.evaluate(()=>app.state.transactions.filter(t=>t.description==='Example shop').length),0);
    await page.locator('#commitImportBtn').click();
    await page.getByRole('button',{name:'Done',exact:true}).click();
    assert.deepEqual(await page.evaluate(()=>app.state.transactions.filter(t=>t.description==='Example shop').map(t=>[t.account,t.balance,t.balanceSource])),[['SAVINGS',0,'bank'],['SAVINGS',-10,'bank']]);
    await header('[data-action=openImportWizard]');await csvImport();
    assert.equal(await page.evaluate(()=>app.state.transactions.filter(t=>t.description==='Example shop').length),2);
    await page.getByRole('button',{name:'Cancel',exact:true}).click();
    await header('#moneyBackupButton');
    await page.locator('[name=email]').fill('local-test@example.invalid');
    await page.locator('[name=password]').fill('Test login never sent live');
    await page.locator('#money-cloud-auth button').click();
    await page.locator('#money-cloud-passphrase').fill('long synthetic passphrase only');
    await page.locator('#money-cloud-save').click();
    await page.getByRole('status').filter({hasText:'Encrypted backup saved'}).waitFor();
    assert.ok(row.ciphertext);
    assert.equal(sessions,1);
    await page.locator('#money-cloud-passphrase').fill('incorrect long passphrase');
    await page.locator('#money-cloud-restore').click();
    await page.getByRole('status').filter({hasText:'Could not unlock'}).waitFor();
    blocked=true;
    page.once('dialog',d=>d.accept());
    await page.locator('#money-cloud-passphrase').fill('long synthetic passphrase only');
    await page.locator('#money-cloud-save').click();
    await page.getByRole('status').filter({hasText:'No overwrite was made'}).waitFor();
    page.once('dialog',d=>d.accept());
    await page.locator('#money-cloud-passphrase').fill('long synthetic passphrase only');
    await page.locator('#money-cloud-restore').click();
    await page.getByRole('status').filter({hasText:'Restored as a new local profile'}).waitFor();
    assert.equal(await page.evaluate(()=>app.activeProfile),'Clean backup test (restored)');
    assert.equal(await page.evaluate(()=>app.state.transactions.length),2);
    await page.locator('#money-cloud-close').click();
   }
   assert.deepEqual(errors,[]);
   console.log(width+'px: dashboard, all tabs, backup and CSV fixtures passed');
   }finally{await page.close();}
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
