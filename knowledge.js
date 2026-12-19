import {parseCorpus2,qualityFlags,isUsable,dimensionMatches,searchLibrary} from './resource-library.js?v=2.0-resource-rc2';
import {knowledgeKind} from './matching.js?v=2.0-resource-rc2';
// Pure helpers for additive workspace fields. Existing IDs and originals are never changed.
export const FORMS=['line','bar','pie','table','mixed','process','map','diagram'];
export const LOGICS=['dynamic','static','mixed','process','spatial'];
export const primaryForm=e=>{let f=[...new Set(e.review.question.forms)];return f.includes('mixed')||f.length>1?'mixed':FORMS.includes(f[0])?f[0]:'unknown'};
export const nature=e=>{let f=primaryForm(e),l=e.review.question.logic;return ['process','map','diagram'].includes(f)?'nondata':l.includes('mixed')||l.includes('dynamic')&&l.includes('static')?'mixed':l.includes('dynamic')?'dynamic':l.includes('static')?'static':'unknown'};
export const originalBand=e=>{let a=e.review.original.assessment;return Number.isFinite(a.overall)&&Object.values(a.criteria).every(c=>Number.isFinite(c.band))?a.overall:null};
export function stats(es){let active=es.filter(e=>!e.trash),scored=active.map(originalBand).filter(x=>x!==null),coverage={};for(let e of active){let key=nature(e)+'/'+primaryForm(e);coverage[key]=(coverage[key]||0)+1}return {count:active.length,scored:scored.length,average:scored.length?scored.reduce((a,b)=>a+b,0)/scored.length:null,max:scored.length?Math.max(...scored):null,reached:scored.filter(x=>x>=6.5).length,coverage}}
export function normalizeWorkspace(s){s.resources??=[];s.knowledge??=[];s.knowledgeLinks??=[];s.settings??={};s.libraryVersion??='2.0';s.importBatches??=[];s.knowledgeGroups??=[];s.knowledgeRelations??=[];s.libraryEvents??=[];return s}
const clean=s=>String(s??'').trim();
const norm=s=>clean(s).replace(/\s+/g,' ').toLowerCase();
export function parseCorpus(x){if(x?.format==='writing-lab-corpus-2')return parseCorpus2(x);if(x?.format!=='writing-lab-corpus-1'||!Array.isArray(x.items)||x.items.length>5000)throw Error('资料 JSON 格式无效');let ids=new Set();return x.items.map(k=>{if(typeof k.id!=='string'||!k.id.trim()||ids.has(k.id)||typeof k.text!=='string'||!k.text.trim()||k.text.length>30000)throw Error('知识 ID 或内容无效');ids.add(k.id);if(k.page!=null&&(!Number.isInteger(k.page)||k.page<1))throw Error('页码无效');for(let p of ['forms','logic','parts','keywords','functions','examples','match_phrases'])if(k[p]!==undefined&&(!Array.isArray(k[p])||!k[p].every(v=>typeof v==='string')))throw Error('分类格式无效');return {externalId:k.id,title:clean(k.title)||k.text.slice(0,60),text:k.text,meaning:clean(k.meaning),condition:clean(k.condition),kind:clean(k.kind)||'功能句式',forms:k.forms||[],logic:k.logic||[],parts:k.parts||[],keywords:k.keywords||[],functions:k.functions||[],examples:k.examples||[],match_phrases:k.match_phrases||[],priority:['必背','进阶','拓展'].includes(k.priority)?k.priority:'',origin:clean(k.origin),page:k.page??null,source:clean(k.source)||clean(x.title),file:clean(k.file)}})}
export function mergeCorpus(s,items,resourceId,idFactory,{revive=false}={}){
 let added=0,merged=0;
 for(let k of items){
  const identity=i=>norm(i.text)===norm(k.text)&&norm(i.condition)===norm(k.condition)&&i.kind===k.kind&&(!i.classification||!k.classification||JSON.stringify(i.classification)===JSON.stringify(k.classification));
  let old=s.knowledge.find(i=>!i.deleted&&identity(i))||(revive?s.knowledge.find(i=>i.deleted&&identity(i)):null);
  let sources=k.sourceRefs?.length?k.sourceRefs.map(x=>({...x,resourceId:(s.resources||[]).find(r=>x.hash&&r.hash===x.hash)?.id||null})): [{resourceId:resourceId||null,title:k.source,file:k.file,page:k.page,externalId:k.externalId}];
  if(old){if(old.deleted&&revive){delete old.deleted;delete old.deletedAt;delete old.deletedReason}
   for(let source of sources)if(!old.sources.some(x=>JSON.stringify(x)===JSON.stringify(source)))old.sources.push(source);
   for(let p of ['forms','logic','parts','keywords','functions','examples','match_phrases','subtypes'])old[p]=[...new Set([...(old[p]||[]),...(k[p]||[])])];
   if(k.priority)old.priority=k.priority;if(k.origin)old.origin=k.origin;
   if(k.classification){for(const p of ['classification','content','usage','slots','type'])old[p]=structuredClone(k[p])}if(k.reviewStatus&&(!isUsable(old)||k.reviewStatus==='approved'))old.reviewStatus=k.reviewStatus
   merged++;
  }else{s.knowledge.push({...k,id:idFactory(),sources});added++}
 }
 return {added,merged}
}
// Derive the index from active records on each request, so import/archive cannot leave stale candidates.
export function buildKnowledgeIndex(s){
 const records=s.knowledge.filter(isUsable),byForm=new Map(),byLogic=new Map();
 for(const k of records)for(const [map,values] of [[byForm,k.forms],[byLogic,k.logic]])for(const v of (values?.length?values:k.classification?.scope?.[map===byForm?'forms':'logic']==='general'?['*']:[])){if(!map.has(v))map.set(v,new Set());map.get(v).add(k.id)}
 return {records,byForm,byLogic};
}
export function candidates(s,e){
 const q=e.review.question,body=e.review.original.text.toLowerCase(),idx=buildKnowledgeIndex(s);
 const compatible=(map,values)=>!values?.length?new Set(idx.records.map(k=>k.id)):new Set(['*',...values].flatMap(v=>[...(map.get(v)||[])]));
 const form=compatible(idx.byForm,q.forms),logic=compatible(idx.byLogic,q.logic);
 return idx.records.filter(k=>form.has(k.id)&&logic.has(k.id)).map(k=>({k,rank:(k.keywords||[]).filter(t=>t&&body.includes(t.toLowerCase())).length*4+(k.priority==='必背'?1:0)})).sort((a,b)=>b.rank-a.rank).map(x=>x.k);
}
// Resolve only exact anchored original quotes. Overlapping patches cannot be composed.
export function resolvePatch(text,quote,occurrence=1){if(!quote||!Number.isInteger(occurrence)||occurrence<1)return null;let p=-1;for(let i=0;i<occurrence;i++){p=text.indexOf(quote,p+1);if(p<0)return null}return {start:p,end:p+quote.length}}
export function compose(text,patches){let out=text,last=text.length;for(let p of [...patches].sort((a,b)=>b.start-a.start)){if(!Number.isInteger(p.start)||!Number.isInteger(p.end)||p.start<0||p.end<=p.start||p.end>last||text.slice(p.start,p.end)!==p.quote)throw Error('改写范围重叠或原文定位失效');out=out.slice(0,p.start)+p.replacement+out.slice(p.end);last=p.start}return out}

// Only provide a jump when the quoted evidence is unique in the immutable version.
export function uniqueEvidence(text,evidence){
 if(typeof evidence!=='string')return null;
 const q=evidence.trim();
 const quoted=[...q.matchAll(/“([^”]+)”|"([^"]+)"|‘([^’]+)’/g)].map(m=>m[1]||m[2]||m[3]);
 for(const quote of [q,...quoted]){
  if(!quote)continue;
  const start=text.indexOf(quote);
  if(start>=0&&text.indexOf(quote,start+1)<0)return {start,end:start+quote.length,quote};
 }
 return null;
}
export function scrollProgress(top,height,viewport){return height>viewport?Math.max(0,Math.min(1,top/(height-viewport))):0}
export function scrollOffset(progress,height,viewport){return Math.max(0,height-viewport)*Math.max(0,Math.min(1,Number.isFinite(progress)?progress:0))}
export function filterKnowledge(s,options={}){
 return searchLibrary(s.knowledge,options,s.knowledgeLinks,knowledgeKind)
}
export function linkPDFSources(s){
 const byName=new Map();
 for(const r of s.resources){const m=byName.get(r.name)||[];m.push(r.id);byName.set(r.name,m)}
 for(const k of s.knowledge)for(const source of k.sources){
  if(source.resourceId&&s.resources.some(r=>r.id===source.resourceId))continue;
  const exact=source.hash?s.resources.filter(r=>r.hash===source.hash):[];const ids=source.hash?exact.map(r=>r.id):byName.get(source.file);
  if(ids?.length===1)source.resourceId=ids[0];
 }
 return s;
}

// Soft deletion preserves stable IDs, references, notes, resources and backup compatibility.
export const knowledgeIdentity=k=>JSON.stringify([norm(k.text),norm(k.condition),k.kind]);
export function archiveKnowledge(s,ids,reason){
 const set=new Set(ids);let count=0;
 for(const k of s.knowledge)if(!k.deleted&&set.has(k.id)){k.deleted=true;k.deletedAt=new Date().toISOString();k.deletedReason=reason;count++}
 return count;
}
export function restoreKnowledge(s,ids){
 const set=new Set(ids),active=new Set(s.knowledge.filter(k=>!k.deleted).map(knowledgeIdentity));let restored=0,skipped=0;
 for(const k of s.knowledge)if(k.deleted&&set.has(k.id)){
  const identity=knowledgeIdentity(k);if(active.has(identity)){skipped++;continue}
  k.deleted=false;delete k.deletedAt;delete k.deletedReason;active.add(identity);restored++;
  for(const src of k.sources){const r=s.resources.find(r=>r.id===src.resourceId);if(r)r.archived=false}
 }
 return {restored,skipped};
}
