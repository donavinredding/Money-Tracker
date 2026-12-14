const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const b=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox']});
 try{for(const width of [320,390,1440]){
  const p=await b.newPage({viewport:{width,height:900},hasTouch:width<700});p.setDefaultTimeout(8000);
  const errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(/Tab render error/.test(m.text()))errors.push(m.text());});
  await p.goto(process.env.MONEY_TRACKER_URL||'http://127.0.0.1:8765/');
  await p.locator('#tabStrip [data-tab=forecaster]').click();
  const panel=p.locator('#moneyPlanner');
  const add=()=>panel.getByRole('button',{name:'+ Scenario',exact:true}).click();
  assert.equal(await panel.getByRole('button',{name:'+ Scenario',exact:true}).count(),1);
  assert.equal(await panel.getByRole('button',{name:/Try a plan|Add monthly scenario/}).count(),0);
  await add();
  await panel.locator('[name=kind]').selectOption('classic-bill');
  await panel.getByRole('button',{name:'Continue',exact:true}).click();
  assert.equal(await p.locator('#scenarioTypeInput').inputValue(),'bill');
  await p.locator('#modalContainer').getByRole('button',{name:'Close',exact:true}).click();
  await panel.getByRole('button',{name:'Try sample',exact:true}).click();
  await panel.locator('[data-explore-section] > summary').click();
  const slider=panel.getByRole('slider',{name:'Inspect forecast date',exact:true});
  await slider.focus();await slider.press('ArrowRight');
  assert.match(await panel.locator('.mp-timeline-readout').innerText(),/Apr 7, 2027/);
  assert.match(await panel.locator('.mp-day-summary').innerText(),/Apr 7, 2027/);
  await panel.getByRole('button',{name:'Jump to lowest',exact:true}).click();
  assert.match(await panel.locator('.mp-timeline-readout').innerText(),/Apr 9, 2027[\s\S]*Low: \$40\.00/);
  await panel.getByRole('button',{name:'Next activity',exact:true}).click();
  assert.match(await panel.locator('.mp-day-summary').innerText(),/Apr 12, 2027[\s\S]*Opening[\s\S]*Closing[\s\S]*Balance after/);

  // Test real pointer movement over the plot, not just firing input events.
  const svg=panel.locator('.mp-graph-card .mp-plot svg');
  await svg.scrollIntoViewIfNeeded();
  const geo=await svg.evaluate(el=>{
    const m=el.getScreenCTM();const point=(x,y)=>new DOMPoint(x,y).matrixTransform(m);
    const a=point(56,100),b=point(el.viewBox.baseVal.width-24,100);
    return {x:a.x,y:a.y,end:b.x};
  });
  if(width<700){
    const cdp=await p.context().newCDPSession(p);
    await cdp.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:geo.x,y:geo.y}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:geo.end,y:geo.y}]});
    await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    await cdp.detach();
  }else{
    await p.mouse.move(geo.x,geo.y);await p.mouse.down();await p.mouse.move(geo.end,geo.y,{steps:8});await p.mouse.up();
  }
  assert.match(await panel.locator('.mp-day-summary').innerText(),/May 5, 2027/);

  const setDate=async date=>{const input=panel.locator('[name=jumpDate]');await input.fill(date);await input.press('Tab');};
  const rows=[
    ['Every 2 days','monthly','days',2,'2027-04-06','2027-04-10','2027-04-08','2027-04-12'],
    ['Every 2 weeks','income','weeks',2,'2027-04-06','2027-05-20','2027-05-04','2027-05-11'],
    ['Every 2 months','monthly','months',2,'2027-08-31','2028-04-30','2028-02-29','2028-03-01'],
    ['Every 2 years','monthly','years',2,'2027-04-06','','2029-04-06','2028-04-06']
  ];
  await panel.locator('[name=rangeCount]').fill('3');
  await panel.locator('[name=rangeUnit]').selectOption('years');
  await panel.getByRole('button',{name:'Apply range',exact:true}).click();
  for(const [name,type,unit,step,start,end,yes,no] of rows){
    await add();
    await panel.locator('[name=name]').fill(name);
    await panel.locator('[name=kind]').selectOption(type);
    await panel.locator('[name=date]').fill(start);
    await panel.locator('[name=amount]').fill('15');
    await panel.locator('[name=repeatEvery]').fill(String(step));
    await panel.locator('[name=repeatUnit]').selectOption(unit);
    if(end)await panel.locator('[name=repeatUntil]').fill(end);
    await panel.getByRole('button',{name:'Save sample plan',exact:true}).click();
    await setDate(yes);
    assert.match(await panel.locator('.mp-day-summary').innerText(),new RegExp(name+' · '+(type==='income'?'':'-')+'\\$15\\.00'));
    await setDate(no);
    assert.doesNotMatch(await panel.locator('.mp-day-summary').innerText(),new RegExp(name+' · '));
  }
  await panel.getByRole('button',{name:'Use my profile',exact:true}).click();
  assert.equal(await p.evaluate(()=>app.state.planningScenarios?.length||0),0);
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  assert.deepEqual(errors,[]);
  console.log(width+'px: '+(width<700?'touch':'mouse')+' scrubbing, keyboard slider, movement ledger, single entry, day/week/month/year recurrence and end dates');
  await p.close();
 }}finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
