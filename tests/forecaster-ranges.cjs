const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const E=require('../planning-engine.js');

// Extending a known rule preserves its explicit end, skipped dates and amount overrides.
const state={transactions:[{id:'p_0',groupId:'p',account:'CHECKING',status:'estimated',description:'Paycheck',category:'Income',date:'2026-12-14',amount:100,ruleConfig:{startDate:'2026-12-14',freq:'months',interval:1,endType:'count',endVal:5,baseAmount:100,skippedDates:['2027-02-14'],amountOverrides:{'2027-03-14':125}}},
 {id:'paid',account:'CHECKING',status:'posted',description:'Paycheck',date:'2027-04-15',amount:99}]};
const opts={startDate:'2026-12-14',endDate:'2029-12-12'};
assert.deepEqual(E.buildEvents(state,opts).map(d=>d.date),['2026-12-14']);
const extended=E.buildEvents(state,{...opts,extendRecurring:true});
assert.deepEqual(extended.map(d=>[d.date,d.cents]),[['2026-12-14',10000],['2027-01-14',10000],['2027-03-14',12500]]);
assert.equal(E.group(E.simulate({...opts,openingCents:20000,events:extended}),'year').at(-1).closingCents,52500);

(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox']});
 try{for(const width of [320,390,1440]){
  const p=await b.newPage({viewport:{width,height:940}});
  p.setDefaultTimeout(9000);
  const issues=[];p.on('pageerror',e=>issues.push(e.message));p.on('console',m=>{if(/Tab render error/.test(m.text()))issues.push(m.text());});
  await p.goto(process.env.MONEY_TRACKER_URL||'http://127.0.0.1:8765/');
  const dates=await p.evaluate(()=>{
   const today=MoneyPlan.localDate(), d=MoneyPlan.addDays(today,2), next=MoneyPlan.addDays(today,3);
   app.state.accounts.CHECKING.verifiedBalance=1000;
   app.state.transactions=[
     {id:'mort_0',groupId:'mort',account:'CHECKING',status:'estimated',description:'US BANK HOME MTG',category:'Bills and Utilities',amount:-390,date:d,ruleConfig:{startDate:d,freq:'months',interval:1,endType:'forever',baseAmount:-390}},
     {id:'broadband_0',groupId:'broadband',account:'CHECKING',status:'estimated',description:'Home Internet',category:'Bills and Utilities',amount:-50,date:d},
     {id:'cc-pending',account:'CHECKING',status:'pending',description:'Credit card payment',amount:-100,date:d}
   ];
   app.state.planningScenarios=[{id:'extra-car',kind:'debt',name:'Extra toward car',date:d,cents:10000,frequency:'once'}];
   return {today,d,next};
  });
  await p.locator('#tabStrip [data-tab=forecaster]').click();
  const planner=p.locator('#moneyPlanner'), selectDate=d=>planner.locator('[data-forecast-day="'+d+'"]').click(), day=()=>planner.locator('.mp-day-summary').innerText();
  await planner.locator('[data-calendar-section] > summary').click();
  const master=planner.getByRole('checkbox',{name:'Include debt payments',exact:true});
  const car=planner.getByRole('checkbox',{name:'Extra toward car',exact:true});
  await car.check();
  await selectDate(dates.next);
  assert.match(await day(),/With selected scenarios: \$360\.00 lowest[\s\S]*Current forecast low: \$460\.00/);
  await planner.getByText('Forecast settings & starting balances',{exact:true}).click();
  await master.uncheck();
  assert.match(await day(),/Forecast without debt: \$850\.00 lowest/);
  assert.match(await planner.locator('.mp-outlook').innerText(),/pending payments are unchanged/);
  assert.equal(await car.isDisabled(),true);
  await selectDate(dates.d);
  assert.match(await day(),/Credit card payment · -\$100\.00/);
  assert.doesNotMatch(await day(),/US BANK HOME MTG/);
  await planner.getByText('Which scheduled bills count as debt?',{exact:true}).click();
  await planner.getByRole('checkbox',{name:'US BANK HOME MTG (suggested)',exact:true}).uncheck();
  await selectDate(dates.next);
  assert.match(await day(),/Forecast without debt: \$460\.00 lowest/);
  await planner.getByRole('checkbox',{name:'US BANK HOME MTG (suggested)',exact:true}).check();
  await master.check();
  assert.equal(await car.isChecked(),true);
  assert.match(await day(),/With selected scenarios: \$360\.00 lowest/);

  const range=planner.getByRole('form',{name:'Forecast range'});
  const length=range.getByLabel('Forecast length',{exact:true}), unit=range.getByLabel('Forecast unit',{exact:true}), apply=range.getByRole('button',{name:'Apply range',exact:true});
  const end=()=>planner.locator('[name=jumpDate]').getAttribute('max');
  const setRange=async (n,u)=>{await length.fill(String(n));await unit.selectOption(u);await apply.click();};
  const daysBetween=(a,b)=>(Date.parse(b)-Date.parse(a))/86400000;
  for(const [n,u,grain,expected] of [[9,'days','day',8],[5,'weeks','week',34],[8,'months','month'],[4,'years','year'],[10,'years','year'],[1,'days','day',0]]){
   await setRange(n,u);
   if(!(await planner.locator('[name=grain]').isVisible()))await planner.getByText('Show balance table',{exact:true}).click();
   assert.equal(await planner.locator('[name=grain]').inputValue(),grain);
   const last=await end();
   if(expected!==undefined)assert.equal(daysBetween(dates.today,last),expected);
   if(u==='months'){
    const start=new Date(dates.today+'T00:00:00Z'), target=new Date(Date.UTC(start.getUTCFullYear(),start.getUTCMonth()+n,1));
    const monthEnd=new Date(Date.UTC(target.getUTCFullYear(),target.getUTCMonth()+1,0)).getUTCDate();
    target.setUTCDate(Math.min(start.getUTCDate(),monthEnd)-1);
    assert.equal(last,target.toISOString().slice(0,10));
   }
   if(u==='years')assert.ok([365*n,365*n+1,365*n+2,365*n+3].includes(daysBetween(dates.today,last)+1));
   assert.match(await planner.locator('.mp-table').innerText(),/Low point/);
  }
  await planner.locator('[data-explore-section] > summary').click();
  assert.equal(await planner.getByRole('slider',{name:'Inspect forecast date'}).isDisabled(),true);
  assert.equal(await planner.getByRole('button',{name:'Day ›',exact:true}).isDisabled(),true);
  assert.equal(await planner.getByRole('button',{name:'Next activity',exact:true}).isDisabled(),true);
  await planner.locator('.mp-graph-card .mp-plot svg').click();
  for(const invalid of ['0','1.5','3661','']){
   await length.fill(invalid);
   await apply.click();
   assert.equal(await end(),dates.today);
   assert.equal(await length.evaluate(el=>el.validity.valid),false);
  }
  await setRange(2,'weeks');
  await p.locator('#tabStrip [data-tab=calendar]').click();
  await p.locator('#tabStrip [data-tab=forecaster]').click();
  assert.equal(await length.inputValue(),'2');
  assert.equal(await unit.inputValue(),'weeks');
  assert.equal(daysBetween(dates.today,await end()),13);
  assert.equal(await p.evaluate(()=>app.state.transactions.length),3);
  assert.equal(await p.evaluate(()=>app.state.transactions[0].amount),-390);
  if(process.env.MP_SNAPDIR){await p.evaluate(()=>window.scrollTo(0,0));await p.screenshot({path:process.env.MP_SNAPDIR+'/range-'+width+'.png'});}
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.deepEqual(issues,[]);
  console.log(width+'px: debt switch, pending payment retained, classification override, all custom units, range limits and one-day scrub');
  await p.close();
 }}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
