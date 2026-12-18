// Pure helpers for additive workspace fields. Existing IDs and originals are never changed.
export const FORMS=['line','bar','pie','table','mixed','process','map','diagram'];
export const LOGICS=['dynamic','static','mixed','process','spatial'];
export const primaryForm=e=>{let f=[...new Set(e.review.question.forms)];return f.includes('mixed')||f.length>1?'mixed':FORMS.includes(f[0])?f[0]:'unknown'};
export const nature=e=>{let f=primaryForm(e),l=e.review.question.logic;return ['process','map','diagram'].includes(f)?'nondata':l.includes('mixed')||l.includes('dynamic')&&l.includes('static')?'mixed':l.includes('dynamic')?'dynamic':l.includes('static')?'static':'unknown'};
export const originalBand=e=>{let a=e.review.original.assessment;return Number.isFinite(a.overall)&&Object.values(a.criteria).every(c=>Number.isFinite(c.band))?a.overall:null};
export function stats(es){let active=es.filter(e=>!e.trash),scored=active.map(originalBand).filter(x=>x!==null),coverage={};for(let e of active){let key=nature(e)+'/'+primaryForm(e);coverage[key]=(coverage[key]||0)+1}return {count:active.length,scored:scored.length,average:scored.length?scored.reduce((a,b)=>a+b,0)/scored.length:null,max:scored.length?Math.max(...scored):null,reached:scored.filter(x=>x>=6.5).length,coverage}}
export function normalizeWorkspace(s){s.resources??=[];s.knowledge??=[];s.knowledgeLinks??=[];s.settings??={};return s}
const clean=s=>String(s??'').trim();
const norm=s=>clean(s).replace(/\s+/g,' ').toLowerCase();
export function parseCorpus(x){if(x?.format!=='writing-lab-corpus-1'||!Array.isArray(x.items)||x.items.length>5000)throw Error('资料 JSON 格式无效');let ids=new Set();return x.items.map(k=>{if(typeof k.id!=='string'||!k.id.trim()||ids.has(k.id)||typeof k.text!=='string'||!k.text.trim()||k.text.length>30000)throw Error('知识 ID 或内容无效');ids.add(k.id);if(k.page!=null&&(!Number.isInteger(k.page)||k.page<1))throw Error('页码无效');for(let p of ['forms','logic','parts','keywords'])if(k[p]!==undefined&&(!Array.isArray(k[p])||!k[p].every(v=>typeof v==='string')))throw Error('分类格式无效');return {externalId:k.id,title:clean(k.title)||k.text.slice(0,60),text:k.text,meaning:clean(k.meaning),condition:clean(k.condition),kind:clean(k.kind)||'功能句式',forms:k.forms||[],logic:k.logic||[],parts:k.parts||[],keywords:k.keywords||[],page:k.page??null,source:clean(k.source)||clean(x.title),file:clean(k.file)}})}
export function mergeCorpus(s,items,resourceId,idFactory){let added=0,merged=0;for(let k of items){let old=s.knowledge.find(i=>!i.deleted&&norm(i.text)===norm(k.text)&&norm(i.condition)===norm(k.condition)&&i.kind===k.kind);let source={resourceId:resourceId||null,title:k.source,file:k.file,page:k.page,externalId:k.externalId};if(old){if(!old.sources.some(x=>JSON.stringify(x)===JSON.stringify(source)))old.sources.push(source);for(let p of ['forms','logic','parts','keywords'])old[p]=[...new Set([...old[p],...k[p]])];merged++}else{s.knowledge.push({...k,id:idFactory(),sources:[source]});added++}}return {added,merged}}
export function candidates(s,e){let q=e.review.question,body=e.review.original.text.toLowerCase();return s.knowledge.filter(k=>!k.deleted&&(!k.forms.length||k.forms.some(f=>q.forms.includes(f)))&&(!k.logic.length||k.logic.some(l=>q.logic.includes(l)))).map(k=>({k,rank:k.keywords.filter(t=>body.includes(t.toLowerCase())).length})).sort((a,b)=>b.rank-a.rank).map(x=>x.k)}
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
export function filterKnowledge(s,{query='',form='all',logic='all',part='all',kind='all',saved='all'}={}){
 const terms=query.trim().toLowerCase().split(/\s+/).filter(Boolean),savedIds=new Set(s.knowledgeLinks.filter(l=>l.saved).map(l=>l.knowledgeId));
 return s.knowledge.filter(k=>!k.deleted&&
 (form==='all'||!k.forms.length||k.forms.includes(form))&&
 (logic==='all'||!k.logic.length||k.logic.includes(logic))&&
 (part==='all'||!k.parts.length||k.parts.includes(part))&&
 (kind==='all'||k.kind===kind)&&
 (saved==='all'||(saved==='yes')===savedIds.has(k.id))&&
 terms.every(t=>[k.title,k.text,k.meaning,k.condition,k.kind,...k.keywords,...k.sources.map(x=>x.title+' '+x.file)].join(' ').toLowerCase().includes(t)));
}
export function linkPDFSources(s){
 const byName=new Map();
 for(const r of s.resources){const m=byName.get(r.name)||[];m.push(r.id);byName.set(r.name,m)}
 for(const k of s.knowledge)for(const source of k.sources){
  if(source.resourceId&&s.resources.some(r=>r.id===source.resourceId))continue;
  const ids=byName.get(source.file);
  if(ids?.length===1)source.resourceId=ids[0];
 }
 return s;
}
