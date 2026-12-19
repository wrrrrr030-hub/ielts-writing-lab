// Optional V1.4.5 fields: no destructive schema/database migration.
import {uid,paras,blankAssessment} from './core.js?v=1.4.5';
export const PLAN_ROLES=['intro','overview','body1','body2'];
export const PLAN_LABELS={intro:'开头',overview:'Overview',body1:'Body 1',body2:'Body 2'};
export const plansOf=e=>Array.isArray(e.plans)?e.plans:[];
export const draftOf=e=>e.planDraft||{text:e.personalPlan||'',parts:{},assets:[]};
export const versionsOf=e=>[e.review.original,...e.versions];
export const versionId=v=>v?.localId||'original';
export function planText(p){return [p.text||'',...PLAN_ROLES.map(k=>p.parts?.[k]?PLAN_LABELS[k]+': '+p.parts[k]:'')].filter(Boolean).join('\n');}
export function savePlan(e,draft){
 const d=structuredClone(draft);
 if(!planText(d).trim()&&!d.assets?.length)throw Error('请填写构思或上传截图');
 if(planText(d).length>30000)throw Error('构思文字超过限制');
 if((d.assets||[]).length>10)throw Error('单个构思最多10张截图');
 const p={id:uid(),created:new Date().toISOString(),text:d.text||'',parts:d.parts||{},assets:d.assets||[]};
 e.plans=[...plansOf(e),p];e.planDraft={text:'',parts:{},assets:[]};return p;
}
export function sameQuestion(a,b){return (a.rewriteOf||a.id)===(b.rewriteOf||b.id)}
export function planOptions(s,e){return s.essays.filter(x=>!x.trash&&sameQuestion(x,e)).flatMap(x=>plansOf(x).map((p,i)=>({owner:x,plan:p,label:(x.id===e.id?'':x.review.essay.title+' · ')+'构思 '+(i+1)})))}
export const refValue=(owner,plan)=>owner.id+'/'+plan.id;
export function validatePlanRef(s,e,value){if(!value)return null;const x=planOptions(s,e).find(x=>refValue(x.owner,x.plan)===value);if(!x)throw Error('构思链接不存在或不属于同一题');return {essayId:x.owner.id,planId:x.plan.id}}
export function makePersonalVersion(e,text,title,planRef=null){
 if(typeof text!=='string'||!text.trim()||text.length>30000)throw Error('请输入有效的作文全文（最多30000字符）');
 if(typeof title!=='string'||title.length>100)throw Error('版本标题过长');
 let paragraphs=paras(text);if(paragraphs.length===1){const blocks=text.split(/\n/).filter(x=>x.trim());if(blocks.length===4)paragraphs=blocks.map((text,i)=>({id:'p'+i,role:PLAN_ROLES[i],text}));}if(paragraphs.length!==4)paragraphs=paragraphs.map(p=>({...p,role:'other'}));
 return {id:uid(),localId:uid(),kind:'personal',title:title.trim()||'我的修改稿 '+(e.versions.filter(v=>v.kind==='personal').length+1),text,paragraphs,assessment:blankAssessment(),changes:[],structural_reason:[],created:new Date().toISOString(),planRef,status:'pending'};
}
export function targetOf(e,type,id){return type==='plan_review'?plansOf(e).find(p=>p.id===id):versionsOf(e).find(v=>versionId(v)===id)}
export function exactRange(text,quote,occurrence=1){if(typeof quote!=='string'||!quote.trim()||!Number.isInteger(occurrence)||occurrence<1)return null;let start=-1;for(let i=0;i<occurrence;i++){start=text.indexOf(quote,start+1);if(start<0)return null;}return {start,end:start+quote.length,quote};}
export function validateReviewPayload(payload,e,state){
 if(!payload||Object.keys(payload).some(k=>!['format','type','essay_id','target_id','source_text','feedback','transcript','knowledge','spelling'].includes(k))||payload.format!=='writing-lab-iteration-1'||!['plan_review','version_review'].includes(payload.type)||payload.essay_id!==e.id)throw Error('诊断 JSON 类型或作文 ID 不匹配');
 if(typeof payload.target_id!=='string'||typeof payload.source_text!=='string'||payload.source_text.length>30000)throw Error('缺少精确目标及原文快照');
 const t=targetOf(e,payload.type,payload.target_id);if(!t)throw Error('目标版本不存在');
 const text=payload.type==='plan_review'?planText(t):t.text;
 if(payload.source_text!==text)throw Error('原文快照不一致，不能应用该诊断');
 const feedback=payload.feedback;
 if(!Array.isArray(feedback)||!feedback.length||feedback.length>100||feedback.some(f=>!f||Object.keys(f).some(k=>!['role','comment'].includes(k))||!['intro','overview','body1','body2','overall'].includes(f.role)||typeof f.comment!=='string'||!f.comment.trim()||f.comment.length>4000))throw Error('诊断反馈字段无效');
 const transcript=payload.transcript??'';
 if(typeof transcript!=='string'||transcript.length>30000||payload.type!=='plan_review'&&transcript)throw Error('截图转写字段无效');
 const knowledge=payload.knowledge??[],spelling=payload.spelling??[];
 if(!Array.isArray(knowledge)||knowledge.length>100||!Array.isArray(spelling)||spelling.length>100||payload.type==='plan_review'&&(knowledge.length||spelling.length))throw Error('引用字段不适用或过多');
 const refs=knowledge.map(x=>{
  if(!x||!Number.isInteger(x.occurrence)||x.occurrence<1||Object.keys(x).some(k=>!['knowledge_id','quote','occurrence','reason'].includes(k)))throw Error('知识引用格式无效');const k=state.knowledge.find(k=>!k.deleted&&k.id===x.knowledge_id),a=exactRange(text,x.quote,x.occurrence);
  if(!k||!a||typeof x.reason!=='string'||x.reason.length>3000)throw Error('知识 ID、证据或理由无效');
  return {...a,knowledgeId:k.id,reason:x.reason};
 });
 const errors=spelling.map(x=>{
  if(!x||!Number.isInteger(x.occurrence)||x.occurrence<1||typeof x.wrong!=='string'||typeof x.correct!=='string'||x.wrong.length>100||x.correct.length>100||x.reason!==undefined&&(typeof x.reason!=='string'||x.reason.length>3000)||Object.keys(x).some(k=>!['wrong','correct','occurrence','reason'].includes(k)))throw Error('拼写记录格式无效');const a=exactRange(text,x.wrong,x.occurrence),word=/^[\p{L}]+(?:[-'’][\p{L}]+)*$/u;
  if(!a||!word.test(x.wrong)||!word.test(x.correct)||x.wrong.toLowerCase()===x.correct.toLowerCase()||/[\p{L}\p{N}]/u.test(text.charAt(a.start-1))||/[\p{L}\p{N}]/u.test(text.charAt(a.end)))throw Error('拼写证据必须精确对应完整单词');
  return {...a,wrong:x.wrong,correct:x.correct,reason:typeof x.reason==='string'?x.reason.slice(0,3000):''};
 });
 return {id:uid(),created:new Date().toISOString(),feedback:feedback.map(f=>({role:f.role,comment:f.comment})),transcript,knowledge:refs,spelling:errors};
}
export function diagnostics(e,type,id){return (e.iterationReviews||[]).filter(x=>x.type===type&&x.targetId===id)}
export function matchKeyStable(m){return JSON.stringify([m.knowledgeId,m.version,m.start,m.end])}
export function iterationMatches(e,state){
 const out=[],active=id=>state.knowledge.some(k=>k.id===id&&!k.deleted);
 for(const r of e.iterationReviews||[])if(r.type==='version_review')for(const m of r.knowledge||[])out.push({...m,version:r.targetId,status:'external',reason:'外部诊断 · '+m.reason});
 for(const m of e.manualKnowledge||[])out.push({...m,status:'manual',reason:'个人手动关联 · 请核对适用条件'});
 return out.filter(m=>{const v=versionsOf(e).find(v=>versionId(v)===m.version);return v&&v.text.slice(m.start,m.end)===m.quote&&active(m.knowledgeId)});
}
