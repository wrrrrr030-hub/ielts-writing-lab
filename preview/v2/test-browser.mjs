// Real isolated Chromium regression. Only synthetic fixtures; no private files or existing profiles.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const browser=await chromium.launch({headless:true});
const url='http://127.0.0.1:8765';
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'wl-regression-'));
const errors=[];
const open=async context=>{let p=await context.newPage();p.on('pageerror',e=>errors.push(e.message));p.on('dialog',d=>d.accept());await p.goto(url);await p.getByRole('heading',{name:'学习总览',exact:true}).waitFor();return p}
const nav=(p,n)=>p.locator('nav').getByRole('button',{name:n,exact:true}).click();
const btn=(p,n)=>p.getByRole('button',{name:n,exact:true});
function syntheticPDF(){let stream='BT /F1 12 Tf 30 100 Td (The figure declined from X to Y.) Tj ET',objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Kids [3 0 R] /Count 1 >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '+stream.length+' >>\nstream\n'+stream+'\nendstream'];let text='%PDF-1.4\n',pos=[0];for(let i=0;i<objects.length;i++){pos.push(text.length);text+=(i+1)+' 0 obj\n'+objects[i]+'\nendobj\n'}let xref=text.length;text+='xref\n0 '+pos.length+'\n0000000000 65535 f \n'+pos.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size '+pos.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF';return Buffer.from(text)}
try{
 let c=await browser.newContext({viewport:{width:1440,height:960},acceptDownloads:true}),p=await open(c);
 await nav(p,'学习资料库');
 await p.locator('#library-pdf').setInputFiles({name:'parse-only.pdf',mimeType:'application/pdf',buffer:syntheticPDF()});await btn(p,'本地提取 PDF 文字候选').click();await p.getByText(/1 页 · 1 条候选/).waitFor();await p.locator('dialog input[type=checkbox]').first().check();await btn(p,'确认入库').click();await p.getByRole('button',{name:/The figure declined/}).waitFor();
 let fixture=JSON.stringify({format:'writing-lab-corpus-2',items:[{id:'sample',text:'The share decreased significantly.',title:'Declining share',meaning:'占比显著下降',kind:'功能句式',functions:['下降'],parts:['body1'],file:'sample.pdf',page:1}]});
 await p.locator('#library-import').setInputFiles([{name:'sample.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.4\nSynthetic PDF test\n%%EOF')},{name:'sample.json',mimeType:'application/json',buffer:Buffer.from(fixture)}]);
 await p.getByRole('heading',{name:'知识导入工作台'}).waitFor();await btn(p,'确认入库').click();
 await p.getByRole('button',{name:/Declining share/}).waitFor();
 await p.reload();await p.getByRole('heading',{name:'学习总览'}).waitFor();await nav(p,'学习资料库');
 assert.equal(await p.getByRole('button',{name:/Declining share/}).count(),1);
 await btn(p,'＋ 导入作文').click();await p.locator('#files').setInputFiles('demo-import.zip');await btn(p,'确认导入').click();await p.getByRole('button',{name:'知识联立',exact:true}).waitFor();await btn(p,'知识联立').click();await p.getByRole('heading',{name:'关联知识',exact:true}).waitFor();
 await btn(p,'收藏并回顾').first().click();await p.getByRole('button',{name:'已收藏',exact:true}).first().waitFor();
 await btn(p,'生成外部 AI 联立 Prompt').click();let promptDownload=p.waitForEvent('download');await btn(p,'下载 Prompt').click();let promptFile=await (await promptDownload).path(),promptText=fs.readFileSync(promptFile,'utf8'),req=JSON.parse(promptText.slice(promptText.lastIndexOf('\n{')+1));await btn(p,'关闭').click();let candidate=req.candidates.find(k=>k.text.includes('share decreased'))||req.candidates[0];assert(candidate);let original=req.original,replacement=original.replace('decreased a lot','decreased significantly');assert.notEqual(replacement,original);let response={schemaVersion:req.schemaVersion,requestId:req.requestId,essayId:req.essayId,versionId:'original',matches:[{knowledgeId:candidate.id,anchor:{start:0,end:original.length,quote:original},category:'improvement',reason:'Synthetic match for regression only',suggestedText:replacement,conditions:'original data unchanged'}]};await btn(p,'导入联立 JSON').click();await p.locator('#match-file').setInputFiles({name:'match.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(response))});await btn(p,'确认导入').click();await btn(p,'采纳改写').click();await p.getByRole('heading',{name:'资料库改写草稿（不覆盖原文）'}).waitFor();assert(await p.locator('.sentence-row').first().innerText().then(x=>x.includes(original)));await btn(p,'撤销').click();await p.getByRole('heading',{name:'资料库改写草稿（不覆盖原文）'}).waitFor({state:'hidden'});
 await nav(p,'知识笔记本');await p.getByRole('heading',{name:'资料库收藏'}).waitFor();
 await nav(p,'回顾中心');await btn(p,'无提示回忆').count();await btn(p,'无提示').click();await p.locator('#recall-answer').fill('The share declined.');await btn(p,'显示参考答案').click();await btn(p,'能独立回忆').click();
 // Export and restore into a separate browser context, check attachment and corpus persistence.
 await p.getByRole('button',{name:'设置',exact:true}).click();
 const downloaded=p.waitForEvent('download');await btn(p,'导出 ZIP').click();const dl=await downloaded;let backup=path.join(tmp,'backup.zip');await dl.saveAs(backup);
 let c2=await browser.newContext({viewport:{width:390,height:844}}),p2=await open(c2);
 await p2.getByRole('button',{name:'设置',exact:true}).click();await p2.locator('#restore').setInputFiles(backup);await btn(p2,'合并（保留已有记录）').click();
 await nav(p2,'学习资料库');await p2.getByRole('button',{name:/Declining share/}).waitFor();
 await nav(p2,'写作档案');await p2.locator('.essay-row-copy').first().click();await btn(p2,'版本对比').click();await p2.locator('.question-thumb img').waitFor();
 for(let width of [390,1024,1440]){await p2.setViewportSize({width,height:900});await btn(p2,'知识联立').click();await p2.locator('.knowledge-workbench').waitFor({state:'visible'});assert(await p2.locator('.knowledge-workbench').isVisible());let overflow=await p2.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2);assert(!overflow,'horizontal overflow at '+width)}
 await p2.getByRole('button',{name:'设置',exact:true}).click();await btn(p2,'切换深色').click();await p2.locator('html[data-theme=dark]').waitFor();assert.equal(await p2.locator('html').getAttribute('data-theme'),'dark');await btn(p2,'切换浅色').click();await p2.locator('html[data-theme=light]').waitFor();
 assert.deepEqual(errors,[]);
 console.log('PASS real Chromium: staged PDF/JSON, reload, ZIP essay/image, candidate save, recall, ZIP restore in fresh context, 390/1024/1440 workbench, theme');
}finally{await browser.close();fs.rmSync(tmp,{recursive:true,force:true})}
