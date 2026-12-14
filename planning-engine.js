/* Pure, integer-cent, date-only cash-flow forecast. Loading it does not alter app data. */
const MoneyPlan = (() => {
  'use strict';
  const DAY_MS = 86400000;
  const MAX_DAYS = 3660;
  const KINDS = new Set(['income','expense','transfer','purchase','debt']);
  const CERTAINTY = new Set(['posted','planned','estimated']);
  function dateIndex(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
    const date = new Date(value + 'T00:00:00Z');
    return !Number.isNaN(+date) && date.toISOString().slice(0,10) === value ? +date / DAY_MS : NaN;
  }
  function iso(index) { return new Date(index * DAY_MS).toISOString().slice(0,10); }
  function addDays(date, days) {
    const at = dateIndex(date);
    if (!Number.isInteger(at) || !Number.isInteger(days)) throw new RangeError('Enter a valid date and whole days.');
    const result = iso(at + days);
    if (!Number.isInteger(dateIndex(result))) throw new RangeError('Date exceeds the supported range.');
    return result;
  }
  function localDate(date = new Date()) {
    return [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
  }
  function toCents(value) {
    if ((typeof value !== 'number' && typeof value !== 'string') || String(value).trim() === '') return NaN;
    const dollars = Number(value);
    const cents = Math.round(Math.abs(dollars) * 100 + Number.EPSILON * Math.abs(dollars) * 100) * Math.sign(dollars);
    return Number.isSafeInteger(cents) ? cents || 0 : NaN;
  }
  function safeCents(value, label) {
    if (!Number.isSafeInteger(value)) throw new RangeError(label+' must be a whole number of cents.');
    return value;
  }
  function add(a,b) { return safeCents(a+b, 'Projected amount'); }
  function horizon(startDate,endDate) {
    const start=dateIndex(startDate), end=dateIndex(endDate);
    if (!Number.isInteger(start) || !Number.isInteger(end) || end<start || end-start+1>MAX_DAYS) {
      throw new RangeError('Choose a valid forecast range of up to '+MAX_DAYS+' days.');
    }
    return [start,end];
  }
  function priority(event) {
    if (event.afterIncome === true && event.cents<0) return 3;
    if (event.cents<0) return 1;
    return event.certainty==='posted' ? 0 : 2;
  }
  function summarize(target,event) {
    if(event.cents>0) target.inCents=add(target.inCents,event.cents);
    if(event.cents<0) target.outCents=add(target.outCents,-event.cents);
    if(event.kind==='transfer') target.transferCents=add(target.transferCents,event.cents);
    else if(event.cents>0) target.incomeCents=add(target.incomeCents,event.cents);
    else if(event.cents<0) target.expenseCents=add(target.expenseCents,-event.cents);
  }
  function blankTotals() { return {inCents:0,outCents:0,incomeCents:0,expenseCents:0,transferCents:0}; }

  function simulate({startDate,endDate,openingCents,bufferCents=0,events=[],scenarioEvents=[]}={}) {
    const [start,end]=horizon(startDate,endDate);
    safeCents(openingCents,'Opening balance');
    safeCents(bufferCents,'Buffer');
    if(bufferCents<0) throw new RangeError('Buffer cannot be negative.');
    if(!Array.isArray(events)||!Array.isArray(scenarioEvents)) throw new TypeError('Forecast events must be lists.');
    const byDate=new Map();
    let skippedEvents=0;
    for(const raw of [...events,...scenarioEvents]) {
      const d=dateIndex(raw?.date);
      if(!Number.isInteger(d) || !Number.isSafeInteger(raw.cents)) { skippedEvents++; continue; }
      if(d<start||d>end) continue;
      const row={...raw,label:String(raw.label||'Forecast item'),kind:KINDS.has(raw.kind)?raw.kind:raw.cents>=0?'income':'expense',
        certainty:CERTAINTY.has(raw.certainty)?raw.certainty:'planned'};
      if(!byDate.has(d)) byDate.set(d,[]);
      byDate.get(d).push(row);
    }
    let balance=openingCents, lowCents=balance, lowDate=startDate;
    const days=[], negativeDates=[], belowBufferDates=[];
    const total=blankTotals();
    for(let d=start;d<=end;d++) {
      const date=iso(d), day={date,openingCents:balance,lowCents:balance,lowDate:date,events:[],...blankTotals()};
      const rows=(byDate.get(d)||[]).sort((a,b)=>priority(a)-priority(b));
      for(const event of rows) {
        balance=add(balance,event.cents);
        day.lowCents=Math.min(day.lowCents,balance);
        day.events.push({...event,balanceCents:balance});
        summarize(day,event);
        summarize(total,event);
      }
      day.closingCents=day.endCents=balance;
      day.belowBufferCents=Math.max(0,add(bufferCents,-day.lowCents));
      if(day.lowCents<lowCents) { lowCents=day.lowCents; lowDate=date; }
      if(day.lowCents<0) negativeDates.push(date);
      if(day.lowCents<bufferCents) belowBufferDates.push(date);
      days.push(day);
    }
    return {startDate,endDate,openingCents,bufferCents,days,lowCents,lowDate,endCents:balance,closingCents:balance,
      belowBufferCents:Math.max(0,add(bufferCents,-lowCents)),negativeDays:negativeDates.length,negativeDates,
      belowBufferDays:belowBufferDates.length,belowBufferDates,skippedEvents,...total};
  }

  function group(sim,unit='day') {
    if(!['day','week','month','year'].includes(unit)) throw new RangeError('Choose day, week, month, or year.');
    if(unit==='day') return sim.days.map(day=>({...day,startDate:day.date,endDate:day.date}));
    const grouped=[];
    let last;
    for(const day of sim.days) {
      const d=dateIndex(day.date);
      const monday=d-((new Date(d*DAY_MS).getUTCDay()+6)%7);
      const key=unit==='week'?iso(monday):day.date.slice(0,unit==='year'?4:7);
      if(!last||last.key!==key) {
        last={key,date:day.date,startDate:day.date,endDate:day.date,openingCents:day.openingCents,
          endCents:day.closingCents,closingCents:day.closingCents,lowCents:day.lowCents,lowDate:day.date,
          days:[],events:[],belowBufferCents:0,...blankTotals()};
        grouped.push(last);
      }
      last.days.push(day);
      last.endDate=day.date;
      last.endCents=last.closingCents=day.closingCents;
      if(day.lowCents<last.lowCents) { last.lowCents=day.lowCents; last.lowDate=day.date; }
      last.belowBufferCents=Math.max(last.belowBufferCents,day.belowBufferCents);
      for(const event of day.events) {
        summarize(last,event);
        last.events.push(event);
      }
    }
    return grouped;
  }

  // Earliest date that fits from the instant of purchase through the rest of
  // the selected window. A dip in the unchanged baseline BEFORE the purchase
  // is still shown by simulate(), but doesn't prohibit a later purchase.
  function earliestDate({startDate,endDate,openingCents,bufferCents=0,events=[],purchaseCents,afterIncome=false}={}) {
    const cost=safeCents(purchaseCents,'Purchase');
    if(cost<=0) throw new RangeError('Purchase must be positive.');
    const target=add(bufferCents,cost);
    const {days}=simulate({startDate,endDate,openingCents,bufferCents,events});
    const phase=priority({cents:-cost,afterIncome});
    let futureMin=Infinity, first=null;
    for(let i=days.length-1;i>=0;i--) {
      const day=days[i];
      let sameDayAfterMin=Infinity, before=day.openingCents, afterStarted=false;
      for(const e of day.events) {
        if(priority(e)<=phase) before=e.balanceCents;
        else {
          afterStarted=true;
          sameDayAfterMin=Math.min(sameDayAfterMin,e.balanceCents);
        }
      }
      if(!afterStarted) sameDayAfterMin=day.closingCents;
      if(Math.min(before,sameDayAfterMin,futureMin)>=target) first=day.date;
      futureMin=Math.min(futureMin,day.lowCents);
    }
    return first;
  }

  function rowEvent(row,date,source) {
    const cents=toCents(row.amount);
    const transfer=String(row.category||'').toLowerCase()==='transfers' ||
      String(row.flow||'').toLowerCase()==='internal transfer' || !!row.vaultId;
    if(!Number.isSafeInteger(cents)||cents===0) return null;
    return {id:row.id,date,cents,label:String(row.nickname||row.description||'Forecast item'),
      kind:transfer?'transfer':cents>0?'income':'expense',certainty:'estimated',source,
      account:row.account,groupId:row.groupId,category:row.category,flow:row.flow,description:row.description,vaultId:row.vaultId,
      isDebtPayment:row.isDebtPayment===true||row.ruleConfig?.isDebtPayment===true||Boolean(row.loanId),afterIncome:row.afterIncome===true,originalDate:row.date,
      ...(row.paycheckScheduledDate ? {paycheckScheduledDate:row.paycheckScheduledDate} : {}),
      isPaycheck:source==='recurring'&&!transfer&&cents>0&&
        (row.groupId || /pay(?:day|check|roll)|salary|wages/i.test(String(row.description||row.label||'')))&&
        (String(row.category||'').toLowerCase()==='income'||String(row.flow||'').toLowerCase()==='income')&&
        !/refund|interest|reimburse/i.test(String(row.description||''))};
  }
  function key(row,day) {
    const label=String(row.description||row.nickname||'').trim().toLowerCase().replace(/\s+/g,' ');
    return label?JSON.stringify([row.account,day,toCents(row.amount),label]):null;
  }
  function staleRecurrence(row, day) {
    const cfg=row.ruleConfig||{};
    if(Array.isArray(cfg.skippedDates)&&cfg.skippedDates.includes(day)) return true;
    if(cfg.endType==='until' && Number.isInteger(dateIndex(cfg.endVal)) && day>cfg.endVal) return true;
    const count=Number(cfg.endVal??cfg.count);
    if((cfg.endType==='count'||(!cfg.endType&&cfg.count!=null))&&Number.isInteger(count)&&count>0&&row.groupId&&typeof row.id==='string'){
      const prefix=row.groupId+'_', ordinal=row.id.startsWith(prefix)?row.id.slice(prefix.length):'';
      if(/^\d+$/.test(ordinal)&&Number(ordinal)>=count) return true;
    }
    return false;
  }
  function templateDates(row,start,end) {
    const cfg=row.ruleConfig||{}, origin=Number.isInteger(dateIndex(cfg.startDate))?cfg.startDate:row.date;
    const originIndex=dateIndex(origin);
    if(!Number.isInteger(originIndex)||originIndex>end) return [];
    const once=!['days','weeks','months','years'].includes(cfg.freq);
    const at0=new Date(originIndex*DAY_MS), y=at0.getUTCFullYear(), m=at0.getUTCMonth(), day=at0.getUTCDate();
    const interval=Math.max(1,Math.trunc(Number(cfg.interval)||1));
    const count=Number(cfg.endVal??cfg.count);
    const limit=once?1:(cfg.endType==='count'||(!cfg.endType&&cfg.count!=null))&&Number.isInteger(count)&&count>0?count:Infinity;
    const until=cfg.endType==='until'&&Number.isInteger(dateIndex(cfg.endVal))?dateIndex(cfg.endVal):Infinity;
    const dates=[];
    let i=0;
    const jump=cfg.freq==='weeks'?interval*7:interval;
    if((cfg.freq==='days'||cfg.freq==='weeks')&&start>originIndex){
      i=Math.max(0,Math.ceil((start-originIndex)/jump));
    } else if((cfg.freq==='months'||cfg.freq==='years')&&start>originIndex) {
      const startDate=new Date(start*DAY_MS), gap=(startDate.getUTCFullYear()-y)*12+startDate.getUTCMonth()-m;
      i=Math.max(0,Math.floor(gap/(cfg.freq==='years'?interval*12:interval)));
    }
    for(;i<limit;i++){
      let time;
      if(once||cfg.freq==='days'||cfg.freq==='weeks') time=originIndex+i*jump;
      else {
        // Keep the original day of month, clamped for short months.
        const offset=m+i*(cfg.freq==='years'?12*interval:interval);
        const d=new Date(0);d.setUTCFullYear(y,offset+1,0);
        const dayInMonth=Math.min(day,d.getUTCDate());
        d.setUTCFullYear(y,offset,dayInMonth);
        time=+d/DAY_MS;
      }
      if(!Number.isInteger(time)||time>Math.min(end,until)) break;
      if(time>=start) dates.push([iso(time),i]);
    }
    return dates;
  }

  // Adapter expects a POSTED ledger balance on the opening date, e.g.
  // app.getBalances('CHECKING').ledger (NOT available). Pending amounts enter
  // this plan once. Overdue pending items lower the opening day; already-posted
  // rows belong to the ledger and are not added again. For the app's expanded
  // schedules, retain their dates and one-time overrides.
  function cfgBase(row) { return Number.isFinite(row.ruleConfig?.baseAmount) ? row.ruleConfig.baseAmount : row.amount; }

  function buildEvents(state,{account='CHECKING',startDate,endDate,pendingAlreadyIncluded=false,extendRecurring=false}={}) {
    const [start,end]=horizon(startDate,endDate);
    const tx=Array.isArray(state?.transactions)?state.transactions:[];
    const pend=Array.isArray(state?.pendingItems)?state.pendingItems:[];
    const rows=[...tx.filter(r=>r&&String(r.status).toLowerCase()==='pending'),...pend];
    const sameAccount=r=>r&&r.account===account&&!r.deletedAt;
    const postedKeys=new Map();
    for(const r of tx){
      if(!sameAccount(r)||String(r.status).toLowerCase()!=='posted') continue;
      const k=key(r,r.date);if(k)postedKeys.set(k,(postedKeys.get(k)||0)+1);
    }
    const pendingKeys=new Map(), out=[], seenPending=new Set();
    for (const row of rows) {
      if(!sameAccount(row)||(row.status&&String(row.status).toLowerCase()!=='pending')) continue;
      if(row.id&&seenPending.has(row.id)) continue;
      if(row.id) seenPending.add(row.id);
      const d=dateIndex(row.date);
      if(d>end) continue;
      const date=d>=start?row.date:startDate;
      const event=rowEvent(row,date,'pending');
      if(!event) continue;
      const k=key(row,row.date);
      if(k)pendingKeys.set(k,(pendingKeys.get(k)||0)+1);
      if(!pendingAlreadyIncluded)out.push(event);
    }
    const estimated=tx.filter(r=>sameAccount(r)&&['estimated','planned','scheduled'].includes(String(r.status).toLowerCase()));
    const expandedGroups=new Set(estimated.filter(r=>!r.isTemplate&&r.groupId).map(r=>r.groupId));
    const seenEstimated=new Set(), tails=new Map(), emittedByGroup=new Set();
    const activeOverrides=new Set(estimated.filter(r=>r.paycheckScheduledDate).map(r=>JSON.stringify([r.groupId,r.paycheckScheduledDate])));
    const matchedAdjustments=new Set(), reservedDeposits=new Set(), checkedGroups=new Set();
    for(const row of estimated){
      if(!row.groupId||checkedGroups.has(row.groupId)) continue;
      checkedGroups.add(row.groupId);
      for(const [scheduled,pay] of Object.entries(row.ruleConfig?.paycheckOverrides||{})){
        const slot=JSON.stringify([row.groupId,scheduled]);
        if(activeOverrides.has(slot)||!Number.isInteger(dateIndex(scheduled))||!Number.isInteger(dateIndex(pay?.date))
          ||!Number.isFinite(pay?.amount)||pay.amount<=0)continue;
        const k=key({...row,amount:Number(cfgBase(row))<0?-pay.amount:pay.amount},pay.date);
        const posted=tx.find(r=>sameAccount(r)&&String(r.status).toLowerCase()==='posted'&&!reservedDeposits.has(r)&&k&&key(r,r.date)===k);
        if(posted){
          reservedDeposits.add(posted);
          matchedAdjustments.add(slot);
          postedKeys.set(k,postedKeys.get(k)-1);
        }
      }
    }
    const slotDate=row=>row.paycheckScheduledDate||row.date;
    function recurrenceStart(row, first) {
      return Object.entries(row.ruleConfig?.paycheckOverrides||{}).reduce((pos,[scheduled,pay])=>{
        const from=dateIndex(scheduled), move=dateIndex(pay?.date);
        return Number.isInteger(from)&&move>=start&&move<=end ? Math.min(pos,from) : pos;
      },first);
    }
    function emitScheduled(row, date, i) {
      const cfg=row.ruleConfig||{};
      const pay=cfg.paycheckOverrides?.[date];
      const adjusted=Number.isInteger(dateIndex(pay?.date))&&Number.isFinite(pay?.amount)&&pay.amount>0;
      if(matchedAdjustments.has(JSON.stringify([row.groupId,date])))return;
      const override=cfg.amountOverrides?.[date];
      const amount=adjusted?(Number(cfgBase(row))<0?-pay.amount:pay.amount):Number.isFinite(override)?override:cfgBase(row);
      const next={...row,id:row.groupId?row.groupId+'_'+i:row.id,date:adjusted?pay.date:date,amount};
      if(adjusted)next.paycheckScheduledDate=date;
      else delete next.paycheckScheduledDate;
      emit(next,next.date);
    }
    function emit(row,date) {
      const d=dateIndex(date);
      if(!(d>=start&&d<=end)||staleRecurrence(row,row.paycheckScheduledDate||date)) return;
      const k=key(row,date);
      if(k&&postedKeys.get(k)>0){postedKeys.set(k,postedKeys.get(k)-1);return;}
      if(k&&pendingKeys.get(k)>0){pendingKeys.set(k,pendingKeys.get(k)-1);return;}
      const event=rowEvent(row,date,'recurring');
      if(event){
        const groupKey=row.groupId?JSON.stringify([row.groupId,row.paycheckScheduledDate||date]):null;
        if(extendRecurring&&groupKey&&emittedByGroup.has(groupKey))return;
        if(groupKey)emittedByGroup.add(groupKey);
        out.push(event);
      }
    }
    for(const row of estimated) {
      if(row.id&&seenEstimated.has(row.id)) continue;
      if(row.id)seenEstimated.add(row.id);
      if(!row.isTemplate){
        if(extendRecurring&&row.groupId){
          const prior=tails.get(row.groupId);
          if(!prior||slotDate(row)>slotDate(prior))tails.set(row.groupId,row);
        }
        emit(row,row.date);continue;
      }
      if(row.groupId&&expandedGroups.has(row.groupId))continue;
      for(const [date,i] of templateDates(row,recurrenceStart(row,start),end)) emitScheduled(row,date,i);
    }
    // The app materializes a limited number of Calendar entries. For longer
    // Forecaster ranges, continue known rules beyond the last materialized date.
    // Do not replace materialized dates or fabricate occurrences for undated rules.
    if(extendRecurring)for(const row of tails.values()){
      const cfg=row.ruleConfig||{}, tail=dateIndex(slotDate(row));
      if(!Number.isInteger(tail)||tail>=end||!Number.isInteger(dateIndex(cfg.startDate))||!['days','weeks','months','years'].includes(cfg.freq))continue;
      const match=String(row.description||row.nickname||'').trim().toLowerCase();
      const confirmedDates=new Set(match?tx.filter(t=>sameAccount(t)&&!reservedDeposits.has(t)&&String(t.status).toLowerCase()==='posted'&&Math.sign(Number(t.amount))===Math.sign(Number(row.amount))&&String(t.description||t.nickname||'').trim().toLowerCase()===match).map(t=>typeof t.date==='string'?(cfg.freq==='months'||cfg.freq==='years'?t.date.slice(0,7):t.date):''):[]);
      for(const [date,i] of templateDates(row,Math.max(recurrenceStart(row,start),tail+1),end)){
        if(!cfg.paycheckOverrides?.[date] && confirmedDates.has(cfg.freq==='months'||cfg.freq==='years'?date.slice(0,7):date))continue;
        emitScheduled(row,date,i);
      }
    }
    return out.sort((a,b)=>a.date.localeCompare(b.date));
  }
  return {simulate,group,earliestDate,buildEvents,localDate,addDays,toCents};
})();
if(typeof module!=='undefined'&&module.exports) module.exports=MoneyPlan;
