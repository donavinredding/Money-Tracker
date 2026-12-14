const {chromium}=require('playwright');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox']});
 try{
 for(const width of [320,390,1440]){
  const p=await browser.newPage({viewport:{width,height:850}});
  await p.goto(process.env.MONEY_TRACKER_URL||'http://127.0.0.1:8765/');
  const errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.evaluate(()=>{
   app.state.transactions=[{id:'original',date:'2027-02-01',status:'POSTED',account:'CHECKING',description:'Example provider',amount:-40,category:'Bills and Utilities'}];
  });
  await p.locator('#tabStrip [data-tab=calendar]').click();
  await p.getByRole('button',{name:'Manage recurring'}).click();
  await p.getByRole('button',{name:'+ Add New',exact:true}).click();
  const modal=p.locator('#modalContainer .modal');
  const amt=modal.getByLabel('Amount ($)',{exact:true}),cat=modal.locator('#recCategory');
  const direction=modal.getByLabel('Transfer direction for this account');
  const edit=()=>modal.locator('[data-action=openEditRecurringModal]').click();
  const saved=()=>p.evaluate(()=>app.state.transactions.find(t=>t.groupId)?.amount);
  await modal.locator('#recDesc').fill('Example provider');
  await modal.locator('#recStart').fill('2027-03-08');
  assert.equal(await modal.getByRole('button',{name:'+/-',exact:true}).count(),0);
  assert.equal(await direction.isVisible(),false);
  await modal.getByRole('button',{name:'Use average'}).click();
  assert.equal(await amt.inputValue(),'40.00');
  await modal.getByRole('button',{name:'Add',exact:true}).click();
  assert.equal(await saved(),-40);
  await p.getByRole('button',{name:'Manage recurring'}).click();
  await edit();
  assert.equal(await amt.inputValue(),'40.00');
  await cat.selectOption('Income');
  await amt.fill('-42');
  await amt.press('Tab');
  assert.equal(await amt.inputValue(),'42.00');
  await modal.getByRole('button',{name:'Save Changes'}).click();
  assert.equal(await saved(),42);
  await edit();
  await cat.selectOption('Transfers');
  assert.equal(await direction.isVisible(),true);
  assert.equal(await direction.inputValue(),'out');
  await direction.selectOption('in');
  await modal.getByRole('button',{name:'Save Changes'}).click();
  assert.equal(await saved(),42);
  await edit();
  assert.equal(await direction.inputValue(),'in');
  await direction.selectOption('out');
  await modal.getByRole('button',{name:'Save Changes'}).click();
  assert.equal(await saved(),-42);
  assert.deepEqual(errors,[]);
  console.log(width+'px: unsigned amount field and average, automatic expense and income signs, and reversible transfers');
  await p.close();
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
