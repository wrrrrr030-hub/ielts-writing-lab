import {esc,button,arr,panel,list} from '../shared/ui.js';

const roles={intro:'Introduction',overview:'Overview',body1:'Body 1',body2:'Body 2',other:'其他'};
const action=(id,text,more='')=>'<button type="button" data-rw="'+id+'" '+more+'>'+esc(text)+'</button>';
const select=(id,label,items,value)=>'<label>'+label+'<select aria-label="'+label+'" data-pref="'+id+'">'+Object.entries(items).map(([k,v])=>'<option value="'+k+'" '+(value==k?'selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label>';
const prefs=l=>l.state.settings.reader||{};
const elements=(r,q)=>Array.from(r.querySelectorAll(q));
let current,position,undo,controller;
export function markRanges(v){
 let from=0;
 return arr(v?.paragraphs).flatMap(p=>{
  const start=v.text.indexOf(p.text,from);
  if(start<0||!p.text)return [];
  from=start+p.text.length;
  return [{start,end:from,role:Object.hasOwn(roles,p.role)?p.role:'other',id:p.id}];
 });
}
export function preferences(l){
 const p=prefs(l);
 return '<div class="rw-prefs">'+
 select('size','字号',{0:'跟随全站',16:'16',18:'18',20:'20',22:'22'},p.size||0)+
 select('leading','行距',{'1.6':'紧凑','1.85':'标准','2.1':'宽松'},p.leading||1.85)+
 select('width','版心',{1080:'窄',1320:'标准',1560:'宽'},p.width||1320)+
 select('theme','外观',{light:'浅色',dark:'深色',auto:'跟随系统'},p.theme||'light')+
 select('collect','选色后',{no:'仅高亮',yes:'同时收藏'},p.collect||'no')+'</div>';
}
export function questionLine(l,e){
 const a=e.assets[0],q=e.review.question;
 return '<div class="rw-question">'+button('toggleQuestion',l.showQuestion?'收起题图':'显示题图','aria-expanded="'+l.showQuestion+'"')+
 (!l.showQuestion&&a?'<button type="button" data-action="zoom" data-id="'+esc(a.id)+'" aria-label="放大题图"><img src="'+l.objUrl(a.blob)+'" alt=""></button>':'')+
 '<span>'+esc(q.prompt)+'</span>'+(a?action('pin','固定题图'):!l.showQuestion?button('attach','＋ 补传题图'):'')+'</div>'+
 (l.showQuestion?l.questionPreview(e)+dataTable(e):'');
}
function dataTable(e){
 const rows=arr(e.data).filter(x=>x.value!=null);
 return rows.length?'<details class="rw-data"><summary>关键数据 · '+rows.length+(e.verified?' 已核对':' 待核对')+'</summary><div class="table-scroll"><table><thead><tr><th>项目</th><th>时间</th><th>数值</th></tr></thead><tbody>'+rows.map(d=>'<tr><td>'+esc(d.item)+'</td><td>'+esc(d.period)+'</td><td>'+esc(d.value)+' '+esc(d.unit)+'</td></tr>').join('')+'</tbody></table></div></details>':'';
}
export function readerBar(l,e,a,b){
 const available=new Set([...markRanges(a),...markRanges(b)].map(p=>p.role));
 return '<div class="rw-bar"><div class="rw-parts">'+action('all','全文')+Object.entries(roles).filter(([r])=>available.has(r)).map(([r,t])=>action('jump',t,'data-role="'+r+'"')).join('')+action('read','逐段精读')+'</div><div class="rw-tools">'+
 button('mode','纯净阅读','aria-pressed="'+(l.mode==='plain')+'" data-mode="'+(l.mode==='plain'?'diff':'plain')+'"')+action('light','轻量对比')+
 action('detail','详细批改')+'<details class="rw-key"><summary>标记说明</summary><div>淡红 · 原文改动<br>淡绿 · 新增表达<br>淡黄 / 紫 / 蓝 · 个人标注<br>绿色虚线 · 关联资料<br>红色波浪线 · 拼写错误</div></details></div></div><div class="rw-hint">选中文字可高亮、记笔记或关联资料'+(undo?.essay===e.id?action('undo','撤销高亮'):'')+'</div>';
}
export function selectionTools(l){
 const label=prefs(l).collect==='yes'?'高亮并收藏':'仅高亮';
 return Object.entries(l.colors).map(([c,t])=>action('color','','class="swatch highlight-'+esc(c)+'" data-color="'+esc(c)+'" title="'+esc(t+label)+'" aria-label="'+esc(t+label)+'"')).join('')+
 button('highlightOnly','仅高亮')+button('selection','＋ 笔记')+button('manualLink','关联资料')+button('copySelection','复制')+action('more','···','aria-label="更多选区操作"');
}
export function planGuide(l,e){
 return '<div class="rw-guide"><b>先独立思考</b><ol><li>比较哪些对象？时间和单位是什么？</li><li>Overview 要突出哪两个差异或趋势？</li><li>按趋势、对象或时间分组，分别列出两个主体段的证据。</li></ol></div>';
}
export function scoreTable(l,e){
 const vs=[e.review.original,l.latest(e,6.5),l.latest(e,7)].filter(Boolean);
 const names={TA:'任务完成度',CC:'连贯与衔接',LR:'词汇资源',GRA:'语法多样性与准确性'};
 const gaps=e.review.band_gap||{}, gapText=[['to_65','6.5'],['to_70','7.0']].map(([k,b])=>arr(gaps[k]).length?'<h3>向 '+b+' 提升</h3>'+list(gaps[k]):'').join('');
 const notes=vs.map(v=>arr(v.assessment?.limitations).filter(t=>t!=='未提供 AI 评分').map(t=>'<p>'+esc(l.vn(v))+' · '+esc(t)+'</p>').join('')).join('');
 const rows=Object.entries(names).map(([k,t])=>{
  let has=false;
  const cells=vs.map(v=>{
   const c=v.assessment?.criteria?.[k]||{};
   const info=[['evidence','证据'],['strengths','优势'],['next_gap','下一档差距'],['priority','优先事项']].map(([f,title])=>arr(c[f]).length?'<h4>'+title+'</h4>'+(f==='evidence'?l.evidenceList(v,c[f]):list(c[f])):'').join('');
   if(info||c.band!=null)has=true;
   return {band:esc(c.band??'—'),info:info?'<section><h3>'+esc(l.vn(v))+'</h3>'+info+'</section>':''};
  });
  return has?'<tr><th>'+action('criterion',k+' · '+t,'aria-expanded="false"')+'</th>'+cells.map(c=>'<td>'+c.band+'</td>').join('')+'</tr><tr hidden><td colspan="'+(vs.length+1)+'"><div class="rw-proof">'+(cells.map(c=>c.info).join('')||'仅提供了分数，未附证据。')+'</div></td></tr>':'';
 }).join('');
 const table=rows||vs.some(v=>v.assessment?.overall!=null)?'<div class="table-scroll"><table class="rw-matrix"><thead><tr><th>评分维度</th>'+vs.map(v=>'<th>'+esc(l.vn(v))+'</th>').join('')+'</tr></thead><tbody><tr><th>综合估分</th>'+vs.map(v=>'<td>'+esc(v.assessment?.overall??'—')+'</td>').join('')+'</tr>'+rows+'</tbody></table></div>'+notes:
 '<p>当前版本没有评分。已有批改文件可追加到本篇，保留原文。</p>'+button('append','追加批改版本');
 return panel('评分对比','<p class="muted">AI 预估，仅供参考。'+(!e.assets.length?'缺少题图，任务完成度判断受限。':'')+'</p>'+table+gapText);
}
export function summaryView(l,e){
 const notes=l.annotationLive().filter(n=>n.essayId===e.id),sp=l.spellingRecords(e,false,'all');
 const diag=Object.entries({strengths:'原文优势',priorities:'优先问题',takeaways:'可复用方法'}).map(([k,t])=>{
  const xs=arr(e.review.review_summary?.[k]);return xs.length?'<h3>'+t+'</h3>'+list(xs.slice(0,3))+(xs.length>3?'<details><summary>其余 '+(xs.length-3)+' 项</summary>'+list(xs.slice(3))+'</details>':''):'';
 }).join('');
 const changes=[6.5,7].map(b=>arr(l.latest(e,b)?.changes).map(c=>'<p><b>'+b.toFixed(1)+' · '+esc(c.category)+' · '+esc(arr(c.criteria).join('/'))+'</b> '+esc(c.reason)+'</p><p>'+esc(c.rule)+' '+esc(c.condition)+'</p>').join('')).join('');
 const checks=arr(e.review.checks).map(c=>'<p><b>'+esc(c.category)+' · '+esc(c.status)+'</b> '+esc(c.evidence)+' '+esc(c.reason)+'</p>').join('');
 return '<div class="rw-summary"><div>'+panel('本篇诊断',(diag||'<p>还没有批改总结，可先核对题目和分组。</p>')+button('tab','回看审题','data-tab="question"')+(checks?'<details><summary>原文检查</summary>'+checks+'</details>':'')+(changes?'<details><summary>AI 修改说明</summary>'+changes+'</details>':''))+
 panel('本篇积累','<p>'+notes.length+' 处标注与笔记 · '+sp.length+' 处错词</p>'+notes.map(n=>'<p>'+button('jumpEvidence',n.quote,'class="textbtn" data-version="'+esc(n.versionLocal)+'" data-start="'+esc(n.start)+'" data-end="'+esc(n.end)+'"')+' '+esc(n.rule)+'</p>').join('')+sp.map(x=>'<p>'+esc(x.wrong)+' → '+esc(x.correct)+'</p>').join('')+l.candidateList(e)+button('tab','查看关联知识','data-tab="knowledge"'))+'</div><div>'+
 panel('下一次练习',l.goals(e)+button('addgoal','添加目标')+(e.goals?.length?button('editgoals','编辑目标'):''))+l.reflectionPanel(e)+l.rewritePanel(e)+'</div></div><div class="rw-finish">复盘清单 <strong data-check-count>'+Object.values(e.reviewChecks||{}).filter(Boolean).length+'/3</strong>'+button('done',e.status==='done'?'重新打开复盘':'标记已复盘','class="primary"')+'</div>';
}

const lexemes=t=>new Set((String(t).toLowerCase().match(/[a-z]+/g)||[]).filter(x=>x.length>3&&!['this','that','with','from','were','have','than','then','there','which','about','while','their','between'].includes(x)));
export function suggestions(l,e,s,verified=false){
 const v=l.versionsOf(e).find(x=>l.key(x)===s.version);
 if(!v)return '';
 const sentence=l.sentenceAt(v,s.start,s.end),tokens=lexemes(sentence.quote),role=l.matchRole(v,s);
 const topics=[/ris|rose|grew|grow|increas|climb|upward/,/fall|fell|decreas|drop|declin|downward/,/stable|steady|unchanged|constant/,/compar|higher|lower|exceed|whereas|contrast/];
 const ranked=l.candidates(l.state,e).filter(k=>k.id!==s.id&&l.isUsable(k)).map(k=>{
  const input=[k.text,...arr(k.keywords),...arr(k.match_phrases)].join(' ').toLowerCase();
  const overlap=[...lexemes(input)].filter(t=>tokens.has(t)).length;
  const same=topics.some(re=>re.test(sentence.quote.toLowerCase())&&re.test(input));
  return {k,score:overlap*3+(same?4:0)+(role&&k.parts?.includes(role)?1:0)};
 }).sort((a,b)=>b.score-a.score);
 const cards=ranked.filter(x=>x.score>=3).slice(0,3);
 const pool=cards.length?cards:ranked.slice(0,2);
 return '<section class="rw-suggest"><strong>'+(verified?'本句有资料关联':'本句暂无直接证据')+'</strong><p>'+esc(sentence.quote)+'</p>'+
 (pool.length?'<details '+(verified?'':'open')+'><summary>'+(cards.length?'相似表达 · 词汇或趋势相近':'题型候选 · 仅供参考')+'</summary>'+pool.map(({k})=>{
 const src=k.sources?.[0];
 return '<div><b>'+esc(k.text||k.title)+'</b><p>'+esc(k.condition||k.meaning)+'</p>'+arr(k.examples).slice(0,1).map(t=>'<p>'+esc(t)+'</p>').join('')+'<small>'+esc([role?roles[role]:'',src?.title||src?.file,src?.page?'p. '+src.page:''].filter(Boolean).join(' · '))+'</small> '+button('knowledgeSave',l.state.knowledgeLinks.some(x=>x.knowledgeId===k.id&&x.saved)?'取消收藏':'收藏到笔记本','class="textbtn" data-k="'+esc(k.id)+'"')+'</div>';
 }).join('')+'</details>':'<p>暂无适用资料，可选中文字添加笔记。</p>')+'</section>';
}

function explain(l,e,vs,role){
 const data=vs.filter(Boolean).flatMap(v=>{
 const ids=new Set(markRanges(v).filter(p=>p.role===role).map(p=>p.id));
 const rows=arr(v.changes).filter(c=>arr(c.destination).some(x=>ids.has(x.paragraph_id))||arr(c.source).some(x=>markRanges(e.review.original).some(p=>p.id===x.paragraph_id&&p.role===role)));
 return rows.map(c=>'<div><b>'+esc(l.vn(v))+' · '+esc(c.category)+'</b> '+esc(arr(c.source).map(x=>x.quote).join(' / '))+' → '+esc(arr(c.destination).map(x=>x.quote).join(' / '))+'<p>'+esc(c.reason)+'</p><small>'+esc([c.rule,c.condition].filter(Boolean).join(' · '))+'</small></div>');
 });
 const cue={intro:'是否准确改写比较对象、时间与单位？',overview:'两条主要趋势或差异是否清楚？检查有没有遗漏例外。',body1:'分组依据是什么？哪些数字能支持概述？',body2:'如何与第一组对照？检查极值、转折和例外。'};
 return '<b>'+esc(roles[role])+' · 精读</b><p>'+esc(cue[role]||'检查本段与上下文的关系。')+'</p>'+data.join('')+(!data.length?'<small>当前版本没有本段的逐项批改理由。</small>':'');
}

function chart(l,e,index,modal,env){
 const a=e.assets[index];if(!a)return;
 const tools='<div class="rw-grip"><b>题图 '+(index+1)+' / '+e.assets.length+'</b>'+action('out','−','aria-label="缩小"')+action('in','＋','aria-label="放大"')+action('reset','复位')+
 (e.assets.length>1?action('next','下一张'):'')+(modal?action('dock','固定题图')+button('close','关闭'):action('closePin','关闭'))+'</div>';
 const html=tools+'<div class="rw-stage"><img draggable="false" alt="'+esc(a.name||'题图')+'" src="'+l.objUrl(a.blob)+'"></div><label>不透明度 <input type="range" min="35" max="100" value="100"></label>';
 let box;
 if(modal){env.showDialog('<div class="rw-viewer">'+html+'</div>');box=l.dialog.querySelector('.rw-viewer')}
 else{env.app.querySelector('.rw-float')?.remove();box=document.createElement('aside');box.className='rw-float';box.innerHTML=html;env.app.append(box)}
 let zoom=1,x=0,y=0;
 const stage=box.querySelector('.rw-stage'),img=stage.querySelector('img');
 const paint=()=>{img.style.transform='translate('+x+'px,'+y+'px) scale('+zoom+')'};
 const scale=f=>{zoom=Math.min(8,Math.max(1,zoom*f));if(zoom===1)x=y=0;paint()};
 stage.onwheel=ev=>{ev.preventDefault();scale(ev.deltaY<0?1.16:1/1.16)};
 box.querySelector('input').oninput=ev=>{box.style.opacity=ev.target.value/100};
 box.onpointerdown=ev=>{
  if(ev.target.closest('button,input,label'))return;
  const pan=stage.contains(ev.target);if(!pan&&(modal||!ev.target.closest('.rw-grip')))return;
  const rect=box.getBoundingClientRect(),sx=ev.clientX,sy=ev.clientY,ox=x,oy=y;
  box.setPointerCapture(ev.pointerId);
  box.onpointermove=t=>{
   const dx=t.clientX-sx,dy=t.clientY-sy;
   if(pan){x=ox+dx;y=oy+dy;paint()}
   else{box.style.left=Math.max(0,Math.min(innerWidth-rect.width,rect.left+dx))+'px';box.style.top=Math.max(0,Math.min(innerHeight-rect.height,rect.top+dy))+'px'}
  };
  box.onlostpointercapture=()=>{box.onpointermove=null};
 };
 box.onclick=ev=>{
  const k=ev.target.closest('button')?.dataset.rw;if(!k)return;
  ev.stopPropagation();
  if(k==='in'||k==='out')scale(k==='in'?1.3:1/1.3);
  if(k==='reset'){x=y=0;zoom=1;paint()}
  if(k==='next'){const next=(index+1)%e.assets.length;if(!modal)position.pin=next;chart(l,e,next,modal,env)}
  if(k==='closePin'){position.pin=null;box.remove()}
  if(k==='dock'){l.dialog.close();position.pin=index;chart(l,e,index,false,env)}
 };
}

function applyPrefs(l,app){
 const p=prefs(l),root=document.body;
 const dark=p.theme==='dark'||(p.theme==='auto'&&matchMedia('(prefers-color-scheme:dark)').matches);
 root.classList.toggle('rw-dark',dark);
 app.style.setProperty('--rw-font',[16,18,20,22].includes(+p.size)?p.size+'px':'var(--size)');
 app.style.setProperty('--rw-leading',[1.6,1.85,2.1].includes(+p.leading)?p.leading:1.85);
 app.style.setProperty('--rw-width',[1080,1320,1560].includes(+p.width)?p.width+'px':'1320px');
}
function highlight(l,e,color,saveNote){
 const n=l.selectionRecord(color),existing=l.state.notes.find(x=>x.id===n.id);
 const previous=existing?structuredClone(existing):null;
 n.color=l.noteColor(color);n.highlightOnly=!saveNote&&(!existing||!!existing.highlightOnly);
 if(!existing)l.state.notes.push(n);
 undo={essay:e.id,id:n.id,before:previous,after:JSON.stringify(n)};
 l.showNotes=true;l.selection=null;getSelection()?.removeAllRanges();
 l.render();l.save();l.toast(n.highlightOnly?'已高亮，不新增收藏':'已高亮并收藏到知识笔记本');
}
function undoColor(l,e){
 if(!undo||undo.essay!==e.id)return;
 const i=l.state.notes.findIndex(n=>n.id===undo.id);
 if(i<0||JSON.stringify(l.state.notes[i])!==undo.after){l.toast('笔记已更新，已保留最新内容');return}
 if(undo.before)l.state.notes[i]=undo.before;else l.state.notes.splice(i,1);
 undo=null;l.render();l.save();
}
function wordDialog(l,e,env){
 const s={...l.selection};
 if(!/^[a-z]+(?:[-’'][a-z]+)*$/i.test(s.quote||'')){l.toast('请选择一个英文单词');return}
 env.showDialog('<h2>添加到错词本</h2><p>'+esc(s.quote)+'</p><label>正确拼写<input id="rw-correct" maxlength="100"></label>'+action('wordSave','确认添加'));
 l.dialog.querySelector('[data-rw=wordSave]').onclick=()=>{
  const correct=l.dialog.querySelector('#rw-correct').value.trim();
  if(!/^[a-z]+(?:[-’'][a-z]+)*$/i.test(correct)||correct.toLowerCase()===s.quote.toLowerCase()){l.toast('请输入不同的正确拼写');return}
  if(l.spellingRecords(e,false,s.versionLocal).some(x=>x.start===s.start)){l.toast('该处已有错词记录');return}
  (e.readerWords??=[]).push({version:s.versionLocal,start:s.start,end:s.end,wrong:s.quote,correct,id:'manual-'+l.uid()});
  l.dialog.close();l.selection=null;l.render();l.save();l.toast('已加入错词本');
 };
}

export function mountReader(l,env){
 if(typeof document.createElement!=='function')return;
 controller?.abort();
 const {app}=env,e=l.active();
 document.body.classList.remove('rw-dark','rw-scrolled');
 if(l.page!=='detail'||!e){current=null;return}
 controller=new AbortController();
 const signal=controller.signal;
 const on=(target,name,fn,capture=false)=>target.addEventListener(name,fn,{signal,capture});
 if(current!==e.id){current=e.id;position={part:null,solo:false,pin:null,restore:false}}
 const pos=position,compare=l.tab==='compare';
 applyPrefs(l,app);
 if(!compare&&l.focusMode){env.focus(false);document.body.classList.remove('focus-mode')}
 
 const grid=app.querySelector('.essaygrid.reading-grid'),vs=grid?l.versionPair(e):[];
 const panes=elements(app,'.textpane .essaytext'),jumps=elements(app,'[data-rw=jump]');
 const rolesHere=jumps.map(b=>b.dataset.role);
 const styleMode=()=>{
  const detailed=l.mode!=='plain'&&e.reviewUi?.detail===true;
  app.classList.toggle('rw-detailed',detailed);
  const btn=app.querySelector('[data-rw=detail]');
  app.classList.toggle('rw-plain',l.mode==='plain');
  if(btn){btn.setAttribute('aria-pressed',String(detailed));app.querySelector('[data-rw=light]').setAttribute('aria-pressed',String(!detailed&&l.mode!=='plain'))}
 };
 styleMode();
 function activePart(){
  for(const b of jumps)b.setAttribute('aria-pressed',String(b.dataset.role===pos.part));
  const read=app.querySelector('[data-rw=read]');
  if(read){read.textContent=pos.solo?'退出精读':'逐段精读';read.disabled=!rolesHere.length;read.setAttribute('aria-pressed',String(pos.solo))}
 }
 function align(role,scroll=true){
  if(!grid)return;
  if(!rolesHere.includes(role)){role=null;pos.solo=false}
  pos.part=role;activePart();grid.classList.toggle('rw-solo',pos.solo);
  app.querySelector('.rw-explain')?.remove();
  for(const pane of panes){
   const spans=elements(pane,'[data-part]');
   pane.parentElement.querySelector('.rw-absent')?.remove();
   for(const span of spans){
    const hit=span.dataset.part===role;
    span.hidden=pos.solo&&!hit;span.classList.toggle('rw-mark',hit&&!pos.solo);
   }
   const target=spans.find(s=>s.dataset.part===role);
   if(pos.solo&&!target)pane.insertAdjacentHTML('beforebegin','<p class="rw-absent">此版本没有对应段落。</p>');
   if(scroll||pos.solo){
    pane.dataset.aligning='true';
    pane.scrollTop=target&&!pos.solo?pane.scrollTop+target.getBoundingClientRect().top-pane.getBoundingClientRect().top:0;
    requestAnimationFrame(()=>requestAnimationFrame(()=>delete pane.dataset.aligning));
   }
  }
  if(pos.solo)grid.insertAdjacentHTML('afterend','<section class="card rw-explain">'+explain(l,e,vs,role)+'</section>');
  if(scroll){
   const bar=app.querySelector('.rw-bar'),nav=app.querySelector('.workspace-nav');
   const y=bar.getBoundingClientRect().top;
   if(y< nav.getBoundingClientRect().bottom||grid.getBoundingClientRect().top>innerHeight*.43)
    window.scrollBy(0,y-(getComputedStyle(nav).position==='sticky'?nav.offsetHeight:0)-8);
  }
 }
 if(grid){
  const restore=pos.restore;pos.restore=false;
  if(!rolesHere.includes(pos.part)){pos.part=null;pos.solo=false}
  activePart();
  const anchor=pos.anchor;pos.anchor=null;
  requestAnimationFrame(()=>{
   if(signal.aborted)return;
   if(restore||pos.solo)align(pos.part,restore);
   if(Number.isFinite(anchor)&&anchor<0&&!restore)window.scrollBy(0,grid.getBoundingClientRect().top-anchor);
  });
  let busy=false;
  for(const pane of panes)on(pane,'scroll',()=>{
   if(pos.solo||busy||pane.dataset.aligning)return;
   if(!pane.scrollTop){pos.part=null;activePart();return}
   busy=true;requestAnimationFrame(()=>{
    busy=false;if(signal.aborted||pos.solo)return;
    const top=pane.getBoundingClientRect().top;
    const target=elements(pane,'[data-part]').find(x=>x.dataset.part!=='gap'&&x.getBoundingClientRect().bottom>top+6);
    if(target){pos.part=target.dataset.part;activePart()}
   });
  });
  on(grid,'pointerover',ev=>{
   const mark=ev.target.closest('[data-chunk]');
   for(const s of elements(grid,'.rw-twin'))s.classList.remove('rw-twin');
   if(mark&&l.mode!=='plain')for(const span of elements(grid,'[data-chunk="'+mark.dataset.chunk+'"]'))span.classList.add('rw-twin');
  });
  on(grid,'pointerleave',()=>elements(grid,'.rw-twin').forEach(s=>s.classList.remove('rw-twin')));
 }
 if(pos.pin!=null&&e.assets[pos.pin])chart(l,e,pos.pin,false,env);
 if(l.tab==='question'){
  const answer=app.querySelector('.rw-answer');
  const refresh=()=>{
   const mine=[...elements(app,'[data-plan-field]')].map(el=>el.value).filter(Boolean).join('\n')||e.plans?.at(-1)?.text;
   const box=answer.querySelector('.rw-mine')||document.createElement('div');box.className='rw-mine';
   box.textContent='我的思路 · '+(mine||'可先在上方写下分组依据');answer.querySelector('summary').after(box);
  };
  on(answer,'toggle',refresh);on(app,'input',refresh);
 }
 on(app,'change',ev=>{
  const id=ev.target.dataset.pref;if(!id)return;
  (l.state.settings.reader??={})[id]=ev.target.value;applyPrefs(l,app);l.save();
 });
 on(document,'click',ev=>{
  const b=ev.target.closest('button');if(!b)return;
  const {action:a,rw:k,role,color}=b.dataset;
  if(a==='tab'&&b.dataset.tab!=='compare'){env.focus(false);pos.solo=false}
  if(a==='jumpEvidence'||a==='openSource'){pos.solo=false;pos.part=null}
  if(a==='pair'||a==='focusMode'||a==='swapPair'||a==='defaultPair'||a==='toggleQuestion'){
   pos.anchor=grid?.getBoundingClientRect().top;
  }
  if(a==='pair'||a==='swapPair'||a==='defaultPair'||a==='focusMode'||a==='toggleQuestion'||a==='mode'){
   pos.restore=!!pos.part||pos.solo;
   if(a==='mode'&&e.reviewUi)e.reviewUi.detail=false;
  }
  if(a==='zoom'&&e.assets.some(x=>x.id===b.dataset.id)){
   ev.stopImmediatePropagation();chart(l,e,e.assets.findIndex(x=>x.id===b.dataset.id),true,env);return;
  }
  if(a==='highlightOnly'&&l.selection){
   ev.stopImmediatePropagation();highlight(l,e,'yellow',false);return;
  }
  if(!k||b.closest('.rw-float,.rw-viewer')||k==='wordSave')return;
  ev.stopImmediatePropagation();
  switch(k){
   case 'criterion':{const row=b.closest('tr').nextElementSibling;row.hidden=!row.hidden;b.setAttribute('aria-expanded',String(!row.hidden));break}
   case 'jump':align(role);break;
   case 'read':pos.solo=!pos.solo;align(pos.part||rolesHere[0]);break;
   case 'all':pos.solo=false;align(null);break;
   case 'light':case 'detail':{
    const on=l.mode!=='plain'&&e.reviewUi?.detail;l.mode='diff';env.rememberView();e.reviewUi.detail=k==='detail'&&!on;
    pos.restore=!!pos.part;l.render();l.save();break;
   }
   case 'pin':pos.pin=0;chart(l,e,0,false,env);break;
   case 'more':{
    const m=b.closest('#selection-menu');m.innerHTML=action('collect','高亮并收藏')+action('word','加入错词本')+(undo?.essay===e.id?action('undo','撤销高亮'):'');
    m.style.left=Math.max(4,Math.min(parseFloat(m.style.left),innerWidth-m.offsetWidth-6))+'px';break;
   }
   case 'color':case 'collect':if(l.selection)highlight(l,e,color||'yellow',k==='collect'||prefs(l).collect==='yes');break;
   case 'word':l.hideSelectionMenu();wordDialog(l,e,env);break;
   case 'undo':undoColor(l,e);break;
  }
 },true);
}

