const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.MONEY_TRACKER_URL||'http://127.0.0.1:8765/';
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox']});
 try{for(const w of [320,390,1440]){
  const p=await b.newPage({viewport:{width:w,height:900}});
  const errors=[];p.on('pageerror',x=>errors.push(x.message));p.on('console',m=>{if(/Tab render error/.test(m.text()))errors.push(m.text());});
  await p.goto(url);
  const dates=await p.evaluate(()=>{
    const now=MoneyPlan.localDate(), d=MoneyPlan.addDays(now,2), next=MoneyPlan.addDays(now,3);
    app.state.accounts.CHECKING.verifiedBalance=1000;
    app.state.transactions=[
      {id:'income_1',groupId:'income',account:'CHECKING',category:'Income',flow:'Income',status:'estimated',description:'Paycheck',amount:500,date:d},
      {id:'bill_1',groupId:'bill',account:'CHECKING',category:'Bills and Utilities',status:'estimated',description:'Internet',amount:-100,date:d},
      {id:'other_1',groupId:'other',account:'SAVINGS',category:'Income',flow:'Income',status:'estimated',description:'Savings income',amount:80,date:d}
    ];
    app.state.loans=[{id:'loan-test',name:'Loan test',balance:1200,rate:0,term:12,termUnit:'months'}];
    app.state.scenarios=[
      {id:'raise',name:'Raise',type:'paycheck',active:true,amount:700,groupId:'income'},
      {id:'reduce',name:'Cheaper Internet',type:'bill',active:true,amount:80,groupId:'bill'},
      {id:'freelance',name:'Weekend sales',type:'recurring',active:true,amount:50,frequency:{interval:1,freq:'weeks'},forecastStart:d},
      {id:'legacy',name:'Old estimate',type:'custom',active:true,amount:25,frequency:null},
      {id:'loan',name:'New loan',type:'loan',active:false,loanId:'loan-test',loanOverrides:{balance:1200,rate:0,term:12,termUnit:'months'}},
      {id:'dup',name:'Duplicate raise',type:'paycheck',active:true,amount:1500,groupId:'income'}
    ];
    app.state.planningScenarios=[{id:'test-buy',name:'Desk',kind:'purchase',date:d,cents:12000}];
    return {d,next};
  });
  await p.locator('#tabStrip [data-tab=forecaster]').click();
  const planner=p.locator('#moneyPlanner');
  const box=n=>planner.getByRole('checkbox',{name:n,exact:true});
  await planner.locator('[data-calendar-section] > summary').click();
  const at=n=>planner.locator('[data-forecast-day="'+n+'"]').click();
  const day=()=>planner.locator('.mp-day-summary').innerText();
  const path=()=>planner.locator('.mp-graph-card path.mp-series-plan').getAttribute('d');
  await at(dates.d);
  assert.match(await day(),/Paycheck \(Raise\) · \$700\.00/);
  assert.match(await day(),/Internet \(Cheaper Internet\) · -\$80\.00/);
  assert.match(await day(),/Weekend sales · \$50\.00/);
  assert.doesNotMatch(await day(),/Old estimate|Savings income|1,500/);
  await box('Desk').check();
  await at(dates.next);
  assert.match(await day(),/With selected scenarios: \$1,550\.00 lowest[\s\S]*Current forecast low: \$1,400\.00/);
  const combined=await path();
  await box('Old estimate').uncheck();
  assert.equal(await path(),combined);
  await box('Old estimate').check();
  await planner.getByRole('button',{name:'Edit Old estimate',exact:true}).click();
  await p.locator('#scenarioForecastStart').fill(dates.d);
  await p.locator('#modalContainer').getByRole('button',{name:'Save',exact:true}).click();
  await at(dates.next);
  assert.match(await day(),/\$1,575\.00 lowest/);
  await box('New loan').check();
  assert.match(await day(),/\$1,575\.00 lowest/);
  await planner.getByRole('button',{name:'Edit New loan',exact:true}).click();
  await p.locator('#scenarioForecastStart').fill(dates.d);
  await p.locator('#modalContainer').getByRole('button',{name:'Save',exact:true}).click();
  await at(dates.next);
  assert.match(await day(),/\$1,475\.00 lowest/);
  await box('Raise').uncheck();
  await at(dates.d);
  assert.match(await day(),/Paycheck \(Duplicate raise\) · \$1,500\.00/);
  assert.equal(await p.evaluate(()=>app.state.transactions[0].amount),500);
  assert.equal(await p.evaluate(()=>app.state.transactions.length),3);
  await box('Duplicate raise').uncheck();
  await at(dates.d);
  assert.match(await day(),/Paycheck · \$500\.00/);
  if (!await planner.locator('#monthlyForecaster').isVisible()) await planner.getByText('Plan settings & assumptions',{exact:true}).click();
  await planner.getByText('Legacy monthly estimates',{exact:true}).click();
  await planner.locator('#fcAvgIncome').fill('2000');
  await planner.locator('#fcAvgFixed').fill('1300');
  await planner.locator('#fcAvgVariable').fill('200');
  await p.waitForFunction(()=>document.getElementById('forecastOutputCards').innerText.includes('500')===false);
  assert.match(await planner.locator('#forecastOutputCards').innerText(),/NET MONTHLY SURPLUS/);
  await box('Weekend sales').uncheck();
  assert.equal(await planner.locator('#fcAvgIncome').inputValue(),'2000');
  assert.equal(await planner.locator('[data-mp-view]').count(),0);
  assert.equal(await p.locator('#forecasterChart').count(),0);
  await planner.getByRole('button',{name:'Try sample',exact:true}).click();
  assert.equal(await box('Old estimate').count(),0);
  assert.equal(await planner.locator('#monthlyForecaster').count(),0);
  await planner.getByRole('button',{name:'Use my profile',exact:true}).click();
  assert.equal(await box('Old estimate').count(),1);
  if(process.env.MP_SNAPDIR){await p.evaluate(()=>window.scrollTo(0,0));await p.screenshot({path:process.env.MP_SNAPDIR+'/unified-'+w+'.png'});}
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.deepEqual(errors,[]);
  console.log(w+'px: one Compare screen, existing and new scenarios combined, no doubled paycheck, dated/undated classic items, monthly calculator & sample isolation');
  await p.close();
 }}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
