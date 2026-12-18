// Shared knowledge model. Local matching is deterministic, not an AI semantic assessment.
export const FUNCTIONS=['引入数值','上涨','下降','稳定','比较','极值','倍数','比例','概括','变化幅度','流程','空间','开头','分组','预测'];
export const LEVELS=['未学习','已认识','辅助运用','独立运用','稳定掌握'];
const rules=[
 ['引入数值',/\b(stood at|amounted to|was at|were at|figure for|recorded|reached)\b|数值|具体数据/iu],
 ['上涨',/\b(increas\w*|ris\w*|rose|grow\w*|grew|climb\w*|upward|surge\w*)\b|上升|上涨|增长/iu],
 ['下降',/\b(decreas\w*|declin\w*|fell|fall\w*|drop\w*|downward|reduc\w*)\b|下降|下跌|减少/iu],
 ['稳定',/\b(stable|unchanged|constant|levelled|leveled|remained steady)\b|稳定|持平/iu],
 ['比较',/\b(while|whereas|compared|than|higher|lower|contrast|respectively|outnumber\w*)\b|比较|对比/iu],
 ['极值',/\b(highest|lowest|largest|smallest|peak\w*|most|least)\b|最高|最低|峰值|最大|最小/iu],
 ['倍数',/\b(doubl\w*|tripl\w*|twice|three times|twofold|threefold)\b|倍数|翻倍|两倍/iu],
 ['比例',/\b(proportion|percentage|share|account\w* for|made up|percent)\b|比例|占比|%/iu],
 ['概括',/\b(overall|in general|generally|broadly)\b|概括|总体|overview/iu],
 ['变化幅度',/\b(by|percentage points|from .{1,70} to)\b|幅度|百分点/iu],
 ['流程',/\b(stage|step|process|subsequently|finally|then)\b|工序|流程/iu],
 ['空间',/\b(north|south|east|west|adjacent|located|replaced|built)\b|地图|方位|布局/iu],
 ['开头',/\b(graph|chart|table|diagram) (shows?|illustrates?|compares?|presents?)\b|开头|引言/iu],
 ['分组',/\b(group|categor\w*)\b|分组/iu],
 ['预测',/\b(projected|forecast|predicted|expected)\b|预测/iu]
];
const norm=t=>String(t??'').toLowerCase().replace(/\s+/g,' ').trim();
const tokens=t=>new Set(norm(t).match(/[a-z]{3,}/g)||[]);
const stem=t=>t.replace(/(?:ing|ed|es|s)$/,'');
const wordset=t=>new Set([...tokens(t)].map(stem));
export function intents(t){let s=String(t??''),f=rules.filter(([,r])=>r.test(s)).map(([k])=>k);let n=s.match(/\bfrom\s+([\d,.]+)\s+to\s+([\d,.]+)\b/i);if(n){let a=Number(n[1].replaceAll(',','')),b=Number(n[2].replaceAll(',',''));if(a>0&&Math.abs(b/a-2)<1e-9)f.push('倍数');if(b>a)f.push('上涨');if(b<a)f.push('下降')}return [...new Set(f)]}
export function normalizeLearning(s){s.learningEvents??=[];s.aiRequests??=[];for(const k of s.knowledge){k.functions??=intents([k.title,k.text,k.meaning].join(' '));k.examples??=[];k.priority??='必背';k.relations??=[];k.origin??='imported';}return s}
export function sentenceAnchors(e){let text=e.review.original.text,pars=e.review.original.paragraphs||[],out=[],cursor=0;const segment=typeof Intl.Segmenter==='function'?new Intl.Segmenter('en',{granularity:'sentence'}):null;for(let p of pars){let offset=text.indexOf(p.text,cursor);if(offset<0)continue;cursor=offset+p.text.length;let segs=segment?[...segment.segment(p.text)]:[{segment:p.text,index:0}];for(let m of segs){let q=m.segment.trim();if(!q)continue;let start=offset+m.index+m.segment.indexOf(q);out.push({start,end:start+q.length,quote:q,part:p.role})}}if(!out.length&&text.trim())out.push({start:0,end:text.length,quote:text,part:'other'});return out}
export function relatedKnowledge(s,k,limit=8){return s.knowledge.filter(x=>!x.deleted&&x.id!==k.id).map(x=>({k:x,score:(k.functions||[]).filter(f=>(x.functions||[]).includes(f)).length*3+(k.keywords||[]).filter(f=>(x.keywords||[]).includes(f)).length+(k.parts||[]).filter(f=>(x.parts||[]).includes(f)).length*.25})).filter(x=>x.score>=3).sort((a,b)=>b.score-a.score).slice(0,limit).map(x=>x.k)}
export function rankKnowledge(s,e,anchor,limit=12){
 let q=e.review.question,quote=anchor?.quote||e.review.original.text,fn=intents(quote),words=wordset(quote),links=new Map(s.knowledgeLinks.map(l=>[l.knowledgeId,l]));
 return s.knowledge.filter(k=>!k.deleted&&(!k.forms.length||k.forms.some(f=>q.forms.includes(f)))&&(!k.logic.length||k.logic.some(f=>q.logic.includes(f)))&&(!anchor?.part||!k.parts.length||k.parts.includes(anchor.part)||k.parts.includes('other'))).map(k=>{
 let funcs=(k.functions||intents(k.text)).filter(f=>fn.includes(f)),text=norm(k.text),kw=(k.keywords||[]).map(norm),phrase=text.length>3&&text.length<120&&norm(quote).includes(text),hits=kw.filter(t=>t&&norm(quote).includes(t)).length,lex=[...wordset(k.text)].filter(w=>words.has(w)).length;
 // Don't suggest directionally incompatible language solely because generic words overlap.
 let kf=k.functions||[],direction=['上涨','下降','稳定'].filter(f=>kf.includes(f)),sf=['上涨','下降','稳定'].filter(f=>fn.includes(f));if(direction.length&&sf.length&&!direction.some(f=>sf.includes(f)))return null;
 if(!phrase&&!hits&&!funcs.length&&lex<2)return null;
 let template=/模板|范文|段落/.test(k.kind),score=(phrase?50:0)+Math.min(hits,4)*8+Math.min(lex,5)*2+funcs.length*12+(anchor?.part&&k.parts.includes(anchor.part)?6:0)+(k.forms.length?4:0)+(k.priority==='必背'?2:0);
 let l=links.get(k.id);if(l?.due&&l.due<=new Date().toISOString().slice(0,10))score+=3;
 return {knowledge:k,score,level:!anchor&&template?'L6 全文结构候选':phrase?'L2 精确表达':funcs.length?template?'L5 段落结构':!hits&&lex<2?'L3/L4 规则含义与功能':'L4 写作功能':hits?'L1/L2 词汇短语':'L1 词形',reason:phrase?'原句出现相同表达；正确性需人工确认':funcs.length?'共同写作功能：'+funcs.join('、'):'词汇或词形重合；需核对语境',functions:funcs}
 }).filter(Boolean).sort((a,b)=>b.score-a.score||a.knowledge.id.localeCompare(b.knowledge.id)).slice(0,limit)
}
export function logEvent(s,knowledgeId,type,extra={},idFactory=()=>crypto.randomUUID(),date=new Date().toISOString()){
 if(!s.knowledge.some(k=>k.id===knowledgeId))throw Error('未知知识 ID');
 let e={id:idFactory(),knowledgeId,type,date,...extra};s.learningEvents.push(e);return e
}
export function linkKnowledge(s,id,idFactory=()=>crypto.randomUUID()){let l=s.knowledgeLinks.find(x=>x.knowledgeId===id);if(!l){l={id:idFactory(),knowledgeId:id,saved:false,mastery:'未学习',memo:'',due:null};s.knowledgeLinks.push(l)}return l}
export function mastery(s,id){
 let active=s.learningEvents.filter(e=>e.knowledgeId===id&&!e.revoked&&(!e.essayId||s.essays.some(x=>x.id===e.essayId&&!x.trash)));let rev=new Set(active.filter(e=>e.type==='undo').map(e=>e.target));active=active.filter(e=>!rev.has(e.id));let independent=active.filter(e=>e.type==='independent'),essays=new Set(independent.map(e=>e.essayId));let dates=independent.map(e=>Date.parse(e.date)).filter(Number.isFinite);let last=active.at(-1);if(last?.type==='forgot')return '已认识';if(essays.size>=3&&Math.max(...dates)-Math.min(...dates)>=7*864e5)return '稳定掌握';if(essays.size)return '独立运用';if(active.some(e=>e.type==='adopt'||e.type==='assisted'))return '辅助运用';if(active.length||s.knowledgeLinks.some(l=>l.knowledgeId===id&&l.saved))return '已认识';return '未学习'
}
export function makeRequest(s,e,id=crypto.randomUUID()){
 let map=new Map();for(let a of sentenceAnchors(e))for(let x of rankKnowledge(s,e,a,5))map.set(x.knowledge.id,x.knowledge);let candidates=[...map.values()].slice(0,60).map(k=>({id:k.id,text:k.text,meaning:k.meaning,condition:k.condition,functions:k.functions,sources:k.sources.map(({title,file,page})=>({title,file,page}))}));
 return {schemaVersion:'writing-lab-match-1',requestId:id,essayId:e.id,versionId:'original',original:e.review.original.text,question:{forms:e.review.question.forms,logic:e.review.question.logic,prompt:e.review.question.prompt,data:e.verified?e.data:[]},candidates}
}
const nums=t=>(String(t).match(/\d+(?:[.,]\d+)*/g)||[]).map(x=>x.replaceAll(',','')).sort().join('|');
export function validateResponse(s,e,req,r){
 if(!req||r?.schemaVersion!==req.schemaVersion||r.requestId!==req.requestId||r.essayId!==e.id||r.versionId!=='original'||req.original!==e.review.original.text||!Array.isArray(r.matches)||r.matches.length>200)throw Error('协议、请求或原文版本不匹配');
 if(s.aiRequests.some(x=>x.requestId===req.requestId&&x.accepted))throw Error('该请求已导入');
 let ids=new Set(req.candidates.map(k=>k.id));return r.matches.map(m=>{
 let a=m.anchor,k=s.knowledge.find(k=>k.id===m.knowledgeId&&!k.deleted);if(!ids.has(m.knowledgeId)||!k||!a||!Number.isInteger(a.start)||!Number.isInteger(a.end)||a.start<0||a.end<=a.start||a.end>req.original.length||req.original.slice(a.start,a.end)!==a.quote)throw Error('知识 ID 或原句锚点无效');
 if(!['correct_use','improvement','error','omission'].includes(m.category)||typeof m.reason!=='string'||m.reason.length>4000||typeof m.suggestedText!=='string'||m.suggestedText.length>4000)throw Error('匹配字段无效');
 if(m.category==='omission'&&!e.verified)throw Error('未核实题图，不可断言遗漏');
 return {knowledgeId:k.id,anchor:a,category:m.category,reason:m.reason,suggestedText:m.suggestedText,conditions:String(m.conditions??''),factCheck:nums(a.quote)===nums(m.suggestedText)?'数字一致，仍需核对语义和单位':'数字变化，禁止直接采纳',canAdopt:nums(a.quote)===nums(m.suggestedText)&&m.category!=='omission'&&m.category!=='correct_use'&&!!m.suggestedText.trim()}
 })
}
// Verified-data opportunity discovery. Never assert that a feature is absent;
// a qualitative paraphrase may already cover it. Only comparable same-unit rows.
export function dataOpportunities(e){
 if(!e.verified||!Array.isArray(e.data))return [];
 let groups=new Map(),out=[],text=norm(e.review.original.text);
 for(let d of e.data){if(typeof d.item!=='string'||!d.item.trim()||!Number.isFinite(d.value)||!d.unit||d.status==='uncertain')continue;let key=String(d.period??'')+'|'+d.unit,rows=groups.get(key)||[];rows.push(d);groups.set(key,rows)}
 for(let rows of groups.values()){
  if(rows.length<2)continue;let sorted=[...rows].sort((a,b)=>b.value-a.value),highest=sorted[0],lowest=sorted.at(-1);if(highest.value===lowest.value||sorted[1].value===highest.value||sorted.at(-2).value===lowest.value)continue;
  if(!text.includes(norm(highest.item))||!text.includes(norm(lowest.item)))out.push({type:'极值',label:'核对同一时期的最大/最小比较',detail:[highest,lowest].map(d=>d.item+' '+d.value+' '+d.unit+(d.period?' ('+d.period+')':'')).join(' / ')})
 }
 let series=new Map();for(let d of e.data){if(typeof d.item!=='string'||!Number.isFinite(d.value)||!d.unit||d.status==='uncertain'||!/^\d{4}$/.test(String(d.period)))continue;let key=d.item+'|'+d.unit,a=series.get(key)||[];a.push(d);series.set(key,a)}
 for(let rows of series.values()){let sorted=[...rows].sort((a,b)=>Number(a.period)-Number(b.period)),a=sorted[0],b=sorted.at(-1);if(sorted.length<2||a.period===b.period)continue;if(a.value>0&&b.value===2*a.value&&!/\b(doubl\w*|twice|twofold)\b/i.test(e.review.original.text))out.push({type:'倍数',label:'核对是否适合用倍数概括',detail:a.item+' '+a.value+' → '+b.value+' '+a.unit+' ('+a.period+'–'+b.period+')，终值恰为初值两倍。'})}
 return out.slice(0,6)
}
