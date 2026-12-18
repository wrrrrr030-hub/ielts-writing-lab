import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import path from 'node:path';
const browser=await chromium.launch({headless:true,args:['--no-sandbox']});const context=await browser.newContext({acceptDownloads:true});let p=await context.newPage();let errors=[];p.on('pageerror',e=>errors.push(e.message));let dialogs=[];let accept=true;p.on('dialog',async d=>{dialogs.push(d.message());if(accept)await d.accept();else await d.dismiss()});
const review=JSON.parse(await readFile('demo-review.json','utf8')),id=randomUUID(),oldId=randomUUID(),noteId=randomUUID(),resourceId=randomUUID();
const oldKnowledge={id:oldId,kind:'功能句式',title:'OLD LIBRARY',text:'Old expression.',meaning:'old',condition:'old',forms:[],logic:[],parts:[],keywords:[],sources:[{resourceId,title:'old.pdf',file:'old.pdf',page:1}]};
const old={format:'writing-lab-workspace-1',essays:[{id,review,versions:review.revisions.map(v=>({...v,localId:randomUUID()})),assets:[],status:'pending',position:'compare',goals:[],data:review.question.data,candidates:[],decisions:{},personalPlan:'',trash:false}],notes:[{id:noteId,essayId:id,versionLocal:'original',kind:'expression',title:'Synthetic note',category:'LR',rule:'Keep this exact note',condition:'Synthetic',quote:review.original.text.slice(0,12),start:0,end:12,color:'yellow',mastery:'已收藏',due:'2026-01-01'}],resources:[{id:resourceId,name:'old.pdf',hash:'old'}],knowledge:[oldKnowledge],knowledgeLinks:[{id:randomUUID(),knowledgeId:oldId,saved:true,memo:'Keep old saved memo',mastery:'已收藏',due:'2026-01-01'}],settings:{font:17,intervals:[1,3,7]},last:null};
const db=()=>p.evaluate(()=>new Promise((resolve,reject)=>{const r=indexedDB.open('ielts-writing-lab-v12',1);r.onsuccess=()=>{const d=r.result,q=d.transaction('workspace').objectStore('workspace').get('state');q.onsuccess=()=>{d.close();resolve(q.result)};q.onerror=()=>reject(q.error)};r.onerror=()=>reject(r.error)}));
try{
await p.goto('http://127.0.0.1:8812/');await p.locator('main h1').waitFor();
await p.evaluate(s=>new Promise((resolve,reject)=>{let r=indexedDB.open('ielts-writing-lab-v12',1);r.onsuccess=()=>{let d=r.result,tx=d.transaction('workspace','readwrite');tx.objectStore('workspace').put(s,'state');tx.oncomplete=()=>{d.close();resolve()};tx.onerror=()=>reject(tx.error)};r.onerror=()=>reject(r.error)}),old);
await p.reload();await p.locator('main h1').waitFor();await p.getByRole('button',{name:'学习资料库'}).click();await p.getByText('OLD LIBRARY').waitFor();
const corpus={format:'writing-lab-corpus-1',title:'Synthetic test',items:[{id:'new-one',title:'New test phrase',text:'The figure stood at X.',file:'synthetic.pdf',page:1},{id:'new-two',title:'New second phrase',text:'The figure rose to X.',file:'synthetic.pdf',page:1}]};const files=[{name:'synthetic.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(corpus))},{name:'synthetic.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\n%%EOF')}];
// Invalid/partial selection cannot change the database.
await p.locator('#library-replace').setInputFiles(files[0]);await p.getByText(/请同时选择对应的原始 PDF/).waitFor();assert.equal((await db()).knowledge.filter(k=>!k.deleted).length,1);
// Cancel confirmation must also leave records unchanged.
accept=false;await p.locator('#library-replace').setInputFiles(files);await p.waitForTimeout(600);assert.equal((await db()).knowledge.filter(k=>!k.deleted).length,1);assert.ok(dialogs.some(x=>x.includes('归档现有 1 条知识')));
accept=true;await p.locator('#library-replace').setInputFiles(files);await p.getByText('知识库已替换，旧知识已归档').waitFor();
let s=await db();assert.equal(s.knowledge.filter(k=>!k.deleted).length,2);assert.equal(s.knowledge.find(k=>k.id===oldId).deleted,true);assert.deepEqual(s.notes,old.notes);assert.deepEqual(s.essays,old.essays);assert.deepEqual(s.knowledgeLinks,old.knowledgeLinks);assert.equal(s.resources.filter(r=>!r.archived).length,1);const rid=s.resources.find(r=>!r.archived).id;assert.equal(s.knowledge.filter(k=>!k.deleted).every(k=>k.sources[0].resourceId===rid),true);assert.equal(s.resources.find(r=>r.id===resourceId).archived,true);
await p.reload();await p.locator('main h1').waitFor();await p.getByRole('button',{name:'学习资料库'}).click();await p.getByText('2 条知识').waitFor();assert.equal(await p.getByText('OLD LIBRARY').count(),0);assert.equal(errors.length,0);
console.log('PASS Chromium: invalid file, cancel, replacement 2 items, PDF links, old library archived, essay and note identity preserved, reload persistence.');
}finally{await browser.close()}
