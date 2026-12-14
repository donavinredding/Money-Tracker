const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require('playwright');
(async () => {
  const legacyDir = process.env.LEGACY_TRACKER_DIR;
  if (!legacyDir) throw Error('Set LEGACY_TRACKER_DIR to the pre-remake checkout.');
  const site = 'http://money-tracker.test/Money-Tracker/';
  const releaseDir = path.resolve(__dirname, '..');
  const b = await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox']});
  try {
    for (const width of [390,1440]) {
      const page = await b.newPage({viewport:{width,height:900}});
      let release = false;
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('**/*', async route => {
        const url = new URL(route.request().url());
        if (!url.href.startsWith(site)) return route.abort();
        const filename = url.pathname.slice('/Money-Tracker/'.length)||'index.html';
        const dir = release ? releaseDir : legacyDir;
        await route.fulfill({path:path.join(dir,filename)});
      });
      await page.goto(site);
      assert.equal(await page.locator('#tabStrip').getByText('Dashboard',{exact:true}).count(),1);
      const before=await page.evaluate(()=>{
        const profile = structuredClone(INITIAL_EMPTY_STATE);
        Object.assign(profile.accounts.CHECKING,{verifiedBalance:900,baselineSet:true});
        profile.transactions=[{id:'posted-1',description:'Fixture shop',date:'2026-12-13',amount:-25,account:'CHECKING',status:'POSTED',category:'Dining'}];
        profile.vaults=[{id:'vault-1',name:'Fixture vault',balance:50,startingBalance:50}];
        profile.loans=[{id:'loan-1',name:'Fixture loan',rate:6,balance:1400,initialBalance:1400,minPayment:100,term:24,termUnit:'months'}];
        profile.creditCards=[{id:'card-1',name:'Fixture card',regularBalance:200,apr:19,minimumPayment:50,asOf:'2026-12-13',dueDate:'2027-01-09',promo:{balance:90,expires:'2027-12-01'}}];
        profile.planningScenarios=[{id:'plan-1',name:'Fixture purchase',kind:'purchase',date:'2027-01-05',cents:3000}];
        profile.planningBufferCents=12500;
        app.restoreProfileCopy({...profile,version:3},'Existing profile fixture');
        app._flushState();
        return {active:app.activeProfile,state:app._getExportState()};
      });
      release=true;
      await page.reload();
      const after=await page.evaluate(()=>({active:app.activeProfile,state:app._getExportState(),previewKeys:Object.keys(localStorage).filter(k=>k.startsWith('REMAKE_PREVIEW_'))}));
      assert.equal(after.active,before.active);
      assert.deepEqual(after.previewKeys,[]);
      for (const key of ['transactions','vaults','loans','creditCards','planningScenarios','planningBufferCents','accounts']) assert.deepEqual(after.state[key],before.state[key],key);
      assert.deepEqual(await page.locator('#tabStrip button').allTextContents(),['Today','Accounts','Calendar','Plan']);
      assert.equal(await page.locator('.remake-preview-label').count(),0);
      await page.locator('.money-manage-disclosure summary').click();
      await page.getByRole('button',{name:'Cloud Backup',exact:true}).click();
      assert.equal(await page.getByRole('dialog',{name:'Private cloud backup'}).isVisible(),true);
      assert.deepEqual(errors,[]);
      console.log(width+'px: same-origin upgrade preserved active profile, account balances, transactions, vaults, loans, card promo and scenarios; backup dialog opens');
      await page.close();
    }
  } finally { await b.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
