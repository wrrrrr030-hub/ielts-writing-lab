// Feature functions with explicit live dependencies. No implicit application globals.
export function reviewNavigation(__lab,e){
 const rows=[...__lab.live()].sort((a,b)=>(b.review.essay.written_at||'').localeCompare(a.review.essay.written_at||'')||String(b.created||'').localeCompare(String(a.created||''))),index=rows.findIndex(x=>x.id===e.id),total=rows.length;
 return '<div class="review-navigation" aria-label="作文复盘导航">'+__lab.button('reviewPrev','← 上一篇','class="review-nav-button" '+(index<=0?'disabled aria-disabled="true"':''))+'<span class="review-nav-count">第 <strong>'+(index<0?0:index+1)+'</strong> / '+total+' 篇</span>'+__lab.button('reviewNext','下一篇 →','class="review-nav-button" '+(index<0||index>=total-1?'disabled aria-disabled="true"':''))+'</div>';
}

export function detailView(__lab){
 let e=__lab.active();if(!e)return '<p>档案不存在</p>';let r=e.review;
 return '<div class="detail-heading"><div class="crumb">'+__lab.button('nav','← 写作档案','data-page="archive" class="textbtn"')+(__lab.iterationOrigin?__lab.button('iterationBack','← 返回关联来源','class="textbtn"'):'')+(__lab.origin&&(__lab.origin.page!=='archive'||__lab.origin.archiveLimit!==null||__lab.origin.archiveState!=='all'||__lab.origin.archiveForm!=='all'||__lab.origin.archiveNature!=='all'||__lab.origin.query)?__lab.button('returnOrigin',__lab.origin.page==='library'?'返回资料库':__lab.origin.page==='notes'?'返回知识笔记本':'返回筛选结果','class="textbtn"'):'')+'<span>'+__lab.esc(r.question.logic.join(' / ')||'未分类')+' · '+__lab.esc(r.essay.written_at||'日期未填')+'</span></div><div class="detail-title"><h1>'+__lab.esc(r.essay.title)+'</h1><div class="detail-actions">'+__lab.button('editmeta','编辑标题与分类')+'<details class="actions-menu"><summary>更多 ···</summary><div>'+__lab.button('append','追加版本')+__lab.button('rewrite','同题独立重写')+__lab.button('trash','移入回收站','class="danger"')+'</div></details></div></div></div>'+__lab.reviewNavigation(e)+
 '<div class="workspace-nav"><div class="detail-status"><span class="essay-state '+(e.status==='done'?'done':'pending')+'">'+(e.status==='done'?'已复盘':'待复盘')+'</span><span class="muted">复盘清单 '+Object.values(e.reviewChecks||{}).filter(Boolean).length+'/3</span>'+__lab.button('done',e.status==='done'?'重新打开':'标记已复盘','class="textbtn"')+'</div><div class="tabs review-tabs">'+[['compare','版本对比'],['knowledge','知识关联'],['question','审题思路'],['score','评分报告'],['summary','复盘总结']].map(([k,t])=>__lab.button('tab',t,'data-tab="'+k+'" class="'+(__lab.tab===k?'active':'')+'"')).join('')+'</div>'+(__lab.tab==='compare'?__lab.compareToolbar(e):'')+'</div>'+
 ({compare:__lab.comparison,knowledge:__lab.knowledgeWorkspace,question:__lab.question,score:__lab.score,summary:__lab.summary}[__lab.tab])(e);
}

export function noteColor(__lab,c){return Object.hasOwn(__lab.colors,c)?c:'yellow'}

export function versionPair(__lab,e){if(e.comparePair?.length===2){const vs=__lab.versionsOf(e),a=vs.find(v=>__lab.key(v)===e.comparePair[0]),b=vs.find(v=>__lab.key(v)===e.comparePair[1]);if(a&&b&&a!==b)return [a,b]}let a=__lab.pair==='657'?__lab.latest(e,6.5):__lab.originals(e),b=__lab.pair==='o65'?__lab.latest(e,6.5):__lab.latest(e,7);let exact=e.versions.find(x=>__lab.key(x)===__lab.sourceVersion);if(exact){if(__lab.pair==='657'&&exact.target_band===6.5)a=exact;else if((__lab.pair==='o65'&&exact.target_band===6.5)||((__lab.pair==='o7'||__lab.pair==='657')&&exact.target_band===7))b=exact}return[a,b]}

export function compareToolbar(__lab,e){
 let pairBtns=__lab.modes.map(([k,t])=>__lab.button('pair',t,'data-pair="'+k+'" class="'+(!e.comparePair&&__lab.pair===k?'active':'')+'" '+((k==='o65'&&!__lab.latest(e,6.5)||k==='o7'&&!__lab.latest(e,7)||k==='657'&&(!__lab.latest(e,6.5)||!__lab.latest(e,7)))?'disabled':''))).join('');
 return '<div class="compare-toolbar"><div class="segments">'+pairBtns+'</div><div class="reading-tools">'+__lab.button('personalVersion','＋ 我的修改稿','class="iteration-primary"')+__lab.button('pairPicker','选择版本','aria-label="选择左右对比版本"')+__lab.button('focusMode',__lab.focusMode?'退出专注':'专注模式')+'<details class="display-menu" '+(__lab.displayOpen?'open':'')+'><summary>显示设置</summary><div>'+__lab.button('toggleQuestion',__lab.showQuestion?'隐藏题图':'显示题图','aria-pressed="'+__lab.showQuestion+'"')+__lab.button('mode',__lab.mode==='plain'?'显示差异':'隐藏差异','data-mode="'+(__lab.mode==='plain'?'diff':'plain')+'" aria-pressed="'+(__lab.mode!=='plain')+'"')+__lab.button('syncScroll',__lab.state.settings.syncScroll===false?'开启同步滚动':'关闭同步滚动','aria-pressed="'+(__lab.state.settings.syncScroll!==false)+'" class="sync-control"')+__lab.button('toggleNotes',__lab.showNotes?'隐藏笔记':'显示笔记','aria-pressed="'+__lab.showNotes+'"')+__lab.button('toggleKnowledge',__lab.showKnowledge?'隐藏知识关联':'显示知识关联','aria-pressed="'+__lab.showKnowledge+'"')+__lab.button('toggleSpelling',__lab.showSpelling?'隐藏错词':'显示错词','aria-pressed="'+__lab.showSpelling+'"')+'</div></details>'+__lab.button('nav','笔记本','data-page="notes" class="notebook-link"')+'</div></div>'
}

export function rangesFor(__lab,e,v){return __lab.annotationLive().filter(n=>n.essayId===e.id&&n.versionLocal===__lab.key(v)&&Number.isInteger(n.start)&&Number.isInteger(n.end)&&n.end>n.start&&v.text.slice(n.start,n.end)===n.quote)}

export function tagged(__lab,e,v,tokens,matches=[]){
 let boundaries=__lab.tab==='knowledge'?__lab.sentences(v).flatMap(m=>[m.start,m.end]):[],ranges=__lab.showNotes?__lab.rangesFor(e,v):[],sp=__lab.showSpelling?__lab.spellingRecords(e,false,__lab.key(v)):[],offset=0,out='';
 for(let [s,k] of tokens){let start=offset,end=offset+s.length,points=[...new Set([start,end,...boundaries.filter(x=>x>start&&x<end),...[...ranges,...sp,...matches].flatMap(n=>[n.start,n.end]).filter(x=>x>start&&x<end)])].sort((a,b)=>a-b);
 for(let i=0;i<points.length-1;i++){let a=points[i],b=points[i+1],ns=ranges.filter(n=>n.start<=a&&n.end>=b),n=ns.at(-1),spell=sp.find(x=>x.start<=a&&x.end>=b),ending=ns.filter(n=>n.end===b&&n.rule?.trim()).at(-1),km=matches.find(m=>m.start<=a&&m.end>=b&&m.status!=='opportunity'),cl=[__lab.mode==='plain'||__lab.tab==='knowledge'?'':k?'diff-'+k:'',n?'my-highlight highlight-'+__lab.noteColor(n.color):'',ending?'has-inline-note':'',spell?'spelling-error':'',matches.some(m=>m.start<=a&&m.end>=b&&m.status!=='opportunity')?'knowledge-mark':''].filter(Boolean).join(' ');
 out+='<span class="'+cl+'" data-offset="'+a+'"'+(spell?' data-spell="'+__lab.esc(spell.id)+'" tabindex="0" role="button" title="正确拼写：'+__lab.esc(spell.correct)+'"':'')+(n?' data-note="'+__lab.esc(n.id)+'"'+(spell?'':' title="点击编辑高亮或笔记"'):'')+(km&&!spell&&!n?' data-knowledge="'+__lab.esc(km.knowledgeId)+'" tabindex="0" role="button" title="查看关联知识"':'')+(ending?' data-inline="'+__lab.esc(ending.rule.trim().replace(/\s+/g,' ').slice(0,120))+'"':'')+'>'+__lab.esc(v.text.slice(a,b))+'</span>'}offset=end}
 return out;
}

export function questionPreview(__lab,e){
 let q=e.review.question;
 return '<section class="question-strip card '+(!e.assets.length?'question-empty-strip':'')+'"><div class="question-strip-head"><h2>题目原图</h2><div class="toolbar">'+__lab.button('attach',e.assets.length?'＋ 补传图片':'＋ 上传题图')+__lab.button('tab','审题与数据','data-tab="question"')+'</div></div><div class="question-content">'+
 (e.assets.length?'<div class="question-gallery">'+e.assets.map(a=>'<button type="button" class="question-thumb" data-action="zoom" data-id="'+__lab.esc(a.id)+'"><img alt="'+__lab.esc(a.name)+'" src="'+__lab.objUrl(a.blob)+'"><span>点击放大</span></button>').join('')+'</div>':'<label class="question-upload"><strong>上传截图</strong><span>点击选择或拖入 PNG / JPG / WebP</span><input id="inline-attach" type="file" accept=".png,.jpg,.jpeg,.webp" multiple></label>')+
 '<div class="question-prompt"><div class="muted">Task 1 · '+__lab.esc(q.forms.join(' / ')||'未分类')+'</div><p>'+__lab.esc(q.prompt)+'</p>'+(!e.assets.length?'<span class="muted">题图可独立补传，不需要重新导入作文。</span>':'')+'</div></div></section>'
}

export function essayMatches(__lab,e){
 const local=[...__lab.localMatches(__lab.state,e),...__lab.corpusMatches(e).filter(m=>m.known&&m.location).map(m=>({...m.location,knowledgeId:m.knowledge_id,version:m.version,status:'external',externalStatus:m.status,quote:m.quote,reason:m.reason||'外部 AI 引用，待确认',replacement:m.replacement}))];
 const added=__lab.iterationMatches(e,__lab.state),merged=[...added,...local];return merged.filter((m,i)=>!(e.rejectedKnowledge||[]).includes(__lab.matchKeyStable(m))&&!added.some(x=>x!==m&&__lab.matchKeyStable(x)===__lab.matchKeyStable(m)&&m.status!=='review_error'&&(m.status!=='manual'&&m.status!=='external'||x.status==='manual'&&m.status==='external'))&&!(m.status==='text_match'&&merged.some(x=>x.status==='external'&&__lab.matchKeyStable(x)===__lab.matchKeyStable(m)))&&merged.findIndex(x=>__lab.matchKey(x)===__lab.matchKey(m))===i);
}

export function comparison(__lab,e){
 let local=__lab.essayMatches(e),[a,b]=__lab.versionPair(e),[x,y]=a&&b?__lab.diff(a.text,b.text):[a?[[a.text,'']]:[],b?[[b.text,'']]:[]];
 const pane=(v,t,label)=>v?'<article class="card textpane"><div class="pane-heading"><h2>'+__lab.esc(__lab.vn(v))+'</h2><small>'+__lab.wordCount(v.text)+' 词'+(v.kind==='personal'?(v.status==='done'?' · 已复盘':' · 待复盘'):(v.localId&&v!==__lab.latest(e,v.target_band)?' · 历史版本':''))+'</small></div><div class="paragraph-links">'+['intro','overview','body1','body2'].map((r,i)=>__lab.button('jumpParagraph',['开头','Overview','Body 1','Body 2'][i],'data-version="'+__lab.esc(__lab.key(v))+'" data-role="'+r+'"')).join('')+'</div><div class="essaytext" data-version="'+__lab.esc(__lab.key(v))+'">'+__lab.tagged(e,v,t,__lab.showKnowledge?local.filter(m=>m.version===__lab.key(v)):[])+'</div>'+__lab.versionExtras(e,v)+(__lab.showKnowledge?__lab.localReview(e,v,local):'')+'</article>':'<div class="card empty">尚无此目标版本。'+__lab.button('append','追加版本')+'</div>';
 return (__lab.showQuestion?__lab.questionPreview(e):'')+(e.comparePair?'<div class="iteration-pairbar"><span>'+__lab.esc(__lab.vn(a))+' ↔ '+__lab.esc(__lab.vn(b))+'</span>'+__lab.button('swapPair','交换左右')+__lab.button('defaultPair','恢复默认对比','class="textbtn"')+'</div>':'')+'<div class="compare-caption"><div>选中任意文字即可高亮或添加笔记</div><div class="legend">'+(__lab.mode!=='plain'?'<span><i class="legend-old"></i>删除</span><span><i class="legend-new"></i>新增</span>':'')+(__lab.showNotes?'<span><i class="legend-note"></i>个人标注</span>':'')+(__lab.showKnowledge?'<span class="knowledge-legend">知识关联</span>':'')+(__lab.showSpelling?'<span class="spelling-legend">拼写错误 · '+__lab.spellingRecords(e,false,'all').length+' 处</span>':'')+'</div></div>'+ ''+'<div class="essaygrid noindex reading-grid '+(a&&b?'has-pair':'')+'" style="--pane-height:'+Math.min(600,Math.max(100,Math.ceil(Math.max(__lab.wordCount(a?.text||''),__lab.wordCount(b?.text||''))/8)*27+30))+'px" data-reading-key="'+__lab.esc([__lab.pair,__lab.key(a),__lab.key(b)].join('/'))+'">'+pane(a,x)+pane(b,y)+'</div>'+__lab.changeReview(e)+__lab.corpusPanel(e);
}

export function bindReadingPanes(__lab){
 const grid=document.querySelector('.reading-grid[data-reading-key]'),e=__lab.active();
 if(!grid?.dataset?.readingKey||!e)return;
 const panes=[...grid.querySelectorAll('.essaytext[data-version]')],rk=grid.dataset.readingKey;
 if(!panes.length)return;
 e.readingPositions??={};const saved=e.readingPositions[rk]||{};
 const ignored=new WeakMap();
 const position=(p,value)=>{ignored.set(p,value);p.scrollTop=value};
 requestAnimationFrame(()=>{if(!grid.isConnected)return;for(const p of panes)position(p,__lab.scrollOffset(saved[p.dataset.version],p.scrollHeight,p.clientHeight))});
 for(const p of panes)p.addEventListener('scroll',()=>{
  if(!grid.isConnected||p.scrollHeight<=p.clientHeight)return;
  const expected=ignored.get(p);ignored.delete(p);
  if(expected!==undefined&&Math.abs(p.scrollTop-expected)<2)return;
  const ratio=__lab.scrollProgress(p.scrollTop,p.scrollHeight,p.clientHeight);
  const record=e.readingPositions[rk]??={};record[p.dataset.version]=ratio;
  if(__lab.state.settings.syncScroll!==false)for(const other of panes)if(other!==p&&other.scrollHeight>other.clientHeight){position(other,__lab.scrollOffset(ratio,other.scrollHeight,other.clientHeight));record[other.dataset.version]=ratio}
  clearTimeout(__lab.readingTimer);__lab.readingTimer=setTimeout(()=>{__lab.save()},250);
 },{passive:true});
}

export function jumpToEvidence(__lab,e,version,start,end){
 const v=[__lab.originals(e),...e.versions].find(x=>__lab.key(x)===version);
 if(!v||!Number.isInteger(start)||!Number.isInteger(end)||start<0||end<=start||end>v.text.length){__lab.toast('证据无法准确定位');return}
 if(__lab.page==='detail'&&__lab.selected===e.id&&__lab.tab==='compare'&&[...document.querySelectorAll('.essaytext[data-version]')].some(p=>p.dataset.version===version)){__lab.locateKnowledgeRange(version,start,end);return}
 __lab.closeKnowledgePanel();__lab.tab='compare';e.position=__lab.tab;__lab.sourceVersion=version==='original'?null:version;
 if(version==='original')__lab.pair=__lab.latest(e,7)?'o7':__lab.latest(e,6.5)?'o65':'o7';
 else __lab.pair=v.target_band===6.5?'o65':'o7';
 __lab.ensurePairFor(e,v);
 e.resumePair=__lab.pair;__lab.render();__lab.save();
 requestAnimationFrame(()=>{
  const pane=[...document.querySelectorAll('.essaytext[data-version]')].find(x=>x.dataset.version===version);
  const spans=pane&&[...pane.querySelectorAll('span[data-offset]')].filter(x=>+x.dataset.offset<end&&+x.dataset.offset+x.textContent.length>start);
  if(!spans?.length){__lab.toast('该证据无法准确定位');return}
  __lab.locateKnowledgeRange(version,start,end);
 });
}

export function evidenceList(__lab,v,values){return __lab.arr(values).length?'<ul>'+values.map(value=>{const a=__lab.uniqueEvidence(v.text,value);return '<li>'+__lab.esc(value)+(a?' '+__lab.button('jumpEvidence','定位证据','data-version="'+__lab.esc(__lab.key(v))+'" data-start="'+a.start+'" data-end="'+a.end+'" class="textbtn"'):'')+'</li>'}).join('')+'</ul>':'<p class="muted">未提供</p>'}

export function hideSelectionMenu(__lab){document.querySelector('#selection-menu')?.remove()}

export function capture(__lab,el){
 let s=getSelection();if(!s||!s.rangeCount||s.isCollapsed)return false;
 let r=s.getRangeAt(0);if(!el.contains(r.startContainer)||!el.contains(r.endContainer))return false;
 let rr=r.cloneRange();rr.selectNodeContents(el);rr.setEnd(r.startContainer,r.startOffset);let start=rr.toString().length,quote=r.toString(),end=start+quote.length;
 let v=[__lab.originals(__lab.active()),...__lab.active().versions].find(v=>__lab.key(v)===el.dataset.version);
 if(!quote.trim()||v?.text.slice(start,end)!==quote)return false;
 __lab.selection={versionLocal:el.dataset.version,start,end,quote};return r;
}

export function showSelectionMenu(__lab,r){
 __lab.hideSelectionMenu();let rect=r.getBoundingClientRect(),m=document.createElement('div');m.id='selection-menu';m.setAttribute('role','toolbar');m.setAttribute('aria-label','选区操作');m.innerHTML=Object.entries(__lab.colors).map(([c,t])=>__lab.button('quickHighlight','', 'class="swatch highlight-'+c+'" data-color="'+c+'" title="'+t+'高亮并收藏" aria-label="'+t+'高亮并收藏"')).join('')+__lab.button('highlightOnly','仅高亮')+__lab.button('selection','＋ 笔记')+__lab.button('manualLink','关联资料')+__lab.button('copySelection','复制');
 document.body.append(m);let w=m.offsetWidth,h=m.offsetHeight,top=rect.top-h-10;if(top<10)top=rect.bottom+8;m.style.left=Math.max(8,Math.min(innerWidth-w-8,rect.left+(rect.width-w)/2))+'px';m.style.top=Math.max(8,Math.min(innerHeight-h-8,top))+'px';
}

export function examineSelection(__lab){if(__lab.page!=='detail'||!['compare','knowledge'].includes(__lab.tab)||__lab.dialog.open)return;let s=getSelection(),el=s?.anchorNode?.parentElement?.closest('.essaytext');if(el){let r=__lab.capture(el);if(r){__lab.showSelectionMenu(r);return}}__lab.hideSelectionMenu()}

export function selectionRecord(__lab,color='yellow'){
 if(!__lab.selection||!__lab.active()||!__lab.selection.quote.trim())throw Error('请先选中正文');
 let current=__lab.annotationLive().find(n=>n.essayId===__lab.selected&&n.versionLocal===__lab.selection.versionLocal&&n.start===__lab.selection.start&&n.end===__lab.selection.end);
 return current||{id:__lab.uid(),essayId:__lab.selected,...__lab.selection,title:__lab.selection.quote,kind:'expression',category:'待整理',rule:'',condition:'',mastery:'已收藏',due:__lab.today(),confirmed:false,color};
}

export async function quickHighlight(__lab,color){
 let n=__lab.selectionRecord(color);n.color=__lab.noteColor(color);n.highlightOnly=false;if(!__lab.state.notes.some(x=>x.id===n.id))__lab.state.notes.push(n);
 __lab.showNotes=true;__lab.hideSelectionMenu();getSelection()?.removeAllRanges();__lab.selection=null;await __lab.persistRender();__lab.toast('已高亮并收藏到知识笔记本');
}

export function openSource(__lab,n){
 __lab.rememberOrigin();
 let e=__lab.state.essays.find(x=>x.id===n.essayId);if(!e)throw Error('来源作文已不存在');if(e.trash)throw Error('请先从回收站恢复来源作文');
 __lab.detail(e.id,'compare');__lab.returnNotes=true;__lab.showNotes=true;let v=[e.review.original,...e.versions].find(x=>__lab.key(x)===n.versionLocal);
 if(v?.target_band){__lab.sourceVersion=__lab.key(v);__lab.pair=v.target_band===6.5?'o65':'o7'}else if(v===e.review.original)__lab.pair=__lab.latest(e,7)?'o7':'o65';__lab.ensurePairFor(e,v);
 __lab.render();requestAnimationFrame(()=>{let pane=[...document.querySelectorAll('.essaytext')].find(x=>x.dataset.version===__lab.key(v));if(!pane)return __lab.toast('源版本缺失，已打开作文');
 let pos=Number.isInteger(n.start)&&v.text.slice(n.start,n.end)===n.quote?n.start:-1;
 if(pos<0&&n.quote){let first=v.text.indexOf(n.quote);if(first>=0&&v.text.indexOf(n.quote,first+1)<0)pos=first}
 let span=pos>=0?[...pane.querySelectorAll('span[data-offset]')].find(x=>+x.dataset.offset<=pos&&+x.dataset.offset+x.textContent.length>pos):null;
 if(span){let related=[...pane.querySelectorAll('span[data-offset]')].filter(x=>+x.dataset.offset<pos+n.quote.length&&+x.dataset.offset+x.textContent.length>pos);related.forEach(x=>x.classList.add('focus-change'));span.scrollIntoView({block:'center',behavior:'smooth'});setTimeout(()=>related.forEach(x=>x.classList.remove('focus-change')),2500)}
 else{pane.scrollIntoView({block:'center'});__lab.toast('已打开来源版本，原收藏未含可定位的精确选区')}
 });
}

export function thoughtItems(__lab,v){if(v===null||v===undefined)return [];return Array.isArray(v)?v:[v]}

export function thoughtText(__lab,v){if(v===null||v===undefined)return '';if(Array.isArray(v))return v.map(__lab.thoughtText).filter(Boolean).join('；');if(typeof v==='object')return Object.entries(v).map(([k,x])=>x===null||x===undefined||x===''?null:__lab.esc(k)+': '+__lab.thoughtText(x)).filter(Boolean).join(' · ');return __lab.esc(v)}

export function thoughtBody(__lab,v){let xs=__lab.thoughtItems(v).filter(x=>x!==null&&x!==undefined&&x!=='');return xs.length?'<ul class="thought-list">'+xs.map(x=>'<li>'+__lab.thoughtText(x)+'</li>').join('')+'</ul>':'<p class="muted">AI 尚未提供这部分思路。</p>'}

export function originalChecks(__lab,r,keys){let hits=__lab.arr(r.checks).filter(c=>keys.some(k=>(c.category+' '+c.status+' '+c.reason+' '+c.evidence).toLowerCase().includes(k)));return hits.slice(0,3)}

export function thoughtCard(__lab,n,title,content,extra=''){return '<section class="thought-section"><div class="thought-index">'+String(n).padStart(2,'0')+'</div><div class="thought-main"><div class="thought-title"><h3>'+title+'</h3>'+extra+'</div>'+content+'</div></section>'}

export function thoughtPlans(__lab,a,key){let values=__lab.thoughtItems(a[key]).filter(x=>x!==null&&x!==undefined&&x!=='');return values.map((v,i)=>'<div class="thought-option">'+(values.length>1?'<span class="option-label">方案 '+(i+1)+'</span>':'')+__lab.thoughtBody(v)+'</div>').join('')||'<p class="muted">AI 尚未提供这部分思路。</p>'}

export function question(__lab,e){
 let q=e.review.question,a=e.review.analysis||{},data=__lab.arr(e.data),hasData=data.some(d=>d.value!==null&&d.value!==undefined&&d.value!==''),groups=__lab.thoughtItems(a.body1_options).length||__lab.thoughtItems(a.body2_options).length;
 let imageContent=e.assets.length?'<div class="thought-images">'+e.assets.map(x=>'<button type="button" class="thought-image" data-action="zoom" data-id="'+__lab.esc(x.id)+'"><img src="'+__lab.objUrl(x.blob)+'" alt="'+__lab.esc(x.name)+'"><span>'+__lab.esc(x.name)+' · 点击放大</span></button>').join('')+'</div>':'<div class="thought-upload"><span>尚未上传题目图片</span>'+__lab.button('attach','＋ 上传题图')+'</div>';
 let checks=__lab.arr(e.review.checks), aiAlignment=__lab.thoughtItems(a.original_alignment), positives=checks.filter(c=>/correct|covered|准确|已覆盖|抓住/.test(String(c.status)+' '+String(c.reason))),gaps=checks.filter(c=>/missing|omit|遗漏|未提|incorrect|错误/.test(String(c.status)+' '+String(c.reason)));
 let originalReview=aiAlignment.length?'<div class="thought-feedback">'+__lab.thoughtBody(aiAlignment)+'</div>':(positives.length||gaps.length)?'<div class="thought-feedback">'+(positives.length?'<span class="feedback-good">原文已抓住：'+__lab.thoughtText(positives.slice(0,2).map(c=>c.category||c.evidence))+'</span>':'')+(gaps.length?'<span class="feedback-gap">可补充：'+__lab.thoughtText(gaps.slice(0,2).map(c=>c.category||c.evidence))+'</span>':'')+'</div>':'';
 let opening=a.opening||a.introduction||a.opening_options,ov=a.overview_options||a.overview,body1=a.body1_options||a.body1,body2=a.body2_options||a.body2;
 let mainThought='<div class="thought-intro"><span class="pill">'+__lab.esc(q.logic.join(' / ')||'先看图表类型')+'</span><p>沿着四段文章结构组织构思，再回到你的原文核对特征。</p></div>'+
 __lab.thoughtCard(1,'开头',__lab.thoughtItems(a['opening_options']).length?__lab.thoughtPlans(a,'opening_options'):__lab.thoughtBody(opening),'<span class="thought-hint">改写题目 · 不加入图外信息</span>')+
 __lab.thoughtCard(2,'Overview',__lab.thoughtItems(a['overview_options']).length?__lab.thoughtPlans(a,'overview_options'):__lab.thoughtBody(ov),'<span class="thought-hint">概括 2–3 个主要特征 · 不堆细节数据</span>')+
 __lab.thoughtCard(3,'Body 1 思路',__lab.thoughtItems(a['body1_options']).length?__lab.thoughtPlans(a,'body1_options'):__lab.thoughtBody(body1),'<span class="thought-hint">分组依据 · 覆盖项目 · 关键数据</span>')+
 __lab.thoughtCard(4,'Body 2 思路',__lab.thoughtItems(a['body2_options']).length?__lab.thoughtPlans(a,'body2_options'):__lab.thoughtBody(body2),'<span class="thought-hint">与 Body 1 对照 · 补足主要项目</span>')+
 originalReview;
 return '<div class="thought-page">'+
 '<details class="thought-question"><summary><span>题目与原图</span><small>'+__lab.esc(q.forms.join(' / ')||q.logic.join(' / ')||'展开查看题目')+'</small></summary><div class="thought-question-content"><div class="thought-prompt">'+(q.prompt?'<p>'+__lab.esc(q.prompt)+'</p>':'<p class="muted">未提供题目文字</p>')+'</div>'+imageContent+'</div></details>'+
 '<div class="thought-layout"><section class="thought-draft">'+__lab.personalPlanHtml(e)+'<div class="thought-heading"><div><h2>考场草稿思路</h2><p>先看组织逻辑，再动笔写英文。</p></div><span class="thought-status">AI 参考 · 可与原文对照</span></div>'+mainThought+
 '</section>'+
 '<aside class="thought-side"><details class="thought-data"><summary><span>识别数据</span><small>'+(hasData?data.length+' 项 · '+(e.verified?'已核对':'待核对'):'未识别数据')+'</small></summary>'+(hasData?'<p class="data-note">仅供核对；未确认的数据会保留待核对标记，不影响查看构思。</p><div class="table-scroll"><table><thead><tr><th>项目</th><th>时期</th><th>数值</th><th>单位</th></tr></thead><tbody>'+data.map((d,i)=>'<tr><td>'+__lab.esc(d.item)+'</td><td>'+__lab.esc(d.period)+'</td><td><input type="number" step="any" data-action="datum" data-i="'+i+'" value="'+__lab.esc(d.value??'')+'"></td><td>'+__lab.esc(d.unit)+(d.status==='uncertain'?' · 待核对':'')+'</td></tr>').join('')+'</tbody></table></div>'+__lab.button('verify',e.verified?'已确认数据':'确认数据','class="data-verify"'):'<p class="muted">没有识别数据。可以先按题图构思，或在这里补传图片后重新导入。</p>')+'</details>'+
 '<details class="thought-source"><summary><span>原始题图</span><small>'+e.assets.length+' 张</small></summary>'+imageContent+'</details>'+__lab.button('contextLibrary','查找本题资料')+'</aside></div></div>'
}

export function score(__lab,e){return '<p class="warn">AI 预估 · 不是正式 IELTS 成绩。'+(!e.assets.length?' 缺少题图，TA 结论受限。':'')+'</p>'+[e.review.original,__lab.latest(e,6.5),__lab.latest(e,7)].filter(Boolean).map(v=>__lab.panel(__lab.vn(v),' <div class="toolbar">整体估分：<strong class="score">'+(Object.values(v.assessment.criteria).some(c=>c.band===null)?'—':__lab.esc(v.assessment.overall??'—'))+'</strong> · '+__lab.wordCount(v.text)+'词</div><div class="grid">'+Object.entries(v.assessment.criteria).map(([k,c])=>'<div class="card"><h3>'+k+' <span class="score">'+__lab.esc(c.band??'—')+'</span></h3>证据'+__lab.evidenceList(v,c.evidence)+'优势'+__lab.list(c.strengths)+'下一档差距'+__lab.list(c.next_gap)+'优先事项'+__lab.list(c.priority)+'</div>').join('')+'</div>'+__lab.list(v.assessment.limitations))).join('')+__lab.panel('分数差距','<h3>向 6.5 提升</h3>'+__lab.list(e.review.band_gap.to_65)+'<h3>向 7.0 提升</h3>'+__lab.list(e.review.band_gap.to_70))}

export function rewritePanel(__lab,e){
 const root=e.rewriteOf||e.id,related=__lab.live().filter(x=>x.id!==e.id&&(x.id===root||x.rewriteOf===root));
 return __lab.panel('同题独立写作','<p class="muted">每次重写都是独立原文，不是目标范文。' + (related.length?' 已有关联 '+related.length+' 篇。':'')+'</p>'+related.map(x=>'<div class="row"><span>'+__lab.esc(x.review.essay.title)+' · '+__lab.esc(x.review.essay.written_at||'未填日期')+'</span>'+'<div class="toolbar">'+__lab.button('open','查看','data-id="'+__lab.esc(x.id)+'"')+__lab.button('compareRewrite','对比原文','data-id="'+__lab.esc(x.id)+'"')+'</div></div>').join('')+__lab.button('rewrite','＋ 同题独立重写','class="primary"'))
}

export function summary(__lab,e){return '<div class="grid">'+__lab.panel('本篇复盘',Object.entries(e.review.review_summary).map(([k,v])=>'<h3>'+({strengths:'原文优势',priorities:'优先问题',takeaways:'可复用方法'}[k])+'</h3>'+__lab.list(v)).join('')+__lab.button('tab','深度复盘：查看题图','data-tab="question"')+__lab.button('done',e.status==='done'?'重新打开复盘':'标记已复盘','class="primary"'))+__lab.panel('下次目标',__lab.goals(e)+__lab.button('addgoal','添加目标')+__lab.button('editgoals','编辑目标'))+__lab.reflectionPanel(e)+'</div>'+__lab.rewritePanel(e)+__lab.panel('原文检查',e.review.checks.map(c=>'<div class="change"><strong>'+__lab.esc(c.category)+' · '+__lab.esc(c.status)+'</strong><p>'+__lab.esc(c.evidence)+'</p>'+__lab.esc(c.reason)+'</div>').join('')||'<p>未提供</p>')+__lab.panel('候选知识点',__lab.candidateList(e))+__lab.panel('AI 修改说明','<details><summary>展开逐项修改理由（不占对比阅读区）</summary>'+[6.5,7].map(b=>{let v=__lab.latest(e,b);return v?'<h3>目标 '+b.toFixed(1)+'</h3>'+__lab.arr(v.changes).map(c=>'<div class="change"><strong>'+__lab.esc(c.category)+'</strong> · '+__lab.esc(c.criteria.join('/'))+'<p>'+__lab.esc(c.reason)+'</p><p class="muted">'+__lab.esc(c.rule)+' · '+__lab.esc(c.condition)+'</p></div>').join(''):''}).join('')+'</details>')}

export function candidateList(__lab,e,q=''){return e.candidates.filter(k=>!k.state&&JSON.stringify(k).toLowerCase().includes(q.toLowerCase())).map(k=>'<div class="row"><div><strong>'+__lab.esc(k.title)+'</strong><p>'+__lab.esc(k.rule)+'</p><span class="pill">'+__lab.esc(k.category)+'</span></div><div>'+__lab.button('candidate','收藏','data-id="'+e.id+'" data-k="'+k.localId+'"')+__lab.button('skipcandidate','忽略','data-id="'+e.id+'" data-k="'+k.localId+'"')+'</div></div>').join('')||'<p class="muted">暂无待处理候选</p>'}
