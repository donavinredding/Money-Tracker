'use strict';
const ForecasterUI = (() => {
  const usd = new Intl.NumberFormat('en-US', {style:'currency', currency:'USD'});
  const shortDate = new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
  const monthDate = new Intl.DateTimeFormat('en-US',{month:'long',year:'numeric',timeZone:'UTC'});
  const axisDollars = new Intl.NumberFormat('en-US',{notation:'compact',maximumFractionDigits:1});
  const selections = new WeakMap();
  const monthTick=new Intl.DateTimeFormat('en-US',{month:'short',year:'2-digit',timeZone:'UTC'});
  const groupTick=new Intl.DateTimeFormat('en-US',{month:'long',year:'numeric',timeZone:'UTC'});
  const rangeSelections = new WeakMap();
  const snowballSelections = new WeakMap();
  const rangeMax={days:3660,weeks:522,months:120,years:10};
  const debtMatcher=/\b(mortgage|mtg|loan|credit[ -]?card|car payment|vehicle payment|debt payment)\b/i;
  const exclusions=/\b(insurance|escrow only|property tax|refund|reimbursement)\b/i;
  const debtKey=e=>e.groupId?'group:'+e.groupId:'label:'+String(e.description||e.label||'').trim().toLowerCase();
  function scheduledDebt(e){
    if(e.source!=='recurring'||e.cents>=0||e.vaultId)return false;
    const label=[e.category,e.description,e.label].filter(Boolean).join(' ');
    return Boolean(e.isDebtPayment||debtMatcher.test(label)&&!exclusions.test(label));
  }

  const longDate = new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
  const fmt = n => usd.format((Number(n)||0)/100);
  const labelDate=(s,full=false)=>typeof s==='string'&&valid(s)?(full?longDate:shortDate).format(new Date(s+'T00:00:00Z')):'—';
  const valid=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s+'T00:00:00Z'))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
  const today=()=>{const n=new Date();return [n.getFullYear(),String(n.getMonth()+1).padStart(2,'0'),String(n.getDate()).padStart(2,'0')].join('-');};
  const addDays=(s,n)=>{const d=new Date(s+'T00:00:00Z');d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10);};
  const addMonths=(s,n)=>{const [y,m,day]=s.split('-').map(Number);const d=new Date(Date.UTC(y,m-1+n,1));const last=new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,0)).getUTCDate();d.setUTCDate(Math.min(day,last));return d.toISOString().slice(0,10);};
  const cash=v=>{if(typeof v!=='string'||!/^\d+(?:\.\d{1,2})?$/.test(v.trim()))return null;const n=Math.round(Number(v)*100);return Number.isSafeInteger(n)&&n<=10000000000?n:null;};
  const el=(tag, cls, text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
  const add=(parent,tag,cls,text)=>parent.appendChild(el(tag,cls,text));
  const safeNumber=(v,back=0)=>Number.isSafeInteger(v)?v:back;
  const figure=(parent,key,value)=>{const c=add(parent,'div','mp-stat');add(c,'span','',key);add(c,'strong','',value);return c;};
  const select=(name,choices,value)=>{const n=el('select');n.name=name;for(const [v,t] of choices)n.add(new Option(t,v));n.value=value;return n;};
  const field=(parent,label,node)=>{const l=add(parent,'label','mp-field');add(l,'span','',label);l.append(node);return node;};
  const btn=(parent,text,click,cls='btn')=>{const n=add(parent,'button',cls,text);n.type='button';n.addEventListener('click',click);return n;};
  const num=(name,value='',opts={})=>{const i=el('input');i.type=opts.type||'number';i.name=name;i.value=value;if(i.type==='number'){i.inputMode='decimal';i.step=opts.step||'0.01';i.min=opts.min||'0';if(opts.max)i.max=opts.max;}return i;};
  const textInput=(name,val,placeholder)=>{const i=el('input');i.type='text';i.name=name;i.maxLength=64;i.value=val||'';i.placeholder=placeholder||'';return i;};
  const details=(p,label)=>{const d=add(p,'details','mp-details');add(d,'summary','',label);return d;};
  const canDeposit=e=>e.cents>0&&e.kind==='income';
  const isPayday=e=>canDeposit(e)&&!!e.isPaycheck;
  const kinds=[['purchase','One-time purchase or expense'],['monthly','Add bill or subscription'],['income','Add job or income'],['pay-change','Change paycheck'],['job-end','End job'],['job-replace','Replace job'],['bill-end','Remove bill or subscription'],['split','Split a purchase across paychecks'],['delay','Delay an upcoming paycheck'],['debt','Extra debt payment']];
  const substitutions=new Set(['pay-change','job-end','job-replace','bill-end']);
  const units=[['days','Days'],['weeks','Weeks'],['months','Months'],['years','Years']];
  const classicAdd=[['classic-paycheck','Change an existing paycheck'],['classic-bill','Change an existing bill'],['classic-custom','Monthly estimate only'],['classic-loan','Hypothetical regular loan payment']];
  const dayGap=(later,earlier)=>(Date.parse(later+'T00:00:00Z')-Date.parse(earlier+'T00:00:00Z'))/86400000;
  const monthGap=(a,b)=>(Number(a.slice(0,4))-Number(b.slice(0,4)))*12+Number(a.slice(5,7))-Number(b.slice(5,7));
  const rangeEnd=(start,{count,unit})=>unit==='days'||unit==='weeks'
    ?addDays(start,count*(unit==='weeks'?7:1)-1)
    :addDays(addMonths(start,count*(unit==='years'?12:1)),-1);
  const groupByLength=length=>length<=14?'day':length<=93?'week':length<=731?'month':'year';
  function repetition(p){
    if(p.kind==='debt'&&p.frequency!=='monthly'&&p.frequency!=='repeat'||p.kind==='income'&&p.frequency==='once'||!['monthly','income','debt'].includes(p.kind))return null;
    const rule=p.repeat||{}, count=Number(rule.every);
    return {every:Number.isInteger(count)&&count>=1&&count<=3650?count:1,unit:units.some(x=>x[0]===rule.unit)?rule.unit:'months',until:valid(rule.until)?rule.until:null};
  }
  function repeatedDates(p,start,end){
    const r=repetition(p);
    if(!r)return [p.date];
    end=r.until&&r.until<end?r.until:end;
    if(p.date>end||start>end)return [];
    const dayStep=r.unit==='days'?r.every:r.unit==='weeks'?7*r.every:0;
    const monthStep=r.unit==='years'?12*r.every:r.every;
    const first=dayStep?Math.max(0,Math.ceil(dayGap(start,p.date)/dayStep)):Math.max(0,Math.floor(monthGap(start,p.date)/monthStep));
    const dates=[];
    for(let n=first;n<first+3661;n++){
      const d=dayStep?addDays(p.date,n*dayStep):addMonths(p.date,n*monthStep);
      if(!valid(d)||d>end)break;
      if(d>=start)dates.push(d);
    }
    return dates;
  }
  function monthlyEquivalent(p){
    const r=repetition(p);
    if(!r||substitutions.has(p.kind))return 0;
    const occasions={days:365.2425/12,weeks:365.2425/84,months:1,years:1/12}[r.unit]/r.every;
    return occasions*p.cents/100*(p.kind==='income'?1:-1);
  }
  function cadenceText(p){
    const r=repetition(p);
    return r?'Every '+r.every+' '+(r.every===1?r.unit.slice(0,-1):r.unit)+(r.until?' · ends '+labelDate(r.until,true):''):'';
  }

  function cleanPlans(state){
    if(!Array.isArray(state.planningScenarios))return [];
    return state.planningScenarios.filter(p=>p&&typeof p.id==='string'&&typeof p.name==='string'&&valid(p.date)&&kinds.some(k=>k[0]===p.kind)&&(['delay','job-end','bill-end'].includes(p.kind)||Number.isSafeInteger(p.cents)&&p.cents>0&&p.cents<=10000000000)).slice(0,24);
  }
  function debtTerms(loan,app){
    const payment=typeof app.getLoanPI==='function'?app.getLoanPI(loan):Math.max(0,(Number(loan.currentPayment??loan.minPayment)||0)-(Number(loan.escrow)||0));
    return {label:String(loan.name||'Debt'),balanceCents:Math.round((Number(loan.balance)||0)*100),apr:Number(loan.rate)||0,requiredCents:Math.round(payment*100)};
  }

  function cardTerms(card){
    const promoCents=MoneyCards.cents(card.promo?.balance);
    return {id:String(card.id),label:String(card.name||'Credit card'),balanceCents:MoneyCards.cents(card.regularBalance)+promoCents,
      apr:Number(card.apr)||0,requiredCents:MoneyCards.cents(card.minimumPayment),
      card:{dueDate:card.dueDate,promoCents,expires:card.promo?.expires,shareCents:MoneyCards.cents(card.promo?.plannedShare)}};
  }
  const classicTypes=new Set(['custom','recurring','paycheck','bill','loan']);
  const classicRows=input=>Array.isArray(input)?input.filter(s=>s&&typeof s.id==='string'&&classicTypes.has(s.type||'custom')):[];
  function effectiveClassic(input){
    const groups=new Set();
    return classicRows(input).filter(s=>{
      if(!s.active)return false;
      if(s.type==='bill'||s.type==='paycheck'){
        if(!s.groupId||groups.has(s.groupId))return false;
        groups.add(s.groupId);
      }
      return true;
    });
  }

  function datedClassicDates(s,ctx){
    if(!valid(s.forecastStart)||s.forecastStart>ctx.endDate)return [];
    const raw=Number(s.frequency?.interval);
    const interval=Number.isInteger(raw)&&raw>0?Math.min(raw,12000):1;
    const unit=s.type==='loan'?'months':s.frequency?.freq||'months';
    const between=(a,b)=>(Date.parse(a+'T00:00:00Z')-Date.parse(b+'T00:00:00Z'))/86400000;
    const days=unit==='days'?interval:unit==='weeks'?7*interval:0;
    const months=unit==='years'?12*interval:interval;
    const monthBetween=(a,b)=>(Number(a.slice(0,4))-Number(b.slice(0,4)))*12+Number(a.slice(5,7))-Number(b.slice(5,7));
    const cursor=days?Math.max(0,Math.ceil(between(ctx.startDate,s.forecastStart)/days)):Math.max(0,Math.floor(monthBetween(ctx.startDate,s.forecastStart)/months));
    const dates=[];
    for(let i=cursor;i<cursor+3661;i++){
      const date=days?addDays(s.forecastStart,i*days):addMonths(s.forecastStart,i*months);
      if(!valid(date)||date>ctx.endDate)break;
      if(date>=ctx.startDate)dates.push(date);
    }
    return dates;
  }

  function classicImpact(ctx,rows,app){
    const effective=effectiveClassic(rows), notes=[], extra=[], linked=new Map();
    const affects=new Set();
    for(const s of rows.filter(p=>p.active&&!effective.includes(p))){
      notes.push(String(s.name||'Scenario')+': another enabled scenario already adjusts the same scheduled item, or the link is missing.');
    }
    for(const s of effective){
      const name=String(s.name||'Scenario');
      if(s.type==='paycheck'||s.type==='bill'){
        const sign=s.type==='paycheck'?1:-1;
        const amount=Math.round(Math.abs(Number(s.amount))*100)*sign;
        if(!Number.isSafeInteger(amount)||!ctx.events.some(e=>e.source==='recurring'&&e.groupId===s.groupId&&Math.sign(e.cents)===sign&&e.kind!=='transfer')){
          notes.push(name+': no matching Checking dates in this forecast.');
          continue;
        }
        if(amount!==0&&ctx.events.some(e=>e.source==='recurring'&&e.groupId===s.groupId&&Math.sign(e.cents)===sign&&e.kind!=='transfer'&&e.cents!==amount))affects.add(s.id);
        if(amount===0)affects.add(s.id);
        linked.set(s.groupId,{name,sign,amount});
        continue;
      }
      if(!valid(s.forecastStart)){notes.push(name+': monthly estimate only until you set a start date.');continue;}
      const dollars=s.type==='loan'?app.computeScenarioImpact(s):Number(s.amount);
      const cents=Math.round(Number(dollars)*100), dates=datedClassicDates(s,ctx);
      if(!Number.isSafeInteger(cents)||!cents){notes.push(name+': no nonzero amount to add to the graph.');continue;}
      if(!dates.length){notes.push(name+': no occurrences in this forecast window.');continue;}
      if(cents>0&&!ctx.includePay){notes.push(name+': estimated pay is turned off.');continue;}
      affects.add(s.id);
      dates.forEach(date=>extra.push({date,cents,label:name,kind:cents>0?'income':'expense',certainty:'estimated'}));
    }
    const events=ctx.events.map(e=>{
      const mod=e.source==='recurring'&&e.kind!=='transfer'?linked.get(e.groupId):null;
      return mod&&mod.sign===Math.sign(e.cents)?{...e,cents:mod.amount,label:e.label+' ('+mod.name+')'}:e;
    });
    return {events,extra,notes,affects};
  }

  function mount(root,app){
    const st=app.state;
    if(!snowballSelections.has(st))snowballSelections.set(st,{});
    const snowballState=snowballSelections.get(st), demoSnowball={};
    const monthly=document.getElementById('forecasterMonthlyTemplate')?.content.firstElementChild?.cloneNode(true);
    let {range={count:1,unit:'months'},grain='week'}=rangeSelections.get(st)||{};
    let sample=false,includePay=true,includeDebt=true,sampleDebt=true,highlight=null;
    let draft=null, preview=null, focusDate=null, month=null;
    let savedOpen=false, settingsOpen=false, tableOpen=false, debtOpen=false, linksOpen=false;
    let calendarOpen=false, exploreOpen=false, moveOpen=false;
    if(!selections.has(st))selections.set(st,new Set());
    const realEnabled=selections.get(st);
    const sampleEnabled=new Set(['sample-buy','sample-car']);
    const enabled=()=>sample?sampleEnabled:realEnabled;
    const debtOn=()=>sample?sampleDebt:includeDebt;
    const loans=()=>Array.isArray(st.loans)?st.loans.filter(l=>l&&l.id!=null):[];
    let debtModel;
    const debtLinks=()=>sample?[]:debtModel.active;
    const isCard=id=>!sample&&debtModel.byDebt.get(String(id))?.kind==='card';
    const savedTerms=()=>sample?[samplePlans[1].debt].map(d=>({...d,id:'sample-car-debt'}))
      :[...debtModel.byDebt.values()].map(d=>d.kind==='card'?cardTerms(d.record):{id:d.id,...debtTerms(d.record,app)});
    const loanLinks=()=>debtLinks().filter(link=>debtModel.byDebt.get(link.loanId)?.modelsPayoff);
    const projected=(normal,extra)=>typeof MoneyPayoff==='undefined'||!debtOn()||!loanLinks().length
      ?{events:normal,extras:extra,milestones:[],results:[],notes:[]}
      :MoneyPayoff.linkedPayments(normal,extra,loans(),loanLinks(),sourceDay);

    const debtOverride=()=>new Map(Array.isArray(st.planningDebtOverrides)?st.planningDebtOverrides.filter(row=>Array.isArray(row)&&typeof row[0]==='string'&&typeof row[1]==='boolean'):[]);

    const focus=(key)=>(root.querySelector(key)||document.querySelector('.remake-dialog '+key))?.focus({preventScroll:true});
    const touchDate=date=>{focusDate=date;month=date.slice(0,7)+'-01';};
    const limit=(date,ctx)=>date<ctx.startDate?ctx.startDate:date>ctx.endDate?ctx.endDate:date;
    const sourceDay=today();
    const demoDay='2027-04-06';
    const rangeStart=()=>sample?demoDay:sourceDay;
    const maxViewEnd=()=>addDays(rangeStart(),3659);
    const startOfView=()=>range.from>=rangeStart()&&range.from<=maxViewEnd()?range.from:rangeStart();
    const endOfView=()=>{
      const start=startOfView();
      const end=range.to>=start?range.to:rangeEnd(start,range);
      return end>maxViewEnd()?maxViewEnd():end;
    };
    const showYear=()=>startOfView().slice(0,4)!==endOfView().slice(0,4);
    function setRange(count,unit,from,to){
      range={count,unit,from,to};
      grain=groupByLength(dayGap(endOfView(),startOfView())+1);
      if(!sample)rangeSelections.set(st,{range,grain});
    }
    function applyView(scrollFocus){
      if(!focusDate||focusDate<startOfView())touchDate(startOfView());
      else if(focusDate>endOfView())touchDate(endOfView());
      paint();focus(scrollFocus);
    }
    function lengthFields(form,countName,unitName,current){
      const count=field(form,'Length',num(countName,current.count,{min:1,max:rangeMax[current.unit],step:'1'}));
      count.setAttribute('aria-label','Forecast length');
      count.required=true;count.inputMode='numeric';
      const unit=field(form,'Unit',select(unitName,units,current.unit));
      unit.setAttribute('aria-label','Forecast unit');
      unit.addEventListener('change',()=>{count.max=rangeMax[unit.value];});
      return {count,unit};
    }
    function rangeControls(parent){
      const form=add(parent,'form','mp-range-form');
      form.setAttribute('aria-label','Forecast range');
      const {count,unit}=lengthFields(form,'rangeCount','rangeUnit',range);
      const apply=add(form,'button','btn','Apply range');apply.type='submit';apply.dataset.applyRange='yes';
      form.addEventListener('submit',e=>{
        e.preventDefault();
        if(!count.validity.valid)return;
        setRange(count.valueAsNumber,unit.value);
        applyView('[data-apply-range]');
      });
      return form;
    }
    function dateControls(parent,actions){
      const pane=add(parent,'form','mp-date-form mp-card');pane.hidden=true;pane.id='mp-exact-range';
      pane.setAttribute('aria-label','Choose graph dates');
      const open=btn(actions,'Choose dates',()=>{
        pane.hidden=!pane.hidden;
        open.setAttribute('aria-expanded',String(!pane.hidden));
        if(!pane.hidden)pane.querySelector('[name=viewFrom]').focus();
      },'btn');
      open.dataset.chooseDates='yes';open.setAttribute('aria-controls',pane.id);open.setAttribute('aria-expanded','false');
      const start=add(pane,'div','mp-date-fields');
      const from=field(start,'From',num('viewFrom',startOfView(),{type:'date'}));
      from.required=true;from.min=rangeStart();from.max=maxViewEnd();
      btn(start,'Use today',()=>{from.value=rangeStart();sync();from.focus();},'btn');
      const mode=field(pane,'End by',select('viewEndMode',[['date','Date'],['length','Length after start']],range.from&&!range.to?'length':'date'));
      mode.setAttribute('aria-label','End by');
      const to=field(pane,'To',num('viewTo',endOfView(),{type:'date'}));
      to.max=maxViewEnd();
      const lengthRow=add(pane,'div','mp-date-fields');
      const {count,unit}=lengthFields(lengthRow,'viewCount','viewUnit',range);
      const error=add(pane,'p','mp-warn');error.setAttribute('role','status');
      const button=add(pane,'button','btn btn-primary','Apply dates');button.type='submit';
      function sync(){
        const byDate=mode.value==='date';
        to.min=from.value||rangeStart();to.closest('label').hidden=!byDate;to.disabled=!byDate;to.required=byDate;
        lengthRow.hidden=byDate;count.disabled=byDate;unit.disabled=byDate;
        error.textContent='';
      }
      from.addEventListener('change',sync);mode.addEventListener('change',sync);sync();
      pane.addEventListener('submit',e=>{
        e.preventDefault();
        if(!pane.reportValidity())return;
        const byDate=mode.value==='date', end=byDate?to.value:rangeEnd(from.value,{count:count.valueAsNumber,unit:unit.value});
        if(!valid(end)||end<from.value||end>maxViewEnd()){
          error.textContent='Choose an end on or before '+labelDate(maxViewEnd(),true)+'.';return;
        }
        setRange(byDate?range.count:count.valueAsNumber,byDate?range.unit:unit.value,from.value,byDate?end:undefined);
        applyView('[data-choose-dates]');
      });
    }
    function crop(sim){
      const start=startOfView();
      if(start===sim.startDate)return sim;
      const days=sim.days.slice(dayGap(start,sim.startDate));
      const openingCents=days[0].openingCents;
      const low=days.reduce((best,day)=>day.lowCents<best.lowCents?day:best,days[0]);
      return {...sim,startDate:start,openingCents,days,lowCents:low.lowCents,lowDate:low.date,
        belowBufferCents:Math.max(0,sim.bufferCents-low.lowCents)};
    }
    const sampleEvents=[
      {date:'2027-04-09',cents:-28000,label:'Upcoming bills',kind:'expense',certainty:'planned'},
      {date:'2027-04-12',cents:70000,label:'Expected payday',kind:'income',certainty:'estimated',isPaycheck:true},
      {date:'2027-04-26',cents:70000,label:'Expected payday',kind:'income',certainty:'estimated',isPaycheck:true}
    ];
    const samplePlans=[
      {id:'sample-buy',name:'Buy now',kind:'purchase',date:demoDay,cents:30000},
      {id:'sample-car',name:'Extra car payment',kind:'debt',date:'2027-04-12',cents:10000,afterIncome:true,frequency:'once',debt:{label:'Sample car loan',balanceCents:100000,apr:6,requiredCents:10000}}
    ];
    let editorOpen=false;
    const baseBuffer=()=>sample?10000:Math.max(0,safeNumber(st.planningBufferCents,10000));
    const core=(long=false)=>{
      const startDate=sample?demoDay:sourceDay;
      const endDate=long?maxViewEnd():endOfView();
      const posted=sample?[]:app.getOrderedLedger('CHECKING').filter(t=>!['pending','estimated','planned','scheduled'].includes(String(t.status||'').toLowerCase()));
      const ending=posted.at(-1)?.balance;
      const opening=ending!=null&&String(ending).trim()&&Number.isFinite(Number(ending))
        ?Number(ending)
        :(Number(st.accounts.CHECKING?.verifiedBalance)||0)+posted.reduce((sum,t)=>sum+(Number(t.amount)||0),0);
      const openingCents=sample?62000:Math.round(opening*100);
      const all=sample?sampleEvents.filter(e=>e.date<=endDate):MoneyPlan.buildEvents(st,{account:'CHECKING',startDate,endDate,extendRecurring:true});
      const overrides=debtOverride();
      const eligible=e=>e.source==='recurring'&&e.cents<0&&!e.vaultId&&e.kind!=='transfer';
      const groups=new Set(debtLinks().map(l=>l.groupId));
      const debt=e=>eligible(e)&&(groups.has(String(e.groupId))||(overrides.get(debtKey(e))??scheduledDebt(e)));
      const bills=new Map();
      for(const e of all.filter(eligible)){
        const key=debtKey(e);
        if(!bills.has(key))bills.set(key,{name:e.label,automatic:scheduledDebt(e),linked:groups.has(String(e.groupId)),selected:debt(e)});
      }
      // Don't change the actual opening balance or remove pending payments.
      // Only future scheduled payments are removed for the what-if view.
      const paid=all.filter(e=>debtOn()||!debt(e));
      const events=includePay?paid:paid.filter(e=>!canDeposit(e)||e.certainty==='posted');
      return {startDate,endDate,openingCents,bufferCents:baseBuffer(),all,includePay,events,bills,excludedDebt:all.length-paid.length};
    };
    function evaluate(core,p,{quoteDebt=true}={}){
      const {startDate,endDate}=core;
      let events=core.events,scenarioEvents=[],note='',debts=[];
      const debit=(date,cents,suffix='')=>({date,cents:-cents,label:p.name+suffix,kind:p.kind==='debt'?'debt':'purchase',certainty:'planned',afterIncome:!!p.afterIncome});
      if(substitutions.has(p.kind)){
        const recipient=e=>e.source==='recurring'&&String(e.groupId)===p.groupId&&(p.kind==='bill-end'?e.kind==='expense':isPayday(e));
        if(p.kind==='pay-change')events=events.map(e=>recipient(e)&&e.date>=p.date?{...e,cents:p.cents,label:p.name}:e);
        else events=events.filter(e=>!recipient(e)||e.date<p.date);
        if(p.kind==='job-replace'&&core.includePay)scenarioEvents=repeatedDates({...p,date:p.firstNewPayday},startDate,endDate).map(date=>({date,cents:p.cents,label:p.name,kind:'income',certainty:'estimated',isPaycheck:true}));
      }
      if (p.kind==='purchase') scenarioEvents=[debit(p.date,p.cents)];
      if(p.kind==='monthly')scenarioEvents=repeatedDates(p,startDate,endDate).map(d=>debit(d,p.cents));
      if(p.kind==='income'){
        if(!core.includePay)note='Estimated pay is turned off.';
        else scenarioEvents=repeatedDates(p,startDate,endDate).map(date=>({date,cents:p.cents,label:p.name,kind:'income',certainty:'estimated'}));
      }
      const payDates=()=>[...new Set(core.events.filter(e=>isPayday(e)&&e.date>=p.date).map(e=>e.date))].sort();
      if (p.kind==='split') {
        const count=Math.max(2,Math.min(16,p.count||2)), dates=payDates().slice(0,count);
        if(dates.length<count)note='Not enough paydays in this window to model the full split.';
        scenarioEvents=dates.map((d,i)=>({...debit(d,Math.floor(p.cents/count)+(i<p.cents%count?1:0),' · part '+(i+1)+' of '+count),afterIncome:true}));
      }
      if (p.kind==='delay') {
        const pidx=events.findIndex(e=>e.date===p.date&&isPayday(e)&&e.certainty!=='posted');
        if(pidx<0)note='That estimated paycheck is no longer in this forecast.';
        else events=events.map((e,i)=>i===pidx?{...e,date:addDays(e.date,Math.max(1,Math.min(60,p.count||7))),label:e.label+' (delayed)'}:e);
      }
      if (p.kind==='debt') {
        const after=p.afterIncome||p.frequency==='payday';
        const dates=p.frequency==='payday'?payDates():repeatedDates(p,startDate,endDate);
        if(!dates.length)note=p.frequency==='payday'?'No configured paydays match this window.':'No extra payments occur in this forecast window.';
        const primary=Math.round(p.cents*(p.debtSecond?(p.splitPercent||100):100)/100), secondary=p.cents-primary;
        if(p.debt?.id&&p.debt.id!=='manual'||p.debtSecond?.id&&p.debtSecond.id!=='manual'){
          const tagged=(date,amount,term)=>({...debit(date,amount),afterIncome:!!after,...(term?.id&&term.id!=='manual'?{loanId:String(term.id)}:{})});
          scenarioEvents=dates.flatMap(d=>[...(primary?[tagged(d,primary,p.debt)]:[]),...(secondary?[tagged(d,secondary,p.debtSecond)]:[])]);
        }else scenarioEvents=dates.map(d=>({...debit(d,p.cents),afterIncome:!!after}));
        if([p.debt,p.debtSecond].some(t=>t&&(t.card||isCard(t.id))))note=[note,'Card extras change Checking only. Use Debt snowball to compare card payoff and promo deadlines.'].filter(Boolean).join(' ');
        if(quoteDebt)debts=[{terms:p.debt,extraCents:primary},...(p.debtSecond&&secondary>0?[{terms:p.debtSecond,extraCents:secondary}]:[])].flatMap(({terms,extraCents})=>{
          if(!terms||terms.card||isCard(terms.id)||!extraCents||typeof MoneyDebt==='undefined')return [];
          const quoteDates=repetition(p)?repeatedDates(p,startDate,addDays(addMonths(startDate,120),-1)):dates.filter(date=>date>=startDate);
          try{
            const quote=MoneyDebt.compare({...terms,asOfDate:startDate,firstPaymentDate:p.firstPaymentDate||undefined,
              extraCents:0,extraEvents:quoteDates.map(date=>({date,cents:extraCents}))});
            return [{quote,terms,extraCents}];
          }catch{return [];}
        });
      }
      if (p.kind!=='delay'&&p.date>endDate)note='This plan starts after the current forecast window.';
      return {p,events,scenarioEvents,note,debts};
    }
    function calculate(core,p){
      const r=evaluate(core,p);
      return {...r,sim:MoneyPlan.simulate({...core,events:r.events,scenarioEvents:r.scenarioEvents})};
    }
    function combined(core,plans,classic,viewCore=core){
      const original=core.events;
      let events=classic.events;
      const notes=[...classic.notes], delayed=new Set(), dueEvents=[...classic.extra];
      for(const p of plans.filter(plan=>plan.kind==='delay')){
        const i=original.findIndex(e=>e.date===p.date&&isPayday(e)&&e.certainty!=='posted');
        if(i<0){notes.push(p.name+': no estimated paycheck on that date.');continue;}
        if(delayed.has(i)){notes.push(p.name+': this paycheck already has a delay enabled. It was moved only once.');continue;}
        delayed.add(i);
        events=events.map((e,j)=>i===j?{...e,date:addDays(e.date,Math.max(1,Math.min(60,p.count||7))),label:e.label+' (delayed by '+p.name+')'}:e);
      }
      // Apply only to scheduled occurrences; do not change pending or posted activity.
      const editedGroups=new Set();
      for(const p of plans.filter(p=>substitutions.has(p.kind))){
        if(editedGroups.has(p.groupId)){notes.push(p.name+': another enabled scenario already changes that schedule.');continue;}
        editedGroups.add(p.groupId);
        const amended=evaluate({...core,events},p,{quoteDebt:false});
        events=amended.events;dueEvents.push(...amended.scenarioEvents);
      }
      // First resolve paycheck dates, then use those dates for any plan tied to payday.
      // Only scenario events are added; the base ledger is simulated once.
      for(const p of plans.filter(plan=>plan.kind!=='delay'&&!substitutions.has(plan.kind))){
        const r=evaluate({...core,events},p,{quoteDebt:false});
        if(r.note)notes.push(p.name+': '+r.note);
        dueEvents.push(...r.scenarioEvents);
      }
      const model=projected(events,dueEvents);
      return {sim:MoneyPlan.simulate({...viewCore,events:model.events,scenarioEvents:model.extras}),notes:[...notes,...model.notes],model};
    }
    function form(parent,core){
      if(!editorOpen)return;
      const f=add(parent,'form','mp-editor');f.noValidate=true;
      const d=draft||{id:null,kind:'job-replace',date:core.startDate,cents:0};
      add(f,'h3','',d.id?'Edit scenario':'Add scenario');
      const grid=add(f,'div','mp-form-grid');
      const kind=field(grid,'Scenario type',select('kind',d.id||sample?kinds:[...kinds,...classicAdd],d.kind));
      field(grid,'Scenario name',textInput('name',d.name,'e.g. New position'));
      const date=field(grid,'Start date',num('date',d.date,{type:'date'}));date.min=core.startDate;
      const amt=field(grid,'Amount ($)',num('amount',d.cents?d.cents/100:''));
      const after=el('input');after.name='after';after.type='checkbox';after.checked=!!d.afterIncome;
      const afterLabel=add(grid,'label','mp-check');afterLabel.append(after,document.createTextNode(' Only spend after income is available that day'));
      const fields=add(f,'div','mp-form-grid mp-extra');
      const help=add(f,'p','mp-muted');
      let paycheckInputs=d.paycheckInputs||null;
      const repeatEditor=(parent)=>{
        const wrap=add(parent,'div','mp-form-grid mp-repeat-fields'), r=repetition(d);
        field(wrap,'Repeat every',num('repeatEvery',r?.every||1,{step:'1',min:'1',max:'3650'}));
        field(wrap,'Unit',select('repeatUnit',units,r?.unit||'months'));
        const until=field(wrap,'End date (optional)',num('repeatUntil',r?.until||'',{type:'date'}));
        until.min=date.value||core.startDate;
        return wrap;
      };
      const classicMode=()=>kind.value.startsWith('classic-');
      const renderFields=()=>{
        const k=kind.value;fields.replaceChildren();amt.closest('label').hidden=['delay','job-end','bill-end'].includes(k)||classicMode();date.closest('label').hidden=classicMode();afterLabel.hidden=['split','delay','income'].includes(k)||classicMode()||substitutions.has(k);
        date.previousElementSibling.textContent=k==='job-end'||k==='job-replace'?'First old payday to skip':k==='bill-end'?'Stop charges on or after':k==='pay-change'?'Change starting on':'Start date';
        amt.previousElementSibling.textContent=['income','pay-change','job-replace'].includes(k)?'Take-home per paycheck ($)':'Amount ($)';
        if(substitutions.has(k)){
          const choices=new Map();
          for(const t of st.transactions||[]){
            if(t.deletedAt||t.account!=='CHECKING'||!t.groupId||t.status!=='estimated')continue;
            if(k==='bill-end'?Number(t.amount)>=0||t.vaultId||t.category==='Transfers'||t.flow==='Internal Transfer':Number(t.amount)<=0||t.category!=='Income'&&t.flow!=='Income')continue;
            if(!choices.has(String(t.groupId)))choices.set(String(t.groupId),String(t.nickname||t.description));
          }
          field(fields,k==='bill-end'?'Bill or subscription':'Existing paycheck schedule',select('targetGroup',[['','Choose a schedule'],...choices],d.groupId||''));
        }
        if(k==='job-replace'){
          field(fields,'New job start (optional)',num('jobStart',d.jobStart||'',{type:'date'}));
          field(fields,'First new payday',num('firstNewPayday',d.firstNewPayday||'',{type:'date'}));
          repeatEditor(fields);
        }
        if(['income','job-replace','pay-change'].includes(k)){
          btn(fields,'Use Paycheck Calculator',()=>{
            f.hidden=true;const title=parent.querySelector('h2'), prior=title.textContent;title.textContent='Estimate take-home';
            const back=()=>{parent.querySelector('.remake-paycalc')?.remove();title.textContent=prior;f.hidden=false;amt.focus();};
            TrackerRemake.paycheck(app,{root:parent,previous:paycheckInputs||{},onBack:back,apply:(value,inputs)=>{amt.value=value.toFixed(2);paycheckInputs=inputs;back();}});
          },'btn btn-sm');
        }
        if(k==='monthly')repeatEditor(fields);
        if(k==='income'){
          const inc=field(fields,'Frequency',select('frequency',[['once','One time'],['repeat','Repeat every…']],d.frequency==='once'?'once':'repeat'));
          const rep=repeatEditor(fields);rep.hidden=inc.value!=='repeat';
          inc.addEventListener('change',()=>{rep.hidden=inc.value!=='repeat';});
        }
        if(k==='split'){field(fields,'Number of paychecks',num('count',d.count||2,{step:'1',min:'2',max:'16'}));}
        if(k==='delay'){field(fields,'Days later',num('count',d.count||7,{step:'1',min:'1',max:'60'}));}
        if(k==='debt'){
          const saved=savedTerms().filter(d=>d.balanceCents>0);
          const termsGrid=(target,prefix,existing)=>{
            const group=add(target,'div','mp-form-grid');
            const names=[['manual','Enter debt manually'],...saved.map(d=>[d.id,d.label+(d.card?' (credit card)':'')])];
            const picker=field(group,prefix==='secondary'?'Second debt':'Car, home or credit card',select(prefix+'Source',names,existing?.id||'manual'));
            if(!picker.value)picker.value='manual';
            const nm=field(group,'Debt label',textInput(prefix+'Name',existing?.label,'e.g. Credit card'));
            const bal=field(group,'Principal balance ($)',num(prefix+'Balance',existing?.balanceCents!=null?existing.balanceCents/100:''));
            const rate=field(group,'Annual interest rate (%)',num(prefix+'Rate',existing?.apr??'',{step:'0.001',max:'100'}));
            const minimum=field(group,'Required principal & interest ($/month)',num(prefix+'Min',existing?.requiredCents!=null?existing.requiredCents/100:''));
            const tip=add(group,'p','mp-muted','For cards, this scenario adds cash outflows only. View card payoff and promo deadlines in Debt snowball.');
            function sync(fill){
              const term=saved.find(d=>d.id===picker.value);
              const card=!!term?.card;
              for(const input of [nm,bal,rate,minimum])input.closest('label').hidden=card;
              tip.hidden=!card;
              if(!card&&term&&fill){nm.value=term.label;bal.value=term.balanceCents/100;rate.value=term.apr;minimum.value=term.requiredCents/100;}
            }
            picker.addEventListener('change',()=>sync(true));sync(false);
          };
          const frequency=field(fields,'Extra payment frequency',select('frequency',[['once','One time'],['repeat','Repeat every…'],['payday','Each forecast payday']],['once','payday'].includes(d.frequency)?d.frequency:'repeat'));
          const rep=repeatEditor(fields);rep.hidden=frequency.value!=='repeat';
          frequency.addEventListener('change',()=>{rep.hidden=frequency.value!=='repeat';});
          field(fields,'Next required payment date (optional)',num('firstPaymentDate',d.firstPaymentDate||'',{type:'date'}));
          const d1=add(f,'div','mp-terms');d1.dataset.dynamicDebt='yes';add(d1,'h4','','First debt');termsGrid(d1,'primary',d.debt);f.insertBefore(d1,help);
          const toggle=add(fields,'label','mp-check');const box=el('input');box.type='checkbox';box.name='split';box.checked=!!d.debtSecond;toggle.append(box,document.createTextNode(' Split the extra between two debts'));
          const d2=add(f,'div','mp-terms');d2.dataset.dynamicDebt='yes';d2.hidden=!box.checked;f.insertBefore(d2,help);
          add(d2,'h4','','Second debt');termsGrid(d2,'secondary',d.debtSecond);
          field(d2,'Percent toward first debt',num('percent',d.splitPercent===100?50:d.splitPercent||50,{step:'1',min:'1',max:'99'}));
          box.addEventListener('change',()=>{d2.hidden=!box.checked;});
        }
        const previewButton=f.querySelector('[data-preview-scenario]');
        if(previewButton)previewButton.hidden=classicMode();
        const submitButton=f.querySelector('[data-save-scenario]');
        if(submitButton)submitButton.textContent=classicMode()?'Continue':sample?'Save sample plan':'Save plan';
        help.textContent=classicMode()?'This type uses your existing monthly scenario editor. It won’t change the real bill or paycheck.':k==='debt'?'Use the contract interest rate and exclude mortgage escrow from the required payment above. Make sure required payments are already on your calendar. This plan adds only extra payments.':
          k==='split'?'The exact total is split across distinct upcoming payday dates. These are planned cash outflows, not a financing offer.':
          k==='delay'?'Choose the date of an estimated payday already visible on the Timeline or Calendar. The plan moves one paycheck on that date.':'Only the plan changes. It does not create or edit a real transaction.';
      };
      date.addEventListener('change',()=>{const end=fields.querySelector('[name=repeatUntil]');if(end)end.min=date.value||core.startDate;});
      kind.addEventListener('change',()=>{f.querySelectorAll('[data-dynamic-debt]').forEach(x=>x.remove());renderFields();});
      renderFields();
      const status=add(f,'p','mp-error');status.setAttribute('role','status');
      const actions=add(f,'div','mp-controls');const submit=add(actions,'button','btn btn-primary',sample?'Save sample plan':'Save plan');submit.type='submit';submit.dataset.saveScenario='yes';
      const tryOnly=add(actions,'button','btn','Preview without saving');tryOnly.type='submit';tryOnly.dataset.previewScenario='yes';
      btn(actions,'Cancel',()=>{draft=null;editorOpen=false;paint();focus('[data-try-plan]');});
      f.addEventListener('submit',e=>{
        e.preventDefault();
        const fd=new FormData(f), value=n=>String(fd.get(n)||''), k=value('kind'), amount=cash(value('amount'));
        const start=value('date'), fail=x=>{status.textContent=x;};
        if(classicMode()){
          app.openAddScenarioModal();
          const classicType=document.getElementById('scenarioTypeInput');
          if(classicType){
            classicType.value=k.slice(8);
            const nm=document.getElementById('scenarioNameInput');if(nm)nm.value=value('name').trim();
            app.onScenarioTypeChange();
          }
          draft=null;editorOpen=false;paint();
          return;
        }
        if(!valid(start)||start<core.startDate)return fail('Choose a start date today or later.');
        if(!['delay','job-end','bill-end'].includes(k)&&!(amount>0))return fail('Enter a positive amount in dollars and cents.');
        const plan={id:d.id||(globalThis.crypto?.randomUUID?.()??'plan_'+Date.now().toString(36)),name:value('name').trim().slice(0,64)||kinds.find(x=>x[0]===k)[1],kind:k,date:start,cents:amount||0,afterIncome:fd.has('after')};
        if(paycheckInputs&&['income','job-replace','pay-change'].includes(k))plan.paycheckInputs=paycheckInputs;
        if(substitutions.has(k)){
          plan.groupId=value('targetGroup');
          if(!plan.groupId)return fail('Choose an existing schedule first.');
          if(k==='job-replace'){
            plan.jobStart=value('jobStart');plan.firstNewPayday=value('firstNewPayday');
            if(!valid(plan.firstNewPayday)||plan.firstNewPayday<core.startDate||plan.jobStart&&(!valid(plan.jobStart)||plan.firstNewPayday<plan.jobStart))return fail('Choose a first new payday on or after today and the job start.');
          }
        }
        if(k==='delay'||k==='split'){
          const count=Number(value('count')), min=k==='split'?2:1,max=k==='split'?16:60;
          if(!Number.isInteger(count)||count<min||count>max)return fail('Enter a whole number from '+min+' to '+max+'.');
          plan.count=count;
        }
        if(k==='income')plan.frequency=value('frequency');
        if(k==='monthly'||k==='job-replace'||['income','debt'].includes(k)&&value('frequency')==='repeat'){
          const every=Number(value('repeatEvery')), unit=value('repeatUnit'), until=value('repeatUntil');
          if(!Number.isInteger(every)||every<1||every>3650||!units.some(u=>u[0]===unit))return fail('Enter a repeat interval from 1 to 3650.');
          if(until&&(!valid(until)||until<(plan.firstNewPayday||start)))return fail('The end date must be on or after the start date.');
          plan.repeat={every,unit,until:until||null};
        }
        if(k==='debt'){
          const read=p=>{
            const saved=savedTerms().find(t=>t.id===value(p+'Source'));
            if(saved?.card)return {id:saved.id,label:saved.label,card:true};
            const balanceCents=cash(value(p+'Balance')),requiredCents=cash(value(p+'Min')),apr=Number(value(p+'Rate'));
            if(!(balanceCents>0)||!(requiredCents>0)||!value(p+'Rate')||!Number.isFinite(apr)||apr<0||apr>100)return null;
            return {id:value(p+'Source'),label:value(p+'Name').trim()||'Debt',balanceCents,requiredCents,apr};
          };
          plan.debt=read('primary');plan.debtSecond=fd.has('split')?read('secondary'):null;
          if(!plan.debt||fd.has('split')&&!plan.debtSecond)return fail('Enter a balance, an annual interest rate and the required principal-and-interest payment for each debt.');
          if(plan.debtSecond&&plan.debt.id!=='manual'&&plan.debt.id===plan.debtSecond.id)return fail('Choose two different debts to split a payment.');
          plan.splitPercent=plan.debtSecond?Number(value('percent')):100;
          if(plan.debtSecond&&(!Number.isInteger(plan.splitPercent)||plan.splitPercent<1||plan.splitPercent>99))return fail('Choose a first-debt share from 1% to 99%.');
          plan.frequency=value('frequency');plan.firstPaymentDate=value('firstPaymentDate');
          if(plan.firstPaymentDate&&(!valid(plan.firstPaymentDate)||plan.firstPaymentDate<=core.startDate))return fail('Choose a next required payment date after today.');
        }
        if(e.submitter===tryOnly){
          preview={...plan,id:d.id||'preview-only'};
          highlight=preview.id;touchDate(limit(plan.date,core));draft=null;editorOpen=false;paint();focus('[name=moveDate]');return;
        }
        const plans=sample?samplePlans:Array.isArray(st.planningScenarios)?st.planningScenarios.slice():[];
        const i=plans.findIndex(p=>p?.id===plan.id);
        if(i<0&&plans.length>=24)return fail('You have 24 saved plans. Remove one before creating another.');
        if(!sample)plan.enabled=d.enabled??true;
        if(i>=0)plans[i]=plan;else plans.push(plan);
        if(!sample){st.planningScenarios=plans;app.saveState();}
        enabled().add(plan.id);
        highlight=plan.id;preview=null;draft=null;editorOpen=false;touchDate(limit(plan.date,core));paint();focus('[name=moveDate]');
      });
    }

    function projectionTable(parent,sim){
      const groups=MoneyPlan.group(sim,grain);
      const scroll=add(parent,'div','mp-table-wrap');
      const table=add(scroll,'table','mp-table');
      const cap=add(table,'caption','', 'Projected Checking · '+({day:'daily',week:'weekly',month:'monthly',year:'yearly'}[grain]));
      const tr=add(add(table,'thead'),'tr');
      for(const label of ['Period','In','Out','Ends at','Low point']){const th=add(tr,'th','',label);th.scope='col';}
      const body=add(table,'tbody');
      for(const g of groups){
        const row=add(body,'tr',g.lowCents<sim.bufferCents?'mp-risk-row':'');
        const period=grain==='year'?g.date.slice(0,4):grain==='month'?groupTick.format(new Date(g.date+'T00:00:00Z')):labelDate(g.date)+(g.endDate&&g.endDate!==g.date?'–'+labelDate(g.endDate):'');
        const th=add(row,'th','',period);th.scope='row';
        add(row,'td','',fmt(g.inCents));add(row,'td','',fmt(Math.abs(g.outCents||0)));
        add(row,'td','',fmt(g.closingCents));add(row,'td','',fmt(g.lowCents)+' · '+labelDate(g.lowDate,showYear()));
      }
    }
    function chart(parent,base,alt,buffer,marks){
      const wrap=add(parent,'div','mp-plot');
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      const width=Math.max(420,Math.min(1050,root.clientWidth-40));
      const left=56,right=width-24,plotWidth=right-left,middle=(left+right)/2;
      svg.setAttribute('viewBox','0 0 '+width+' 255');svg.setAttribute('role','img');
      svg.setAttribute('aria-label','Projected Checking balance. '+(debtOn()?'Current forecast':'Without scheduled debt')+' low '+fmt(base.lowCents)+' on '+labelDate(base.lowDate,showYear())+(alt?'; With selected scenarios low '+fmt(alt.lowCents)+' on '+labelDate(alt.lowDate,showYear()):'')+'. Selected date '+labelDate(focusDate)+'.');
      const draw=(tag,attr)=>{const n=document.createElementNS(svg.namespaceURI,tag);for(const [k,v] of Object.entries(attr))n.setAttribute(k,v);svg.append(n);return n;};
      const text=(x,y,label,anchor='start',className='mp-axis')=>{draw('text',{x,y,'text-anchor':anchor,class:className}).textContent=label;};
      const days=(a,b)=>(Date.parse(a+'T00:00:00Z')-Date.parse(b+'T00:00:00Z'))/86400000;
      const span=days(base.endDate,base.startDate);
      const x=date=>span?left+days(date,base.startDate)/span*plotWidth:middle;
      const vals=[buffer,base.openingCents,alt?.openingCents??base.openingCents,...[...base.days,...(alt?.days||[])].flatMap(d=>[d.closingCents,d.lowCents])];
      const lo=Math.min(...vals),hi=Math.max(...vals),padded=Math.max(2000,(hi-lo)*.12);
      const y=n=>213-(n-lo+padded)/(hi-lo+padded*2)*179;
      const line=(x1,y1,x2,y2,cls)=>draw('line',{x1,y1,x2,y2,class:cls,'vector-effect':'non-scaling-stroke'});
      for(const v of [34,79,124,169,213]){
        line(left,v,right,v,'mp-gridline');
        text(left-6,v+4,axisDollars.format(Math.round((lo-padded+(213-v)/179*(hi-lo+padded*2))/100)),'end','mp-axis mp-tick');
      }
      draw('rect',{x:left,y:y(buffer),width:plotWidth,height:Math.max(0,213-y(buffer)),class:'mp-buffer-band'});
      line(left,y(buffer),right,y(buffer),'mp-buffer-line');
      const guide=line(x(focusDate),34,x(focusDate),213,'mp-date-line');
      const activeDots=[];
      text(16,20,'Balance ($)');text(right,20,'Buffer '+fmt(buffer),'end','mp-axis mp-buffer-label');
      const dateTick=d=>span>180?monthTick.format(new Date(d+'T00:00:00Z')):labelDate(d);
      if(span){text(left,239,dateTick(base.startDate));text(right,239,dateTick(base.endDate),'end');}
      else text(middle,239,dateTick(base.startDate),'middle');
      if(span>=6)text(middle,239,dateTick(addDays(base.startDate,Math.floor(span/2))),'middle');
      for(const [sim,cls] of [[base,'mp-series-base'],[alt,'mp-series-plan']]){
        if(!sim)continue;
        let path='M '+x(base.startDate)+' '+y(sim.openingCents);
        for(const d of sim.days)path+=' H '+x(d.date)+' V '+y(d.closingCents);
        draw('path',{d:path,class:'mp-series '+cls,'vector-effect':'non-scaling-stroke'});
        const dot=(date,n,r,tag)=>draw('circle',{cx:x(date),cy:y(n),r,class:tag+' '+cls});
        dot(sim.lowDate,sim.lowCents,4,'mp-low-dot');
        const picked=sim.days.find(d=>d.date===focusDate);
        if(picked){
          const closing=dot(focusDate,picked.closingCents,5,'mp-day-dot');
          const low=dot(focusDate,picked.lowCents,3.5,'mp-low-dot mp-inspected-low');
          const whisker=line(x(focusDate),y(picked.lowCents),x(focusDate),y(picked.closingCents),'mp-inspected-whisker '+cls);
          activeDots.push({sim,closing,low,whisker});
        }
      }
      for(const [list,sim,cls] of [[marks.base,base,'mp-series-base'],[marks.plan,alt,'mp-series-plan']]){
        if(!sim)continue;
        for(const mark of list){
          const day=sim.days.find(d=>d.date===mark.date);
          const event=day?.events.find(e=>e.payoff&&e.loanId===mark.loanId);
          if(!event)continue;
          const dot=draw('circle',{cx:x(mark.date),cy:y(day.closingCents),r:6,class:'mp-payoff-dot '+cls,'data-payoff-mark':mark.loanId});
          const tooltip=document.createElementNS(svg.namespaceURI,'title');
          tooltip.textContent=mark.label+' · '+labelDate(mark.date,true);
          dot.append(tooltip);
        }
      }
      wrap.append(svg);
      const explorePanel=details(parent,'Inspect dates');explorePanel.open=exploreOpen;explorePanel.dataset.exploreSection='yes';
      explorePanel.addEventListener('toggle',()=>{exploreOpen=explorePanel.open;});
      const explore=add(explorePanel,'section','mp-explore');explore.setAttribute('aria-label','Explore timeline');
      const readout=add(explore,'div','mp-timeline-readout');
      const shown=alt||base;
      const focusName=add(readout,'strong','',labelDate(focusDate,true));
      const closingText=add(readout,'p','mp-muted','');
      const lowText=add(readout,'p','mp-muted','');
      const actions=add(explore,'div','mp-timeline-steps');
      const indexOf=d=>Math.max(0,Math.min(span,dayGap(d,base.startDate)));
      const selectedIndex=indexOf(focusDate);
      const slider=el('input');slider.type='range';slider.min='0';slider.max=String(span);slider.step='1';slider.value=String(selectedIndex);slider.id='mp-timeline-position';slider.disabled=span===0;
      slider.setAttribute('aria-label','Inspect forecast date');
      const commit=(index,selector)=>{exploreOpen=true;calendarOpen=true;touchDate(addDays(base.startDate,index));paint();if(selector)focus(selector);};
      const prev=btn(actions,'‹ Day',()=>commit(selectedIndex-1,'[data-scrub-prev]'),'btn btn-sm');prev.dataset.scrubPrev='yes';prev.disabled=selectedIndex===0;
      actions.append(slider);
      const next=btn(actions,'Day ›',()=>commit(selectedIndex+1,'[data-scrub-next]'),'btn btn-sm');next.dataset.scrubNext='yes';next.disabled=selectedIndex===span;
      const jumps=add(explore,'div','mp-controls');
      const activity=shown.days.findIndex((day,i)=>i>selectedIndex&&day.events.length);
      const jump=btn(jumps,'Next activity',()=>commit(activity,'#mp-timeline-position'),'btn btn-sm');jump.disabled=activity===-1;
      const lowest=btn(jumps,'Jump to lowest',()=>commit(indexOf(shown.lowDate),'#mp-timeline-position'),'btn btn-sm');lowest.disabled=selectedIndex===indexOf(shown.lowDate);
      const jumpDate=field(jumps,'Jump to date',num('jumpDate',focusDate,{type:'date'}));jumpDate.min=base.startDate;jumpDate.max=base.endDate;
      jumpDate.addEventListener('change',()=>{if(valid(jumpDate.value)&&jumpDate.validity.valid)commit(indexOf(jumpDate.value),'[name=jumpDate]');else jumpDate.value=focusDate;});
      function inspect(index){
        const date=addDays(base.startDate,index), X=x(date);
        const actual=base.days[index], choice=alt?.days[index]||actual;
        slider.value=String(index);
        slider.setAttribute('aria-valuetext',labelDate(date,true)+', closing '+fmt(choice.closingCents)+', lowest '+fmt(choice.lowCents));
        focusName.textContent=labelDate(date,true);
        const baseLabel=debtOn()?'Current':'Without debt';
        closingText.textContent='Close: '+baseLabel+' '+fmt(actual.closingCents)+(alt?' · With scenarios '+fmt(choice.closingCents):'');
        lowText.textContent='Low: '+fmt(choice.lowCents)+(choice.lowCents!==choice.closingCents?' · earlier that day':'')+' · '+choice.events.length+' '+(choice.events.length===1?'movement':'movements');
        lowText.classList.toggle('mp-warn',choice.lowCents<buffer);
        guide.setAttribute('x1',X);guide.setAttribute('x2',X);
        for(const point of activeDots){
          const d=point.sim.days[index];
          point.closing.setAttribute('cx',X);point.closing.setAttribute('cy',y(d.closingCents));
          point.low.setAttribute('cx',X);point.low.setAttribute('cy',y(d.lowCents));point.low.style.display=d.lowCents===d.closingCents?'none':'';
          const D=point.whisker;D.setAttribute('x1',X);D.setAttribute('x2',X);D.setAttribute('y1',y(d.lowCents));D.setAttribute('y2',y(d.closingCents));
        }
      }
      slider.addEventListener('input',()=>inspect(Number(slider.value)));
      slider.addEventListener('change',()=>commit(Number(slider.value),'#mp-timeline-position'));
      let drag=null;
      function position(e){
        const transform=svg.getScreenCTM();if(!transform)return null;
        const pt=svg.createSVGPoint();pt.x=e.clientX;pt.y=e.clientY;return pt.matrixTransform(transform.inverse());
      }
      const pointerIndex=p=>Math.max(0,Math.min(span,Math.round((p.x-left)/plotWidth*span)));
      svg.addEventListener('pointerdown',e=>{
        if(!e.isPrimary||e.button!==0)return;
        const p=position(e);if(!p||p.x<left-5||p.x>right+5||p.y<25||p.y>219)return;
        drag={id:e.pointerId,index:pointerIndex(p)};
        svg.setPointerCapture?.(e.pointerId);inspect(drag.index);
      });
      svg.addEventListener('pointermove',e=>{
        if(!drag||e.pointerId!==drag.id)return;
        const p=position(e);if(!p)return;drag.index=pointerIndex(p);inspect(drag.index);
      });
      svg.addEventListener('pointerup',e=>{
        if(!drag||e.pointerId!==drag.id)return;
        const index=drag.index;drag=null;exploreOpen=true;calendarOpen=true;commit(index,null);
      });
      svg.addEventListener('pointercancel',()=>{drag=null;inspect(selectedIndex);});
      inspect(selectedIndex);
      const key=add(parent,'div','mp-key');
      add(key,'span','mp-key-base',debtOn()?'Current forecast':'Forecast without debt');
      if(alt)add(key,'span','mp-key-plan','With selected scenarios');
      add(key,'span','mp-key-low','Low balance');
      parent.insertBefore(key,explorePanel);
      const visibleMarks=(alt?marks.plan:marks.base).filter(m=>m.date>=base.startDate&&m.date<=base.endDate);
      if([...marks.base,...marks.plan].some(m=>m.date>=base.startDate&&m.date<=base.endDate))add(key,'span','mp-key-payoff','Outlined dot = final payment');
      for(const mark of visibleMarks.slice(0,3)){
        const jump=btn(parent,mark.label+' · '+labelDate(mark.date,true),()=>{calendarOpen=true;touchDate(mark.date);paint();focus('[data-forecast-day="'+mark.date+'"]');},'btn btn-sm mp-payoff-jump');
        jump.dataset.payoffDate=mark.date;
      }
    }

    function calendar(parent,cfg,sim){
      const section=add(parent,'section','mp-cal');section.setAttribute('aria-label','Forecast calendar');
      const m=month||focusDate.slice(0,7)+'-01', nextMonth=addMonths(m,1);
      const header=add(section,'div','mp-cal-head');
      const nav=(delta,label,disabled)=>{
        const b=btn(header,delta<0?'‹':'›',()=>{calendarOpen=true;touchDate(limit(addMonths(m,delta),cfg));paint();focus(root.querySelector('[data-forecast-month="'+delta+'"]:not(:disabled)')?'[data-forecast-month="'+delta+'"]':'[data-forecast-day="'+focusDate+'"]');},'btn mp-cal-arrow');
        b.dataset.forecastMonth=String(delta);b.setAttribute('aria-label',label);b.disabled=disabled;
      };
      nav(-1,'Previous month',m<=cfg.startDate.slice(0,7)+'-01');
      add(header,'h3','',monthDate.format(new Date(m+'T00:00:00Z')));
      nav(1,'Next month',nextMonth>cfg.endDate);
      const grid=add(section,'div','mp-cal-grid');
      for(const weekDay of ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'])add(grid,'span','mp-weekday',weekDay);
      for(let j=0;j<new Date(m+'T00:00:00Z').getUTCDay();j++)add(grid,'span','');
      const rows=new Map(sim.days.map(d=>[d.date,d]));
      for(let date=m;date<nextMonth;date=addDays(date,1)){
        const day=rows.get(date), picked=date, risk=day&&day.lowCents<cfg.bufferCents;
        const choice=btn(grid,String(Number(date.slice(-2))),()=>{calendarOpen=true;touchDate(picked);paint();focus('[data-forecast-day="'+picked+'"]');},'mp-day'+(risk?' mp-day-risk':''));
        choice.disabled=!day;choice.dataset.forecastDay=date;choice.setAttribute('aria-pressed',String(date===focusDate));
        choice.setAttribute('aria-label',labelDate(date,true)+(day?' · lowest '+fmt(day.lowCents)+(risk?' · below buffer':''):' · outside forecast'));
        if(risk||day?.events.length)add(choice,'span','mp-day-mark',risk?'!':'•').setAttribute('aria-hidden','true');
      }
      add(section,'p','mp-muted mp-cal-key','! Below buffer · • Expected activity');
    }

    function daySummary(parent,base,alt){
      const current=base.days.find(d=>d.date===focusDate), withPlans=alt?.days.find(d=>d.date===focusDate);
      if(!current)return;
      const section=add(parent,'section','mp-day-summary');section.setAttribute('aria-live','polite');
      add(section,'h3','',labelDate(focusDate,true));
      const day=withPlans||current;
      add(section,'p',day.lowCents<base.bufferCents?'mp-warn':'mp-gain',
        (withPlans?'With selected scenarios: ':debtOn()?'Current forecast: ':'Forecast without debt: ')+fmt(day.lowCents)+' lowest'+(day.lowCents<base.bufferCents?' · '+fmt(base.bufferCents-day.lowCents)+' below buffer':''));
      if(withPlans)add(section,'p','mp-muted',(debtOn()?'Current forecast low: ':'Without debt low: ')+fmt(current.lowCents));
      add(section,'p','mp-muted','Opening '+fmt(day.openingCents)+' · Closing '+fmt(day.closingCents));
      if(withPlans)add(section,'p','mp-muted','Change in closing balance: '+fmt(day.closingCents-current.closingCents));
      if(day.events.length){
        const list=add(section,'ul','mp-day-events');
        for(const e of day.events){
          const row=add(list,'li','mp-calendar-row'+(e.payoff?' mp-payoff-event':''));
          add(row,'span','',e.label+' · '+fmt(e.cents)+(e.certainty==='estimated'?' · estimated':''));
          add(row,'small','mp-after-balance','Balance after: '+fmt(e.balanceCents));
        }
      }else add(section,'p','mp-muted','No expected activity on this date.');
    }

    function movePlan(parent,cfg,active,activePlans,shown){
      if(!active)return;
      const section=add(parent,'section','mp-move');
      if(activePlans.length>1){
        const index=activePlans.findIndex(p=>p.id===active.id);
        const picker=field(section,'Scenario to move',select('movingPlan',activePlans.map((p,i)=>[String(i),p.name]),String(index)));
        picker.addEventListener('change',()=>{moveOpen=true;highlight=activePlans[Number(picker.value)].id;paint();focus('[name=movingPlan]');});
      } else add(section,'p','mp-muted',active.name);
      const controls=add(section,'div','mp-controls mp-move-controls');
      const step=(date,key,afterIncome=active.afterIncome)=>{
        if(!valid(date)||date<cfg.startDate||date>cfg.endDate)return;
        // There is one unsaved date/edit at a time. Resolve it explicitly before moving another.
        if(preview&&preview.id!==active.id){app.showToast('Save or discard the other scenario preview first.');return;}
        moveOpen=true;preview={...active,date,afterIncome};highlight=active.id;touchDate(date);paint();
        focus(root.querySelector(key+':not(:disabled)')?key:'[name=moveDate]');
      };
      const pos=limit(active.date,cfg);
      const prev=btn(controls,'‹ 1 day',()=>step(addDays(pos,-1),'[data-move="prev"]'));prev.dataset.move='prev';prev.disabled=pos<=cfg.startDate;
      const input=field(controls,active.kind==='delay'?'Original estimated payday date':'Try a date',num('moveDate',active.date,{type:'date'}));input.min=cfg.startDate;input.max=cfg.endDate;
      input.addEventListener('change',()=>{if(valid(input.value)&&input.validity.valid)step(input.value,'[name=moveDate]');else input.value=active.date;});
      const next=btn(controls,'1 day ›',()=>step(addDays(pos,1),'[data-move="next"]'));next.dataset.move='next';next.disabled=pos>=cfg.endDate;
      const use=btn(controls,'Use calendar date',()=>step(focusDate,'[data-move="calendar"]'));use.dataset.move='calendar';
      if(active.kind==='purchase'){
        const payday=shown.days.flatMap(d=>d.events).find(isPayday);
        if(payday){const b=btn(controls,'After next payday',()=>step(payday.date,'[data-move="payday"]',true));b.dataset.move='payday';}
      }
    }
    function singleCard(p,result,core){
      const {sim,note,debts}=result;
      const card=el('article','mp-card '+(sim.lowCents<core.bufferCents?'mp-risk':''));
      const title=add(card,'h3','',p.name);if(cadenceText(p))add(card,'p','mp-muted',cadenceText(p));if(p.id===highlight){title.dataset.focusedPlan='yes';title.tabIndex=-1;}
      add(card,'p','mp-badge',sim.lowCents<0?'Projected below $0':sim.lowCents<core.bufferCents?'Below buffer':'At or above buffer');
      figure(card,'Lowest balance · '+labelDate(sim.lowDate,showYear()),fmt(sim.lowCents));
      add(card,'p','mp-muted','Ends at '+fmt(sim.endCents)+(sim.lowCents<core.bufferCents?' · '+fmt(core.bufferCents-sim.lowCents)+' under buffer':''));
      if(note)add(card,'p','mp-warn',note);
      if(p.kind==='purchase'){
        const earliest=MoneyPlan.earliestDate({...core,purchaseCents:p.cents,afterIncome:p.afterIncome});
        add(card,'p','mp-muted',earliest?'Earliest date that fits: '+labelDate(earliest):'No date fits this buffer in the selected window.');
      }
      if(p.kind==='debt'){
        if(!debts.length&&![p.debt,p.debtSecond].some(t=>t&&(t.card||isCard(t.id))))add(card,'p','mp-muted','No payoff estimate available for these inputs.');
        for(const {quote,terms,extraCents} of debts){
          if(loanLinks().some(l=>l.loanId===String(terms.id))){add(card,'p','mp-muted',terms.label+' uses the linked monthly payment. See Estimated final payments.');continue;}
          const {baseline,plan}=quote;
          const outcome=Number.isFinite(quote.monthsSaved)&&Number.isFinite(quote.interestSavedCents)
            ? ' · '+quote.monthsSaved+' months sooner · '+fmt(quote.interestSavedCents)+' interest saved' : '';
          const d=details(card,terms.label+' · '+fmt(extraCents)+' extra'+outcome);
          add(d,'p','mp-muted','Current payoff: '+labelDate(baseline?.payoffDate,true)+' · With extra: '+labelDate(plan?.payoffDate,true));
          if(Number.isFinite(quote.monthsSaved)&&Number.isFinite(quote.interestSavedCents))
            add(d,'p','mp-gain',quote.monthsSaved+' monthly payments sooner · '+fmt(quote.interestSavedCents)+' interest saved');
          else add(d,'p','mp-warn','A payoff was not found within the model window for at least one plan.');
          const breakdown=(plan?.schedule||[]).filter(m=>m.month>0).slice(0,24);
          if(breakdown.length){
            const list=add(details(d,'Principal, interest and balance: first 24 payment periods'),'ul','mp-debt-steps');
            for(const m of breakdown){
              const balance=m.balanceCents??m.remainingCents??m.closingBalanceCents;
              const principal=m.principalCents??m.principalPaidCents;
              add(list,'li','',labelDate(m.date||m.paymentDate,true)+' · Principal '+(Number.isFinite(principal)?fmt(principal):'—')+' · Interest '+(Number.isFinite(m.interestCents)?fmt(m.interestCents):'—')+' · Balance '+(Number.isFinite(balance)?fmt(balance):'—'));
            }
          }
        }
        add(card,'p','mp-muted',p.frequency==='payday'?'Payoff estimate includes only extra paydays visible in this forecast window.':'Fixed-rate estimate. Unlinked payoff quotes model dated extras for up to ten years.');
      }
      const buttons=add(card,'div','mp-controls');
      btn(buttons,'Show on graph',()=>{enabled().add(p.id);if(!sample){p.enabled=true;app.saveState();}highlight=p.id;paint();root.querySelector('.mp-graph-card')?.scrollIntoView({block:'nearest'});});
      btn(buttons,'Edit',()=>{if(preview&&preview.id!==p.id){app.showToast('Save or discard the scenario preview first.');return;}draft=preview||p;editorOpen=true;paint();focus('[name=name]');});
      btn(buttons,'Remove plan',()=>{if(!window.confirm('Remove this saved plan? No transaction will be changed.'))return;
        if(sample){const i=samplePlans.findIndex(x=>x.id===p.id);if(i>=0)samplePlans.splice(i,1);}
        else{st.planningScenarios=(st.planningScenarios||[]).filter(x=>x?.id!==p.id);app.saveState();}enabled().delete(p.id);if(preview?.id===p.id)preview=null;if(highlight===p.id)highlight=null;paint();},'btn btn-sm');
      return card;
    }

    function loanSetup(parent){
      if(sample)return;
      const setup=details(parent,'Link car or card payments');
      setup.open=linksOpen;setup.addEventListener('toggle',()=>{linksOpen=setup.open;});
      const {byDebt,byBill,active,raw}=debtModel;
      const {debtToBill,billToDebt}=MoneyDebtLinks.suggestions(debtModel);
      add(setup,'p','mp-muted','Debts come from Debt Payoff; payments come from monthly expenses scheduled in Checking. A unique name match is suggested, but nothing is linked until you confirm.');
      if(!byDebt.size)add(setup,'p','mp-muted','Add a loan or credit card in Tools → Debt Payoff.');
      if(!byBill.size)add(setup,'p','mp-muted','Add a monthly Checking payment in Calendar → Manage recurring.');
      if(byDebt.size&&byBill.size){
        const controls=add(setup,'div','mp-controls');
        const loan=field(controls,'Saved debt',select('linkedLoan',[['','Choose a saved debt'],...[...byDebt.values()].map(d=>[d.id,MoneyDebtLinks.label(d)])],''));
        const bill=field(controls,'Monthly payment in Checking',select('linkedBill',[['','Choose a scheduled bill'],...[...byBill.values()].map(b=>[b.id,b.label])],''));
        const message=add(setup,'p','mp-muted');message.setAttribute('role','status');
        let manualLoan=false,manualBill=false;
        function explain(suggested=false){
          const d=byDebt.get(loan.value);
          if(!d){message.textContent='';return;}
          const prefix=suggested?'Name match suggested. ':'';
          message.textContent=prefix+(d.modelsPayoff
            ?'Use the full Checking debit, including any fee. The loan can show an estimated final payment.'
            :d.kind==='card'
              ?'The scheduled payment counts once as debt in Checking. Card payoff stays in Debt Payoff.'
              :'The scheduled payment stays intact, including escrow. No final payment is estimated here.');
        }
        loan.addEventListener('change',()=>{
          manualLoan=!!loan.value;
          const existing=active.find(l=>l.loanId===loan.value)?.groupId;
          const suggested=debtToBill.get(loan.value);
          if(existing||!manualBill)bill.value=existing||suggested||'';
          explain(!existing&&!!suggested&&bill.value===suggested);
        });
        bill.addEventListener('change',()=>{
          manualBill=!!bill.value;
          const existing=active.find(l=>l.groupId===bill.value)?.loanId;
          const suggested=billToDebt.get(bill.value);
          if(!manualLoan)loan.value=existing||suggested||'';
          explain(!existing&&!!suggested&&loan.value===suggested);
        });
        const saveLink=btn(controls,'Link payment',()=>{
          if(!byDebt.has(loan.value)||!byBill.has(bill.value)){message.textContent='Choose a saved debt and a scheduled payment.';return;}
          if(active.some(l=>l.groupId===bill.value&&l.loanId!==loan.value)){
            message.textContent='That payment is already linked to another debt. Unlink it first.';return;
          }
          const before=st.planningLoanLinks;
          st.planningLoanLinks=[...raw.filter(l=>l.loanId!==loan.value&&l.groupId!==bill.value),{loanId:loan.value,groupId:bill.value}];
          if(!app._flushState()){
            st.planningLoanLinks=before;message.textContent='Could not save this link. No changes were made.';return;
          }
          app.showToast('Payment linked');linksOpen=true;paint();focus('[data-link-payment]');
        },'btn btn-primary');saveLink.dataset.linkPayment='yes';
      }
      for(const l of raw){
        const row=add(setup,'div','mp-controls mp-link-row');
        const debt=byDebt.get(l.loanId);
        const name=debt?.label||'Unavailable debt';
        const prefix=debt?.kind==='card'?' · Credit card':debt&&!debt.modelsPayoff?' · Includes escrow':'';
        const billName=byBill.get(l.groupId)?.label||'Missing monthly Checking payment';
        add(row,'span','',name+' → '+billName+prefix+(active.includes(l)?'':' (inactive)'));
        const b=btn(row,'Unlink',()=>{
          const before=st.planningLoanLinks;
          st.planningLoanLinks=raw.filter(x=>x!==l);
          if(!app._flushState()){st.planningLoanLinks=before;return;}
          linksOpen=true;paint();focus('[data-link-payment]');
        });
        b.setAttribute('aria-label','Unlink '+name);
      }
    }
    function showPayoffs(parent,base,comparison,cfg){
      if(!debtOn()||!base.results.length)return;
      const panel=add(parent,'section','mp-payoffs');
      panel.id='mp-payoff-summary';panel.tabIndex=-1;
      add(panel,'h3','','Estimated final payments');
      const when=r=>!r||r.error?'Not estimated':r.alreadyPaid?'No balance left':r.payoffDate?labelDate(r.payoffDate,true):'Not reached in the known schedule';
      for(const result of base.results){
        const other=comparison?.results.find(x=>x.loanId===result.loanId);
        const row=add(panel,'div','mp-payoff-row');
        add(row,'strong','',result.name);
        add(row,'p','mp-muted','Current: '+when(result)+(other?' · With scenarios: '+when(other):''));
        if(result.error)add(row,'p','mp-warn',result.error);
        if(Number.isFinite(result.interestCents)&&Number.isFinite(other?.interestCents)&&other.interestCents<result.interestCents)
          add(row,'p','mp-gain',fmt(result.interestCents-other.interestCents)+' less estimated interest');
        const selected=other||result;
        if(selected.payoffDate)add(row,'p','mp-muted',selected.name+' final payment · '+labelDate(selected.payoffDate,true)+((selected.payoffDate>cfg.endDate||selected.payoffDate<cfg.startDate)?' · outside this chart range':''));
        const control=add(row,'div','mp-controls');
        if(selected.payoffDate&&selected.payoffDate<=maxViewEnd()){
          const needsRange=selected.payoffDate>cfg.endDate||selected.payoffDate<cfg.startDate;
          btn(control,needsRange?'Show payoff on timeline':'Show final payment',()=>{
            if(needsRange){
              let count=Math.max(1,monthGap(selected.payoffDate,rangeStart()));
              if(rangeEnd(rangeStart(),{count,unit:'months'})<selected.payoffDate)count++;
              if(count<=120)setRange(count,'months');
              else setRange(dayGap(selected.payoffDate,rangeStart())+1,'days');
            }
            calendarOpen=true;
            touchDate(selected.payoffDate);paint();focus('[data-forecast-day="'+selected.payoffDate+'"]');
          });
        }
        const loan=loans().find(l=>String(l.id)===result.loanId);
        if(loan&&!result.error&&!result.alreadyPaid){
          const b=btn(control,'Try an extra payment',()=>{
            if(preview){app.showToast('Save or discard your open preview first.');return;}
            const group=loanLinks().find(l=>l.loanId===result.loanId)?.groupId;
            const date=cfg.events.find(e=>e.source==='recurring'&&e.groupId===group)?.date||cfg.startDate;
            draft={id:null,name:'Extra toward '+result.name,kind:'debt',date,cents:0,frequency:'monthly',debt:{...debtTerms(loan,app),id:result.loanId}};
            editorOpen=true;paint();focus('[name=amount]');
          });
          b.setAttribute('aria-label','Try an extra payment for '+result.name);
        }
      }
      add(panel,'p','mp-muted','Estimated from the saved balance and APR, with fixed monthly interest. Includes saved fees on linked monthly debits. New card charges, changing rates, fees on separate extra payments, and lender payoff adjustments are not included.');
    }

    function paint(){
      root.replaceChildren();
      if(typeof MoneyPlan==='undefined'){add(root,'p','mp-warn','Forecaster components did not load. Refresh once to try again.');return;}
      debtModel=MoneyDebtLinks.model(st);
      const cfg=core();
      const modelCore=debtOn()&&loanLinks().length?core(true):cfg;
      const baseModel=projected(modelCore.events,[]);
      const baseline=crop(MoneyPlan.simulate({...cfg,events:baseModel.events}));
      const view={...cfg,startDate:baseline.startDate};
      const plans=sample?samplePlans:cleanPlans(st);
      if(!focusDate||focusDate<view.startDate||focusDate>view.endDate)touchDate(view.startDate);
      const selected=plans.filter(p=>(p.enabled??enabled().has(p.id))||p.id===preview?.id).map(p=>p.id===preview?.id?preview:p);
      if(preview&&!plans.some(p=>p.id===preview.id))selected.push(preview);
      const chosen=selected.filter(p=>debtOn()||p.kind!=='debt');
      const classic=sample?[]:classicRows(st.scenarios);
      const allowedClassic=debtOn()?classic:classic.filter(p=>p.type!=='loan'&&!(p.type==='bill'&&cfg.bills.get('group:'+p.groupId)?.selected));
      const classicModel=classicImpact(cfg,allowedClassic,app);
      const longClassic=modelCore===cfg?classicModel:classicImpact(modelCore,allowedClassic,app);
      const outcome=chosen.length||classicModel.affects.size?combined(modelCore,chosen,longClassic,cfg):null;
      const enabledCount=chosen.length+classicModel.affects.size;
      root.monthlyPlanDelta=sample?0:selected.reduce((sum,p)=>sum+monthlyEquivalent(p),0);
      const alt=outcome?crop(outcome.sim):null;
      const shown=alt||baseline;
      const active=chosen.find(p=>p.id===highlight)||chosen[0]||null;
      if(active)highlight=active.id;
      const head=add(root,'header','mp-head');
      add(head,'h1','remake-heading','Forecaster');
      add(head,'p','mp-muted',sample?'Sample mode. Your real data stays untouched.':'Compare your current forecast with what-if plans. No money moves.');
      const sampleButton=btn(head,sample?'Use my profile':'Try sample',()=>{
        sample=!sample;
        ({range={count:1,unit:'months'},grain='week'}=(!sample&&rangeSelections.get(st))||{});
        draft=null;preview=null;highlight=null;editorOpen=false;focusDate=null;month=null;paint();focus('[data-sample]');
      },'btn btn-sm');sampleButton.dataset.sample='yes';sampleButton.hidden=editorOpen;
      const shortcuts=add(head,'div','remake-row remake-preview-tools');
      btn(shortcuts,'Paycheck Calculator',()=>TrackerRemake.paycheck(app),'btn btn-sm');
      btn(shortcuts,'APY Simulator',()=>TrackerRemake.openApy(app),'btn btn-sm');
      if(!editorOpen)document.querySelector('.remake-dialog[data-forecast-editor]')?.parentElement.remove();
      const controls=add(root,'section','mp-view-controls');controls.setAttribute('aria-label','Graph view controls');
      const bar=add(controls,'div','mp-range-bar');
      rangeControls(bar);
      const actions=add(bar,'div','mp-view-actions');
      dateControls(controls,actions);
      const section=add(root,'section','mp-card mp-graph-card');section.setAttribute('aria-label','Compare forecasts');
      const toolbar=el('div','mp-controls mp-main-controls');
      const tryPlan=btn(actions,'+ Scenario',()=>{if(preview){app.showToast('Save or discard the scenario preview first.');return;}draft=null;editorOpen=true;paint();focus('[name=name]');},'btn btn-primary');tryPlan.dataset.tryPlan='yes';
      if(plans.length||classic.length){
        const toggles=add(toolbar,'fieldset','mp-toggles');add(toggles,'legend','','Scenarios');
        const cells=add(toggles,'div','mp-toggle-scroll');
        plans.forEach((p,i)=>{
          const row=add(cells,'div','mp-classic-choice');
          const lab=add(row,'label','mp-toggle'), box=el('input');box.type='checkbox';
          box.dataset.scenarioToggle=String(i);box.checked=(p.enabled??enabled().has(p.id))||preview?.id===p.id;box.disabled=!debtOn()&&p.kind==='debt';
          box.setAttribute('aria-label',p.name);
          lab.append(box,el('span','',p.name));if(box.disabled)add(lab,'small','mp-scenario-kind','Debt off');
          btn(row,'Edit',()=>{draft=p;editorOpen=true;paint();focus('[name=kind]');},'btn btn-sm').setAttribute('aria-label','Edit '+p.name);
          box.addEventListener('change',()=>{
            if(box.checked)enabled().add(p.id);else{enabled().delete(p.id);if(preview?.id===p.id)preview=null;}
            if(!sample){p.enabled=box.checked;app.saveState();}if(box.checked)highlight=p.id;
            paint();focus('[data-scenario-toggle="'+i+'"]');
          });
        });
        classic.forEach((scenario,i)=>{
          const item=add(cells,'div','mp-classic-choice');
          const lab=add(item,'label','mp-toggle');
          const name=String(scenario.name||'Saved scenario');
          const box=el('input');box.type='checkbox';box.checked=!!scenario.active;
          box.dataset.classicToggle=String(i);
          lab.append(box,el('span','',name));
          const dateBased=['bill','paycheck'].includes(scenario.type)||valid(scenario.forecastStart);
          box.disabled=!debtOn()&&(scenario.type==='loan'||scenario.type==='bill'&&cfg.bills.get('group:'+scenario.groupId)?.selected);
          const status=box.disabled?'Debt off':!dateBased?'Monthly only':scenario.active&&!classicModel.affects.has(scenario.id)?'No change in view':'Dated';
          add(lab,'small','mp-scenario-kind',status);
          box.setAttribute('aria-label',name);
          box.addEventListener('change',()=>{scenario.active=box.checked;app.saveState();paint();focus('[data-classic-toggle="'+i+'"]');});
          const edit=btn(item,'Edit',()=>app.openEditScenarioModal({dataset:{scenarioId:scenario.id}}),'btn btn-sm');
          edit.setAttribute('aria-label','Edit '+name);
        });
      }
      let pane=null;
      if(preview){
        moveOpen=true;
        pane=el('div','mp-controls mp-preview');
        add(pane,'span','mp-preview-tag','Unsaved preview: '+preview.name);
        btn(pane,'Discard preview',()=>{preview=null;paint();focus(active?'[name=moveDate]':'[data-try-plan]');});
        btn(pane,sample?'Review & save sample':'Review & save',()=>{draft={...preview,id:plans.some(p=>p.id===preview.id)?preview.id:null};editorOpen=true;paint();focus('[name=date]');});
      }
      const header=add(section,'div','mp-graph-heading');
      add(header,'h3','','Projected Checking');
      const startLabel=labelDate(view.startDate,showYear());
      add(header,'p','mp-muted mp-range-dates',view.startDate===view.endDate?labelDate(view.startDate,true):startLabel+' through '+labelDate(view.endDate,true));
      const visual=add(section,'div','mp-visual');
      chart(visual,baseline,alt,view.bufferCents,{base:baseModel.milestones,plan:outcome?.model.milestones||[]});
      if(toolbar.childElementCount)root.append(toolbar);
      const outlook=add(root,'section','mp-card mp-outlook');outlook.setAttribute('aria-live','polite');
      const risk=shown.lowCents<cfg.bufferCents, diff=shown.lowCents-baseline.lowCents;
      add(outlook,'h3',diff<0?'mp-warn':diff>0?'mp-gain':'',alt
        ?(diff===0?'Scenarios don’t change your lowest balance':'Your lowest balance is '+fmt(Math.abs(diff))+(diff<0?' lower':' higher'))
        :(risk?'Drops below your buffer':'Stays at or above your buffer'));
      add(outlook,'p',risk?'mp-warn':'mp-muted','Lowest projected: '+fmt(shown.lowCents)+' on '+labelDate(shown.lowDate,showYear())+(risk?' · '+fmt(cfg.bufferCents-shown.lowCents)+' below buffer':''));
      add(outlook,'p','mp-muted',alt?(debtOn()?'Current forecast low: ':'Without debt low: ')+fmt(baseline.lowCents)+' · '+enabledCount+(enabledCount===1?' scenario':' scenarios')+' on the graph':'Turn on a dated scenario to compare two lines.');
      if(!debtOn())add(outlook,'p','mp-warn','Scheduled debt is off. Posted balances and pending payments are unchanged.');
      if(sample&&typeof MoneySnowball!=='undefined'){
        const debts=sample
          ?[{id:'demo-car',label:'Sample first car',balanceCents:400000,apr:6,requiredCents:30000},
            {id:'demo-other-car',label:'Sample second car',balanceCents:900000,apr:7,requiredCents:40000}]
          :savedTerms().filter(d=>d.balanceCents>0);
        MoneySnowball.render(root,debts,sample?demoSnowball:snowballState,rangeStart());
      }
      if(pane)root.append(pane);
      if(editorOpen){
        const editor=TrackerRemake.panel(app,draft?.id?'Edit scenario':'New scenario');
        editor.dataset.forecastEditor='yes';form(editor,cfg);
        editor.addEventListener('click',e=>{if(e.target.textContent==='Close'&&e.target.tagName==='BUTTON'){editorOpen=false;draft=null;}});
        const observer=new MutationObserver(()=>{if(!editor.isConnected){observer.disconnect();if(!document.querySelector('[data-forecast-editor]')){editorOpen=false;draft=null;}}});
        observer.observe(document.getElementById('modalContainer'),{childList:true});
      }
      if(active){
        const move=details(root,'Move the plan');move.open=moveOpen;move.dataset.moveSection='yes';
        move.classList.add('mp-workflow-details');
        move.addEventListener('toggle',()=>{moveOpen=move.open;});
        movePlan(move,cfg,active,chosen,shown);
      }
      const advanced=details(root,'Advanced forecast tools');
      const cal=details(advanced,'Calendar');cal.classList.add('mp-workflow-details');cal.open=calendarOpen;cal.dataset.calendarSection='yes';
      cal.addEventListener('toggle',()=>{calendarOpen=cal.open;});
      const side=add(cal,'div','mp-graph-pair');
      calendar(side,view,shown);daySummary(side,baseline,alt);
      const data=details(advanced,'Show balance table');data.open=tableOpen;data.addEventListener('toggle',()=>{tableOpen=data.open;});
      const grp=field(data,'Group table by',select('grain',[['day','Day'],['week','Week'],['month','Month'],['year','Year']],grain));
      grp.addEventListener('change',()=>{grain=grp.value;if(!sample)rangeSelections.set(st,{range,grain});tableOpen=true;paint();focus('[name=grain]');});
      projectionTable(data,shown);
      showPayoffs(advanced,baseModel,outcome?.model,view);
      loanSetup(advanced);
      const notes=[...new Set([...classicModel.notes,...baseModel.notes,...(outcome?.notes||[])])];
      if(notes.length){
        const reasons=details(root,'Scenario notes ('+notes.length+')');
        for(const note of notes)add(reasons,'p','mp-muted',note);
      }
      if(plans.length){
        const saved=details(root,sample?'Sample plans & payoff details':'Plans & payoff details');
        saved.open=savedOpen;saved.addEventListener('toggle',()=>{savedOpen=saved.open;});
        const cards=add(saved,'div','mp-cards');
        for(const p of plans)cards.append(singleCard(p,calculate(cfg,p),cfg));
      }
      const settings=details(root,'Plan settings & assumptions');settings.classList.add('mp-workflow-details');
      settings.open=settingsOpen;settings.addEventListener('toggle',()=>{settingsOpen=settings.open;});
      const stats=add(settings,'div','mp-overview');
      const upcoming=cfg.all.find(t=>isPayday(t));
      figure(stats,'Starting posted Checking',fmt(cfg.openingCents));
      figure(stats,'Next expected payday',upcoming?labelDate(upcoming.date):'Not scheduled');
      figure(stats,'Last CSV import',sample?'Sample data':labelDate(String(st.lastImportDate||'').slice(0,10),true));
      const flags=add(settings,'div','mp-controls');
      const debtSwitch=el('input');debtSwitch.type='checkbox';debtSwitch.checked=debtOn();debtSwitch.id='mp-include-debt';
      const debtLabel=add(flags,'label','mp-check');debtLabel.append(debtSwitch,document.createTextNode(' Include debt payments'));
      debtSwitch.addEventListener('change',()=>{if(sample)sampleDebt=debtSwitch.checked;else includeDebt=debtSwitch.checked;settingsOpen=true;paint();focus('#mp-include-debt');});
      if(!sample){
        const debtSettings=details(settings,'Which scheduled bills count as debt?');
        debtSettings.open=debtOpen;debtSettings.addEventListener('toggle',()=>{debtOpen=debtSettings.open;});
        add(debtSettings,'p','mp-muted','Linked payments count as debt automatically. For unlinked bills, review the suggestions or choose which ones to include. No transaction is edited.');
        add(debtSettings,'p','mp-muted','The switch affects the graph, calendar and balance table. The monthly calculator still uses your monthly inputs and selected scenarios.');
        if(!cfg.bills.size)add(debtSettings,'p','mp-muted','No scheduled Checking payments are in this date range.');
        [...cfg.bills.entries()].sort((a,b)=>Number(b[1].selected)-Number(a[1].selected)||a[1].name.localeCompare(b[1].name)).forEach(([key,bill])=>{
          const box=el('input');box.type='checkbox';box.checked=bill.selected;box.disabled=bill.linked;box.dataset.debtKey=key;
          const label=add(debtSettings,'label','mp-check');label.append(box,document.createTextNode(bill.name+(bill.linked?' (linked debt)':bill.automatic?' (suggested)':'')));
          box.addEventListener('change',()=>{const m=debtOverride();m.set(key,box.checked);st.planningDebtOverrides=[...m];app.saveState();settingsOpen=true;debtOpen=true;paint();[...root.querySelectorAll('[data-debt-key]')].find(b=>b.dataset.debtKey===key)?.focus({preventScroll:true});});
        });
      }
      const buffer=field(flags,'Checking buffer ($)',num('buffer',cfg.bufferCents/100));buffer.disabled=sample;
      buffer.addEventListener('change',()=>{const value=cash(buffer.value);if(value===null){app.showToast('Enter a valid nonnegative buffer.');return;}st.planningBufferCents=value;app.saveState();settingsOpen=true;paint();focus('[name=buffer]');});
      const inc=el('input');inc.type='checkbox';inc.checked=includePay;inc.id='mp-estimated-income';const incl=add(flags,'label','mp-check');incl.append(inc,document.createTextNode(' Include estimated pay'));
      inc.addEventListener('change',()=>{includePay=inc.checked;settingsOpen=true;paint();focus('#mp-estimated-income');});
      if(!sample&&monthly){settings.append(monthly);app.renderForecaster();}
      const info=details(settings,'How the estimate works');
      add(info,'p','mp-muted','Starts with the posted Checking ledger. Pending and future entries are modeled separately. Transfers affect Checking but are not earnings. Untimed charges are assumed to happen before expected deposits unless you mark a plan as after income. Unscheduled spending is not guessed.');
      add(info,'p','mp-muted','The second line includes all checked, dated scenarios together. Undated monthly estimates don’t change your Checking forecast. Paycheck delays are applied before payday-linked spending. Long ranges extend saved recurring rules where available; unscheduled spending is not included. The balance graph shows daily closing amounts; the dots mark lows that can happen earlier in a day.');
      add(info,'p','mp-muted','Debt estimates assume a fixed rate, fixed required principal-and-interest payment, no new card charges, and extra payments applied to principal after interest due. Dated extras count on the next modeled due date. Daily card accrual, promo rates and changing minimums can differ. Use lender figures for an actual payoff.');
      const link=el('a','mp-help-link','How extra principal payments are applied (CFPB)');link.href='https://files.consumerfinance.gov/f/documents/cfpb_checklist_monthly_mortgage_payment.pdf';link.target='_blank';link.rel='noopener noreferrer';info.append(link);
    }
    root.refreshScenarioView=paint;
    paint();
  }
  function mountDebt(root,app){const state=app.state;if(!snowballSelections.has(state))snowballSelections.set(state,{});const model=MoneyDebtLinks.model(state);const debts=[...model.byDebt.values()].map(d=>d.kind==='card'?cardTerms(d.record):{id:d.id,...debtTerms(d.record,app)}).filter(d=>d.balanceCents>0);TrackerRemake.debtCompare(root,debts,snowballSelections.get(state),today());}
  return {mount,effectiveClassic,mountDebt};
})();
