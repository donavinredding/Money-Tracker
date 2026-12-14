'use strict';
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const site = 'http://tracker.test/';
const ua = 'Mozilla/5.0 (Linux; Android 14; SM-S911U) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36 OPR/91.0';
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROMIUM_BIN,args:['--no-sandbox']});
 try{
 for(const width of [320,390]){
  const page=await b.newPage({viewport:{width,height:745},userAgent:ua,isMobile:true,hasTouch:true});
  page.setDefaultTimeout(6000);
  const cdp=await page.context().newCDPSession(page);
  const external=[];
  await page.route('**/*',r=>{
   if(!r.request().url().startsWith(site)){external.push(true);return r.abort();}
   const file=new URL(r.request().url()).pathname.slice(1)||'index.html';
   return r.fulfill({path:path.join(__dirname,'..',file)});
  });
  await page.goto(site);
  await page.evaluate(()=>{const target=document.createElement('button');target.textContent='End of page test';target.style.cssText='display:block;margin-top:900px';document.querySelector('#mainContent').append(target);});
  const apply=(bottom,bottomMax)=>cdp.send('Emulation.setSafeAreaInsetsOverride',{insets:{bottom,bottomMax}});
  const nav=page.locator('#tabStrip');
  const sizes=async()=>nav.evaluate(n=>({top:n.getBoundingClientRect().top,height:n.getBoundingClientRect().height,viewport:visualViewport.height, buttons:[...n.querySelectorAll('button')].filter(b=>b.getClientRects().length).map(b=>({label:b.innerText.trim(),w:b.getBoundingClientRect().width,h:b.getBoundingClientRect().height}))}));
  assert.equal(await page.evaluate(()=>document.documentElement.hasAttribute('data-android-viewport')),true);
  await apply(0,48);
  const collapsed=await sizes();
  await page.evaluate(()=>window.scrollTo(0,0));
  await page.setViewportSize({width,height:655});
  await apply(48,48);
  const expanded=await sizes();
  assert.equal(Math.round(expanded.height),Math.round(collapsed.height),'toolbar must not change rail height');
  assert.ok(expanded.height<=75,'no oversized band under tabs');
  assert.ok(Math.abs(expanded.top+expanded.height-expanded.viewport)<1,'rail aligned with visible viewport');
  assert.deepEqual(expanded.buttons.map(b=>b.label),['Today','Accounts','Calendar','Forecaster','Debt']);
  assert.ok(expanded.buttons.every(b=>b.w>=44&&b.h>=44));
  await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight));
  const end=await page.getByRole('button',{name:'End of page test'}).boundingBox();
  assert.ok(end.y+end.height<=expanded.top,'bottom content remains reachable');
  await nav.getByRole('button',{name:'Calendar'}).click();
  assert.equal(await page.evaluate(()=>app.currentTab),'calendar');
  // Without the Android-tab override, other browsers/installed mode retain the safe inset.
  await page.evaluate(()=>delete document.documentElement.dataset.androidViewport);
  assert.ok((await sizes()).height>expanded.height+30,'non-Android fallback retains the system inset');
  assert.deepEqual(external,[]);
  await page.close();
  console.log(width+'px: fixed-height rail at both toolbar heights; all five tabs reachable');
 }
 }finally{await b.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
