const {chromium} = require('playwright');
const assert = require('node:assert/strict');
const site = process.env.MONEY_TRACKER_URL || 'http://127.0.0.1:8765/';
(async () => {
  const browser = await chromium.launch({headless: true, executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox']});
  try {
    for (const width of [320, 390, 1440]) {
      const page = await browser.newPage({viewport:{width,height:850}, timezoneId:'America/Chicago'});
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route(/^https?:\/\/(?!127\.0\.0\.1|localhost)/, route => route.abort());
      await page.goto(site);
      await page.locator('#paydayTitle').waitFor();
      const hero = page.locator('#dashHero');
      assert.match(await hero.innerText(), /Starting balance needed/);
      await page.evaluate(() => {
        const day = offset => MoneyPlan.addDays(MoneyPlan.localDate(), offset);
        const row = (id,offset,amount,category,account='CHECKING',status='estimated') =>
          ({id,date:day(offset),description:id,amount,category,account,status});
        app.state.transactions = [
          {...row('opening', -2, 620, 'Income', 'CHECKING', 'POSTED'), balance: 620, bank:620},
          row('scheduled-bill', 2, -180, 'Bills and Utilities'),
          row('same-day-on-payday', 5, -100, 'Bills and Utilities'),
          row('estimated-paycheck', 5, 600, 'Income'),
          row('return-refund', 1, 50, 'Shopping'),
          row('later-checking-bill', 6, -75, 'Bills and Utilities'),
          row('savings-bill', 1, -499, 'Bills and Utilities', 'SAVINGS'),
          row('savings-paycheck', 1, 500, 'Income', 'SAVINGS'),
          {...row('deleted',2,-780,'Bills and Utilities'),deletedAt:day(-1)}
        ];
        app.state.lastImportDate = new Date().toISOString();
        app._flushState();
        app.renderPaydayPlan();
      });
      assert.match(await hero.innerText(), /\$240\.00\s+room to spend/);
      assert.match(await hero.innerText(), /\$600\.00.*Estimated, not guaranteed/);
      await hero.getByText('How it’s calculated').click();
      assert.match(await hero.innerText(), /Last posted Checking balance/);
      assert.match(await hero.innerText(), /Last CSV import \(any account\)/);
      assert.match(await hero.innerText(), /Scheduled Checking bills\s+-\$280\.00/);
      await page.evaluate(() => {
        const day = offset => MoneyPlan.addDays(MoneyPlan.localDate(), offset);
        app.state.pendingItems = [
          {id:'pending',date:day(-1),description:'Pending debit',account:'CHECKING',amount:-18,status:'pending'},
          {id:'credit',date:day(0),description:'Pending credit',account:'CHECKING',amount:500,status:'pending'},
          {id:'other-account',date:day(0),description:'Other account',account:'SAVINGS',amount:-300,status:'pending'},
        ];
        app.state.transactions.push({id:'transfer',date:day(3),description:'Transfer out',account:'CHECKING',amount:-35,status:'estimated',category:'Transfers'});
        app._flushState();
        app.renderPaydayPlan();
      });
      assert.match(await hero.innerText(), /\$187\.00\s+room to spend/);
      assert.match(await hero.innerText(), /Pending Checking charges\s+-\$18\.00/);
      assert.match(await hero.innerText(), /Scheduled transfers out of Checking\s+-\$35\.00/);
      await hero.locator('#paydayMode').selectOption('7days');
      assert.match(await hero.innerText(), /\$112\.00\s+room to spend/);
      await hero.locator('#paydayBuffer').fill('137.50');
      await hero.locator('#paydayBuffer').press('Enter');
      assert.match(await hero.innerText(), /\$74\.50\s+room to spend/);
      await page.reload();
      assert.match(await hero.innerText(), /\$149\.50\s+room to spend/);
      assert.equal(await hero.locator('#paydayBuffer').inputValue(), '137.50');
      await page.evaluate(() => {
        app.state.transactions = app.state.transactions.filter(t => t.id !== 'estimated-paycheck');
        app.renderPaydayPlan();
      });
      assert.match(await hero.innerText(), /Showing 7 days instead/);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
      assert.deepEqual(errors, []);
      await page.close();
    }
  } finally { await browser.close(); }
  console.log('Payday Plan passed at 320, 390 and 1440px.');
})().catch(error => { console.error(error); process.exitCode=1; });
