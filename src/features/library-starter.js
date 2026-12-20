// Original practice material. Each bracket supplies a filled example for a typed slot.
const lines=`increase|稳步上升|The figure for [A:rail travel] rose steadily from [X:30%] to [Y:45%].|rose steadily|使用 from 和 to 交代起点和终点。
decrease|逐渐下降|[A:Car use] declined gradually to [X:28%] in [year:2015].|declined gradually|用 to 引出下降后的水平。
stable|保持不变|The proportion of [A:renters] remained stable at [X:32%].|remained stable at|适用于基本不变的水平。
fluctuate|区间波动|[A:Monthly sales] fluctuated between [X:200] and [Y:350] units.|fluctuated between|两个数表示反复波动的上下限。
peak|达到峰值|[A:Demand] peaked at [X:750] units in [year:2018].|peaked at|指出最高点及时间。
trough|降至谷底|[A:Attendance] hit a low of [X:1200] in [year:2011].|hit a low of|用于整个时段的最低值。
recovery|先降后升|[A:Sales] fell to [X:120] before recovering to [Y:190].|before recovering to|按发生顺序写谷值和回升后的数值。
reversal|先升后降|[A:Exports] rose to [X:90] tonnes before falling to [Y:60] tonnes.|before falling to|用 before 连接两个方向相反的变化。
level_off|趋于平稳|[A:Output] rose to [X:800] tonnes and then levelled off.|levelled off|先变化，随后进入平台期。
overtake|反超|[A:Online sales] overtook [B:store sales] in [year:2020].|overtook|只有相对排名发生逆转时使用。
change_extent|增幅最大|[A:Rail travel] recorded the largest increase, rising by [X:45%].|recorded the largest increase|比较变化量，区分增幅和最终排名。
value_at|引入数值|The figure for [A:Canada] stood at [X:48%] in [year:2010].|stood at|用 at 引出某一时点的值。
value_to|变化终点|The number of [A:visitors] increased to [X:8500].|increased to|to 后接最终值。
value_by|变化量|The number of [A:visitors] increased by [X:1500].|increased by|by 后接增量。
start_end|起止值|[A:Annual output] climbed from [X:120] tonnes in [start:2010] to [Y:180] tonnes in [end:2020].|climbed from|同时交代两年的数值和单位。
percentage_point|百分点|The share of [A:wind power] rose by [X:12] percentage points, from [Y:18%] to [Z:30%].|percentage points|两个百分比直接相减，结果用百分点。
relative_change|相对变化|[A:Revenue] grew by [X:50%] relative to its [year:2010] level.|relative to|用差值除以非零基期值。
approximation|约数|Approximately [X:45%] of [A:respondents] chose [B:public transport].|approximately|读图不能得到精确值时使用。
range|数值范围|The figures ranged from [X:15%] in [A:Italy] to [Y:52%] in [B:Norway].|ranged from|交代范围，不暗示时间变化。
share|占比|[A:Housing] accounted for [X:34%] of total expenditure.|accounted for|明确整体的口径。
combined_share|合计占比|Together, [A:food] and [B:housing] made up [X:58%] of the total.|together|合并同一总体中互不重叠的类别。
remainder|剩余占比|The remaining [X:16%] was spent on [A:transport].|the remaining|剩余比例应能由总量核算。
share_change|份额变化|The share of [A:solar power] increased from [X:8%] to [Y:21%].|the share of|比较两个时期的构成比例。
dominance|主导构成|[A:Coal] dominated the energy mix, accounting for [X:72%] of the total.|dominated|适用于某一项明显占主导的情形。
higher_lower|高低对比|The figure for [A:France] was higher than that for [B:Spain].|higher than that for|用 that 指代同一指标，保证比较对象一致。
rank|排名|[A:Germany] ranked second, with [X:26%] of the total.|ranked second|突出名次与相应的数值。
extreme|最大与最小|[A:Rent] was the largest expense, while [B:clothing] was the smallest.|the largest|对照同一组数据的两个极值。
multiple|倍数|The figure for [A:April] was twice that for [B:March].|twice that for|前者恰好是后者的两倍。
exact_difference|差值|[A:Imports] exceeded [B:exports] by [X:20] tonnes.|exceeded|by 加绝对差值和单位。
similar|数值接近|[A:Tea] and [B:coffee] recorded similar figures, at [X:31%] and [Y:33%] respectively.|similar figures|按前面对象出现的顺序给出数值。
gap_narrow|差距缩小|The gap between [A:urban] and [B:rural] areas narrowed from [X:20] to [Y:8] percentage points.|the gap narrowed|比较两期差距，第二期更小。
gap_widen|差距扩大|The gap between [A:bus] and [B:rail] fares widened to [X:3] dollars.|the gap widened|比较差距随时间扩大的情形。
far_ahead|显著领先|[A:Japan] was well ahead of [B:Italy], with [X:80] medals compared with [Y:35].|well ahead of|突出明显的领先优势。
respectively|分别对应|[A:France] and [B:Spain] recorded [X:45] and [Y:38] million visits respectively.|respectively|前后两组数据严格一一对应。
multi_time|多个时间点|[A:Output] rose from [X:50] units in [start:2000] to [Y:80] in [year:2010] and [Z:120] in [end:2020].|and then|同方向连续变化可省略重复单位。
with_clause|with 结构|[A:Bus travel] was the most popular option, with [X:46%] of respondents choosing it.|with respondents choosing|用 with 加名词和分词补充数字。
participle_result|分词补充|[A:Sales] rose sharply, reaching [X:5000] units in [year:2019].|reaching|分词与主句使用同一逻辑主语。
combined_compare|组合比较|Together, [A:coal] and [B:gas] supplied [X:70%] of the total, compared with [Y:30%] for renewables.|compared with|先合并再与另一组比较。
prompt_paraphrase|开头改写|The bar chart compares [A:five cities] in terms of [B:annual rainfall].|in terms of|说明图表、对象与指标。
overview|整体概括|Overall, [A:rail travel] gained popularity, whereas [B:car use] declined.|whereas|概述两组相反趋势。
step_order|流程顺序|Once [A:the beans] have been dried, they are transported to [B:a processing plant].|once|表示前一步完成后进入下一步。
replacement|地图替换|[A:The warehouse] was replaced by [B:a public park].|was replaced by|从原有建筑角度描述变化。`;
const words={increase:'rise',decrease:'decline',stable:'stable',fluctuate:'fluctuate',peak:'peak',trough:'trough',recovery:'recover',overtake:'overtake',share:'proportion',dominance:'dominate',multiple:'twice',exact_difference:'exceed',gap_narrow:'narrow',gap_widen:'widen',remainder:'remainder',rank:'rank'};
export function starterPacket(){
 const items=[];
 for(const line of lines.split('\n')){
  const [id,label,raw,phrase,rule]=line.split('|'),slots=[];
  const pattern=raw.replace(/\[(\w+):([^\]]+)\]/g,(_,key)=>{slots.push({key,required:true,type:/^(start|end|year)$/.test(key)?'year':/^[XYZ]$/.test(key)?'value':'subject'});return '{{'+key+'}}'});
  const example=raw.replace(/\[\w+:([^\]]+)\]/g,'$1');
  const special={step_order:['process'],replacement:['map'],prompt_paraphrase:['bar']};
  const forms=special[id]||['line','bar','pie','table','mixed'];
  const logic=id==='step_order'?['process']:id==='replacement'?['spatial']:/^(increase|decrease|fluctuate|stable|peak|trough|recovery|reversal|level_off|overtake|change_extent|value_to|value_by|start_end|percentage_point|relative_change|share_change|gap_narrow|gap_widen|multi_time|participle_result|overview)$/.test(id)?['dynamic','mixed']:['static','dynamic','mixed'];
  const paragraphs=[id==='prompt_paraphrase'?'intro':id==='overview'?'overview':'body'];
  for(const [type,en] of [['sentence_pattern',pattern],['phrase',phrase],['word',words[id]]]){
   if(!en||type==='phrase'&&(!phrase.includes(' ')||!example.toLowerCase().includes(phrase)))continue;
   const externalId='wl4-'+id+'-'+type;
   items.push({externalId,type,titleZh:label,content:{en,zh:label+' · '+rule,originalText:en},classification:{forms,logic,paragraphs,subtypes:[],scope:{forms:'specific',logic:'specific',paragraphs:'specific',subtypes:'general'},functions:[id],priority:type==='sentence_pattern'?'essential':'advanced'},usage:{conditions:[rule],restrictions:[],units:[],requiredFacts:[],grammarNotes:[]},slots:type==='sentence_pattern'?slots:[],sources:[{documentExternalId:'wl4',blockId:externalId,quote:en}],examples:[{en:example,zh:'',origin:'editor'}],match_phrases:type==='sentence_pattern'?[]:[en],reviewStatus:'approved'});
  }
 }
 return {format:'writing-lab-corpus-2',schemaVersion:'2.0',taxonomyVersion:'2.0.0',batchExternalId:'wl4',documents:[{externalDocumentId:'wl4',title:'Writing Lab · 原创练习',fileName:'Writing Lab 4.0'}],items,groups:[],relations:[]};
}


export function prepareLibrary(state,mode,{parseCorpus,mergeCorpus,uid,validate}){
 if(!['clear','replace','supplement'].includes(mode))throw Error('未选择操作');
 const next=structuredClone(state);
 if(mode!=='supplement'){
  for(const field of ['resources','knowledge','knowledgeGroups','knowledgeRelations','importBatches','libraryEvents'])next[field]=[];
  // Keep personal progress and memos only. No source text or reversible batch snapshots.
  next.knowledgeLinks=next.knowledgeLinks.map(l=>({...l,detached:true}));
 }
 if(mode!=='clear'){
  const items=parseCorpus(starterPacket()).map(k=>({...k,reviewStatus:'approved'}));
  const existing=new Set(next.knowledge.filter(k=>!k.deleted).map(k=>k.externalId));
  mergeCorpus(next,items.filter(k=>!existing.has(k.externalId)),null,uid);
 }
 validate(next);return next;
}
export function resetMarkup(s){
 const n=s.knowledge.length,active=s.knowledge.filter(k=>!k.deleted).length;
 return '<div class="dialog-head"><h2>重建学习资料库</h2><button type="button" data-action="close">取消</button></div>'+
 '<p>当前浏览器共有 '+n+' 条资料，含 '+(n-active)+' 条归档，另有 '+s.resources.length+' 个来源文件。</p>'+
 '<p>清空会永久删除本地资料、归档、来源文件、导入快照和资料库使用记录，无法在站内撤销。保留作文、批改、错词、个人笔记和复习进度。旧收藏只保留个人备注和学习状态，原语料与来源将不可查看。</p>'+
 '<fieldset id="lib-reset-options"><legend>选择操作</legend><label><input type="radio" name="lib-install" value="supplement">只补充新版语料，保留现有资料</label><label><input type="radio" name="lib-install" value="replace">永久清空旧资料并安装新版语料</label><label><input type="radio" name="lib-install" value="clear">只永久清空，不安装语料</label></fieldset>'+
 '<p class="muted">新版含 '+starterPacket().items.length+' 条原创 Task 1 句型、短语和单词，覆盖 38 项数据特征。例句数字用于练习。</p>'+
 '<button type="button" class="primary" id="lib-install-confirm" disabled>请先选择操作</button><p id="lib-install-error" role="alert"></p>';
}

