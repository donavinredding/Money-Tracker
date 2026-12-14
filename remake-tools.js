'use strict';
const TrackerRemake = (() => {
  const usd = new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
  const money = n => usd.format(n);
  const el = (tag,text,parent,cls) => {const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;if(parent)parent.append(n);return n;};
  const btn = (parent,text,fn) => {const b=el('button',text,parent,'btn');b.type='button';b.addEventListener('click',fn);return b;};
  const select = (items,v) => {const n=el('select'); for(const [value,label] of items)n.add(new Option(label,value));n.value=v;return n;};
  const number=(value,step='.01',max=100000000) => {const n=el('input');n.type='number';n.min=0;n.max=max;n.step=step;n.value=value;return n;};
  const field=(parent,name,input) => {const l=el('label',null,parent,'remake-field');el('span',name,l);l.append(input);return input;};
  function panel(app,title){
    const trigger=document.activeElement;
    app.openModal('<div class="modal-overlay active"><section class="modal remake-dialog" role="dialog" aria-modal="true" aria-labelledby="remake-dialog-title"></section></div>');
    const root=document.querySelector('.remake-dialog'), header=el('header',null,root,'remake-row');
    el('h2',title,header).id='remake-dialog-title';
    btn(header,'Close',()=>app.closeModal());
    const overlay=root.parentElement;
    const observer=new MutationObserver(()=>{if(!overlay.isConnected){observer.disconnect();if(trigger?.isConnected)trigger.focus({preventScroll:true});}});
    observer.observe(overlay.parentElement,{childList:true});
    root.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const options=[...root.querySelectorAll('button,input,select,summary,a[href]')].filter(x=>!x.disabled&&x.getClientRects().length);if(!options.length)return;if(e.shiftKey&&document.activeElement===options[0]){e.preventDefault();options.at(-1).focus();}else if(!e.shiftKey&&document.activeElement===options.at(-1)){e.preventDefault();options[0].focus();}});
    header.querySelector('button').focus();
    return root;
  }
  function lines(parent,series,{label,axis,marks=[],onMark,ticks=[],placement=false}={}){
    const ns='http://www.w3.org/2000/svg', make=(tag,attrs,text)=>{const n=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);if(text!=null)n.textContent=text;return n;};
    const w=580,h=245,g={l:86,r:31,t:20,b:38}, vals=series.flatMap(s=>s.values);
    const low=Math.min(...vals), high=Math.max(...vals), spread=high-low||1, maxCount=Math.max(2,...series.map(s=>s.values.length));
    const x=i=>g.l+i*(w-g.l-g.r)/(maxCount-1),y=v=>g.t+(high-v)/spread*(h-g.t-g.b);
    const svg=make('svg',{viewBox:'0 0 '+w+' '+h,role:'img','aria-label':label||'Line comparison',class:'remake-chart'});
    for(let i=0;i<=4;i++){
      const v=high-spread*i/4, yy=y(v);
      svg.append(make('line',{x1:g.l,y1:yy,x2:w-g.r,y2:yy,stroke:'#42465c','stroke-opacity':'.55'}),make('text',{x:g.l-8,y:yy+4,'text-anchor':'end',class:'remake-axis'},axis?axis(v):money(v)));
    }
    const colors=['#9daecc','#00e5ff','#bc92ff'];
    const order=series.map((s,j)=>[s,j]);if(placement)order.sort((a,b)=>Number(!!a[0].dash)-Number(!!b[0].dash));
    order.forEach(([s,j])=>{const c=s.color||colors[j%3];svg.append(make('polyline',{points:s.values.map((v,i)=>x(i)+','+y(v)).join(' '),stroke:c,'stroke-width':'2.6','stroke-dasharray':s.dash?'7 5':'none',fill:'none'})); const end=s.values.at(-1); if(Number.isFinite(end))svg.append(make('circle',{cx:x(s.values.length-1),cy:y(end),r:4,fill:c}));});
    for(const [i,tick] of ticks){
      const align=i===0?'start':i===maxCount-1?'end':'middle';
      svg.append(make('text',{x:x(i),y:h-13,'text-anchor':align,class:'remake-axis'},tick));
    }
    for(const m of marks){
      const datum=series[m.series], v=datum?.values[m.month];
      if(!Number.isFinite(v))continue;
      const c=make('circle',{cx:x(m.month),cy:y(v),r:6,fill:'#10121f',stroke:datum.color||colors[m.series], 'stroke-width':2,tabindex:0,role:'button','aria-label':m.label,class:'remake-marker'});
      const show=()=>onMark?.(m);
      c.addEventListener('click',show);c.addEventListener('keydown',e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();show();}});
      svg.append(c);
    }
    parent.append(svg);
    const legend=el('div',null,parent,'remake-legend');
    series.forEach((s,j)=>{const item=el('span',s.name+(!placement&&s.values.length?' · '+money(s.values.at(-1)):''),legend);item.style.setProperty('--series',s.color||colors[j%3]);});
  }

  const progressive=(taxable,thresholds,rates)=>thresholds.reduce((total,from,i)=>total+Math.max(0,Math.min(taxable,thresholds[i+1]??Infinity)-from)*rates[i],0);
  function estimatePaycheck({gross,periods,status,state,manualState,other,allowances}){
    // 2027 annualized planning estimate. Federal standard deduction, no W-4 adjustments.
    // https://www.irs.gov/irb/2026-48_irb
    // https://oklahoma.gov/content/dam/ok/en/tax/documents/resources/publications/businesses/withholding-tables/WHTables-2027.pdf (annual table)
    // https://www.ssa.gov/oact/COLA/cbb.html
    const joint=status==='joint';
    const cut=joint?[0,25600,104050,218250,416650,529100,793650]:[0,12800,52025,109125,208325,264550,661375];
    const federal=progressive(gross-(joint?33200:16600),cut,[.1,.12,.22,.24,.32,.35,.37])/periods;
    const stateTax=state==='OK'?progressive(gross-allowances*1000,joint?[0,20200,22500,27100]:[0,10100,11250,13550],[0,.025,.035,.045])/periods:state==='manual'?manualState:0;
    const payroll=(Math.min(192300,gross)*.062+gross*.0145+Math.max(0,gross-200000)*.009)/periods;
    const takeHome=gross/periods-federal-stateTax-payroll-other;
    return {federal,stateTax,payroll,takeHome};
  }
  function paycheck(app,{root,previous={},apply,onBack}={}){
    const container=root||panel(app,'Paycheck Calculator');
    const content=el('div',null,container,'remake-paycalc'); 
    if(onBack)btn(content,'‹ Edit scenario',()=>{content.remove();onBack();});
    if(root)el('h3','Paycheck Calculator',content);
    const mode=field(content,'Pay type',select([['hourly','Hourly'],['salary','Salary']],previous.mode||'hourly'));
    const row=el('div',null,content,'remake-fields');
    const rate=field(row,'Hourly rate ($)',number(previous.rate??'')), hours=field(row,'Hours per week',number(previous.hours??40,'.25',168));
    const salary=field(row,'Annual salary ($)',number(previous.salary??''));
    const cycle=field(row,'Pay frequency',select([[52,'Weekly'],[26,'Every 2 weeks'],[24,'Twice monthly'],[12,'Monthly']],previous.cycle||'26'));
    const tax=el('div',null,content,'remake-fields');
    const state=field(tax,'Work state',select([['OK','Oklahoma'],['TX','Texas'],['FL','Florida'],['manual','Other · enter state withholding']],previous.state||'OK'));
    const status=field(tax,'Filing status',select([['single','Single'],['joint','Married filing jointly']],previous.status||'single'));
    const manual=field(tax,'State withholding per paycheck ($)',number(previous.manualState??''));
    const allowed=field(tax,'Oklahoma allowances',number(previous.allowances??0,'1',99));
    const other=field(tax,'Other deductions per paycheck ($)',number(previous.other??0));
    const result=el('div',null,content);result.setAttribute('aria-live','polite');
    const done=apply?btn(content,'Use in this scenario',()=>{if(current)apply(current.result.takeHome,current.input);}):null;
    let current=null;
    function render(){
      const hourly=mode.value==='hourly', useManual=state.value==='manual';
      for(const v of [rate,hours])v.closest('label').hidden=!hourly;
      salary.closest('label').hidden=hourly;manual.closest('label').hidden=!useManual;allowed.closest('label').hidden=state.value!=='OK';
      result.replaceChildren();current=null;if(done)done.disabled=true;
      const required=[...(hourly?[rate,hours]:[salary]),...(useManual?[manual]:[]),...(state.value==='OK'?[allowed]:[]),other];
      if(required.some(n=>n.value===''||!n.checkValidity())){el('p','Enter your pay and deductions to see an estimate.',result,'mp-muted');return;}
      const input={mode:mode.value,rate:+rate.value,hours:+hours.value,salary:+salary.value,cycle:cycle.value,status:status.value,state:state.value,manualState:+manual.value,other:+other.value,allowances:+allowed.value};
      const gross=hourly?input.rate*input.hours*52:input.salary, periods=+cycle.value;
      const calc=estimatePaycheck({...input,gross,periods});
      current={input,result:calc};
      el('h3','Estimated take-home: '+money(calc.takeHome),result);
      el('p','Gross '+money(gross/periods)+' · Federal '+money(calc.federal)+' · State '+money(calc.stateTax)+' · Social Security & Medicare '+money(calc.payroll),result,'mp-muted');
      el('p','2027 planning estimate, not actual payroll withholding. Assumes one job, standard deduction, no tax credits, W-4 adjustments, or pre-tax reductions. Use Paycom’s take-home when available.',result,'mp-muted');
      if(done)done.disabled=calc.takeHome<=0;
    }
    content.addEventListener('input',render);content.addEventListener('change',render);render();
  }
  function apyValues(start,deposit,apy,months) {
    const r=Math.expm1(Math.log1p(apy/100)/12);
    let v=start;const points=[v];for(let i=0;i<months;i++){v=v*(1+r)+deposit;points.push(v);}
    return points;
  }
  function accounts(app){
    return Object.entries(app.state.accounts||{}).filter(([key,a])=>key!=='CHECKING'&&a&&(key==='SAVINGS'||String(a.type).toLowerCase()==='savings'||Number.isFinite(a.apy))).map(([key,a])=>{
      const saved=a.apy==null||a.apy===''?NaN:Number(a.apy);return {key,name:String(a.name||key),rate:Number.isFinite(saved)&&saved>=0?saved:null,balance:Math.max(0,key==='SAVINGS'?app.getBalances(key).available+app.getBalances(key).vaults:Number(a.verifiedBalance)||0)};
    });
  }
  function openApy(app, key){
    const list=accounts(app), root=panel(app,'Compare APY');
    if(!list.length){el('p','Add a savings account first.',root);return;}
    const initial=list.find(a=>a.key===key)||list[0];
    const choice=field(root,'Starting savings account',select(list.map(a=>[a.key,a.name]),initial.key));
    const baseRate=field(root,initial.rate==null?'Starting account APY (%) · not saved':'Starting account APY (%)',number(initial.rate??''));
    const target=field(root,'Compare with',select([['custom','Custom rate'],...list.filter(a=>a.key!==initial.key).map(a=>[a.key,a.name])],'custom'));
    const nextRate=field(root,'Comparison APY (%)',number(''));
    const assumptions=el('div',null,root,'remake-fields');
    const amount=field(assumptions,'Starting amount ($)',number(initial.balance));
    const deposit=field(assumptions,'Monthly deposit ($)',number(0));
    const months=field(assumptions,'Time',select([[6,'6 months'],[12,'1 year'],[24,'2 years'],[36,'3 years'],[60,'5 years']],'12'));
    const output=el('div',null,root);output.setAttribute('aria-live','polite');
    const draw=()=>{output.replaceChildren(); const as=list.find(a=>a.key===choice.value); const other=list.find(a=>a.key===target.value);
      for(const input of [baseRate,nextRate,amount,deposit])if(input.value===''||!input.checkValidity()){el('p','Enter both APYs and valid amounts to compare.',output,'mp-muted');return;}
      const m=+months.value, ar=+baseRate.value, br=+nextRate.value;
      if(ar>100||br>100){el('p','Enter APYs from 0% to 100%.',output);return;}
      const a=apyValues(+amount.value,+deposit.value,ar,m), b=apyValues(+amount.value,+deposit.value,br,m), diff=b.at(-1)-a.at(-1);
      el('h3',Math.abs(diff)<.005?'Same estimated interest':money(Math.abs(diff))+(diff>0?' more':' less')+' interest with the comparison',output);
      lines(output,[{name:as.name+' · '+ar+'%',values:a,dash:true},{name:(other?.name||'Custom rate')+' · '+br+'%',values:b,color:'#bc92ff'}],{label:'Projected savings balance',ticks:[[0,'Start'],[m,months.selectedOptions[0].textContent]]});
      el('p','Same starting amount and deposits for both rates. Assumes rates stay constant and deposits arrive at month-end. Nothing moves.',output,'mp-muted');
    };
    choice.addEventListener('change',()=>{const a=list.find(x=>x.key===choice.value);amount.value=a.balance;baseRate.value=a.rate??'';baseRate.previousElementSibling.textContent=a.rate==null?'Starting account APY (%) · not saved':'Starting account APY (%)';target.replaceChildren(...[['custom','Custom rate'],...list.filter(x=>x.key!==a.key).map(x=>[x.key,x.name])].map(([k,n])=>new Option(n,k)));nextRate.value='';draw();});
    target.addEventListener('change',()=>{nextRate.value=list.find(x=>x.key===target.value)?.rate??'';draw();});
    root.addEventListener('input',draw);months.addEventListener('change',draw);draw();
  }
  function savings(app){
    const host=document.querySelector('#savingsStats .stat-card');if(!host)return;
    const a=accounts(app).find(x=>x.key==='SAVINGS');
    el('p',a?.rate==null?'APY not saved':'Saved APY '+a.rate+'%',host,'mp-muted');
    const controls=el('div',null,host,'remake-row');
    btn(controls,'Compare APY',()=>openApy(app,'SAVINGS'));
    btn(controls,'Set APY',()=>{const root=panel(app,'Savings APY');const f=el('form',null,root);const input=field(f,'Annual percentage yield (%)',number(a?.rate??'', '.01',100));input.required=true;const save=el('button','Save APY',f,'btn btn-primary');save.type='submit';f.addEventListener('submit',e=>{e.preventDefault();if(!input.checkValidity())return;app.state.accounts.SAVINGS.apy=+input.value;app.saveState();app.closeModal();app.refreshCurrentView();});});
  }
  function today(app){
    const host=document.querySelector('#upcomingBillsPreview');if(!host)return;
    const header=el('div',null,host,'remake-row');
    el('h2','Upcoming bills',header);
    const view=select([[7,'Next 7 days'],[14,'Next 14 days'],[21,'Next 21 days'],[30,'Next 30 days']],app.upcomingBillDays||7);
    view.setAttribute('aria-label','Upcoming bills range');header.append(view);
    const list=el('div',null,host);
    const draw=()=>{list.replaceChildren();const start=MoneyPlan.localDate(),end=MoneyPlan.addDays(start,+view.value-1);
      const bills=['CHECKING','SAVINGS'].flatMap(account=>MoneyPlan.buildEvents(app.state,{account,startDate:start,endDate:end})).filter(e=>e.source==='recurring'&&e.kind==='expense'&&e.cents<0).sort((a,b)=>a.date.localeCompare(b.date));
      if(!bills.length)el('p','No scheduled bills in this range.',list,'mp-muted');
      for(const row of bills){const r=el('div',null,list,'remake-list-row');const desc=el('div',null,r);el('strong',row.label,desc);el('small',new Intl.DateTimeFormat('en-US',{weekday:'short',month:'short',day:'numeric'}).format(new Date(row.date+'T12:00:00')),desc);el('strong',money(row.cents/100),r,'remake-loss');}
    };
    view.addEventListener('change',()=>{app.upcomingBillDays=+view.value;draw();});draw();
  }

  function debtCompare(root,debts,state,today){
    if(!root||!debts.length)return;
    root.replaceChildren();
    root.classList.add('card','remake-debt-hero');
    el('h2','Projected debt balance',root);
    const order=[...debts].sort((a,b)=>a.balanceCents-b.balanceCents||a.label.localeCompare(b.label));
    const graph=el('div',null,root);
    const controls=el('div',null,root,'remake-fields');
    const selected=field(controls,'Scenario',select([['none','Compare all'],['snowball','Snowball'],['extra','Extra payment']],state.mode||'none'));
    const snow=field(controls,'Snowball · add $/month',number(state.snowAmount??0));
    const extra=field(controls,'Extra payment · add $/month',number(state.extraAmount??0));
    const target=field(controls,'Pay extra toward',select(order.map(d=>[d.id,d.label]),state.target||order[0].id));
    const route=el('p',order.map((d,i)=>(i+1)+' '+d.label).join('  ›  '),root,'remake-route');
    const legend=el('p','',root,'mp-muted');
    function render(){
      for(const f of [snow])f.closest('label').hidden=selected.value==='extra';
      for(const f of [extra,target])f.closest('label').hidden=selected.value==='snowball';
      route.hidden=selected.value==='extra';
      state.mode=selected.value;state.snowAmount=snow.value;state.extraAmount=extra.value;state.target=target.value;
      graph.replaceChildren();
      try{
        const month=today.slice(0,7), results=MoneySnowball.compare(order,Math.round((+snow.value||0)*100),600,month), alt=MoneySnowball.compare(order,Math.round((+extra.value||0)*100),600,month,target.value).target;
        const plans=[results.base,results.snowball,alt], names=['Normal','Snowball','Extra payment'], colors=['#a7b6cc','#00e5ff','#bc92ff'];
        const n=Math.max(...plans.map(p=>p.months.length));
        const dateFmt=new Intl.DateTimeFormat('en-US',{year:'numeric',month:'short',timeZone:'UTC'});
        const when=i=>{const [y,m]=month.split('-').map(Number);return dateFmt.format(new Date(Date.UTC(y,m-2+i,1)));};
        const marks=plans.flatMap((p,i)=>p.accounts.filter(d=>d.monthPaid>0).map(d=>({series:i,month:d.monthPaid,label:names[i]+' · '+d.label+' final payment · '+when(d.monthPaid)})));
        const active=selected.value==='snowball'?1:selected.value==='extra'?2:-1;
        const chartData=plans.map((p,i)=>({values:p.paidIn!=null?Array.from({length:n},(_,j)=>(p.months[j]?.remaining||0)/100):p.months.map(x=>x.remaining/100),name:names[i],color:active<0||active===i?colors[i]:colors[i]+'66',dash:i===0}));
        lines(graph,chartData,{label:'Normal, snowball, and targeted extra payment payoff forecasts',axis:n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',notation:'compact',maximumFractionDigits:1}).format(n),ticks:[[0,'Today'],...(n>4?[[Math.floor((n-1)/2),when(Math.floor((n-1)/2))]]:[]),[n-1,when(n-1)]],placement:true,marks,onMark:m=>{legend.textContent=m.label;}});
        const stats=el('div',null,graph,'remake-fields');
        plans.forEach((p,i)=>{const d=el('div',null,stats);el('strong',names[i],d);el('p',p.paidIn!=null?when(p.paidIn):p.stop?'Promo deadline needs review':'No payoff within estimate',d,'mp-muted');});
        legend.textContent='Select a dot to see the estimated final payment month. Fixed monthly estimates; no new charges.';
      }catch(e){el('p',e.message,graph,'mp-warn');}
    }
    controls.addEventListener('input',render);render();
  }
  const calendarStatus = row => String(row.status || '').toLowerCase();
  const calendarPosted = row => calendarStatus(row) === 'posted';
  const calendarPending = row => calendarStatus(row) === 'pending';
  const calendarPlanned = row => ['estimated','planned','scheduled'].includes(calendarStatus(row));
  const calendarLabel = (row, kind, cutoff) => calendarPosted(row) ? 'Posted' : calendarPending(row) ? 'Pending' : row.date < cutoff ? 'Unconfirmed' : kind === 'income' ? 'Expected' : 'Scheduled';
  const calendarInNet = (row, cutoff, past) => calendarPosted(row) || (!past && (row.date >= cutoff || calendarPending(row)));

  // Use one reconciled set for the month grid, day drawer, list and cash-flow chart.
  function calendarDays(state, prefix) {
    const map = new Map(), posted = new Map(), pending = new Map(), seen = new Set();
    const valid = row => row && !row.deletedAt && !row.isTemplate && /^\d{4}-\d{2}-\d{2}$/.test(row.date) && row.date.startsWith(prefix+'-');
    const append = row => {
      if (!map.has(row.date)) map.set(row.date, []);
      map.get(row.date).push(row);
    };
    const key = row => {
      const description = String(row.description || row.nickname || '').trim().toLowerCase().replace(/\s+/g,' ');
      const cents = MoneyPlan.toCents(row.amount);
      return description && row.account && Number.isFinite(cents) ? JSON.stringify([row.account,row.date,cents,description]) : null;
    };
    const count = (keys, k) => { if(k) keys.set(k,(keys.get(k)||0)+1); };
    const consume = (keys,k) => {
      if (!k || !keys.get(k)) return false;
      keys.set(k,keys.get(k)-1);
      return true;
    };
    const unique = row => {
      if (!row.id) return true;
      const id = JSON.stringify([row.account,row.id]);
      if (seen.has(id)) return false;
      seen.add(id);
      return true;
    };
    const tx = (state.transactions || []).filter(valid);
    for (const row of tx.filter(calendarPosted)) {
      append(row);
      count(posted,key(row));
    }
    const unmatchedPosted = new Map(posted);
    for (const row of [...tx.filter(calendarPending), ...(state.pendingItems || []).filter(valid)]) {
      if (!unique(row)) continue;
      const k = key(row);
      if (consume(unmatchedPosted,k)) continue;
      count(pending,k);
      append(calendarPending(row) ? row : {...row,status:'pending'});
    }
    for (const row of tx.filter(calendarPlanned)) {
      if (!unique(row)) continue;
      const slot = row.paycheckScheduledDate || row.date;
      if (row.ruleConfig?.skippedDates?.includes(slot) || row.ruleConfig?.dismissedDates?.includes(slot)) continue;
      const k = key(row);
      if (consume(posted,k) || consume(pending,k)) continue;
      append(row);
    }
    return map;
  }

  function calendarProjection(dayMap, classify, prefix, days, cutoff) {
    const start = prefix+'-01', end = prefix+'-'+days;
    const past = end < cutoff;
    const postedUntil = past ? days : cutoff < start ? 0 : Number(cutoff.slice(-2));
    const credits = Array(days+1).fill(0), anticipated = Array(days+1).fill(0);
    for (const [date, rows] of dayMap) {
      const day = Number(date.slice(-2));
      if (day < 1 || day > days) continue;
      for (const row of rows) {
        if (row.vaultId || !['expense','income'].includes(classify(row))) continue;
        const cents = MoneyPlan.toCents(row.amount);
        if (!Number.isFinite(cents)) continue;
        if (calendarPosted(row)) {
          if (day <= postedUntil) credits[day] += cents;
          else anticipated[day] += cents;
        } else if (calendarInNet(row,cutoff,past)) {
          anticipated[Math.max(day,postedUntil)] += cents;
        }
      }
    }
    const actual = [[0,0]], expected = [];
    let total = 0;
    for (let i=1;i<=postedUntil;i++) actual.push([i,total+=credits[i]]);
    if (!past) {
      expected.push([postedUntil,total]);
      for (let i=postedUntil;i<=days;i++) expected.push([i,total+=anticipated[i]]);
    }
    return {actual,expected,total,past,postedUntil};
  }

  function calendarChart(parent, model, days, prefix, onOpenDay) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg','svg');
    const add = (tag,attrs,text) => {
      const item = document.createElementNS(svg.namespaceURI,tag);
      for (const [key,val] of Object.entries(attrs)) item.setAttribute(key,val);
      if (text != null) item.textContent=text;
      svg.append(item);
      return item;
    };
    const w=360,h=156,l=60,r=9,t=12,b=27;
    const values=[...model.actual,...model.expected].map(point=>point[1]/100);
    const low=Math.min(0,...values), high=Math.max(0,...values);
    const floor=low===high?-1:low, ceiling=low===high?1:high;
    const x=i=>l+i*(w-l-r)/days, y=v=>t+(ceiling-v)*(h-t-b)/(ceiling-floor);
    svg.setAttribute('viewBox','0 0 '+w+' '+h);
    svg.setAttribute('class','remake-chart calendar-cash-chart');
    svg.setAttribute('role','slider');
    svg.setAttribute('tabindex','0');
    svg.setAttribute('aria-label','Inspect cumulative cash flow by date');
    svg.setAttribute('aria-describedby','calendar-chart-hint');
    svg.setAttribute('aria-valuemin','1');
    svg.setAttribute('aria-valuemax',String(days));
    const compact=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',notation:'compact',maximumFractionDigits:1});
    for (const axis of [...new Set([floor,0,ceiling])]) {
      const pos=y(axis);
      add('line',{x1:l,y1:pos,x2:w-r,y2:pos,class:axis===0?'calendar-zero-axis':'calendar-grid-axis'});
      if(axis!==0 && Math.abs(pos-y(0))<15) continue;
      add('text',{x:l-7,y:pos+3.5,'text-anchor':'end'},Math.abs(axis)<1000?money(axis).replace(/\.00$/,''):compact.format(axis));
    }
    add('path',{d:'M'+l+' '+t+'V'+(h-b)+'H'+(w-r),class:'calendar-grid-axis',fill:'none'});
    const draw=(points,cls)=>{
      if(points.length<2)return;
      const [[first,amount],...rest]=points;
      const path='M'+x(first)+' '+y(amount/100)+rest.map(([i,v])=>'H'+x(i)+'V'+y(v/100)).join('');
      add('path',{d:path,class:cls,fill:'none','vector-effect':'non-scaling-stroke'});
    };
    draw(model.expected,'calendar-plot-expected');draw(model.actual,'calendar-plot-posted');
    const mid=model.postedUntil>=7&&model.postedUntil<=days-7?model.postedUntil:Math.ceil(days/2);
    for (const [i,d,anchor] of [[0,1,'start'],[mid,mid,'middle'],[days,days,'end']]) {
      const date = prefix+'-'+String(d).padStart(2,'0');
      add('text',{x:x(i),y:h-9,'text-anchor':anchor},moneyDateLabel(date).split(',')[0]);
    }
    // Use chart-space coordinates so taps snap to the same day at any size.
    const cursor=add('line',{y1:t,y2:h-b,class:'calendar-chart-cursor','aria-hidden':'true'});
    const dotAttrs={r:4.5,'aria-hidden':'true'};
    const postedDot=add('circle',{...dotAttrs,class:'calendar-chart-dot posted'});
    const expectedDot=add('circle',{...dotAttrs,class:'calendar-chart-dot expected'});
    const cursorParts=[cursor,postedDot,expectedDot];
    const showPart=(node,on)=>node.style.display=on?'':'none';
    cursorParts.forEach(node=>showPart(node,false));
    const frame=el('div',null,parent,'calendar-chart-frame');
    frame.append(svg);
    const popup=el('div',null,frame,'calendar-chart-popup');
    popup.hidden=true;
    const popupHead=el('div',null,popup,'calendar-chart-popup-head');
    const dateNode=el('strong',null,popupHead);
    const dayButton=btn(popupHead,'View day',()=>onOpenDay(dateFor(selected)));
    const net=el('div',null,popup,'calendar-chart-popup-net');
    const labelNode=el('span',null,net);
    const amountNode=el('strong',null,net);
    const legend=el('div',null,parent,'calendar-cash-legend');
    el('span','Posted',legend,'calendar-key-posted');
    if(!model.past)el('span','Expected',legend,'calendar-key-expected');
    const hint=el('p','Select a point to see its date and net cash flow.',parent,'calendar-chart-hint');
    hint.id='calendar-chart-hint';
    const dateFor=day=>prefix+'-'+String(day).padStart(2,'0');
    const postedByDay=new Map(model.actual), expectedByDay=new Map(model.expected);
    const fmt=cents=>(cents>0?'+':'')+money(cents/100);
    let selected=Math.max(1,model.postedUntil), selectedSeries='posted';
    function hidePopup(){
      popup.hidden=true;
      cursorParts.forEach(node=>showPart(node,false));
    }
    function selectDay(day, reveal, pointerY) {
      selected=Math.min(days,Math.max(1,day));
      const date=moneyDateLabel(dateFor(selected)), pos=x(selected);
      const posted=postedByDay.get(selected), expected=expectedByDay.get(selected);
      if(posted==null)selectedSeries='expected';
      else if(expected==null)selectedSeries='posted';
      else if(pointerY!=null) selectedSeries=Math.abs(pointerY-y(expected/100))<Math.abs(pointerY-y(posted/100))?'expected':'posted';
      const value=selectedSeries==='posted'?posted:expected;
      const label=selectedSeries==='posted'?'Posted net':'Expected net';
      svg.setAttribute('aria-valuenow',String(selected));
      svg.setAttribute('aria-valuetext',[date,label+' '+fmt(value)].join('. '));
      if(!reveal)return;
      const vertical=y(value/100), dot=selectedSeries==='posted'?postedDot:expectedDot;
      popup.hidden=false;
      popup.dataset.series=selectedSeries;
      popup.dataset.side=vertical>h*.49?'above':'below';
      popup.style.setProperty('--point-x',100*pos/w+'%');
      popup.style.setProperty('--point-y',100*vertical/h+'%');
      dateNode.textContent=date.split(',')[0];
      labelNode.textContent=label;
      amountNode.textContent=fmt(value);
      dayButton.setAttribute('aria-label','View day details for '+date);
      cursor.setAttribute('x1',pos);cursor.setAttribute('x2',pos);
      cursorParts.forEach(node=>showPart(node,node===cursor||node===dot));
      dot.setAttribute('cx',pos);dot.setAttribute('cy',vertical);
    }
    selectDay(selected,false);
    frame.addEventListener('focusout',event=>{
      if(!frame.contains(event.relatedTarget))hidePopup();
    });
    frame.addEventListener('keydown',event=>{
      if(event.key==='Escape'&&!popup.hidden){
        event.preventDefault();event.stopPropagation();
        svg.focus({preventScroll:true});hidePopup();
      }
    });
    svg.addEventListener('click',event=>{
      const matrix=svg.getScreenCTM();if(!matrix)return;
      const point=new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
      if(point.x<l-5||point.x>w-r+5||point.y<t-8||point.y>h-b+8){hidePopup();return;}
      svg.focus({preventScroll:true});
      selectDay(Math.round((point.x-l)*days/(w-l-r)),true,point.y);
    });
    svg.addEventListener('keydown',event=>{
      let day;
      switch(event.key){
        case 'ArrowLeft': case 'ArrowDown': day=selected-1;break;
        case 'ArrowRight': case 'ArrowUp': day=selected+1;break;
        case 'Home': day=1;break;
        case 'End': day=days;break;
        case 'Enter': case ' ': day=selected;break;
        default:return;
      }
      event.preventDefault();selectDay(day,true);
    });
  }

  function calendar(app, dayMap, classify){
    const host=document.querySelector('#remakeCalendarFlow');if(!host)return;
    host.replaceChildren();
    const y=app.calendarMonth.getFullYear(),m=app.calendarMonth.getMonth();
    const days=new Date(y,m+1,0).getDate(),prefix=y+'-'+String(m+1).padStart(2,'0'),cutoff=MoneyPlan.localDate();
    const rows=[...dayMap.values()].flat().sort((a,b)=>b.date.localeCompare(a.date));
    const model=calendarProjection(dayMap,classify,prefix,days,cutoff);
    const cash=el('section',null,host,'desktop-calendar-cash');
    const top=el('div',null,cash,'remake-row remake-month-net');
    el('strong',model.past?'Month-end net':'Projected month-end net',top);
    const signed = n => (n>0?'+':'')+money(n);
    el('strong',signed(model.total/100),top,model.total>0?'remake-gain':model.total<0?'remake-loss':'');
    const chartCard=el('div',null,cash,'calendar-cash-card');
    el('h2','Cumulative net cash flow',chartCard);
    el('p','Income minus expenses · Transfers excluded',chartCard,'calendar-cash-caption');
    calendarChart(chartCard,model,days,prefix,date=>app.openDayDrawer(date));
    const activity=el('section',null,host,'desktop-calendar-activity');
    const header=el('div',null,activity,'remake-row calendar-activity-head');
    el('h2','Transactions',header);
    const options=[['all','All'],['posted','Posted'],['upcoming','Upcoming']];
    const filter=select(options,app.calendarTxnFilter||'all');
    filter.setAttribute('aria-label','Calendar transactions');
    filter.className='calendar-filter-select';header.append(filter);
    const group=el('div',null,header,'calendar-filter-buttons');
    group.setAttribute('role','group');group.setAttribute('aria-label','Filter calendar transactions');
    const buttons=options.map(([value,label])=>btn(group,label,()=>applyFilter(value)));
    el('p','Chart still shows the whole month',activity,'calendar-filter-note mp-muted');
    const items=el('div',null,activity,'desktop-transactions');
    const footer=el('div',null,activity,'desktop-transaction-footer');
    const status=el('span',null,footer,'mp-muted');status.setAttribute('aria-live','polite');
    let limit=12;
    const more=btn(footer,'Show more',()=>{const previous=limit;limit+=12;draw();items.children[previous]?.focus({preventScroll:true});});
    function applyFilter(value){
      filter.value=value;app.calendarTxnFilter=value;limit=12;draw();
    }
    function draw(){
      buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(filter.value===options[i][0])));
      items.replaceChildren();
      const shown=rows.filter(row=>filter.value==='all'||(filter.value==='posted'?calendarPosted(row):!model.past&&!calendarPosted(row)&&(row.date>=cutoff||calendarPending(row))));
      if(!shown.length)el('p','No transactions for this filter.',items,'mp-muted');
      const visible=shown.slice(0,limit);
      footer.hidden=!shown.length;
      more.hidden=visible.length===shown.length;
      status.textContent='Showing '+visible.length+' of '+shown.length+' transactions';
      for(const row of visible){
        const b=btn(items,'',()=>app.openDayDrawer(row.date));
        b.classList.add('remake-list-row','remake-transaction');
        const kind=classify(row), label=calendarLabel(row,kind,cutoff);
        const name=row.nickname||row.description||'Transaction', fullDate=moneyDateLabel(row.date);
        const amount=Number(row.amount)||0;
        b.setAttribute('aria-label', [name,fullDate,label,signed(amount)].join(' · '));
        const date=el('span',null,b,'calendar-list-date');
        date.setAttribute('aria-hidden','true');
        el('span',fullDate.split(' ')[0],date);
        el('strong',String(Number(row.date.slice(-2))),date);
        const desc=el('span',null,b,'calendar-list-description');
        el('strong',name,desc);
        el('small',fullDate+' · '+label,desc,'calendar-list-desktop-meta');
        el('small',label,desc,'calendar-list-badge calendar-status-'+label.toLowerCase());
        el('strong',signed(amount),b,'calendar-list-amount '+(kind==='income'?'remake-gain':kind==='expense'?'remake-loss':''));
      }
    }
    filter.addEventListener('change',()=>applyFilter(filter.value));draw();
  }
  return {panel,openApy,savings,today,calendar,calendarDays,calendarProjection,calendarLabel,calendarInNet,apyValues,lines,paycheck,estimatePaycheck,debtCompare};
})();
if(typeof module==='object'&&module.exports)module.exports=TrackerRemake;
