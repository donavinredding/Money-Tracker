const assert=require('node:assert/strict');
const {compare}=require('../snowball.js');
const card={id:'new-card',label:'Test Retail',balanceCents:40000,apr:0,requiredCents:5000,
 card:{dueDate:'2027-01-03',promoCents:30000,shareCents:0,expires:'2027-03-03'}};
const before=JSON.stringify(card);
let m=compare([card],15000,60,'2027-01');
assert.equal(m.snowball.paidIn,2);
assert.equal(m.snowball.accounts[0].promoPaid,2);
assert.equal(m.base.stop.remaining,30000);
assert.equal(m.base.paidIn,null);
assert.equal(compare([card],10000,60,'2027-01').snowball.stop.remaining,10000);
assert.equal(compare([card],15000,60,'2027-03').snowball.months.length,1);
const split={...card,card:{...card.card,shareCents:7000,expires:'2027-03-04'}};
m=compare([split],10000,60,'2027-01');
assert.equal(m.snowball.paidIn,3);
m=compare([{...card,apr:12}],15000,60,'2027-01');
assert.equal(m.snowball.months[1].payments[0].interest,100); // regular bucket only
assert.equal(m.snowball.stop.remaining,100);
const loan={id:'loan',label:'Loan',balanceCents:50000,apr:0,requiredCents:10000};
m=compare([{...card,card:{...card.card,dueDate:'2027-02-03'}},loan],10000,60,'2027-01');
assert.equal(m.snowball.months[1].payments[0].total,20000); // card minimum not freed early
m=compare([{...card,balanceCents:18000,card:{...card.card,promoCents:15000}},loan],15000,60,'2027-01');
assert.deepEqual(m.snowball.months[1].payments.map(p=>p.total),[18000,12000]);
assert.equal(m.snowball.months[2].payments[0].total,30000);
assert.equal(JSON.stringify(card),before);
console.log('Promo model: deadline, same-day exclusion, split, regular interest, later due date and minimum rollover.');
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox']});
 try{for(const width of [320,390,844,1440]){
   const p=await b.newPage({viewport:{width,height:920},hasTouch:width<769});
   p.setDefaultTimeout(8000);
   const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(/Tab render error/.test(m.text()))errors.push(m.text());});
   await p.clock.install({time:new Date('2026-12-15T18:00:00Z')});
   await p.goto(process.env.MONEY_TRACKER_URL||'http://127.0.0.1:8765/');
   await p.evaluate(()=>{
     app.state.creditCards=[{id:'new-card',name:'Test Retail',regularBalance:100,apr:0,minimumPayment:50,asOf:'2026-12-10',dueDate:'2027-01-03',promo:{balance:300,expires:'2027-03-03'}}];
   });
   await p.locator('#tabStrip [data-tab=forecaster]').click();
   const planner=p.locator('#moneyPlanner'), snow=planner.locator('.mp-snowball');
   await snow.locator('summary').click();
   assert.equal(await snow.getByRole('checkbox',{name:'Test Retail',exact:true}).isChecked(),true);
   await snow.getByLabel('Extra per month ($)',{exact:true}).fill('100');
   await snow.getByRole('button',{name:'Update snowball'}).click();
   assert.match(await snow.innerText(),/Estimate stops at a promo deadline/);
   assert.match(await snow.innerText(),/Snowball: Test Retail has \$100\.00 in promo balance/);
   assert.match(await snow.innerText(),/Minimums only: Test Retail has \$300\.00 in promo balance/);
   await snow.getByLabel('Extra per month ($)',{exact:true}).fill('150');
   await snow.getByRole('button',{name:'Update snowball'}).click();
   assert.match(await snow.innerText(),/Debt-free in 2 months/);
   const dot=snow.getByRole('button',{name:/Test Retail paid off/});
   await dot.press('Enter');
   assert.match(await snow.locator('.mp-snow-inspect').innerText(),/Paid off: Test Retail/);
   await planner.getByRole('button',{name:'+ Scenario',exact:true}).click();
   await planner.locator('[name=kind]').selectOption('debt');
   await planner.locator('[name=primarySource]').selectOption('new-card');
   assert.equal(await planner.locator('[name=primaryBalance]').isVisible(),false);
   await planner.locator('[name=name]').fill('Card extra');
   await planner.locator('[name=amount]').fill('25');
   await planner.locator('[name=frequency]').selectOption('once');
   await planner.getByRole('button',{name:'Preview without saving',exact:true}).click();
   assert.match(await planner.locator('.mp-outlook').innerText(),/\$25\.00 lower/);
   assert.equal(await p.evaluate(()=>app.state.planningScenarios?.length||0),0);
   await planner.getByRole('button',{name:'Discard preview',exact:true}).click();
   await planner.getByRole('button',{name:'Try sample',exact:true}).click();
   await planner.getByRole('button',{name:'+ Scenario',exact:true}).click();
   await planner.locator('[name=kind]').selectOption('debt');
   assert.doesNotMatch(await planner.locator('[name=primarySource]').textContent(),/Test Retail/);
   assert.equal(await p.evaluate(()=>app.state.creditCards[0].regularBalance),100);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   assert.deepEqual(errors,[]);await p.close();
   console.log(width+'px: card selection, promo warnings, clickable dot, cash-only extra preview and isolated sample.');
 }}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
