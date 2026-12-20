import {TEST_BASE} from '../scripts/test-base.mjs';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import {unzip} from '../src/site/core.js';
import {planText,validateReviewPayload,makePersonalVersion,savePlan} from '../src/site/iteration.js';
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
const context=await browser.newContext({acceptDownloads:true,viewport:{width:1440,height:900}}),p=await context.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());
const review=JSON.parse(await readFile('resources/examples/demo-review.json','utf8')),essayId=randomUUID(),knowledgeId=randomUUID(),noteId=randomUUID();
const old={format:'writing-lab-workspace-1',essays:[{id:essayId,review,versions:review.revisions.map(v=>({...v,localId:randomUUID()})),assets:[],status:'pending',position:'compare',goals:[],data:review.question.data,candidates:[],decisions:{},personalPlan:'Legacy draft',trash:false}],notes:[{id:noteId,essayId,versionLocal:'original',kind:'expression',title:'Existing note',category:'LR',rule:'Keep this exact note',quote:review.original.text.slice(0,12),start:0,end:12,color:'yellow',mastery:'已收藏'}],resources:[],knowledge:[{id:knowledgeId,title:'Rise',text:'rose',kind:'核心词汇',meaning:'上涨',condition:'动态变化',forms:[],logic:[],parts:[],keywords:[],functions:['上升'],sources:[{title:'Synthetic source',page:1}]}],knowledgeLinks:[],settings:{font:17,intervals:[1,3,7]},last:null};
const db=()=>p.evaluate(()=>new Promise((res,rej)=>{let r=indexedDB.open('ielts-writing-lab-v12',1);r.onsuccess=()=>{let d=r.result,q=d.transaction('workspace').objectStore('workspace').get('state');q.onsuccess=()=>{d.close();res(q.result)};q.onerror=()=>rej(q.error)};r.onerror=()=>rej(r.error)}));
const seed=s=>p.evaluate(s=>new Promise((res,rej)=>{let r=indexedDB.open('ielts-writing-lab-v12',1);r.onsuccess=()=>{let d=r.result,t=d.transaction('workspace','readwrite');t.objectStore('workspace').put(s,'state');t.oncomplete=()=>{d.close();res()};t.onerror=()=>rej(t.error)}}),s);
const btn=(name)=>p.getByRole('button',{name,exact:true});
const getRecord=async()=>(await db()).essays.find(x=>x.id===essayId);
const open=async()=>{await p.locator('nav [data-page="archive"]').click();await p.locator('.essay-row-copy').first().click();};
const screenshot=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4//8/AAX+Av4N70a4AAAAAElFTkSuQmCC','base64');
const selection=async(version,quote)=>{
 await p.evaluate(({version,quote})=>{const el=[...document.querySelectorAll('.essaytext[data-version]')].find(x=>x.dataset.version===version),offset=el.textContent.indexOf(quote),walker=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);let n,pos=0,start,end;while(n=walker.nextNode()){if(!start&&offset<pos+n.length)start=[n,offset-pos];if(offset+quote.length<=pos+n.length){end=[n,offset+quote.length-pos];break}pos+=n.length}const r=document.createRange();r.setStart(...start);r.setEnd(...end);const s=getSelection();s.removeAllRanges();s.addRange(r)},{version,quote});
 await p.locator('#selection-menu').waitFor();
};
try{
 await p.goto(TEST_BASE);await p.locator('main h1').waitFor();await seed(old);await p.reload();await p.locator('main h1').waitFor();await open();
 await btn('审题思路').click();assert.equal(await p.locator('#plan').inputValue(),'Legacy draft');
 await p.locator('#plan').fill('First plan: rising trend');await p.locator('.plan-structured summary').click();await p.locator('[data-plan-field=overview]').fill('A and B rise; A highest.');await p.locator('#plan-upload').setInputFiles({name:'plan.png',mimeType:'image/png',buffer:screenshot});await p.getByText('截图已加入构思草稿',{exact:true}).waitFor();
 await p.reload();await p.locator('main h1').waitFor();await open();await btn('审题思路').click();assert.equal(await p.locator('#plan').inputValue(),'First plan: rising trend');assert.equal(await p.locator('.plan-images img').count(),1);
 await btn('保存为新构思').click();await p.getByText('新构思已保存',{exact:true}).waitFor();let e=await getRecord(),first=e.plans[0];assert.equal(first.text,'First plan: rising trend');assert.equal(first.parts.overview,'A and B rise; A highest.');assert.equal(first.assets.length,1);assert.equal(e.personalPlan,'Legacy draft');
 await p.locator('#plan').fill('Second plan without screenshot');await btn('保存为新构思').click();await p.waitForFunction(()=>document.querySelectorAll('.plan-record').length===2);e=await getRecord();assert.equal(e.plans.length,2);assert.equal(e.plans[0].text,first.text);const second=e.plans[1];
 const row=p.locator('#plan-'+second.id);await row.getByRole('button',{name:'据此添加修改稿'}).click();
 const text='The figure rose from 10 to 20.\n\nIt increasd steadily.\n\nThe second group remained stable.\n\nThe first group was higher.';
 await p.locator('#personal-version-form [name=title]').fill('Self revision A');await p.locator('#personal-version-file').setInputFiles({name:'own.txt',mimeType:'text/plain',buffer:Buffer.from(text)});await p.getByText('已读取全文，请确认后保存',{exact:true}).waitFor();
 assert.equal(await p.locator('#personal-version-form [name=plan]').inputValue(),essayId+'/'+second.id);
 await btn('保存新版本').click();await p.getByText('修改稿已保存 · 原文不变',{exact:true}).waitFor();e=await getRecord();const v=e.versions.at(-1);
 assert.equal(v.kind,'personal');assert.equal(v.title,'Self revision A');assert.equal(v.text,text);assert.equal(v.target_band,undefined);assert.equal(v.planRef.planId,second.id);assert.equal(v.assessment.overall,null);assert.equal(e.review.original.text,review.original.text);
 assert.equal(await p.locator('.essaytext[data-version="'+v.localId+'"]').textContent(),text);await p.screenshot({path:'iteration-compare.png'});
 const editDraft=async body=>{
  await p.locator('[data-mode=edit][data-version="'+v.localId+'"]').click();
  await p.locator('#draft-body').fill(body);await p.locator('#draft-commit').click();
  await p.locator('dialog').waitFor({state:'hidden'});
 };
 await editDraft(text.replace('increasd','increased'));
 assert.equal((await getRecord()).versions.at(-1).text,text.replace('increasd','increased'));
 await editDraft(text);
 await p.locator('[data-action=planLink][data-version=original]').click();await p.locator('#plan-link-form [name=plan]').selectOption(essayId+'/'+first.id);await btn('保存关联').click();await p.locator('dialog').waitFor({state:'hidden'});assert.equal((await getRecord()).originalPlanRef.planId,first.id);

 await selection(v.localId,'figure rose');await btn('仅高亮').click();await p.getByText('已高亮，不新增收藏',{exact:true}).waitFor();let s=await db();assert.ok(s.notes.find(n=>n.versionLocal===v.localId&&n.highlightOnly));
 await editDraft(text+' More evidence.');
 const savedCopy=(await getRecord()).versions.at(-1);
 assert.notEqual(savedCopy.localId,v.localId);
 const removeDraft=()=>p.locator('[data-mode=remove][data-version="'+savedCopy.localId+'"]').click();
 await removeDraft();await btn('取消').click();assert.equal((await getRecord()).versions.at(-1).localId,savedCopy.localId);
 await removeDraft();await btn('确认删除此稿').click();await p.locator('dialog').waitFor({state:'hidden'});
 assert.equal((await getRecord()).versions.at(-1).localId,v.localId);
 assert.ok((await db()).notes.some(n=>n.versionLocal===v.localId));
 await selection(v.localId,'second group');await btn('＋ 笔记').click();await p.locator('#noteform textarea').fill('Personal note');await btn('保存笔记').click();await p.getByText('笔记已保存并收藏',{exact:true}).waitFor();s=await db();assert.ok(s.notes.some(n=>n.versionLocal===v.localId&&n.rule==='Personal note'&&!n.highlightOnly));
 await selection(v.localId,'second group');await btn('关联资料').click();await p.locator('#manual-link-search').fill('Rise');await p.locator('.manual-link-result').first().click();await p.getByText('已建立个人知识关联',{exact:true}).waitFor();assert.equal((await getRecord()).manualKnowledge[0].knowledgeId,knowledgeId);
 await btn('知识关联').click();await p.locator('#work-version').selectOption(v.localId);await p.waitForFunction(t=>document.querySelector('.work-reading .essaytext')?.textContent===t,text);assert.equal(await p.locator('.work-reading .essaytext').textContent(),text);await p.locator('.work-match').filter({hasText:'second group'}).first().click();await p.getByText('个人手动关联',{exact:false}).first().waitFor();await btn('不适用此关联').click();await p.getByText('已隐藏这处关联',{exact:true}).waitFor();assert.ok((await getRecord()).rejectedKnowledge.length);await btn('恢复隐藏关联').click();await p.locator('.work-match').filter({hasText:'second group'}).first().waitFor();
 await btn('版本对比').click();await p.getByRole('button',{name:'选择左右对比版本'}).click();await p.locator('#pair-picker-form [name=left]').selectOption(e.versions[0].localId);await p.locator('#pair-picker-form [name=right]').selectOption(v.localId);await btn('开始对比').click();await p.waitForFunction(id=>document.querySelector('.essaytext[data-version]')?.dataset.version===id,e.versions[0].localId);await btn('交换左右').click();await p.waitForFunction(id=>document.querySelector('.essaytext[data-version]')?.dataset.version===id,v.localId);
 await p.locator('.version-more summary').click();await btn('导入诊断 JSON').click();
 let payload={format:'writing-lab-iteration-1',type:'version_review',essay_id:essayId,target_id:v.localId,source_text:text,feedback:[{role:'overview',comment:'Synthetic targeted feedback'}],knowledge:[{knowledge_id:knowledgeId,quote:'rose',occurrence:1,reason:'Related trend'}],spelling:[{wrong:'increasd',correct:'increased',occurrence:1,reason:'Missing e'}]};
 await p.locator('#iteration-review-file').setInputFiles({name:'wrong.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...payload,source_text:'Wrong source'}))});await p.getByText('原文快照不一致，不能应用该诊断',{exact:true}).waitFor();assert.equal((await getRecord()).iterationReviews,undefined);
 await p.locator('#iteration-review-file').setInputFiles({name:'good.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(payload))});await btn('确认添加诊断').click();await p.getByText('诊断已追加，原始内容未修改',{exact:true}).waitFor();e=await getRecord();assert.equal(e.iterationReviews.length,1);assert.equal(e.versions.at(-1).text,text);await p.locator('.essaytext [data-spell]').filter({hasText:'increasd'}).first().waitFor();
 await p.locator('nav [data-page=spelling]').click();await p.getByRole('heading',{name:'increased',exact:true}).waitFor();await p.locator('.spelling-card').filter({has:p.getByRole('heading',{name:'increased',exact:true})}).locator('summary').click();await btn('定位修改稿').click();await p.locator('.essaytext[data-version="'+v.localId+'"]').waitFor();
 await btn('审题思路').click();await p.locator('#plan-history summary').first().click();const row2=p.locator('#plan-'+second.id);if(!await row2.evaluate(el=>el.open))await row2.locator('summary').first().click();await row2.getByRole('button',{name:'对照构思 / 作文'}).click();await p.locator('#plan-compare-form [name=other]').selectOption('essay:'+v.localId);await btn('查看对照').click();await p.locator('.plan-compare-grid').first().waitFor();await p.locator('dialog').getByRole('button',{name:'关闭',exact:true}).click();
 // Source plan and version diagnostics are independently stored; no automatic assessment.
 await row2.locator('.version-more summary').click();const exportEvent=p.waitForEvent('download');await row2.getByRole('button',{name:'导出 AI 诊断材料'}).click();const exportFile=await (await exportEvent).path(),exportBytes=await readFile(exportFile),exportZip=await unzip(exportBytes.buffer.slice(exportBytes.byteOffset,exportBytes.byteOffset+exportBytes.byteLength));assert.equal(JSON.parse(new TextDecoder().decode(exportZip.get('context.json'))).target_id,second.id);await row2.getByRole('button',{name:'导入诊断 JSON'}).click();payload={format:'writing-lab-iteration-1',type:'plan_review',essay_id:essayId,target_id:second.id,source_text:planText(second),feedback:[{role:'body1',comment:'Group by direction'}],transcript:''};
 await p.locator('#iteration-review-file').setInputFiles({name:'plan-diagnosis.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(payload))});await btn('确认添加诊断').click();await p.locator('dialog').waitFor({state:'hidden'});assert.equal((await getRecord()).iterationReviews.length,2);
 await p.locator('#plan-upload').setInputFiles({name:'screenshot-only.png',mimeType:'image/png',buffer:screenshot});await p.getByText('截图已加入构思草稿',{exact:true}).waitFor();await btn('保存为新构思').click();await p.waitForFunction(()=>document.querySelectorAll('.plan-record').length===3);e=await getRecord();assert.equal(e.plans[2].text,'');assert.equal(e.plans[2].assets.length,1);assert.equal(e.plans[0].text,first.text);
 // Removing a saved screenshot affects only its visibility. Original plan, links, and backup bytes remain intact.
 const history=p.locator('#plan-history');if(!await history.evaluate(x=>x.open))await history.locator('summary').first().click();
 const firstRow=p.locator('#plan-'+first.id);if(!await firstRow.evaluate(x=>x.open))await firstRow.locator('summary').first().click();
 await firstRow.getByRole('button',{name:'移除截图 plan.png'}).click();await p.getByText('截图已移除，可在已移除截图中恢复；构思和作文关联不变',{exact:true}).waitFor();
 assert.equal(await firstRow.locator('img').count(),0);assert.equal(await firstRow.getByRole('button',{name:'恢复截图 plan.png'}).count(),1);
 e=await getRecord();assert.equal(e.plans[0].text,first.text);assert.equal(e.originalPlanRef.planId,first.id);assert.ok(e.plans[0].assets[0].removedAt);
 assert.equal(e.versions.at(-1).text,text);assert.equal(e.versions.at(-1).planRef.planId,second.id);
 await firstRow.getByRole('button',{name:'基于此构思继续修改'}).click();await p.waitForFunction(()=>document.querySelector('#plan').value==='First plan: rising trend');assert.equal(await p.locator('.personal-plan > .plan-images img').count(),0);
 if(!await history.evaluate(x=>x.open))await history.locator('summary').first().click();
 if(!await firstRow.evaluate(x=>x.open))await firstRow.locator('summary').first().click();
 await firstRow.locator('.version-more summary').click();const removedExport=p.waitForEvent('download');await firstRow.getByRole('button',{name:'导出 AI 诊断材料'}).click();const removedBytes=await readFile(await (await removedExport).path()),removedZip=await unzip(removedBytes.buffer.slice(removedBytes.byteOffset,removedBytes.byteOffset+removedBytes.byteLength));assert.ok(![...removedZip.keys()].some(k=>k.startsWith('plan-')));
  await p.setViewportSize({width:390,height:844});await p.evaluate(()=>window.scrollTo(0,0));await p.screenshot({path:'iteration-mobile.png'});assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2));await p.setViewportSize({width:1440,height:900});await p.evaluate(()=>window.scrollTo(0,0));await p.screenshot({path:'iteration-plans.png'});
 await p.locator('nav [data-page=notes]').click();await btn('筛选').click();await btn('待整理').click();await p.getByText('Personal note',{exact:true}).waitFor();await btn('管理笔记').click();await btn('全选筛选结果').click();await btn('批量分类').click();await p.locator('#note-batch-form [name=category]').fill('比较与排名');await p.getByRole('button',{name:'应用到 1 条笔记',exact:true}).click();await p.locator('dialog').waitFor({state:'hidden'});assert.equal((await db()).notes.find(n=>n.rule==='Personal note').category,'比较与排名');await btn('作文笔记').click();await p.locator('#search').fill('Personal note');await btn('查看来源 ↗').click();await p.locator('.essaytext[data-version=\"'+v.localId+'\"]').waitFor();await btn('返回知识笔记本').click();
 // Full ZIP must contain screenshot bytes; restore into a new browser context.
 await p.locator('.topright [data-page=settings]').click();const pending=p.waitForEvent('download');await btn('导出 ZIP').click();const file=await (await pending).path(),bytes=await readFile(file),z=await unzip(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength));assert.deepEqual(Buffer.from(z.get('asset-'+first.assets[0].id+'.bin')),screenshot);
 const fresh=await browser.newContext();const q=await fresh.newPage();await q.goto(TEST_BASE);await q.locator('main h1').waitFor();await q.locator('.topright [data-page=settings]').click();await q.locator('#restore').setInputFiles({name:'backup.zip',mimeType:'application/zip',buffer:bytes});await q.getByRole('button',{name:'合并（保留已有记录）',exact:true}).click();await q.getByText('恢复完成',{exact:true}).waitFor();await q.locator('nav [data-page=archive]').click();await q.locator('.essay-row-copy').first().click();await q.getByRole('button',{name:'审题思路',exact:true}).click();await q.locator('#plan-history summary').first().click();await q.locator('#plan-'+first.id+' > summary').click();assert.equal(await q.locator('#plan-'+first.id+' img').count(),0);await q.locator('#plan-'+first.id+' .plan-image-trash summary').click();await q.getByRole('button',{name:'恢复截图 plan.png'}).click();await q.getByText('截图已恢复',{exact:true}).waitFor();assert.equal(await q.locator('#plan-'+first.id+' img').count(),1);await fresh.close();
 s=await db();assert.deepEqual(s.essays[0].review,old.essays[0].review);assert.deepEqual(s.notes.find(n=>n.id===noteId),old.notes[0]);assert.equal(s.essays[0].versions.length,old.essays[0].versions.length+1);assert.equal(s.knowledge.length,1);assert.equal(errors.length,0,errors.join('\n'));
 console.log('PASS V1.4.5: legacy draft + autosave + screenshot, immutable planning / personal revisions, explicit plan links, arbitrary pair & swap, highlight-only and notes, manual link reject/restore, exact review import and stale rejection, spelling source, plan/essay comparison, mobile and full ZIP restore.');
 // Four actual paragraph roles, synthetic chart and anchored evidence in an isolated workspace.
 await p.setViewportSize({width:1366,height:920});
 const demo=structuredClone(old);demo.notes=[];const entry=demo.essays[0];
 for(const item of [entry.review.original,...entry.versions]){
  const paras=['The chart shows participation.','Overall, participation '+(item.target_band?'fell':'droped')+' over time.',item.text,'In contrast, the second group rose.'];
  item.text=paras.join('\n\n');item.paragraphs=paras.map((text,i)=>({text,id:['intro','ov','p0','end'][i],role:['intro','overview','body1','body2'][i]}));
 }
 entry.review.revisions=entry.versions.map(({localId,...v})=>v);
 entry.review.original.assessment.criteria.LR={band:5.5,evidence:['participation droped'],strengths:['Specific examples'],priority:['Spelling'],next_gap:[]};
 await seed(demo);
 await p.evaluate(async()=>{
  const c=document.createElement('canvas');c.width=500;c.height=300;
  const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,500,300);g.fillStyle='#325f50';g.fillRect(50,60,100,190);g.fillRect(200,190,100,60);g.fillText('1997',50,270);g.fillText('2007',200,270);
  const blob=await new Promise(r=>c.toBlob(r));
  await new Promise((resolve,reject)=>{const o=indexedDB.open('ielts-writing-lab-v12',1);o.onsuccess=()=>{const db=o.result,t=db.transaction('workspace','readwrite'),st=t.objectStore('workspace'),q=st.get('state');q.onsuccess=()=>{const s=q.result;s.essays[0].assets=[{name:'question.png',id:'chart',blob}];st.put(s,'state')};t.oncomplete=()=>{db.close();resolve()};t.onerror=()=>reject(t.error)}});
 });
 await p.reload();await p.locator('main h1').waitFor();await open();p.setDefaultTimeout(6500);
 const rwClick=key=>p.locator('[data-rw="'+key+'"]').first().click();
 await rwClick('pin');await p.locator('.rw-float img').evaluate(img=>img.decode());await rwClick('in');
 assert.match(await p.locator('.rw-stage img').getAttribute('style'),/scale\(1.3\)/);
 await rwClick('closePin');await btn('Overview').click();await rwClick('read');
 assert.equal(await p.locator('.rw-solo [data-part=body1]:visible').count(),0);
 await p.locator('[data-pair=o65]').click();await p.locator('.rw-solo').waitFor();
 await p.locator('.rw-solo [data-part=overview]:visible').nth(1).waitFor();
 assert.ok(await p.locator('.rw-solo [data-part=overview]:visible').count()>1);
 await rwClick('all');await selection('original','participation droped');await rwClick('color');await rwClick('undo');
 assert.equal(await p.locator('.my-highlight').count(),0);
 await selection('original','droped');await rwClick('more');await rwClick('word');
 await p.locator('#rw-correct').fill('dropped');await rwClick('wordSave');
 await p.locator('[data-spell]').filter({hasText:'droped'}).first().waitFor();
 await p.locator('.display-menu summary').click();await p.locator('[data-pref=theme]').selectOption('dark');
 assert.ok(await p.locator('body.rw-dark').count());await p.locator('.display-menu summary').click();
 await btn('评分报告').click();await rwClick('criterion');await btn('定位证据').click();
 await p.locator('.essaytext .focus-change').first().waitFor();
 assert.equal((await getRecord()).review.original.text,entry.review.original.text);
 assert.deepEqual(errors,[]);console.log('PASS: chart, four roles, pair retention, undo, manual spelling, dark mode, score evidence');
}finally{await browser.close()}
