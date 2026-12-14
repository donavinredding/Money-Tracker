const assert=require('node:assert/strict');
const {compare}=require('../snowball.js');
const {chromium}=require('playwright');
const debts=[
 {id:'first',label:'Car One',balanceCents:100000,requiredCents:30000,apr:0},
 {id:'second',label:'Car Two',balanceCents:200000,requiredCents:20000,apr:0}
];
const initial=JSON.stringify(debts);
const {base,snowball,budget}=compare(debts,20000);
assert.equal(budget,70000);
assert.equal(base.paidIn,10);
assert.equal(snowball.paidIn,5);
assert.deepEqual(snowball.accounts.map(d=>d.monthPaid),[2,5]);
assert.equal(snowball.months[3].payments[0].total,70000);
assert.equal(snowball.months[5].payments[0].total,20000);
assert.equal(compare([...debts].reverse(),20000).snowball.accounts.find(d=>d.id==='first').monthPaid,4);
assert.equal(compare(debts,0).snowball.months[5].payments[0].total,50000);
const partial=compare([{...debts[0],balanceCents:31000},debts[1]],20000);
assert.deepEqual(partial.snowball.months[1].payments.map(p=>p.total),[31000,39000]);
assert.equal(compare([{...debts[0],apr:12,requiredCents:500}],0,24).base.paidIn,null);
const interest=compare([{...debts[0],apr:12},debts[1]],20000);
assert.equal(interest.snowball.months[1].payments[0].interest,1000);
assert.ok(interest.snowball.interestTotal<interest.base.interestTotal);
assert.equal(JSON.stringify(debts),initial);
assert.throws(()=>compare([debts[0],debts[0]],100));
console.log('Model: strict budget, same-month partial rollover, min vs snowball, order, interest, caps, no input mutation');
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox']});
 try{for(const width of [320,390,1440]){
   const p=await b.newPage({viewport:{width,height:920},hasTouch:width<769});p.setDefaultTimeout(8000);
   const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(/Tab render error/.test(m.text()))errors.push(m.text());});
   await p.goto(process.env.MONEY_TRACKER_URL||'http://127.0.0.1:8765/');
   await p.evaluate(()=>{
     app.state.loans=[
       {id:'first',name:'Car One',balance:1000,initialBalance:1000,rate:0,minPayment:300,escrow:0},
       {id:'second',name:'Car Two',balance:2000,initialBalance:2000,rate:0,minPayment:220,escrow:20},
       {id:'third',name:'Home',balance:50000,initialBalance:50000,rate:5,minPayment:600,escrow:100}
     ];
   });
   await p.locator('#tabStrip [data-tab=forecaster]').click();
   const scope=p.locator('.mp-snowball');
   assert.equal(await scope.evaluate(el=>el.open),false);
   await scope.locator('summary').click();
   const result=scope.locator('.mp-snow-result');
   assert.equal(await scope.getByRole('checkbox',{name:'Home',exact:true}).isChecked(),false);
   assert.match(await result.innerText(),/Debt-free in 5 months[\s\S]*\$700\.00 total monthly debt budget/);
   assert.match(await result.innerText(),/Car One · .*\(2 months\)[\s\S]*\$300\.00\/mo freed[\s\S]*\$700\.00 to Car Two next month/);
   assert.equal(await scope.locator('svg circle').count(),2);
   const one=scope.getByRole('button',{name:/Car One paid off/});
   const two=scope.getByRole('button',{name:/Car Two paid off/});
   const slider=scope.getByRole('slider',{name:'Inspect a payoff month'});
   if(width<769){
     await one.scrollIntoViewIfNeeded();
     const box=await one.boundingBox();
     // A finger can land just outside the small visible ring.
     await p.touchscreen.tap(box.x+box.width/2,box.y+box.height/2+13);
   }else await one.click();
   assert.equal(await slider.inputValue(),'2');
   assert.equal(await one.getAttribute('aria-pressed'),'true');
   assert.match(await scope.locator('.mp-snow-inspect p').innerText(),/Paid off: Car One/);
   await two.press('Enter');
   assert.equal(await slider.inputValue(),'5');
   assert.equal(await two.getAttribute('aria-pressed'),'true');
   assert.match(await scope.locator('.mp-snow-inspect p').innerText(),/Paid off: Car Two/);
   await one.press('Space');
   assert.equal(await slider.inputValue(),'2');
   await slider.press('ArrowRight');
   assert.match(await scope.locator('.mp-snow-inspect p').innerText(),/Extra to Car Two \$500\.00/);
   await scope.getByRole('button',{name:'Move Car Two earlier'}).click();
   assert.match(await result.innerText(),/Car One · .*\(4 months\)/);
   await scope.getByRole('checkbox',{name:'Home',exact:true}).check();
   assert.match(await result.innerText(),/Home ·/);
   await scope.getByRole('checkbox',{name:'Home',exact:true}).uncheck();
   await scope.getByLabel('Extra per month ($)',{exact:true}).fill('0');
   await scope.getByRole('button',{name:'Update snowball'}).click();
   assert.match(await result.innerText(),/\$500\.00 total monthly debt budget/);
   assert.equal(await p.evaluate(()=>app.state.transactions.length),0);
   assert.equal(await p.evaluate(()=>app.state.loans[0].balance),1000);
   assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
   assert.deepEqual(errors,[]);
   console.log(width+'px: $200 modeled, rollover visible, move priority, choose debts, adjust extra, Checking untouched');
   await p.close();
 }}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
