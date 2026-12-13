'use strict';
const ForecasterUI = (() => {
  const usd = new Intl.NumberFormat('en-US', {style:'currency', currency:'USD'});
  const shortDate = new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',timeZone:'UTC'});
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
  const kinds=[['purchase','One-time purchase or expense'],['monthly','New monthly expense'],['split','Split a purchase across paychecks'],['delay','Delay an upcoming paycheck'],['debt','Extra debt payment']];

  function cleanPlans(state){
    if(!Array.isArray(state.planningScenarios))return [];
    return state.planningScenarios.filter(p=>p&&typeof p.id==='string'&&typeof p.name==='string'&&valid(p.date)&&kinds.some(k=>k[0]===p.kind)&&(p.kind==='delay'||Number.isSafeInteger(p.cents)&&p.cents>0&&p.cents<=10000000000)).slice(0,24);
  }
  function monthlyDates(start,end){
    const a=[];for(let n=0;n<600;n++){const d=addMonths(start,n);if(d>end)break;a.push(d);}return a;
  }
  function debtTerms(loan,app){
    const payment=typeof app.getLoanPI==='function'?app.getLoanPI(loan):Math.max(0,(Number(loan.currentPayment??loan.minPayment)||0)-(Number(loan.escrow)||0));
    return {label:String(loan.name||'Debt'),balanceCents:Math.round((Number(loan.balance)||0)*100),apr:Number(loan.rate)||0,requiredCents:Math.round(payment*100)};
  }

  function mount(root,app){
    const st=app.state;
    let view='compare',grain='day',horizon=35,sample=false,includePay=true,highlight=null;
    let draft=null;
    const sourceDay=today();
    const demoDay='2027-04-06';
    const sampleEvents=[
      {date:'2027-04-09',cents:-28000,label:'Upcoming bills',kind:'expense',certainty:'planned'},
      {date:'2027-04-12',cents:70000,label:'Expected payday',kind:'income',certainty:'estimated',isPaycheck:true},
      {date:'2027-04-26',cents:70000,label:'Expected payday',kind:'income',certainty:'estimated',isPaycheck:true}
    ];
    const samplePlans=[
      {id:'sample-buy',name:'Buy now',kind:'purchase',date:demoDay,cents:30000},
      {id:'sample-later',name:'Buy after payday',kind:'purchase',date:'2027-04-12',cents:30000,afterIncome:true}
    ];
    let editorOpen=false;
    const baseBuffer=()=>sample?10000:Math.max(0,safeNumber(st.planningBufferCents,10000));
    const core=()=>{
      const startDate=sample?demoDay:sourceDay, endDate=addDays(startDate,horizon-1);
      const openingCents=sample?62000:Math.round((Number(app.getBalances('CHECKING').ledger)||0)*100);
      const all=sample?sampleEvents:MoneyPlan.buildEvents(st,{account:'CHECKING',startDate,endDate});
      return {startDate,endDate,openingCents,bufferCents:baseBuffer(),all,
        events:includePay?all:all.filter(e=>!canDeposit(e)||e.certainty==='posted')};
    };
    function calculate(core,p){
      const {startDate,endDate}=core;
      let events=core.events,scenarioEvents=[],note='',debts=[];
      const debit=(date,cents,suffix='')=>({date,cents:-cents,label:p.name+suffix,kind:p.kind==='debt'?'debt':'purchase',certainty:'planned',afterIncome:!!p.afterIncome});
      if (p.kind==='purchase') scenarioEvents=[debit(p.date,p.cents)];
      if (p.kind==='monthly') scenarioEvents=monthlyDates(p.date,endDate).map(d=>debit(d,p.cents));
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
        const dates=p.frequency==='monthly'?monthlyDates(p.date,endDate):p.frequency==='payday'?payDates():[p.date];
        if(!dates.length)note='No configured paydays match this window. Try a monthly or one-time extra instead.';
        scenarioEvents=dates.map(d=>({...debit(d,p.cents),afterIncome:!!after}));
        const primary=Math.round(p.cents*(p.splitPercent||100)/100), secondary=p.cents-primary;
        debts=[{terms:p.debt,extraCents:primary},...(p.debtSecond&&secondary>0?[{terms:p.debtSecond,extraCents:secondary}]:[])].flatMap(({terms,extraCents})=>{
          if(!terms||!extraCents||typeof MoneyDebt==='undefined')return [];
          const quoteDates=p.frequency==='monthly'?monthlyDates(p.date,addMonths(startDate,599)):dates;
          try{
            const quote=MoneyDebt.compare({...terms,asOfDate:startDate,firstPaymentDate:p.firstPaymentDate||undefined,
              extraCents:0,extraEvents:quoteDates.map(date=>({date,cents:extraCents}))});
            return [{quote,terms,extraCents}];
          }catch{return [];}
        });
      }
      if (p.kind!=='delay'&&p.date>endDate)note='This plan starts after the current forecast window.';
      return {p,sim:MoneyPlan.simulate({...core,events,scenarioEvents}),note,debts};
    }
    function form(parent,core){
      if(!editorOpen)return;
      const f=add(parent,'form','mp-editor');f.noValidate=true;
      const d=draft||{id:null,kind:'purchase',date:core.startDate,cents:0};
      add(f,'h3','',d.id?'Edit plan':'Try a plan');
      const grid=add(f,'div','mp-form-grid');
      field(grid,'Plan name',textInput('name',d.name,'e.g. Buy after payday'));
      const kind=field(grid,'What are we trying?',select('kind',kinds,d.kind));
      const date=field(grid,'Start date',num('date',d.date,{type:'date'}));date.min=core.startDate;
      const amt=field(grid,'Amount ($)',num('amount',d.cents?d.cents/100:''));
      const after=el('input');after.name='after';after.type='checkbox';after.checked=!!d.afterIncome;
      const afterLabel=add(grid,'label','mp-check');afterLabel.append(after,document.createTextNode(' Only spend after income is available that day'));
      const fields=add(f,'div','mp-form-grid mp-extra');
      const help=add(f,'p','mp-muted');
      const renderFields=()=>{
        const k=kind.value;fields.replaceChildren();amt.closest('label').hidden=k==='delay';afterLabel.hidden=['split','delay'].includes(k);
        if(k==='split'){field(fields,'Number of paychecks',num('count',d.count||2,{step:'1',min:'2',max:'16'}));}
        if(k==='delay'){field(fields,'Days later',num('count',d.count||7,{step:'1',min:'1',max:'60'}));}
        if(k==='debt'){
          const loans=(st.loans||[]).filter(l=>l&&l.id!=null);
          const termsGrid=(target,prefix,existing)=>{
            const group=add(target,'div','mp-form-grid');
            const names=[['manual','Enter debt manually'],...loans.map(l=>[String(l.id),String(l.name||'Saved debt')])];
            const picker=field(group,prefix==='secondary'?'Second debt':'Car, home or credit card',select(prefix+'Source',names,existing?.id||'manual'));
            if(!picker.value)picker.value='manual';
            const nm=field(group,'Debt label',textInput(prefix+'Name',existing?.label,'e.g. Credit card'));
            const bal=field(group,'Principal balance ($)',num(prefix+'Balance',existing?.balanceCents!=null?existing.balanceCents/100:''));
            const rate=field(group,'Annual interest rate (%)',num(prefix+'Rate',existing?.apr??'',{step:'0.001',max:'100'}));
            const minimum=field(group,'Required principal & interest ($/month)',num(prefix+'Min',existing?.requiredCents!=null?existing.requiredCents/100:''));
            picker.addEventListener('change',()=>{const loan=loans.find(l=>String(l.id)===picker.value);if(!loan)return;const t=debtTerms(loan,app);nm.value=t.label;bal.value=t.balanceCents/100;rate.value=t.apr;minimum.value=t.requiredCents/100;});
          };
          field(fields,'Extra payment frequency',select('frequency',[['once','One time'],['monthly','Monthly'],['payday','Each forecast payday']],d.frequency||'monthly'));
          field(fields,'Next required payment date (optional)',num('firstPaymentDate',d.firstPaymentDate||'',{type:'date'}));
          const d1=add(f,'div','mp-terms');d1.dataset.dynamicDebt='yes';add(d1,'h4','','First debt');termsGrid(d1,'primary',d.debt);f.insertBefore(d1,help);
          const toggle=add(fields,'label','mp-check');const box=el('input');box.type='checkbox';box.name='split';box.checked=!!d.debtSecond;toggle.append(box,document.createTextNode(' Split the extra between two debts'));
          const d2=add(f,'div','mp-terms');d2.dataset.dynamicDebt='yes';d2.hidden=!box.checked;f.insertBefore(d2,help);
          add(d2,'h4','','Second debt');termsGrid(d2,'secondary',d.debtSecond);
          field(d2,'Percent toward first debt',num('percent',d.splitPercent===100?50:d.splitPercent||50,{step:'1',min:'1',max:'99'}));
          box.addEventListener('change',()=>{d2.hidden=!box.checked;});
        }
        help.textContent=k==='debt'?'Use the contract interest rate and exclude mortgage escrow from the required payment above. Make sure required payments are already on your calendar. This plan adds only extra payments.':
          k==='split'?'The exact total is split across distinct upcoming payday dates. These are planned cash outflows, not a financing offer.':
          k==='delay'?'Choose the date of an estimated payday already visible on the Timeline or Calendar. The plan moves one paycheck on that date.':'Only the plan changes. It does not create or edit a real transaction.';
      };
      kind.addEventListener('change',()=>{f.querySelectorAll('[data-dynamic-debt]').forEach(x=>x.remove());renderFields();});
      renderFields();
      const status=add(f,'p','mp-error');status.setAttribute('role','status');
      const actions=add(f,'div','mp-controls');const submit=add(actions,'button','btn btn-primary',sample?'Apply sample plan':'Save plan');submit.type='submit';btn(actions,'Cancel',()=>{draft=null;editorOpen=false;paint();});
      f.addEventListener('submit',e=>{
        e.preventDefault();
        const fd=new FormData(f), value=n=>String(fd.get(n)||''), k=value('kind'), amount=cash(value('amount'));
        const start=value('date'), fail=x=>{status.textContent=x;};
        if(!valid(start)||start<core.startDate)return fail('Choose a start date today or later.');
        if(k!=='delay'&&!(amount>0))return fail('Enter a positive amount in dollars and cents.');
        const plan={id:d.id||crypto.randomUUID(),name:value('name').trim().slice(0,64)||kinds.find(x=>x[0]===k)[1],kind:k,date:start,cents:amount||0,afterIncome:fd.has('after')};
        if(k==='delay'||k==='split'){
          const count=Number(value('count')), min=k==='split'?2:1,max=k==='split'?16:60;
          if(!Number.isInteger(count)||count<min||count>max)return fail('Enter a whole number from '+min+' to '+max+'.');
          plan.count=count;
        }
        if(k==='debt'){
          const read=p=>{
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
        const plans=sample?samplePlans:cleanPlans(st);
        const i=plans.findIndex(p=>p.id===plan.id);
        if(i<0&&plans.length>=24)return fail('You have 24 saved plans. Remove one before creating another.');
        if(i>=0)plans[i]=plan;else plans.push(plan);
        if(!sample){st.planningScenarios=plans;app.saveState();}
        highlight=plan.id;draft=null;editorOpen=false;paint();
        root.querySelector('[data-focused-plan]')?.focus();
      });
    }

    function projectionTable(parent,sim){
      const groups=MoneyPlan.group(sim,grain);
      const scroll=add(parent,'div','mp-table-wrap');
      const table=add(scroll,'table','mp-table');
      const cap=add(table,'caption','', 'Projected Checking · '+({day:'daily',week:'weekly',month:'monthly'}[grain]));
      const tr=add(add(table,'thead'),'tr');
      for(const label of ['Period','In','Out','Ends at','Low point']){const th=add(tr,'th','',label);th.scope='col';}
      const body=add(table,'tbody');
      for(const g of groups){
        const row=add(body,'tr',g.lowCents<sim.bufferCents?'mp-risk-row':'');
        const th=add(row,'th','',labelDate(g.date)+(g.endDate&&g.endDate!==g.date?'–'+labelDate(g.endDate):''));th.scope='row';
        add(row,'td','',fmt(g.inCents));add(row,'td','',fmt(Math.abs(g.outCents||0)));
        add(row,'td','',fmt(g.closingCents));add(row,'td','',fmt(g.lowCents)+' · '+labelDate(g.lowDate));
      }
    }
    function chart(parent,base,alt,buffer){
      const set1=MoneyPlan.group(base,grain),set2=alt?MoneyPlan.group(alt,grain):[];
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');svg.setAttribute('viewBox','0 0 640 200');svg.setAttribute('role','img');
      svg.setAttribute('aria-label','Projected Checking line chart. Baseline low '+fmt(base.lowCents)+' on '+labelDate(base.lowDate)+(alt?'; selected plan low '+fmt(alt.lowCents)+' on '+labelDate(alt.lowDate):'')+'. Full figures in the table below.');
      const draw=(tag,attr)=>{const n=document.createElementNS(svg.namespaceURI,tag);for(const [k,v] of Object.entries(attr))n.setAttribute(k,v);svg.append(n);return n;};
      const all=[buffer,base.openingCents,...set1.flatMap(x=>[x.closingCents,x.lowCents]),...set2.flatMap(x=>[x.closingCents,x.lowCents])].filter(Number.isFinite);
      const l=Math.min(...all),h=Math.max(...all),pad=Math.max(1000,(h-l)*.1),y=n=>175-(n-l+pad)/(h-l+2*pad)*155;
      const x=i=>24+i/Math.max(1,set1.length-1)*590;
      draw('line',{x1:15,x2:620,y1:y(buffer),y2:y(buffer),stroke:'#f7be62','stroke-dasharray':'5 4'});
      const t=draw('text',{x:20,y:Math.max(12,y(buffer)-6),fill:'#f7be62','font-size':'13'});t.textContent='Buffer '+fmt(buffer);
      for(const [values,color,sim] of [[set1,'#70e7d3',base],[set2,'#ffa6ae',alt]]){
        if(!values.length||!sim)continue;
        draw('polyline',{points:values.map((b,i)=>x(i)+','+y(b.closingCents)).join(' '),fill:'none',stroke:color,'stroke-width':3,'stroke-linejoin':'round'});
        const min=values.findIndex(g=>g.lowDate===sim.lowDate);if(min!==-1)draw('circle',{cx:x(min),cy:y(sim.lowCents),r:5,fill:color,stroke:'#101928','stroke-width':1});
      }
      parent.append(svg);
      add(parent,'p','mp-muted',labelDate(set1[0]?.date)+' to '+labelDate(set1.at(-1)?.endDate||set1.at(-1)?.date)+' · Lines show ending balances; dots show the lowest balance, which can happen earlier in the period.');
    }
    function singleCard(p,result,core){
      const {sim,note,debts}=result;
      const card=el('article','mp-card '+(sim.lowCents<core.bufferCents?'mp-risk':''));
      const title=add(card,'h3','',p.name);if(p.id===highlight){title.dataset.focusedPlan='yes';title.tabIndex=-1;}
      add(card,'p','mp-badge',sim.lowCents<0?'Projected below $0':sim.lowCents<core.bufferCents?'Below buffer':'At or above buffer');
      figure(card,'Lowest balance · '+labelDate(sim.lowDate),fmt(sim.lowCents));
      add(card,'p','mp-muted','Ends at '+fmt(sim.endCents)+(sim.lowCents<core.bufferCents?' · '+fmt(core.bufferCents-sim.lowCents)+' under buffer':''));
      if(note)add(card,'p','mp-warn',note);
      if(p.kind==='purchase'){
        const earliest=MoneyPlan.earliestDate({...core,purchaseCents:p.cents,afterIncome:p.afterIncome});
        add(card,'p','mp-muted',earliest?'Earliest date that fits: '+labelDate(earliest):'No date fits this buffer in the selected window.');
      }
      if(p.kind==='debt'){
        if(!debts.length)add(card,'p','mp-muted','No payoff estimate available for these inputs.');
        for(const {quote,terms,extraCents} of debts){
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
        add(card,'p','mp-muted',p.frequency==='payday'?'Payoff estimate includes only extra paydays visible in this forecast window.':'Fixed-rate estimate. Cash forecast reserves the full extra amount on each planned date.');
      }
      const buttons=add(card,'div','mp-controls');
      btn(buttons,'View timeline',()=>{highlight=p.id;view='timeline';paint();});
      btn(buttons,'Edit',()=>{draft=p;editorOpen=true;paint();root.querySelector('[name=name]')?.focus();});
      btn(buttons,'Remove plan',()=>{if(!window.confirm('Remove this saved plan? No transaction will be changed.'))return;
        if(sample){const i=samplePlans.findIndex(x=>x.id===p.id);if(i>=0)samplePlans.splice(i,1);}
        else{st.planningScenarios=cleanPlans(st).filter(x=>x.id!==p.id);app.saveState();}if(highlight===p.id)highlight=null;paint();},'btn btn-sm');
      return card;
    }

    function paint(){
      root.replaceChildren();
      if(typeof MoneyPlan==='undefined'){add(root,'p','mp-warn','Forecaster components did not load. Refresh once to try again.');return;}
      const cfg=core(), baseline=MoneyPlan.simulate(cfg);
      const plans=sample?samplePlans:cleanPlans(st);
      const results=plans.map(p=>calculate(cfg,p));
      const active=results.find(r=>r.p.id===highlight)||null;
      const head=add(root,'header','mp-head');
      add(head,'h2','','Forecaster');add(head,'p','mp-muted',sample?'Sample mode. Nothing is saved to your real profile.':'Compare plans against your current Checking forecast. No money moves.');
      btn(head,sample?'Use my profile':'Try sample',()=>{sample=!sample;draft=null;highlight=null;editorOpen=false;paint();},'btn btn-sm');
      const stats=add(root,'div','mp-overview');
      const upcoming=cfg.all.find(t=>isPayday(t));
      figure(stats,'Starting posted Checking',fmt(cfg.openingCents));
      figure(stats,'Next expected payday',upcoming?labelDate(upcoming.date):'Not scheduled');
      figure(stats,'Last CSV import',sample?'Sample data':labelDate(String(st.lastImportDate||'').slice(0,10),true));
      const flags=add(root,'div','mp-controls');
      const windowSelect=field(flags,'Forecast window',select('window',[['35','35 days'],['90','90 days'],['180','180 days']],String(horizon)));
      windowSelect.addEventListener('change',()=>{horizon=Number(windowSelect.value);paint();root.querySelector('[name=window]').focus();});
      const buffer=field(flags,'Checking buffer ($)',num('buffer',cfg.bufferCents/100));
      buffer.disabled=sample;
      buffer.addEventListener('change',()=>{const value=cash(buffer.value);if(value===null){app.showToast('Enter a valid nonnegative buffer.');return;}st.planningBufferCents=value;app.saveState();paint();root.querySelector('[name=buffer]').focus();});
      const inc=el('input');inc.type='checkbox';inc.checked=includePay;inc.id='mp-estimated-income';const incl=add(flags,'label','mp-check');incl.append(inc,document.createTextNode(' Include estimated pay'));
      inc.addEventListener('change',()=>{includePay=inc.checked;paint();root.querySelector('#mp-estimated-income').focus();});
      const tabs=add(root,'nav','mp-switch');tabs.setAttribute('aria-label','Forecaster view');
      for(const [v,txt] of [['compare','Compare'],['timeline','Timeline'],['calendar','Calendar']]){
        const b=btn(tabs,txt,()=>{view=v;paint();root.querySelector('[data-mp-view="'+v+'"]').focus();},'btn');b.dataset.mpView=v;b.setAttribute('aria-pressed',String(view===v));}
      const toolbar=add(root,'div','mp-controls');btn(toolbar,'Try a plan',()=>{draft=null;editorOpen=true;paint();root.querySelector('[name=name]').focus();},'btn btn-primary');
      form(root,cfg);
      if(view==='compare'){
        const cards=add(root,'div','mp-cards');const b=add(cards,'article','mp-card mp-baseline');add(b,'h3','','Current plan');figure(b,'Lowest balance · '+labelDate(baseline.lowDate),fmt(baseline.lowCents));add(b,'p','mp-muted','Ends at '+fmt(baseline.endCents));
        if(!plans.length)add(b,'p','mp-muted','Try a purchase, recurring bill or extra debt payment to see what changes.');
        for(const r of results)cards.append(singleCard(r.p,r,cfg));
      }else{
        const controls=add(root,'div','mp-controls');
        const grp=field(controls,'Show by',select('grain',[['day','Day'],['week','Week'],['month','Month']],grain));
        grp.addEventListener('change',()=>{grain=grp.value;paint();root.querySelector('[name=grain]').focus();});
        const plan=field(controls,'Compare against current plan',select('overlay',[['','Current plan only'],...plans.map(p=>[p.id,p.name])],highlight||''));
        plan.addEventListener('change',()=>{highlight=plan.value||null;paint();root.querySelector('[name=overlay]').focus();});
        const shown=active?.sim||baseline;
        const section=add(root,'section','mp-card');add(section,'h3','',active?.p.name||'Current plan');figure(section,'Lowest balance · '+labelDate(shown.lowDate),fmt(shown.lowCents));
        if(view==='timeline'){chart(section,baseline,active?.sim,cfg.bufferCents);projectionTable(section,shown);}
        else{
          for(const period of MoneyPlan.group(shown,grain)){
            const days=shown.days.filter(d=>d.date>=period.date&&d.date<=(period.endDate||period.date));
            const items=days.flatMap(d=>(d.events||[]).map(e=>({...e,date:d.date})));
            if(!items.length&&grain==='day')continue;
            const disclosure=details(section,labelDate(period.date)+(period.endDate&&period.endDate!==period.date?'–'+labelDate(period.endDate):'')+' · Low '+fmt(period.lowCents)+' · End '+fmt(period.closingCents));
            if(grain==='day')disclosure.open=true;
            if(!items.length)add(disclosure,'p','mp-muted','No expected movements.');
            for(const e of items)add(disclosure,'p','mp-calendar-row',labelDate(e.date)+' · '+e.label+' · '+fmt(e.cents)+' · '+(e.certainty||'planned'));
          }
          if(!shown.days.some(d=>d.events?.length))add(section,'p','mp-muted','No scheduled movements in this period.');
        }
      }
      const info=details(root,'What is included and what is an estimate?');
      add(info,'p','mp-muted','Starts with the posted Checking ledger. Pending and future entries are modeled separately. Transfers affect Checking but are not earnings. Untimed charges are assumed to happen before expected deposits unless you mark a plan as after income. Unscheduled spending is not guessed.');
      add(info,'p','mp-muted','Debt estimates assume a fixed rate, fixed required principal-and-interest payment, no fees, no new card charges, and extra payments applied to principal after interest due. Dated extras count on the next modeled due date. Daily card accrual, promo rates and changing minimums can differ. Use lender figures for an actual payoff.');
      const link=el('a','mp-help-link','How extra principal payments are applied (CFPB)');link.href='https://files.consumerfinance.gov/f/documents/cfpb_checklist_monthly_mortgage_payment.pdf';link.target='_blank';link.rel='noopener noreferrer';info.append(link);
    }
    paint();
  }
  return {mount};
})();
