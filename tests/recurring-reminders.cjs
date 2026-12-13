const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.MONEY_TRACKER_URL||'http://127.0.0.1:8765/';
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox']});
 try {
  const page=await browser.newPage({viewport:{width:390,height:850}});
  const errors=[];page.on('pageerror',error=>errors.push(error.message));
  await page.goto(url);
  const dates=await page.evaluate(()=>{
   const day=offset=>{const d=new Date();d.setDate(d.getDate()+offset);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;};
   const base={status:'estimated',account:'CHECKING',category:'Bills and Utilities',flow:'Fixed Bill',isTemplate:true,description:'Synthetic recurring test',amount:-40,date:day(1),groupId:'rec-test',id:'rec-test_template',ruleConfig:{freq:'days',interval:7,endType:'count',count:4,reminderDays:30}};
   app.state.transactions=[base];app.expandRecurringTemplates();app._flushState();app.renderDashboardView();app.checkRecurringReminders();
   return [day(1),day(8),day(15),day(22)];
  });
  const open=async date=>{
   if(!(await page.locator("#notificationBellBtn").isVisible()))await page.locator(".money-manage-disclosure summary").click();
   await page.locator('#notificationBellBtn').click();
   await page.getByText('Due: '+date,{exact:true}).locator('../..').getByRole('button',{name:'Review'}).click();
  };
  const edit=async (date,value,button='Change This Time Only')=>{
   await open(date);await page.locator('#reminderNewAmount').fill(String(value));await page.getByRole('button',{name:button}).click();
  };
  const inspect=()=>page.evaluate(()=>{
   const rows=app.state.transactions.filter(t=>t.groupId==='rec-test');
   const template=app.collapseRecurringForStorage().find(t=>t.groupId==='rec-test');
   return {rows:rows.map(t=>[t.date,t.amount,!!t.reminderDismissed]),default:template.amount,skipped:template.ruleConfig.skippedDates||[]};
  });
  await edit(dates[0],60);
  await edit(dates[2],18);
  const expected={rows:[[dates[0],-60,true],[dates[1],-40,false],[dates[2],-18,true],[dates[3],-40,false]],default:-40,skipped:[]};
  assert.deepEqual(await inspect(),expected);
  await page.evaluate(()=>app._flushState());
  await page.reload();
  assert.deepEqual(await inspect(),expected);
  // Run the same restore path that JSON imports and encrypted backups use.
  await page.evaluate(()=>app.restoreProfileCopy(JSON.parse(JSON.stringify(app._getExportState())),'Recurring restore test'));
  assert.deepEqual(await inspect(),expected);
  await edit(dates[1],55,'Save & Update Forever');
  expected.rows[1]=[dates[1],-55,true];expected.rows[3][1]=-55;expected.default=-55;
  assert.deepEqual(await inspect(),expected);
  await page.evaluate(()=>{app.markBillAsPaid('rec-test_0');app._flushState();});
  expected.rows.shift();expected.skipped=[dates[0]];
  assert.deepEqual(await inspect(),expected);
  await page.reload();
  assert.deepEqual(await inspect(),expected);
  assert.equal(await page.evaluate(()=>app.state.transactions.find(t=>t.status==='POSTED'&&t.description==='Synthetic recurring test').amount),-60);
  assert.deepEqual(errors,[]);
  console.log('Passed: first/later occurrence edits, sign, dismissal, default, reload, export/restore, future edit and paid skip.');
 } finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
