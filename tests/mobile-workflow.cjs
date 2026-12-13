const { chromium } = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ headless: true, executablePath: process.env.CHROMIUM_BIN, args: ['--no-sandbox'] });
  try {
    for (const width of [320, 390, 844, 1440]) {
      const page = await browser.newPage({ viewport: { width, height: 850 } });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.on('dialog', async dialog => { await dialog.accept(); });
      await page.goto(process.env.MONEY_TRACKER_URL || 'http://127.0.0.1:8765/');
      await page.waitForFunction(() => typeof app !== 'undefined' && app._eventsBound);
      const header = page.locator('.sticky-header');
      const manage = header.locator('.money-manage-disclosure summary');
      const tools = header.locator('.money-tools-trigger');
      const backup = header.locator('#moneyBackupButton');
      const tab = name => page.locator(`#tabStrip button[data-tab="${name}"]`);
      const mobile = width <= 768;
      for (const name of ['dashboard', 'calendar', 'checking', 'savings', 'forecaster']) {
        assert.ok(await tab(name).isVisible(), name + ' core tab is missing');
        const box = await tab(name).boundingBox();
        assert.ok(box.x >= 0 && box.x + box.width <= width, name + ' tab is clipped');
      }
      if (mobile) {
        assert.ok((await header.boundingBox()).height <= 98, 'mobile header is not compact');
        assert.ok(!(await tab('networth').isVisible()), 'Net Worth stays behind Tools');
        assert.ok(!(await backup.isVisible()), 'Backup stays behind Manage');
        await manage.focus();
        await page.keyboard.press('Enter');
        assert.ok(await backup.isVisible(), 'Manage opens by keyboard');
        await backup.focus();
        await page.keyboard.press('Escape');
        assert.ok(!(await backup.isVisible()), 'Escape dismisses Manage');
        assert.ok(await manage.evaluate(el => document.activeElement === el));
        await manage.click();
        await backup.click();
        assert.ok(!(await backup.isVisible()), 'Manage closes after activating Cloud Backup');
        const backupDialog = page.locator('.money-backup-dialog[open]');
        await backupDialog.waitFor();
        await backupDialog.getByRole('button', { name: 'Close', exact: true }).click();
      } else {
        assert.ok(!(await tools.isVisible()));
        assert.ok(await tab('networth').isVisible(), 'desktop keeps direct tool tabs');
        assert.ok(await backup.isVisible(), 'desktop keeps direct Backup');
      }
      for (const name of ['paycheck', 'networth', 'debts', 'apy']) {
        if (mobile) await tools.click();
        await tab(name).click();
        assert.equal(await tab(name).getAttribute('aria-current'), 'page');
        if (mobile) {
          assert.ok(!(await tab(name).isVisible()), 'Tools closes after navigation');
          assert.ok(await tools.evaluate(el => el.classList.contains('active')));
        }
        for (const card of await page.locator('#mainContent .card').all()) {
          const box = await card.boundingBox();
          if (box) assert.ok(box.x >= 0 && box.x + box.width <= width + 1, name + ' card is clipped at ' + width);
        }
      }
      await page.evaluate(() => {
        const base = { account: 'CHECKING', date: '2026-12-11', amount: -12, category: 'Miscellaneous' };
        app.state.transactions = [{ ...base, id: 'posted-tx', description: 'Synthetic posted', status: 'POSTED', balance: 60 }];
        app.state.pendingItems = [
          { ...base, id: 'pending-post-tx', description: 'Synthetic pending post', status: 'pending' },
          { ...base, id: 'pending-delete-tx', description: 'Synthetic pending delete', status: 'pending' }
        ];
        app.recalculateBalances();
      });
      await tab('checking').click();
      const year = await page.locator('[data-chart-range="year"]').boundingBox();
      assert.ok(year.x + year.width <= width);
      const posted = page.locator('tr[data-tx-row=posted-tx]');
      const summary = posted.locator('summary');
      await summary.focus();
      await page.keyboard.press('Enter');
      const lock = posted.getByRole('button', { name: 'Lock from auto-rules', exact: true });
      await lock.focus();
      await page.keyboard.press('Escape');
      assert.ok(!(await lock.isVisible()));
      assert.ok(await summary.evaluate(el => document.activeElement === el));
      await summary.click();
      await lock.click();
      assert.equal(await page.evaluate(() => app.state.transactions.find(t => t.id === 'posted-tx').locked), true);
      await posted.getByRole('button', { name: 'Unlock auto-rules' }).click();
      assert.equal(await page.evaluate(() => app.state.transactions.find(t => t.id === 'posted-tx').locked), false);
      await posted.getByRole('button', { name: 'Move to Trash' }).click();
      assert.equal(await posted.count(), 0);
      const pendingPost = page.locator('tr[data-tx-row=pending-post-tx]');
      await pendingPost.locator('summary').click();
      await pendingPost.getByRole('button', { name: 'Mark as posted' }).click();
      assert.ok(await page.evaluate(() => app.state.transactions.some(t => t.description === 'Synthetic pending post' && t.status === 'POSTED')));
      const pendingDelete = page.locator('tr[data-tx-row=pending-delete-tx]');
      await pendingDelete.locator('summary').click();
      await pendingDelete.getByRole('button', { name: 'Delete permanently' }).click();
      assert.equal(await pendingDelete.count(), 0);
      assert.deepEqual(errors, []);
      console.log(width + 'px: compact/direct navigation, calculator fit, chart controls and transaction actions pass');
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
