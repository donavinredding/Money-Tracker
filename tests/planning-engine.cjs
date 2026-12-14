const test = require('node:test');
const assert = require('node:assert/strict');
const plan = require('../planning-engine.js');
const cash = (date,cents,kind=cents>0?'income':'expense', extra={})=>({date,cents,kind,certainty:'estimated',...extra});
const startDate='2026-04-06',endDate='2026-04-14';
const events=[cash('2026-04-07',-28000),cash('2026-04-12',-10000),cash('2026-04-12',70000)];
const setup={startDate,endDate,events,openingCents:62000,bufferCents:30000};

test('opening, intraday risk, closing and affordability match exact cents',()=>{
  const baseline=plan.simulate(setup);
  assert.equal(baseline.lowCents,24000);
  assert.equal(baseline.lowDate,'2026-04-12');
  assert.equal(baseline.endCents,94000);
  assert.equal(baseline.belowBufferCents,6000);
  assert.equal(plan.earliestDate({...setup,purchaseCents:30000}), '2026-04-13');
  assert.equal(plan.earliestDate({...setup,purchaseCents:30000,afterIncome:true}),'2026-04-12');
  const buy=plan.simulate({...setup,scenarioEvents:[cash(startDate,-30000,'purchase')]});
  assert.deepEqual(buy.negativeDates,['2026-04-12']);
  assert.equal(buy.lowCents,-6000);
});

test('posted deposits precede charges; tag permits payment after estimated income',()=>{
  const settings={startDate,endDate:startDate,openingCents:200,bufferCents:0};
  const incoming=cash(startDate,1000);
  const outgoing=cash(startDate,-800);
  assert.equal(plan.simulate({...settings,events:[incoming,outgoing]}).lowCents,-600);
  assert.equal(plan.simulate({...settings,events:[{...incoming,certainty:'posted'},outgoing]}).lowCents,200);
  assert.equal(plan.simulate({...settings,events:[incoming,{...outgoing,afterIncome:true}]}).lowCents,200);
});

test('day/week/month retain intraday low and exclude transfer from income',()=>{
  const sim=plan.simulate({...setup,events:[...events,cash('2026-04-13',10000,'transfer')]});
  const [week1,week2]=plan.group(sim,'week');
  assert.equal(week1.lowCents,24000);
  assert.equal(week1.endDate,'2026-04-12');
  assert.equal(week2.startDate,'2026-04-13');
  assert.equal(week2.transferCents,10000);
  assert.equal(week2.incomeCents,0);
  assert.equal(week2.inCents,10000);
  assert.equal(plan.group(sim,'month')[0].lowDate,'2026-04-12');
  assert.equal(plan.group(sim,'day').length,9);
});

test('checking adapter counts pending once, ignores posted and other accounts, handles stale dates',()=>{
  const item=(id,date,amount,status='estimated',extra={})=>({id,date,amount,status,account:'CHECKING',description:'Test '+id,...extra});
  const pending=item('id1','2026-04-05',-12,'pending');
  const matching=item('id2','2026-04-09',-55,'pending',{description:'Bill'});
  const state={pendingItems:[pending,matching],transactions:[
    item('posted',startDate,-15,'POSTED'),
    item('other',startDate,-82,'estimated',{account:'SAVINGS'}),
    item('old','2026-04-05',100),
    item('expired','2026-04-08',-10,'estimated',{ruleConfig:{endType:'until',endVal:'2026-04-07'}}),
    item('transfer','2026-04-07',-20,'estimated',{category:'Transfers'}),
    item('bill','2026-04-09',-55,'estimated',{description:'Bill'}),
    pending,
  ]};
  const adapted=plan.buildEvents(state,setup);
  assert.deepEqual(adapted.map(e=>[e.date,e.cents,e.kind,e.source]),[
    [startDate,-1200,'expense','pending'],['2026-04-07',-2000,'transfer','recurring'],['2026-04-09',-5500,'expense','pending'],
  ]);
  assert.equal(plan.buildEvents(state,{...setup,pendingAlreadyIncluded:true}).length,1);
});

test('fallback recurrence honors month-end, count, overrides, and skipped date',()=>{
  const state={transactions:[{id:'group',groupId:'rent',account:'CHECKING',date:'2028-01-31',amount:-5,status:'estimated',isTemplate:true,ruleConfig:{
    startDate:'2028-01-31',freq:'months',interval:1,endType:'count',endVal:'4',baseAmount:-20,
    skippedDates:['2028-03-31'],amountOverrides:{'2028-02-29':-40},
  }}]};
  const rows=plan.buildEvents(state,{startDate:'2028-01-30',endDate:'2028-06-01'});
  assert.deepEqual(rows.map(x=>[x.date,x.cents]),[['2028-01-31',-2000],['2028-02-29',-4000],['2028-04-30',-2000]]);
});

test('rejects malformed ranges, handles invalid optional events and empty scenario',()=>{
  assert.throws(()=>plan.simulate({...setup,startDate:'2026-02-30'}),RangeError);
  assert.throws(()=>plan.simulate({...setup,openingCents:1.1}), RangeError);
  assert.equal(plan.simulate({...setup,scenarioEvents:[null,{date:startDate,cents:1.1}]}).skippedEvents,2);
  assert.equal(plan.earliestDate({...setup,purchaseCents:9999999999}),null);
});
