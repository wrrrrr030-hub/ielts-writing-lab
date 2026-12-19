// Convert only recognized alternate AI-export shapes to the canonical review schema.
// This runs on a fresh import, never on stored workspaces or historical versions.
import {validate,wordCount,semantic,extractEmbeddedImages} from './core.js?v=1.4.5.1';
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const own=(v,k)=>Object.hasOwn(v,k);
const strings=v=>typeof v==='string'?(v.trim()?[v]:[]):v;
const criteria=['TA','CC','LR','GRA'];
const statuses={clear:'read',pass:'correct'};
export function normalizeReview(input){
 const r=structuredClone(input),warnings=[];
 if(!object(r))return {review:r,warnings};
 const notice=m=>warnings.push('兼容转换：'+m);
 let rows=r.question?.data;
 if(Array.isArray(rows)){
  let grouped=0, aliases=0;
  r.question.data=rows.flatMap(row=>{
   if(!object(row))return [row];
   const x={...row};
   if(own(x,'country')){
    if(own(x,'item')&&x.item!==x.country)return [x]; // conflicting fields must be corrected explicitly
    x.item=x.country;delete x.country;aliases++;
   }
   if(x.status==='clear'){x.status='read';aliases++}
   if(own(x,'values')&&object(x.values)&&Object.keys(x.values).length&&!own(x,'value')&&!own(x,'period')){
    const values=x.values;delete x.values;grouped++;
    return Object.entries(values).map(([period,value])=>({...x,period,value,unit:x.unit??null,status:value===null?'uncertain':x.status??'uncertain',note:x.note??(value===null?'原导入数据未提供数值':'')}));
   }
   if(!own(x,'note')){x.note='';aliases++}
   if(x.value===null&&x.status==='read'){x.status='uncertain';aliases++}
   return [x];
  });
  if(grouped)notice('将 '+grouped+' 个分组展开为逐项目、逐时期的数据行，保留原数值与单位。');
  if(aliases)notice('已统一题图数据的字段名称、状态及缺失备注。');
 }
 for(const v of [r.original,...(Array.isArray(r.revisions)?r.revisions:[])]){
  if(!object(v)||!object(v.assessment))continue;
  const a=v.assessment;let changed=false;
  if(!own(a,'criteria')&&criteria.every(k=>own(a,k))){
   a.criteria=Object.fromEntries(criteria.map(k=>[k,a[k]]));for(const k of criteria)delete a[k];changed=true;
  }
  if(object(a.criteria))for(const k of criteria){
   const c=a.criteria[k];if(!object(c))continue;
   for(const f of ['evidence','strengths','next_gap','priority'])if(typeof c[f]==='string'){c[f]=strings(c[f]);changed=true}
  }
  if(typeof a.limitations==='string'){a.limitations=strings(a.limitations);changed=true}
  if(!own(a,'word_count')&&typeof v.text==='string'){a.word_count=wordCount(v.text);changed=true}
  if(own(v,'word_count')&&typeof v.text==='string'){
   if(!Number.isInteger(v.word_count)||v.word_count<0)continue; // invalid extra field remains an error
   if(v.word_count!==a.word_count)notice('版本 '+(v.id||'未命名')+' 的原顶层字数与评分字数不同；页面使用全文复算。');
   delete v.word_count;changed=true;
  }
  if(typeof v.structural_reason==='string'){v.structural_reason=strings(v.structural_reason);changed=true}
  if(changed)notice('版本 '+(v.id||'未命名')+' 的评分及结构说明已整理；不改变评分与正文。');
 }
 if(Array.isArray(r.checks)){
  let count=0;for(const c of r.checks)if(object(c)){
   if(c.status==='pass'){c.status=statuses.pass;count++}
   if(!own(c,'evidence')){c.evidence='原导入文件未提供独立证据，请对照原稿核实。';count++}
  }
  if(count)notice('已统一检查状态；没有独立证据的检查项已标明待核实。')
 }
 if(Array.isArray(r.knowledge_points)){
  let count=0;
  for(const k of r.knowledge_points)if(object(k)&&Array.isArray(k.examples)&&k.examples.every(x=>object(x)&&Object.keys(x).every(key=>['en','zh'].includes(key))&&typeof x.en==='string'&&(x.zh===undefined||typeof x.zh==='string'))){
   if(own(k,'revised_example'))continue; // no silent overwrite
   const version=[r.original,...(Array.isArray(r.revisions)?r.revisions:[])].find(v=>v?.id===k.version_id);
   const linked=Array.isArray(version?.changes)&&Array.isArray(k.change_ids)?version.changes.filter(c=>k.change_ids.includes(c.id)):[];
   const cats=[...new Set(linked.map(c=>c.category).filter(x=>typeof x==='string'&&x.trim()))];
   k.kind??=linked.length&&linked.every(c=>c.is_error===true)?'error':'expression';
   k.category??=cats.length===1?cats[0]:'待分类';
   if(typeof k.rule==='string'&&k.rule.trim())k.title??=k.rule;
   k.original_example??='';
   k.revised_example=k.examples.map(x=>[x.en,x.zh].filter(Boolean).join('\n')).join('\n\n');
   delete k.examples;count++;
  }
  if(count)notice('已整理 '+count+' 条知识的双语例句；分类依据已有修改记录，不能确定时列为待分类。未补造原文例句。');
 }
 if(typeof r.review_summary==='string'){r.review_summary={strengths:[],priorities:[],takeaways:strings(r.review_summary)};notice('原复盘总结完整保存在学习收获中，未擅自拆分内容。')}
 return {review:r,warnings};
}
// Use the same schema/validator as all other import paths, but collect independent field errors.
export function collectImportErrors(schema,value,path='$',errors=[]){
 if(!schema||typeof schema!=='object')return errors;
 const {properties,required,items,additionalProperties,...shallow}=schema;
 try{validate(shallow,value,path)}catch(e){errors.push(e.message);return errors}
 if(Array.isArray(value)&&items)value.forEach((x,i)=>collectImportErrors(items,x,path+'['+i+']',errors));
 if(object(value)&&properties){
  for(const key of required||[])if(!own(value,key))errors.push(path+': 缺少 '+key);
  for(const key of Object.keys(value)){
   if(own(properties,key))collectImportErrors(properties[key],value[key],path+'.'+key,errors);
   else if(additionalProperties===false)errors.push(path+': 未知字段 '+key);
  }
 }
 return errors;
}
export async function prepareReview(schema,input,makeAsset){
 const normalized=normalizeReview(input);
 const embedded=await extractEmbeddedImages(normalized.review,makeAsset);
 const errors=collectImportErrors(schema,embedded.review);
 if(errors.length)throw Error('发现 '+errors.length+' 项格式问题：\n'+errors.join('\n'));
 // The canonical snapshot is validated after extracting real image attachments.
 validate(schema,embedded.review);
 return {...embedded,warnings:[...normalized.warnings,...semantic(embedded.review),...embedded.warnings]};
}
