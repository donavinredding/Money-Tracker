'use strict';

const moneyPlain = value => value !== null && typeof value === 'object' && !Array.isArray(value);
const moneyDate = (value) => {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value + 'T00:00:00Z');
  return !Number.isNaN(+d) && d.toISOString().slice(0, 10) === value;
};
// Display only: never convert stored ISO dates or form values to this format.
const moneyDateFormat = new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
const moneyDateLabel = value => moneyDate(value) ? moneyDateFormat.format(new Date(value+'T00:00:00Z')) : '—';
const moneyTickDate = new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric'});
const moneyNumber = value => (typeof value === 'number' || (typeof value === 'string' && value.trim() !== '')) && Number.isFinite(Number(value));
const moneyText = value => typeof value === 'string';
const moneyUSD = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});

function normalizeMoneyBackup(raw) {
  if (!moneyPlain(raw) || !moneyPlain(raw.accounts) || !Array.isArray(raw.transactions)) {
    throw new Error('Choose a Money Tracker profile backup (.json), not a statement or unrelated JSON.');
  }
  if (raw.version != null && ![2, 3].includes(raw.version)) throw new Error('This profile uses an unsupported backup version.');
  const out = structuredClone(raw);
  for (const key of ['__proto__','constructor','prototype']) if (Object.hasOwn(out,key)) delete out[key];
  for (const key of ['CHECKING','SAVINGS']) {
    if (!Object.hasOwn(out.accounts,key)) out.accounts[key] = {...INITIAL_EMPTY_STATE.accounts[key]};
    const item = out.accounts[key];
    if (!moneyPlain(item) || !moneyText(item.name) || !moneyNumber(item.verifiedBalance)) throw new Error('A backup account has an invalid name or balance.');
  }
  for (const [index, t] of out.transactions.entries()) {
    if (!moneyPlain(t) || !moneyDate(t.date) || !moneyText(t.description) || !moneyNumber(t.amount) || !moneyText(t.id)) {
      throw new Error('Transaction ' + (index+1) + ' has an invalid date, description, amount, or ID.');
    }
    t.amount = Number(t.amount);
    if (t.nickname != null && !moneyText(t.nickname)) t.nickname = null;
  }
  for (const key of ['vaults','pendingItems','scenarios','suggestedVaults','loans','taxStates','customRules']) {
    const value = out[key] ?? (key==='customRules' ? out.nicknameRules ?? [] : []);
    if (!Array.isArray(value) || value.some(item => !moneyPlain(item) && !(key==='suggestedVaults' && moneyText(item)))) throw new Error('The backup contains an invalid ' + key + ' list.');
    out[key] = value;
  }
  if (!out.taxStates.length) out.taxStates = structuredClone(DEFAULT_TAX_STATES);
  if (out.taxStates.some(s => !moneyText(s.code) || !moneyText(s.name) || !Array.isArray(s.brackets) || s.brackets.some(b=>!moneyPlain(b)||!['min','max','rate'].every(k=>moneyNumber(b[k]))))) throw new Error('The backup contains invalid tax settings.');
  for (const s of out.scenarios) if (!s.type) s.type='custom';
  for (const r of out.customRules) { if (!r.category) r.category=''; if (r.doesNotContain==null) r.doesNotContain=''; }
  for (const v of out.vaults) if (v.startingBalance === undefined) v.startingBalance = Number(v.balance)||0;
  out.selectedState = moneyText(out.selectedState) ? out.selectedState : (out.taxStates[0]?.code || 'OK');
  out.version=3;
  return out;
}

function moneyMonthlyTotals(transactions, cutoff) {
  const posted = new Map();
  for (const t of transactions) {
    if (String(t.status).toLowerCase() !== 'posted' || t.deletedAt || !moneyDate(t.date) || t.date > cutoff || !moneyNumber(t.amount)) continue;
    if (['internal transfer','transfer','transfers'].includes(String(t.flow).trim().toLowerCase()) || String(t.category).trim().toLowerCase()==='transfers') continue;
    const month=t.date.slice(0,7), cents=Math.round(Number(t.amount)*100);
    const value=posted.get(month) || {income:0, spending:0, count:0};
    if (cents>=0) value.income+=cents; else value.spending-=cents;
    value.count++;
    posted.set(month,value);
  }
  return posted;
}

function renderMoneyMonthly(app) {
  const root=document.getElementById('moneyMonthly'); if (!root) return;
  const now=new Date();
  const monthAt=n=>{const d=new Date(now.getFullYear(),now.getMonth()-n,1);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');};
  const current=monthAt(0), until=current+'-'+String(now.getDate()).padStart(2,'0');
  const months=moneyMonthlyTotals(app.state.transactions,until);
  if (!app.moneySelectedMonth) app.moneySelectedMonth=current;
  const selected=months.has(app.moneySelectedMonth) || /^\d{4}-\d{2}$/.test(app.moneySelectedMonth) && Array.from({length:12},(_,i)=>monthAt(i)).includes(app.moneySelectedMonth) ? app.moneySelectedMonth : current;
  const m=months.get(selected) || {income:0,spending:0,count:0};
  const historic=[1,2,3].map(n=>months.get(monthAt(n)));
  const avg=historic.every(Boolean) ? Math.round(historic.reduce((sum,x)=>sum+x.income-x.spending,0)/3) : null;
  const node=(tag,text,parent=root)=>{const el=document.createElement(tag);if(text!=null)el.textContent=text;parent.append(el);return el;};
  const monthLabel=k=>new Intl.DateTimeFormat('en-US',{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(k+'-01T00:00:00Z'));
  root.replaceChildren();
  const head=node('div');head.className='money-month-head';
  node('h2','Monthly cash flow',head);
  const select=node('select',null,head);select.setAttribute('aria-label','Cash flow month');
  for(const k of [...new Set([current, ...Array.from({length:11},(_,i)=>monthAt(i+1)),...months.keys()])].sort().reverse()){
    const o=node('option',monthLabel(k),select);o.value=k;
  }
  select.value=selected;
  select.addEventListener('change',()=>{const next=select.value;app.moneySelectedMonth=next;renderMoneyMonthly(app);root.querySelector('select')?.focus();});
  const grid=node('div');grid.className='money-month-grid';
  for(const [name,cents] of [['Money in',m.income],['Money out',m.spending],['Net',m.income-m.spending]]) {
    const cell=node('div',null,grid);node('span',name,cell);node('strong',m.count?moneyUSD.format(cents/100):'—',cell);
  }
  node('p',m.count?'Posted transactions only. Transfers and planned payments are excluded.':'No posted income or spending for this month. Import your statements to fill it in.');
  if(avg!==null){
    const forecasts=node('details');node('summary','Savings projection',forecasts);
    node('p','If the last three finished months repeat. Assumes all surplus is saved; excludes interest and your current balance. Check that your statements cover all three months.',forecasts);
    const estimates=node('div',null,forecasts);estimates.className='money-month-grid';
    for(const year of [1,3,5]){const cell=node('div',null,estimates);node('span',year+' year'+(year>1?'s':''),cell);node('strong',moneyUSD.format(avg*year*12/100),cell);}
  }
}

function readMoneyCsv(text, normalizeDate) {
  const rows=[]; let row=[], field='', quoted=false;
  const src=text.replace(/^\uFEFF/,'');
  const finish=()=>{row.push(field); if(row.some(v=>v.trim()))rows.push(row);row=[];field='';};
  for(let i=0;i<src.length;i++){
    const c=src[i];
    if(quoted){
      if(c==='"'){if(src[i+1]==='"'){field+='"';i++;}else quoted=false;}
      else field+=c;
    } else if(c==='"' && field==='')quoted=true;
    else if(c===','){row.push(field);field='';}
    else if(c==='\n'||c==='\r'){finish();if(c==='\r'&&src[i+1]==='\n')i++;}
    else field+=c;
  }
  if(quoted)throw new Error('The CSV ends inside a quoted value.');
  finish();
  const header=(rows.shift()||[]).map(s=>s.toLowerCase().replace(/[^a-z0-9]/g,''));
  const col=(...aliases)=>aliases.map(a=>header.indexOf(a)).find(i=>i>=0)??-1;
  const dateCol=col('date','transactiondate','posteddate','postingdate','dateposted','effectivedate','activitydate');
  const descCol=col('description','transactiondescription','details','memo','payee','name');
  const amountCol=col('amount','transactionamount','netamount');
  const debitCol=col('debit','withdrawal','withdrawals');
  const creditCol=col('credit','deposit','deposits');
  const balanceCol=col('balance','runningbalance','accountbalance','availablebalance','endingbalance');
  const statusCol=col('status','transactionstatus');
  const idCol=col('transactionid','banktransactionid','transactionnumber','fitid','uniquetransactionid');
  if(dateCol<0||descCol<0||(amountCol<0&&debitCol<0&&creditCol<0))throw new Error('No Date, Description and Amount (or Debit/Credit) headers found.');
  function amount(input){
    const clean=(input??'').trim().replace(/[$,]/g,'').replace(/^\(([^)]+)\)$/,'-$1');
    if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(clean))return null;
    const n=Number(clean);return Number.isFinite(n)&&Number.isSafeInteger(Math.round(n*100))?n:null;
  }
  let skipped=0; const transactions=[];
  for(const cells of rows){
    const date=normalizeDate(cells[dateCol]);
    let description=(cells[descCol]??'').trim();
    if(description.toUpperCase().startsWith('SPOTIFY'))description='Spotify';
    const debit=amount(cells[debitCol]),credit=amount(cells[creditCol]);
    const value=amountCol>=0?amount(cells[amountCol]):(debit==null&&credit==null?null:Math.abs(credit||0)-Math.abs(debit||0));
    if(!moneyDate(date)||!description||value===null||/pending|declined|cancelled|canceled/i.test(cells[statusCol]??'')){skipped++;continue;}
    transactions.push({date,description,amount:value,bank:amount(cells[balanceCol]),...(cells[idCol]?.trim()?{bankImportId:cells[idCol].trim()}:{})});
  }
  return {transactions,skipped};
}


// Strong identity is scoped to the account. Without it, a matching description
// and amount alone is not evidence of a duplicate.
function planMoneyCsvImport(current, files) {
  const signatures=new Map(), ids=new Set(), importedRows=new Set();
  const signature=t=>JSON.stringify([t.account,t.date,t.description.trim().toLowerCase(),Math.round(t.amount*100)]);
  const identity=t=>t.bankImportId?JSON.stringify([t.account,t.bankImportId]):null;
  const replayKey=t=>typeof t.csvSourceDigest==='string' && Number.isInteger(t.csvSourceRow)
    ? JSON.stringify([t.account,t.csvSourceDigest,t.csvSourceRow]) : null;
  const cents=value=>moneyNumber(value)?Math.round(Number(value)*100):null;
  const balanceFor=t=>Object.hasOwn(t,'bank')?cents(t.bank):t.balanceSource==='bank'?cents(t.balance):null;
  function index(t, group, balance) {
    const id=identity(t);
    if(id)ids.add(id);
    const replay=replayKey(t);if(replay)importedRows.add(replay);
    group.count++;
    if(!id)group.noId++;
    if(balance===null){
      group.unknown++;
      if(!id)group.unknownNoId++;
    }else{
      group.balances.set(balance,(group.balances.get(balance)||0)+1);
      if(!id)group.noIdBalances.set(balance,(group.noIdBalances.get(balance)||0)+1);
    }
  }
  function bucket(t) {
    const k=signature(t);
    if(!signatures.has(k))signatures.set(k,{count:0,noId:0,unknown:0,unknownNoId:0,balances:new Map(),noIdBalances:new Map()});
    return [k,signatures.get(k)];
  }
  for(const t of current){
    if(String(t.status).toLowerCase()==='posted' && moneyText(t.description))index(t,bucket(t)[1],balanceFor(t));
  }
  const additions=[], review=[];
  let duplicate=0, skipped=0, statementOrder=0;
  for(const file of files){
    skipped+=file.skipped;
    for(const [csvSourceRow,row] of file.transactions.entries()){
      const t={...row,account:file.account,fileName:file.fileName,statementOrder:statementOrder++,
        ...(file.digest?{csvSourceDigest:file.digest,csvSourceRow}:{})};
      const [,group]=bucket(t);
      const id=identity(t), balance=balanceFor(t);
      const replay=replayKey(t);
      if((id && ids.has(id))||(replay && importedRows.has(replay))){duplicate++;continue;}
      let uncertain;
      if(id){
        uncertain=balance===null?group.noId>0:group.unknownNoId>0||group.noIdBalances.has(balance);
      }else if(balance!==null){
        // A refund and a second purchase can return the account to the
        // same balance. Without an ID or verified file replay, ask.
        uncertain=group.unknown>0||group.balances.has(balance);
      }else uncertain=group.count>0;
      (uncertain?review:additions).push(t);
      // Index planned candidates too, so overlapping files submitted together
      // don't create extra copies. Ambiguous, weaker rows still require review.
      index(t,group,balance);
    }
  }
  return {additions,review,duplicate,skipped};
}

// A statement balance of zero is valid. Nonzero legacy balances have no source
// flag, so preserve how old profiles treated them.
function moneyHasBankBalance(tx) {
  if (!moneyNumber(tx.balance)) return false;
  return tx.balanceSource === 'bank' || (tx.balanceSource == null && Number(tx.balance) !== 0);
}

function moneyOrderLedger(rows) {
  // Stable insertion order is the fallback when no statement sequence is known.
  const sorted = [...rows].sort((a,b) => String(a.date).localeCompare(String(b.date)));
  for (let start=0; start<sorted.length;) {
    if (!moneyHasBankBalance(sorted[start])) { start++; continue; }
    let end=start+1;
    while (end<sorted.length && sorted[end].date===sorted[start].date && moneyHasBankBalance(sorted[end])) end++;
    // Infer same-day order only if the bank balances form one unambiguous chain.
    // Never move a manual/calculated row across a bank-provided anchor.
    if (end-start>1) {
      const from=new Map(), results=new Set();
      let valid=true;
      for(let i=start;i<end;i++){
        const t=sorted[i], after=Math.round(Number(t.balance)*100), amount=Math.round(Number(t.amount)*100);
        const before=after-amount;
        if(!Number.isSafeInteger(after)||!Number.isSafeInteger(before)||from.has(before)||results.has(after)){valid=false;break;}
        from.set(before,{t,after});results.add(after);
      }
      if(valid){
        const starts=[...from.keys()].filter(key=>!results.has(key));
        if(starts.length===1){
          const ordered=[];let at=starts[0];
          while(from.has(at)&&ordered.length<end-start){const row=from.get(at);ordered.push(row.t);at=row.after;}
          if(ordered.length===end-start)for(let i=0;i<ordered.length;i++)sorted[start+i]=ordered[i];
        }
      }
    }
    start=end;
  }
  return sorted;
}

function moneyVaultTransferInfo(tx, vaults) {
  if (!tx || tx.status==='estimated') return null;
  const cents=Math.round(Math.abs(Number(tx.amount))*100);
  if(!Number.isSafeInteger(cents)||!cents) return null;
  if(tx.vaultId){
    const vault=vaults.find(v=>v.id===tx.vaultId);
    if(!vault||!['to','from'].includes(tx.vaultDirection))return null;
    return {vault,cents:tx.vaultDirection==='to'?cents:-cents,direction:tx.vaultDirection};
  }
  const desc=typeof tx.description==='string'?tx.description.trim():'';
  const match=desc.match(/^Transfer (to|from) Vault:\s*(.+)$/i) || desc.match(/^(To|From)\s+(.+?)\s+Vault\b/i);
  if(!match)return null;
  const direction=match[1].toLowerCase();
  const label=match[2].trim();
  const htmlLegacy=label.replace(/&(amp|quot|#39|lt|gt);/g,(_,key)=>({amp:'&',quot:'"', '#39':"'",lt:'<',gt:'>'})[key]);
  const folded=s=>String(s??'').normalize('NFKC').trim().toLowerCase();
  const exact=vaults.filter(v=>[folded(label),folded(htmlLegacy)].includes(folded(v.name)));
  const norm=s=>folded(s).replace(/[^\p{L}\p{N}]/gu,'');
  const fallback=norm(htmlLegacy)?vaults.filter(v=>norm(v.name)===norm(htmlLegacy)):[];
  const vault=exact.length===1?exact[0]:!exact.length&&fallback.length===1?fallback[0]:null;
  return vault?{vault,cents:direction==='to'?cents:-cents,direction}:null;
}
