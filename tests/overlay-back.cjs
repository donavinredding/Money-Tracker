const assert = require('node:assert/strict');
const {chromium, devices} = require('playwright');
const url = new URL(process.env.MONEY_TRACKER_URL || 'http://127.0.0.1:8765/');
(async () => {
  const browser = await chromium.launch({headless:true, executablePath:process.env.CHROMIUM_BIN, args:['--no-sandbox']});
  try {
    for (const width of [320,390,1440]) {
      const page = await browser.newPage({...width<769 ? devices['Pixel 7'] : {}, viewport:{width,height:850}});
      await page.route('https://**', r => r.abort());
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      const prior = new URL('?before-money-tracker',url).href;
      await page.route(prior, route=>route.fulfill({body:'Previous page',contentType:'text/plain'}));
      await page.goto(prior);
      await page.goto(url.href);
      await page.clock.setFixedTime(new Date('2027-01-25T18:00:00Z'));
      await page.evaluate(() => {
        app.calendarMonth = new Date(2027,0,1);
        app.state.transactions = [{id:'testpay_template',groupId:'testpay',isTemplate:true,status:'estimated',account:'CHECKING',
          date:'2027-01-28',description:'Example payroll',category:'Income',flow:'Income',amount:800,
          ruleConfig:{freq:'months',endType:'forever',reminderDays:0}}];
        app.expandRecurringTemplates();
      });
      const tab = name => page.locator('#tabStrip [data-tab="'+name+'"]').click();
      const modal = page.locator('#modalContainer .modal-overlay.active');
      const drawer = page.locator('#dayDrawer.active');
      const manage = page.locator('.money-manage-disclosure');
      const tools = page.locator('.money-tools-disclosure');
      const menuAction = async name => {
        if (!await manage.evaluate(el=>el.open)) await manage.locator('summary').click();
        await manage.getByRole('button',{name}).click();
      };
      const depth = n => page.waitForFunction(n=>(history.state?.moneyTrackerOverlayDepth||0)===n,n);
      const back = () => page.goBack({waitUntil:'commit',timeout:5000});
      const day = page.locator('#calendarGrid [data-calendar-date="2027-01-28"]');
      await tab('calendar');
      await day.click();
      await depth(1);
      await drawer.getByRole('button',{name:'Edit paycheck'}).click();
      await depth(2);
      await modal.getByLabel('Take-home pay ($)').fill('1200');
      await back();
      await modal.waitFor({state:'hidden'});
      await depth(1);
      assert.ok(await drawer.isVisible());
      assert.equal(await page.evaluate(()=>app.state.transactions.find(t=>t.id==='testpay_0').amount),800);
      await back();
      await drawer.waitFor({state:'hidden'});
      await depth(0);
      assert.ok(await day.isVisible());
      assert.equal(page.url(),url.href);

      await day.click();
      await depth(1);
      await drawer.getByRole('button',{name:'Close'}).click();
      await drawer.waitFor({state:'hidden'});
      await depth(0);
      await page.goForward({waitUntil:'commit',timeout:5000});
      await depth(0);
      assert.ok(!await drawer.isVisible());
      await day.click();
      await drawer.getByRole('button',{name:'Edit paycheck'}).click();
      await depth(2);
      await modal.getByRole('button',{name:'Save this paycheck'}).click();
      await depth(1);
      await back();
      await depth(0);
      await drawer.waitFor({state:'hidden'});

      if(width<769){
        await manage.locator('summary').click();
        await depth(1);
        await back();
        await depth(0);
        assert.equal(await manage.evaluate(el=>el.open),false);
        await tools.locator('summary').click();
        await depth(1);
        await back();
        await depth(0);
        assert.equal(await tools.evaluate(el=>el.open),false);
      }

      for (const name of [/Settings/, /Transfer/, /Import CSV/]) {
        await menuAction(name);
        await modal.waitFor();
        await depth(1);
        await back();
        await depth(0);
        await modal.waitFor({state:'hidden'});
      }

      await menuAction('Cloud Backup');
      const cloud = page.getByRole('dialog',{name:'Private cloud backup'});
      await cloud.waitFor();
      await depth(1);
      await back();
      await cloud.waitFor({state:'hidden'});
      await depth(0);
      await menuAction('Cloud Backup');
      await depth(1);
      await cloud.getByRole('button',{name:'Close'}).click();
      await depth(0);

      await day.click();
      await depth(1);
      await page.reload();
      await depth(0);
      await drawer.waitFor({state:'hidden'});
      await back();
      assert.equal(page.url(),prior);
      assert.deepEqual(errors,[]);
      console.log(width+'px: nested Back, Save and Close, stale Forward and reload, menus, settings, transfer, import and Cloud Backup; Back leaves normally without a popup');
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
