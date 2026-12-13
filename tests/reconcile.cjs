const {chromium} = require('playwright');
const assert = require('node:assert/strict');

const url = process.env.MONEY_TRACKER_URL || 'http://127.0.0.1:8765/';

(async () => {
  const browser = await chromium.launch({headless: true, executablePath: process.env.CHROMIUM_BIN, args: ['--no-sandbox']});
  try {
    for (const width of [320, 390, 1440]) {
      const page = await browser.newPage({viewport: {width, height: 800}});
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route('https://**', route => route.abort());
      await page.goto(url);
      await page.locator('#tabStrip [data-tab=checking]').click();
      await page.evaluate(() => {
        app.state.transactions = [];
        app.state.accounts.CHECKING.verifiedBalance = 100;
        app.state.pendingItems = [{id: 'existing', account: 'CHECKING', date: '2026-12-01', amount: -10, status: 'pending', description: 'Existing pending'}];
        app.recalculateBalances();
        app.refreshCurrentView();
      });
      const checkPending = async amounts => {
        assert.deepEqual(await page.evaluate(() => app.state.pendingItems.map(row => row.amount)), amounts);
      };
      const start = async () => {
        await page.getByRole('button', {name: /Sync Bank/}).click();
        await page.getByRole('button', {name: 'No, Let Me Fix It'}).click();
        await page.locator('#reconcileTargetBalance').waitFor();
      };
      const target = page.locator('#reconcileTargetBalance');
      const save = page.getByRole('button', {name: 'Save & Sync'});
      const feedback = page.locator('#reconcileMathDisplay');
      await start();
      assert.equal(await target.inputValue(), '90.00');
      await target.fill('80');
      await page.getByRole('button', {name: '+ Add Item'}).click();
      const amount = page.locator('.reconcile-item-amount');
      await amount.fill('12.01');
      assert.match(await feedback.innerText(), /\$2\.01 over the gap/);
      assert.equal(await save.isEnabled(), false);
      // The handler also protects state if a caller bypasses the disabled control.
      await page.evaluate(() => app.saveReconcileItems());
      await target.waitFor();
      await checkPending([-10]);
      await target.fill('90');
      assert.match(await feedback.innerText(), /\$12\.01 over the gap/);
      assert.equal(await amount.isVisible(), true);
      await target.fill('100.00');
      assert.match(await feedback.innerText(), /\$2\.01 over the gap/);
      await page.evaluate(() => app.saveReconcileItems());
      await checkPending([-10]);
      await amount.fill('0.001');
      assert.match(await feedback.innerText(), /up to two decimal places/);
      assert.equal(await save.isEnabled(), false);
      await amount.fill('9.99');
      assert.match(await feedback.innerText(), /Need to add \$0\.01/);
      await save.click();
      await target.waitFor({state:'detached'});
      await checkPending([-10, 9.99, 0.01]);
      assert.equal(await page.evaluate(() => app.getBalances('CHECKING').available), 100);

      await start();
      await target.fill('99.97');
      await page.getByRole('button', {name:'+ Add Item'}).click();
      await page.locator('.reconcile-item-amount').fill('0.01');
      await page.getByRole('button', {name:'+ Add Item'}).click();
      assert.equal(await page.locator('.reconcile-item-amount').last().inputValue(), '0.02');
      assert.match(await feedback.innerText(), /Fully Accounted For/);
      await save.click();
      await checkPending([-10,9.99,0.01,-0.01,-0.02]);

      await start();
      await target.fill('99.96');
      assert.match(await feedback.innerText(), /Need to add \$0\.01/);
      await save.click();
      await checkPending([-10,9.99,0.01,-0.01,-0.02,-0.01]);
      assert.deepEqual(errors,[]);
      await page.close();
      console.log(`PASS ${width}px: Sync Bank entry, expense and income overshoot guards, stale draft, invalid precision, exact cents, auto-adjustment to a one-cent gap`);
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
