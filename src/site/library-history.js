// Additive audit history. Rollback never deletes referenced knowledge, raw PDFs or essays.
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function captureBatch(before,after,id,meta={}){
 const old=new Map(before.knowledge.map(k=>[k.id,k]));
 const changes=after.knowledge.filter(k=>!same(old.get(k.id),k)).map(k=>({id:k.id,before:structuredClone(old.get(k.id)||null),after:structuredClone(k)}));
 const priorResources=new Map(before.resources.map(r=>[r.id,r.archived??false]));
 return {id,created:new Date().toISOString(),...meta,changes,resourceChanges:after.resources.filter(r=>!priorResources.has(r.id)||priorResources.get(r.id)!==(r.archived??false)).map(r=>({id:r.id,before:priorResources.has(r.id)?priorResources.get(r.id):null,after:r.archived??false})),groupIds:after.knowledgeGroups.filter(x=>!before.knowledgeGroups.some(y=>y.id===x.id)).map(x=>x.id),relationIds:after.knowledgeRelations.filter(x=>!before.knowledgeRelations.some(y=>y.id===x.id)).map(x=>x.id)};
}
export function rollbackBatch(s,id){
 const b=s.importBatches.find(x=>x.id===id);
 if(!b?.changes||b.rolledBack)throw Error('该批次不支持回退或已回退');
 if(s.importBatches.slice(s.importBatches.indexOf(b)+1).some(x=>!x.rolledBack))throw Error('请先回退后续批次（防止覆盖新资料）');
 for(const c of b.changes)if(!same(s.knowledge.find(k=>k.id===c.id),c.after))throw Error('该批次条目已有后续编辑；为保护修改，不能自动回退');
 for(const c of b.resourceChanges)if((s.resources.find(r=>r.id===c.id)?.archived??false)!==c.after)throw Error('来源状态已变化，不能自动回退');
 for(const c of b.changes){const i=s.knowledge.findIndex(k=>k.id===c.id);if(c.before)s.knowledge[i]=structuredClone(c.before);else Object.assign(s.knowledge[i],{deleted:true,deletedAt:new Date().toISOString(),deletedReason:'批次回退'})}
 for(const c of b.resourceChanges){const r=s.resources.find(r=>r.id===c.id);if(r)r.archived=c.before===null?true:c.before}
 s.knowledgeGroups=s.knowledgeGroups.filter(x=>!b.groupIds.includes(x.id));s.knowledgeRelations=s.knowledgeRelations.filter(x=>!b.relationIds.includes(x.id));
 b.rolledBack=new Date().toISOString();return b;
}
export function recordUsage(s,id,action,text,extra={},idFactory=()=>crypto.randomUUID()){
 if(!s.knowledge.some(k=>k.id===id)||!['copy','generate','apply_plan'].includes(action))throw Error('语料应用记录无效');
 s.libraryEvents??=[];s.libraryEvents.push({id:idFactory(),knowledgeId:id,action,text,created:new Date().toISOString(),...extra});
}
export function validateLibraryReferences(s){
 const ids=new Set(s.knowledge.map(k=>k.id));if(ids.size!==s.knowledge.length)throw Error('知识ID重复');
 for(const name of ['knowledgeGroups','knowledgeRelations','importBatches','libraryEvents'])if(!Array.isArray(s[name])||new Set(s[name].map(x=>x.id)).size!==s[name].length||s[name].some(x=>!x||typeof x.id!=='string'))throw Error('新版资料备份结构无效：'+name);
 for(const g of s.knowledgeGroups)if(!Array.isArray(g.memberIds)||g.memberIds.some(id=>!ids.has(id)))throw Error('模板组成员引用无效');
 for(const r of s.knowledgeRelations)if(!ids.has(r.from)||!ids.has(r.to))throw Error('知识关系引用无效');
 for(const e of s.libraryEvents)if(!ids.has(e.knowledgeId))throw Error('应用记录引用无效');
}
