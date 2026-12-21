import {dataFeatures,features,groups,qualityFlags,featureIds} from './resource-library.js?v=2.0-resource-rc2';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const btn=(action,label,attrs='')=>'<button type="button" data-action="'+action+'" '+attrs+'>'+esc(label)+'</button>';
const paths={increase:'M8 49 L30 39 L51 25 L76 10',decrease:'M8 10 L30 24 L51 36 L76 49',stable:'M8 29 L76 29',fluctuate:'M8 42 L25 14 L43 39 L58 10 L76 28',peak:'M8 49 L42 9 L76 37',trough:'M8 10 L42 49 L76 30',recovery:'M8 16 L42 49 L76 12',reversal:'M8 49 L42 10 L76 41',level_off:'M8 49 L40 14 L76 14',overtake:'M8 48 L76 9 M8 10 L76 45',gap_narrow:'M8 8 L76 22 M8 50 L76 31',gap_widen:'M8 23 L76 6 M8 31 L76 50'};
const bar=['higher_lower','rank','extreme','multiple','exact_difference','similar','far_ahead','respectively'];
export function featureIcon(id){
 let drawing=paths[id]?'<path d="'+paths[id]+'" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>':bar.includes(id)?'<rect x="14" y="24" width="15" height="28" rx="2" opacity=".45"/><rect x="35" y="9" width="15" height="43" rx="2"/><rect x="56" y="36" width="15" height="16" rx="2" opacity=".65"/>':id==='share'||id==='combined_share'||id==='remainder'?'<circle cx="43" cy="29" r="23" opacity=".3"/><path d="M43 29V6A23 23 0 0 1 65 36Z"/>':'<path d="M14 14H70 M14 28H58 M14 42H66" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" opacity=".7"/>';
 return '<svg class="rl-visual" viewBox="0 0 84 60" aria-hidden="true" fill="currentColor"><path d="M5 5V54H80" fill="none" stroke="currentColor" opacity=".15"/>'+drawing+'</svg>';
}
export const guideGroups=[
 ['dynamic','动态图','increase',[['line','折线图'],['bar','动态柱状图'],['pie','动态饼图'],['table','动态表格']]],
 ['static','静态图','rank',[['bar','静态柱状图'],['pie','静态饼图'],['table','静态表格']]],
 ['mixed','混合图','respectively',[['mixed','动 + 动','mixed_dd'],['mixed','静 + 静','mixed_ss'],['mixed','动 + 静','mixed_ds']]],
 ['process','流程图','step_order',[['process','人工生产','manufacturing'],['process','自然循环','natural_cycle'],['process','自然线性','natural_linear']]],
 ['process','示意图','transform',[['diagram','构造与运作']]],
 ['spatial','地图题','location',[['map','前后变化','map_change'],['map','静态布局','map_layout']]]
];
export function nav(view,counts={}){return '<div class="rl-tabs" role="navigation" aria-label="资料库视图">'+[['guide','题型指南'],['search','语料检索'],['data','得分表达'],['saved','我的语料'],['pending','待整理']].map(([v,label])=>btn('rlView',label+(v==='saved'||v==='pending'?' · '+(counts[v]||0):''),'data-view="'+v+'" aria-pressed="'+(v===view)+'" class="'+(v===view?'rl-current':'')+'"')).join('')+'</div>'}
export function guideMarkup(form='all',logic='all',subtype='all'){
 return '<div class="lib-nav guide-nav">'+btn('rlGuide','全部题型','data-form="all" data-logic="all" class="lib-nav-item '+(form==='all'?'selected':'')+'" aria-pressed="'+(form==='all')+'"')+guideGroups.map(([l,label,icon,forms])=>'<div class="lib-nav-label">'+esc(label)+'</div>'+forms.map(([f,name,sub])=>{
 const on=form===f&&logic===l&&subtype===(sub||'all');
 return btn('rlGuide',name,'data-logic="'+l+'" data-form="'+f+'"'+(sub?' data-subtype="'+sub+'"':'')+' class="lib-nav-item '+(on?'selected':'')+'" aria-pressed="'+on+'"');
 }).join('')).join('')+'</div>';
}
const expressionGroups=groups.filter(([id])=>['trend','number','compare','combined','process','map'].includes(id));
export function dataMarkup(active,records,mode='features'){
 const counts=new Map();
 for(const k of records)for(const id of dataFeatures(k,featureIds(k.functions||[])))counts.set(id,(counts.get(id)||0)+1);
 const group=active.startsWith('group:')?active.slice(6):features.find(x=>x.id===active)?.group;
 const groupName=expressionGroups.find(g=>g[0]===group)?.[1];
 if(mode==='sidebar'){
  const item=(name,id,n,on)=>'<button type="button" class="lib-nav-item '+(on?'selected':'')+'" data-action="rlFeature" data-feature="'+id+'" aria-pressed="'+on+'"><span>'+esc(name)+'</span><small>'+n+'</small></button>';
  return '<div class="lib-nav expression-nav">'+item('全部表达','all',records.length,active==='all')+expressionGroups.map(([id,name,list])=>{
   const ids=new Set(list.map(f=>f[0]));
   return item(name,'group:'+id,records.filter(k=>dataFeatures(k,featureIds(k.functions||[])).some(f=>ids.has(f))).length,group===id);
  }).join('')+'</div>';
 }
 if(!groupName)return '<p class="rl-view-note">选择左侧表达类别，或直接搜索需要的英文句型。</p>';
 const list=expressionGroups.find(g=>g[0]===group)[2];
 return '<section class="expression-choices"><div class="expression-heading"><h3>'+esc(groupName)+'</h3>'+btn('rlFeature','该类全部','data-feature="group:'+group+'" aria-pressed="'+(active==='group:'+group)+'"')+'</div><div class="expression-options">'+list.map(([id,label])=>{
 const n=counts.get(id)||0;
 return '<button type="button" class="rl-feature '+(id===active?'rl-feature-active':'')+'" data-action="rlFeature" data-feature="'+id+'" aria-pressed="'+(id===active)+'"><strong>'+esc(label)+'</strong><small>'+n+' 条语料</small></button>';
 }).join('')+'</div></section>';
}
export function flagsMarkup(k){const flags=qualityFlags(k);return flags.length?'<p class="rl-warning">'+flags.map(esc).join(' · ')+'</p>':''}
export function toolMarkup(k){const slots=k.slots||[];return '<section class="lib-detail-section"><h3>语料应用</h3>'+(slots.length?'<form id="rl-template-form" data-k="'+esc(k.id)+'">'+slots.map(s=>'<label>'+esc(s.key)+'<input name="'+esc(s.key)+'" '+(s.required?'required':'')+'></label>').join('')+'<button class="primary">生成句子</button><textarea id="rl-generated" readonly rows="3" aria-label="生成结果"></textarea></form>':'')+'<details class="rl-calculator"><summary>数据差值 / 倍数检查</summary><form id="rl-data-form"><label>起始或基准数值<input name="a" type="number" step="any" required></label><label>结束或比较数值<input name="b" type="number" step="any" required></label><label>单位<select name="mode"><option value="percent">百分比</option><option value="number">相同的数量单位</option></select></label><button>计算</button><output id="rl-calculated"></output></form></details></section>'}
