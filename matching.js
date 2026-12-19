import {isUsable,dimensionMatches} from './resource-library.js?v=2.0-resource-rc2';
// Deterministic local evidence, never a claim of semantic or factual correctness.
// No imported text leaves this browser. Derived results are not persisted.
const arr=x=>Array.isArray(x)?x:[];
const escapeRE=s=>s.replace(/[.*+?^$\{\}()|[\]\\]/g,'\\$&');
const fold=s=>String(s||'').trim().toLowerCase();
export function resolveKnowledgeId(s,id){
 const direct=s.knowledge.find(k=>k.id===id);
 if(direct)return direct.id;
 const hits=s.knowledge.filter(k=>!k.deleted&&(k.externalId===id||arr(k.sources).some(x=>x.externalId===id)));
 return hits.length===1?hits[0].id:null;
}
export function sentences(v){
 const t=v.text||'',out=[];
 // Split only on sentence punctuation followed by whitespace/end, or paragraph break.
 let start=0;
 for(const m of t.matchAll(/[.!?](?=\s|$)|\n+/g)){
  const end=m.index+(m[0][0]==='\n'?0:1);
  add(start,end);start=m.index+m[0].length;
 }
 add(start,t.length);return out;
 function add(a,b){while(a<b&&/\s/.test(t[a]))a++;while(b>a&&/\s/.test(t[b-1]))b--;if(b>a)out.push({start:a,end:b,quote:t.slice(a,b)})}
}
const ruleDefinitions=[
 {id:'contrast',test:/\b(?:while|whereas)\b/i,category:/对比从句|while|whereas|contrast clause|对比|从句/i,structure:'完整分句 + while / whereas + 完整分句',condition:'两项信息确实形成对照；趋势动词仅用于有变化依据的图。',wrong:'A rose, while B falling.',right:'A rose, while B fell.'},
 {id:'participle',test:/,\s*(?:reaching|rising|falling|accounting|making|representing|recording|followed)\b/i,category:/分词|非谓语|participle|before\s*\+?\s*-?ing/i,structure:'主句 + , + V-ing 补充结果（逻辑主语须一致）',condition:'检查分词逻辑主语；峰值等事实必须由题图支持。',wrong:'A rose, reaching to 60%.',right:'A rose, reaching 60%.'},
 {id:'relative',test:/,\s*which\b/i,category:/定语从句|relative clause|which/i,structure:'先行词 + , which + 谓语 + , + 主句其余部分',condition:'非限制性定语从句以逗号隔开；which 的指代必须明确。',wrong:'A, which stand at 20%, ranked first.',right:'A, which stood at 20%, ranked first.'},
 {id:'numeric',test:/\b(?:at|to|by|from)\s+(?:about\s+|approximately\s+|around\s+)?[£$€]?\d+(?:[.,]\d+)*(?:\s*(?:%|percentage points?|million|thousand|units?|tonnes?|people|visitors|students|dollars|pounds))\b|\b(?:at|to|by|from)\s+\d+(?:\.\d+)?%/i,category:/介词|preposition|百分(?:比|点)|percentage points?|数值/i,structure:'at + 数值；to + 终值；by + 变化幅度；from X to Y + 起止数值',condition:'绝对百分比差用百分点；相对变化须以初值为分母。时态按时间信息判断。',wrong:'10% → 20% = 10% relative growth (incorrect interpretation).',right:'The figure rose by 10 percentage points (a 100% relative increase).'}
];
export function grammarRule(k){
 if(!['语法规则','语法示例','数值表达规则'].includes(k.kind))return null;
 const t=k.title+' '+k.text;return ruleDefinitions.find(r=>r.id==='contrast'?/while|whereas/i.test(t):r.id==='participle'?/分词|reaching/i.test(t):r.id==='relative'?/定语|which/i.test(t):/数值|at X;|介词/i.test(t))||null;
}
// Classify legacy examples at read time, preserving original ID and raw category.
export function knowledgeKind(k){
 if(k.kind!=='语法规则')return k.kind;
 const t=String(k.text||'').trim();
 if(/^at X;\s*to X;\s*by X;/i.test(t))return '数值表达规则';
 if(/^A (?:rose|,)/i.test(t)||/^A,\s*which/i.test(t))return '语法示例';
 return k.kind;
}
function templatePattern(txt){
 const chunks=String(txt||'').split(/(\{\{[a-z0-9_]+\}\}|\[[^\]]+\]|\b[A-Z]\b|£X)/g);
 let fixed=0,hasSlot=false;
 const pat=chunks.map(c=>{
  if(/^(?:\{\{[a-z0-9_]+\}\}|\[[^\]]+\]|[A-Z]|£X)$/.test(c)){hasSlot=true;return '[^.!?;\\n]{1,90}?'}
  fixed+=(c.match(/[a-zA-Z]{2,}/g)||[]).length;
  return escapeRE(c).replace(/\s+/g,'\\s+');
 }).join('').replace(/(?:\\\.|\\;)+$/,'');
 // Drop leading/trailing variables; require a real expression between them.
 if(fixed<2||!/[a-zA-Z]{3}/.test(txt))return null;
 try{return new RegExp('(?:^|\\b)'+pat+'(?=\\b|\\s|[,.!?;]|$)','i')}catch{return null}
}
const functions=[
 ['上升',/\b(?:rose|rise[sn]?|increas\w*|grew|grow\w*|climb\w*|surge\w*)\b/i],
 ['下降',/\b(?:fell|fall\w*|decreas\w*|declin\w*|drop\w*|plummet\w*)\b/i],
 ['稳定',/\b(?:stable|steady|unchanged|levelled off|leveled off)\b/i],
 ['波动',/\bfluctuat\w*\b/i],
 ['占比',/\b(?:share|proportion|percentage|account(?:ed|s)? for|made up)\b/i],
 ['对比',/\b(?:while|whereas|compared with|in contrast|higher than|lower than)\b/i],
 ['排名',/\b(?:largest|smallest|highest|lowest|ranked|leading)\b/i],
 ['引入数值',/\b(?:stood at|amounted to|was at)\b/i]
];
function compatible(k,e){
 const q=e.review.question||{};
 // Mixed means a mixed-chart knowledge type, not a wildcard for unrelated maps/processes.
 return ['forms','logic'].every(p=>!arr(q[p]).length||arr(q[p]).some(x=>dimensionMatches(k,p,x)));
}
function sentenceRole(v,sentence){
 for(const p of arr(v.paragraphs)){
  const start=v.text.indexOf(p.text);
  if(start>=0&&v.text.indexOf(p.text,start+1)<0&&sentence.start>=start&&sentence.end<=start+p.text.length)return p.role;
 }
 return null;
}
function patterns(k){
 if(['核心词汇','单词','短语'].includes(k.kind)){
  return k.text.split(/[,;\/]/).map(x=>x.trim()).filter(x=>/^[a-z]+(?: [a-z]+)*$/i.test(x)&&x.length>2).map(x=>{
   const irregular={rise:'rise|rises|rose|risen|rising',fall:'fall|falls|fell|fallen|falling',grow:'grow|grows|grew|grown|growing',halve:'halve|halves|halved|halving'};
   let stem=x.endsWith('e')?x.slice(0,-1):x;
   return new RegExp('\\b(?:'+(irregular[x]||escapeRE(x)+'|'+escapeRE(stem)+'(?:ed|ing|es)|'+escapeRE(x)+'s')+')\\b','i')
  });
 }
 if(['审题方法','范文','题目资料','写作模板'].includes(k.kind))return [];
 const custom=arr(k.match_phrases).filter(x=>typeof x==='string'&&x.trim().length>=3&&x.length<=200).map(x=>new RegExp('\\b'+escapeRE(x.trim()).replace(/\s+/g,'\\s+')+'\\b','i'));
 const template=templatePattern(k.text);
 return [...custom,...(template?[template]:[])];
}
function anchor(v,a){
 if(!a?.quote)return null;
 let p=v.paragraphs?.find(p=>p.id===a.paragraph_id);if(!p)return null;
 const base=v.text.indexOf(p.text);if(base<0||v.text.indexOf(p.text,base+1)>=0)return null;
 let n=a.occurrence||1,pos=-1;for(let i=0;i<n;i++){pos=p.text.indexOf(a.quote,pos+1);if(pos<0)return null}
 return {start:base+pos,end:base+pos+a.quote.length,quote:a.quote};
}
export function localMatches(s,e){
 const records=s.knowledge.filter(k=>isUsable(k)&&compatible(k,e));
 const entries=records.map(k=>({k,rule:grammarRule(k),patterns:patterns(k)})),out=[];
 const revisions=[...arr(e.versions)].filter(v=>[6.5,7].includes(v.target_band)),versions=[e.review.original,...arr(e.versions).filter(v=>[6.5,7].includes(v.target_band)||v.kind==='personal')];
 const add=(k,v,a,status,reason,extra={})=>out.push({knowledgeId:k.id,version:v.localId||'original',band:v.target_band||null,...a,status,reason,...extra});
 for(const v of versions)for(const sentence of sentences(v)){
  let direct=[],suggestions=[],role=sentenceRole(v,sentence);
  for(const entry of entries){
   const {k,rule,patterns:ps}=entry;
   if(role&&!dimensionMatches(k,'parts',role))continue;
   const match=rule?sentence.quote.match(rule.test):ps.map(p=>sentence.quote.match(p)).find(Boolean);
   if(match){direct.push({k,rule,match});continue}
   if(k.kind!=='功能句式'||(role&&arr(k.parts).length&&!k.parts.includes(role)))continue;
   const fn=functions.find(([name,re])=>arr(k.functions).includes(name)&&re.test(sentence.quote));
   if(fn&&k.condition&&role&&arr(k.parts).includes(role))suggestions.push({k,fn:fn[0]});
  }
  for(const {k,rule,match} of direct){
   const a={start:sentence.start+match.index,end:sentence.start+match.index+match[0].length,quote:match[0]};
   add(k,v,a,rule?(rule.id==='numeric'?'data_check':'grammar_check'):'text_match',rule?'检测到相关结构；请检查规则和图表条件。':'文字或句型吻合；不代表数据或语法已验证。',{sentence:sentence.quote});
  }
  if(!v.localId||v.kind==='personal')for(const {k,fn} of suggestions.sort((a,b)=>Number(b.k.priority==='必背')-Number(a.k.priority==='必背')).filter((x,i,all)=>all.findIndex(y=>y.fn===x.fn)===i&&!direct.some(d=>arr(d.k.functions).includes(x.fn))).slice(0,2))add(k,v,sentence,'opportunity','检测到「'+fn+'」写作意图；可参考模板，须先核对适用条件。',{sentence:sentence.quote});
 }
 for(const v of revisions)for(const c of arr(v.changes)){
  if(!c.is_error||!arr(c.criteria).includes('GRA'))continue;
  for(const a0 of arr(c.source)){
   const a=anchor(e.review.original,a0);if(!a)continue;
   const dest=arr(c.destination).map(x=>anchor(v,x)).filter(Boolean);
   const context=[c.category,c.rule,c.reason,a.quote,...dest.map(x=>x.quote)].join(' ');
   for(const {k,rule} of entries.filter(x=>x.rule&&x.rule.category.test(context)&&x.rule.test.test([a.quote,...dest.map(y=>y.quote)].join(' '))))add(k,e.review.original,a,'review_error','来自已导入的 GRA 批改：'+(c.reason||c.rule||'请核对'),{replacement:dest.map(x=>x.quote).join(' '),revisionBand:v.target_band});
  }
 }
 const seen=new Set();return out.filter(m=>{const key=[m.knowledgeId,m.version,m.start,m.end,m.status,m.replacement].join('|');if(seen.has(key))return false;seen.add(key);return true});
}
