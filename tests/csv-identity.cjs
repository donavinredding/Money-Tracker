const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const origin=process.env.MONEY_TRACKER_URL||'http://127.0.0.1:8765/';
const sample='2026-12-08';
(async()=>{
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox']});
  try{
    const page=await browser.newPage({viewport:{width:390,height:850}});
    await page.route('https://**',r=>r.abort());
    const errs=[];
    page.on('pageerror',error=>errs.push(error.message));
    await page.goto(origin);
    const getRows=()=>page.evaluate(()=>app.state.transactions.map(t=>({description:t.description,bankImportId:t.bankImportId,balance:t.balance,account:t.account})));
    const readCSV=(name,text)=>({name,mimeType:'text/csv',buffer:Buffer.from(text)});
    const h='Date,Description,Amount,Balance,Transaction ID\n';
    async function upload(inputs,account='SAVINGS'){
      const action=page.getByRole('button',{name:'Import CSV'});
      if(!(await action.isVisible()))await page.locator('.money-manage-disclosure summary').click();
      await action.click();
      await page.locator('#csvInput').setInputFiles(inputs);
      for(const select of await page.locator('#importPreview select').all())await select.selectOption(account);
      await page.locator('#commitImportBtn').click();
      await page.waitForFunction(()=>!app.moneyImportBusy);
    }
    async function confirm(count, finish=true){
      await page.getByRole('button',{name:count?'Import '+count+' selected':'Finish without adding'}).click();
      await page.getByRole('heading',{name:count?'Statement imported':'No transactions added'}).waitFor();
      if(finish)await page.getByRole('button',{name:'Done',exact:true}).click();
    }
    const close=()=>page.getByRole('button',{name:'Cancel',exact:true}).click();
    const row=(description,balance='',id='',amt=-5)=>[sample,description,amt,balance,id].join(',');
    await upload(readCSV('first.csv',h+row('Repeated vendor',95)));
    assert.deepEqual(await getRows(),[]);
    assert.match(await page.locator('[data-import-movement]').innerText(),/Checking \$0\.00 · Savings -\$5\.00/);
    await page.getByText('See new transactions (1)').click();
    assert.match(await page.locator('#moneyImportReview li').innerText(),/Repeated vendor/);
    await close();
    assert.deepEqual(await getRows(),[]);
    await upload(readCSV('first.csv',h+row('Repeated vendor',95)));
    await confirm(1);
    await upload(readCSV('overlapping.csv',h+[row('Repeated vendor',95),row('Repeated vendor',90)].join('\n')));
    await page.getByRole('heading',{name:'Check possible duplicates'}).waitFor();
    assert.equal(await page.locator('#moneyImportReview input[type=checkbox]').isChecked(),false);
    await confirm(1);
    assert.deepEqual((await getRows()).map(t=>t.balance),[95,90]);
    await upload(readCSV('same-file-again.csv',h+[row('Repeated vendor',95),row('Repeated vendor',90)].join('\n')));
    assert.match(await page.locator('#moneyImportReview').innerText(),/0 new · 1 exact matches · 1 to review/);await close();

    await upload(readCSV('two-bank-ids.csv',h+[row('Distinct IDs',85,'0101'),row('Distinct IDs',85,'0102')].join('\n')));
    await confirm(2);
    assert.deepEqual((await getRows()).slice(-2).map(t=>t.bankImportId),['0101','0102']);
    await upload(readCSV('same-id-updated-description.csv',h+row('ID already recorded',85,'0101')));
    assert.match(await page.locator('#moneyImportReview').innerText(),/0 new · 1 exact matches/);await close();

    await upload(readCSV('thin1.csv',h+row('No supplied ID or balance')));
    await confirm(1);
    const initialLength=(await getRows()).length;
    await upload(readCSV('thin2.csv',h+[row('No supplied ID or balance'),row('Brand new item',70,'new-1')].join('\n')));
    await page.getByRole('heading',{name:'Check possible duplicates'}).waitFor();
    assert.equal((await getRows()).length,initialLength);
    assert.equal(await page.locator('#moneyImportReview input[type=checkbox]').isChecked(),false);
    await confirm(1);
    assert.deepEqual((await getRows()).slice(initialLength).map(t=>t.description),['Brand new item']);

    await upload(readCSV('thin3.csv',h+[row('No supplied ID or balance'),row('Second new item',60,'new-2')].join('\n')));
    await page.locator('#moneyImportReview input[type=checkbox]').check();
    assert.match(await page.locator('[data-import-movement]').innerText(),/Savings -\$10\.00/);
    await confirm(2);
    assert.deepEqual((await getRows()).slice(-2).map(t=>t.description),['No supplied ID or balance','Second new item']);

    await upload([readCSV('combined-a.csv',h+row('Across files',55)),readCSV('combined-b.csv',h+[row('Across files',55),row('Across files',50)].join('\n'))]);
    await confirm(2);
    assert.equal((await getRows()).filter(r=>r.description==='Across files').length,2);

    // Same account/day/description and a zero running balance are legitimate.
    await upload(readCSV('zero-a.csv',h+row('Zero balance',0,'',-50)));
    await confirm(1);
    await upload(readCSV('zero-b.csv',h+row('Zero balance',0,'',-50)));
    assert.match(await page.locator('#moneyImportReview').innerText(),/0 new · 1 exact matches/);await close();

    // A same-day refund followed by another purchase can recreate the old bank balance.
    await upload(readCSV('coffee-first.csv',h+row('Coffee',95)));
    await confirm(1);
    const refundThenPurchase=h+[row('Store refund',100,'',5),row('Coffee',95)].join('\n');
    await upload(readCSV('coffee-second.csv',refundThenPurchase));
    assert.match(await page.locator('#moneyImportReview').innerText(),/1 new · 0 exact matches · 1 to review/);
    assert.equal(await page.locator('#moneyImportReview input').isChecked(),false);
    await page.locator('#moneyImportReview input').check();
    await confirm(2);
    assert.equal((await getRows()).filter(r=>r.description==='Coffee').length,2);
    await upload(readCSV('coffee-renamed-copy.csv',refundThenPurchase));
    assert.match(await page.locator('#moneyImportReview').innerText(),/0 new · 2 exact matches/);
    await confirm(0);
    assert.equal(await page.locator('#reconcileTargetBalance').count(),0);

    // Duplicate review can be cancelled without changing any transaction.
    const old=(await getRows()).length;
    await upload(readCSV('cancel.csv',h+[row('No supplied ID or balance'),row('Never committed',50,'cancel-only')].join('\n')));
    await page.locator('#moneyImportReview input[type=checkbox]').first().check();
    await close();
    assert.equal((await getRows()).length,old);
    // Savings replays do not trigger reconciliation; checking needs an explicit click.
    await upload(readCSV('checking.csv',h+[row('Checking item',80,'checking-id',-20),'bad date,Malformed,-9'].join('\n')), 'CHECKING');
    assert.match(await page.locator('#moneyImportReview').innerText(),/1 invalid or unsupported rows skipped/);
    assert.match(await page.locator('[data-import-movement]').innerText(),/Checking -\$20\.00 · Savings \$0\.00/);
    assert.equal((await getRows()).filter(r=>r.account==='CHECKING').length,0);
    await confirm(1,false);
    await page.waitForTimeout(600);
    assert.equal(await page.locator('#reconcileTargetBalance').count(),0);
    await page.getByRole('button',{name:'Reconcile Checking'}).click();
    assert.equal(await page.locator('#reconcileTargetBalance').count(),1);
    assert.deepEqual(errs,[]);
    console.log('CSV identity browser checks passed: bank IDs, overlapping balances, exact repeats, default-skip/opt-in ambiguous rows, stable statement order, cross-file batch, zero balances, and cancellation.');
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
