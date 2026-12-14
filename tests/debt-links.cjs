'use strict';
const assert=require('node:assert/strict');
const M=require('../debt-links.js');
const loan={id:'loan',name:'Example Auto',balance:1800,rate:5,minPayment:240};
const mortgage={id:'home',name:'Example Home',balance:20000,rate:4,minPayment:540,escrow:140};
const card={id:'card',name:'Example Store / Example Bank',regularBalance:150,promo:{balance:400,expires:'2027-12-31'}};
const date='2026-12-20';
function recurring(id,name,overrides={}){
 return {id:id+'_0',groupId:id,account:'CHECKING',status:'estimated',category:'Bills and Utilities',
   isTemplate:true,description:name,amount:-75,date,ruleConfig:{startDate:date,freq:'months',interval:1,endType:'forever'},...overrides};
}
const store=recurring('retail','Example Store Payment');
const cash=recurring('cash','Weekly Cash',{ruleConfig:{freq:'weeks',interval:1}});
const house=recurring('mort','Example Home',{amount:-540});
const move=recurring('vault-move','Transfer Out',{category:'Transfers'});
const savings=recurring('other-account','Savings Drain',{account:'SAVINGS'});
const model=(transactions,links=[])=>M.model({loans:[loan,mortgage],creditCards:[card],transactions,planningLoanLinks:links});
const demo=model([store,house,cash,move,savings]);
assert.deepEqual([...demo.byBill.keys()],['mort','retail']);
assert.deepEqual([...demo.byDebt.keys()],['loan','home','card']);
assert.equal(M.suggestions(demo).debtToBill.get('card'),'retail');
assert.equal(M.suggestions(demo).billToDebt.get('retail'),'card');
assert.equal(M.suggestions(model([store,recurring('second','Example Store Bill')])).debtToBill.get('card'),undefined);
assert.equal(M.suggestions(model([store],[{loanId:'loan',groupId:'retail'}])).billToDebt.get('retail'),undefined);
assert.equal(model([cash],[{loanId:'card',groupId:'cash'}]).active.length,0);
assert.equal(model([store],[{loanId:'not-saved',groupId:'retail'}]).active.length,0);
assert.equal(model([store],[{loanId:'card',groupId:'retail'},{loanId:'loan',groupId:'retail'}]).active.length,1);
console.log('Unit: live account lists, unique name matching, eligible schedules, duplicate claims and stale links.');
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox']});
 try{
  for(const width of [320,390,1440]){
   const p=await b.newPage({viewport:{width,height:920},hasTouch:width<769});p.setDefaultTimeout(8000);
   await p.clock.install({time:new Date('2026-12-15T18:00:00Z')});
   const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',msg=>{if(/Tab render error/.test(msg.text()))errors.push(msg.text());});
   await p.goto(process.env.MONEY_TRACKER_URL||'http://127.0.0.1:8765/');
   await p.evaluate(({loan,mortgage,card,store,house,cash,move,savings})=>{
     app.state.accounts.CHECKING.verifiedBalance=2000;
     app.state.loans=[loan,mortgage].map(l=>({...l,initialBalance:l.balance}));
     app.state.creditCards=[card];app.state.transactions=[store,house,cash,move,savings];
   },{loan,mortgage,card,store,house,cash,move,savings});
   const forecast=()=>p.locator('#tabStrip [data-tab=forecaster]').click();
   const planner=p.locator('#moneyPlanner');
   const links=planner.locator('details').filter({has:p.getByText('Link car or card payments',{exact:true})});
   await forecast();
   await links.locator('summary').click();
   const selectDebt=links.locator('[name=linkedLoan]'), selectBill=links.locator('[name=linkedBill]');
   assert.deepEqual(await selectDebt.locator('option').allTextContents(),['Choose a saved debt','Example Auto','Example Home (escrow)','Example Store / Example Bank (credit card)']);
   assert.deepEqual(await selectBill.locator('option').allTextContents(),['Choose a scheduled bill','Example Home','Example Store Payment']);
   await selectBill.selectOption('retail');
   assert.equal(await selectDebt.inputValue(),'card');
   assert.match(await links.getByRole('status').innerText(),/Name match suggested/);
   assert.equal(await p.evaluate(()=>app.state.planningLoanLinks?.length||0),0);
   await links.getByRole('button',{name:'Link payment',exact:true}).click();
   assert.match(await links.innerText(),/Example Store \/ Example Bank → Example Store Payment/);
   assert.equal(await planner.locator('[data-payoff-mark="card"]').count(),0);
   await selectDebt.selectOption('loan');
   await selectBill.selectOption('retail');
   await links.getByRole('button',{name:'Link payment',exact:true}).click();
   assert.match(await links.getByRole('status').innerText(),/already linked/);
   await selectDebt.selectOption('home');
   await selectBill.selectOption('mort');
   await links.getByRole('button',{name:'Link payment',exact:true}).click();
   await planner.getByText('Calendar',{exact:true}).click();
   await planner.locator('[data-forecast-day="'+date+'"]').click();
   const day=planner.locator('.mp-day-summary');
   const lines=await day.innerText();
   assert.equal((lines.match(/Example Store Payment/g)||[]).length,1);
   assert.match(lines,/Example Store Payment · -\$75\.00/);
   assert.match(lines,/Example Home · -\$540\.00/);
   assert.doesNotMatch(lines,/final payment/);
   await planner.getByText('Forecast settings & starting balances',{exact:true}).click();
   await planner.getByRole('checkbox',{name:'Include debt payments'}).uncheck();
   assert.doesNotMatch(await day.innerText(),/Example Store Payment|Example Home/);
   await planner.getByRole('checkbox',{name:'Include debt payments'}).check();
   assert.match(await day.innerText(),/Example Store Payment/);
   await p.locator('#tabStrip [data-tab=calendar]').click();
   await p.evaluate(()=>app.openEditRecurringModal({dataset:{groupId:'retail'}}));
   const rec=p.locator('#modalContainer');
   assert.equal(await rec.locator('#recLinkedLoan').inputValue(),'card');
   await rec.getByRole('button',{name:'Save Changes',exact:true}).click();
   assert.equal(await p.evaluate(()=>app.state.planningLoanLinks.find(l=>l.groupId==='retail').loanId),'card');
   if(await rec.getByRole('button',{name:'Close',exact:true}).count()) await rec.getByRole('button',{name:'Close',exact:true}).click();
   await forecast();
   await links.locator('summary').click();
   assert.match(await links.innerText(),/Example Store \/ Example Bank → Example Store Payment/);
   const group=()=>p.evaluate(()=>app.state.transactions.filter(t=>t.groupId==='retail'));
   const beforeUnlink=await group();
   assert.ok(beforeUnlink.length>0);
   await links.getByRole('button',{name:'Unlink Example Store / Example Bank',exact:true}).click();
   assert.equal(await p.evaluate(()=>app.state.planningLoanLinks.some(l=>l.groupId==='retail')),false);
   assert.deepEqual(await group(),beforeUnlink);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   assert.deepEqual(errors,[]);await p.close();
   console.log(width+'px: discover loan, escrow, card; suggest without saving; link once; keep full payment; Calendar edit; debt toggle and unlink.');
  }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
