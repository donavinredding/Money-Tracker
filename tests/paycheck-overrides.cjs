const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const url = process.env.MONEY_TRACKER_URL || 'http://127.0.0.1:8765/';
const normal = '2027-01-28', changed = '2027-02-25', next = '2027-02-28';
const label = 'Example Payroll';
(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_BIN, args: ['--no-sandbox'] });
  try {
    for (const width of [320,390,1440]) {
      const p = await browser.newPage({ viewport: {width,height:850}, timezoneId:'America/Chicago' });
      p.setDefaultTimeout(8000);
      await p.clock.setFixedTime(new Date('2027-01-25T18:00:00Z'));
      await p.route('https://**', r => r.abort());
      const errors = [];
      p.on('pageerror', e => errors.push(e.message));
      await p.goto(url);
      const state = () => p.evaluate(() => app.state.transactions
        .filter(t => t.groupId === 'payroll' || t.description === 'Example Payroll')
        .map(t => [t.date,t.amount,t.status]).sort());
      const dialog = p.getByRole('dialog', {name:'Edit this paycheck'});
      const edit = scope => scope.getByRole('button',{name:'Edit paycheck',exact:true});
      const tab = name => p.locator('#tabStrip [data-tab="'+name+'"]').click();
      const calendarDate = date => p.locator('[data-calendar-date="'+date+'"]').click();
      await p.evaluate(date => {
        app.state.transactions = [{id:'payroll_template',groupId:'payroll',isTemplate:true,status:'estimated',
          account:'CHECKING',date,description:'Example Payroll',amount:900,category:'Income',flow:'Income',
          ruleConfig:{freq:'months',interval:1,endType:'count',endVal:3,reminderDays:0}}];
        app.expandRecurringTemplates();
        app.recalculateBalances();
        app.renderDashboardView();
      }, normal);
      await edit(p.locator('#dashHero')).click();
      await dialog.getByLabel('Take-home pay ($)').fill('0');
      await dialog.getByRole('button',{name:'Save this paycheck'}).click();
      assert.equal(await dialog.isVisible(),true);
      assert.ok((await state()).some(([d,a])=>d===normal&&a===900));
      await dialog.getByLabel('Expected deposit date').fill(changed);
      await dialog.getByLabel('Take-home pay ($)').fill('1042.73');
      assert.ok(await dialog.evaluate(el=>el.scrollWidth<=el.clientWidth+1));
      await dialog.getByRole('button',{name:'Save this paycheck'}).click();
      assert.match(await p.locator('#dashHero').innerText(), /Feb 25, 2027 · \$1,042\.73/);
      assert.deepEqual(await state(), [[changed,1042.73,'estimated'],[next,900,'estimated'],['2027-03-28',900,'estimated']]);
      await p.reload();
      await edit(p.locator('#dashHero')).waitFor();
      assert.deepEqual(await state(), [[changed,1042.73,'estimated'],[next,900,'estimated'],['2027-03-28',900,'estimated']]);
      await tab('calendar');
      await p.getByRole('button',{name:'Next month',exact:true}).click();
      await calendarDate(changed);
      const drawer = p.locator('#dayDrawer.active');
      await edit(drawer).click();
      assert.equal(await dialog.getByLabel('Take-home pay ($)').inputValue(),'1042.73');
      await dialog.getByRole('button',{name:'Reset to scheduled'}).click();
      assert.match(await drawer.innerText(), /Details for 2027-01-28/);
      assert.ok((await state()).some(([d,a])=>d===normal&&a===900));
      await edit(drawer).click();
      await dialog.getByLabel('Expected deposit date').fill(changed);
      await dialog.getByLabel('Take-home pay ($)').fill('1042.73');
      await dialog.getByRole('button',{name:'Save this paycheck'}).click();
      assert.match(await drawer.innerText(), /Details for 2027-02-25/);
      assert.match(await drawer.innerText(), /Adjusted estimate/);
      await drawer.getByRole('button',{name:'Close',exact:true}).click();
      await tab('forecaster');
      const events = await p.evaluate(() => MoneyPlan.buildEvents(app.state,{startDate:'2027-01-25',endDate:'2027-03-31',extendRecurring:true})
        .filter(e=>e.isPaycheck).map(e=>[e.date,e.cents]));
      assert.deepEqual(events,[[changed,104273],[next,90000],['2027-03-28',90000]]);
      const tool = p.getByRole('button',{name:'Import CSV'});
      if (!await tool.isVisible()) await p.locator('.money-manage-disclosure summary').click();
      await tool.click();
      await p.locator('#csvInput').setInputFiles({name:'synthetic-pay.csv',mimeType:'text/csv',
        buffer:Buffer.from('Date,Description,Amount,Balance,Transaction ID\n'+changed+','+label+',1042.73,1242.73,example-pay-1')});
      await p.locator('#commitImportBtn').click();
      await p.getByRole('button',{name:'Import 1 selected'}).click();
      await p.getByRole('heading',{name:'Statement imported'}).waitFor();
      await p.getByRole('button',{name:'Done',exact:true}).click();
      const expected = [[changed,1042.73,'POSTED'],[next,900,'estimated'],['2027-03-28',900,'estimated']];
      assert.deepEqual(await state(),expected);
      await p.reload();
      await p.locator('#dashHero').waitFor();
      assert.deepEqual(await state(),expected);
      assert.deepEqual(errors,[]);
      console.log(width+'px: edited date and pay, rejected invalid amount, retained recurring schedule, reset in Calendar, updated Forecast, matched a posted CSV deposit');
      await p.close();
    }
  } finally { await browser.close(); }
})().catch(e=>{console.error(e);process.exitCode=1;});
