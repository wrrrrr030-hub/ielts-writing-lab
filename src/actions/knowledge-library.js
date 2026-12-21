import {projectCorpus} from '../shared/library-intent.js';
// Actions owned by this feature; context is explicit.
let mobileListScroll=0;
const viewFields=['libQuery','libForm','libLogic','libPart','libKind','libPriority','libSaved','libFunction','rlFeature','rlSource','rlMastery','rlSubtype','libPage','libSelected','libSidebar'];
const viewMemory=new Map();
const scope=l=>l.libraryContext?'essay:'+l.libraryContext.id:'library';
const defaults=view=>Object.fromEntries(viewFields.map(f=>[f,f==='libQuery'?'':f==='libPage'?0:f==='libSelected'?null:f==='libSidebar'?true:f==='libSaved'&&view==='saved'?'yes':'all']));
function rememberLibraryView(l){viewMemory.set(scope(l)+'/'+l.rlView,Object.fromEntries(viewFields.map(f=>[f,l[f]])))}
function restoreLibraryView(l,view){Object.assign(l,defaults(view),viewMemory.get(scope(l)+'/'+view)||{});l.rlView=view;l.libMobileDetail=false;l.libBatch=false;l.libChecked.clear();if(view==='saved')l.libSaved='yes'}
let normalView='search';
export function clearViewMemory(){viewMemory.clear();normalView='search'}
export function leaveLibraryContext(l){if(!l.libraryContext)return;l.libraryContext=null;restoreLibraryView(l,normalView)}

export async function run(__lab,a,d,e,el,ev){switch(a){case'manualLink':__lab.manualLinkDialog();break;
case'manualLinkPick':await __lab.manualLinkPick(d.k);break;
case'rejectMatch':{e.rejectedKnowledge=[...new Set([...(e.rejectedKnowledge||[]),d.matchKey])];__lab.workSelected=null;__lab.closeKnowledgePanel();await __lab.persistRender();__lab.toast('已隐藏这处关联');break}
case'resetRejected':if(confirm('恢复本篇已隐藏的知识关联？')){e.rejectedKnowledge=[];await __lab.persistRender()}break;
case'contextLibrary':{
 if(!__lab.libraryContext){normalView=__lab.rlView;rememberLibraryView(__lab)}
 __lab.libraryContext={id:e.id,tab:__lab.tab,scroll:scrollY};
 for(const key of viewMemory.keys())if(key.startsWith(scope(__lab)+'/'))viewMemory.delete(key);
 restoreLibraryView(__lab,'search');__lab.libLogic=e.review.question.logic[0]||'all';__lab.libForm=__lab.primaryForm(e)==='unknown'?'all':__lab.primaryForm(e);__lab.go('library',false,true);break;
}
case'backToEssay':{const context=__lab.libraryContext;if(context){leaveLibraryContext(__lab);__lab.detail(context.id,context.tab);requestAnimationFrame(()=>window.scrollTo(0,context.scroll||0))}break}
case'knowledgeVersion':__lab.knowledgeVersion=d.version;__lab.render();break;
case'knowledgeEvidence':{__lab.rememberOrigin();let ee=__lab.live().find(x=>x.id===d.id);if(!ee)break;if(__lab.dialog.open)__lab.dialog.close();if(__lab.page==='detail'&&__lab.tab==='knowledge'&&__lab.selected===ee.id){ee.knowledgeReviewVersion=d.version;__lab.workSelected={version:d.version,start:+d.start,end:+d.end,id:d.k||__lab.workSelected?.id||null};__lab.render();requestAnimationFrame(()=>__lab.locateKnowledgeRange(d.version,+d.start,+d.end));__lab.save();break}__lab.showKnowledge=true;if(__lab.page!=='detail'||__lab.selected!==ee.id)__lab.detail(ee.id,'compare');__lab.showKnowledge=true;__lab.rememberView();__lab.knowledgeVersion=d.version;__lab.jumpToEvidence(ee,d.version,+d.start,+d.end);break}
case'libSelectAll':{for(let k of __lab.libraryResults())__lab.libChecked.add(k.id);__lab.render();break}
case'libClearAll':__lab.libChecked.clear();__lab.render();break;
case'rlView':{
 if(!['guide','search','data','saved','pending'].includes(d.view)||d.view===__lab.rlView)break;
 rememberLibraryView(__lab);restoreLibraryView(__lab,d.view);
 if(__lab.libraryContext&&!viewMemory.has(scope(__lab)+'/'+d.view)){
  const essay=__lab.live().find(e=>e.id===__lab.libraryContext.id);
  if(essay){__lab.libForm=__lab.primaryForm(essay)==='unknown'?'all':__lab.primaryForm(essay);__lab.libLogic=essay.review.question.logic[0]||'all'}
 }
 __lab.render();break;
}
case'rlGuide':{
 __lab.rlView='guide';__lab.libLogic=d.logic;__lab.libForm=d.form;__lab.rlSubtype=d.subtype||'all';__lab.libPage=0;__lab.libSelected=null;__lab.libMobileDetail=false;__lab.render();break;
}
case'rlFeature':{__lab.rlView='data';__lab.rlFeature=d.feature;__lab.libSelected=null;__lab.libPage=0;__lab.libMobileDetail=false;__lab.render();break}
case'rlClearSubtype':__lab.rlSubtype='all';__lab.libPage=0;__lab.render();break;
case'rlTheme':{__lab.state.settings.libraryTheme=__lab.state.settings.libraryTheme==='dark'?'light':'dark';await __lab.persistRender();break}
case'rlCopy':{const k=__lab.state.knowledge.find(k=>k.id===d.k);if(!k)break;const projected=projectCorpus(k),generated=!d.list&&__lab.$('#rl-template-form')?.dataset.k===k.id?__lab.$('#rl-generated')?.value:null;const value=d.sentence!==undefined?projected.sentences[Number(d.sentence)]:(generated||projected.english);if(!value)break;await navigator.clipboard.writeText(value);__lab.recordUsage(__lab.state,k.id,'copy',value);await __lab.save();__lab.toast('已复制英文语料');break}
case'rlCloseDetail':{const mobile=__lab.libMobileDetail;__lab.libSelected=null;__lab.libMobileDetail=false;__lab.render();if(mobile)requestAnimationFrame(()=>window.scrollTo(0,mobileListScroll));break;}
case'rlApprove':{const next=structuredClone(__lab.state),k=next.knowledge.find(x=>x.id===d.k);if(!k||__lab.qualityFlags(k).length)throw Error('请先拆分或编辑异常语料');k.reviewStatus='approved';if(await __lab.save(next)){__lab.state=next;__lab.libSelected=null;__lab.render();__lab.toast('已确认语料')}break}
case'rlEdit':{const k=__lab.state.knowledge.find(x=>x.id===d.k);if(!k)break;__lab.showDialog('<h2>整理知识</h2><form id="rl-edit-form" data-k="'+__lab.esc(k.id)+'"><label>标题<input name="title" required value="'+__lab.esc(k.title)+'"></label><label>英文<textarea name="text" required rows="4">'+__lab.esc(k.text)+'</textarea></label><label>中文<textarea name="meaning">'+__lab.esc(k.meaning)+'</textarea></label><label>适用条件<textarea name="condition">'+__lab.esc(k.condition)+'</textarea></label><label>图表形式（逗号分隔 line,bar,pie,table,process,map,mixed）<input name="forms" value="'+__lab.esc(k.forms.join(','))+'"></label><label>逻辑（dynamic,static,mixed,process,spatial）<input name="logic" value="'+__lab.esc(k.logic.join(','))+'"></label><label>段落（intro,overview,body1,body2,body）<input name="parts" value="'+__lab.esc(k.parts.join(','))+'"></label><label>具体功能（中文标签，逗号分隔）<input name="functions" value="'+__lab.esc((k.functions||[]).join(','))+'"></label><label>类型<input name="kind" value="'+__lab.esc(k.kind)+'"></label><button class="primary">保存并确认</button></form>');break}
case'rlImportCancel':__lab.rlAbort?.abort();__lab.rlDraft=null;__lab.dialog.close();break;
case'rlImportApply':await __lab.commitResourceImport();break;
case'rlImportPage':{if(__lab.rlDraft){__lab.rlDraft.approve=__lab.$('#rl-import-approve')?.checked;__lab.rlDraft.backup=__lab.$('#rl-backup-confirm')?.checked;__lab.rlDraft.page=Math.max(0,Math.min(Math.ceil(__lab.rlDraft.items.length/24)-1,(__lab.rlDraft.page||0)+Number(d.step)));__lab.showResourceImport()}break}
case'rlHistory':{__lab.showDialog('<h2>导入历史</h2><p>回退保留原始 PDF、收藏、学习记录及作文原文；已有后续编辑时禁止自动覆盖。</p>'+[...__lab.state.importBatches].reverse().map(b=>'<article class="rl-history-row"><strong>'+__lab.esc(b.created||'')+'</strong><p>新增 '+__lab.esc(b.added)+' · 合并 '+__lab.esc(b.merged)+(b.rolledBack?' · 已回退':'')+'</p>'+(!b.rolledBack&&b.changes?__lab.button('rlRollback','回退批次','data-id="'+__lab.esc(b.id)+'" class="danger"'):'')+'</article>').join('')+__lab.button('close','关闭'));break}
case'rlRollback':{if(!confirm('回退此批次？新增知识将归档，所有收藏仍保留。'))break;const next=structuredClone(__lab.state);__lab.rollbackBatch(next,d.id);if(await __lab.save(next)){__lab.state=next;__lab.dialog.close();__lab.render();__lab.toast('批次已安全回退')}break}
case'rlApplyPlan':{const k=__lab.state.knowledge.find(x=>x.id===d.k);if(!k||!__lab.isUsable(k))break;const es=__lab.live();if(!es.length){__lab.toast('先导入一篇作文，才可应用到构思草稿');break}__lab.showDialog('<h2>应用到构思草稿</h2><p>只追加到指定段落的个人构思，不会改动作文原文。</p><form id="rl-apply-form" data-k="'+__lab.esc(k.id)+'"><label>作文<select name="essayId">'+es.map(e=>'<option value="'+__lab.esc(e.id)+'" '+(e.id===__lab.libraryContext?.id?'selected':'')+'>'+__lab.esc(e.review.essay.title)+'</option>').join('')+'</select></label><label>段落<select name="part">'+__lab.PLAN_ROLES.map(p=>'<option value="'+p+'">'+__lab.PLAN_LABELS[p]+'</option>').join('')+'</select></label><label>应用文字<textarea name="text" required rows="5">'+__lab.esc((__lab.$('#rl-template-form')?.dataset.k===k.id?__lab.$('#rl-generated')?.value:null)||projectCorpus(k).english)+'</textarea></label><button class="primary">追加到个人构思</button></form>');break}
case'rlOpenDraft':{if(__lab.state.essays.some(e=>e.id===d.id&&!e.trash)){__lab.dialog.close();__lab.rememberOrigin();__lab.detail(d.id,'question')}break}
case'libSearch':__lab.libQuery=__lab.$('#lib-search').value;__lab.libPage=0;__lab.libSelected=null;__lab.libMobileDetail=false;__lab.render();break;
case'libPage':__lab.jumpLibraryPage(__lab.libPage+Number(d.step));break;
case'libReset':__lab.rlFeature=__lab.rlSource=__lab.rlMastery=__lab.rlSubtype='all';__lab.libQuery='';__lab.libForm=__lab.libLogic=__lab.libPart=__lab.libKind=__lab.libSaved=__lab.libPriority=__lab.libFunction='all';if(__lab.rlView==='saved')__lab.libSaved='yes';__lab.libSelected=null;__lab.libPage=0;__lab.libMobileDetail=false;__lab.render();break;
case'libSelect':if(window.innerWidth<=900)mobileListScroll=scrollY;__lab.libSelected=d.k;__lab.libMobileDetail=window.innerWidth<=900;__lab.render();if(window.innerWidth<=900)document.getElementById('library-detail')?.scrollIntoView({block:'start'});else document.querySelector('.knowledge-row.selected')?.focus({preventScroll:true});break;
case'libBack':__lab.libMobileDetail=false;__lab.render();requestAnimationFrame(()=>window.scrollTo(0,mobileListScroll));break;
case'libSidebar':__lab.libSidebar=!__lab.libSidebar;__lab.render();break;
case'libCategory':__lab.libFunction=d.intent?'intent:'+d.intent:'all';__lab.libKind=d.kind||'all';__lab.libPriority=d.priority||'all';__lab.libSaved=d.saved||(__lab.rlView==='saved'?'yes':'all');__lab.libSelected=null;__lab.libPage=0;__lab.libMobileDetail=false;__lab.render();break;
case'knowledgeOpen':if(__lab.page==='detail'&&['compare','knowledge'].includes(__lab.tab))__lab.openKnowledgeId(d.k,d.version,d.start,d.end);else __lab.knowledgeDialog(d.k);break;
case'workVersion':{__lab.closeKnowledgePanel();__lab.workSelected=null;__lab.workFilter='all';__lab.workPart='all';e.knowledgeReviewVersion=d.version;__lab.render();await __lab.save();break}
case'workPick':
case'workTrace':{const m=__lab.essayMatches(e).find(x=>__lab.matchKey(x)===d.match);if(m){if(__lab.tab==='knowledge'&&__lab.currentWorkVersion(e)&&__lab.key(__lab.currentWorkVersion(e))!==m.version){e.knowledgeReviewVersion=m.version;__lab.workSelected={version:m.version,start:m.start,end:m.end,id:m.knowledgeId,match:__lab.matchKey(m)};__lab.render();requestAnimationFrame(()=>__lab.locateKnowledgeRange(m.version,m.start,m.end));__lab.save()}else if(__lab.tab==='compare'&&![...document.querySelectorAll('.essaytext[data-version]')].some(x=>x.dataset.version===m.version)){__lab.jumpToEvidence(e,m.version,m.start,m.end);__lab.chooseKnowledgeMatch(m)}else __lab.chooseKnowledgeMatch(m)}break}
case'workLocate':{const s=__lab.tab==='knowledge'?__lab.workSelected:__lab.drawerState;if(s?.version)__lab.locateKnowledgeRange(s.version,s.start,s.end,true);break}
case'workClear':__lab.workSelected=null;__lab.clearKnowledgeFocus();__lab.refreshKnowledgeWorkspace();break;
case'knowledgePanelClose':__lab.closeKnowledgePanel();break;
case'knowledgeSave':{let k=__lab.state.knowledge.find(x=>x.id===d.k);let l=__lab.state.knowledgeLinks.find(x=>x.knowledgeId===k.id);if(!l){l={id:__lab.uid(),knowledgeId:k.id,saved:true,mastery:'已收藏',memo:'',due:__lab.today()};__lab.state.knowledgeLinks.push(l)}else l.saved=!l.saved;await __lab.save();if(__lab.dialog.open)__lab.dialog.close();if(__lab.page==='detail'&&__lab.tab==='knowledge')__lab.refreshKnowledgeWorkspace();else if(__lab.drawerState)__lab.renderKnowledgeDrawer();else __lab.render();break}
case'pdfView':{let r=__lab.state.resources.find(x=>x.id===d.id);if(!r?.blob)throw Error('本地 PDF 不存在，请导入原始文件');const u=URL.createObjectURL(r.blob);window.open(u+'#page='+Math.max(1,Number(d.page)||1),'_blank','noopener,noreferrer');setTimeout(()=>URL.revokeObjectURL(u),600000);break}
case'pdfDownload':{let r=__lab.state.resources.find(x=>x.id===d.id);if(r?.blob)__lab.dl(r.blob,r.name);break}
case'knowledgeRemove':__lab.libraryDeleteConfirm([d.k],'单条知识');break;
case'libManage':__lab.libraryManageDialog();break;
case'libBatch':__lab.libBatch=!__lab.libBatch;__lab.libChecked.clear();__lab.render();break;
case'libSelectPage':{let ids=__lab.libraryResults().slice(__lab.libPage*24,(__lab.libPage+1)*24).map(k=>k.id),all=ids.every(id=>__lab.libChecked.has(id));for(let id of ids)all?__lab.libChecked.delete(id):__lab.libChecked.add(id);__lab.render();break}
case'libDeleteBatch':__lab.libraryDeleteConfirm([...__lab.libChecked],'选中的知识');break;
case'libDeleteAll':__lab.libraryDeleteConfirm(__lab.state.knowledge.filter(k=>!k.deleted).map(k=>k.id),'全部知识',true);break;
case'libDeleteCategory':{let kind=__lab.dialog.querySelector('#delete-category').value;__lab.libraryDeleteConfirm(__lab.state.knowledge.filter(k=>!k.deleted&&__lab.knowledgeKind(k)===kind).map(k=>k.id),'分类：'+kind);break}
case'libDeleteSource':{let value=__lab.dialog.querySelector('#delete-source').value;let entries=__lab.librarySources();let entry=entries.find(x=>x.key===value);if(entry)__lab.libraryDeleteConfirm(entry.ids,'来源：'+entry.label);break}
case'libDeleteNext':__lab.libraryDeleteSecond();break;
case'libDeleteCommit':await __lab.commitLibraryDelete();break;
case'libTrash':__lab.libraryTrashDialog();break;
case'libRestoreOne':await __lab.libraryRestore([d.k]);break;
case'libRestoreAll':await __lab.libraryRestore(__lab.state.knowledge.filter(k=>k.deleted).map(k=>k.id));break;
case'rlExport2':{const output=__lab.exportCorpus2(__lab.state,__lab.libraryResults(),__lab.uid());__lab.dl(new Blob([JSON.stringify(output,null,2)],{type:'application/json'}),'corpus-v2.json');break}
case'corpusAdopt':{let m=__lab.corpusMatches(e)[+d.i];if(m?.version!=='original'||!m.location||!m.known||m.status==='correct_use'||!m.replacement)throw Error('引用无法定位或不适合采纳');let p={...m.location,quote:m.quote,replacement:m.replacement,knowledgeId:m.knowledge_id};let old=e.corpusPatches||[];if(old.some(x=>x.start===p.start&&x.end===p.end&&x.replacement===p.replacement))throw Error('该改写已经采纳');__lab.compose(e.review.original.text,[...old,p]);let next=structuredClone(__lab.state);next.essays.find(x=>x.id===e.id).corpusPatches=[...old,p];if(await __lab.save(next)){__lab.state=next;__lab.render()}break}
case'corpusUndo':{let next=structuredClone(__lab.state);next.essays.find(x=>x.id===e.id).corpusPatches=(e.corpusPatches||[]).filter((_,i)=>i!==+d.i);if(await __lab.save(next)){__lab.state=next;__lab.render()}break}
case'corpusConfirm':{let m=__lab.corpusMatches(e)[+d.i];if(m?.version!=='original'||!m.location||m.status!=='correct_use'||!m.known)throw Error('无法确认该引用');let next=structuredClone(__lab.state),record=next.essays.find(x=>x.id===e.id);record.corpusConfirmed??=[];if(!record.corpusConfirmed.includes(m.knowledge_id))record.corpusConfirmed.push(m.knowledge_id);else record.corpusConfirmed=record.corpusConfirmed.filter(id=>id!==m.knowledge_id);if(await __lab.save(next)){__lab.state=next;__lab.render()}break}
case'knowledgeManual':__lab.showDialog('<div class="dialog-head"><h2>添加知识</h2>'+__lab.button('close','×','aria-label="关闭弹窗" class="textbtn"')+'</div><form id="knowledgeform"><label>标题<input name="title" required></label><label>语料<textarea name="text" required></textarea></label><label>中文解释<textarea name="meaning"></textarea></label><label>适用条件<textarea name="condition"></textarea></label><label>来源<input name="source"></label><div class="toolbar"><button class="primary">保存</button>'+__lab.button('close','取消')+'</div></form>');break;
case'knowledgeReveal':__lab.knowledgeReveal=!__lab.knowledgeReveal;__lab.render();break;
case'knowledgeRate':{__lab.knowledgeDraft='';__lab.knowledgeReveal=false;let l=__lab.state.knowledgeLinks.find(x=>x.id===d.id);l.mastery=d.rate==='能回忆'?'能回忆':d.rate==='不熟练'?'已理解':'已收藏';l.due=new Date(Date.now()+86400000*(d.rate==='能回忆'?7:1)).toISOString().slice(0,10);l.logs??=[];l.logs.push({date:__lab.today(),rating:d.rate});await __lab.persistRender();break}}}
