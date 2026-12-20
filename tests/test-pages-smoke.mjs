import {TEST_BASE} from '../scripts/test-base.mjs';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
try{
 for(const path of ['', 'preview/v2/']){
  const ctx=await browser.newContext();const p=await ctx.newPage();const failures=[];
  p.on('pageerror',e=>failures.push(e.message));
  p.on('response',r=>{if(r.status()>=400)failures.push(r.status()+' '+r.url())});
  p.on('requestfailed',r=>{if(r.failure()?.errorText!=='net::ERR_ABORTED')failures.push(r.url()+' '+r.failure()?.errorText)});
  await p.goto(new URL(path,TEST_BASE).href);
  await p.locator('main h1').waitFor({timeout:15000});
  assert(!(await p.locator('main').innerText()).includes('无法启动本地存储'));
  if(!path){
   const m=await p.evaluate(()=>fetch('./release.json').then(r=>r.json()));assert.equal(m.format,'writing-lab-pages-1');
   const scripts=await p.locator('script[type=module]').evaluateAll(a=>a.map(x=>x.src));assert(scripts.every(x=>x.includes('?v='+m.assetVersion)));
   // Verify real same-origin concurrent writes reject a stale snapshot without changing persisted data.
   const second=await ctx.newPage();await second.goto(TEST_BASE);await second.locator('main h1').waitFor();
   const read=page=>page.evaluate(async()=>{const c=await import('./core.js');const db=await c.openDB();try{return await c.dbGet(db)}finally{db.close()}});
   const snap=await read(second);const rev=snap?.workspaceRevision||0;
   // Exercise the persistence primitive independently of UI: synthetic data only.
   const result=await p.evaluate(async({snap,rev})=>{const c=await import('./core.js');const db=await c.openDB();try{const base=snap||{format:'writing-lab-workspace-1',essays:[],notes:[],knowledge:[],resources:[],settings:{font:17}};await c.dbSave(db,{...base,workspaceRevision:rev+1,ciMarker:'first'},rev);return await c.dbGet(db)}finally{db.close()}},{snap,rev});
   assert.equal(result.ciMarker,'first');
   const stale=await second.evaluate(async({snap,rev})=>{const c=await import('./core.js');const db=await c.openDB();try{await c.dbSave(db,{...(snap||{}),workspaceRevision:rev+1,ciMarker:'stale'},rev);return false}catch(e){return /其他标签页/.test(e.message)}finally{db.close()}},{snap,rev});
   assert.equal(stale,true);assert.equal((await read(p)).ciMarker,'first');
   await second.close();
  }
  assert.deepEqual(failures,[]);await ctx.close();
 }
 console.log('PASS published subpath and legacy preview load, versioned runtime, same-origin stale-tab rejection.');
}finally{await browser.close()}
