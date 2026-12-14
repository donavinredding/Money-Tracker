/* Forecast only: model future Checking events without writing to the ledger. */
(function(root){
  'use strict';
  const clean=s=>String(s||'').trim().toLowerCase().replace(/\s+/g,' ');
  const month=d=>Number(d.slice(0,4))*12+Number(d.slice(5,7));
  const safe=n=>Number.isSafeInteger(n)&&n>=0;
  const order=(a,b)=>a.date.localeCompare(b.date);
  function linkedPayments(events,extras,loans,links,startDate){
    const replacements=new Map(), milestones=[], results=[], notes=[];
    const seenLoans=new Set(), seenGroups=new Set();
    for(const link of links){
      const loan=loans.find(l=>String(l.id)===link.loanId);
      if(!loan||seenLoans.has(link.loanId)||seenGroups.has(link.groupId))continue;
      seenLoans.add(link.loanId);seenGroups.add(link.groupId);
      const name=String(loan.name||'Loan');
      const base=events.filter(e=>e.source==='recurring'&&e.groupId===link.groupId&&!e.vaultId&&e.cents<=0).sort(order);
      const add=extras.filter(e=>e.loanId===link.loanId&&e.cents<0&&e.date>=startDate).sort(order);
      const balance=loan.balance==null||String(loan.balance).trim()===''?NaN:Math.round(Number(loan.balance)*100);
      const apr=loan.rate==null||String(loan.rate).trim()===''?NaN:Number(loan.rate);
      const fee=Math.round((Math.max(0,Number(loan.paymentFee))||0)*100);
      const merchant=new Set(base.map(e=>clean(e.description||e.label)).filter(Boolean));
      const pending=events.some(e=>e.source==='pending'&&e.cents<0&&(e.groupId===link.groupId||merchant.has(clean(e.description||e.label))));
      const duplicateMonth=base.some((e,i)=>i>0&&month(e.date)===month(base[i-1].date));
      const failure=(()=>{
        if(!safe(balance)||!Number.isFinite(apr)||apr<0||apr>100)return 'Add a current balance and APR in Debt Payoff first.';
        if(Number(loan.escrow)>0)return 'This loan includes escrow; its scheduled payments are unchanged.';
        if(pending)return 'A matching payment is pending. Update the loan balance once it posts to keep the estimate from counting it twice.';
        if(!base.length&&balance>0)return 'No upcoming payments match the linked bill.';
        if(!safe(fee)||fee>0&&base.some(e=>-e.cents<=fee))return 'The scheduled debit must include the fee and be larger than it.';
        if(duplicateMonth)return 'More than one regular payment falls in a month; the fixed monthly estimate is not applied.';
        return '';
      })();
      if(failure){notes.push(name+': '+failure);results.push({loanId:link.loanId,name,error:failure});continue;}
      let left=balance, payoffDate=null, paid=0, prior=month(startDate), ix=0, failed=false;
      const work=new Map();
      let last=null;
      function payment(item, processingFee=0){
        const used=Math.min(left,-item.cents-processingFee);
        if(!safe(used)||!safe(paid+used)){failed=true;return;}
        left-=used;paid+=used;
        if(!used){work.set(item,null);return;}
        const next={...item,cents:-(used+processingFee),kind:'debt'};
        work.set(item,next);
        if(!left){payoffDate=item.date;last={item,next};}
      }
      for(const due of base){
        if(failed)break;
        if(left===0){work.set(due,null);continue;}
        const cycles=Math.max(1,month(due.date)-prior);
        for(let m=0;m<cycles;m++){left+=Math.round(left*apr/1200);if(!safe(left)){failed=true;break;}}
        if(failed)break;
        prior=month(due.date);
        // Calendar cash comes out on its own date. Interest is estimated once
        // per payment cycle; near payoff, do not send more than the remaining balance.
        while(!failed&&left>0&&ix<add.length&&add[ix].date<due.date)payment(add[ix++]);
        if(left>0&&!failed)payment(due,fee);else work.set(due,null);
        while(!failed&&left>0&&ix<add.length&&add[ix].date===due.date)payment(add[ix++]);
      }
      if(failed){notes.push(name+': payment amounts exceed the forecast limits. Original payments kept.');results.push({loanId:link.loanId,name,error:'Payment amounts exceed the forecast limits.'});continue;}
      if(left===0)for(const e of add.slice(ix))work.set(e,null);
      if(last){
        const label=name+' final payment';
        work.set(last.item,{...last.next,label,payoff:true,loanId:link.loanId});
        milestones.push({loanId:link.loanId,date:payoffDate,label,cents:-last.next.cents});
      }
      for(const [old,updated] of work)replacements.set(old,updated);
      if(add.some(e=>!work.has(e)))notes.push(name+': extra payments after the known bill schedule remain cash outflows; they are not used to estimate a payoff.');
      results.push({loanId:link.loanId,name,payoffDate,alreadyPaid:balance===0,remainingCents:left,
        interestCents:left===0?Math.max(0,paid-balance):null});
    }
    const apply=rows=>rows.map(e=>replacements.has(e)?replacements.get(e):e).filter(Boolean);
    return {events:apply(events),extras:apply(extras),milestones,results,notes};
  }
  const api=Object.freeze({linkedPayments});
  if(typeof module==='object'&&module.exports)module.exports=api;else root.MoneyPayoff=api;
})(typeof globalThis==='object'?globalThis:this);
