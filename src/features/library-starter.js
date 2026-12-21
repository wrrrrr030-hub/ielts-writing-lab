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
 addChoices(items);
 return {format:'writing-lab-corpus-2',schemaVersion:'2.0',taxonomyVersion:'2.0.0',batchExternalId:'wl4',documents:[{externalDocumentId:'wl4',title:'Writing Lab · 原创练习',fileName:'Writing Lab 4.1'}],items,groups:[],relations:[]};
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
 return '<div class="dialog-head"><h2>内置语料与清空</h2><button type="button" data-action="close">取消</button></div>'+
 '<p>当前浏览器共有 '+n+' 条资料，含 '+(n-active)+' 条归档，另有 '+s.resources.length+' 个来源文件。</p>'+
 '<p>清空会永久删除本地资料、归档、来源文件、导入快照和资料库使用记录，无法在站内撤销。保留作文、批改、错词、个人笔记和复习进度。旧收藏只保留个人备注和学习状态，原语料与来源将不可查看。</p>'+
 '<fieldset id="lib-reset-options"><legend>选择操作</legend><label><input type="radio" name="lib-install" value="supplement">恢复缺失内置语料，保留现有资料</label><label><input type="radio" name="lib-install" value="replace">永久清空旧资料并安装新版语料</label><label><input type="radio" name="lib-install" value="clear">只永久清空，不安装语料</label></fieldset>'+
 '<p class="muted">网站内置 '+starterPacket().items.length+' 条原创 Task 1 句型、短语和单词，覆盖 38 项数据特征、流程与地图表达及 16 种题型情境。例句数字用于练习。首次使用自动加载；删除后不会自动恢复。只有主动恢复才会重新补充。</p>'+
 '<button type="button" class="primary" id="lib-install-confirm" disabled>请先选择操作</button><p id="lib-install-error" role="alert"></p>';
}


// Each row contains a stable feature key and three usage/example pairs.
const practice=`increase|小幅增长，用 by 标增量|[Sales] edged up by [2%].|短期陡升才用 surge|[Demand] surged to [900 units] in [June].|名词结构，主语放在 in 后|There was a marked rise in [rail use] between [2010] and [2020].
decrease|小幅下降，终值放在 to 后|[Attendance] dipped to [850] in [May].|快速大幅下跌|[Revenue] plunged by [40%] in [one year].|名词结构，强调跌幅|There was a fall of [600] in the number of [visitors].
stable|全程数值完全相同|[Output] remained constant at [40 tonnes] throughout the period.|允许轻微偏差|[Demand] showed little variation over [the decade].|只比较首尾，不推断中间|[Sales] ended the period at their initial level of [200 units].
fluctuate|围绕中心值来回变化|[The rate] fluctuated around [6%].|波动伴随上升|Despite some fluctuations, [sales] rose overall.|大幅反复变化|There were pronounced fluctuations in [monthly rainfall] during [the summer].
peak|用名词突出峰值|[Output] reached a peak of [80 tonnes] in [May].|先写峰值再写回落|After peaking at [90%], [the rate] fell to [65%].|强调最高点出现的时间|[Sales] were at their highest in [July].
trough|最低值后回升|After bottoming out at [18%], [the rate] rose to [24%].|突出低点发生时间|[Prices] were at their lowest in [March].|以时间作主语|[June] saw the lowest [rainfall] of the year, at [12 mm].
recovery|短暂下滑后反弹|After a brief dip, [sales] rebounded to [500 units].|恢复到初始值|[Output] fell in [May] but returned to its original level in [July].|仅收复部分跌幅|[Exports] fell from [90] to [60 tonnes] and then recovered slightly to [65 tonnes].
reversal|用分词压缩第一阶段|Having risen to [70%], [the share] dropped to [55%].|名词结构连接两个变化|A rise in [demand] was followed by a sharp decline.|先升后跌至低于起点|[Output] initially increased but finished below its starting level.
level_off|下跌后企稳|[Demand] fell before stabilising at [600 units].|上升后进入平台期|[Sales] reached a plateau of [800 units] in [May].|说明平台持续多久|After an initial rise, [prices] remained steady for [three years].
overtake|先落后再领先|Initially behind [Italy], [Spain] moved ahead in [2018].|从被超越者写|[Coal] was overtaken by [gas] in [2010].|反超并保持领先|[Rail] surpassed [road transport] in [2015] and retained the lead thereafter.
change_extent|比较降幅|[Coal] experienced the steepest decline of all [five fuels].|比较最小变动|[Rent] changed the least, rising by just [1%].|比较增幅，口径一致|The increase in [fares] was twice that in [wages].
value_at|对象后置|In [2010], the figure for [France] was [32%].|总数用 totalled|[Exports] totalled [80 million dollars] in [May].|平均数有明确依据|[Households] spent an average of [£50] per week on [food].
value_to|下降终点|[Output] dropped to [15 tonnes] in [July].|期末数值|By [2020], [the rate] had reached [40%].|预测终点|[Demand] is projected to climb to [900 units] by [2040].
value_by|减少的数量|[Sales] fell by [300 units] in [May].|用 of 引出增量|[The city] recorded an increase of [800] in its population.|强调净变化|Over the period as a whole, [output] grew by [40 tonnes].
start_end|对照首尾|At the start of the period, [output] stood at [40 tonnes], compared with [65 tonnes] at the end.|下降方向|[Sales] fell from [900] to [600 units] over [five years].|首尾相同，中间有波动|[The rate] began and ended the period at [5%], despite fluctuations in between.
percentage_point|下降的百分点|[The rate] dropped from [30%] to [22%], a fall of [8] percentage points.|横向比较百分比|The figure for [men] was [6] percentage points higher than that for [women].|不足一个百分点|[Unemployment] fell by half a percentage point to [4%].
relative_change|相对降幅，基期非零|[Costs] fell by a quarter, from [£80] to [£60].|基期翻倍时增幅为百分之百|[Revenue] doubled from [£3 million] to [£6 million].|相对基年比较|In [2020], [output] was [20%] higher than in [2010].
approximation|略低于界限|Just under [half] of [all households] owned [a car].|略高于界限|A little over [30%] of [students] chose [science].|整数附近的估读|Around [500] people visited [the museum] each day.
range|所有值都在区间内|All [six figures] lay between [20%] and [35%].|强调区间较窄|[Prices] varied within a narrow range of [£10] to [£12].|明确最大最小差|The highest and lowest [scores] were [15 points] apart.
share|用构成动词|[Services] made up [60%] of [total output].|从整体出发|[A quarter] of [the budget] went to [education].|用分数描述类别|[Cyclists] represented [one fifth] of [all commuters].
combined_share|合并后超过一半|[Rent] and [food] together accounted for over half of [total spending].|合并份额作主语|The combined share of [gas] and [coal] was [65%].|两项相加恰好等于另一项|Taken together, [A] and [B] accounted for the same proportion as [C].
remainder|扣除已述类别|[Other sources] supplied the remaining [12%] of [electricity].|其余由两类平分|The rest was split equally between [gas] and [coal].|先写主要部分再补余量|[Rail] accounted for [80%] of journeys, with [buses] making up the balance.
share_change|份额下降|[Coal] fell from [40%] to [25%] of [the energy mix].|份额翻倍|The proportion of [renters] doubled to [30%].|总量上升但份额下降|Although [car sales] rose, their share of [total sales] declined.
dominance|最大类别不到半数|[Rent] was the largest single item, accounting for [38%] of [spending].|绝对多数超过一半|More than half of [the electricity] came from [coal].|两项占主导|[Food] and [rent] together constituted the bulk of [household expenditure].
higher_lower|比较同一指标|[Spain] recorded a lower [literacy rate] than [France].|并列数值|[Output] stood at [50 tonnes] in [Italy], against [30 tonnes] in [Greece].|前置较高数值|At [72%], the figure for [men] exceeded that for [women].
rank|按降序写前两名|[France] came first, followed by [Italy].|居中排名|[Spain] ranked third among the [six countries].|并列第一|[Canada] and [Japan] shared first place, each with [30 medals].
extreme|最高值和最低值|[Sweden] recorded the highest [rate] and [Italy] the lowest.|最少数量|[March] had the fewest [visitors], at [450].|最大值对照其余所有值|At [80%], [Norway] had the highest [employment rate] in the group.
multiple|可数名词用 as many|[France] received three times as many [visitors] as [Spain].|不可数名词用 as much|[Italy] consumed twice as much [water] as [Greece].|从较小一方写|[Output] in [May] was half that in [June].
exact_difference|从较小一方写差值|[Spain] produced [20 tonnes] less [steel] than [Italy].|用 gap 比较同单位|There was a gap of [£50] between [the two monthly rents].|人数差用 fewer|[Rome] attracted [600] fewer [visitors] than [Paris].
similar|约等而非完全相同|The figures for [Spain] and [France] were almost identical.|两项完全一致|[Tea] and [coffee] each accounted for [25%] of [sales].|两项接近同一基准|Both [rates] were close to [40%].
gap_narrow|以差距作主语|The difference between [the two rates] fell to [3 percentage points].|落后方追平|[Spain] caught up with [Italy] in [2010].|仍然领先但优势缩小|[France] retained its lead over [Spain], although the margin fell by [half].
gap_widen|以领先方作主语|[France] extended its lead over [Spain] to [20 medals].|差距扩大一倍|The gap between [the two figures] doubled to [10 units].|双方增长速度不同|[Sales] rose faster in [Italy] than in [Spain], widening the gap between them.
far_ahead|远高于其他类别|[Rent] was by far the largest [expense].|突出第二名|[France] led by a wide margin, with [Italy] a distant second.|与最接近的对手比较|[Rail] carried more than twice as many passengers as its nearest rival, [bus transport].
respectively|两个对象对应两个数|The figures for [tea] and [coffee] were [20%] and [35%] respectively.|三组严格对应|[A], [B] and [C] accounted for [40%], [35%] and [25%] respectively.|不使用 respectively 的替代|[Italy] recorded [20 million visits], compared with [15 million] for [Spain].
multi_time|中途反转|[Sales] rose from [40] to [60 units] in [May], then fell to [50] in [June].|首尾加中间平台|[Output] reached [80 tonnes] in [2010], held steady until [2015] and then doubled.|过去与预测衔接|[Demand] grew between [2000] and [2020] and is forecast to rise further by [2040].
with_clause|补充次要类别|[Rent] was the largest expense, with [food] in second place.|补充具体数值|[France] led the group, with a figure of [72%].|with 后用分词|[Both rates] fell, with [the urban rate] declining more rapidly.
participle_result|分词补充终值|[Exports] increased by [20%], bringing the total to [£6 million].|分词说明份额|[Gas] supplied [300 GWh], accounting for [30%] of [output].|分词说明排名变化|[Spain] recorded [80 wins], overtaking [France].
combined_compare|高低两组对照|While [A] and [B] each exceeded [40 units], neither [C] nor [D] reached [20].|同向不同幅度|Both [prices] rose, but the increase was greater for [wheat] than for [rice].|两组方向相反|Whereas [rail use] rose from [20%] to [35%], [car use] fell from [60%] to [45%].
step_order|完成后再进行下一步|Once [the clay] has been [crushed], it is [mixed with water].|按顺序描述|[The liquid] is then passed through [a filter].|标记最后一步|Finally, [the bottles] are sealed and packed for [delivery].
cycle|闭环|[The birds] return to [the nesting site], completing the cycle.|孵化|[The eggs] hatch into [larvae] after [three days].|自然循环|[Water vapour] cools and condenses into [droplets].
branch|分成两路|[The flow] is divided into [two streams].|各自去向|One stream enters [the tank], while the other passes through [a pipe].|汇合|The two streams merge in [a chamber].
transform|状态转化|[Ice] melts into [water] as the temperature rises.|加工结果|[The paste] is shaped into [bricks].|能量转化|[The generator] converts [mechanical energy] into [electricity].
simultaneous|同步操作|While [the mixture] is cooling, [the moulds] are prepared.|平行流程|Meanwhile, [the remaining material] is sent to [a second chamber].|同步变化|As [hot air] rises, [cool air] enters through [the lower vent].
location|方位|[The school] lies north of [the park].|相邻|[The entrance] is adjacent to [the car park].|中间位置|[The station] is situated between [the bank] and [the hotel].
addition|新增设施|[A footbridge] was built across [the river].|增设连接|A new [path] was added to connect [the station] with [the park].|未来规划|[A café] is to be built beside [the entrance].
expansion|方向扩建|[The building] was extended to the [east].|增加面积|[The car park] doubled in size.|道路拓宽|[The main road] was widened to accommodate [four lanes].
replacement|就地改作他用|[The factory] was converted into [a museum].|新建筑取代旧建筑|[A supermarket] took the place of [the cinema].|原址新建|[A hotel] was built on the former site of [the theatre].
retained|位置不变|[The school] remained in its original location.|建筑保留|[The tower] was retained as part of [the new complex].|整体未变|The layout of [the gardens] remained unchanged.
removal|建筑拆除|[The warehouse] was demolished.|清理用地|[The trees] were cleared to make way for [a road].|设施消失|[The fountain] no longer appears on [the second plan].
relocation|明确起终点|[The entrance] was moved from [the north side] to [the east side].|新位置|[The bus stop] was relocated next to [the school].|规划搬迁|Under the proposal, [the library] would move to [the town centre].`;
const byType=`dynamic_line|折线图|The line graph tracks changes in [rail passenger numbers] between [2000] and [2020].|The graph shows how [household electricity use] varied over [a 24-hour period].|共同上升，增速不同|Overall, both [figures] rose, although [rail travel] grew more rapidly.|中途反超|Although [cars] were initially more popular, [trains] became the leading mode of transport by the end of the period.|波动与平稳对照|Overall, [oil prices] fluctuated considerably, while [gas prices] remained relatively stable.|按拐点划分时段，先写早期趋势，再写反转后的走势。|During the first half of the period, [both figures] moved in the same direction.
dynamic_bar|动态柱状图|The bar chart compares [employment rates] in [four cities] in [2000] and [2020].|The bars show how many [cars] were sold in [three countries] at [five-year intervals].|普遍趋势加例外|Overall, [employment] rose in every city except [Leeds].|排名保持|[London] recorded the highest [rents] in every year shown, despite a decline towards the end.|差距缩小|Overall, the figures for [the three age groups] became more similar over time.|按增减方向归组，例外单列。|Of the [five regions], only [the north] recorded a decline.
dynamic_pie|动态饼图|The pie charts compare the breakdown of [household spending] in [1990] and [2020].|The charts show how the share of [electricity] supplied by each [fuel] changed over [two decades].|主导项更替|Overall, [gas] replaced [coal] as the main source of [electricity].|结构更多元|[Spending] became more evenly distributed across the categories, although [housing] remained the largest item.|两项此消彼长|Overall, [transport] took up a larger share of [the budget], while the proportion spent on [food] fell.|先合写份额上升的项目，再对比下降项。不能由份额推断总量。|The two categories that gained share were [rent] and [transport].
dynamic_table|动态表格|The table traces changes in [life expectancy] in [five nations] over [three decades].|The table gives [annual production figures] for [three crops] from [2010] to [2015].|全线上涨|Overall, all [five countries] recorded increases, with [Japan] remaining in first place.|先收敛后分化|The gap between [the two leading countries] initially narrowed but widened again towards the end.|增长集中|Most of the growth in [output] occurred in [the final decade], while [rice production] changed little overall.|按变化幅度分组，避免逐行报数。|The largest changes occurred in [Spain] and [Italy].
static_bar|静态柱状图|The bar chart compares [six countries] in terms of [average working hours] in [2019].|The chart shows the percentage of [adults] who [cycled to work] in each of [five cities].|两端极值|Overall, [Denmark] had the highest [participation rate], while [Italy] had the lowest.|跨组一致|In every [age group], [women] were more likely than [men] to [use public transport].|中间集中|Most [cities] recorded similar figures, with [Paris] standing well above the rest.|先比较高值和低值，再概括中间组。|At the upper end of the range were [France] and [Spain].
static_pie|静态饼图|The pie chart shows how [a university budget] was allocated among [five departments].|The charts compare the composition of [energy supplies] in [France] and [Germany] in [2019].|两项占多数|Overall, [housing] and [food] together accounted for most of [the budget].|分布均衡|The shares were fairly even, with no single [category] dominating the total.|两图主项不同|While [gas] was the main source of [energy] in [France], [coal] was the largest contributor in [Germany].|先写大类，再合并同一整体下的小类。|The three smallest categories together made up [a quarter] of the total.
static_table|静态表格|The table compares [four cities] across [three measures of living standards].|The table presents data on [income and expenditure] for [six household types] in [2020].|不同指标不同首位|Overall, [Paris] ranked first for [income], whereas [Berlin] had the highest [savings rate].|多列领先|[Sweden] recorded the highest figures for all but one of the [indicators].|离散程度|Overall, [rents] varied widely across the cities, whereas [transport costs] were broadly similar.|按列比较同单位数据，跨列只对比排名。|In terms of [income], [Paris] and [Rome] occupied the top two positions.
mixed_dd|混合图·双动态|The two charts track [sales volumes] and [average prices] from [2000] to [2020].|The line graph shows changes in [visitor numbers], while the bars show [annual revenue] over the same period.|方向相反|Overall, [sales volumes] increased while [average prices] fell.|增速分化|Both [measures] rose over the period, but growth in [revenue] was more pronounced.|拐点不同|Overall, [attendance] peaked earlier than [revenue], and both declined thereafter.|按共同时间节点衔接，避免把同时变化写成因果关系。|Over the same interval, [revenue] moved in the opposite direction.
mixed_ss|混合图·双静态|The bar chart compares [regional sales], and the pie chart breaks down [national sales] by [product].|The diagrams present [household spending] by [age group] and by [category] in [2020].|分别概括两图|Overall, [the north] recorded the highest [sales], and [electronics] made up the largest share nationally.|集中与分散|[Sales] were spread fairly evenly across [regions] but concentrated in [two product categories].|同一对象两种排名|[France] ranked first in [total sales] but last in [sales per person].|两图分母不同时分别写，衔接时点明统计口径。|Turning to the breakdown by [product], [books] accounted for [a third] of all sales.
mixed_ds|混合图·动静结合|The line graph tracks [visitor numbers] from [2000] to [2020], and the pie chart shows [visitors’ countries of origin] in [2020].|The charts illustrate changes in [electricity output] over [a decade] and its composition in [the final year].|总体趋势加终年构成|Overall, [output] increased substantially, with [gas] supplying the largest share in the final year.|先峰值后构成|[Attendance] peaked midway through the period, and [local residents] formed the largest group in [2020].|稳定与集中|Overall, [total spending] remained stable, and [housing] dominated the budget in [the year shown].|先交代时间趋势，再限定静态图年份。|Looking specifically at [2020], [visitors from Europe] made up [45%] of the total.
manufacturing|人工流程|The diagram shows how [paper] is made from [wood pulp].|The illustration outlines the stages involved in producing [olive oil].|起点和终点|Overall, the process begins with [the collection of olives] and ends with [the bottling of the oil].|两大阶段|There are two main phases, the preparation of [raw materials] and their conversion into [finished products].|两路汇合|Overall, [the two ingredients] are processed separately before being combined and [heated].|按原料预处理与成品加工分段。|The preparation stage ends when [the beans] have been [dried].
natural_cycle|自然循环|The diagram illustrates the life cycle of [a frog].|The illustration shows how [water] circulates between [the ocean] and [the atmosphere].|生命周期|Overall, [frogs] pass through several distinct stages, from [eggs] to [mature adults] capable of reproduction.|回到起点|Overall, [water] evaporates, condenses and eventually returns to [the sea].|阶段与环境|The cycle involves a transition from [an aquatic larval stage] to [an adult stage spent mainly on land].|从图示起点写到转变阶段，末段交代如何闭环。|Once mature, [the insects] lay eggs and the cycle begins again.
natural_linear|自然线性过程|The diagram illustrates how [a waterfall] forms over time.|The illustration shows the stages in the formation of [a delta].|渐变|Overall, [the coastline] changes gradually as [sediment] accumulates.|起终点|The process begins with [the erosion of rock] and ends with [the formation of an arch].|分阶段|Overall, [material] is first transported by [water] and then deposited in [layers].|按物质移动和最终沉积分段，只描述图中可见过程。|Further downstream, [the sediment] settles on [the riverbed].
map_change|变化地图|The maps show how [the town centre] changed between [1990] and [2020].|The plans compare the current layout of [the campus] with its proposed redevelopment.|功能转变|Overall, [the area] became more residential as [housing] replaced much of [the farmland].|局部改造|Most changes took place in [the north], while [the southern section] remained largely unchanged.|规划图|Overall, the proposed changes would provide access to [the waterfront] by adding [two paths].|按空间区域写，分别交代变化和保留部分。|In the western part of [the village], [a park] replaced [the old mill].
map_layout|静态布局|The map shows the locations of [two possible sites] for [a new school].|The plan illustrates the layout of [a public library] on [the ground floor].|区位对照|Overall, [site A] is centrally located, whereas [site B] lies on the outskirts.|共同特征|Both [sites] are accessible by [road], but only [the northern site] is close to [the railway].|布局中心|The layout is organised around [a central courtyard], with [classrooms] on either side.|先定位共同参照物，再比较各处相对位置。|To the east of [the entrance] lies [a reading room].
diagram|装置示意图|The diagram shows the main components of [a solar water heater] and how they work together.|The illustration explains how [a wind turbine] generates [electricity].|构造与功能|Overall, [the device] consists of [a collector] connected to [a storage tank] by [pipes].|能量转换|Overall, [the turbine] converts [the movement of air] into [electricity].|装置对比|Both [designs] use [solar energy], but they differ in the way [heat] is stored.|先写部件和连接关系，再顺着物质或能量路径写工作原理。|At the centre of [the unit] is [a chamber] linked to [two outlets].`;
function addChoices(items){
 const charts=['line','bar','pie','table','mixed'];
 function add(id,fn,title,rule,raw,forms,logic,part='body',subtypes=[]){
  const slots=[],en=raw.replace(/\[([^\]]+)\]/g,(_,sample)=>{
   const key=String.fromCharCode(65+slots.length);
   slots.push({key,type:'free_text',required:true});
   return '{{'+key+'}}';
  });
  const example=raw.replace(/[\[\]]/g,''),externalId='wl41-'+id;
  items.push({externalId,type:'sentence_pattern',titleZh:title,content:{en,zh:rule,originalText:en},
   classification:{forms,logic,paragraphs:[part],subtypes,scope:{forms:'specific',logic:'specific',paragraphs:'specific',subtypes:subtypes.length?'specific':'general'},functions:[fn],priority:part==='body'?'advanced':'essential'},
   usage:{conditions:[rule],restrictions:[],units:[],requiredFacts:[],grammarNotes:[]},slots,
   sources:[{documentExternalId:'wl4',blockId:externalId,quote:example}],examples:[{en:example,zh:'',origin:'editor'}],match_phrases:[],reviewStatus:'approved'});
 }
 for(const row of practice.split('\n')){
  const [fn,...pairs]=row.split('|');
  const base=items.find(k=>k.externalId==='wl4-'+fn+'-sentence_pattern');
  const map=['location','addition','expansion','replacement','retained','removal','relocation'].includes(fn);
  const process=['step_order','cycle','branch','transform','simultaneous'].includes(fn);
  for(let i=0;i<3;i++){
   const diagram=process&&['branch','transform','simultaneous'].includes(fn);
   const forms=map?['map']:process?(diagram?['process','diagram']:['process']):charts;
   const logic=map?['spatial']:process?['process']:base.classification.logic;
   const sub=map&&fn!=='location'?['map_change']:fn==='cycle'?['natural_cycle']:fn==='step_order'?['manufacturing']:[];
   const rule=pairs[i*2];
   add(fn+'-'+i,fn,rule.split('，')[0],rule,pairs[2*i+1],forms,logic,'body',sub);
  }
 }
 for(const row of byType.split('\n')){
  const [code,name,a,b,...tail]=row.split('|'),[family,form]=code.split('_');
  const kind=family==='mixed'?'mixed':family==='map'?'map':family==='diagram'?'diagram':['natural','manufacturing'].includes(family)?'process':form;
  const logic=kind==='map'?'spatial':['process','diagram'].includes(kind)?'process':family;
  const write=(n,fn,title,rule,raw,part)=>add(code+'-'+n,fn,name+' · '+title,rule,raw,[kind],[logic],part,code==='diagram'?[]:[code]);
  write(0,'prompt_paraphrase','开头一','交代图示对象和范围，按题目替换括号内容。',a,'intro');
  write(1,'prompt_paraphrase','开头二','保留题目的时间、单位和比较对象，按实际图示调整时态。',b,'intro');
  for(let i=0;i<3;i++)write(i+2,'overview',tail[2*i],name+'概述适用情形：'+tail[2*i]+'。先核对全图，再替换对象。',tail[2*i+1],'overview');
  write(5,'grouping','正文分组',tail[6],tail[7],'body');
 }
}
