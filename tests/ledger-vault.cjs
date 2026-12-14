const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const url=process.env.MONEY_TRACKER_URL||'http://127.0.0.1:8765/';
(async()=>{
 const browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox']});
 try{
 for(const width of [320,390,1440]){
  const page=await browser.newPage({viewport:{width,height:850}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.goto(url);
  await page.getByRole('button',{name:'Accounts',exact:true}).first().waitFor();
  const results=await page.evaluate(()=>{
   const s=structuredClone(INITIAL_EMPTY_STATE);
   s.accounts.CHECKING.verifiedBalance=100;
   const d=new Date(), date=[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
   const row=(id,amount,opts={})=>({id,account:'CHECKING',date,description:id,amount,status:'POSTED',...opts});
   s.transactions=[row('manual-1',-5),row('manual-2',-7)];
   app.restoreProfileCopy(s,'Ledger fixture');
   const calculated=app.getBalances('CHECKING').ledger;
   app.state.transactions=[row('bank-2',-7,{balance:88,balanceSource:'bank'}),row('bank-1',-5,{balance:95,balanceSource:'bank'})];
   app.recalculateBalances();
   const reordered=app.getBalances('CHECKING').ledger;
   const dates=app.getOrderedLedger('CHECKING').map(t=>t.id);
   const rawOrder=app.state.transactions.map(t=>t.id);
   app.state.transactions.push(row('zero-bank',-88,{balance:0,balanceSource:'bank'}));
   app.recalculateBalances();const zero=app.getBalances('CHECKING').ledger;
   app.state.accounts.CHECKING.verifiedBalance=100;
   app.state.transactions=[row('legacy-vault',-10,{description:'Transfer to Vault: Food &amp; Fun', category:'Transfers',flow:'Internal Transfer'})];
   app.state.vaults=[{id:'vault-special',name:'Food & Fun',startingBalance:10,balance:10}];
   app.recalculateBalances();
   const legacy=[app.getBalances('CHECKING').available,app.state.vaults[0].balance];
   app.switchTab('checking');
   return {calculated,reordered,dates,rawOrder,zero,legacy};
  });
  assert.deepEqual(results,{calculated:88,reordered:88,dates:['bank-1','bank-2'],rawOrder:['bank-2','bank-1'],zero:0,legacy:[90,20]});
  assert.match(await page.locator('#checkingStats').innerText(),/\$90\.00/);
  await page.locator('#tabStrip [data-tab=checking]').click();
  await page.locator('#accountStrip [data-tab=savings]').click();
  await page.locator('[data-action=openVaultTransferModal][data-vault-id=vault-special]').click();
  await page.locator('#transferAmount').fill('25');
  await page.getByRole('button',{name:'Confirm',exact:true}).click();
  assert.deepEqual(await page.evaluate(()=>[app.getBalances('CHECKING').available,app.state.vaults[0].balance]),[65,45]);
  assert.equal(await page.evaluate(()=>app.state.transactions.at(-1).description),'Transfer to Vault: Food & Fun');
  assert.equal(await page.evaluate(()=>app.state.transactions.at(-1).vaultId),'vault-special');
  await page.locator('[data-action=openEditVaultModal][data-vault-id=vault-special]').click();
  await page.locator('#editVaultName').fill('Picnic & Travel');
  await page.locator('[data-action=saveEditedVault]').click();
  const renamed=await page.evaluate(()=>{
    const snapshot=JSON.parse(JSON.stringify(app._getExportState()));
    app.restoreProfileCopy(snapshot,'Restore test');
    return {name:app.state.vaults[0].name,vault:app.state.vaults[0].balance,checking:app.getBalances('CHECKING').available,linked:app.state.transactions.every(t=>t.vaultId==='vault-special')};
  });
  assert.deepEqual(renamed,{name:'Picnic & Travel',vault:45,checking:65,linked:true});
  assert.deepEqual(errors,[]);
  await page.close();
  console.log(width+'px: same-day balance, reverse bank order, zero anchor, vault transfer, rename and restore');
 }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
