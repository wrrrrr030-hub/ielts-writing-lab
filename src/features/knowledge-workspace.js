import {suggestions} from './review-reader.js';
// Feature functions with explicit live dependencies. No implicit application globals.
export function currentWorkVersion(__lab,e){return [__lab.originals(e),...e.versions].find(v=>__lab.key(v)===e.knowledgeReviewVersion)||__lab.originals(e)}

export function matchRole(__lab,v,m){return __lab.arr(v.paragraphs).find(p=>{let i=v.text.indexOf(p.text);return i>=0&&v.text.indexOf(p.text,i+1)<0&&m.start>=i&&m.end<=i+p.text.length})?.role}

export function sentenceAt(__lab,v,start,end){return __lab.sentences(v).find(s=>s.start<end&&s.end>start)||{start,end,quote:v.text.slice(start,end)}}

export function clearKnowledgeFocus(__lab){document.querySelectorAll('.essaytext .focus-change').forEach(x=>x.classList.remove('focus-change'))}

export function locateKnowledgeRange(__lab,version,start,end,scroll=true){
 __lab.clearKnowledgeFocus();const pane=[...document.querySelectorAll('.essaytext[data-version]')].find(x=>x.dataset.version===version);
 if(!pane)return false;const spans=[...pane.querySelectorAll('span[data-offset]')].filter(x=>+x.dataset.offset<end&&+x.dataset.offset+x.textContent.length>start);
 if(!spans.length)return false;spans.forEach(x=>x.classList.add('focus-change'));if(scroll)spans[0].scrollIntoView({block:'center',inline:'nearest'});return true;
}

export function contextualMatches(__lab,e,s,ms=__lab.essayMatches(e)){
 if(!s?.version)return [];let v=[__lab.originals(e),...e.versions].find(x=>__lab.key(x)===s.version);if(!v)return [];
 let sent=__lab.sentenceAt(v,s.start,s.end),items=ms.filter(m=>m.version===s.version&&m.start<sent.end&&m.end>sent.start);
 // Keep distinct knowledge and evidence, but don't show the same knowledge repeatedly for this sentence.
 return items.sort((a,b)=>Number(b.knowledgeId===s.id)-Number(a.knowledgeId===s.id)||Number(b.status==='review_error')-Number(a.status==='review_error')||Number(a.status==='opportunity')-Number(b.status==='opportunity')||a.start-b.start).filter((m,i,a)=>a.findIndex(x=>x.knowledgeId===m.knowledgeId)===i);
}

export function chooseKnowledgeMatch(__lab,m,scroll=true){
 const context={version:m.version,start:m.start,end:m.end,id:m.knowledgeId,match:__lab.matchKey(m)};
 if(__lab.tab==='knowledge'){__lab.workSelected=context;__lab.refreshKnowledgeWorkspace()}else{__lab.drawerState=context;const old=__lab.$('#knowledge-drawer');if(old)old.scrollTop=0;__lab.renderKnowledgeDrawer()}
 __lab.locateKnowledgeRange(m.version,m.start,m.end,scroll);
 if(__lab.tab==='knowledge'&&matchMedia('(max-width: 900px)').matches)__lab.$('#work-right')?.scrollIntoView({block:'start'});
}

export function openKnowledgeSpan(__lab,el){
 if(__lab.page!=='detail')return;const e=__lab.active(),version=el.closest('.essaytext')?.dataset.version,start=+el.dataset.offset,end=start+el.textContent.length;
 if(!version||!Number.isFinite(start))return;
 const ms=__lab.essayMatches(e),s={version,start,end,id:el.dataset.knowledge},matches=__lab.contextualMatches(e,s,ms),m=ms.find(x=>x.version===version&&x.knowledgeId===s.id&&x.start<end&&x.end>start)||matches[0];
 if(m)__lab.chooseKnowledgeMatch(m,false);
 else if(__lab.tab==='knowledge'){__lab.workSelected={version,start,end,id:null};__lab.refreshKnowledgeWorkspace();__lab.locateKnowledgeRange(version,start,end,false)}
}

export function openKnowledgeId(__lab,id,version,start,end){
 let e=__lab.active(),ms=__lab.essayMatches(e),shown=[...document.querySelectorAll('.essaytext[data-version]')].map(x=>x.dataset.version);
 let m=ms.find(x=>x.knowledgeId===id&&x.version===version&&x.start===+start&&x.end===+end)||ms.find(x=>x.knowledgeId===id&&shown.includes(x.version));
 if(m){__lab.chooseKnowledgeMatch(m,true);return}if(__lab.tab==='knowledge'){__lab.workSelected={id};__lab.refreshKnowledgeWorkspace()}else{__lab.drawerState={id};__lab.renderKnowledgeDrawer()}
}

export function closeKnowledgePanel(__lab){__lab.drawerState=null;document.querySelector('#knowledge-drawer')?.remove();document.body.classList.remove('knowledge-drawer-open');__lab.clearKnowledgeFocus()}

export function detailKnowledgeContent(__lab,e,s,ms=__lab.essayMatches(e)){
 if(!s)return '<p class="muted">点击左侧虚线或下方匹配条目查看知识。</p>';
 let k=__lab.state.knowledge.find(x=>x.id===s.id);if(!k)return suggestions(__lab,e,s);
 let candidates=__lab.contextualMatches(e,s,ms),m=ms.find(x=>__lab.matchKey(x)===s.match)||candidates.find(x=>x.knowledgeId===s.id),l=__lab.state.knowledgeLinks.find(x=>x.knowledgeId===k.id),g=__lab.grammarRule(k);
 const meaning=k.meaning?.trim(),condition=k.condition?.trim();
 const source=k.sources.map(src=>'<div class="work-source"><div>'+__lab.esc(src.title||src.file||'个人资料')+(src.page?' · P.'+__lab.esc(src.page):'')+'</div>'+(src.resourceId?'<div class="toolbar">'+__lab.button('pdfView','预览第 '+(src.page||1)+' 页','data-id="'+__lab.esc(src.resourceId)+'" data-page="'+(src.page||1)+'"')+__lab.button('pdfDownload','下载 PDF','data-id="'+__lab.esc(src.resourceId)+'"')+'</div>':'')+'</div>').join('');
 const choice=candidates.length>1?'<div class="work-choices"><h3>本句关联知识 · '+candidates.length+'</h3>'+candidates.map(x=>{let entry=__lab.state.knowledge.find(y=>y.id===x.knowledgeId);return __lab.button('workPick',entry?.title||'知识','data-match="'+__lab.esc(__lab.matchKey(x))+'" class="'+(x.knowledgeId===k.id?'active':'')+'"')}).join('')+'</div>':'';
 const contextual=m?'<section class="work-context"><small>'+__lab.esc(__lab.matchLabels[m.status]||m.status)+' · '+__lab.esc(__lab.vn([__lab.originals(e),...e.versions].find(v=>__lab.key(v)===m.version)))+'</small><p class="work-quote">'+__lab.esc(m.quote)+'</p><p>'+__lab.esc(m.reason)+'</p>'+__lab.button('workLocate','定位原句','class="textbtn"')+__lab.button('rejectMatch','不适用此关联','data-match-key="'+__lab.esc(__lab.matchKeyStable(m))+'" class="textbtn"')+(m.replacement?'<small>导入批改建议（请核对）</small><p>'+__lab.esc(m.replacement)+'</p>':'')+'</section>':'<p class="muted">尚无当前句子定位证据，仅显示资料内容。</p>';
 const traces=__lab.versionsOf(e).map(v=>{let entries=ms.filter(x=>x.knowledgeId===k.id&&x.version===__lab.key(v));return '<div class="work-trace"><small>'+__lab.esc(__lab.vn(v))+'</small>'+(entries.length?entries.map(x=>__lab.button('workTrace',x.quote,'data-match="'+__lab.esc(__lab.matchKey(x))+'" title="'+__lab.esc(__lab.matchLabels[x.status]||x.status)+'" class="textbtn"')).join(''):'<span class="muted">暂无匹配证据</span>')+'</div>'}).join('');
 return suggestions(__lab,e,s,true)+'<div class="work-detail-body"><div class="work-detail-title"><small>'+__lab.esc(__lab.knowledgeKind(k))+'</small><h2>'+__lab.esc(k.title)+'</h2></div>'+contextual+choice+'<p class="work-expression">'+__lab.esc(k.text)+'</p>'+(meaning?'<p>'+__lab.esc(meaning)+'</p>':'')+(condition&&condition!==meaning?'<section class="work-section"><h3>适用条件</h3><p>'+__lab.esc(condition)+'</p></section>':'')+(g?'<details class="work-section"><summary>规则与补充示例（非 PDF 原文）</summary><p>'+__lab.esc(g.structure)+'</p>'+(g.condition!==condition?'<p>'+__lab.esc(g.condition)+'</p>':'')+'<p class="grammar-wrong">✗ '+__lab.esc(g.wrong)+'</p><p class="grammar-right">✓ '+__lab.esc(g.right)+'</p></details>':'')+'<section class="work-section"><h3>资料来源</h3>'+(source||'<p class="muted">尚未提供来源</p>')+'</section>'+__lab.button('knowledgeSave',l?.saved?'已收藏 · 取消收藏':'收藏至笔记本','data-k="'+__lab.esc(k.id)+'" class="primary work-save"')+(l?.saved?'<details class="work-section"><summary>个人笔记与掌握状态</summary><form id="workKnowledgeMemo" data-k="'+__lab.esc(k.id)+'"><label>笔记<textarea name="memo" rows="3">'+__lab.esc(l.memo)+'</textarea></label><label>掌握状态<select name="mastery">'+['已收藏','已理解','能回忆','已应用','稳定掌握'].map(x=>'<option '+(x===l.mastery?'selected':'')+'>'+x+'</option>').join('')+'</select></label><button>保存笔记</button></form></details>':'')+'<details class="work-section"><summary>本篇跨版本追踪</summary>'+traces+'</details><details class="work-section"><summary>历史作文引用</summary>'+__lab.referenceRows(__lab.knowledgeReferences(k.id).filter(x=>x.e.id!==e.id))+'</details></div>';
}

export function renderKnowledgeDrawer(__lab){
 let old=document.querySelector('#knowledge-drawer');
 if(!__lab.drawerState||__lab.page!=='detail'||__lab.tab!=='compare'){old?.remove();document.body.classList.remove('knowledge-drawer-open');return}
 let el=old||document.createElement('aside');el.id='knowledge-drawer';el.className='knowledge-drawer';el.setAttribute('aria-label','知识详情');let scroll=old?.scrollTop||0;
 el.innerHTML='<div class="drawer-head"><strong>知识详情</strong>'+__lab.button('knowledgePanelClose','关闭','aria-label="关闭知识详情" class="textbtn"')+'</div>'+__lab.detailKnowledgeContent(__lab.active(),__lab.drawerState);
 if(!old)document.body.append(el);document.body.classList.add('knowledge-drawer-open');el.scrollTop=scroll;
}

export function workList(__lab,e,v,ms){
 let entries=ms.filter(m=>m.version===__lab.key(v)&& (__lab.workFilter==='all'||__lab.matchGroup(m)===__lab.workFilter)&&(__lab.workPart==='all'||__lab.matchRole(v,m)===__lab.workPart));
 let visible=entries.filter((m,i,a)=>a.findIndex(x=>x.knowledgeId===m.knowledgeId&&x.start===m.start&&x.end===m.end&&x.status===m.status)===i);
 return '<div class="work-list-head"><h3>本版本关联 · '+visible.length+' 处</h3>'+__lab.button('contextLibrary','资料库 ↗','class="textbtn"')+'</div><div class="work-filter">'+__lab.selectBox('work-filter',__lab.workFilter,Object.keys(__lab.groupLabels),__lab.groupLabels)+__lab.selectBox('work-part',__lab.workPart,Object.keys(__lab.roleLabels),__lab.roleLabels)+'</div>'+(visible.length?visible.map(m=>{const k=__lab.state.knowledge.find(x=>x.id===m.knowledgeId);return '<button class="work-match '+(__lab.workSelected?.match===__lab.matchKey(m)?'active':'')+'" data-action="workPick" data-match="'+__lab.esc(__lab.matchKey(m))+'"><small>'+__lab.esc(__lab.matchLabels[m.status]||m.status)+' · '+__lab.esc(__lab.roleLabels[__lab.matchRole(v,m)]||'段落未标注')+'</small><strong>'+__lab.esc(k?.title)+'</strong><span>'+__lab.esc(m.quote)+'</span></button>'}).join(''):'<p class="muted">暂无匹配。点击左侧句子查找相似表达，或调整筛选。</p>');
}

export function refreshKnowledgeWorkspace(__lab){
 let right=__lab.$('#work-right');if(!right||__lab.page!=='detail'||__lab.tab!=='knowledge')return;const e=__lab.active(),v=__lab.currentWorkVersion(e),ms=__lab.essayMatches(e);
 right.innerHTML='<div class="work-right-head"><h2>关联知识</h2>'+(__lab.workSelected?__lab.button('workClear','返回全部','class="textbtn"'):'')+'</div>'+(__lab.workSelected?__lab.detailKnowledgeContent(e,__lab.workSelected,ms):'')+__lab.workList(e,v,ms);right.scrollTop=0;
}

export function knowledgeWorkspace(__lab,e){
 let v=__lab.currentWorkVersion(e),ms=__lab.essayMatches(e),versions=[__lab.originals(e),__lab.latest(e,6.5),__lab.latest(e,7)];const extra=e.versions.filter(x=>!versions.slice(0,3).includes(x));
 return '<div class="work-top"><div class="segments">'+[0,1,2].map(i=>__lab.button('workVersion',i===0?'我的原文':i===1?'Band 6.5':i===2?'Band 7.0':'历史版本',(versions[i]?'data-version="'+__lab.esc(__lab.key(versions[i]))+'"':'disabled')+' class="'+(versions[i]===v?'active':'')+'"')).join('')+(extra.length?'<label class="iteration-work-select"><select id="work-version" aria-label="更多作文版本"><option value="">其他版本</option>'+extra.map(x=>'<option value="'+__lab.esc(__lab.key(x))+'" '+(x===v?'selected':'')+'>'+__lab.esc(__lab.versionOption(e,x))+'</option>').join('')+'</select></label>':'')+'</div><div class="toolbar">'+__lab.button('toggleNotes',__lab.showNotes?'隐藏笔记':'显示笔记')+__lab.button('toggleSpelling',__lab.showSpelling?'隐藏错词':'显示错词')+((e.rejectedKnowledge||[]).length?__lab.button('resetRejected','恢复隐藏关联','class="textbtn"'):'')+'</div></div><div class="knowledge-study reading-grid" data-reading-key="knowledge/'+__lab.esc(__lab.key(v))+'"><section class="card work-reading"><div class="pane-heading"><h2>'+__lab.esc(__lab.vn(v))+'</h2><small>'+__lab.wordCount(v.text)+' 词</small></div><div class="paragraph-links">'+['intro','overview','body1','body2'].map((r,i)=>__lab.button('jumpParagraph',['开头','Overview','Body 1','Body 2'][i],'data-version="'+__lab.esc(__lab.key(v))+'" data-role="'+r+'"')).join('')+'</div><p class="muted work-hint">点击句子查看关联和相似表达，选中文字可记笔记。</p><div class="essaytext" data-version="'+__lab.esc(__lab.key(v))+'">'+__lab.tagged(e,v,[[v.text,'']],ms.filter(m=>m.version===__lab.key(v)))+'</div></section><aside class="card work-right" id="work-right"><div class="work-right-head"><h2>关联知识</h2>'+(__lab.workSelected?__lab.button('workClear','返回全部','class="textbtn"'):'')+'</div>'+(__lab.workSelected?__lab.detailKnowledgeContent(e,__lab.workSelected,ms):'')+__lab.workList(e,v,ms)+'</aside></div>';
}

export function jumpLibraryPage(__lab,i){
 const pages=Math.max(1,Math.ceil(__lab.libraryResults().length/24));
 if(!Number.isInteger(i)||i<0||i>=pages)return;
 __lab.libPage=i;__lab.libSelected=null;__lab.libMobileDetail=false;__lab.render();
 document.querySelector('.library-list')?.scrollIntoView({block:'start'});
}

export function librarySources(__lab){
 const groups=new Map();
 for(const k of __lab.state.knowledge.filter(k=>!k.deleted)){
  for(const src of k.sources.length?k.sources:[{}]){
   const key=src.resourceId?'id:'+src.resourceId:'name:'+(src.file||src.title||'');
   if(!groups.has(key))groups.set(key,{key,label:__lab.state.resources.find(r=>r.id===src.resourceId)?.name||src.file||src.title||'无来源',ids:[]});
   const g=groups.get(key);if(!g.ids.includes(k.id))g.ids.push(k.id);
  }
 }
 return [...groups.values()].sort((a,b)=>a.label.localeCompare(b.label));
}

export function libraryManageDialog(__lab){
 const active=__lab.state.knowledge.filter(k=>!k.deleted),kinds=[...new Set(active.map(__lab.knowledgeKind))].sort(),sources=__lab.librarySources(),n=__lab.state.knowledge.length-active.length;
 __lab.showDialog('<div class="dialog-head"><h2>管理知识</h2>'+__lab.button('close','关闭')+'</div><p class="muted">当前 '+active.length+' 条有效知识。删除只移入回收站，原始 PDF、作文、笔记、错词均保留。</p><div class="lib-manage-group"><h3>按分类删除</h3><div class="lib-manage-line"><select id="delete-category" aria-label="删除分类">'+kinds.map(k=>'<option value="'+__lab.esc(k)+'">'+__lab.esc(k)+'（'+active.filter(x=>__lab.knowledgeKind(x)===k).length+'）</option>').join('')+'</select>'+__lab.button('libDeleteCategory','删除分类','class="danger" '+(kinds.length?'':'disabled'))+'</div></div><div class="lib-manage-group"><h3>按来源删除</h3><p class="muted">包含关联此来源的所有知识（含多来源条目），不删除 PDF 文件。</p><div class="lib-manage-line"><select id="delete-source" aria-label="删除来源">'+sources.map(g=>'<option value="'+__lab.esc(g.key)+'">'+__lab.esc(g.label)+'（'+g.ids.length+'）</option>').join('')+'</select>'+__lab.button('libDeleteSource','删除来源知识','class="danger" '+(sources.length?'':'disabled'))+'</div></div><div class="lib-manage-group lib-danger-zone"><h3>全部知识</h3><p>不受当前筛选条件影响，需要双重确认。</p>'+__lab.button('libDeleteAll','一键删除全部','class="danger" '+(active.length?'':'disabled'))+'</div><div class="toolbar">'+__lab.button('libTrash','知识回收站（'+n+'）')+'</div>');
}

export function libraryDeleteConfirm(__lab,ids,label,all=false){
 const set=new Set(ids),items=__lab.state.knowledge.filter(k=>!k.deleted&&set.has(k.id));
 if(!items.length){__lab.toast('没有可删除的知识');return;}
 __lab.libDeletePending={ids:items.map(k=>k.id),label,phrase:all?'删除全部':'删除'};
 __lab.showDialog('<div class="dialog-head"><h2>确认删除 · 第 1 步 / 2</h2>'+__lab.button('close','关闭')+'</div><p>范围：'+__lab.esc(label)+'。将 '+items.length+' 条知识移入回收站。</p><ul>'+items.slice(0,5).map(k=>'<li>'+__lab.esc(k.title)+'</li>').join('')+(items.length>5?'<li>另有 '+(items.length-5)+' 条</li>':'')+'</ul><p class="muted">不会删除原始 PDF、历史作文、笔记、错词或已保存的作文改写。可在回收站恢复。</p><div class="toolbar">'+__lab.button('close','取消')+__lab.button('libDeleteNext','继续确认','class="danger"')+'</div>');
}

export function libraryDeleteSecond(__lab){
 if(!__lab.libDeletePending)return;
 const {ids,label,phrase}=__lab.libDeletePending;
 __lab.showDialog('<div class="dialog-head"><h2>最终确认 · 第 2 步 / 2</h2>'+__lab.button('close','关闭')+'</div><p>即将删除 '+__lab.esc(label)+'，共 '+ids.length+' 条。</p><label>请输入「'+phrase+'」<input id="lib-delete-phrase" autocomplete="off" autofocus></label><div class="toolbar">'+__lab.button('close','取消')+__lab.button('libDeleteCommit','确认删除','class="danger" disabled')+'</div>');
 let input=__lab.dialog.querySelector('#lib-delete-phrase'),commit=__lab.dialog.querySelector('[data-action="libDeleteCommit"]');
 input.addEventListener('input',()=>{commit.disabled=input.value!==phrase});
 input.focus();
}

export async function commitLibraryDelete(__lab){
 if(__lab.libraryBusy||!__lab.libDeletePending||__lab.dialog.querySelector('#lib-delete-phrase')?.value!==__lab.libDeletePending.phrase)return;
 const pending=__lab.libDeletePending,copy=structuredClone(__lab.state);
 const count=__lab.archiveKnowledge(copy,pending.ids,pending.label);
 __lab.libraryBusy=true;__lab.dialog.inert=true;
 try{if(await __lab.save(copy)){__lab.state=copy;__lab.libDeletePending=null;__lab.libChecked.clear();__lab.libBatch=false;__lab.libSelected=null;__lab.libMobileDetail=false;__lab.libPage=0;__lab.dialog.close();__lab.render();__lab.toast('已移入回收站 '+count+' 条知识')}}finally{__lab.libraryBusy=false;__lab.dialog.inert=false}
}

export function libraryTrashDialog(__lab){
 const entries=__lab.state.knowledge.filter(k=>k.deleted).sort((a,b)=>String(b.deletedAt||'').localeCompare(String(a.deletedAt||'')));
 __lab.showDialog('<div class="dialog-head"><h2>知识回收站 · '+entries.length+' 条</h2>'+__lab.button('close','关闭')+'</div><p class="muted">恢复后重新参与匹配；与现有知识重复的条目将留在回收站，不覆盖新知识。</p><div class="toolbar">'+__lab.button('libRestoreAll','恢复全部','class="primary" '+(entries.length?'':'disabled'))+'</div><div class="lib-trash-list">'+(entries.length?entries.map(k=>'<div class="trash-row"><div><strong>'+__lab.esc(k.title)+'</strong><small>'+__lab.esc(__lab.knowledgeKind(k))+' · '+__lab.esc(k.deletedReason||'历史归档')+'</small><small>'+__lab.esc(k.text)+'</small></div>'+__lab.button('libRestoreOne','恢复','data-k="'+__lab.esc(k.id)+'"')+'</div>').join(''):'<p class="empty">回收站为空</p>')+'</div>');
}

export async function libraryRestore(__lab,ids){
 if(__lab.libraryBusy)return;
 const copy=structuredClone(__lab.state),result=__lab.restoreKnowledge(copy,ids);
 if(!result.restored){__lab.toast(result.skipped?'与有效知识重复，未恢复':'没有可恢复的知识');return;}
 __lab.libraryBusy=true;__lab.dialog.inert=true;
 try{if(await __lab.save(copy)){__lab.state=copy;__lab.libPage=0;__lab.libSelected=null;__lab.render();__lab.libraryTrashDialog();__lab.toast('已恢复 '+result.restored+' 条'+(result.skipped?' · 重复跳过 '+result.skipped+' 条':''))}}finally{__lab.libraryBusy=false;__lab.dialog.inert=false}
}

export function evidenceAttrs(__lab,e,m){return 'data-id="'+__lab.esc(e.id)+'" data-version="'+__lab.esc(m.version)+'" data-start="'+m.start+'" data-end="'+m.end+'"'}

export function localReview(__lab,e,v,ms){
 const entries=ms.filter(m=>m.version===__lab.key(v)).sort((a,b)=>a.start-b.start||a.status.localeCompare(b.status));
 const row=m=>{const k=__lab.state.knowledge.find(x=>x.id===m.knowledgeId);if(!k)return '';return '<article class="knowledge-evidence"><div class="knowledge-evidence-meta"><span>'+__lab.esc(__lab.matchLabels[m.status])+'</span><span>'+__lab.esc(__lab.knowledgeKind(k))+'</span></div><p class="evidence-quote">'+__lab.esc(m.sentence||m.quote)+'</p><strong>'+__lab.esc(k.title)+'</strong><p class="knowledge-expression">'+__lab.esc(k.text)+'</p><small>'+__lab.esc(m.reason)+'</small>'+(m.replacement?'<p>批改建议：'+__lab.esc(m.replacement)+'</p>':'')+'<div class="toolbar">'+__lab.button('knowledgeEvidence','定位句子',__lab.evidenceAttrs(e,m))+__lab.button('knowledgeOpen','查看知识','data-k="'+__lab.esc(k.id)+'" data-version="'+__lab.esc(m.version)+'" data-start="'+m.start+'" data-end="'+m.end+'"')+'</div></article>'};
 return '<section class="knowledge-workbench pane-knowledge" aria-label="'+__lab.esc(__lab.vn(v))+'知识关联"><div class="pane-knowledge-head"><h3>关联知识 <span>'+entries.length+'</span></h3>'+__lab.button('contextLibrary','资料库 ↗','class="textbtn"')+'</div><p class="muted">仅依据当前资料库；匹配不等于正确使用。</p><div class="knowledge-version-group">'+(entries.length?entries.slice(0,3).map(row).join('')+(entries.length>3?'<details class="more-evidence"><summary>其余 '+(entries.length-3)+' 条关联</summary>'+entries.slice(3).map(row).join('')+'</details>':''):'<p class="empty">暂无准确关联，可查看适用题型的资料。</p>')+'</div></section>';
}

export function grammarBlock(__lab,k){
 const g=__lab.grammarRule(k);if(!g)return '';
 return '<section class="lib-detail-section grammar-rule"><h3>'+(g.id==='numeric'?'数值表达规则':'语法结构')+'（本地学习说明）</h3><p>'+__lab.esc(g.structure)+'</p><p>'+__lab.esc(g.condition)+'</p><h3>正误示例（补充示例，非 PDF 原文）</h3><p class="grammar-wrong">✗ '+__lab.esc(g.wrong)+'</p><p class="grammar-right">✓ '+__lab.esc(g.right)+'</p></section>';
}

export function knowledgeReferences(__lab,id){
 if(!__lab.state.knowledge.some(k=>k.id===id&&!k.deleted))return [];
 return __lab.live().flatMap(e=>{
 return __lab.essayMatches(e).filter(m=>m.knowledgeId===id&&m.status!=='opportunity').map(m=>({e,m}))
 });
}

export function referenceRows(__lab,refs){
 return refs.length?refs.map(({e,m})=>'<div class="lib-reference"><strong>'+__lab.esc(e.review.essay.title)+'</strong><small>'+__lab.esc(__lab.vn([__lab.originals(e),...e.versions].find(v=>__lab.key(v)===m.version)))+' · '+__lab.esc(__lab.matchLabels[m.status])+'</small><p>'+__lab.esc(m.quote)+'</p>'+__lab.button('knowledgeEvidence','定位作文原句',__lab.evidenceAttrs(e,m)+' data-k="'+__lab.esc(m.knowledgeId||'')+'"')+'</div>').join(''):'<p class="muted">暂无可定位的知识引用。</p>';
}
