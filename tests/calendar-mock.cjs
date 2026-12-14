'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');

const dated = (id,date,description,amount,status,extra={}) => ({
  id,date,description,amount,status,account:'CHECKING',category:amount>0?'Income':'Bills and Utilities',...extra
});
const transactions = [
  dated('p','2026-12-14','Paycheck',400,'POSTED'),
  dated('estimate','2026-12-14','Paycheck',400,'estimated'),
  dated('bill','2026-12-10','Electric bill',-150,'POSTED'),
  dated('pending-copy','2026-12-10','Electric bill',-150,'pending'),
  dated('transfer','2026-12-11','To savings',-1000,'POSTED',{category:'Transfers'}),
  dated('stale','2026-12-12','Old estimate',-500,'estimated'),
  dated('expected','2026-12-18','Paycheck',1240,'estimated'),
  dated('scheduled','2026-12-16','Internet',-190,'estimated'),
  dated('different-account','2026-12-14','Paycheck',400,'estimated',{account:'SAVINGS'}),
  dated('nov','2026-11-14','Paycheck',400,'POSTED')
];
const pendingItems = [
  dated('grocery','2026-12-13','Grocery charge',-60,'pending',{category:'Groceries'}),
  dated('nov-pending','2026-11-20','Old pending charge',-25,'pending')
];
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox']});
  try{
    for(const width of [320,390,800,1321]){
      const page=await browser.newPage({viewport:{width,height:940},isMobile:width<850,hasTouch:width<850,timezoneId:'America/Chicago'});
      page.setDefaultTimeout(6000);
      const errors=[];
      page.on('pageerror',e=>errors.push(e.message));
      page.on('console',m=>{if(/Calendar error/.test(m.text()))errors.push(m.text());});
      await page.clock.setFixedTime(new Date('2026-12-14T20:00:00Z'));
      const site='http://tracker.test/';
      await page.route('**/*',r=>{
        const url=r.request().url();if(!url.startsWith(site))return r.abort();
        const file=new URL(url).pathname.slice(1)||'index.html';
        if(!/^[a-z0-9-]+\.(js|css|html|webp)$/.test(file))return r.abort();
        return r.fulfill({path:path.join(__dirname,'..',file)});
      });
      await page.goto(site);
      await page.evaluate(rows=>{
        const profile=structuredClone(INITIAL_EMPTY_STATE);
        Object.assign(profile,rows);app.restoreProfileCopy(profile,'Calendar test');
        document.getElementById('toastContainer').replaceChildren();
      },{transactions,pendingItems});
      await page.locator('#tabStrip').getByRole('button',{name:'Calendar',exact:true}).click();
      const strip=page.locator('.remake-month-net'), chart=page.locator('.calendar-cash-chart'), rows=page.locator('.remake-transaction');
      const snapshot=await chart.innerHTML();
      assert.match(await strip.innerText(),/Projected month-end net\s*\+\$1,640\.00/);
      assert.ok(await chart.locator('.calendar-plot-expected').count());
      assert.ok(await chart.locator('.calendar-plot-posted').count());
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
      assert.equal(await page.locator('#calendarGrid .calendar-cell').count(),35);
      assert.equal(await rows.count(),8);
      assert.match(await rows.first().getAttribute('aria-label'),/Dec 18, 2026.*Expected/);
      const change=async(name)=>{
        if(width<850)await page.locator('.calendar-filter-buttons').getByRole('button',{name,exact:true}).click();
        else await page.getByLabel('Calendar transactions',{exact:true}).selectOption(name.toLowerCase());
      };
      await change('Posted'); assert.equal(await rows.count(),3);
      await change('Upcoming'); assert.equal(await rows.count(),4);
      assert.equal(await chart.innerHTML(),snapshot,'filters do not change the whole-month chart');
      assert.match(await strip.innerText(),/\+\$1,640\.00/);
      if(width<850){
        const nav=await page.locator('#tabStrip > button:visible').evaluateAll(buttons=>buttons.map(b=>({
          current:b.getAttribute('aria-current'),
          label:getComputedStyle(b.querySelector('.remake-mobile-slot')||b).color,
          icon:getComputedStyle(b.querySelector('svg')).color
        })));
        assert.equal(nav.length,5);
        assert.equal(new Set(nav.filter(n=>!n.current).map(n=>n.label)).size,1);
        for(const n of nav)assert.equal(n.label,n.icon);
        assert.notEqual(nav.find(n=>n.current).label,nav.find(n=>!n.current).label);
      }
      const detail=page.locator('.calendar-chart-popup');
      assert.equal(await detail.isVisible(),false);
      await chart.scrollIntoViewIfNeeded();
      const posBefore=await page.locator('.desktop-calendar-activity').evaluate(node=>node.offsetTop);
      const assertAttached=async()=>{
        const [pop,plot]=await Promise.all([detail.boundingBox(),chart.boundingBox()]);
        const dot=await chart.locator('.calendar-chart-dot:visible').boundingBox();
        assert.ok(pop.x >= plot.x && pop.x+pop.width <= plot.x+plot.width+1,'popup stays in the chart width');
        assert.ok(dot.x >= pop.x-4 && dot.x <= pop.x+pop.width+4,'popup stays near the selected dot horizontally');
        const edgeGap=await detail.getAttribute('data-side')==='above' ? dot.y+dot.height/2-(pop.y+pop.height) : pop.y-(dot.y+dot.height/2);
        assert.ok(edgeGap>=17&&edgeGap<=19,'popup leaves 18px between its edge and the selected dot center');
        assert.ok(pop.width<=151&&pop.height<54,'popup remains compact');
      };
      const tapDate=async(day, y)=>{
        const position=await chart.evaluate((svg,{day,y})=>{
          const p=new DOMPoint(60+day*291/31,y).matrixTransform(svg.getScreenCTM());
          return [p.x,p.y];
        },{day,y});
        if(width<850)await page.touchscreen.tap(...position);
        else await page.mouse.click(...position);
      };
      await tapDate(10,110);
      assert.match(await detail.innerText(),/Dec 10.*Posted net\s+-\$150\.00/s);
      assert.equal(await detail.getAttribute('data-side'),'above');
      await assertAttached();
      await tapDate(18,13);
      assert.match(await detail.innerText(),/Dec 18.*Expected net\s+\+\$1,640\.00/s);
      assert.equal(await chart.locator('.calendar-chart-dot.expected').isVisible(),true);
      await assertAttached();
      assert.equal(await page.locator('.desktop-calendar-activity').evaluate(node=>node.offsetTop),posBefore,'popup does not move transactions');
      await page.keyboard.press('Escape');
      assert.equal(await detail.isVisible(),false);
      await tapDate(18,13);
      await chart.focus();await page.keyboard.press('ArrowLeft');
      assert.match(await detail.innerText(),/Dec 17/);
      await page.keyboard.press('Home');
      assert.match(await detail.innerText(),/Dec 1.*Posted net\s+\$0\.00/s);
      await page.keyboard.press('End');
      assert.match(await detail.innerText(),/Dec 31/);
      await assertAttached();
      await page.getByRole('button',{name:'View day details for Dec 31, 2026'}).click();
      await page.getByRole('heading',{name:'Details for Dec 31, 2026'}).waitFor();
      await page.goBack();
      await page.locator('#dayDrawer.active').waitFor({state:'hidden'});
      await page.locator('[data-calendar-date="2026-12-14"]').click();
      await page.getByRole('heading',{name:'Details for Dec 14, 2026'}).waitFor();
      assert.equal(await page.locator('#dayDrawer').getByText('Paycheck',{exact:true}).count(),2,'matched estimate removed, different account retained');
      await page.goBack();
      await page.locator('#dayDrawer.active').waitFor({state:'hidden'});
      await page.getByRole('button',{name:'Previous month'}).click();
      assert.match(await strip.innerText(),/^Month-end net\s*\+\$400\.00$/);
      assert.equal(await chart.locator('.calendar-plot-expected').count(),0);
      assert.equal(await rows.count(),0,'past-month pending is not upcoming');
      await change('All');
      assert.equal(await rows.count(),2,'unresolved pending remains visible under All');
      await page.getByRole('button',{name:'Next month'}).click();
      assert.match(await strip.innerText(),/\+\$1,640\.00/);
      if(width<850){
        await page.locator('.calendar-phone-header').getByRole('button',{name:'Recurring'}).click();
        await page.getByRole('heading',{name:/Recurring Transactions/}).waitFor();
        assert.equal(await page.locator('.modal-overlay.active').getByRole('button',{name:/Add New/i}).count(),1);
        await page.keyboard.press('Escape');
      }
      assert.deepEqual(errors,[]);
      console.log(width+'px: Calendar month, chart, totals, filters, recurring controls, and Back passed');
      await page.close();
    }
  } finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
