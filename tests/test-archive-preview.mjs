import {TEST_BASE} from '../scripts/test-base.mjs';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
const context=await browser.newContext({viewport:{width:1440,height:900}});
const page=await context.newPage(), errors=[];
page.on('pageerror',e=>errors.push(e.message));
try {
 const review=JSON.parse(await readFile('resources/examples/demo-review.json','utf8'));
 const essays=[0,1,2].map(i=>({id:randomUUID(),review:{...review,essay:{...review.essay,title:'测试档案 '+i+' | Synthetic chart '+i,written_at:'2026-01-0'+(i+1)}},versions:review.revisions.map(v=>({...v,localId:randomUUID()})),assets:[],status:'pending',position:'compare',goals:[],data:review.question.data,candidates:[],decisions:{},personalPlan:'',trash:false}));
 await page.goto(TEST_BASE); await page.locator('main h1').waitFor();
 const checkDashboardGrid=async(label)=>{
  for(const width of [1440,1024,768,390,320]){
   await page.setViewportSize({width,height:900});
   const r=await page.evaluate(()=>{
    const rect=e=>{const {left,right,top,bottom,width,height}=e.getBoundingClientRect();return {left,right,top,bottom,width,height}};
    return {metrics:[...document.querySelectorAll('.dashboard-metric')].map(rect),recent:rect(document.querySelector('.dashboard-layout>div>.dashboard-panel')),side:rect(document.querySelector('.dashboard-side')),panels:[...document.querySelectorAll('.dashboard-side>.dashboard-panel')].map(rect),overflow:document.documentElement.scrollWidth>innerWidth+2};
   });
   const eq=(a,b,what)=>assert.ok(Math.abs(a-b)<=1,label+' '+width+' '+what+': '+a+' vs '+b);
   const [a,b,c]=r.metrics;
   assert.equal(r.overflow,false,label+' horizontal overflow '+width);
   eq(a.left,r.recent.left,'left edge');
   eq(a.width,b.width,'metric widths');eq(b.width,c.width,'metric widths');
   eq(a.top,c.top,'metric tops');eq(a.bottom,c.bottom,'metric bottoms');
   if(width>960){
    eq(b.right,r.recent.right,'shared second-column edge');
    eq(c.left,r.side.left,'shared third-column edge');
    eq(c.right,r.side.right,'right edge');
    eq(r.recent.top,r.side.top,'panel tops');eq(r.recent.bottom,r.side.bottom,'panel bottoms');
    eq(r.panels[0].top,r.side.top,'first side card top');
    eq(r.panels.at(-1).bottom,r.side.bottom,'last side card bottom');
    if(r.panels.length>1)eq(r.panels[1].top-r.panels[0].bottom,b.left-a.right,'side and metric gaps');
   }else{
    eq(r.recent.right,c.right,'stack right edge');eq(r.side.left,a.left,'side left edge');eq(r.side.right,c.right,'side right edge');
    assert.ok(r.side.top>=r.recent.bottom,label+' stacked content');
   }
  }
  await page.setViewportSize({width:1440,height:900});
 };
 await page.locator('.dashboard-metric').first().waitFor();
 await checkDashboardGrid('empty overview');

 await page.evaluate(async es=>{const png=await new Promise(resolve=>{let c=document.createElement('canvas');c.width=220;c.height=100;let g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,220,100);g.fillStyle='#31594b';g.fillRect(30,40,20,60);g.fillRect(80,20,20,80);c.toBlob(resolve,'image/png')});for(let i=0;i<2;i++)es[0].assets.push({id:crypto.randomUUID(),name:'synthetic-'+i+'.png',blob:png});const c=await import('./core.js');const db=await c.openDB();await new Promise((resolve,reject)=>{let tx=db.transaction('workspace','readwrite');tx.objectStore('workspace').put({format:'writing-lab-workspace-1',essays:es,notes:[{id:crypto.randomUUID(),essayId:es[0].id,versionLocal:'original',kind:'error',title:'Synthetic error',category:'grammar',rule:'Synthetic rule',quote:es[0].review.original.text.slice(0,12),start:0,end:12,color:'yellow',confirmed:true}],settings:{font:17,intervals:[1,3,7]},last:es[1].id},'state');tx.oncomplete=resolve;tx.onerror=reject});db.close()},essays);
 await page.reload();await page.locator('.dashboard-metric').first().waitFor();
 assert.equal(await page.locator('.dashboard-side>.dashboard-panel').count(),2,'two side panels for populated overview');
 await checkDashboardGrid('populated overview');
 const metrics=await page.locator('.dashboard-metric strong').evaluateAll(es=>es.map(e=>e.getBoundingClientRect().bottom));assert.ok(Math.max(...metrics)-Math.min(...metrics)<2,'metric baseline');
 const actionAlignment=async()=>{const positions=await page.locator('.essay-row-actions').evaluateAll(es=>es.map(e=>[...e.children].map(b=>Math.round(b.getBoundingClientRect().left))));assert.ok(positions.every(p=>p.every((x,i)=>Math.abs(x-positions[0][i])<=1)),'action columns aligned')};
 await actionAlignment();
 await page.locator('nav [data-page=archive]').click();
 assert.equal(await page.locator('.archive-chart-empty').count(),2);
 const thumb=page.locator('.archive-chart-preview');assert.equal(await thumb.count(),1);
 await thumb.locator('img').scrollIntoViewIfNeeded();await page.waitForFunction(()=>document.querySelector('.archive-chart-preview img').naturalWidth===220);
 await thumb.focus();await page.keyboard.press('Enter');await page.locator('.archive-chart-gallery').waitFor();
 assert.equal(await page.locator('.archive-chart-gallery img').count(),2);
 await page.waitForFunction(()=>[...document.querySelectorAll('.archive-chart-gallery img')].every(i=>i.naturalWidth===220));
 await page.keyboard.press('Escape');assert.equal(await page.locator('#dialog').evaluate(d=>d.open),false);
 assert.equal(await page.locator('.archive-chart-preview:focus').count(),1);
 await actionAlignment();
 for(const width of [1440,1024,390,320]){
  await page.setViewportSize({width,height:900});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'archive overflow '+width);
  const heights=await page.locator('.archive-search input,.archive-search button,.archive-search select').evaluateAll(es=>es.map(e=>Math.round(e.getBoundingClientRect().height)));
  assert.ok(heights.every(x=>x===44),'filter control heights');
  await page.screenshot({path:'archive-'+width+'.png',fullPage:true});
 }
 await page.setViewportSize({width:1440,height:900});await page.locator('#search').fill('测试档案 0');await page.locator('[data-action=search]').click();assert.equal(await page.locator('.essay-row').count(),1);
 const stored=await page.evaluate(async()=>{const c=await import('./core.js');const db=await c.openDB();const s=await c.dbGet(db);db.close();return {last:s.last,count:s.essays.length,assetCount:s.essays.find(e=>e.assets.length).assets.length}});
 assert.deepEqual(stored,{last:essays[1].id,count:3,assetCount:2});assert.deepEqual(errors,[]);
 console.log('PASS dashboard figure/action alignment, archive real/empty/multiple previews, keyboard, four responsive widths and no writes');
}finally{await browser.close()}
