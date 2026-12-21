import {TEST_BASE} from '../scripts/test-base.mjs';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
const context=await browser.newContext({viewport:{width:1440,height:900},permissions:['clipboard-read','clipboard-write']});
const p=await context.newPage();p.setDefaultTimeout(12000);const errors=[];p.on('pageerror',e=>errors.push(e.message));
const row=(id,text,meaning='',functions=[])=>({id,title:id,text,meaning,forms:['line'],logic:['dynamic'],parts:['body1'],functions,kind:'功能句式',priority:'必背'});
const legacy='The [chart] shows changes in [A] P1 over time. 首段 描述变化。';
const packet={format:'writing-lab-corpus-1',items:[row('mixed-template',legacy),row('trend-transition','A rose steadily before declining to X.'),row('opposite-transition','A fell sharply before recovering.'),...Array.from({length:30},(_,i)=>row('extra-'+i,'The figure rose to '+i+'.','增长',['趋势']))]};
const db=()=>p.evaluate(()=>new Promise((resolve,reject)=>{let r=indexedDB.open('ielts-writing-lab-v12',1);r.onsuccess=()=>{let d=r.result,q=d.transaction('workspace').objectStore('workspace').get('state');q.onsuccess=()=>{resolve(q.result);d.close()};q.onerror=()=>reject(q.error)};r.onerror=()=>reject(r.error)}));
const query=async q=>{await p.locator('#lib-search').fill(q);await p.locator('#lib-search').press('Enter')};
try{
 const second=await context.newPage();await Promise.all([p.goto(TEST_BASE),second.goto(TEST_BASE)]);await Promise.all([p.locator('main h1').waitFor(),second.locator('main h1').waitFor()]);await p.locator('nav [data-page=library]').click();
 // New-user corpus is available immediately and durable, including two-tab startup.
 const initial=await db();assert.equal(initial.knowledge.length,333);
 assert.equal(initial.essays.length,0);assert.equal(initial.notes.length,0);
 await p.getByText('333 条知识',{exact:true}).waitFor();
 await second.locator('nav [data-page=library]').click();await second.getByText('333 条知识',{exact:true}).waitFor();
 assert.deepEqual((await db()).knowledge,initial.knowledge);await second.close();
 // Selective deletion must survive reload; all other entries and IDs stay intact.
 await p.locator('[data-action=libBatch]').click();
 const checks=p.locator('[data-lib-check]');await checks.nth(0).check();await checks.nth(1).check();
 await p.locator('[data-action=libDeleteBatch]').click();await p.locator('[data-action=libDeleteNext]').click();
 await p.locator('#lib-delete-phrase').fill('删除');await p.locator('[data-action=libDeleteCommit]').click();
 await p.locator('#lib-delete-phrase').waitFor({state:'hidden'});
 const removed=await db();assert.equal(removed.knowledge.filter(k=>k.deleted).length,2);
 await p.reload();await p.locator('nav [data-page=library]').click();
 assert.deepEqual((await db()).knowledge,removed.knowledge);
 await p.getByRole('button',{name:'清空资料库',exact:true}).click();
 await p.locator('#lib-install-confirm').click();await p.locator('#lib-reset-options').waitFor({state:'detached'});
 assert.equal((await db()).knowledge.length,0);
 await p.reload();await p.locator('nav [data-page=library]').click();assert.equal((await db()).knowledge.length,0);
 // Regression fixtures below intentionally start from a user-cleared library.
 await p.locator('.lib-management summary').click();
 await p.locator('#library-import').setInputFiles({name:'synthetic-v3.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(packet))});
 await p.getByRole('heading',{name:'资料导入审核'}).waitFor();
 await p.locator('#rl-import-approve').check();await p.locator('[data-action=rlImportApply]').click();await p.locator('#toast').filter({hasText:'已导入'}).waitFor();
 const before=await db(),id=before.knowledge.find(k=>k.externalId==='mixed-template').id,trend=before.knowledge.find(k=>k.externalId==='trend-transition').id;
 assert.equal(before.knowledge.length,33);
 await query('先上升后下降');await p.getByText('1 条知识',{exact:true}).waitFor();
 assert.equal(await p.locator('.knowledge-row').getAttribute('data-k'),trend);
 assert(!await p.locator('.knowledge-row').getByText('A fell sharply before recovering.').count());
 await p.locator('.knowledge-row').click();await p.locator('#library-detail').getByText('A rose steadily before declining to X.',{exact:true}).waitFor();
 await p.getByRole('button',{name:'清除筛选'}).click();
 await p.locator('[data-intent=trend]').click();assert(await p.locator('.knowledge-row').count()>1);
 await p.getByRole('button',{name:'清除筛选'}).click();await query('mixed-template');
 const mixedRow=p.locator('.knowledge-row');await mixedRow.click();
 assert.equal(await mixedRow.locator('strong').textContent(),'The [chart] shows changes in [A] over time.');
 await p.locator('#library-detail').getByText('查看未修改的原记录',{exact:true}).click();
 assert(await p.locator('#library-detail').getByText(legacy,{exact:true}).isVisible());
 await p.locator('.lib-row-tools [data-action=rlCopy]').click();
 assert.equal(await p.evaluate(()=>navigator.clipboard.readText()),'The [chart] shows changes in [A] over time.');
 await p.locator('.lib-row-tools [data-action=knowledgeSave]').click();await p.locator('#save-status').filter({hasText:'已保存'}).waitFor();
 let after=await db();assert.deepEqual(after.knowledge,before.knowledge);assert.deepEqual(after.essays,before.essays);assert.deepEqual(after.notes,before.notes);assert(after.knowledgeLinks.some(l=>l.knowledgeId===id&&l.saved));
 await p.getByRole('button',{name:'清除筛选'}).click();
 await p.locator('.lib-scroll-list').evaluate(e=>e.scrollTop=250);const scroll=await p.locator('.lib-scroll-list').evaluate(e=>e.scrollTop);assert(scroll>0);
 await p.locator('.knowledge-row').nth(5).click();assert(Math.abs(await p.locator('.lib-scroll-list').evaluate(e=>e.scrollTop)-scroll)<5);
 for(const width of [1440,1024,768,390,320]){
  await p.setViewportSize({width,height:850});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'overflow '+width);
  if(width<=900){await p.locator('.knowledge-row').first().click();await p.locator('#library-detail').waitFor({state:'visible'});await p.getByRole('button',{name:'← 返回列表'}).click();await p.locator('.library-list').waitFor({state:'visible'})}
 }
 await p.setViewportSize({width:1440,height:900});await p.locator('[data-action=rlTheme]').click();await p.locator('body.rl-dark').waitFor();await p.reload();await p.locator('nav [data-page=library]').click();await p.locator('[data-action=rlView][data-view=saved]').click();await p.getByText('1 条知识',{exact:true}).waitFor();assert.equal(await p.locator('.knowledge-row').getAttribute('data-k'),id);assert.deepEqual((await db()).knowledge,before.knowledge);assert.deepEqual(errors,[]);
 console.log('PASS Resource Library 3.0 browser: bilingual intent, category, source-preserving projection, scoped copy, saved link, scroll preservation, 5 widths, dark theme, reload/data integrity.');
 // Local replacement must be explicit, scoped, idempotent and permanent in the active DB.
 await p.goto(TEST_BASE+'#library-reset');
 await p.locator('#lib-reset-options').waitFor();
 assert.ok(await p.locator('#lib-install-confirm').isDisabled());
 await p.locator('#dialog [data-action=close]').first().click();
 assert.deepEqual((await db()).knowledge,before.knowledge);
 const install=async mode=>{
  await p.locator('[data-library-reset]').first().click();
  await p.locator('#lib-reset-options input[value='+mode+']').check();
  await p.locator('#lib-install-confirm').click();
  await p.locator('#lib-reset-options').waitFor({state:'detached'});
 };
 await install('replace');
 const rebuilt=await db();
 assert.ok(rebuilt.knowledge.length===333);
 assert(!rebuilt.knowledge.some(k=>before.knowledge.some(old=>old.id===k.id)));
 for(const field of ['essays','notes','spellingNotes'])assert.deepEqual(rebuilt[field],after[field]);
 assert.deepEqual(rebuilt.knowledgeLinks,after.knowledgeLinks.map(l=>({...l,detached:true})));
 for(const f of ['resources','libraryEvents','knowledgeRelations','knowledgeGroups','importBatches'])assert.equal(rebuilt[f].length,0);
 assert.equal(await p.locator('.expression-nav [data-action=rlFeature]').count(),7);
 assert.equal(await p.locator('.rl-feature').count(),0);
 assert.equal(rebuilt.knowledge.filter(k=>k.parts.includes('overview')).length,49);
 assert.equal(rebuilt.knowledge.filter(k=>k.functions.includes('审题分组')).length,16);
 for(const form of ['line','bar','pie','table','mixed','process','map','diagram']){
  const entries=rebuilt.knowledge.filter(k=>k.forms.includes(form));
  for(const part of ['intro','overview','body'])assert.ok(entries.filter(k=>k.parts.includes(part)).length>=2,form+' '+part);
 }
 for(const width of [1440,1024,768,390,320]){
  await p.setViewportSize({width,height:900});
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 }
 await p.setViewportSize({width:1440,height:900});
 let tested=0;
 for(const group of ['trend','number','compare','combined','process','map']){
  await p.locator('.expression-nav [data-feature="group:'+group+'"]').click();
  const cards=await p.locator('.rl-feature').evaluateAll(nodes=>nodes.map(n=>[n.dataset.feature,parseInt(n.querySelector('small').innerText)]));
  for(const [feature,count] of cards){
   tested++;assert.ok(count>0,feature);
   await p.locator('.rl-feature[data-feature="'+feature+'"]').click();
   assert.equal(await p.locator('.knowledge-row').count(),count,feature);
  }
 }
 assert.equal(tested,50);
 await p.locator('[data-view=search]').click();
 await p.getByRole('button',{name:'清除筛选'}).click();
 await p.locator('[data-intent=number]').click();
 assert.equal(await p.locator('#lib-function-group').inputValue(),'intent:number');
 await p.locator('[data-view=guide]').click();
 await p.locator('[data-action=rlGuide][data-subtype=map_change]').click();
 assert.equal(await p.locator('[data-view=guide]').getAttribute('aria-pressed'),'true');
 await p.locator('#lib-part').selectOption('overview');
 assert.equal(await p.locator('.knowledge-row').count(),3);
 await p.locator('[data-view=data]').click();
 assert.equal(await p.locator('.rl-feature-active').getAttribute('data-feature'),'relocation');
 await p.locator('[data-feature="group:trend"]').click();
 await p.locator('[data-feature=increase]').click();
 const count=await p.locator('.knowledge-row').count();assert.ok(count>=4);
 await p.locator('.lib-row-tools [data-action=knowledgeSave]').first().click();
 await p.locator('#save-status').filter({hasText:'已保存'}).waitFor();
 await p.locator('[data-view=saved]').click();
 assert.equal(await p.locator('.knowledge-row').count(),1);
 await p.getByRole('button',{name:'清除筛选'}).click();
 assert.equal(await p.locator('.knowledge-row').count(),1);
 await p.locator('.lib-row-tools [data-action=knowledgeSave]').click();
 await p.getByText('0 条知识',{exact:true}).waitFor();
 await p.locator('[data-view=guide]').click();
 assert.equal(await p.locator('#lib-part').inputValue(),'overview');
 assert.equal(await p.locator('[data-action=rlGuide][data-subtype=map_change]').getAttribute('aria-pressed'),'true');
 await p.locator('[data-view=search]').click();
 assert.equal(await p.locator('#lib-function-group').inputValue(),'intent:number');
 await install('supplement');assert.deepEqual((await db()).knowledge,rebuilt.knowledge);
 await install('clear');assert.equal((await db()).knowledge.length,0);
 await p.reload();await p.locator('#lib-reset-options').waitFor();assert.equal((await db()).knowledge.length,0);
 assert.deepEqual(errors,[]);console.log('PASS scoped library purge, replacement, progress protection, 50 expression filters, supplemental idempotence, reload');
}finally{await browser.close()}
