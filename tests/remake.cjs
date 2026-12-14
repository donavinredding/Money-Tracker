const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox']});
 try{
 for(const width of [320,390,844,1440]){
  const p=await browser.newPage({viewport:{width,height:920},hasTouch:width<769});
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(/Tab render error|Chart error/.test(m.text()))errors.push(m.text());});
  const hosted=process.env.MONEY_TRACKER_URL || 'http://127.0.0.1:8765/';
  await p.addInitScript(()=>{localStorage.setItem('MONEY_TRACKER_ACTIVE_PROFILE','LIVE_TEST');});
  await p.clock.install({time:new Date('2026-12-14T13:00:00Z')});
      await p.route(hosted, async route => {
        const response=await route.fetch();
        const html=await response.text();
        await route.fulfill({response,body:html.replace(/<html lang="en"(?: data-remake-preview)?>/, '<html lang="en" data-remake-preview>')});
      });
  await p.goto(hosted);
  const tabs=p.locator('#tabStrip button');
  assert.deepEqual(await tabs.allTextContents(),['Today','Accounts','Calendar','Plan']);
  await p.evaluate(()=>{
    if(app.activeProfile==='LIVE_TEST') throw Error('Opened live profile');
    app.state.accounts.CHECKING.verifiedBalance=1300;
    app.state.accounts.CHECKING.baselineSet=true;
    app.state.transactions.push({id:'example',account:'CHECKING',date:'2026-12-16',description:'Example electricity',category:'Bills and Utilities',flow:'Expense',amount:-82,status:'estimated'});
    app.state.loans.push({id:'loan',name:'Example auto loan',balance:7500,balanceDate:'2026-12-14',rate:7,minPayment:300,term:36,termUnit:'months'});
    app.saveState(); app._flushState(); app.refreshCurrentView();
  });
  const top=p.locator('#tabStrip');
  const account=p.locator('#accountStrip');
  const overflow=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Horizontal overflow at '+width);
  assert.equal(await p.locator('#paydayTitle').isVisible(),true);
  assert.equal(await p.locator('#dashboardStats').count(),0);
  if (process.env.SHOT_DIR && width===390) await p.screenshot({path:process.env.SHOT_DIR+'/Money-Tracker-Today-390.png'});
  await p.locator('.remake-today summary').filter({hasText:'Monthly activity & spending'}).click();
  assert.equal(await p.getByLabel('Cash flow month').isVisible(),true);
  await overflow();
  await top.getByRole('button',{name:'Accounts'}).click();
  await p.locator('#checkingHistory summary').click();
  assert.equal(await p.locator('#checkingChart').isVisible(),true);
  assert.equal(await p.locator('#checkingSearch').isVisible(),true);
  await overflow();
  await account.getByRole('button',{name:'Savings',exact:true}).click(); assert.equal(await p.locator('#vaultList').isVisible(),true); await overflow();
  await account.getByRole('button',{name:'Net worth',exact:true}).click(); assert.equal(await p.locator('#networthChart').isVisible(),true); await overflow();
  await account.getByRole('button',{name:'Debts',exact:true}).click();
  assert.equal(await p.locator('#loanList').getByText('Example auto loan').isVisible(),true);
  assert.equal(await p.locator('#loanSimControls').count(),0);
  await p.getByRole('button',{name:'Open Debt snowball'}).click();
  assert.equal(await p.locator('.mp-snowball input[type=checkbox]').first().isVisible(),true);
  assert.equal(await top.getByRole('button',{name:'Plan'}).getAttribute('aria-current'),'page');
  await p.locator('.mp-snowball summary').first().click();
  if(process.env.SHOT_DIR && [390,1440].includes(width)) {
    await p.getByRole('button',{name:'Try sample',exact:true}).click();
    await p.locator('[data-scenario-toggle]').first().check();
    await p.evaluate(()=>scrollTo(0,0));
    await p.screenshot({path:process.env.SHOT_DIR+'/Money-Tracker-Plan-'+width+'.png'});
  }
  await overflow();
  await top.getByRole('button',{name:'Calendar'}).click();
  assert.equal(await p.locator('#calendarGrid').isVisible(),true);
  assert.equal(await p.locator('#calendarChart').count(),0);
  await p.evaluate(()=>app.openDayDrawer('2026-12-16'));
  await p.locator('#dayDrawer').waitFor();
  await p.evaluate(()=>history.back());
  await p.waitForFunction(()=>!app.currentDrawerDate);
  await overflow();
  const manage=p.locator('.money-manage-disclosure summary');
  await manage.click(); await p.getByRole('button',{name:'Cloud Backup',exact:true}).click();
  assert.match(await p.locator('#toastContainer').innerText(),/stays on the live site/);
  assert.equal(await p.locator('.money-backup-dialog').count(),0);
  await manage.click(); await p.getByRole('button',{name:'Import CSV'}).click();
  assert.equal(await p.locator('#modalContainer').getByText(/Import Bank CSV|Import CSV/i).first().isVisible(),true);
  await p.keyboard.press('Escape');
  await manage.click(); await p.getByRole('button',{name:'Savings interest'}).click();
  assert.equal(await p.locator('#apySource').isVisible(),true);
  assert.equal(await p.evaluate(()=>localStorage.getItem('MONEY_TRACKER_ACTIVE_PROFILE')),'LIVE_TEST');
  assert.ok(await p.evaluate(()=>localStorage.getItem('REMAKE_PREVIEW_MONEY_TRACKER_PROFILES')));
  assert.deepEqual(errors,[]);
  await p.close(); console.log(width+'px: four tabs, accounts, plan shortcut, back, reports, import, backup isolation');
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
