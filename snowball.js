/* Monthly debt comparison. Does not modify the ledger or make payments. */
(function(root){
  'use strict';
  const MAX_MONTHS=600;
  const sum=(rows,pick)=>rows.reduce((total,row)=>{
    const value=total+pick(row);
    if(!Number.isSafeInteger(value))throw new RangeError('The amounts are too large to estimate safely.');
    return value;
  },0);
  const cents=n=>Number.isSafeInteger(n)&&n>=0;
  const validDay=s=>/^\d{4}-\d\d-\d\d$/.test(s||'') && Number.isFinite(Date.parse(s+'T00:00:00Z')) &&
    new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s;
  function compare(debts,extraCents,maxMonths=MAX_MONTHS,first=null, targetId=null){
    if(!Array.isArray(debts)||!debts.length||!cents(extraCents)||!Number.isInteger(maxMonths)||maxMonths<1||maxMonths>MAX_MONTHS)
      throw new RangeError('Choose at least one debt and a valid monthly extra amount.');
    if(new Set(debts.map(d=>d.id)).size!==debts.length||debts.some(d=>!cents(d.balanceCents)||!cents(d.requiredCents)||(!d.requiredCents&&!d.card)||!Number.isFinite(d.apr)||d.apr<0||d.apr>100))
      throw new RangeError('Check each selected debt’s saved balance, APR, and monthly payment.');
    if(debts.some(d=>d.card&&(!validDay(first+'-01')||!validDay(d.card.dueDate)||!cents(d.card.promoCents)||d.card.promoCents>d.balanceCents||
      !cents(d.card.shareCents)||d.card.promoCents>0&&!validDay(d.card.expires))))
      throw new RangeError('Update the selected card’s statement and promo dates in Debt Payoff.');
    const start=debts.filter(d=>d.balanceCents>0);
    const budget=sum(start,d=>d.requiredCents)+extraCents;
    if(!cents(budget))throw new RangeError('The monthly budget is too large.');
    if(!budget&&start.length)throw new RangeError('Add a monthly extra amount to estimate debts with no minimum payment.');
    const day=(d,period)=>{
      if(!d.card)return period+'-01';
      const [y,m]=period.split('-').map(Number);
      const end=new Date(Date.UTC(y,m,0)).getUTCDate();
      return period+'-'+String(Math.min(end,Number(d.card.dueDate.slice(-2)))).padStart(2,'0');
    };
    function run(mode){
      const accounts=start.map(d=>({...d,regular:d.balanceCents-(d.card?.promoCents||0),promo:d.card?.promoCents||0,
        remaining:d.balanceCents,monthPaid:null,promoPaid:null}));
      const months=[{remaining:sum(accounts,d=>d.remaining),payments:[]}];
      let interestTotal=0,stop=null;
      const warning=d=>({label:d.label,expires:d.card.expires,remaining:d.promo});
      for(let month=1;month<=maxMonths&&months.at(-1).remaining>0;month++){
        const period=first?dateAt(first,month-1).toISOString().slice(0,7):null;
        const expired=accounts.find(d=>d.promo>0&&day(d,period)>=d.card.expires);
        if(expired){stop=warning(expired);break;}
        const due=accounts.filter(d=>d.remaining>0&&(!d.card||day(d,period)>=d.card.dueDate));
        const promoPaidThisMonth=new Map();
        function pay(d,available){
          const used=Math.min(d.remaining,available);
          // Apply the saved promo share once per cycle, capped by the actual
          // budget. Remaining dollars go to regular purchases first.
          const already=promoPaidThisMonth.get(d.id)||0;
          const reserve=Math.min(d.promo,used,Math.max(0,(d.card?.shareCents||0)-already));
          const regularPaid=Math.min(d.regular,used-reserve);
          const promoPaid=used-regularPaid;
          d.regular-=regularPaid;d.promo-=promoPaid;d.remaining-=used;
          promoPaidThisMonth.set(d.id,already+promoPaid);
          if(promoPaid&&!d.promo&&d.promoPaid===null)d.promoPaid=month;
          return used;
        }
        const payments=due.map(d=>{
          const interest=Math.round(d.regular*d.apr/1200);
          d.regular=sum([d.regular,interest],n=>n);
          d.remaining=sum([d.remaining,interest],n=>n);
          const regular=pay(d,d.requiredCents);
          return {id:d.id,regular,interest,extra:0};
        });
        const reserve=sum(accounts.filter(d=>d.remaining>0&&d.card&&day(d,period)<d.card.dueDate),d=>d.requiredCents);
        let pool=mode==='snowball'?budget-sum(payments,p=>p.regular)-reserve:mode==='target'?extraCents:0;
        for(const [i,payment] of payments.entries()){
          const debt=due[i];
          payment.extra=pay(debt,mode==='target'&&debt.id!==targetId?0:pool);
          pool-=payment.extra;
          if(!debt.remaining)debt.monthPaid=month;
          payment.total=payment.regular+payment.extra;
        }
        interestTotal=sum([interestTotal,...payments.map(p=>p.interest)],n=>n);
        months.push({payments,remaining:sum(accounts,d=>d.remaining)});
        const missed=accounts.find(d=>d.promo>0&&d.card.expires.slice(0,7)===period);
        if(missed){stop=warning(missed);break;}
        if(mode==='normal'&&accounts.every(d=>d.remaining===0||!d.promo&&(!d.card||day(d,period)>=d.card.dueDate)&&Math.round(d.regular*d.apr/1200)>=d.requiredCents))break;
      }
      return {months,accounts,paidIn:months.at(-1).remaining===0?months.length-1:null,interestTotal,stop};
    }
    return {base:run('normal'),snowball:run('snowball'),...(targetId?{target:run('target')}:{ }),budget};
  }
  const fmt=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
  const compact=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',notation:'compact',maximumFractionDigits:1});
  const money=n=>fmt.format(n/100);
  const monthFormat=new Intl.DateTimeFormat('en-US',{month:'short',year:'numeric',timeZone:'UTC'});
  function dateAt(first,offset){
    const [year,month]=first.split('-').map(Number);
    return new Date(Date.UTC(year,month-1+offset,1));
  }
  const monthAt=(first,n)=>monthFormat.format(dateAt(first,n-1));
  const monthsText=n=>n+' '+(n===1?'month':'months');
  const add=(parent,tag,cls,copy)=>{
    const node=document.createElement(tag);if(cls)node.className=cls;if(copy)node.textContent=copy;
    parent.append(node);return node;
  };
  function button(parent,label,click){
    const b=add(parent,'button','btn btn-sm',label);b.type='button';b.addEventListener('click',click);return b;
  }
  function render(parent,debts,state,today){
    const panel=add(parent,'details','mp-details mp-snowball');panel.open=!!state.open;
    add(panel,'summary','','Debt snowball');
    panel.addEventListener('toggle',()=>{state.open=panel.open;});
    const area=add(panel,'div','mp-snow-body');
    if(!debts.length){
      add(area,'p','mp-muted','Add a loan or credit card with a balance and payment in Tools → Debt Payoff to compare it here.');
      return;
    }
    if(!state.order){
      const fixed=debts.filter(d=>!d.card&&d.requiredCents>0);
      state.order=(fixed.length?fixed:debts.filter(d=>d.card)).slice().sort((a,b)=>a.balanceCents-b.balanceCents).slice(0,2).map(d=>d.id);
    }
    state.order=state.order.filter(id=>debts.some(d=>d.id===id));
    state.extra??='200';state.first??=dateAt(today,1).toISOString().slice(0,7);
    add(area,'p','mp-muted','Keep paying the minimums. When one debt ends, roll its payment into the next one.');
    const form=add(area,'form','mp-snow-form');form.setAttribute('aria-label','Snowball budget');
    const fields=add(form,'div','mp-form-grid');
    function field(label,name,type,value){
      const box=add(fields,'label','mp-field');add(box,'span','',label);
      const i=add(box,'input');i.type=type;i.name=name;i.value=value;i.required=true;
      return i;
    }
    const amount=field('Extra per month ($)','snowballExtra','number',state.extra);amount.step='.01';amount.min='0';amount.max='100000000';amount.inputMode='decimal';
    const first=field('First payment month','snowballStart','month',state.first);first.min=today.slice(0,7);first.max=dateAt(today,120).toISOString().slice(0,7);
    const apply=add(form,'button','btn','Update snowball');apply.type='submit';
    const select=add(area,'fieldset','mp-toggles mp-snow-choices');add(select,'legend','','Debts to include');
    const options=add(select,'div','mp-toggle-scroll');
    const orderPanel=add(area,'div','mp-snow-order');
    const result=add(area,'div','mp-snow-result');result.setAttribute('aria-label','Snowball results');
    form.addEventListener('submit',e=>{
      e.preventDefault();
      if(!form.reportValidity())return;
      state.extra=amount.value;state.first=first.value;state.selectedMonth=null;update();
    });
    for(const d of debts){
      const label=add(options,'label','mp-toggle');const tick=add(label,'input');tick.type='checkbox';tick.checked=state.order.includes(d.id);tick.disabled=d.requiredCents<=0&&!d.card;
      tick.setAttribute('aria-label',d.label);
      add(label,'span','',d.label+(tick.disabled?' (needs monthly payment)':d.card?.promoCents?' (promo card)':d.card?' (card)':''));
      tick.addEventListener('change',()=>{
        state.order=state.order.filter(id=>id!==d.id);
        if(tick.checked)state.order.push(d.id);
        state.selectedMonth=null;update();
      });
    }
    function update(focusKey){
      orderPanel.replaceChildren();result.replaceChildren();
      const selected=state.order.map(id=>debts.find(d=>d.id===id)).filter(Boolean);
      if(!selected.length){add(result,'p','mp-muted','Select a debt to see a payoff estimate.');return;}
      if(selected.length>1){
        add(orderPanel,'h3','','Payoff priority');
        selected.forEach((d,i)=>{
          const row=add(orderPanel,'div','mp-snow-order-row');
          add(row,'strong','',(i+1)+'. '+d.label);
          for(const [direction,prefix] of [[-1,'Earlier'],[1,'Later']]){
            if(i+direction<0||i+direction>=selected.length)continue;
            const key=i+':'+direction;
            const b=button(row,prefix,()=>{
              [state.order[i],state.order[i+direction]]=[state.order[i+direction],state.order[i]];
              state.selectedMonth=null;update((i+direction)+':'+(-direction));
            });
            b.setAttribute('aria-label','Move '+d.label+' '+prefix.toLowerCase());b.dataset.snowOrder=key;
          }
        });
      }
      if(focusKey)orderPanel.querySelector('[data-snow-order="'+focusKey+'"]')?.focus();
      let model;
      try{model=compare(selected,Math.round(Number(state.extra)*100),MAX_MONTHS,state.first);}
      catch(e){add(result,'p','mp-warn',e.message);return;}
      const {base,snowball,budget}=model;
      const title=add(result,'h3','',snowball.paidIn!==null?'Debt-free in '+monthsText(snowball.paidIn):snowball.stop?'Estimate stops at a promo deadline':'Not paid off within 50 years');
      title.setAttribute('aria-live','polite');
      const estimate=snowball.paidIn? 'Estimated '+monthAt(state.first,snowball.paidIn)+' · ': '';
      add(result,'p','mp-muted',estimate+money(budget)+' total monthly debt budget');
      if(base.paidIn!==null&&snowball.paidIn!==null){
        const saved=base.paidIn-snowball.paidIn;
        const interest=base.interestTotal-snowball.interestTotal;
        if(saved||interest)add(result,'p','mp-gain',(saved?monthsText(saved)+' sooner':'Same payoff month')+' · '+money(interest)+' less interest than minimums only');
        else add(result,'p','mp-muted','Same payoff month and interest as minimums only.');
      }else if(base.paidIn===null&&!base.stop)add(result,'p','mp-warn','Minimum payments alone don’t pay off every selected debt within the estimate.');
      const fullDate=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'});
      const warning=(series,label)=>{
        if(!series.stop)return;
        const st=series.stop;
        add(result,'p','mp-warn',label+': '+st.label+' has '+money(st.remaining)+' in promo balance at the '+fullDate.format(new Date(st.expires+'T00:00:00Z'))+' deadline. Deferred interest may be charged; the graph stops instead of guessing that charge.');
      };
      warning(snowball,'Snowball');warning(base,'Minimums only');
      drawChart(result,model,state,selected);
      add(result,'h3','','Payoff and rollover');
      const steps=add(result,'ol','mp-snow-steps');
      const ordered=snowball.accounts.slice().sort((a,b)=>(a.monthPaid??Infinity)-(b.monthPaid??Infinity));
      for(const debt of ordered){
        const row=add(steps,'li','mp-snow-step');
        add(row,'strong','',debt.label+' · '+(debt.monthPaid?monthAt(state.first,debt.monthPaid)+' ('+monthsText(debt.monthPaid)+')':'Not paid off in this estimate'));
        const normal=base.accounts.find(d=>d.id===debt.id);
        add(row,'p','mp-muted',normal.monthPaid?'Minimum only: '+monthAt(state.first,normal.monthPaid)+' ('+monthsText(normal.monthPaid)+')':'Minimum only: no payoff in this estimate.');
        if(debt.promoPaid)add(row,'p','mp-muted','Promo paid off: '+monthAt(state.first,debt.promoPaid)+'.');
        if(!debt.monthPaid)continue;
        const left=ordered.filter(d=>d.monthPaid===null||d.monthPaid>debt.monthPaid);
        if(left.length){
          const next=snowball.months[debt.monthPaid+1]?.payments.find(p=>p.extra>0);
          const target=selected.find(d=>d.id===next?.id);
          add(row,'p','mp-gain',money(debt.requiredCents)+'/mo freed for the remaining debts'+(target?' · '+money(next.total)+' to '+target.label+' next month':'')+'.');
        }else add(row,'p','mp-muted','All selected debts are paid off by this month.');
      }
      add(result,'p','mp-muted','Uses saved balances and minimum payments. No escrow, new charges, fees or daily interest. This estimate doesn’t change your Checking forecast or actual payments.');
      if(selected.some(d=>d.card))add(result,'p','mp-muted','Cards use the statement due day. The saved promo share is applied first, up to what is paid on the card; the rest goes to regular purchases first. With no saved share, regular purchases come first. Your issuer may split payments differently.');
    }
    update();
  }
  function drawChart(parent,{base,snowball},state,debts){
    const end=Math.max(base.months.length,snowball.months.length)-1;
    const wrap=add(parent,'div','mp-plot mp-snow-plot');
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    svg.setAttribute('viewBox','0 0 420 192');svg.setAttribute('role','group');
    svg.setAttribute('aria-label','Remaining debt by month: minimum payments compared with the snowball. Select a dot to inspect an estimated payoff.');
    const draw=(tag,attrs,copy)=>{
      const n=document.createElementNS(svg.namespaceURI,tag);
      for(const [k,v] of Object.entries(attrs))n.setAttribute(k,v);
      if(copy)n.textContent=copy;
      svg.append(n);return n;
    };
    const peak=Math.max(1,...base.months.map(m=>m.remaining),...snowball.months.map(m=>m.remaining));
    const left=71,right=394;
    const x=i=>left+(right-left)*i/Math.max(end,1);
    const y=v=>157-130*v/peak;
    function rowValue(series,i){
      // If the baseline is already unable to cover interest, don't draw
      // a flat line implying that its unmodeled future balance stays fixed.
      return series.months[i]?.remaining??(series.paidIn!==null?0:null);
    }
    for(const frac of [0,.5,1]){
      const level=peak*frac;
      draw('line',{x1:left,x2:right,y1:y(level),y2:y(level),class:'mp-gridline'});
      draw('text',{x:left-6,y:y(level)+4,'text-anchor':'end',class:'mp-axis mp-tick'},compact.format(level/100));
    }
    for(const [series,key] of [[base,'base'],[snowball,'plan']]){
      const points=[];
      for(let i=0;i<=end;i++){
        const v=rowValue(series,i);if(v===null)break;
        points.push((i?'L ':'M ')+x(i).toFixed(2)+' '+y(v).toFixed(2));
      }
      draw('path',{d:points.join(' '),class:'mp-series mp-series-'+key,'vector-effect':'non-scaling-stroke'});
    }
    const markers=[];
    const payoffMonths=[...new Set(snowball.accounts.map(d=>d.monthPaid).filter(Boolean))].sort((a,b)=>a-b);
    for(const m of payoffMonths){
      const names=snowball.accounts.filter(d=>d.monthPaid===m).map(d=>d.label).join(', ');
      const caption=names+' paid off · '+monthAt(state.first,m);
      const marker=draw('g',{class:'mp-snow-payoff',role:'button',tabindex:'0','aria-label':caption,'aria-pressed':'false'});
      const dot=draw('circle',{cx:x(m),cy:y(rowValue(snowball,m)),r:5,class:'mp-payoff-dot mp-series-plan'});
      const title=document.createElementNS(svg.namespaceURI,'title');
      title.textContent=caption;
      marker.append(title,dot);
      marker.addEventListener('keydown',event=>{
        if(event.key!=='Enter'&&event.key!==' ')return;
        event.preventDefault();
        inspect(m);
      });
      marker.addEventListener('click',event=>{if(event.detail===0)inspect(m);});
      markers.push({m,names,marker,dot});
    }
    // Expand touch targets without covering neighboring markers. When two
    // dots are close, select the nearest visible center rather than the last
    // circle drawn. Use CSS-pixel distances at the current chart size.
    svg.addEventListener('click',event=>{
      if(event.detail===0)return;
      let nearest=null, distance=22;
      for(const entry of markers){
        const {left,top,width,height}=entry.dot.getBoundingClientRect();
        const candidate=Math.hypot(event.clientX-(left+width/2),event.clientY-(top+height/2));
        if(candidate<=distance){nearest=entry;distance=candidate;}
      }
      if(nearest)inspect(nearest.m);
    });
    draw('text',{x:left,y:180,class:'mp-axis mp-tick'},'Start');
    draw('text',{x:right,y:180,'text-anchor':'end',class:'mp-axis mp-tick'},end?monthAt(state.first,end):'');
    const cursor=draw('line',{x1:left,x2:left,y1:27,y2:157,class:'mp-date-line'});
    wrap.append(svg);
    const key=add(parent,'div','mp-key');
    add(key,'span','mp-key-base','Minimums only');add(key,'span','mp-key-plan','Snowball');add(key,'span','mp-key-payoff','Tap a dot for payoff details');
    const panel=add(parent,'div','mp-snow-inspect');
    const label=add(panel,'label','mp-field');add(label,'span','','Inspect a payoff month');
    const slider=add(label,'input');slider.type='range';slider.min='0';slider.max=String(end);slider.step='1';slider.disabled=!end;
    const summary=add(panel,'p','mp-muted');summary.setAttribute('role','status');
    function inspect(i){
      state.selectedMonth=i;slider.value=String(i);cursor.setAttribute('x1',x(i));cursor.setAttribute('x2',x(i));
      const when=i?monthAt(state.first,i):'Starting balances';
      slider.setAttribute('aria-valuetext',when);
      for(const entry of markers)entry.marker.setAttribute('aria-pressed',String(entry.m===i));
      const payoff=markers.find(entry=>entry.m===i);
      const a=rowValue(base,i),b=rowValue(snowball,i);
      const payments=snowball.months[i]?.payments.filter(p=>p.extra>0)||[];
      summary.textContent=when+(payoff?' · Paid off: '+payoff.names:'')+' · Minimums: '+(a===null?'not estimated':money(a))+' · Snowball: '+(b===null?'not estimated':money(b))
        +(payments.length?' · Extra to '+payments.map(p=>debts.find(d=>d.id===p.id).label+' '+money(p.extra)).join(', '):'');
    }
    slider.addEventListener('input',()=>inspect(Number(slider.value)));
    inspect(Math.min(end,state.selectedMonth??Math.min(end,1)));
  }
  const api=Object.freeze({compare,render});
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.MoneySnowball=api;
})(typeof globalThis==='object'?globalThis:this);
