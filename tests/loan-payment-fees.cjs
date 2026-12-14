const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {linkedPayments}=require('../payoff-forecast.js');
const url=process.env.MONEY_TRACKER_URL||'http://127.0.0.1:8765/';
const due=['2027-01-09','2027-02-09','2027-03-09'].map(date=>({date,source:'recurring',groupId:'bike',cents:-17225}));
const loan={id:'loan',balance:200,rate:0,name:'Bike',paymentFee:2.25};
const links=[{groupId:'bike',loanId:'loan'}];
const estimate=linkedPayments(due,[],[loan],links,'2027-01-01');
assert.deepEqual(estimate.events.map(x=>x.cents),[-17225,-3225]);
assert.equal(estimate.results[0].interestCents,0);
assert.equal(estimate.milestones[0].cents,3225);
const extra={date:'2027-02-01',loanId:'loan',cents:-50_00};
const earlier=linkedPayments(due,[extra],[loan],links,'2027-01-01');
assert.deepEqual(earlier.events.map(x=>x.cents),[-17225]);
assert.equal(earlier.extras[0].cents,-3000);
const bad=linkedPayments([{...due[0],cents:-225}],[],[loan],links,'2027-01-01');
assert.match(bad.results[0].error,/larger/);
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox']});
 try{for(const width of [320,390,1440]){
  const page=await browser.newPage({viewport:{width,height:880}});
  await page.clock.setFixedTime(new Date('2026-12-14T18:00:00Z'));
  await page.goto(url);
  const errors=[];page.on('pageerror',e=>errors.push(e.message));
  const modal=page.locator('#modalContainer .modal');
  const navigate=async name=>{
   if(name==='debts'){
     await page.locator('#tabStrip [data-tab=checking]').click();
     return page.locator('#accountStrip [data-tab=debts]').click();
   }
   await page.locator('#tabStrip [data-tab="'+name+'"]').click();
  };
  await page.evaluate(()=>{
   app.state.loans=[{id:'bike-loan',name:'Example bike',rate:16,term:72,termUnit:'months',minPayment:170,escrow:0,currentPayment:170,
    initialBalance:3500,balance:3500,balanceAsOf:'2026-12-14',paymentFilter:['Example Vehicle Payment']}];
   app.state.transactions=[{id:'bike-bill_template',groupId:'bike-bill',isTemplate:true,account:'CHECKING',category:'Bills and Utilities',
     description:'Example Vehicle Payment',amount:-172.25,date:'2027-01-09',status:'estimated',ruleConfig:{freq:'months',interval:1,
     endType:'count',endVal:12,reminderDays:0}}];
   app.expandRecurringTemplates();
  });
  await navigate('debts');
  await page.locator('[data-action=openEditLoanModal]').click();
  const input=modal.getByLabel('Fee included in each payment ($)',{exact:true});
  await input.fill('2.25');
  assert.equal(await modal.locator('#loanTotalDisplay').innerText(),'$172.25');
  assert.match(await modal.locator('#loanCurrentDebit').innerText(),/\$172\.25/);
  await modal.getByRole('button',{name:'Save',exact:true}).click();
  assert.equal(await page.locator('#simExtraPayment').count(),0);
  assert.equal(await page.evaluate(()=>app.getLoanPI(app.state.loans[0])),170);
  await navigate('calendar');
  await page.getByRole('button',{name:'Manage recurring'}).click();
  await modal.locator('[data-action=openEditRecurringModal]').click();
  await modal.getByText('Loan payment breakdown',{exact:true}).click();
  await modal.locator('#recLinkedLoan').selectOption('bike-loan');
  const summary=await modal.locator('#recLoanAmounts').innerText();
  assert.match(summary,/\$172\.25 from Checking · \$2\.25 fee · \$170\.00 toward principal and interest/);
  await modal.getByRole('button',{name:'Save Changes'}).click();
  await page.reload();
  assert.deepEqual(await page.evaluate(()=>[app.state.loans[0].paymentFee,app.state.transactions[0].amount,app.state.planningLoanLinks[0].loanId]),[2.25,-172.25,'bike-loan']);
  const importer=page.getByRole('button',{name:'Import CSV'});
  if(!await importer.isVisible())await page.locator('.money-manage-disclosure summary').click();
  await importer.click();
  await page.locator('#csvInput').setInputFiles({name:'example.csv',mimeType:'text/csv',
   buffer:Buffer.from('Date,Description,Amount,Balance,Transaction ID\n2027-01-09,Example Vehicle Payment,-172.25,827.75,example-123')});
  await page.locator('#commitImportBtn').click();
  await page.getByRole('button',{name:'Import 1 selected'}).click();
  await page.getByRole('heading',{name:'Statement imported'}).waitFor();
  assert.deepEqual(await page.evaluate(()=>[app.state.loans[0].balance,app.state.transactions.find(t=>t.bankImportId==='example-123').amount]),[3376.67,-172.25]);
  assert.deepEqual(errors,[]);
  console.log(width+'px: separate fee, fixed amount credited, payoff UI consolidated, linked gross recurring debit, and matching CSV');
  await page.close();
 }}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
