import {TEST_BASE} from '../scripts/test-base.mjs';
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
const browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{}),args:['--no-sandbox']});
const context=await browser.newContext({viewport:{width:1440,height:900},acceptDownloads:true});
const p=await context.newPage();let errors=[];p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(10000);
const data={format:'writing-lab-corpus-1',items:[{id:'recovery',title:'先降后升',text:'A fell to X before recovering to Y.',meaning:'先降后升',condition:'至少三个时间点',forms:['line','table'],logic:['dynamic'],parts:['body1'],functions:['先降后升'],priority:'必背'},{id:'share',title:'占比',text:'A accounted for X% of the total.',meaning:'占比',condition:'同分母',forms:['pie'],logic:['static'],parts:['body1'],functions:['占比'],priority:'必背'},{id:'bad',title:'污染',text:'中文碎片'}]};
const getState=()=>p.evaluate(()=>new Promise((resolve,reject)=>{let r=indexedDB.open('ielts-writing-lab-v12',1);r.onsuccess=()=>{let db=r.result,q=db.transaction('workspace').objectStore('workspace').get('state');q.onsuccess=()=>{resolve(q.result);db.close()};q.onerror=()=>reject(q.error)};r.onerror=()=>reject(r.error)}));
const nav=()=>p.locator('nav [data-page=library]').click();
const pick=async()=>{await p.locator('#library-import').setInputFiles({name:'synthetic.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});await p.getByRole('heading',{name:'资料导入审核'}).waitFor();await p.locator('#rl-import-approve').check();await p.locator('[data-action=rlImportApply]').click();await p.locator('#toast').filter({hasText:'已导入'}).waitFor()};
try{
 await p.goto(TEST_BASE);await p.locator('main h1').waitFor();await nav();
 await p.getByRole('button',{name:'清空资料库',exact:true}).click();await p.locator('#lib-install-confirm').click();await p.locator('#lib-reset-options').waitFor({state:'detached'});
 await p.locator('.lib-management summary').click();await pick();assert.equal((await getState()).knowledge.length,3);
 await p.locator('[data-action=rlView][data-view=data]').click();await p.locator('[data-feature="group:trend"]').click();await p.locator('[data-feature=recovery]').click();await p.locator('.knowledge-row').filter({hasText:'先降后升'}).waitFor();assert.equal(await p.locator('.knowledge-row').count(),1);
 await p.locator('.knowledge-row').click();await p.locator('#library-detail').getByRole('button',{name:'收藏至笔记本'}).click();await p.locator('#save-status').filter({hasText:'已保存'}).waitFor();
 let before=await getState(),id=before.knowledge.find(k=>k.externalId==='recovery').id;assert(before.knowledgeLinks.some(l=>l.knowledgeId===id&&l.saved));
 await p.locator('[data-action=rlView][data-view=pending]').click();assert.equal(await p.locator('.knowledge-row').count(),1);
 await p.locator('[data-action=rlView][data-view=guide]').click();await p.locator('[data-action=rlGuide][data-logic=static][data-form=pie]').click();assert.equal(await p.locator('.knowledge-row').count(),1);
 await p.locator('[data-action=rlView][data-view=search]').click();await p.locator('.lib-management summary').click();
 await p.locator('#library-replace').setInputFiles({name:'synthetic.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(data))});await p.locator('#rl-import-approve').check();await p.locator('#rl-backup-confirm').check();await p.locator('[data-action=rlImportApply]').click();await p.locator('#toast').filter({hasText:'已导入'}).waitFor();
 let after=await getState();assert.equal(after.knowledge.find(k=>k.externalId==='recovery').id,id);assert(after.knowledgeLinks.some(l=>l.knowledgeId===id&&l.saved));assert.equal(after.knowledge.length,3);
 await p.reload();await p.locator('main h1').waitFor();await nav();await p.locator('[data-action=rlView][data-view=saved]').click();assert.equal(await p.locator('.knowledge-row').count(),1);
 await p.setViewportSize({width:390,height:844});assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await p.locator('.knowledge-row').click();await p.locator('#library-detail').waitFor({state:'visible'});assert.equal(errors.length,0,errors.join('\n'));
 await p.setViewportSize({width:1440,height:900});await p.locator('[data-action=rlView][data-view=search]').click();await p.locator('.lib-management summary').click();await p.locator('[data-action=rlHistory]').click();p.on('dialog',d=>d.accept());await p.locator('[data-action=rlRollback]').first().click();await p.getByText('批次已安全回退',{exact:true}).waitFor();let rolled=await getState();assert(rolled.knowledgeLinks.some(l=>l.knowledgeId===id&&l.saved));assert(rolled.importBatches.at(-1).rolledBack);assert.equal(rolled.knowledge.find(k=>k.id===id).deleted,undefined);
 console.log('PASS Chromium: actual IndexedDB import, feature navigation, pending isolation, guide filtering, saved ID retention after replacement/reload, mobile layout.');
}finally{await browser.close()}
