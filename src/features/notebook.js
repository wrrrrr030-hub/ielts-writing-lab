// Feature functions with explicit live dependencies. No implicit application globals.
export function notebookRows(__lab){
 return [...__lab.noteLive().slice().reverse().map(n=>({id:n.id,r:n,k:null,text:n.quote||n.title||n.rule,source:'essay'})),...__lab.state.knowledgeLinks.filter(l=>l.saved).flatMap(l=>{let k=__lab.state.knowledge.find(x=>x.id===l.knowledgeId);if(!k&&l.detached)k={id:l.knowledgeId,title:'来源已永久删除',text:l.memo||'来源已永久删除',kind:'个人笔记',deleted:true,sources:[],forms:[],logic:[],parts:[],functions:[],keywords:[],examples:[]};return k?[{id:'library:'+l.id,r:l,k,text:k.text||k.title,source:'library'}]:[]})];
}

export function nbSelect(__lab,name,options,value,id){return '<select aria-label="'+name+'" data-nb-field="'+name+'" data-id="'+__lab.esc(id)+'">'+options.map(([v,label])=>'<option value="'+__lab.esc(v)+'" '+(v===value?'selected':'')+'>'+__lab.esc(label)+'</option>').join('')+'</select>'}

export function describeNotebook(__lab,x){
 const {r:n,k,text}=x,essay=k?null:__lab.state.essays.find(e=>e.id===n.essayId),v=essay?.versions?.find(x=>__lab.key(x)===n.versionLocal);
 const sources=k?__lab.arr(k.sources):[];
 const source=k?((k.deleted?'已归档 · ':'')+(sources[0]?.title||sources[0]?.file||'个人知识')+(sources[0]?.page?' · P.'+sources[0].page:'')):(essay?.review.essay.title||'来源作文')+' · '+(v?__lab.vn(v):n.versionLocal==='original'?'我的原文':'历史版本');
 const sourceArgs=k?'data-k="'+__lab.esc(k.id)+'"':'data-id="'+__lab.esc(n.id)+'"';
 const kind=k?__lab.knowledgeKind(k):n.confirmed?__lab.errorCategory(n.category):({expression:'优化语料',error:'个人错题',strength:'个人优势',planning:'审题方法'}[n.kind]||'笔记');
 return {source,sourceArgs,kind,meaning:k?k.meaning||'':n.rule||'',memo:k?n.memo||'':n.title&&n.title!==text?n.title:'',condition:k?k.condition:n.condition,example:k?__lab.arr(k.examples).filter(e=>typeof e==='string').join('\n'):n.original&&n.original!==text?n.original:'',category:k?'':n.category||''};
}

export function notes(__lab){
 const all=__lab.notebookRows(),counts=__lab.duplicateCounts(all),q=__lab.query.trim().toLowerCase();
 let rows=all.filter(x=>(__lab.notebookScope==='all'||__lab.notebookScope===x.source||__lab.notebookScope==='candidate'&&x.source==='essay'&&x.r.category==='待整理')&&(x.k||__lab.noteFilter==='all'||(__lab.noteFilter==='pending'?x.r.category==='待整理':x.r.kind===__lab.noteFilter))&&(!q||[x.text,x.r.title,x.r.rule,x.r.category,x.r.memo,x.k?.meaning,x.k?.title,__lab.PURPOSES[x.r.purpose],__lab.describeNotebook(x).source].join(' ').toLowerCase().includes(q))&&(__lab.nbPurpose==='all'||(x.r.purpose||'unclassified')===__lab.nbPurpose)&&(__lab.nbMastery==='all'||(x.r.mastery||'已收藏')===__lab.nbMastery)&&(!__lab.nbLearning||x.r.purpose&&x.r.mastery!=='稳定掌握')&&(!__lab.nbDuplicates||(counts.get(__lab.duplicateKey(x.text))||0)>1));
 const pages=Math.max(1,Math.ceil(rows.length/24));__lab.notePage=Math.min(__lab.notePage,pages-1);const shown=rows.slice(__lab.notePage*24,(__lab.notePage+1)*24);
 if(!shown.some(x=>x.id===__lab.nbSelected))__lab.nbSelected=shown[0]?.id||null;
 const pending=__lab.live().filter(e=>e.candidates.some(k=>!k.state&&JSON.stringify(k).toLowerCase().includes(q)));
 const candidates=(__lab.notebookScope==='candidate'&&pending.length?'<details class="card"><summary>AI 候选笔记 · '+pending.reduce((n,e)=>n+e.candidates.filter(k=>!k.state).length,0)+'</summary>'+pending.map(e=>__lab.panel(e.review.essay.title,__lab.candidateList(e,__lab.query))).join('')+'</details>':'');
 const mgmt=__lab.noteManagement(rows,pages);
 return __lab.notebookView({all,rows,shown,counts,selected:shown.find(x=>x.id===__lab.nbSelected),query:__lab.query,nbPurpose:__lab.nbPurpose,nbMastery:__lab.nbMastery,nbDuplicates:__lab.nbDuplicates,nbHidden:__lab.nbHidden,nbReveal:__lab.nbReveal,nbLearning:__lab.nbLearning,notebookScope:__lab.notebookScope,noteFilter:__lab.noteFilter,noteManage:__lab.noteManage,noteChecked:__lab.noteChecked,filtersOpen:__lab.nbFiltersOpen,mobileDetail:__lab.nbMobileDetail,theme:__lab.nbTheme||__lab.state.settings.libraryTheme||'light',esc:__lab.esc,button:__lab.button,selectBox:__lab.selectBox,nbSelect:__lab.nbSelect,describe:__lab.describeNotebook,management:mgmt.controls,pagination:mgmt.pagination,candidates});
}

export function noteManagement(__lab,ns,pages){
 const controls=__lab.noteManage&&ns.length?'<div class="note-management">'+__lab.button('noteSelect','全选筛选结果','data-ids="'+__lab.esc(JSON.stringify(ns.map(n=>n.id)))+'"')+__lab.button('noteClear','清空选择')+__lab.button('noteBatchClass','批量分类','class="primary" '+(!__lab.noteLive().some(n=>__lab.noteChecked.has(n.id))?'disabled':''))+__lab.button('nbBatch','批量整理',!__lab.noteChecked.size?'disabled':'')+'<span class="muted">已选 '+__lab.noteChecked.size+' 条</span></div>':'';
 const pagination=pages>1?'<div class="note-pagination">'+__lab.button('notePage','上一页','data-page="'+(__lab.notePage-1)+'" '+(__lab.notePage===0?'disabled':''))+'<select id="note-jump" aria-label="笔记页码">'+Array.from({length:pages},(_,i)=>'<option value="'+(i+1)+'" '+(i===__lab.notePage?'selected':'')+'>第 '+(i+1)+' / '+pages+' 页</option>').join('')+'</select>'+__lab.button('notePage','下一页','data-page="'+(__lab.notePage+1)+'" '+(__lab.notePage===pages-1?'disabled':''))+'</div>':'';
 return {controls,pagination};
}

export function resetNotebookSelection(__lab){__lab.notePage=0;__lab.nbSelected=null;__lab.nbMobileDetail=false;__lab.nbResetScroll=true;__lab.noteChecked.clear()}

export function searchNotebook(__lab,value,start,end){if(__lab.query===value)return;__lab.query=value;__lab.resetNotebookSelection();__lab.render();let input=__lab.$('#search');if(input){input.focus({preventScroll:true});input.setSelectionRange(start??value.length,end??value.length)}}
