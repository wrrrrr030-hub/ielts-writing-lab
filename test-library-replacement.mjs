import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {localMatches,resolveKnowledgeId,knowledgeKind} from './matching.js';
import {zip} from './core.js';import {candidates} from './knowledge.js';
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});const context=await browser.newContext({acceptDownloads:true});let p=await context.newPage();let errors=[];p.on('pageerror',e=>errors.push(e.message));let dialogs=[];let accept=true;p.on('dialog',async d=>{dialogs.push(d.message());if(accept)await d.accept();else await d.dismiss()});
const review=JSON.parse(await readFile('demo-review.json','utf8')),id=randomUUID(),oldId=randomUUID(),noteId=randomUUID(),resourceId=randomUUID();
const oldKnowledge={id:oldId,kind:'功能句式',title:'OLD LIBRARY',text:'Old expression.',meaning:'old',condition:'old',forms:[],logic:[],parts:[],keywords:[],sources:[{resourceId,title:'old.pdf',file:'old.pdf',page:1}]};
const old={format:'writing-lab-workspace-1',essays:[{id,review,versions:review.revisions.map(v=>({...v,localId:randomUUID()})),assets:[],status:'pending',position:'compare',goals:[],data:review.question.data,candidates:[],decisions:{},personalPlan:'',trash:false}],notes:[{id:noteId,essayId:id,versionLocal:'original',kind:'expression',title:'Synthetic note',category:'LR',rule:'Keep this exact note',condition:'Synthetic',quote:review.original.text.slice(0,12),start:0,end:12,color:'yellow',mastery:'已收藏',due:'2026-01-01'}],resources:[{id:resourceId,name:'old.pdf',hash:'old'}],knowledge:[oldKnowledge,...Array.from({length:406},(_,i)=>({...oldKnowledge,id:randomUUID(),title:'Old '+i,text:'Old expression '+i}))],knowledgeLinks:[{id:randomUUID(),knowledgeId:oldId,saved:true,memo:'Keep old saved memo',mastery:'已收藏',due:'2026-01-01'}],settings:{font:17,intervals:[1,3,7]},last:null};
const db=()=>p.evaluate(()=>new Promise((resolve,reject)=>{const r=indexedDB.open('ielts-writing-lab-v12',1);r.onsuccess=()=>{const d=r.result,q=d.transaction('workspace').objectStore('workspace').get('state');q.onsuccess=()=>{d.close();resolve(q.result)};q.onerror=()=>reject(q.error)};r.onerror=()=>reject(r.error)}));
try{
await p.goto('http://127.0.0.1:8812/');await p.locator('main h1').waitFor();
await p.evaluate(s=>new Promise((resolve,reject)=>{let r=indexedDB.open('ielts-writing-lab-v12',1);r.onsuccess=()=>{let d=r.result,tx=d.transaction('workspace','readwrite');tx.objectStore('workspace').put(s,'state');tx.oncomplete=()=>{d.close();resolve()};tx.onerror=()=>reject(tx.error)};r.onerror=()=>reject(r.error)}),old);
await p.reload();await p.locator('main h1').waitFor();await p.getByRole('button',{name:'学习资料库'}).click();await p.getByText('OLD LIBRARY',{exact:true}).waitFor();await p.locator('.lib-management summary').click();
const corpus={format:'writing-lab-corpus-1',title:'Synthetic test',items:Array.from({length:156},(_,i)=>({id:'new-'+i,title:'New test phrase '+i,text:'The figure rose to '+i+'.',meaning:'示例含义 '+i,condition:'Only in this test.',file:'synthetic.pdf',page:1,priority:i<69?'必背':'进阶',functions:['趋势'],examples:['Example '+i],forms:['line'],logic:['dynamic'],kind:'功能句式'}))};const files=[{name:'synthetic.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(corpus))},{name:'synthetic.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\n%%EOF')}];const bundle={name:'synthetic.zip',mimeType:'application/zip',buffer:Buffer.from(await zip(files.map(f=>[f.name,f.buffer])).arrayBuffer())};
// Invalid/partial selection cannot change the database.
await p.locator('#library-replace').setInputFiles(files[0]);await p.getByText(/请同时选择对应的原始 PDF/).waitFor();assert.equal((await db()).knowledge.filter(k=>!k.deleted).length,407);
// Cancel confirmation must also leave records unchanged.
accept=false;await p.locator('#library-replace').setInputFiles(files);await p.waitForTimeout(600);assert.equal((await db()).knowledge.filter(k=>!k.deleted).length,407);assert.ok(dialogs.some(x=>x.includes('归档现有 407 条知识')));
accept=true;await p.locator('#library-replace').setInputFiles(bundle);await p.getByText('知识库已替换，旧知识已归档').waitFor();
let s=await db();assert.equal(s.knowledge.filter(k=>!k.deleted).length,156);assert.equal(s.knowledge.filter(k=>k.deleted).length,407);assert.equal(s.knowledge.find(k=>k.id===oldId).deleted,true);assert.deepEqual(s.notes,old.notes);assert.deepEqual(s.essays,old.essays);assert.deepEqual(s.knowledgeLinks,old.knowledgeLinks);assert.equal(s.resources.filter(r=>!r.archived).length,1);const rid=s.resources.find(r=>!r.archived).id;assert.equal(s.knowledge.filter(k=>!k.deleted).every(k=>k.sources[0].resourceId===rid),true);assert.equal(s.resources.find(r=>r.id===resourceId).archived,true);
await p.reload();await p.locator('main h1').waitFor();await p.getByRole('button',{name:'学习资料库'}).click();await p.getByText('156 条知识',{exact:true}).waitFor();assert.equal(await p.getByText('OLD LIBRARY',{exact:true}).count(),0);
assert.equal(s.knowledge.filter(k=>!k.deleted&&k.priority==='必背').length,69);assert.equal(candidates(s,{review:{question:{forms:['line'],logic:['dynamic']},original:{text:'The figure rose'}}}).length,156);
await p.getByRole('button',{name:/核心必背/}).click();await p.getByText('69 条知识',{exact:true}).waitFor();await p.locator('.knowledge-row').nth(1).click();await p.locator('#library-detail').getByText('The figure rose to 1.',{exact:true}).waitFor();await p.locator('#library-detail').getByText('Example 1',{exact:true}).waitFor();
await p.getByRole('button',{name:'收起分类'}).click();assert.equal(await p.locator('.library-sources').count(),0);await p.getByRole('button',{name:'展开分类'}).click();
await p.locator('#lib-function').selectOption('趋势');await p.getByText('69 条知识',{exact:true}).waitFor();await p.locator('#lib-search').fill('rose to 12.');await p.locator('#lib-search').press('Enter');await p.getByText('1 条知识',{exact:true}).waitFor();
await p.setViewportSize({width:390,height:844});await p.locator('.knowledge-row').first().click();await p.locator('#library-detail').waitFor({state:'visible'});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2));await p.getByRole('button',{name:'← 返回列表'}).click();await p.locator('.library-list').waitFor({state:'visible'});assert.equal(errors.length,0);
await p.setViewportSize({width:1440,height:900});
await p.getByRole('button',{name:'清除筛选'}).click();
await p.locator('#lib-jump').selectOption('7');await p.locator('.knowledge-row').first().getByText('New test phrase 144',{exact:true}).waitFor();
await p.locator('#lib-jump').selectOption('1');
await p.getByRole('button',{name:'＋ 添加知识'}).click();await p.locator('#knowledgeform input[name=title]').fill('Unsaved');
await p.getByRole('button',{name:'取消',exact:true}).click();assert.equal(await p.locator('dialog').evaluate(x=>x.open),false);
await p.getByRole('button',{name:'＋ 添加知识'}).click();await p.getByRole('button',{name:'关闭弹窗'}).click();assert.equal(await p.locator('dialog').evaluate(x=>x.open),false);
await p.getByRole('button',{name:'＋ 添加知识'}).click();await p.keyboard.press('Escape');assert.equal(await p.locator('dialog').evaluate(x=>x.open),false);
const count=async n=>{await p.getByText(n+' 条知识',{exact:true}).waitFor();assert.equal((await db()).knowledge.filter(k=>!k.deleted).length,n)};
const manage=()=>p.getByRole('button',{name:'管理知识'}).click();
const trash=async()=>{await manage();await p.getByRole('button',{name:/知识回收站（/}).click()};
const close=()=>p.locator('dialog').getByRole('button',{name:'关闭',exact:true}).click();
const second=async phrase=>{await p.getByRole('button',{name:'继续确认'}).click();assert.equal(await p.getByRole('button',{name:'确认删除',exact:true}).isDisabled(),true);await p.locator('#lib-delete-phrase').fill('wrong');assert.equal(await p.getByRole('button',{name:'确认删除',exact:true}).isDisabled(),true);await p.locator('#lib-delete-phrase').fill(phrase)};
const remove=async phrase=>{await second(phrase);await p.getByRole('button',{name:'确认删除',exact:true}).click();await p.locator('dialog').waitFor({state:'hidden'})};
await p.getByRole('button',{name:'删除知识',exact:true}).click();await second('删除');await p.getByRole('button',{name:'取消',exact:true}).click();await count(156);
await p.getByRole('button',{name:'删除知识',exact:true}).click();await remove('删除');await count(155);
await trash();await p.locator('.lib-trash-list .trash-row').filter({hasText:'New test phrase 0'}).getByRole('button',{name:'恢复',exact:true}).click();await p.getByText('已恢复 1 条',{exact:true}).waitFor();await close();await count(156);
await p.getByRole('button',{name:'批量选择'}).click();await p.getByRole('button',{name:'全选筛选结果（156）'}).click();await p.getByText('已选 156 条（跨页保留，含其他筛选）').waitFor();await p.locator('#lib-jump').selectOption('7');assert.equal(await p.locator('[data-lib-check]:checked').count(),12);await p.getByRole('button',{name:'取消全部选择'}).click();await p.locator('#lib-jump').selectOption('1');await p.locator('[data-lib-check]').nth(0).check();await p.locator('#lib-jump').selectOption('2');await p.locator('[data-lib-check]').nth(0).check();await p.getByText('已选 2 条（跨页保留，含其他筛选）').waitFor();await p.getByRole('button',{name:'删除已选'}).click();await remove('删除');await count(154);
await manage();await p.locator('#delete-category').selectOption('功能句式');await p.getByRole('button',{name:'删除分类'}).click();await remove('删除');await count(0);
await trash();await p.getByRole('button',{name:'恢复全部'}).click();await p.getByText('已恢复 563 条',{exact:true}).waitFor();await close();await count(563);
await manage();await p.locator('#delete-source').selectOption('id:'+rid);await p.getByRole('button',{name:'删除来源知识'}).click();await remove('删除');await count(407);
await p.getByRole('button',{name:/核心必背/}).click(); // all-deletion scope independently of filters
await manage();await p.getByRole('button',{name:'一键删除全部'}).click();await second('删除全部');await p.getByRole('button',{name:'取消',exact:true}).click();assert.equal((await db()).knowledge.filter(k=>!k.deleted).length,407);
await manage();await p.getByRole('button',{name:'一键删除全部'}).click();await remove('删除全部');await count(0);
s=await db();assert.equal(candidates(s,{review:{question:{forms:['line'],logic:['dynamic']},original:{text:'The figure rose'}}}).length,0);
assert.deepEqual(s.essays,old.essays);assert.deepEqual(s.notes,old.notes);assert.deepEqual(s.knowledgeLinks,old.knowledgeLinks);assert.equal(s.resources.length,2);
assert.equal(await p.evaluate(async rid=>{let r=await new Promise(resolve=>{let q=indexedDB.open('ielts-writing-lab-v12',1);q.onsuccess=()=>{let d=q.result;let g=d.transaction('workspace').objectStore('workspace').get('state');g.onsuccess=()=>{d.close();resolve(g.result.resources.find(x=>x.id===rid))}}});return r.blob.text()},rid),'%PDF-1.4\n%%EOF');
await p.reload();await p.locator('main h1').waitFor();await p.getByRole('button',{name:'学习资料库'}).click();await count(0);
await trash();await p.getByRole('button',{name:'恢复全部'}).click();await p.getByText('已恢复 563 条',{exact:true}).waitFor();await close();await p.getByRole('button',{name:'清除筛选'}).click();await count(563);
// Use only synthetic data for the public repository; exercise the new matching with all three versions.
const matchId=randomUUID(),gId=randomUUID(),reviewCopy=structuredClone(review);
const matchEntry={id:matchId,externalId:'synthetic-expression',kind:'核心词汇',title:'Trend vocabulary',text:'rise, decrease, fall',meaning:'Trend vocabulary',condition:'Time series only.',forms:['bar'],logic:['dynamic'],parts:[],keywords:[],sources:[{title:'Synthetic source',externalId:'synthetic-expression',page:4}]};
const grammarEntry={...matchEntry,id:gId,externalId:'synthetic-grammar',kind:'语法规则',title:'数值介词',text:'at X; to X; by X; from X to Y',sources:[{title:'Synthetic grammar',page:5}]};
let snap=await db();snap.knowledge.push(matchEntry,grammarEntry);
snap.essays[0].review.corpus_matches=[{knowledge_id:'synthetic-expression',quote:'decreased',occurrence:1,status:'correct_use',replacement:'',reason:'synthetic imported reference'}];
assert.equal(resolveKnowledgeId(snap,'synthetic-expression'),matchId);
const gRule={...grammarEntry,id:randomUUID(),title:'对比',text:'A rose, while B fell.'},gOriginal={text:'A rose, while B falling.',paragraphs:[{id:'p',text:'A rose, while B falling.'}]},gRevision={localId:'g',target_band:7,text:'A rose, while B fell.',paragraphs:[{id:'p',text:'A rose, while B fell.'}],changes:[{source:[{paragraph_id:'p',quote:'while B falling',occurrence:1}],destination:[{paragraph_id:'p',quote:'while B fell',occurrence:1}],is_error:true,criteria:['GRA'],category:'对比从句',reason:'需要完整谓语'}]};
assert.equal(knowledgeKind(gRule),'语法示例');assert.ok(localMatches({knowledge:[gRule]},{review:{original:gOriginal,question:{forms:['bar'],logic:['dynamic']}},versions:[gRevision]}).some(m=>m.status==='review_error'&&m.quote==='while B falling'));

 assert.equal(knowledgeKind(grammarEntry),'数值表达规则');let local=localMatches(snap,snap.essays[0]);assert.ok(local.some(m=>m.knowledgeId===matchId&&m.version==='original'));assert.ok(local.some(m=>m.knowledgeId===gId&&m.status==='data_check'));
for(const m of local){let v=[snap.essays[0].review.original,...snap.essays[0].versions].find(v=>(v.localId||'original')===m.version);assert.equal(v.text.slice(m.start,m.end),m.quote)}
await p.evaluate(s=>new Promise((resolve,reject)=>{let r=indexedDB.open('ielts-writing-lab-v12',1);r.onsuccess=()=>{let d=r.result,tx=d.transaction('workspace','readwrite');tx.objectStore('workspace').put(s,'state');tx.oncomplete=()=>{d.close();resolve()};tx.onerror=()=>reject(tx.error)}}),snap);
await p.reload();await p.locator('main h1').waitFor();await p.getByRole('button',{name:'写作档案'}).click();await p.getByText(review.essay.title,{exact:true}).first().click();
await p.locator('.knowledge-workbench').waitFor();assert.equal(await p.locator('.knowledge-version-group').count(),3);await p.locator('.knowledge-evidence').filter({hasText:'Trend vocabulary'}).first().getByRole('button',{name:'查看知识'}).click();await p.locator('dialog').getByText('Synthetic source',{exact:false}).first().waitFor();await p.locator('dialog').getByRole('button',{name:'定位作文原句'}).first().click();await p.locator('.essaytext .focus-change').first().waitFor();
await p.getByRole('button',{name:'隐藏知识关联'}).click();assert.equal(await p.locator('.knowledge-workbench').count(),0);await p.getByRole('button',{name:'显示知识关联'}).click();
await p.getByRole('button',{name:'学习资料库'}).click();await p.getByRole('button',{name:'清除筛选'}).click();await p.locator('#lib-search').fill('Trend vocabulary');await p.locator('#lib-search').press('Enter');await p.locator('#library-detail').getByRole('button',{name:'定位作文原句'}).first().click();await p.locator('.essaytext .focus-change').first().waitFor();
assert.equal(errors.length,0);
console.log('PASS Chromium: three versions, linked knowledge and reverse navigation, hide/show, external ID alias, cross-page select.');
console.log('PASS Chromium: modal cancel/X/Escape, direct page jump, single/batch/category/source/all delete, double confirmation/cancel, restore, PDF/essay/note preservation, persistence and candidate index.');
console.log('PASS Chromium: invalid file, cancel, replacement 407 to 156, priority/filter/detail/collapse/mobile, PDF links, old library archived, essay and note identity preserved, reload persistence.');
}finally{await browser.close()}
