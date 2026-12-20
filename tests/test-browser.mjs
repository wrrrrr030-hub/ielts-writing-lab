import {TEST_BASE} from '../scripts/test-base.mjs';
// Optional release gate. Requires an actual Chromium installation and Playwright.
// Start python -m http.server 8765 from this directory, then node tests/test-browser.mjs.
// Always runs in a new isolated browser context with synthetic records only.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
const base=TEST_BASE;
assert.match(base,/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?\//,'Use an isolated localhost candidate, never production');
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
const context=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true});
const page=await context.newPage(),errors=[];
page.on('pageerror',error=>errors.push(error.message));
page.on('dialog',dialog=>dialog.accept());
const review=JSON.parse(await readFile('resources/examples/demo-review.json','utf8')),id=randomUUID();
const noteId=randomUUID();
const legacy={format:'writing-lab-workspace-1',essays:[{id,review,versions:review.revisions.map(v=>({...v,localId:randomUUID()})),assets:[],status:'pending',position:'compare',goals:[],data:review.question.data,candidates:[],decisions:{},personalPlan:'',trash:false}],notes:[{id:noteId,essayId:id,versionLocal:'original',kind:'expression',title:'Synthetic note',category:'LR',rule:'Keep this exact note',condition:'Synthetic',quote:review.original.text.slice(0,12),start:0,end:12,color:'yellow',mastery:'已收藏',due:'2026-01-01'}],settings:{font:17,intervals:[1,3,7]},last:null};
const dbState=()=>page.evaluate(async()=>{let db=await new Promise((resolve,reject)=>{let r=indexedDB.open('ielts-writing-lab-v12',1);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)});return await new Promise((resolve,reject)=>{let r=db.transaction('workspace').objectStore('workspace').get('state');r.onsuccess=async()=>{try{let s=r.result;for(let x of s.resources||[]){if(x.blob)x.blob={size:x.blob.size,type:x.blob.type,bytes:Array.from(new Uint8Array(await x.blob.arrayBuffer()))}}for(let e of s.essays||[])for(let x of e.assets||[]){if(x.blob)x.blob={size:x.blob.size,type:x.blob.type}}resolve(s)}catch(e){reject(e)}finally{db.close()}};r.onerror=()=>reject(r.error)})});
const click=async(action,scope=page)=>scope.locator('[data-action="'+action+'"]').first().click();
const nav=async(name)=>page.locator('nav [data-page="'+name+'"]').click();
const waitSaved=()=>page.locator('#save-status').filter({hasText:'已保存 · 仅此浏览器'}).waitFor();
try{
 await page.goto(base);
 await page.locator('main h1').waitFor();
 await page.evaluate(s=>new Promise((resolve,reject)=>{let r=indexedDB.open('ielts-writing-lab-v12',1);r.onsuccess=()=>{let db=r.result;let tx=db.transaction('workspace','readwrite');tx.objectStore('workspace').put(s,'state');tx.oncomplete=()=>{db.close();resolve()};tx.onerror=()=>reject(tx.error)};r.onerror=()=>reject(r.error)}),legacy);
 await page.reload();await nav('archive');await page.locator('[data-action="open"][data-id="'+id+'"]').first().click();
 await page.locator('.reading-grid').waitFor();
 assert.equal(await page.locator('.reading-grid .essaytext').count(),2);
 for(const width of [1440,1024,390,320]){
  await page.setViewportSize({width,height:850});
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'Review overflow at '+width);
 }
 await page.setViewportSize({width:1440,height:900});
 assert.equal(await page.locator('.question-strip').count(),0);
 await click('toggleQuestion');await waitSaved();await page.locator('.question-strip').waitFor();
 await click('toggleQuestion');await waitSaved();assert.equal(await page.locator('.question-strip').count(),0);
 const rw=name=>page.locator('[data-rw="'+name+'"]').first().click({timeout:6000});
 const reviewTab=name=>page.locator('.review-tabs [data-tab="'+name+'"]').click({timeout:6000});
 const top=await page.locator('.essaytext').first().evaluate(n=>n.getBoundingClientRect().top);
 console.log('Reading starts at',top);assert.ok(top<380);
 await rw('jump');await rw('read');await page.locator('.rw-explain').waitFor({timeout:4000});
 await page.locator('[data-pair="o65"]').click();await page.locator('.rw-solo').waitFor({timeout:5000});
 assert.equal(await page.locator('.rw-solo .essaytext').first().textContent(),review.original.text);
 await rw('all');await rw('detail');await page.locator('#app.rw-detailed').waitFor({timeout:4000});await rw('detail');
 await click('focusMode');assert.equal(await page.locator('.review-tabs').isVisible(),false);
 await click('toggleQuestion');await page.locator('.question-strip').waitFor({timeout:5000});await click('toggleQuestion');await click('focusMode');
 await reviewTab('score');await page.locator('.rw-matrix, [data-action="append"]:visible').first().waitFor({timeout:5000});
 await reviewTab('knowledge');await page.locator('.work-reading [data-offset]:not([data-note])').first().click();await page.locator('.rw-suggest').waitFor({timeout:4000});
 await reviewTab('compare');
 await click('mode');await waitSaved();assert.equal(await page.locator('.reading-grid .diff-del').count(),0);
 await click('mode');await waitSaved();assert.ok(await page.locator('.reading-grid .diff-del,.reading-grid .diff-add').count());
 assert.ok(await page.locator('[data-action="reviewPrev"]').isDisabled());
 assert.ok(await page.locator('[data-action="reviewNext"]').isDisabled());
 if(!await page.locator('.display-menu').evaluate(e=>e.open))await page.locator('.display-menu summary').click();await click('syncScroll');await waitSaved();assert.equal((await dbState()).settings.syncScroll,false);
 if(!await page.locator('.display-menu').evaluate(e=>e.open))await page.locator('.display-menu summary').click();await click('syncScroll');await waitSaved();assert.equal((await dbState()).settings.syncScroll,true);
 await page.locator('.review-tabs [data-action="tab"][data-tab="question"]').click();await click('contextLibrary');
 await page.locator('.library-context').waitFor();
 const fixture={format:'writing-lab-corpus-1',title:'Synthetic',items:[{id:'test-source',title:'Trend',text:'rose steadily',meaning:'上升',condition:'增长',kind:'功能句式',file:'synthetic.pdf',page:1}]};
 // Local-only synthetic PDF with a valid PDF header; browser native viewer is a separate manual test.
 const pdf=Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n2 0 obj\n<< /Type /Pages /Count 0 /Kids [] >>\nendobj\n%%EOF\n');
 await page.locator('#library-import').setInputFiles([{name:'synthetic.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(fixture))},{name:'synthetic.pdf',mimeType:'application/pdf',buffer:pdf}]);
 await page.getByRole('heading',{name:'资料导入审核'}).waitFor();await page.locator('#rl-import-approve').check();await click('rlImportApply');await waitSaved();await page.getByText('1 条知识',{exact:true}).waitFor();
 await page.locator('.knowledge-row').first().click();await click('knowledgeOpen');await page.locator('#dialog [data-action=pdfView]').waitFor();await click('knowledgeSave',page.locator('#dialog'));await waitSaved();
 if(!await page.locator('.lib-advanced').evaluate(e=>e.open))await page.locator('.lib-advanced summary').click();await page.locator('#lib-saved').selectOption('yes');await page.getByText('1 条知识',{exact:true}).waitFor();
 await click('backToEssay');await page.locator('.review-tabs [data-action="tab"][data-tab="summary"]').click();
 await page.locator('[data-action="rewrite"]').last().click();
 await page.locator('#rewriteform [name="original"]').fill('This is an independently written synthetic essay.');
 await page.locator('#rewriteform button[type="submit"],#rewriteform button.primary').click();
 await page.locator('.reading-grid').waitFor();await waitSaved();
 let stored=await dbState();assert.equal(stored.essays.length,2);assert.equal(stored.essays.find(x=>x.rewriteOf===id).review.original.assessment.overall,null);assert.equal(stored.essays.find(x=>x.id===id).review.original.text,review.original.text);
 await page.locator('.review-tabs [data-action="tab"][data-tab="summary"]').click();await click('compareRewrite');await page.locator('.rewrite-comparison').waitFor();await click('close',page.locator('#dialog'));
 await page.locator('header [data-action="nav"][data-page="settings"]').click();
 const downloadEvent=page.waitForEvent('download');await click('backup');const download=await downloadEvent;const file=await download.path();assert.ok(file);
 await page.locator('#restore').setInputFiles({name:'test-backup.zip',mimeType:'application/zip',buffer:await readFile(file)});await page.locator('[data-action="restoreMerge"]').waitFor();await click('restoreMerge');await waitSaved();
 // A full backup restore replaces only the isolated test database.
 await page.locator('#restore').setInputFiles({name:'test-backup.zip',mimeType:'application/zip',buffer:await readFile(file)});
 await page.locator('[data-action="restoreReplace"]').waitFor();
 const replacementDownload=page.waitForEvent('download');await click('restoreReplace');await replacementDownload;await waitSaved();
 stored=await dbState();assert.equal(stored.essays.length,2);assert.equal(stored.resources.length,1);assert.equal(stored.resources[0].blob.size,pdf.length);assert.deepEqual(Buffer.from(stored.resources[0].blob.bytes),pdf);assert.equal(stored.knowledge.length,1);assert.equal(stored.knowledgeLinks.filter(x=>x.saved).length,1);assert.equal(stored.essays.find(x=>x.id===id).review.original.text,review.original.text);assert.deepEqual(stored.notes.find(x=>x.id===noteId),legacy.notes[0]);
 await page.reload();await nav('archive');await page.locator('[data-action="open"][data-id="'+id+'"]').first().click();await page.locator('.review-tabs [data-action="tab"][data-tab="compare"]').click();
 await page.screenshot({path:'desktop-compare.png',fullPage:true});await page.setViewportSize({width:390,height:844});await page.locator('.reading-grid').waitFor();
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),'mobile layout has horizontal overflow');
 await page.screenshot({path:'mobile-compare.png',fullPage:true});assert.deepEqual(errors,[]);console.log('PASS: isolated Chromium legacy IndexedDB, knowledge import, rewrite, backup merge, reload and narrow layout');
}finally{await browser.close()}
