const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.MONEY_TRACKER_URL||'http://127.0.0.1:8765/';
const widths=[320,390,844,1440];
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox']});
 try{
 for(const width of widths){
  const page=await browser.newPage({viewport:{width,height:width===844?390:850}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url);
  await page.getByRole('button',{name:'Calendar',exact:true}).first().waitFor();
  const fixture=await page.evaluate(()=>{
   const at=new Date();at.setDate(at.getDate()+2);
   const date=[at.getFullYear(),String(at.getMonth()+1).padStart(2,'0'),String(at.getDate()).padStart(2,'0')].join('-');
   const shared={account:'CHECKING',date};
   app.state.transactions=[
    {...shared,id:'s-cal-income',description:'Stress planned pay',category:'Income',flow:'Income',amount:888.98,status:'estimated'},
    {...shared,id:'s-cal-bill',description:'Stress planned bill',category:'Bills and Utilities',flow:'Fixed Bill',amount:-39,status:'estimated'},
    {...shared,id:'s-cal-transfer',description:'Stress savings move',category:'Transfers',flow:'Internal Transfer',amount:-21,status:'estimated'},
    {...shared,id:'s-cal-post',description:'Stress posted pay',category:'Income',flow:'Income',amount:22,status:'POSTED'}
   ];
   app.state.pendingItems=[{...shared,id:'s-cal-pend',description:'Stress pending',amount:-5,status:'pending'}];
   app.calendarMonth=new Date(at.getFullYear(),at.getMonth(),1);app.recalculateBalances();app.renderDashboardView();
   return {date,day:at.getDate()};
  });
  const before=await page.locator('#dashUpcomingBills').innerText();
  assert.match(before,/Stress planned bill/);
  assert.doesNotMatch(before,/Stress savings move|Stress planned pay/);
  await page.locator('#tabStrip [data-tab=calendar]').click();
  const button=width<=580?page.locator('.calendar-mobile-card.has-activity').first():page.locator('#calendarGrid .calendar-cell:not(.other-month)').nth(fixture.day-1);
  await button.click();
  const drawer=page.locator('#dayDrawer.active');
  await drawer.getByText('Details for '+fixture.date,{exact:true}).waitFor();
  assert.equal(await drawer.getByRole('button',{name:'Mark as Paid',exact:true}).count(),1);
  assert.equal(await drawer.getByRole('button',{name:'Make recurring',exact:true}).count(),1);
  for(const name of ['Stress planned pay','Stress savings move','Stress posted pay','Stress pending']){
   const card=drawer.getByText(name,{exact:true}).first().locator('..');
   assert.equal(await card.getByRole('button',{name:'Mark as Paid'}).count(),0);
  }
  const guards=await page.evaluate(()=>{
   const before=JSON.stringify(app.state.transactions);
   app.markBillAsPaid('s-cal-income');app.markBillAsPaid('s-cal-transfer');app.markBillAsPaid('s-cal-post');
   return before===JSON.stringify(app.state.transactions);
  });
  assert.ok(guards,'Ineligible rows stay unchanged even if action is invoked directly');
  await drawer.getByRole('button',{name:'Mark as Paid',exact:true}).click();
  assert.equal(await drawer.getByRole('button',{name:'Mark as Paid',exact:true}).count(),0);
  assert.equal(await page.evaluate(()=>app.state.transactions.filter(t=>t.description==='Stress planned bill'&&t.status==='POSTED').length),1);
  await drawer.getByRole('button',{name:'Close',exact:true}).click();
  await page.evaluate(()=>app.refreshCurrentView());
  assert.equal(await drawer.count(),0);
  assert.deepEqual(errors,[]);
  console.log(width+'px: paycheck, transfer, bill, posted and pending actions verified; no stale drawer');
  await page.close();
 }
 } finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
