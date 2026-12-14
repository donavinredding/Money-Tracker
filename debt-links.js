/* Shared saved-debt/payment pairing for Calendar and Forecaster. */
(function(root){
  'use strict';
  const items = rows => Array.isArray(rows) ? rows : [];
  const lower = value => String(value ?? '').trim().toLowerCase();
  const byLabel = (a,b) => a.label.localeCompare(b.label);
  function debts(state) {
    const out = new Map();
    for (const [kind,rows] of [['loan',state.loans],['card',state.creditCards]]) {
      for (const record of items(rows)) {
        if (record?.id == null || !String(record.id) || out.has(String(record.id))) continue;
        const id=String(record.id);
        out.set(id,{id,kind,label:String(record.name|| (kind==='card'?'Credit card':'Loan')),record,
          modelsPayoff:kind==='loan' && !(Number(record.escrow)>0)});
      }
    }
    return new Map([...out].sort((a,b)=>byLabel(a[1],b[1])));
  }
  function isMonthlyExpense({account,category,flow,amount,freq,interval}) {
    return account==='CHECKING' && !['income','transfers','transfer'].includes(lower(category)) &&
      lower(flow)!=='internal transfer' && Number.isFinite(Number(amount)) && Number(amount)<0 &&
      (freq==null||freq==='months') && Number(interval??1)===1;
  }
  function bills(state) {
    const out=new Map();
    for (const row of items(state.transactions)) {
      if(!row?.groupId || row.deletedAt || row.vaultId || row.transferId || lower(row.status)!=='estimated')continue;
      const cfg=row.ruleConfig||{};
      if(!isMonthlyExpense({...row,amount:cfg.baseAmount??row.amount,freq:cfg.freq,interval:cfg.interval}))continue;
      const id=String(row.groupId);
      const label=String(row.nickname||row.description||'Checking payment');
      if(!out.has(id))out.set(id,{id,label,names:new Set()});
      const bill=out.get(id);
      if(row.isTemplate)bill.label=label;
      for(const name of [row.nickname,row.description])if(name)bill.names.add(String(name));
    }
    return new Map([...out].sort((a,b)=>byLabel(a[1],b[1])));
  }
  function saved(state) {
    return items(state.planningLoanLinks).filter(l=>l&&typeof l.loanId==='string'&&typeof l.groupId==='string'&&l.loanId&&l.groupId);
  }
  function model(state) {
    const byDebt=debts(state), byBill=bills(state), raw=saved(state), active=[];
    const takenDebts=new Set(), takenBills=new Set();
    for(const link of raw){
      if(!byDebt.has(link.loanId)||!byBill.has(link.groupId)||takenDebts.has(link.loanId)||takenBills.has(link.groupId))continue;
      active.push(link);takenDebts.add(link.loanId);takenBills.add(link.groupId);
    }
    return {byDebt,byBill,raw,active};
  }
  function key(name) {
    return lower(name).normalize('NFKD').replace(/[\u0300-\u036f'’]/g,'')
      .replace(/[^\p{L}\p{N}]+/gu,' ').trim()
      .replace(/(?:\s+(?:loan|credit card|card|bill|autopay|auto pay|payment|ach))+$/u,'');
  }
  function suggestions({byDebt,byBill,active}) {
    const claimedBills=new Set(active.map(l=>l.groupId)), claimedDebts=new Set(active.map(l=>l.loanId));
    const left=new Map(), right=new Map();
    for(const d of byDebt.values()){
      if(claimedDebts.has(d.id))continue;
      const names = new Set([d.label, ...d.label.split(/\s*\/\s*/)].map(key).filter(Boolean));
      if(!names.size)continue;
      for(const b of byBill.values()){
        if(claimedBills.has(b.id)||![...b.names].some(n=>names.has(key(n))))continue;
        if(!left.has(d.id))left.set(d.id,[]);
        if(!right.has(b.id))right.set(b.id,[]);
        left.get(d.id).push(b.id);right.get(b.id).push(d.id);
      }
    }
    const debtToBill=new Map(), billToDebt=new Map();
    for(const [d,ids] of left) {
      if(ids.length===1 && right.get(ids[0])?.length===1){debtToBill.set(d,ids[0]);billToDebt.set(ids[0],d);}
    }
    return {debtToBill,billToDebt};
  }
  function label(debt) {
    return debt.label+(debt.kind==='card'?' (credit card)':debt.modelsPayoff?'':' (escrow)');
  }
  const api={debts,isMonthlyExpense,saved,model,suggestions,label};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.MoneyDebtLinks=api;
})(typeof globalThis==='object'?globalThis:this);
