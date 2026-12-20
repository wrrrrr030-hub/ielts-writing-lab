// Resource Library 3.0 read-only presentation and intent lexicon.
// No state writes, new knowledge IDs, inferred facts or destructive migrations.
const cn=/[\u3400-\u9fff]/u;
const arr=v=>Array.isArray(v)?v:[];
const fold=v=>String(v??'').normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ');
export function projectCorpus(k){
 const raw=String(k.text??''), meaning=String(k.meaning??'').split('｜例：')[0];
 const boundary=raw.search(cn);
 // Only separate a complete English prefix from a trailing Chinese explanation.
 // If English resumes as a distinct sentence after the split, keep the full original visible.
 let english=raw, chinese=meaning, separated=false;
 if(boundary>0&&/[A-Za-z]{2}/.test(raw.slice(0,boundary))&&/[.!?。]\s*(?:首段|开头|概述|总体|正文[一二12]?|中文[：:]?)?\s*$/.test(raw.slice(0,boundary))){
  const prefix=raw.slice(0,boundary).trim(),suffix=raw.slice(boundary).trim();
  if(!/[。！？]\s*[A-Z][a-z]+\s+[a-z]+/.test(suffix)){
   english=(/\[[^\]]+\]/.test(prefix)&&/^(首段|开头|概述|正文)/.test(suffix)?prefix.replace(/\s+P[1-4]\s+/g,' '):prefix);chinese=[meaning,suffix].filter((v,i,a)=>v&&a.indexOf(v)===i).join('\n');separated=true;
  }
 }
 // Never remove arbitrary tokens, guesses, labels or facts from the underlying record.
 const examples=arr(k.examples).length?k.examples:(String(k.meaning??'').includes('｜例：')?[String(k.meaning).split('｜例：')[1]]:[]);
 if(cn.test(english)&&/[A-Za-z]{2}/.test(english)&&!k.classification){
  const row=splitMixed(english);
  if(row.sentences.length&&row.sentences.some(x=>/[a-z]{2}\s+[a-zA-Z]+/.test(x))){
   return {raw,english:row.sentences.join(' '),chinese:[meaning,row.notes].filter(Boolean).join('\n'),separated:true,examples,sentences:row.sentences};
  }
 }
 if(/\.[ ]*\/\s*[A-Z]/.test(english)){
  const sentences=english.split(/(?<=[.!?])\s*\/\s*(?=[A-Z])/);
  return {english:sentences.join(' '),chinese,examples,separated:true,raw,sentences};
 }
 const sentences=typeof Intl.Segmenter==='function'&&!cn.test(english)?[...new Intl.Segmenter('en',{granularity:'sentence'}).segment(english)].map(x=>x.segment.trim()).filter(Boolean):[english];
 return {english,chinese,examples,separated,raw,sentences:sentences.length>1?sentences:[english]};
}
export const intentCategories=[
 ['grouping','审题与分组'],['intro','开头改写'],['overview','Overview'],
 ['trend','趋势表达'],['compare','比较与排序'],['number','数据描述'],
 ['structure','段落组织'],['grammar','语法与词汇'],['process','流程与地图']
];
const up=/\b(?:ris(?:e|es|ing|en)|rose|increas\w*|grew|grow\w*|climb\w*|surge\w*|upward)\b|上升|增长|上扬|升高/i;
const down=/\b(?:fall\w*|fell|decreas\w*|declin\w*|drop\w*|decreas\w*|downward|reduc\w*)\b|下降|减少|下跌|回落/i;
const sequenced=(text,a,b)=>{
 const x=text.match(a);if(!x)return false;const tail=text.slice(x.index+x[0].length),y=tail.match(b);
 return !!y&&/(?:before|then|followed by|afterwards|subsequently|and later|and then|until|后|随后|然后|再)/i.test(tail.slice(0,y.index));
};
const rules=[
 ['reversal',/^(?:先升后降|先上升后下降|先增长后下降|上升后下降|先增后减|rise then fall|increase then decrease|(?:rise|increase) and then (?:fall|decrease))$/i,k=>sequenced(k,up,down)],
 ['recovery',/^(?:先降后升|先下降后上升|下降后回升|先下降再上升|fall then rise|decrease then increase|recover(?:y)?|rebound)$/i,k=>sequenced(k,down,up)||/\b(?:recover\w*|rebound\w*)\b|回升|回暖/.test(k)],
 ['stable',/^(?:保持稳定|保持不变|基本不变|稳定|持平|平稳|remain stable|unchanged|stable)$/i,k=>/\b(?:stable|unchanged|constant|levelled off|remained steady)\b|保持稳定|不变|持平|平稳/.test(k)],
 ['increase',/^(?:上升|增长|急升|稳步增长|上升趋势|rise|increase|upward trend)$/i,k=>up.test(k)],
 ['decrease',/^(?:下降|减少|下跌|下降趋势|fall|decline|decrease|downward trend)$/i,k=>down.test(k)],
 ['fluctuate',/^(?:波动|起伏|fluctuation|fluctuate)$/i,k=>/\bfluctuat\w*\b|波动|起伏/.test(k)],
 ['peak',/^(?:峰值|达到峰值|最高点|peak|reach a peak)$/i,k=>/\bpeak\w*\b|峰值|最高点/.test(k)],
 ['trough',/^(?:谷值|最低点|trough)$/i,k=>/\btrough\b|谷值|最低点/.test(k)],
 ['multiple',/^(?:倍数|翻倍|两倍|倍数比较|twice|double|multiple)$/i,k=>/\b(?:twice|double\w*|three times|four times|times as)\b|倍数|翻倍|两倍/.test(k)],
 ['gap_narrow',/^(?:差距缩小|缩小差距|gap narrow|narrowing gap)$/i,k=>/\b(?:gap|difference)\b.{0,40}\bnarrow\w*\b|差距缩小|缩小差距/.test(k)],
 ['gap_widen',/^(?:差距扩大|扩大差距|gap widen|widening gap)$/i,k=>/\b(?:gap|difference)\b.{0,40}\bwiden\w*\b|差距扩大|扩大差距/.test(k)],
 ['share',/^(?:占比|比例|份额|account for|share|proportion)$/i,k=>/\b(?:account\w* for|made up|make up|proportion|share)\b|占比|份额/.test(k)],
 ['overview',/^(?:overview|总体概括|总体趋势|总览|概括|概述)$/i,k=>/^overall\b|总体而言|总的来说/.test(k)],
 ['prompt_paraphrase',/^(?:开头改写|题目改写|介绍图表|首段|introduction)$/i,k=>/\b(?:chart|graph|table|diagram)\b.{0,28}\b(?:illustrat\w*|show\w*|compar\w*|depict\w*)\b|介绍图表|题目改写/.test(k)]
];
function evidence(k){return fold([k.text,k.meaning,...arr(k.functions),...arr(k.keywords)].join(' '))}
export function resolveIntent(query){return rules.find(([,regexp])=>regexp.test(fold(query)))?.[0]||null}
export function inferredFeatures(k,explicit=[]){
 const t=evidence(k);return [...new Set([...explicit,...rules.filter(([, ,matches])=>matches(t)).map(([id])=>id)])];
}
export function intentMatch(k,id,explicit=[]){
 if(!id)return false;
 // A composite intent must be explicit or demonstrated by an ordered transition. Separate up/down tags alone don't qualify.
 return explicit.includes(id)||!!rules.find(([key])=>key===id)?.[2](evidence(k));
}
export function categoryMatches(k,id,explicit=[]){
 if(!id||id==='all')return true;
 const f=inferredFeatures(k,explicit),has=(...ids)=>ids.some(x=>f.includes(x)),kind=String(k.kind||''),p=arr(k.parts),text=evidence(k);
 switch(id){
 case 'grouping':return has('grouping')||/审题|分组/.test(kind+' '+text);
 case 'intro':return has('prompt_paraphrase')||p.includes('intro');
 case 'overview':return has('overview')||p.includes('overview');
 case 'trend':return has('increase','decrease','stable','fluctuate','peak','trough','recovery','reversal','level_off','change_extent','overtake')||arr(k.functions).includes('趋势');
 case 'compare':return has('higher_lower','rank','extreme','multiple','exact_difference','similar','gap_narrow','gap_widen','far_ahead','overtake','combined_compare')||/比较|对比|排名/.test(text);
 case 'number':return has('value_at','value_to','value_by','start_end','percentage_point','relative_change','approximation','range','share','combined_share','remainder','share_change','dominance')||/数值|数据|比例/.test(kind);
 case 'structure':return has('linking_chart','grouping','respectively','multi_time','with_clause','participle_result','linking')||/模板|范文|段落/.test(kind);
 case 'grammar':return has('tense','agreement','preposition','collocation','grammar','linking','article')||/词汇|单词|短语|语法/.test(kind);
 case 'process':return has('step_order','cycle','branch','transform','simultaneous','location','addition','expansion','replacement','retained','removal','relocation')||arr(k.forms).some(x=>['process','map'].includes(x));
 default:return false;
 }
}

// Derive missing data tags at read time. Explicit typed classifications take precedence.
const dataRules={
 level_off:/\blevel(?:led|ed|ling|ing)? off|趋于平稳/,
 overtake:/\bovert(?:ake|ook|aken)|surpass|反超|赶超/,
 change_extent:/\b(?:sharply|dramatically|gradually|steadily|slightly|significantly)\b|增幅|降幅|变化幅度/,
 value_at:/\b(?:stood|standing|remained|peaked|stable|was) at|引入数值/,
 value_to:/\b(?:rose|fell|grew|increased|declined|climbed|dropped|recovered)\b.{0,25}\bto\b|变化终点/,
 value_by:/\b(?:rose|fell|grew|increased|declined|dropped|decreased|higher|lower)\b.{0,24}\bby\b|变化量/,
 start_end:/\bfrom\s+(?:[£$]?\d|[xyz]\b|\[|\{).{0,55}\bto\s+(?:[£$]?\d|[xyz]\b|\[|\{)|起止值/,
 percentage_point:/percentage points?|百分点/,
 relative_change:/relative to|relative change|相对变化|百分比变化/,
 approximation:/approximately|roughly|about |nearly|just (?:under|over)|约数|大约/,
 range:/rang(?:ed|es|ing) from|between .+ and |范围/,
 combined_share:/made up|combined (?:share|proportion)|together,|合计/,
 remainder:/remaining|rest of|remainder|剩余|其余/,
 share_change:/(?:share|proportion|percentage).{0,50}(?:rose|fell|declined|increased)|份额变化/,
 dominance:/dominat|主导/,
 higher_lower:/(?:higher|lower|greater|smaller|larger|more|less) than|compared (?:with|to)|高于|低于/,
 rank:/ranked|rankings?|followed by|排名/,
 extreme:/highest|lowest|largest|smallest|最多|最少|最高|最低/,
 exact_difference:/exceeded|difference of|gap of|差值/,
 similar:/similar|almost equal|roughly the same|相近/,
 far_ahead:/well ahead|far (?:ahead|higher|exceeded|surpassed)|远超/,
 respectively:/respectively|分别/,
 multi_time:/(?:\b(?:19|20)\d\d\b.*){3}|多个时间点/,
 with_clause:/,\s*with\s+\S+.{0,45}(?:ing\b|at\b)|with 结构/,
 participle_result:/,\s*(?:reaching|rising|falling|accounting|representing|making up|overtaking)\b|分词补充/,
 combined_compare:/(?:combined|together).{0,100}(?:compared|than|whereas)|组合比较/
};
export function dataFeatures(k,explicit=[]){
 if(k.classification?.functions?.length)return [...new Set([...explicit,...k.classification.functions])];
 const t=fold([k.text,k.meaning,...arr(k.functions)].join(' '));
 const ids=new Set(inferredFeatures(k,explicit));
 for(const [id,re] of Object.entries(dataRules))if(re.test(t))ids.add(id);
 if(/after peaking.{0,60}(?:fell|declined|dropped)|先升后降/.test(t))ids.add('reversal');
 return [...ids];
}
function splitMixed(raw){
 const sentences=[],notes=[];
 for(const line of raw.split(/\n+|(?<=[.!?])\s*\/\s*(?=[A-Za-z])/)){
  const clean=line.trim().replace(/^(?:P[1-4]\s*)?(?:Body\s*[12]|Introduction|Overview)\s*[/／]\s*[\u3400-\u9fff]+\s*/i,'');
  if(!clean)continue;
  for(const part of clean.match(/[^\u3400-\u9fff。；：！？]+|[\u3400-\u9fff。；：！？]+/gu)||[]){
   const t=part.trim().replace(/^[/：:]\s*/,'');
   if(!t)continue;
   if(cn.test(t)||!/[a-zA-Z]{2}/.test(t)){notes.push(t);continue}
   const bits=t.split(/(?<=[.!?])\s+(?=[A-Z[])/).filter(Boolean);
   for(const b of bits)if(/[a-zA-Z]{2}/.test(b))sentences.push(b);
  }
 }
 return {sentences,notes:notes.join('')};
}

