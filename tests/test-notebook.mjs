import {TEST_BASE} from '../scripts/test-base.mjs';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {randomUUID as uid} from 'node:crypto';
import {suggestPurpose,duplicateKey,setMastery} from '../src/site/notebook.js';
assert.equal(suggestPurpose({category:'比较与排名'}),'comparison');
assert.equal(suggestPurpose({quote:'a neutral item'}),null);
assert.equal(duplicateKey(' Rose. '),duplicateKey('rose'));
const record={quote:'original',color:'yellow'};setMastery(record,'稳定掌握','2026-12-19');assert.equal(record.due,'2027-01-18');assert.equal(record.quote,'original');
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
const c=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true}),p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
const review=JSON.parse(await readFile('resources/examples/demo-review.json','utf8')),essayId=uid(),knowledgeId=uid(),linkId=uid(),noteId=uid(),versions=review.revisions.map(v=>({...v,localId:uid()}));
const quote=review.original.text.slice(0,12);
const n={id:noteId,essayId,versionLocal:'original',kind:'expression',title:'Original annotation',category:'趋势',rule:'Private test meaning',quote,start:0,end:12,color:'yellow',mastery:'已收藏'};
const old={format:'writing-lab-workspace-1',essays:[{id:essayId,review,versions,assets:[],status:'pending',position:'compare',goals:[],data:review.question.data,candidates:[],decisions:{},trash:false}],notes:[n,...Array.from({length:25},(_,i)=>({...n,id:uid(),quote:'Unique sample '+i,rule:'Synthetic note '+i}))],resources:[],knowledge:[{id:knowledgeId,title:'Trend example',text:quote,kind:'核心词汇',meaning:'Library test meaning',condition:'Dynamic',forms:[],logic:[],parts:[],keywords:[],functions:['上升'],sources:[{title:'Synthetic source',page:1}]}],knowledgeLinks:[{id:linkId,knowledgeId,saved:true,mastery:'已收藏',memo:'Local note'}],settings:{font:17,intervals:[1,3,7]},last:null};
const db=()=>p.evaluate(()=>new Promise((res,rej)=>{let r=indexedDB.open('ielts-writing-lab-v12',1);r.onsuccess=()=>{let d=r.result,q=d.transaction('workspace').objectStore('workspace').get('state');q.onsuccess=()=>{d.close();res(q.result)};q.onerror=()=>rej(q.error)};r.onerror=()=>rej(r.error)}));
const seed=s=>p.evaluate(s=>new Promise((res,rej)=>{let r=indexedDB.open('ielts-writing-lab-v12',1);r.onsuccess=()=>{let d=r.result,t=d.transaction('workspace','readwrite');t.objectStore('workspace').put(s,'state');t.oncomplete=()=>{d.close();res()};t.onerror=()=>rej(t.error)}}),s);
const btn=name=>p.getByRole('button',{name,exact:true});const nav=()=>p.locator('nav [data-page=notes]').click();
try {
 await p.goto(TEST_BASE);await p.locator('main h1').waitFor();await seed(old);await p.reload();await p.locator('main h1').waitFor();await nav();
 assert.equal(await p.locator('.nb-row').count(),24);
 await btn('筛选').click();await btn('重复待核对').click();await p.waitForFunction(()=>document.querySelectorAll('.nb-row').length===2,undefined,{timeout:5000}).catch(async e=>{console.log('Notebook debug',await p.locator('#toast').textContent(),await p.locator('.nb-row').count());throw e});
 await btn('遮挡释义').click();await p.getByRole('button',{name:'显示本条释义'}).first().waitFor();assert.equal(await p.locator('.nb-explanation').filter({hasText:'Private test meaning'}).count(),0);
 await p.locator('.nb-row').first().getByRole('button').click();await btn('显示本条释义').click();await p.locator('.nb-explanation').filter({hasText:'Private test meaning'}).first().waitFor();assert.equal(await p.locator('.nb-explanation').filter({hasText:'Private test meaning'}).count(),1);
 await btn('显示释义').click();await btn('重置筛选').click();await btn('管理笔记').click();await btn('全选筛选结果').click();await btn('批量整理').click();await p.locator('#nb-batch-form [name=purpose]').selectOption('suggest');await p.locator('#nb-batch-form [name=mastery]').selectOption('已理解');await btn('确认整理').click();await p.locator('dialog').waitFor({state:'hidden'});await p.waitForFunction(()=>document.querySelector('#save-status')?.textContent.includes('已保存'));let s=await db();assert(s.notes.every(x=>x.purpose==='trend'&&x.mastery==='已理解'));assert.equal(s.knowledgeLinks[0].purpose,'trend');assert.equal(s.notes[0].quote,n.quote);assert.equal(s.notes[0].start,n.start);assert.equal(s.notes[0].color,n.color);assert.equal(s.essays[0].review.original.text,review.original.text);
 await p.reload();await p.locator('main h1').waitFor();await nav();await btn('筛选').click();await p.locator('#nb-purpose').selectOption('trend');await p.locator('#nb-mastery').selectOption('已理解');await p.waitForFunction(()=>document.querySelectorAll('.nb-row').length===24);assert.equal(await p.locator('.nb-row').count(),24);await btn('资料库收藏').click();await p.waitForFunction(()=>document.querySelectorAll('.nb-row').length===1);assert.equal(await p.locator('.nb-row').count(),1);await btn('加入今日回顾').click();await p.getByText('资料库主动回忆',{exact:true}).waitFor();await btn('查看答案').click();await btn('能回忆').click();await p.waitForFunction(()=>document.querySelector('#save-status')?.textContent.includes('已保存'));assert.equal((await db()).knowledgeLinks[0].mastery,'能回忆');
 await nav();await btn('重置筛选').click();await btn('作文笔记').click();await btn('重复待核对').click();await btn('查看来源 ↗').click();await p.locator('.essaytext[data-version=original]').waitFor();await btn('返回知识笔记本').click();await p.locator('.nb-row').first().waitFor();assert.equal(await p.locator('#nb-purpose').inputValue(),'all');await btn('仅重复 · 开').click();await btn('重置筛选').click();
 await btn('筛选').click();
 await p.locator('#search').fill('Synthetic source');assert.equal(await p.locator('.nb-row').count(),1);
 await p.locator('#search').fill('');assert.equal(await p.locator('.nb-row').count(),24);
 await p.locator('.nb-row').nth(1).getByRole('button').click();
 assert.equal(await p.locator('.nb-row.selected').count(),1);
 assert.equal(await p.locator('.nb-expression').innerText(),await p.locator('.nb-row.selected button').innerText());
 await p.locator('.nb-scroll-list').evaluate(el=>el.scrollTop=el.scrollHeight);const scroll=await p.locator('.nb-scroll-list').evaluate(el=>el.scrollTop);assert(scroll>0);
 await p.locator('.nb-row').last().getByRole('button').click();assert.equal(await p.locator('.nb-scroll-list').evaluate(el=>el.scrollTop),scroll);
 await p.locator('.nb-scroll-list').evaluate(el=>el.scrollTop=0);
 await p.locator('.nb-row').first().getByRole('button').click();
 // Visual fixture based on the reference layout, not the user's browser data.
 const visual=structuredClone(old);visual.notes=[];visual.knowledge=[];visual.knowledgeLinks=[];
 for(const [text,kind,meaning,condition,example,purpose,mastery] of [
 ['initial','单词','最初的；初始的','initial figure / initial stage','The initial figure stood at 5,000.','other','已收藏'],
 ['account for','固定搭配','占……比例','account for + percentage','Coal accounted for 56% of electricity production.','number','已理解'],
 ['whereas another region did not use this energy source.','句型','而另一个地区并未使用这种能源。','A ..., whereas B ...','One region relied heavily on coal, whereas another region did not use this energy source.','comparison','已收藏'],
 ['remain relatively stable','短语','保持相对稳定','remain stable at + 数值','The number remained relatively stable.','trend','稳定掌握']
 ]){const id=uid();visual.knowledge.push({id,title:text,text,kind,meaning,condition,examples:[example],forms:[],logic:[],parts:[],keywords:[],functions:[],sources:[{title:'Synthetic writing example',page:1}]});visual.knowledgeLinks.push({id:uid(),knowledgeId:id,saved:true,purpose,mastery})}
 await seed(visual);await p.reload();await p.locator('main h1').waitFor();await nav();await p.locator('.nb-row').nth(2).getByRole('button').click();
 await p.screenshot({path:'notebook-151-light.png'});
 await btn('深色模式').click();await p.screenshot({path:'notebook-151-dark.png'});
 await p.setViewportSize({width:390,height:844});await btn('返回列表').click();
 assert(await p.locator('.nb-list-pane').isVisible());assert(!(await p.locator('.nb-detail-pane').isVisible()));
 await p.locator('.nb-row').first().getByRole('button').click();assert(await p.locator('.nb-detail-pane').isVisible());assert(!(await p.locator('.nb-list-pane').isVisible()));
 assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await p.screenshot({path:'notebook-151-mobile.png',fullPage:true});await btn('返回列表').click();assert(await p.locator('.nb-list-pane').isVisible());
 assert.deepEqual(errors,[]);console.log('PASS notebook: legacy data, mixed-source duplicate flag, hidden/revealed meaning, 27-record cross-page batch, classification, mastery/due, review rating, source return and reload.');
}finally{await browser.close()}
