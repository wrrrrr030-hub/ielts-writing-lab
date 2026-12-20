import {TEST_BASE} from '../scripts/test-base.mjs';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {normalizeReview,collectImportErrors} from '../src/site/import-compat.js';
const schema=JSON.parse(await readFile('resources/schemas/schema.json','utf8')),canonical=JSON.parse(await readFile('resources/examples/demo-review.json','utf8'));
assert.deepEqual(normalizeReview(canonical).review,canonical);
const alternate=structuredClone(canonical);
alternate.question.data=[{country:'Synthetic A',values:{'2000':10,'2010':25.5},unit:'%',status:'clear'},{country:'Synthetic B',item:'Synthetic B',values:{'2000':0,'2010':null},unit:'%',status:'clear'}];
alternate.question.images=[{filename:'synthetic.png',mime_type:'image/png',data_url:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4//8/AAX+Av4N70a4AAAAAElFTkSuQmCC'}];
for(const v of [alternate.original,...alternate.revisions]){
 const a=v.assessment;v.word_count=a.word_count;delete a.word_count;Object.assign(a,a.criteria);delete a.criteria;
 a.limitations='Synthetic limitation';for(const k of ['TA','CC','LR','GRA']){a[k].next_gap='Synthetic gap';a[k].priority='Synthetic priority'}
 if(v!==alternate.original)v.structural_reason='Synthetic structural explanation';
}
alternate.checks=[{category:'Synthetic check',status:'pass',reason:'Synthetic reason'}];
alternate.knowledge_points=alternate.knowledge_points.map(k=>{const {kind,category,title,original_example,revised_example,...rest}=k;return {...rest,examples:[{en:'Synthetic example',zh:'匿名例句'}]}});
alternate.review_summary='Synthetic summary text';
const normalized=normalizeReview(alternate).review;
assert.equal(collectImportErrors(schema,normalized).length,0);
assert.equal(normalized.question.data[2].value,0);
assert.equal(normalized.question.data[3].value,null);
assert.equal(normalized.question.data[3].status,'uncertain');
assert.equal(normalized.checks[0].status,'correct');
assert.equal(normalized.original.text,canonical.original.text);
const conflict=structuredClone(alternate);conflict.question.data[1].item='Conflicting item';assert.ok(collectImportErrors(schema,normalizeReview(conflict).review).length);
const invalid=structuredClone(alternate);invalid.analysis.opening=42;invalid.essay.title=25;const errs=collectImportErrors(schema,normalizeReview(invalid).review);assert.ok(errs.some(x=>x.includes('analysis.opening'))&&errs.some(x=>x.includes('essay.title')));
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']}),context=await browser.newContext({viewport:{width:1440,height:900}}),p=await context.newPage(),pageErrors=[];p.on('pageerror',e=>pageErrors.push(e.message));
const file=(name,obj)=>({name,mimeType:'application/json',buffer:Buffer.from(JSON.stringify(obj))});
const db=()=>p.evaluate(()=>new Promise((resolve,reject)=>{const r=indexedDB.open('ielts-writing-lab-v12',1);r.onsuccess=()=>{const d=r.result,q=d.transaction('workspace').objectStore('workspace').get('state');q.onsuccess=()=>{const state=q.result;for(const e of state.essays)for(const a of e.assets)a.blob={type:a.blob.type,size:a.blob.size};d.close();resolve(state)};q.onerror=()=>reject(q.error)};r.onerror=()=>reject(r.error)}));
try{
 await p.goto(TEST_BASE);await p.locator('main h1').waitFor();
 await p.getByRole('button',{name:'＋ 导入作文',exact:true}).click();
 await p.locator('#files').setInputFiles(file('bad.json',invalid));await p.getByText(/读取失败.*analysis.opening/s).waitFor();assert.match(await p.locator('#preview').textContent(),/essay.title/);
 for(const [index,d] of [alternate,{...alternate,question:{...alternate.question,data:alternate.question.data.map(x=>({...x,item:x.country}))}}].entries()){
  await p.locator('#files').setInputFiles(file('alternate-'+index+'.json',d));await p.getByRole('heading',{name:'导入预览'}).waitFor();assert.match(await p.locator('#preview').textContent(),/图片 1 张 · 4 项数据/);assert.equal(await p.locator('.import-thumbs img').count(),1);
  await p.getByRole('button',{name:'确认导入',exact:true}).click();await p.getByText('已保存作文档案',{exact:true}).waitFor();
  const state=await db();assert.equal(state.essays.length,index+1);const e=state.essays.at(-1);assert.deepEqual(e.review.original,normalized.original);assert.deepEqual(e.review.question.data,normalized.question.data);assert.deepEqual(e.review.revisions,normalized.revisions);assert.equal(e.assets.length,1);assert.equal(e.assets[0].blob.type,'image/png');assert.ok(e.assets[0].blob.size>0);assert.equal(e.candidates.length,normalized.knowledge_points.length);
  if(index===0){await p.getByRole('button',{name:'评分报告',exact:true}).click();await p.getByText('Synthetic limitation',{exact:false}).first().waitFor();await p.getByRole('button',{name:'审题思路',exact:true}).click();await p.getByRole('button',{name:'＋ 导入作文',exact:true}).click()}
 }
 await p.reload();await p.locator('main h1').waitFor();assert.equal((await db()).essays.length,2);assert.equal(pageErrors.length,0,pageErrors.join('\n'));
 console.log('PASS V1.4.5.1: both alternate shapes, complete schema validation, multi-error feedback, image decode, preview, save, report, two independent essays and reload.');
}finally{await browser.close()}
