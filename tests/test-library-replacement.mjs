import {TEST_BASE} from '../scripts/test-base.mjs';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {localMatches,resolveKnowledgeId,knowledgeKind} from '../src/site/matching.js';
import {zip,unzip} from '../src/site/core.js';import {candidates} from '../src/site/knowledge.js';
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});const context=await browser.newContext({acceptDownloads:true});let p=await context.newPage();let errors=[];p.on('pageerror',e=>errors.push(e.message));let dialogs=[];let accept=true;p.on('dialog',async d=>{dialogs.push(d.message());if(accept)await d.accept();else await d.dismiss()});
const review=JSON.parse(await readFile('resources/examples/demo-review.json','utf8')),id=randomUUID(),oldId=randomUUID(),noteId=randomUUID(),resourceId=randomUUID();
const oldKnowledge={id:oldId,kind:'功能句式',title:'OLD LIBRARY',text:'Old expression.',meaning:'old',condition:'old',forms:[],logic:[],parts:[],keywords:[],sources:[{resourceId,title:'old.pdf',file:'old.pdf',page:1}]};
const old={format:'writing-lab-workspace-1',essays:[{id,review,versions:review.revisions.map(v=>({...v,localId:randomUUID()})),assets:[],status:'pending',position:'compare',goals:[],data:review.question.data,candidates:[],decisions:{},personalPlan:'',trash:false}],notes:[{id:noteId,essayId:id,versionLocal:'original',kind:'expression',title:'Synthetic note',category:'LR',rule:'Keep this exact note',condition:'Synthetic',quote:review.original.text.slice(0,12),start:0,end:12,color:'yellow',mastery:'已收藏',due:'2026-01-01'}],resources:[{id:resourceId,name:'old.pdf',hash:'old'}],knowledge:[oldKnowledge,...Array.from({length:406},(_,i)=>({...oldKnowledge,id:randomUUID(),title:'Old '+i,text:'Old expression '+i}))],knowledgeLinks:[{id:randomUUID(),knowledgeId:oldId,saved:true,memo:'Keep old saved memo',mastery:'已收藏',due:'2026-01-01'}],settings:{font:17,intervals:[1,3,7]},last:null};
const db=()=>p.evaluate(()=>new Promise((resolve,reject)=>{const r=indexedDB.open('ielts-writing-lab-v12',1);r.onsuccess=()=>{const d=r.result,q=d.transaction('workspace').objectStore('workspace').get('state');q.onsuccess=()=>{d.close();resolve(q.result)};q.onerror=()=>reject(q.error)};r.onerror=()=>reject(r.error)}));
async function openDisplay(){if(!await p.locator('.display-menu').evaluate(e=>e.open))await p.locator('.display-menu summary').click()}
try{
await p.goto(TEST_BASE);await p.locator('main h1').waitFor();
await p.evaluate(s=>new Promise((resolve,reject)=>{let r=indexedDB.open('ielts-writing-lab-v12',1);r.onsuccess=()=>{let d=r.result,tx=d.transaction('workspace','readwrite');tx.objectStore('workspace').put(s,'state');tx.oncomplete=()=>{d.close();resolve()};tx.onerror=()=>reject(tx.error)};r.onerror=()=>reject(r.error)}),old);
await p.reload();await p.locator('main h1').waitFor();await p.getByRole('button',{name:'学习资料库'}).click();await p.getByText('OLD LIBRARY',{exact:true}).waitFor();await p.locator('.lib-management summary').click();
const corpus={format:'writing-lab-corpus-1',title:'Synthetic test',items:Array.from({length:156},(_,i)=>({id:'new-'+i,title:'New test phrase '+i,text:'The figure rose to '+i+'.',meaning:'示例含义 '+i,condition:'Only in this test.',file:'synthetic.pdf',page:1,priority:i<69?'必背':'进阶',functions:i===0?['趋势','比较']:['趋势'],examples:['Example '+i],forms:['line'],logic:['dynamic'],kind:'功能句式'}))};const files=[{name:'synthetic.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(corpus))},{name:'synthetic.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\n%%EOF')}];const bundle={name:'synthetic.zip',mimeType:'application/zip',buffer:Buffer.from(await zip(files.map(f=>[f.name,f.buffer])).arrayBuffer())};
// Invalid/partial selection cannot change the database.
await p.locator('#library-replace').setInputFiles(files[0]);await p.getByText(/请同时选择对应的原始 PDF/).waitFor();assert.equal((await db()).knowledge.filter(k=>!k.deleted).length,407);
// Cancel confirmation must also leave records unchanged.
await p.locator('#library-replace').setInputFiles(files);await p.getByRole('heading',{name:'资料导入审核'}).waitFor();await p.locator('[data-action=rlImportCancel]').first().click();assert.equal((await db()).knowledge.filter(k=>!k.deleted).length,407);
await p.locator('#library-replace').setInputFiles(bundle);await p.getByRole('heading',{name:'资料导入审核'}).waitFor();await p.locator('#rl-import-approve').check();await p.locator('#rl-backup-confirm').check();await p.locator('[data-action=rlImportApply]').click();await p.getByText(/已导入 156 条新知识/).waitFor();
let s=await db();assert.equal(s.knowledge.filter(k=>!k.deleted).length,156);assert.equal(s.knowledge.filter(k=>k.deleted).length,407);assert.equal(s.knowledge.find(k=>k.id===oldId).deleted,true);assert.deepEqual(s.notes,old.notes);assert.deepEqual(s.essays,old.essays);assert.deepEqual(s.knowledgeLinks,old.knowledgeLinks);assert.equal(s.resources.filter(r=>!r.archived).length,1);const rid=s.resources.find(r=>!r.archived).id;assert.equal(s.knowledge.filter(k=>!k.deleted).every(k=>k.sources[0].resourceId===rid),true);assert.equal(s.resources.find(r=>r.id===resourceId).archived,true);
await p.reload();await p.locator('main h1').waitFor();await p.getByRole('button',{name:'学习资料库'}).click();await p.getByText('156 条知识',{exact:true}).waitFor();assert.equal(await p.getByText('OLD LIBRARY',{exact:true}).count(),0);
assert.equal(s.knowledge.filter(k=>!k.deleted&&k.priority==='必背').length,69);assert.equal(candidates(s,{review:{question:{forms:['line'],logic:['dynamic']},original:{text:'The figure rose'}}}).length,156);
await p.getByRole('button',{name:/核心必背/}).click();await p.getByText('69 条知识',{exact:true}).waitFor();await p.locator('.knowledge-row').nth(1).click();await p.locator('#library-detail').getByText('The figure rose to 1.',{exact:true}).waitFor();await p.locator('#library-detail').getByText('Example 1',{exact:true}).waitFor();
await p.getByRole('button',{name:'收起分类'}).click();assert.equal(await p.locator('.library-sources').count(),0);await p.getByRole('button',{name:'展开分类'}).click();
await p.locator('#lib-function-group').selectOption('compare');await p.getByText('1 条知识',{exact:true}).waitFor();await p.locator('#lib-function-group').selectOption('trend');await p.getByText('69 条知识',{exact:true}).waitFor();await p.locator('#lib-function').selectOption('趋势');await p.getByText('69 条知识',{exact:true}).waitFor();await p.locator('#lib-search').fill('rose to 12.');await p.locator('#lib-search').press('Enter');await p.getByText('1 条知识',{exact:true}).waitFor();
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
await p.locator('.knowledge-row').first().click();await p.getByRole('button',{name:'删除知识',exact:true}).click();await second('删除');await p.getByRole('button',{name:'取消',exact:true}).click();await count(156);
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
const matchEntry={id:matchId,externalId:'synthetic-expression',kind:'核心词汇',title:'Trend vocabulary',text:'rise, decrease, fall',meaning:'Trend vocabulary',condition:'Time series only.',forms:['bar'],logic:['dynamic'],parts:['body1'],keywords:[],sources:[{title:'Synthetic source',externalId:'synthetic-expression',page:4}]};
const grammarEntry={...matchEntry,id:gId,externalId:'synthetic-grammar',kind:'语法规则',title:'数值介词',text:'at X; to X; by X; from X to Y',sources:[{title:'Synthetic grammar',page:5}]};
let snap=await db();snap.knowledge.push(matchEntry,grammarEntry);
snap.essays[0].review.corpus_matches=[{knowledge_id:'synthetic-expression',quote:'decreased',occurrence:1,status:'correct_use',replacement:'',reason:'synthetic imported reference'}];
assert.equal(resolveKnowledgeId(snap,'synthetic-expression'),matchId);
const gRule={...grammarEntry,id:randomUUID(),title:'对比',text:'A rose, while B fell.'},gOriginal={text:'A rose, while B falling.',paragraphs:[{id:'p',text:'A rose, while B falling.'}]},gRevision={localId:'g',target_band:7,text:'A rose, while B fell.',paragraphs:[{id:'p',text:'A rose, while B fell.'}],changes:[{source:[{paragraph_id:'p',quote:'while B falling',occurrence:1}],destination:[{paragraph_id:'p',quote:'while B fell',occurrence:1}],is_error:true,criteria:['GRA'],category:'对比从句',reason:'需要完整谓语'}]};
assert.equal(knowledgeKind(gRule),'语法示例');assert.ok(localMatches({knowledge:[gRule]},{review:{original:gOriginal,question:{forms:['bar'],logic:['dynamic']}},versions:[gRevision]}).some(m=>m.status==='review_error'&&m.quote==='while B falling'));

 assert.equal(knowledgeKind(grammarEntry),'数值表达规则');let local=localMatches(snap,snap.essays[0]);assert.ok(local.some(m=>m.knowledgeId===matchId&&m.version==='original'));assert.ok(local.some(m=>m.knowledgeId===gId&&m.status==='data_check'));
for(const m of local){let v=[snap.essays[0].review.original,...snap.essays[0].versions].find(v=>(v.localId||'original')===m.version);assert.equal(v.text.slice(m.start,m.end),m.quote)}
// Mutate only matching fields inside IndexedDB; Playwright's Node serialization cannot round-trip Blob.
await p.evaluate(({matchEntry,grammarEntry,matches})=>new Promise((resolve,reject)=>{let r=indexedDB.open('ielts-writing-lab-v12',1);r.onsuccess=()=>{let d=r.result,tx=d.transaction('workspace','readwrite'),store=tx.objectStore('workspace'),q=store.get('state');q.onsuccess=()=>{let current=q.result;current.knowledge.push(matchEntry,grammarEntry);current.essays[0].review.corpus_matches=matches;store.put(current,'state')};tx.oncomplete=()=>{d.close();resolve()};tx.onerror=()=>reject(tx.error)}}),{matchEntry,grammarEntry,matches:snap.essays[0].review.corpus_matches});
await p.reload();await p.locator('main h1').waitFor();await p.getByRole('button',{name:'写作档案'}).click();await p.getByText(review.essay.title,{exact:true}).first().click();
await p.locator('.knowledge-workbench').first().waitFor();assert.equal(await p.locator('.knowledge-version-group').count(),2);assert.equal(await p.locator('.textpane > .pane-knowledge').count(),2);for(const d of await p.locator('.more-evidence').all())await d.locator('summary').click();await p.locator('.knowledge-evidence:visible').filter({hasText:'Trend vocabulary'}).first().getByRole('button',{name:'查看知识'}).click();await p.locator('#knowledge-drawer').getByText('Synthetic source',{exact:false}).first().waitFor();assert.equal(await p.locator('dialog').evaluate(d=>d.open),false);await p.locator('.essaytext .focus-change').first().waitFor();await p.screenshot({path:'knowledge-drawer.png'});await p.keyboard.press('Escape');assert.equal(await p.locator('#knowledge-drawer').count(),0);
await p.locator('.essaytext [data-knowledge]').first().click();await p.locator('#knowledge-drawer').waitFor();await p.getByRole('button',{name:'关闭知识详情'}).click();
await p.getByRole('button',{name:'知识关联',exact:true}).click();await p.locator('.knowledge-study').waitFor();assert.equal(await p.locator('.work-reading .essaytext').count(),1);
assert.equal(await p.locator('.work-reading .essaytext').textContent(),review.original.text);
await p.locator('.work-right .work-match').first().click();await p.locator('.work-context').waitFor();assert.ok(await p.locator('.focus-change').first().evaluate(el=>getComputedStyle(el).outlineStyle==='none'));assert.ok(await p.locator('.work-choices button').count()>=2);await p.screenshot({path:'knowledge-workspace.png'});
await p.locator('.work-choices button').last().click();await p.locator('.work-context').waitFor();
await p.getByRole('button',{name:'Band 6.5',exact:true}).click();await p.getByRole('heading',{name:'目标 Band 6.5',exact:true}).waitFor();assert.equal(await p.locator('.work-reading .essaytext').textContent(),review.revisions.find(v=>v.target_band===6.5).text);
await p.getByRole('button',{name:'Band 7.0',exact:true}).click();await p.getByRole('heading',{name:'目标 Band 7.0',exact:true}).waitFor();assert.equal(await p.locator('.work-reading .essaytext').textContent(),review.revisions.find(v=>v.target_band===7).text);
await p.locator('#work-filter').selectOption('check');assert.ok(await p.locator('.work-match').count()>0);await p.locator('.work-match').first().click();
await p.locator('.work-section summary').filter({hasText:'本篇跨版本追踪'}).click();assert.equal(await p.locator('.work-trace').count(),3);
await p.setViewportSize({width:390,height:844});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));await p.screenshot({path:'knowledge-mobile.png'});await p.setViewportSize({width:1440,height:900});
await p.getByRole('button',{name:'版本对比',exact:true}).click();await p.locator('.compare-toolbar').waitFor();console.log('PASS V1.4.3 nonmodal drawer, clickable underline, continuous highlight, multi-knowledge sentence, three versions, filters and cross-version trace.');
await openDisplay();await p.getByRole('button',{name:'隐藏知识关联'}).click();await p.locator('.knowledge-workbench').first().waitFor({state:'detached'});assert.equal(await p.locator('.knowledge-workbench').count(),0);await p.getByRole('button',{name:'显示知识关联'}).click();
await p.getByRole('button',{name:'学习资料库'}).click();await p.getByRole('button',{name:'清除筛选'}).click();await p.locator('#lib-search').fill('Trend vocabulary');await p.locator('#lib-search').press('Enter');await p.locator('.knowledge-row').filter({hasText:'Trend vocabulary'}).first().click();await p.locator('#library-detail').getByRole('button',{name:'定位作文原句'}).first().click();await p.locator('.essaytext .focus-change').first().waitFor();
await p.getByRole('button',{name:'返回资料库',exact:true}).click();assert.equal(await p.locator('#lib-search').inputValue(),'Trend vocabulary');await p.locator('#library-detail').getByRole('button',{name:'定位作文原句'}).first().click();
await p.locator('[data-action=contextLibrary]').first().click();
await p.locator('.library-context').waitFor();
await p.locator('[data-view=data]').click();
await p.locator('[data-action=backToEssay]').click();
await p.locator('.compare-toolbar').waitFor();
await p.getByRole('button',{name:'学习资料库'}).click();
assert.equal(await p.locator('#lib-search').inputValue(),'Trend vocabulary');
assert.equal(await p.locator('.library-context').count(),0);
await p.locator('#library-detail').getByRole('button',{name:'定位作文原句'}).first().click();
await p.locator('.actions-menu summary').click();assert.ok(await p.locator('.actions-menu > div').evaluate(e=>e.clientWidth>=200&&[...e.querySelectorAll('button')].every(b=>b.scrollWidth<=b.clientWidth+1)));
await p.screenshot({path:'design-menu.png'});await p.keyboard.press('Escape');assert.equal(await p.locator('.actions-menu').evaluate(e=>e.open),false);
// New architecture assertions: pane ownership, third version, independent status, persistent view settings.
await p.getByRole('button',{name:'原文 → 6.5',exact:true}).click();
assert.equal(await p.locator('.textpane > .pane-knowledge').count(),2);
await p.locator('.textpane').nth(1).getByRole('heading',{name:'目标 Band 6.5',exact:true}).waitFor();
await p.getByRole('button',{name:'6.5 → 7.0',exact:true}).click();await p.locator('.textpane').first().getByRole('heading',{name:'目标 Band 6.5',exact:true}).waitFor();
assert.equal(await p.locator('.textpane > .pane-knowledge').count(),2);
await p.getByRole('button',{name:'标记已复盘',exact:true}).click();
await p.locator('.detail-status').getByText('已复盘',{exact:true}).waitFor();
await openDisplay();await p.getByRole('button',{name:'隐藏知识关联'}).click();
await p.getByRole('button',{name:'← 写作档案'}).click();
await p.locator('#archive-state').selectOption('done');
await p.locator('.essay-row').first().getByRole('button',{name:'打开'}).click();
await openDisplay();await p.getByRole('button',{name:'显示知识关联'}).waitFor();
await p.getByRole('button',{name:'显示知识关联'}).click();
await p.getByRole('button',{name:'原文 → 7.0',exact:true}).click();await p.locator('.textpane').first().getByRole('heading',{name:'我的原文',exact:true}).waitFor();
await p.evaluate(()=>window.scrollTo(0,0));await p.screenshot({path:'architecture-desktop.png',fullPage:false});await p.locator('.pane-knowledge').first().scrollIntoViewIfNeeded();await p.screenshot({path:'architecture-knowledge.png',fullPage:false});
await p.setViewportSize({width:390,height:844});await p.evaluate(()=>window.scrollTo(0,0));
assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+2));
await p.screenshot({path:'architecture-mobile.png',fullPage:false});
await p.setViewportSize({width:1440,height:900});
await p.getByRole('button',{name:'知识笔记本',exact:true}).first().click();
await p.getByRole('button',{name:'筛选',exact:true}).click();await p.getByRole('button',{name:'作文笔记',exact:true}).click();
await p.getByText('Keep this exact note',{exact:true}).waitFor();await p.locator('#search').fill('Synthetic note');await p.locator('#search').press('Enter');await p.getByRole('button',{name:'查看来源 ↗'}).click();await p.getByRole('button',{name:'返回知识笔记本',exact:true}).click();assert.equal(await p.locator('#search').inputValue(),'Synthetic note');await p.locator('#search').fill('');await p.locator('#search').press('Enter');
await p.getByRole('button',{name:'资料库收藏',exact:true}).click();
await p.getByText('Keep old saved memo',{exact:true}).waitFor();
await p.getByRole('button',{name:'回顾中心',exact:true}).first().click();
await p.locator('#review-type').selectOption('library');await p.locator('#knowledge-draft').fill('Independent knowledge recall');await p.getByRole('button',{name:'查看答案',exact:true}).click();assert.equal(await p.locator('#knowledge-draft').inputValue(),'Independent knowledge recall');await p.getByRole('button',{name:'隐藏答案',exact:true}).click();
await p.locator('#review-type').selectOption('notes');
await p.locator('#recall-draft').fill('My recall attempt');
await p.getByRole('button',{name:'查看答案',exact:true}).click();
assert.equal(await p.locator('#recall-draft').inputValue(),'My recall attempt');
await p.getByRole('button',{name:'学习统计',exact:true}).click();
await p.locator('.stat-bars').first().waitFor();
await p.getByText('成绩已隐藏，可按需要查看。').waitFor();
let shells=[];for(const route of ['home','archive','library','notes','spelling','review','stats']){await p.locator('nav [data-page="'+route+'"]').click();await p.locator('main h1').waitFor();shells.push(await p.evaluate(()=>{let h=document.querySelector('main h1'),n=document.querySelector('nav'),b=h.getBoundingClientRect();return [b.x,b.y,getComputedStyle(h).fontSize,n.getBoundingClientRect().x,[...n.children].every(e=>e.getBoundingClientRect().y===n.children[0].getBoundingClientRect().y),document.documentElement.scrollWidth<=innerWidth+1]}));await p.screenshot({path:'design-'+route+'.png'});}
for(const x of shells){assert.deepEqual(x,shells[0]);assert.equal(x[4],true);assert.equal(x[5],true)}
console.log('PASS V1.4.2: uniform seven-page shell, horizontal navigation, menus and reversible source navigation.');
await p.evaluate(()=>window.scrollTo(0,0));await p.screenshot({path:'architecture-stats.png',fullPage:false});
let finalState=await db();assert.equal(finalState.essays[0].review.original.text,old.essays[0].review.original.text);
assert.deepEqual(finalState.notes,old.notes);
assert.equal(finalState.knowledge.filter(k=>!k.deleted).length,565);
assert.equal(finalState.resources.length,2);
await p.reload();await p.locator('main h1').waitFor();await p.getByRole('button',{name:'写作档案'}).click();
await p.locator('.essay-row').getByText('已复盘',{exact:true}).waitFor();
await p.getByRole('button',{name:'设置',exact:true}).click();
const download=p.waitForEvent('download',{timeout:12000});await p.getByRole('button',{name:'导出 ZIP'}).click();
const backupFile=await (await download.catch(async e=>{console.log('Backup toast:',await p.locator('#toast').textContent());throw e})).path();
const backupBytes=await readFile(backupFile);const contents=await unzip(backupBytes.buffer.slice(backupBytes.byteOffset,backupBytes.byteOffset+backupBytes.byteLength));assert.equal(new TextDecoder().decode(contents.get('resource-'+rid+'.pdf')),'%PDF-1.4\n%%EOF');
await p.locator('#restore').setInputFiles({name:'backup.zip',mimeType:'application/zip',buffer:backupBytes});
await p.getByRole('button',{name:'合并（保留已有记录）'}).click();
await p.getByText('恢复完成',{exact:true}).waitFor();
const restored=await db();assert.equal(restored.essays.length,finalState.essays.length);assert.deepEqual(restored.notes,finalState.notes);assert.equal(restored.knowledge.length,finalState.knowledge.length);
console.log('PASS ZIP backup export and merge restoration, IDs and notes preserved.');
await p.getByRole('button',{name:'＋ 导入作文',exact:true}).click();
await p.locator('#manual [name=title]').fill('Second independent essay');
await p.locator('#manual [name=original]').fill('A second synthetic original.');
await p.locator('#manual [name=v7]').fill('A second synthetic revision.');
await p.getByRole('button',{name:'预览手动录入'}).click();
await p.getByRole('button',{name:'确认导入'}).click();
await p.locator('.detail-status').getByText('待复盘',{exact:true}).waitFor();
await openDisplay();await p.getByRole('button',{name:'隐藏知识关联'}).waitFor();
await p.getByRole('button',{name:'← 写作档案'}).click();
await p.locator('#archive-state').selectOption('all');
assert.equal(await p.locator('.essay-row').count(),2);
await p.locator('.essay-row').filter({hasText:'Second independent essay'}).getByText('待复盘',{exact:true}).waitFor();
assert.equal((await db()).essays.find(e=>e.id===id).status,'done');
console.log('PASS independent review state across two separate essays.');
// Stats drill-down must have a visible escape, and global navigation must clear all filters.
await p.locator('nav [data-page="stats"]').click();
const cell=p.locator('[data-action="statsCell"]').filter({hasText:/^1$/}).first();
await cell.click();await p.getByRole('button',{name:'← 返回学习统计'}).waitFor();
assert.equal(await p.locator('.essay-row').count(),1);
await p.getByRole('button',{name:'← 返回学习统计'}).click();await p.getByRole('heading',{name:'学习统计',exact:true}).waitFor();
await p.locator('[data-action="statsCell"]').filter({hasText:/^1$/}).first().click();
await p.locator('.essay-row-copy').first().click();
await p.getByRole('button',{name:'返回筛选结果',exact:true}).click();
assert.equal(await p.locator('.essay-row').count(),1);
await p.getByRole('button',{name:'清除筛选',exact:true}).click();
assert.equal(await p.locator('.essay-row').count(),2);
await p.locator('#archive-form').selectOption('bar');
await p.locator('#archive-nature').selectOption('dynamic');
await p.locator('#search').fill('not found');await p.locator('#search').press('Enter');
await p.getByRole('button',{name:'查看全部作文',exact:true}).click();
assert.equal(await p.locator('.essay-row').count(),2);
await p.locator('#archive-state').selectOption('done');
await p.locator('nav [data-page="archive"]').click();
assert.equal(await p.locator('.essay-row').count(),2);
await p.locator('nav [data-page="home"]').click();await p.getByRole('button',{name:/待复盘 1/}).click();
assert.equal(await p.locator('.essay-row').count(),1);
await p.locator('.essay-row-copy').first().click();
await p.getByRole('button',{name:'← 写作档案',exact:true}).click();
assert.equal(await p.locator('.essay-row').count(),2);
console.log('PASS V1.4.3.1: stats return, filtered-origin return, clear and empty-state reset, global and essay archive navigation.');

// The public protocol can be used from the import screen, with full context and no private file bytes.
await p.getByRole('button',{name:'＋ 导入作文',exact:true}).click();
const exportReady=p.waitForEvent('download');await p.getByRole('button',{name:'导出当前语料包'}).click();
const exported=JSON.parse(await readFile(await (await exportReady).path(),'utf8'));
const exportedEntry=exported.items.find(x=>x.id===matchId);
assert.ok(exportedEntry);for(const field of ['id','title','kind','forms','logic','parts','priority','functions','function_groups','sources','condition'])assert.ok(Object.hasOwn(exportedEntry,field),field);
assert.ok(exported.items.every(k=>!k.deleted&&!k.sources.some(src=>Object.hasOwn(src,'resourceId'))));
const updated=structuredClone(review);updated.analysis.opening=['改写题目'];updated.analysis.overview_options=['总体下降'];updated.analysis.body1_options=['方案一：比较起止年份'];updated.analysis.body2_options=['方案一：对照其他项目'];updated.corpus_matches=[
 {knowledge_id:matchId,quote:'decreased',occurrence:1,replacement:'',reason:'LEGACY_ORIGINAL',status:'correct_use'},
 {knowledge_id:matchId,version_id:updated.revisions[0].id,quote:'fell sharply',occurrence:1,replacement:'',reason:'EXTERNAL_65',status:'correct_use'},
 {knowledge_id:matchId,version_id:updated.revisions[1].id,quote:'fell by',occurrence:1,replacement:'',reason:'EXTERNAL_70',status:'correct_use'},
 {knowledge_id:'unknown-id',version_id:updated.original.id,quote:'sports',occurrence:1,replacement:'',reason:'UNKNOWN_ID',status:'correct_use'},
 {knowledge_id:matchId,version_id:'missing-version',quote:'sports',occurrence:1,replacement:'',reason:'UNKNOWN_VERSION',status:'correct_use'},
 {knowledge_id:matchId,version_id:updated.revisions[1].id,quote:'NONEXISTENT_TEXT',occurrence:1,replacement:'',reason:'BAD_QUOTE',status:'improvement'}
];
const invalid=structuredClone(updated);invalid.analysis.opening=42;
await p.locator('#files').setInputFiles({name:'invalid-review.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(invalid))});
await p.getByText(/读取失败.*analysis.opening/).waitFor();
await p.locator('#files').setInputFiles({name:'new-review.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(updated))});
await p.getByText('导入预览',{exact:true}).waitFor({timeout:8000}).catch(async e=>{console.log('Import preview:',await p.locator('#preview').textContent());throw e});await p.getByText(/资料关联版本不存在/).waitFor();await p.getByText(/资料库 ID 尚未核实/).waitFor();await p.getByText(/资料关联引用无法定位/).waitFor();
await p.locator('#merge').selectOption(id);await p.getByRole('button',{name:'确认导入'}).click();
await p.getByText('已保存作文档案',{exact:true}).waitFor();
const post=await db();assert.deepEqual(post.notes,old.notes);assert.equal(post.essays.length,2);assert.equal(post.essays.find(e=>e.id===id).review.original.text,review.original.text);assert.equal(post.essays.find(e=>e.id===id).imports.at(-1).corpus_matches.length,6);
await p.locator('.corpus-panel').getByText('EXTERNAL_65',{exact:true}).waitFor();const external65=p.locator('.corpus-panel .change').filter({hasText:'EXTERNAL_65'});assert.equal(await external65.getByRole('button',{name:'确认独立正确运用'}).count(),0);assert.equal(await external65.getByRole('button',{name:'采纳改写'}).count(),0);
await p.getByRole('button',{name:'知识关联',exact:true}).click();await p.locator('.knowledge-study').waitFor();
await p.getByRole('button',{name:'Band 6.5',exact:true}).click();await p.getByRole('heading',{name:'目标 Band 6.5',exact:true}).waitFor();
await p.locator('.work-match').filter({hasText:'fell sharply'}).filter({hasText:'外部 AI 匹配'}).click();
await p.locator('.work-context').getByText('EXTERNAL_65',{exact:true}).waitFor();
await p.getByRole('button',{name:'Band 7.0',exact:true}).click();await p.getByRole('heading',{name:'目标 Band 7.0',exact:true}).waitFor();await p.locator('.work-match').filter({hasText:'fell by'}).filter({hasText:'外部 AI 匹配'}).click();await p.locator('.work-context').getByText('EXTERNAL_70',{exact:true}).waitFor();
assert.equal(await p.locator('.work-match').filter({hasText:'NONEXISTENT_TEXT'}).count(),0);
console.log('PASS V1.4.4: full context export, strict new JSON validation, legacy original and exact external 6.5/7.0 evidence, invalid version/ID/quote warnings, non-independent target evidence, merge preservation.');


console.log('PASS V1.4.1: two corresponding panels, 6.5/7 switch, status and view persistence, notebook tabs, recall draft, statistics and responsive layout.');
assert.equal(errors.length,0);
console.log('PASS Chromium: three versions, linked knowledge and reverse navigation, hide/show, external ID alias, cross-page select.');
console.log('PASS Chromium: modal cancel/X/Escape, direct page jump, single/batch/category/source/all delete, double confirmation/cancel, restore, PDF/essay/note preservation, persistence and candidate index.');
console.log('PASS Chromium: invalid file, cancel, replacement 407 to 156, priority/filter/detail/collapse/mobile, PDF links, old library archived, essay and note identity preserved, reload persistence.');
}finally{await browser.close()}
