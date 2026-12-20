import {resolveIntent,intentMatch,dataFeatures} from '../shared/library-intent.js';
// Resource Library 2.0: additive adapter; never rewrites historical essay or knowledge IDs.
export const taxonomyVersion='2.0.0';
export const groups=[
 ['structure','审题与结构',[['prompt_paraphrase','开头改写','介绍图表|改写|首段'],['grouping','审题分组','分组|审题|段落组织'],['overview','概括','概述|Overview|整体变化'],['linking_chart','衔接','切换第二图|转向另一组|衔接']]],
 ['trend','趋势与特殊数据点',[['increase','上升','增长|急升|rise|increase|surge'],['decrease','下降','减少|急降|fall|decline|drop'],['stable','稳定','平稳|unchanged|stable'],['fluctuate','波动','fluctuation|fluctuate'],['peak','峰值','最高点|peak'],['trough','谷值','最低点|trough'],['recovery','先降后升','回暖|恢复|recover|rebound'],['reversal','先升后降','反转|reversal'],['level_off','趋于平稳','level off|levelling off'],['overtake','反超','赶超|交叉|overtake|overtook'],['change_extent','变化幅度','变化速度|增幅|降幅']]],
 ['number','数值与比例',[['value_at','引入数值','数值|stood at'],['value_to','变化终点','终点|to X'],['value_by','变化幅度数值','by X'],['start_end','起止值','from X to Y'],['percentage_point','百分点','percentage points|pp'],['relative_change','相对变化','relative change|百分比变化'],['approximation','约数','近似|approximately|roughly'],['range','范围','ranged from'],['share','占比','比例|份额|account for|make up'],['combined_share','合计','合计占比|combined'],['remainder','剩余','remainder|remaining'],['share_change','份额变化','占比变化'],['dominance','主要构成','主导|主要由…构成']]],
 ['compare','比较与排名',[['higher_lower','比较','对比|高低|higher than|lower than'],['rank','排名','排序|ranked'],['extreme','极值','最高|最低|largest|smallest'],['multiple','倍数','翻倍|twice|double|倍数变化'],['exact_difference','差值','差距|exceeded|difference'],['similar','相近','相似|similar'],['gap_narrow','差距缩小','narrowed'],['gap_widen','差距扩大','widened'],['far_ahead','显著领先','远超|far surpassed']]],
 ['combined','复杂数据组合',[['respectively','分别对应','分别|对应|respectively'],['multi_time','多个时间点','连续比较|多时间点'],['with_clause','with 结构','with结构'],['participle_result','分词补充','分词|非谓语'],['combined_compare','组合比较','复杂比较']]],
 ['process','流程与过程',[['step_order','流程顺序','顺序|流程衔接'],['cycle','自然过程','循环|自然循环'],['branch','分支','分流'],['transform','转化','转换'],['simultaneous','同时','同步']]],
 ['map','地图与位置',[['location','位置','方位|地图|location'],['addition','新增','增建'],['expansion','扩建','扩大'],['replacement','替换','改建'],['retained','保留','unchanged'],['removal','拆除','移除'],['relocation','搬迁','迁移']]],
 ['grammar','语法与用法',[['tense','时态','tense'],['agreement','主谓一致','agreement'],['preposition','介词','at to by from'],['collocation','搭配','词汇|collocation'],['grammar','语法','句式|语法规则'],['linking','连接词','转折|让步|衔接'],['article','冠词','article']]]
];
export const features=groups.flatMap(([group,,list])=>list.map(([id,label,aliases])=>({id,label,group,aliases:aliases.split('|')})));
export const forms=['line','bar','pie','table','mixed','process','map','diagram','other'];
export const logics=['dynamic','static','mixed','process','spatial'];
export const parts=['intro','overview','body','body1','body2','other','general'];
export const subtypes=['dynamic_line','dynamic_bar','dynamic_pie','dynamic_table','static_bar','static_pie','static_table','mixed_dd','mixed_ss','mixed_ds','manufacturing','natural_cycle','natural_linear','map_change','map_layout'];
export const kinds={method:'审题方法',essay_template:'写作模板',paragraph_template:'段落模板',sentence_pattern:'功能句式',phrase:'短语',word:'单词',grammar_rule:'语法规则',grammar_example:'语法示例',data_rule:'数值表达规则',model_essay:'范文',question_asset:'题目资料'};
const fold=x=>String(x??'').normalize('NFKC').toLowerCase().trim().replace(/\s+/g,' ');
const cn=/[\u3400-\u9fff]/u;
const array=(x,allowed,name)=>{if(!Array.isArray(x)||x.length>100||x.some(v=>typeof v!=='string'||(allowed&&!allowed.includes(v))))throw Error(name+' 分类无效');return [...new Set(x)]};
function str(x,name,max=30000,empty=false){if(typeof x!=='string'||x.length>max||(!empty&&!x.trim()))throw Error(name+' 字段无效');return x.trim()}
const featureByAlias=new Map(),featureById=new Map(features.map(f=>[f.id,f]));for(const f of features)for(const alias of [f.id,f.label,...f.aliases]){const key=fold(alias),list=featureByAlias.get(key)||[];if(!list.includes(f.id))list.push(f.id);featureByAlias.set(key,list)}
export function featureIds(tags=[]){return [...new Set(tags.flatMap(t=>featureByAlias.get(fold(t))||[]))]}
export function qualityFlags(k){
 const out=[],t=String(k.text||'');
 if(!/[A-Za-z]{2}/.test(t)&&!['语法规则','数值表达规则','审题方法','题目资料'].includes(k.kind))out.push('独立中文或非语料');
 if(/(?:返回目录|IELTS TASK 1\s*\/\s*STUDY GUIDE|目录\s*\/\s*Contents)/i.test(t))out.push('目录或页眉页脚');
 if((t.match(/(?:line graph|bar chart|pie charts?|table)\s*:/gi)||[]).length>1||(/中文[：:]/.test(t)&&cn.test(t)))out.push('疑似多表达或中英混合');
 if((k.forms||[]).some(x=>!forms.includes(x))||(k.logic||[]).some(x=>!logics.includes(x))||(k.parts||[]).some(x=>!parts.includes(x)))out.push('未知分类');
 if(t.length>800&&!['范文','写作模板','审题方法','题目资料'].includes(k.kind))out.push('疑似长文本，需要拆分');
 return out;
}
export function isUsable(k){return !k.deleted&&(!k.reviewStatus||k.reviewStatus==='approved')&&!qualityFlags(k).length}
export function dimensionMatches(k,field,value){if(!value||value==='all')return true;const values=k[field]||[],scope=k.classification?.scope?.[{forms:'forms',logic:'logic',parts:'paragraphs',subtypes:'subtypes'}[field]];if(scope==='general')return true;if(scope==='unknown'||!values.length)return false;return values.includes(value)||(field==='parts'&&((['body1','body2'].includes(value)&&values.includes('body'))||(value==='body'&&values.some(x=>['body1','body2'].includes(x)))))}
export function searchLibrary(records,{query='',form='all',logic='all',part='all',kind='all',saved='all',priority='all',func='all',feature='all',source='all',mastery='all',pending=false,subtype='all'}={},links=[],kindOf=k=>k.kind){
 const linkBy=new Map(links.map(l=>[l.knowledgeId,l]));const terms=fold(query).split(' ').filter(Boolean),intent=resolveIntent(query);
 const ranked=[];
 for(const k of records){if(k.deleted)continue;const usable=isUsable(k);if(pending?usable:!usable)continue;
  const ids=feature!=='all'||terms.length?dataFeatures(k,featureIds(k.functions||[])):featureIds(k.functions||[]),l=linkBy.get(k.id);
  if(!dimensionMatches(k,'forms',form)||!dimensionMatches(k,'logic',logic)||!dimensionMatches(k,'parts',part)||!dimensionMatches(k,'subtypes',subtype))continue;
  if(kind!=='all'&&kindOf(k)!==kind||priority!=='all'&&k.priority!==priority||saved!=='all'&&(saved==='yes')!==!!l?.saved||mastery!=='all'&&(l?.mastery||'未学习')!==mastery||source!=='all'&&!(k.sources||[]).some(s=>s.resourceId===source||s.file===source||s.title===source))continue;
  if(func!=='all'&&!((k.functions||[]).includes(func)||ids.includes(func)))continue;
  if(feature!=='all'&&!ids.includes(feature))continue;
  let primary='';if(terms.length){const fx=ids.map(id=>featureById.get(id)).filter(Boolean),aliases=fx.flatMap(f=>[f.id,f.label,...f.aliases]);primary=fold([k.title,k.text,k.meaning].join(' '));const hay=fold([primary,k.condition,k.kind,k.priority,...(k.functions||[]),...(k.keywords||[]),...(k.examples||[]),...aliases,...(k.sources||[]).map(s=>s.title+' '+s.file)].join(' '));if(!terms.every(t=>hay.includes(t))&&!intentMatch(k,intent,ids))continue;}
  const score=(intent&&intentMatch(k,intent,ids)?(featureIds(k.functions||[]).includes(intent)?70:45):0)+(k.priority==='必背'?2:0)+(query&&primary.includes(fold(query))?100:0)+terms.filter(t=>primary.includes(t)).length*10+(logic!=='all'&&k.logic?.includes(logic)?8:0)+(form!=='all'&&k.forms?.includes(form)?8:0);
  ranked.push({k,score});
 }
 return ranked.sort((a,b)=>b.score-a.score).map(x=>x.k)
}
export function parseCorpus2(x){
 if(x?.format!=='writing-lab-corpus-2'||x.schemaVersion!=='2.0'||x.taxonomyVersion!==taxonomyVersion||!Array.isArray(x.items)||x.items.length>5000||!Array.isArray(x.documents)||!Array.isArray(x.groups)||!Array.isArray(x.relations))throw Error('Corpus-2 版本或结构无效');
 str(x.batchExternalId,'批次 ID',200);const docs=new Map(),seen=new Set();
 for(const d of x.documents){const id=str(d.externalDocumentId,'文件 ID',200);if(docs.has(id))throw Error('文件 ID 重复');str(d.fileName,'文件名',240);str(d.title,'来源标题',300);if(d.sha256!=null&&!/^[a-f0-9]{64}$/i.test(d.sha256))throw Error('文件 hash 无效');if(d.actualPageCount!=null&&(!Number.isInteger(d.actualPageCount)||d.actualPageCount<1||d.actualPageCount>200))throw Error('PDF 页数无效');docs.set(id,d)}
 const result=x.items.map(k=>{
  const id=str(k.externalId,'知识 ID',200);if(seen.has(id))throw Error('知识 ID 重复');seen.add(id);if(!Object.hasOwn(kinds,k.type))throw Error('未知知识类型');
  const c=k.classification||{},scope=c.scope||{},f=array(c.forms,forms,'图表'),l=array(c.logic,logics,'逻辑'),p=array(c.paragraphs,parts,'段落'),sub=array(c.subtypes,subtypes,'细分题型'),fn=array(c.functions,features.map(f=>f.id),'功能');
  for(const [key,values] of Object.entries({forms:f,logic:l,paragraphs:p,subtypes:sub})){if(!['specific','general','unknown'].includes(scope[key])||(scope[key]==='specific')!==!!values.length)throw Error('scope 与分类不一致：'+key)}
  if(!['essential','advanced','extension','unknown'].includes(c.priority))throw Error('优先级无效');
  const en=str(k.content?.en,'英文',30000,['method','grammar_rule','data_rule','question_asset'].includes(k.type)),zh=str(k.content?.zh,'中文',30000,true);
  const originalText=str(k.content?.originalText,'原始文本',30000);const u=k.usage||{},cond=array(u.conditions,null,'条件'),restr=array(u.restrictions,null,'限制');
  for(const key of ['units','requiredFacts','grammarNotes'])array(u[key],null,key);
  if(!['pending','needs_source','approved','rejected'].includes(k.reviewStatus))throw Error('审核状态无效');
  const slots=k.slots||[];if(!Array.isArray(slots)||slots.length>30||slots.some(s=>!s||!/^[a-z][a-z0-9_]*$/i.test(s.key)||!['subject','value','year','unit','category','free_text'].includes(s.type)||typeof s.required!=='boolean')||new Set(slots.map(s=>s.key)).size!==slots.length)throw Error('变量定义无效');
  if([...en.matchAll(/\{\{([a-z0-9_]+)\}\}/gi)].some(m=>!slots.some(s=>s.key===m[1])))throw Error('变量缺少定义');
  if(!Array.isArray(k.sources)||!k.sources.length||k.sources.length>20)throw Error('缺少来源');
  const sources=k.sources.map(s=>{const d=docs.get(s.documentExternalId);if(!d)throw Error('来源文件 ID 不存在');if(s.pageIndex!=null&&(!Number.isInteger(s.pageIndex)||s.pageIndex<1||(d.actualPageCount!=null&&s.pageIndex>d.actualPageCount)))throw Error('源页码超限');str(s.blockId,'来源块',200);str(s.quote,'来源引文',30000,true);return {title:d.title,file:d.fileName,page:s.pageIndex??null,externalId:id,hash:d.sha256||null,printedPage:s.printedPage??null,blockId:s.blockId,quote:s.quote,pageCount:d.actualPageCount??null,resourceId:null}});
  if(!Array.isArray(k.examples)||k.examples.length>50||k.examples.some(e=>!e||typeof e.en!=='string'||typeof e.zh!=='string'||!['source','editor','ai_suggestion'].includes(e.origin)))throw Error('例句格式无效');
  const old={externalId:id,title:str(k.titleZh,'标题',300),text:en||zh,meaning:zh,condition:[...cond,...restr.map(t=>'不适用：'+t)].join('；'),kind:kinds[k.type],forms:f,logic:l,parts:p,subtypes:sub,functions:fn.map(id=>features.find(f=>f.id===id).label),keywords:[],examples:k.examples.map(e=>e.en+(e.zh?' — '+e.zh:'')+(e.origin==='source'?'':'（整理者补充）')),match_phrases:array(k.match_phrases||[],null,'match_phrases'),priority:{essential:'必背',advanced:'进阶',extension:'拓展',unknown:''}[c.priority],origin:'corpus-2',page:sources[0].page,source:sources[0].title,file:sources[0].file,classification:c,content:{en,zh,originalText},usage:u,slots,sourceRefs:sources,reviewStatus:k.reviewStatus==='rejected'?'rejected':'pending',externalReviewStatus:k.reviewStatus,type:k.type};
  if(qualityFlags(old).length)old.reviewStatus='pending';return old;
 });
 const groupSeen=new Set();for(const g of x.groups){if(!g||typeof g.groupId!=='string'||typeof g.title!=='string'||typeof g.type!=='string'||groupSeen.has(g.groupId)||!Array.isArray(g.memberIds)||g.memberIds.some(id=>!seen.has(id)))throw Error('模板组引用无效');groupSeen.add(g.groupId)}
 const relSeen=new Set();for(const r of x.relations){if(!r||typeof r.relationId!=='string'||relSeen.has(r.relationId)||!['related','variant_of','uses_word','exemplifies','part_of','conflicts_with','supersedes'].includes(r.type)||!seen.has(r.from)||!seen.has(r.to)||r.from===r.to)throw Error('知识关系引用无效');relSeen.add(r.relationId)}
 return result;
}
export function calculateData(a,b,mode){if(a===''||b===''||!Number.isFinite(Number(a))||!Number.isFinite(Number(b)))throw Error('请输入有效数值');a=Number(a);b=Number(b);if(mode==='percent'&&(a<0||b<0||a>100||b>100))throw Error('百分比须在0–100之间');const round=n=>Number(n.toFixed(6));return {difference:round(b-a),relative:a===0?null:round((b-a)/a*100),ratio:a===0?null:round(b/a),unit:mode==='percent'?'percentage points':'units'}}
export function fillTemplate(k,values){const slots=k.slots||[];let text=k.text;for(const s of slots){const val=String(values[s.key]??'').trim();if(s.required&&!val)throw Error('请填写 '+s.key);if(s.type==='value'&&!/^[+-]?(?:\d+(?:,\d{3})*(?:\.\d+)?|\.\d+)(?:%|\s+[a-zA-Z]+)?$/.test(val))throw Error('数值格式无效：'+s.key);if(s.type==='year'&&!/^\d{4}$/.test(val))throw Error('年份格式无效');text=text.split('{{'+s.key+'}}').join(val)}if(/\{\{.+?\}\}/.test(text))throw Error('仍有未填写变量');return text}

// Self-contained structured export for the current filtered set. Binary sources remain local.
export function exportCorpus2(state,records,batchExternalId){
 const documents=new Map(),items=[],ids=new Set(records.map(k=>k.id));
 const arr=(v,allowed)=>[...new Set((Array.isArray(v)?v:[]).filter(x=>typeof x==='string'&&(!allowed||allowed.includes(x))))];
 const getDoc=s=>{
  const r=state.resources.find(r=>r.id===s.resourceId),key=r?.hash||s.hash||r?.id||s.file||s.title||'local-notes';
  if(!documents.has(key)){documents.set(key,{externalDocumentId:'document-'+(documents.size+1),fileName:r?.name||s.file||'个人知识.json',title:s.title||r?.name||'个人知识',sha256:r?.hash||s.hash||null,actualPageCount:r?.pageCount||s.pageCount||null,origin:r||s.file?.endsWith('.pdf')?'pdf':'manual'})}
  return documents.get(key);
 };
 for(const k of records){
  const type=Object.hasOwn(kinds,k.type)?k.type:Object.keys(kinds).find(t=>kinds[t]===k.kind)||(k.kind==='核心词汇'?'word':'sentence_pattern');
  const values={forms:arr(k.forms,forms),logic:arr(k.logic,logics),paragraphs:arr(k.parts,parts),subtypes:arr(k.subtypes,subtypes)},scope=Object.fromEntries(Object.entries(values).map(([n,v])=>[n,v.length?'specific':k.classification?.scope?.[n]==='general'?'general':'unknown']));
  const raw=(k.sources?.length?k.sources:[{title:'个人知识'}]),sources=raw.map((s,i)=>({documentExternalId:getDoc(s).externalDocumentId,pageIndex:s.page??null,printedPage:s.printedPage!=null?String(s.printedPage):null,blockId:s.blockId||'local-'+k.id+'-'+i,quote:s.quote||k.content?.originalText||k.text,origin:'source'}));
  const en=['method','data_rule','grammar_rule','question_asset'].includes(type)&&!/[A-Za-z]{2}/.test(k.text)?'':k.text,zh=k.meaning||(!en?k.text:'');
  items.push({externalId:k.id,type,titleZh:k.title||k.text.slice(0,100),content:{en,zh,originalText:k.content?.originalText||k.text},classification:{...values,scope,functions:featureIds(k.functions),priority:{'必背':'essential','进阶':'advanced','拓展':'extension'}[k.priority]||'unknown'},usage:{conditions:k.usage?.conditions||[k.condition].filter(Boolean),restrictions:arr(k.usage?.restrictions),units:arr(k.usage?.units),requiredFacts:arr(k.usage?.requiredFacts),grammarNotes:arr(k.usage?.grammarNotes)},slots:k.slots||[],examples:arr(k.examples).map(en=>({en,zh:'',origin:'editor'})),match_phrases:arr(k.match_phrases),sources,reviewStatus:isUsable(k)?'approved':'pending'});
 }
 const obj={format:'writing-lab-corpus-2',schemaVersion:'2.0',taxonomyVersion,batchExternalId,documents:[...documents.values()],items,groups:(state.knowledgeGroups||[]).map(g=>({groupId:g.id,title:g.title,type:g.type,memberIds:g.memberIds.filter(id=>ids.has(id))})).filter(g=>g.memberIds.length),relations:(state.knowledgeRelations||[]).filter(r=>ids.has(r.from)&&ids.has(r.to)).map(r=>({relationId:r.id,from:r.from,to:r.to,type:r.type}))};parseCorpus2(obj);return obj;
}
export {dataFeatures};
