import assert from 'node:assert/strict';
import fs from 'node:fs';
import {stageLibraryFiles,applyLibraryImport,normalizeWorkspace,mergeBackup,compose} from './knowledge.js';
import {sentenceAnchors,rankKnowledge,intents,logEvent,linkKnowledge,mastery,makeRequest,validateResponse,relatedKnowledge,dataOpportunities} from './learning.js';
import {zip,unzip} from './core.js';
import {parsePageLines} from './pdf-parser.js';
let parsed=parsePageLines(['目录 / Contents','The figure declined from X to Y.','中文：逐渐下降','返回目录'],3,'sample.pdf');assert.equal(parsed.length,1);assert.equal(parsed[0].page,3);assert.equal(parsed[0].include,false);assert.equal(parsed[0].meaning,'逐渐下降');
const uid=()=>crypto.randomUUID();
const review=JSON.parse(fs.readFileSync('demo-review.json','utf8'));
const e={id:uid(),review,assets:[],trash:false};
const old=normalizeWorkspace({format:'writing-lab-workspace-1',essays:[e],notes:[{id:uid(),memo:'preserve'}],settings:{font:17,intervals:[1,3,7]}});
const raw=structuredClone(old);
const pdf=new File(['%PDF-1.4\nsynthetic test only\n%%EOF'],'source.pdf',{type:'application/pdf'});
const json=new File([JSON.stringify({format:'writing-lab-corpus-2',items:[
 {id:'d',text:'The figure declined from X to Y.',kind:'功能句式',functions:['下降','变化幅度'],forms:['pie'],logic:['dynamic'],parts:['body1'],keywords:['declined','decreased'],file:'source.pdf',page:2},
 {id:'u',text:'The figure rose from X to Y.',kind:'功能句式',functions:['上涨'],forms:['pie'],logic:['dynamic'],parts:['body1'],keywords:['figure'],file:'source.pdf',page:3},
 {id:'r',text:'The share decreased significantly.',kind:'功能句式',functions:['下降'],parts:['body1'],file:'source.pdf',page:4}
]})],'source.json');
let a=applyLibraryImport(old,await stageLibraryFiles([json]),uid);assert.equal(a.added,3);assert.equal(a.state.knowledge[0].sources[0].resourceId,null);
let b=applyLibraryImport(a.state,await stageLibraryFiles([pdf]),uid);assert.equal(b.addedPDF,1);assert(b.state.knowledge.every(k=>k.sources[0].resourceId===b.state.resources[0].id));assert.deepEqual(old,raw);
let c=applyLibraryImport(b.state,await stageLibraryFiles([pdf,json]),uid);assert.equal(c.added,0);assert.equal(c.addedPDF,0);assert(c.state.knowledge.every(k=>k.sources.length===1));
let d=applyLibraryImport(old,await stageLibraryFiles([pdf,json]),uid);assert.equal(d.state.knowledge.length,3);
await assert.rejects(stageLibraryFiles([pdf,new File(['invalid'],'bad.json')]));
await assert.rejects(stageLibraryFiles([new File(['bad'],'bad.pdf')]),/PDF/);
let ambiguous=applyLibraryImport(old,await stageLibraryFiles([pdf,new File(['%PDF-1.4\ndifferent'],'source.pdf'),json]),uid);assert.equal(ambiguous.state.knowledge[0].sources[0].resourceId,null);
let s=c.state,anchor=sentenceAnchors(e)[0];assert.equal(review.original.text.slice(anchor.start,anchor.end),anchor.quote);
assert(intents('The number increased from 100 to 200.').includes('倍数'));
let ranked=rankKnowledge(s,e,anchor);assert(ranked.length);assert(!ranked.some(k=>k.knowledge.text.includes('rose from')));assert(relatedKnowledge(s,s.knowledge[0]).length);
const k=ranked[0].knowledge,l=linkKnowledge(s,k.id,uid);l.saved=true;logEvent(s,k.id,'save');assert.equal(mastery(s,k.id),'已认识');logEvent(s,k.id,'adopt',{essayId:e.id});assert.equal(mastery(s,k.id),'辅助运用');logEvent(s,k.id,'independent',{essayId:e.id});assert.equal(mastery(s,k.id),'独立运用');s.essays[0].trash=true;assert.equal(mastery(s,k.id),'已认识');s.essays[0].trash=false;
let verified={...e,verified:true,data:[{item:'Cars',period:'2010',unit:'vehicles',value:100},{item:'Cars',period:'2020',unit:'vehicles',value:200},{item:'Trains',period:'2020',unit:'vehicles',value:10}]};assert(dataOpportunities(verified).some(x=>x.type==='倍数'));assert(dataOpportunities(verified).some(x=>x.type==='极值'));assert.equal(dataOpportunities({...verified,verified:false}).length,0);
const req=makeRequest(s,e);s.aiRequests.push(req);const response={schemaVersion:req.schemaVersion,requestId:req.requestId,essayId:e.id,versionId:'original',matches:[{knowledgeId:k.id,anchor,category:'improvement',reason:'test',suggestedText:anchor.quote,conditions:'test'}]};
assert.equal(validateResponse(s,e,req,response)[0].canAdopt,true);
assert.equal(validateResponse(s,e,req,{...response,matches:[{...response.matches[0],suggestedText:'50%'}]})[0].canAdopt,false);
assert.throws(()=>validateResponse(s,e,req,{...response,matches:[{...response.matches[0],knowledgeId:'unknown'}]}),/ID/);
assert.throws(()=>validateResponse(s,e,req,{...response,matches:[{...response.matches[0],anchor:{...anchor,end:anchor.end+1}}]}),/锚点/);
assert.throws(()=>validateResponse(s,e,req,{...response,matches:[{...response.matches[0],category:'omission'}]}),/未核实/);
s.aiRequests[0].accepted=true;assert.throws(()=>validateResponse(s,e,req,response),/已导入/);
let copy=structuredClone(s),pdfBytes=await copy.resources[0].blob.arrayBuffer();delete copy.resources[0].blob;
let z=zip([['database.json',JSON.stringify(copy)],['resource.pdf',pdfBytes]]),u=await unzip(await z.arrayBuffer()),restored=JSON.parse(new TextDecoder().decode(u.get('database.json')));restored.resources[0].blob=new Blob([u.get('resource.pdf')],{type:'application/pdf'});let merged=mergeBackup(old,restored);assert.deepEqual(merged.essays,old.essays);assert.deepEqual(merged.notes,old.notes);assert.equal(merged.learningEvents.length,s.learningEvents.length);assert.deepEqual(new Uint8Array(await merged.resources[0].blob.arrayBuffer()),new Uint8Array(pdfBytes));assert.equal(mergeBackup(merged,restored).learningEvents.length,s.learningEvents.length);
console.log('PASS: staged PDF+JSON (both orders), duplicate/hash and ambiguous filename, malformed files, source links, immutable history, anchored matching, direction filter, independent vs assisted events, AI validation, ZIP bytes/merge');
if(process.argv.length>3){const [pdfPath,jsonPath]=process.argv.slice(2);let files=[new File([fs.readFileSync(pdfPath)],pdfPath.split('/').at(-1)),new File([fs.readFileSync(jsonPath)],jsonPath.split('/').at(-1))];let staged=await stageLibraryFiles(files),res=applyLibraryImport(old,staged,uid);let repeat=applyLibraryImport(res.state,staged,uid);assert.equal(repeat.added,0);assert.equal(repeat.addedPDF,0);let linked=res.state.knowledge.filter(k=>k.sources.some(s=>s.resourceId&&s.page)).length;assert.equal(linked,res.state.knowledge.length);let ms=[];for(let i=0;i<20;i++){let t=performance.now();rankKnowledge(res.state,e,anchor);ms.push(performance.now()-t)}console.log('PRIVATE LOCAL TEST: '+staged.items.length+' input, '+res.added+' unique, '+linked+' linked to PDF page, duplicate 0, match median '+ms.sort((a,b)=>a-b)[10].toFixed(2)+'ms. Not published.')}
