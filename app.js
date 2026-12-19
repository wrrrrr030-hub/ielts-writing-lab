import {PURPOSES,MASTERY,suggestPurpose,duplicateKey,duplicateCounts,setMastery} from './notebook.js?v=1.5.0';
import {makeBackupParts,readBackupParts} from './backup-parts.js?v=2.0-resource-rc2';
import {captureBatch,rollbackBatch,recordUsage,validateLibraryReferences} from './library-history.js?v=2.0-resource-rc2';
import {features,isUsable,qualityFlags,calculateData,fillTemplate,featureIds,exportCorpus2} from './resource-library.js?v=2.0-resource-rc2';
import {nav as resourceNav,guideMarkup,dataMarkup,flagsMarkup,toolMarkup} from './library-ui.js?v=2.0-resource-rc2';
import {extractLocalPDF,getLocalPDFPageCount} from './pdf-parser.js?v=2.0-resource-rc2';
import {prepareReview} from './import-compat.js?v=1.4.5.1';
import {FORMS,LOGICS,primaryForm,nature,originalBand,stats,normalizeWorkspace,parseCorpus,mergeCorpus,candidates,resolvePatch,compose,uniqueEvidence,scrollProgress,scrollOffset,filterKnowledge,linkPDFSources,archiveKnowledge,restoreKnowledge} from './knowledge.js?v=2.0-resource-rc2';
import {localMatches,grammarRule,resolveKnowledgeId,knowledgeKind,sentences} from './matching.js?v=2.0-resource-rc2';
import {uid,wordCount,manual,validate,semantic,locate,diff,unzip,zip,imageAsset,extractEmbeddedImages,openDB,dbGet,dbSave} from './core.js?v=1.4.5.1';
import {PLAN_ROLES,PLAN_LABELS,plansOf,draftOf,versionsOf,versionId,planText,savePlan,sameQuestion,planOptions,refValue,validatePlanRef,makePersonalVersion,targetOf,validateReviewPayload,diagnostics,matchKeyStable,iterationMatches} from './iteration.js?v=1.4.5.1';
import {spellingRecords,spellingGroups} from './spelling.js?v=1.4.5.1';
const $=s=>document.querySelector(s), app=$('#app'),dialog=$('#dialog'),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])), fmt=s=>esc(s).replace(/\n/g,'<br>'), today=()=>{let d=new Date();return new Date(d-d.getTimezoneOffset()*60000).toISOString().slice(0,10)}, arr=a=>Array.isArray(a)?a:[], button=(a,t,extra='')=>'<button type="button" data-action="'+a+'" '+extra+'>'+esc(t)+'</button>', heading=(t,sub='',right='')=>'<div class="pagehead"><div><h1>'+esc(t)+'</h1><p class="sub">'+esc(sub)+'</p></div>'+right+'</div>', list=a=>arr(a).length?'<ul>'+a.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'<p class="muted">未提供</p>', panel=(t,body)=>'<section class="card"><h2>'+esc(t)+'</h2>'+body+'</section>';
let db,state,schema,storedRevision=0,page='home',archivePending=false,selected=null,tab='compare',pair='o7',mode='diff',showNotes=true,showSpelling=true,showQuestion=true,sourceVersion=null,returnNotes=false,showAIChanges=false,reveal=false,importDraft=null,files=[],query='',noteFilter='all',filter='all',reviewId=null,reviewReveal=false,selection=null,restoreDraft=null,saveQueue=Promise.resolve(),urls=[],init=false;
const empty=()=>({format:'writing-lab-workspace-1',essays:[],notes:[],settings:{font:17,intervals:[1,3,7]},last:null});
function toast(m){let t=$('#toast');t.textContent=m;t.style.display='block';clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.style.display='none',4000)}
async function save(next=state){let snapshot=structuredClone(next);$('#save-status').textContent='保存中…';let job=saveQueue.catch(()=>{}).then(async()=>{let expected=storedRevision;snapshot.workspaceRevision=expected+1;await dbSave(db,snapshot,expected);storedRevision=expected+1;next.workspaceRevision=storedRevision});saveQueue=job;try{await job;$('#save-status').textContent='已保存 · 仅此浏览器';return true}catch(e){$('#save-status').textContent='保存失败 · 请备份/重试';toast('保存失败：'+e.message);return false}}
function active(){return state.essays.find(x=>x.id===selected)}
function originals(e){return e.review.original}
function latest(e,b){return e.versions.filter(v=>v.target_band===b).at(-1)}
function vn(v){return v?.kind==='personal'?v.title||'我的修改稿':v?.target_band?'目标 Band '+v.target_band.toFixed(1):'我的原文'}
function key(v){return v?.localId||'original'}
function objUrl(b){let u=URL.createObjectURL(b);urls.push(u);return u}
function dl(blob,name){let a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),10000)}
let origin=null,displayOpen=false,iterationOrigin=null;
function rememberOrigin(){if(page==='library')origin={page,query,libQuery,libForm,libLogic,libPart,libKind,libSaved,libPriority,libFunction,libPage,libSelected,libSidebar,libMobileDetail,rlView,rlFeature,rlSource,rlMastery,rlSubtype,scroll:scrollY};else if(page==='notes')origin={page,query,noteFilter,notebookScope,notePage,nbPurpose,nbMastery,nbDuplicates,scroll:scrollY};else if(page==='archive')origin={page,query,archiveState,archiveForm,archiveNature,archiveLimit,scroll:scrollY};}
function restoreOrigin(){closeKnowledgePanel();const o=origin;if(!o)return;origin=null;focusMode=false;page=o.page;query=o.query;selection=null;if(page==='library')({libQuery,libForm,libLogic,libPart,libKind,libSaved,libPriority,libFunction,libPage,libSelected,libSidebar,libMobileDetail,rlView,rlFeature,rlSource,rlMastery,rlSubtype}=o);if(page==='notes')({noteFilter,notebookScope,notePage,nbPurpose,nbMastery,nbDuplicates}=o);if(page==='archive'){({archiveState,archiveForm,archiveNature,archiveLimit}=o);archiveQuery=query;}render();requestAnimationFrame(()=>window.scrollTo(0,o.scroll));}
function go(p,pending=false){closeKnowledgePanel();origin=null;iterationOrigin=null;displayOpen=false;if(p!=='library'&&page==='library'){libraryContext=null;libBatch=false;libChecked.clear()}if(page==='detail')focusMode=false;page=p;if(p==='library')libMobileDetail=false;archivePending=pending;query=p==='archive'?archiveQuery:'';selection=null;returnNotes=false;render();window.scrollTo(0,0)}
function rememberView(){const e=active();if(!e||page!=='detail')return;e.reviewUi={...e.reviewUi,mode,showNotes,showSpelling,showQuestion,showKnowledge};}
function detail(id,t='compare'){closeKnowledgePanel();workSelected=null;workFilter='all';workPart='all';displayOpen=false;if(selected!==id)knowledgeVersion='all';selected=id;tab=t;page='detail';reveal=false;filter='all';sourceVersion=null;returnNotes=false;selection=null;let e=active();({mode='diff',showNotes=true,showSpelling=true,showQuestion=true,showKnowledge=true}=e.reviewUi||{});pair=e.resumePair|| (latest(e,7)?'o7':latest(e,6.5)?'o65':'o7');state.last=id;e.position=t;save();render();window.scrollTo(0,0)}
function render(){if(!init)return;hideSelectionMenu();document.body.classList.toggle('rl-dark',page==='library'&&state.settings.libraryTheme==='dark');document.body.classList.toggle('detail-page',page==='detail');document.body.classList.toggle('focus-mode',page==='detail'&&focusMode);urls.forEach(URL.revokeObjectURL);urls=[];document.documentElement.style.setProperty('--size',state.settings.font+'px');document.querySelectorAll('nav button').forEach(b=>{let current=b.dataset.page===(page==='detail'||page==='import'?'archive':page);b.classList.toggle('active',current);if(current)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});const views={home,archive,detail:detailView,import:importView,notes,spelling:spellingBook,review,settings,library:libraryView,stats:statsView};app.innerHTML=views[page]();if(page==='detail'&&['compare','knowledge'].includes(tab))bindReadingPanes();renderKnowledgeDrawer();if(page==='detail'&&tab==='knowledge'&&workSelected?.version)requestAnimationFrame(()=>{if(workSelected?.version)locateKnowledgeRange(workSelected.version,workSelected.start,workSelected.end,false)});}
const live=()=>state.essays.filter(e=>!e.trash), annotationLive=()=>state.notes.filter(n=>!n.deleted&&live().some(e=>e.id===n.essayId)),noteLive=()=>annotationLive().filter(n=>!n.highlightOnly), due=()=>noteLive().filter(n=>!n.due||n.due<=today());
const formNames={line:'折线图',bar:'柱状图',pie:'饼图',table:'表格',mixed:'混合图',process:'流程图',map:'地图',other:'其他',diagram:'示意图',unknown:'未分类'};
function dateSort(es){return [...es].sort((a,b)=>(b.review.essay.written_at||'').localeCompare(a.review.essay.written_at||'')||String(b.created||'').localeCompare(String(a.created||'')))}
function archiveChartPreview(e){
 const assets=arr(e.assets).filter(a=>a.blob instanceof Blob&&a.blob.size>0&&['image/png','image/jpeg','image/webp'].includes(a.blob.type));
 if(!assets.length)return '<div class="archive-chart-empty"><span aria-hidden="true">▧</span><small>暂无题图</small></div>';
 const first=assets[0];
 return '<button type="button" class="archive-chart-preview" data-action="archiveChart" data-id="'+esc(e.id)+'" aria-label="预览原始题图：'+esc(e.review.essay.title)+'（'+assets.length+' 张）"><img loading="lazy" decoding="async" alt="" src="'+objUrl(first.blob)+'"><span class="archive-chart-count">'+assets.length+' 张 · 放大</span></button>';
}
function essayRow(e,withPreview=false){
 let r=e.review,parts=r.essay.title.split(/\s*[｜|]\s*/),title=parts.shift(),sub=parts.join(' | '),current=e.id===state.last&&e.status!=='done',types=r.question.forms.map(x=>formNames[x]||x).join(' / ')||'未分类',attrs='data-id="'+esc(e.id)+'"';
 return '<article class="essay-row'+(withPreview?' essay-row-with-preview':'')+'">'+(withPreview?archiveChartPreview(e):'')+'<div class="essay-row-copy" role="button" tabindex="0" data-action="open" '+attrs+'><div class="essay-row-title">'+esc(title)+'</div>'+(sub?'<div class="essay-row-sub">'+esc(sub)+'</div>':'')+'<div class="essay-row-meta"><span>'+esc(r.essay.written_at||'日期未填写')+'</span><span>'+esc(types)+'</span><span>'+wordCount(r.original.text)+' 词</span></div><div class="essay-row-tags"><span class="essay-state '+(e.status==='done'?'done':'pending')+'">'+(e.status==='done'?'已复盘':'待复盘')+'</span>'+'</div></div><div class="essay-row-actions">'+button('open',current?'继续复盘':'打开',attrs+' class="essay-open"')+button('editmeta','编辑',attrs)+button('trash','删除',attrs+' class="essay-delete" aria-label="删除作文 '+esc(r.essay.title)+'"')+'</div></article>';
}
function dashboardPanel(title,body,action=''){return '<section class="dashboard-panel"><div class="dashboard-panel-head"><h2>'+esc(title)+'</h2>'+action+'</div>'+body+'</section>'}
function home(){
 let es=dateSort(live()),pending=es.filter(x=>x.status!=='done'),last=es.find(e=>e.id===state.last)||pending[0]||es[0],errs=noteLive().filter(n=>n.kind==='error'&&n.confirmed),spell=spellingGroups(es);
 let metrics=[['作文档案',es.length,'archive'],['待复盘',pending.length,'archive',true],['题型覆盖',new Set(es.map(primaryForm).filter(f=>f!=='unknown')).size+'/8','stats']];
 let recent=es.length?es.slice(0,5).map(e=>essayRow(e)).join(''):'<div class="dashboard-empty"><strong>还没有作文</strong><p>导入 AI 批改 JSON，开始第一次复盘。</p>'+button('nav','导入作文','data-page="import" class="primary"')+'</div>';
 let target=last?'<div class="goal-context">'+esc(last.review.essay.title.split(/\s*[｜|]\s*/)[0])+'</div><div class="dashboard-goals">'+goals(last)+'</div>':'<p class="dashboard-muted">导入批改结果后，显示下一次练习目标。</p>';
 let weakness=errs.length?Object.entries(errs.reduce((a,n)=>{let k=errorCategory(n.category);a[k]=(a[k]||0)+1;return a},{})).sort((a,b)=>b[1]-a[1]).map(([k,v])=>'<div class="weakness-row"><span>'+esc(k)+'</span><strong>'+v+'</strong></div>').join(''):'<p class="dashboard-muted">暂无已确认的错误笔记。</p>';
 return '<div class="dashboard"><div class="pagehead"><div><h1>学习总览</h1><p>复盘写作记录与下一次练习目标</p></div>'+button('trashlist','回收站','class="dashboard-secondary"')+'</div><div class="dashboard-metrics">'+metrics.map(([t,n,route,onlyPending])=>'<button type="button" class="dashboard-metric" data-action="nav" data-page="'+route+'"'+(onlyPending?' data-pending="true"':'')+'><span>'+esc(t)+'</span><strong>'+n+'</strong><span class="metric-arrow" aria-hidden="true">↗</span></button>').join('')+'</div><div class="dashboard-layout"><div>'+dashboardPanel('最近写作',recent,button('nav','全部档案 →','data-page="archive" class="dashboard-link"'))+'</div><aside class="dashboard-side">'+dashboardPanel('下一篇写作目标',target)+dashboardPanel('个人薄弱项',weakness,button('nav','笔记本 →','data-page="notes" class="dashboard-link"'))+'</aside></div></div>';
}
function resetArchive(pending=false){archiveLimit=null;archiveState=pending?'pending':'all';archiveForm='all';archiveNature='all';archiveQuery='';query=''}
function archiveFiltered(){return archiveLimit!==null||archiveState!=='all'||archiveForm!=='all'||archiveNature!=='all'||!!query.trim()}
function archive(){
 let es=dateSort(live()),matches=es.filter(e=>(!archiveLimit||archiveLimit.includes(e.id))).filter(e=>(archiveForm==='all'||primaryForm(e)===archiveForm)&&(archiveNature==='all'||nature(e)===archiveNature)).filter(e=>(archiveState==='all'||(archiveState==='done')===(e.status==='done'))&&(JSON.stringify(e.review.essay).toLowerCase().includes(query.toLowerCase())||e.review.question.forms.some(f=>f.includes(query)||(formNames[f]||'').includes(query))||e.review.question.logic.join(' ').includes(query)));
 let filtered=archiveFiltered();
 return '<div class="dashboard archive-page">'+(archiveLimit!==null?'<div class="archive-back">'+button('nav','← 返回学习统计','data-page="stats" class="textbtn"')+'</div>':'')+'<div class="pagehead"><div><h1>写作档案</h1><p>'+es.length+' 篇作文 · 保留独立原文与优化版本</p></div>'+button('trashlist','回收站','class="dashboard-secondary"')+'</div><div class="archive-search"><input id="search" placeholder="搜索题目、题型、日期" value="'+esc(query)+'">'+button('search','搜索')+selectBox('archive-form',archiveForm,['all',...FORMS,'unknown'],{...formNames,all:'全部题型'})+selectBox('archive-nature',archiveNature,['all','dynamic','static','mixed','nondata','unknown'],natureNames)+selectBox('archive-state',archiveState,['all','pending','done'],{all:'全部状态',pending:'待复盘',done:'已复盘'})+button('archiveReset','清除筛选','class="archive-reset" '+(!filtered?'disabled':''))+'</div>'+dashboardPanel(filtered?'筛选结果':'全部作文',matches.length?matches.map(e=>essayRow(e,true)).join(''):'<div class="dashboard-empty">没有匹配记录'+(filtered?'<p>'+button('archiveReset','查看全部作文')+'</p>':'')+'</div>','<span class="dashboard-muted">'+(filtered?'显示 '+matches.length+' / '+es.length+' 篇':matches.length+' 篇')+'</span>')+'</div>';
}
function trashDialog(){
 const trashed=dateSort(state.essays.filter(x=>x.trash));
 showDialog('<div class="trash-head"><h2>回收站</h2>'+button('close','关闭')+'</div><p class="muted">已删除的作文不会出现在写作档案和复盘统计中，恢复后可继续学习。</p>'+(trashed.length?trashed.map(e=>'<div class="trash-row"><div><strong>'+esc(e.review.essay.title)+'</strong><small>'+esc(e.review.essay.written_at||'日期未填写')+'</small></div>'+button('undoTrash','恢复','data-id="'+esc(e.id)+'"')+'</div>').join(''):'<div class="dashboard-empty">回收站为空</div>'));
}
function importView(){return heading('导入作文','使用外部 AI 批改结果，或手动输入你的原文和优化版本。')+ '<div class="grid"><section class="card"><h2>文件导入</h2><div class="drop" id="drop"><strong>拖入 review.json / ZIP / 题图</strong><p class="muted">支持 PNG、JPEG、WebP；图片上限10MB</p><input id="files" type="file" accept=".json,.zip,.png,.jpg,.jpeg,.webp" multiple></div><div class="toolbar"><a class="button" href="./AI-prompt.txt?v=1.4.5.1" download>下载 AI 批改指令</a><a class="button" href="./schema.json?v=1.4.5.1" download>下载 JSON Schema</a>'+button('exportCorpus','导出当前语料包')+'</div><p class="muted">批改时可同时上传语料包，AI 才能使用真实知识 ID。无语料包仍可导入，本地自动匹配。</p><p class="muted">不使用付费 AI，不上传文件；题图数据由外部 AI 提取。</p><div id="preview">'+(importDraft?previewHtml():files.length?list(files.map(f=>f.name)):'')+'</div></section><section class="card"><h2>手动录入</h2><form id="manual"><label>作文标题<input name="title" required></label><div class="grid"><div><label>图表形式<select name="form"><option value="">未分类</option>'+['line','bar','pie','table','mixed','process','map','diagram','other'].map(x=>'<option>'+x+'</option>').join('')+'</select></label></div><div><label>写作逻辑<select name="logic"><option value="">未分类</option>'+['dynamic','static','mixed','process','spatial'].map(x=>'<option>'+x+'</option>').join('')+'</select></label></div></div><label>作答日期<input name="date" type="date" value="'+today()+'"></label><label>题目要求<textarea name="prompt" rows="2"></textarea></label><label>我的独立原文<textarea name="original" required rows="5"></textarea></label><label>目标 6.5<textarea name="v65" rows="4"></textarea></label><label>目标 7.0<textarea name="v7" rows="4"></textarea></label><button class="primary" type="submit">预览手动录入</button></form></section></div>'}
function previewHtml(){
 let r=importDraft.r,e=live().filter(x=>x.review.original.text===r.original.text);
 return '<h3>导入预览</h3><strong>'+esc(r.essay.title)+'</strong><p>原文 '+wordCount(r.original.text)+' 词 · '+r.revisions.map(v=>'目标 '+v.target_band.toFixed(1)).join(' / ')+'</p><p>图片 '+importDraft.assets.length+' 张 · '+r.question.data.length+' 项数据</p>'+
 (importDraft.assets.length?'<div class="import-thumbs">'+importDraft.assets.map(a=>'<img alt="'+esc(a.name)+'" src="'+objUrl(a.blob)+'">').join('')+'</div>':'<div class="image-missing">未检测到真实题图。可先导入，再在对比页补传截图。<label class="button attach-label">选择题图<input id="preview-images" type="file" accept=".png,.jpg,.jpeg,.webp" multiple></label></div>')+
 (importDraft.warnings.length?'<div class="warn">'+list(importDraft.warnings)+'</div>':'')+(e.length?'<label>相同原文已存在<select id="merge"><option value="">新建独立档案</option><option value="'+esc(e[0].id)+'">合并至 '+esc(e[0].review.essay.title)+'（保留原文和笔记）</option>'+e.slice(1).map(x=>'<option value="'+esc(x.id)+'">合并至 '+esc(x.review.essay.title)+'</option>').join('')+'<option value="">另建独立档案</option></select></label>':'')+button('commitImport','确认导入','class="primary"');
}
function mergeAssets(...groups){return groups.flat().filter((a,i,all)=>all.findIndex(b=>b.name===a.name&&b.blob.size===a.blob.size)===i)}
async function readFiles(fs){
 let json=null,assets=[];try{
 for(const f of fs){if(f.size>50*1024*1024)throw Error('文件超过50MB');
 if(/\.zip$/i.test(f.name)){let z=await unzip(await f.arrayBuffer());for(const [n,b] of z){if(n==='review.json'){if(json)throw Error('只能导入一篇作文');json=JSON.parse(new TextDecoder().decode(b))}else if(/\.(png|jpe?g|webp)$/i.test(n))assets.push(await imageAsset(n,b));else throw Error('未知 ZIP 文件 '+n)}}
 else if(/\.json$/i.test(f.name)){if(json)throw Error('只能导入一个 JSON');if(f.size>25*1024*1024)throw Error('JSON 超过25MB，请将大图单独上传');json=JSON.parse(await f.text())}else assets.push(await imageAsset(f.name,new Uint8Array(await f.arrayBuffer())))}
 if(json){const embedded=await prepareReview(schema,json);let warnings=[...embedded.warnings,...arr(embedded.review.corpus_matches).filter(m=>!state.knowledge.some(k=>k.id===resolveKnowledgeId(state,m.knowledge_id)&&!k.deleted)).map(m=>'资料库 ID 尚未核实：'+m.knowledge_id+'；保留记录，暂不高亮。')];importDraft={r:embedded.review,assets:mergeAssets(files,assets,embedded.assets),warnings};files=[]}
 else if(importDraft)importDraft.assets=mergeAssets(importDraft.assets,assets);else files=mergeAssets(files,assets);
 $('#preview').innerHTML=importDraft?previewHtml():list(files.map(x=>x.name));toast('已读取文件，确认后保存')
 }catch(e){importDraft=null;toast(e.message);$('#preview').textContent='读取失败：'+e.message;$('#preview').style.whiteSpace='pre-wrap'}
}
function makeRecord(r,assets){return {id:uid(),review:r,versions:r.revisions.map(v=>({...v,localId:uid()})),assets,status:'pending',position:'compare',decisions:{},candidates:[],goals:r.next_goals.map(t=>({t,done:false})),created:new Date().toISOString(),data:structuredClone(r.question.data),verified:false,personalPlan:'',trash:false}}
async function commit(){let r=structuredClone(importDraft.r);r.essay.written_at??=today();let existing=$('#merge')?.value,copy=structuredClone(state),e=copy.essays.find(x=>x.id===existing);if(e){if(e.review.original.text!==r.original.text)throw Error('原文冲突');let map={};for(let v of r.revisions){let prior=e.versions.find(x=>x.target_band===v.target_band&&x.text===v.text);if(!prior){prior={...v,localId:uid()};e.versions.push(prior)}map[v.id]=prior.localId}e.assets.push(...importDraft.assets.filter(a=>!e.assets.some(b=>b.name===a.name&&b.blob.size===a.blob.size)));e.candidates.push(...r.knowledge_points.map(k=>({...k,localId:uid(),versionLocal:map[k.version_id]||'original'})));e.imports??=[];e.imports.push(r)}else{e=makeRecord(r,importDraft.assets);e.candidates=r.knowledge_points.map(k=>({...k,localId:uid(),versionLocal:e.versions.find(v=>v.id===k.version_id)?.localId||'original'}));copy.essays.push(e)}if(await save(copy)){state=copy;importDraft=null;files=[];detail(e.id);toast('已保存作文档案')}}
function goals(e){return e.goals.length?e.goals.map((g,i)=>'<label><input type="checkbox" data-action="goal" data-id="'+e.id+'" data-i="'+i+'" '+(g.done?'checked':'')+'> '+esc(g.t)+'</label>').join(''):'<p class="muted">未设置目标</p>'}
const modes=[['o65','原文 → 6.5'],['o7','原文 → 7.0'],['657','6.5 → 7.0']];
function detailView(){
 let e=active();if(!e)return '<p>档案不存在</p>';let r=e.review;
 return '<div class="detail-heading"><div class="crumb">'+button('nav','← 写作档案','data-page="archive" class="textbtn"')+(iterationOrigin?button('iterationBack','← 返回关联来源','class="textbtn"'):'')+(origin&&(origin.page!=='archive'||origin.archiveLimit!==null||origin.archiveState!=='all'||origin.archiveForm!=='all'||origin.archiveNature!=='all'||origin.query)?button('returnOrigin',origin.page==='library'?'返回资料库':origin.page==='notes'?'返回知识笔记本':'返回筛选结果','class="textbtn"'):'')+'<span>'+esc(r.question.logic.join(' / ')||'未分类')+' · '+esc(r.essay.written_at||'日期未填')+'</span></div><div class="detail-title"><h1>'+esc(r.essay.title)+'</h1><div class="detail-actions">'+button('editmeta','编辑标题与分类')+'<details class="actions-menu"><summary>更多 ···</summary><div>'+button('append','追加版本')+button('rewrite','同题独立重写')+button('trash','移入回收站','class="danger"')+'</div></details></div></div></div>'+
 '<div class="workspace-nav"><div class="detail-status"><span class="essay-state '+(e.status==='done'?'done':'pending')+'">'+(e.status==='done'?'已复盘':'待复盘')+'</span><span class="muted">复盘清单 '+Object.values(e.reviewChecks||{}).filter(Boolean).length+'/3</span>'+button('done',e.status==='done'?'重新打开':'标记已复盘','class="textbtn"')+'</div><div class="tabs review-tabs">'+[['compare','版本对比'],['knowledge','知识关联'],['question','审题思路'],['score','评分报告'],['summary','复盘总结']].map(([k,t])=>button('tab',t,'data-tab="'+k+'" class="'+(tab===k?'active':'')+'"')).join('')+'</div>'+(tab==='compare'?compareToolbar(e):'')+'</div>'+
 ({compare:comparison,knowledge:knowledgeWorkspace,question:question,score:score,summary:summary}[tab])(e);
}
const colors={yellow:'黄色',purple:'紫色',blue:'蓝色'};
function noteColor(c){return Object.hasOwn(colors,c)?c:'yellow'}
function versionPair(e){if(e.comparePair?.length===2){const vs=versionsOf(e),a=vs.find(v=>key(v)===e.comparePair[0]),b=vs.find(v=>key(v)===e.comparePair[1]);if(a&&b&&a!==b)return [a,b]}let a=pair==='657'?latest(e,6.5):originals(e),b=pair==='o65'?latest(e,6.5):latest(e,7);let exact=e.versions.find(x=>key(x)===sourceVersion);if(exact){if(pair==='657'&&exact.target_band===6.5)a=exact;else if((pair==='o65'&&exact.target_band===6.5)||((pair==='o7'||pair==='657')&&exact.target_band===7))b=exact}return[a,b]}
function compareToolbar(e){
 let pairBtns=modes.map(([k,t])=>button('pair',t,'data-pair="'+k+'" class="'+(!e.comparePair&&pair===k?'active':'')+'" '+((k==='o65'&&!latest(e,6.5)||k==='o7'&&!latest(e,7)||k==='657'&&(!latest(e,6.5)||!latest(e,7)))?'disabled':''))).join('');
 return '<div class="compare-toolbar"><div class="segments">'+pairBtns+'</div><div class="reading-tools">'+button('personalVersion','＋ 我的修改稿','class="iteration-primary"')+button('pairPicker','选择版本','aria-label="选择左右对比版本"')+button('focusMode',focusMode?'退出专注':'专注模式')+'<details class="display-menu" '+(displayOpen?'open':'')+'><summary>显示设置</summary><div>'+button('toggleQuestion',showQuestion?'隐藏题图':'显示题图','aria-pressed="'+showQuestion+'"')+button('mode',mode==='plain'?'显示差异':'隐藏差异','data-mode="'+(mode==='plain'?'diff':'plain')+'" aria-pressed="'+(mode!=='plain')+'"')+button('syncScroll',state.settings.syncScroll===false?'开启同步滚动':'关闭同步滚动','aria-pressed="'+(state.settings.syncScroll!==false)+'" class="sync-control"')+button('toggleNotes',showNotes?'隐藏笔记':'显示笔记','aria-pressed="'+showNotes+'"')+button('toggleKnowledge',showKnowledge?'隐藏知识关联':'显示知识关联','aria-pressed="'+showKnowledge+'"')+button('toggleSpelling',showSpelling?'隐藏错词':'显示错词','aria-pressed="'+showSpelling+'"')+'</div></details>'+button('nav','笔记本','data-page="notes" class="notebook-link"')+'</div></div>'
}
function rangesFor(e,v){return annotationLive().filter(n=>n.essayId===e.id&&n.versionLocal===key(v)&&Number.isInteger(n.start)&&Number.isInteger(n.end)&&n.end>n.start&&v.text.slice(n.start,n.end)===n.quote)}
// All rendered text spans contain only immutable essay text. Inline notes are pseudo-elements,
// so a visible note never changes DOM Range character offsets.
function tagged(e,v,tokens,matches=[]){
 let boundaries=tab==='knowledge'?sentences(v).flatMap(m=>[m.start,m.end]):[],ranges=showNotes?rangesFor(e,v):[],sp=showSpelling?spellingRecords(e,false,key(v)):[],offset=0,out='';
 for(let [s,k] of tokens){let start=offset,end=offset+s.length,points=[...new Set([start,end,...boundaries.filter(x=>x>start&&x<end),...[...ranges,...sp,...matches].flatMap(n=>[n.start,n.end]).filter(x=>x>start&&x<end)])].sort((a,b)=>a-b);
 for(let i=0;i<points.length-1;i++){let a=points[i],b=points[i+1],ns=ranges.filter(n=>n.start<=a&&n.end>=b),n=ns.at(-1),spell=sp.find(x=>x.start<=a&&x.end>=b),ending=ns.filter(n=>n.end===b&&n.rule?.trim()).at(-1),km=matches.find(m=>m.start<=a&&m.end>=b&&m.status!=='opportunity'),cl=[mode==='plain'||tab==='knowledge'?'':k?'diff-'+k:'',n?'my-highlight highlight-'+noteColor(n.color):'',ending?'has-inline-note':'',spell?'spelling-error':'',matches.some(m=>m.start<=a&&m.end>=b&&m.status!=='opportunity')?'knowledge-mark':''].filter(Boolean).join(' ');
 out+='<span class="'+cl+'" data-offset="'+a+'"'+(spell?' data-spell="'+esc(spell.id)+'" tabindex="0" role="button" title="正确拼写：'+esc(spell.correct)+'"':'')+(n?' data-note="'+esc(n.id)+'"'+(spell?'':' title="点击编辑高亮或笔记"'):'')+(km&&!spell&&!n?' data-knowledge="'+esc(km.knowledgeId)+'" tabindex="0" role="button" title="查看关联知识"':'')+(ending?' data-inline="'+esc(ending.rule.trim().replace(/\s+/g,' ').slice(0,120))+'"':'')+'>'+esc(v.text.slice(a,b))+'</span>'}offset=end}
 return out;
}
function questionPreview(e){
 let q=e.review.question;
 return '<section class="question-strip card '+(!e.assets.length?'question-empty-strip':'')+'"><div class="question-strip-head"><h2>题目原图</h2><div class="toolbar">'+button('attach',e.assets.length?'＋ 补传图片':'＋ 上传题图')+button('tab','审题与数据','data-tab="question"')+'</div></div><div class="question-content">'+
 (e.assets.length?'<div class="question-gallery">'+e.assets.map(a=>'<button type="button" class="question-thumb" data-action="zoom" data-id="'+esc(a.id)+'"><img alt="'+esc(a.name)+'" src="'+objUrl(a.blob)+'"><span>点击放大</span></button>').join('')+'</div>':'<label class="question-upload"><strong>上传截图</strong><span>点击选择或拖入 PNG / JPG / WebP</span><input id="inline-attach" type="file" accept=".png,.jpg,.jpeg,.webp" multiple></label>')+
 '<div class="question-prompt"><div class="muted">Task 1 · '+esc(q.forms.join(' / ')||'未分类')+'</div><p>'+esc(q.prompt)+'</p>'+(!e.assets.length?'<span class="muted">题图可独立补传，不需要重新导入作文。</span>':'')+'</div></div></section>'
}
function essayMatches(e){
 const local=[...localMatches(state,e),...corpusMatches(e).filter(m=>m.known&&m.location).map(m=>({...m.location,knowledgeId:m.knowledge_id,version:m.version,status:'external',externalStatus:m.status,quote:m.quote,reason:m.reason||'外部 AI 引用，待确认',replacement:m.replacement}))];
 const added=iterationMatches(e,state),merged=[...added,...local];return merged.filter((m,i)=>!(e.rejectedKnowledge||[]).includes(matchKeyStable(m))&&!added.some(x=>x!==m&&matchKeyStable(x)===matchKeyStable(m)&&m.status!=='review_error'&&(m.status!=='manual'&&m.status!=='external'||x.status==='manual'&&m.status==='external'))&&!(m.status==='text_match'&&merged.some(x=>x.status==='external'&&matchKeyStable(x)===matchKeyStable(m)))&&merged.findIndex(x=>matchKey(x)===matchKey(m))===i);
}
function comparison(e){
 let local=essayMatches(e),[a,b]=versionPair(e),[x,y]=a&&b?diff(a.text,b.text):[a?[[a.text,'']]:[],b?[[b.text,'']]:[]];
 const pane=(v,t,label)=>v?'<article class="card textpane"><div class="pane-heading"><h2>'+esc(vn(v))+'</h2><small>'+wordCount(v.text)+' 词'+(v.kind==='personal'?(v.status==='done'?' · 已复盘':' · 待复盘'):(v.localId&&v!==latest(e,v.target_band)?' · 历史版本':''))+'</small></div><div class="paragraph-links">'+['intro','overview','body1','body2'].map((r,i)=>button('jumpParagraph',['开头','Overview','Body 1','Body 2'][i],'data-version="'+esc(key(v))+'" data-role="'+r+'"')).join('')+'</div><div class="essaytext" data-version="'+esc(key(v))+'">'+tagged(e,v,t,showKnowledge?local.filter(m=>m.version===key(v)):[])+'</div>'+versionExtras(e,v)+(showKnowledge?localReview(e,v,local):'')+'</article>':'<div class="card empty">尚无此目标版本。'+button('append','追加版本')+'</div>';
 return (showQuestion?questionPreview(e):'')+(e.comparePair?'<div class="iteration-pairbar"><span>'+esc(vn(a))+' ↔ '+esc(vn(b))+'</span>'+button('swapPair','交换左右')+button('defaultPair','恢复默认对比','class="textbtn"')+'</div>':'')+'<div class="compare-caption"><div>选中任意文字即可高亮或添加笔记</div><div class="legend">'+(mode!=='plain'?'<span><i class="legend-old"></i>删除</span><span><i class="legend-new"></i>新增</span>':'')+(showNotes?'<span><i class="legend-note"></i>个人标注</span>':'')+(showKnowledge?'<span class="knowledge-legend">知识关联</span>':'')+(showSpelling?'<span class="spelling-legend">拼写错误 · '+spellingRecords(e,false,'all').length+' 处</span>':'')+'</div></div>'+ ''+'<div class="essaygrid noindex reading-grid '+(a&&b?'has-pair':'')+'" style="--pane-height:'+Math.min(600,Math.max(100,Math.ceil(Math.max(wordCount(a?.text||''),wordCount(b?.text||''))/8)*27+30))+'px" data-reading-key="'+esc([pair,key(a),key(b)].join('/'))+'">'+pane(a,x)+pane(b,y)+'</div>'+changeReview(e)+corpusPanel(e);
}
let readingTimer;
function bindReadingPanes(){
 const grid=document.querySelector('.reading-grid[data-reading-key]'),e=active();
 if(!grid?.dataset?.readingKey||!e)return;
 const panes=[...grid.querySelectorAll('.essaytext[data-version]')],rk=grid.dataset.readingKey;
 if(!panes.length)return;
 e.readingPositions??={};const saved=e.readingPositions[rk]||{};
 const ignored=new WeakMap();
 const position=(p,value)=>{ignored.set(p,value);p.scrollTop=value};
 requestAnimationFrame(()=>{if(!grid.isConnected)return;for(const p of panes)position(p,scrollOffset(saved[p.dataset.version],p.scrollHeight,p.clientHeight))});
 for(const p of panes)p.addEventListener('scroll',()=>{
  if(!grid.isConnected||p.scrollHeight<=p.clientHeight)return;
  const expected=ignored.get(p);ignored.delete(p);
  if(expected!==undefined&&Math.abs(p.scrollTop-expected)<2)return;
  const ratio=scrollProgress(p.scrollTop,p.scrollHeight,p.clientHeight);
  const record=e.readingPositions[rk]??={};record[p.dataset.version]=ratio;
  if(state.settings.syncScroll!==false)for(const other of panes)if(other!==p&&other.scrollHeight>other.clientHeight){position(other,scrollOffset(ratio,other.scrollHeight,other.clientHeight));record[other.dataset.version]=ratio}
  clearTimeout(readingTimer);readingTimer=setTimeout(()=>{save()},250);
 },{passive:true});
}
function jumpToEvidence(e,version,start,end){
 const v=[originals(e),...e.versions].find(x=>key(x)===version);
 if(!v||!Number.isInteger(start)||!Number.isInteger(end)||start<0||end<=start||end>v.text.length){toast('证据无法准确定位');return}
 if(page==='detail'&&selected===e.id&&tab==='compare'&&[...document.querySelectorAll('.essaytext[data-version]')].some(p=>p.dataset.version===version)){locateKnowledgeRange(version,start,end);return}
 closeKnowledgePanel();tab='compare';e.position=tab;sourceVersion=version==='original'?null:version;
 if(version==='original')pair=latest(e,7)?'o7':latest(e,6.5)?'o65':'o7';
 else pair=v.target_band===6.5?'o65':'o7';
 ensurePairFor(e,v);
 e.resumePair=pair;render();save();
 requestAnimationFrame(()=>{
  const pane=[...document.querySelectorAll('.essaytext[data-version]')].find(x=>x.dataset.version===version);
  const spans=pane&&[...pane.querySelectorAll('span[data-offset]')].filter(x=>+x.dataset.offset<end&&+x.dataset.offset+x.textContent.length>start);
  if(!spans?.length){toast('该证据无法准确定位');return}
  locateKnowledgeRange(version,start,end);
 });
}
function evidenceList(v,values){return arr(values).length?'<ul>'+values.map(value=>{const a=uniqueEvidence(v.text,value);return '<li>'+esc(value)+(a?' '+button('jumpEvidence','定位证据','data-version="'+esc(key(v))+'" data-start="'+a.start+'" data-end="'+a.end+'" class="textbtn"'):'')+'</li>'}).join('')+'</ul>':'<p class="muted">未提供</p>'}
function hideSelectionMenu(){document.querySelector('#selection-menu')?.remove()}
function capture(el){
 let s=getSelection();if(!s||!s.rangeCount||s.isCollapsed)return false;
 let r=s.getRangeAt(0);if(!el.contains(r.startContainer)||!el.contains(r.endContainer))return false;
 let rr=r.cloneRange();rr.selectNodeContents(el);rr.setEnd(r.startContainer,r.startOffset);let start=rr.toString().length,quote=r.toString(),end=start+quote.length;
 let v=[originals(active()),...active().versions].find(v=>key(v)===el.dataset.version);
 if(!quote.trim()||v?.text.slice(start,end)!==quote)return false;
 selection={versionLocal:el.dataset.version,start,end,quote};return r;
}
function showSelectionMenu(r){
 hideSelectionMenu();let rect=r.getBoundingClientRect(),m=document.createElement('div');m.id='selection-menu';m.setAttribute('role','toolbar');m.setAttribute('aria-label','选区操作');m.innerHTML=Object.entries(colors).map(([c,t])=>button('quickHighlight','', 'class="swatch highlight-'+c+'" data-color="'+c+'" title="'+t+'高亮并收藏" aria-label="'+t+'高亮并收藏"')).join('')+button('highlightOnly','仅高亮')+button('selection','＋ 笔记')+button('manualLink','关联资料')+button('copySelection','复制');
 document.body.append(m);let w=m.offsetWidth,h=m.offsetHeight,top=rect.top-h-10;if(top<10)top=rect.bottom+8;m.style.left=Math.max(8,Math.min(innerWidth-w-8,rect.left+(rect.width-w)/2))+'px';m.style.top=Math.max(8,Math.min(innerHeight-h-8,top))+'px';
}
let selectionTimer;
function examineSelection(){if(page!=='detail'||!['compare','knowledge'].includes(tab)||dialog.open)return;let s=getSelection(),el=s?.anchorNode?.parentElement?.closest('.essaytext');if(el){let r=capture(el);if(r){showSelectionMenu(r);return}}hideSelectionMenu()}
document.addEventListener('selectionchange',()=>{clearTimeout(selectionTimer);selectionTimer=setTimeout(examineSelection,150)});
document.addEventListener('pointerup',ev=>{if(ev.target.closest('.essaytext')){clearTimeout(selectionTimer);selectionTimer=setTimeout(examineSelection,25)}});
document.addEventListener('pointerdown',ev=>{if(ev.target.closest('#selection-menu'))ev.preventDefault();else hideSelectionMenu()});
document.addEventListener('keydown',ev=>{if(ev.key==='Escape')hideSelectionMenu()});
window.addEventListener('scroll',hideSelectionMenu,{passive:true});
function selectionRecord(color='yellow'){
 if(!selection||!active()||!selection.quote.trim())throw Error('请先选中正文');
 let current=annotationLive().find(n=>n.essayId===selected&&n.versionLocal===selection.versionLocal&&n.start===selection.start&&n.end===selection.end);
 return current||{id:uid(),essayId:selected,...selection,title:selection.quote,kind:'expression',category:'待整理',rule:'',condition:'',mastery:'已收藏',due:today(),confirmed:false,color};
}
async function quickHighlight(color){
 let n=selectionRecord(color);n.color=noteColor(color);n.highlightOnly=false;if(!state.notes.some(x=>x.id===n.id))state.notes.push(n);
 showNotes=true;hideSelectionMenu();getSelection()?.removeAllRanges();selection=null;await persistRender();toast('已高亮并收藏到知识笔记本');
}
function openSource(n){
 rememberOrigin();
 let e=state.essays.find(x=>x.id===n.essayId);if(!e)throw Error('来源作文已不存在');if(e.trash)throw Error('请先从回收站恢复来源作文');
 detail(e.id,'compare');returnNotes=true;showNotes=true;let v=[e.review.original,...e.versions].find(x=>key(x)===n.versionLocal);
 if(v?.target_band){sourceVersion=key(v);pair=v.target_band===6.5?'o65':'o7'}else if(v===e.review.original)pair=latest(e,7)?'o7':'o65';ensurePairFor(e,v);
 render();requestAnimationFrame(()=>{let pane=[...document.querySelectorAll('.essaytext')].find(x=>x.dataset.version===key(v));if(!pane)return toast('源版本缺失，已打开作文');
 let pos=Number.isInteger(n.start)&&v.text.slice(n.start,n.end)===n.quote?n.start:-1;
 if(pos<0&&n.quote){let first=v.text.indexOf(n.quote);if(first>=0&&v.text.indexOf(n.quote,first+1)<0)pos=first}
 let span=pos>=0?[...pane.querySelectorAll('span[data-offset]')].find(x=>+x.dataset.offset<=pos&&+x.dataset.offset+x.textContent.length>pos):null;
 if(span){let related=[...pane.querySelectorAll('span[data-offset]')].filter(x=>+x.dataset.offset<pos+n.quote.length&&+x.dataset.offset+x.textContent.length>pos);related.forEach(x=>x.classList.add('focus-change'));span.scrollIntoView({block:'center',behavior:'smooth'});setTimeout(()=>related.forEach(x=>x.classList.remove('focus-change')),2500)}
 else{pane.scrollIntoView({block:'center'});toast('已打开来源版本，原收藏未含可定位的精确选区')}
 });
}
function thoughtItems(v){if(v===null||v===undefined)return [];return Array.isArray(v)?v:[v]}
function thoughtText(v){if(v===null||v===undefined)return '';if(Array.isArray(v))return v.map(thoughtText).filter(Boolean).join('；');if(typeof v==='object')return Object.entries(v).map(([k,x])=>x===null||x===undefined||x===''?null:esc(k)+': '+thoughtText(x)).filter(Boolean).join(' · ');return esc(v)}
function thoughtBody(v){let xs=thoughtItems(v).filter(x=>x!==null&&x!==undefined&&x!=='');return xs.length?'<ul class="thought-list">'+xs.map(x=>'<li>'+thoughtText(x)+'</li>').join('')+'</ul>':'<p class="muted">AI 尚未提供这部分思路。</p>'}
function originalChecks(r,keys){let hits=arr(r.checks).filter(c=>keys.some(k=>(c.category+' '+c.status+' '+c.reason+' '+c.evidence).toLowerCase().includes(k)));return hits.slice(0,3)}
function thoughtCard(n,title,content,extra=''){return '<section class="thought-section"><div class="thought-index">'+String(n).padStart(2,'0')+'</div><div class="thought-main"><div class="thought-title"><h3>'+title+'</h3>'+extra+'</div>'+content+'</div></section>'}
function thoughtPlans(a,key){let values=thoughtItems(a[key]).filter(x=>x!==null&&x!==undefined&&x!=='');return values.map((v,i)=>'<div class="thought-option">'+(values.length>1?'<span class="option-label">方案 '+(i+1)+'</span>':'')+thoughtBody(v)+'</div>').join('')||'<p class="muted">AI 尚未提供这部分思路。</p>'}
function question(e){
 let q=e.review.question,a=e.review.analysis||{},data=arr(e.data),hasData=data.some(d=>d.value!==null&&d.value!==undefined&&d.value!==''),groups=thoughtItems(a.body1_options).length||thoughtItems(a.body2_options).length;
 let imageContent=e.assets.length?'<div class="thought-images">'+e.assets.map(x=>'<button type="button" class="thought-image" data-action="zoom" data-id="'+esc(x.id)+'"><img src="'+objUrl(x.blob)+'" alt="'+esc(x.name)+'"><span>'+esc(x.name)+' · 点击放大</span></button>').join('')+'</div>':'<div class="thought-upload"><span>尚未上传题目图片</span>'+button('attach','＋ 上传题图')+'</div>';
 let checks=arr(e.review.checks), aiAlignment=thoughtItems(a.original_alignment), positives=checks.filter(c=>/correct|covered|准确|已覆盖|抓住/.test(String(c.status)+' '+String(c.reason))),gaps=checks.filter(c=>/missing|omit|遗漏|未提|incorrect|错误/.test(String(c.status)+' '+String(c.reason)));
 let originalReview=aiAlignment.length?'<div class="thought-feedback">'+thoughtBody(aiAlignment)+'</div>':(positives.length||gaps.length)?'<div class="thought-feedback">'+(positives.length?'<span class="feedback-good">原文已抓住：'+thoughtText(positives.slice(0,2).map(c=>c.category||c.evidence))+'</span>':'')+(gaps.length?'<span class="feedback-gap">可补充：'+thoughtText(gaps.slice(0,2).map(c=>c.category||c.evidence))+'</span>':'')+'</div>':'';
 let opening=a.opening||a.introduction||a.opening_options,ov=a.overview_options||a.overview,body1=a.body1_options||a.body1,body2=a.body2_options||a.body2;
 let mainThought='<div class="thought-intro"><span class="pill">'+esc(q.logic.join(' / ')||'先看图表类型')+'</span><p>沿着四段文章结构组织构思，再回到你的原文核对特征。</p></div>'+
 thoughtCard(1,'开头',thoughtItems(a['opening_options']).length?thoughtPlans(a,'opening_options'):thoughtBody(opening),'<span class="thought-hint">改写题目 · 不加入图外信息</span>')+
 thoughtCard(2,'Overview',thoughtItems(a['overview_options']).length?thoughtPlans(a,'overview_options'):thoughtBody(ov),'<span class="thought-hint">概括 2–3 个主要特征 · 不堆细节数据</span>')+
 thoughtCard(3,'Body 1 思路',thoughtItems(a['body1_options']).length?thoughtPlans(a,'body1_options'):thoughtBody(body1),'<span class="thought-hint">分组依据 · 覆盖项目 · 关键数据</span>')+
 thoughtCard(4,'Body 2 思路',thoughtItems(a['body2_options']).length?thoughtPlans(a,'body2_options'):thoughtBody(body2),'<span class="thought-hint">与 Body 1 对照 · 补足主要项目</span>')+
 originalReview;
 return '<div class="thought-page">'+
 '<details class="thought-question"><summary><span>题目与原图</span><small>'+esc(q.forms.join(' / ')||q.logic.join(' / ')||'展开查看题目')+'</small></summary><div class="thought-question-content"><div class="thought-prompt">'+(q.prompt?'<p>'+esc(q.prompt)+'</p>':'<p class="muted">未提供题目文字</p>')+'</div>'+imageContent+'</div></details>'+
 '<div class="thought-layout"><section class="thought-draft">'+personalPlanHtml(e)+'<div class="thought-heading"><div><h2>考场草稿思路</h2><p>先看组织逻辑，再动笔写英文。</p></div><span class="thought-status">AI 参考 · 可与原文对照</span></div>'+mainThought+
 '</section>'+
 '<aside class="thought-side"><details class="thought-data"><summary><span>识别数据</span><small>'+(hasData?data.length+' 项 · '+(e.verified?'已核对':'待核对'):'未识别数据')+'</small></summary>'+(hasData?'<p class="data-note">仅供核对；未确认的数据会保留待核对标记，不影响查看构思。</p><div class="table-scroll"><table><thead><tr><th>项目</th><th>时期</th><th>数值</th><th>单位</th></tr></thead><tbody>'+data.map((d,i)=>'<tr><td>'+esc(d.item)+'</td><td>'+esc(d.period)+'</td><td><input type="number" step="any" data-action="datum" data-i="'+i+'" value="'+esc(d.value??'')+'"></td><td>'+esc(d.unit)+(d.status==='uncertain'?' · 待核对':'')+'</td></tr>').join('')+'</tbody></table></div>'+button('verify',e.verified?'已确认数据':'确认数据','class="data-verify"'):'<p class="muted">没有识别数据。可以先按题图构思，或在这里补传图片后重新导入。</p>')+'</details>'+
 '<details class="thought-source"><summary><span>原始题图</span><small>'+e.assets.length+' 张</small></summary>'+imageContent+'</details>'+button('contextLibrary','查找本题资料')+'</aside></div></div>'
}
function score(e){return '<p class="warn">AI 预估 · 不是正式 IELTS 成绩。'+(!e.assets.length?' 缺少题图，TA 结论受限。':'')+'</p>'+[e.review.original,latest(e,6.5),latest(e,7)].filter(Boolean).map(v=>panel(vn(v),' <div class="toolbar">整体估分：<strong class="score">'+(Object.values(v.assessment.criteria).some(c=>c.band===null)?'—':esc(v.assessment.overall??'—'))+'</strong> · '+wordCount(v.text)+'词</div><div class="grid">'+Object.entries(v.assessment.criteria).map(([k,c])=>'<div class="card"><h3>'+k+' <span class="score">'+esc(c.band??'—')+'</span></h3>证据'+evidenceList(v,c.evidence)+'优势'+list(c.strengths)+'下一档差距'+list(c.next_gap)+'优先事项'+list(c.priority)+'</div>').join('')+'</div>'+list(v.assessment.limitations))).join('')+panel('分数差距','<h3>向 6.5 提升</h3>'+list(e.review.band_gap.to_65)+'<h3>向 7.0 提升</h3>'+list(e.review.band_gap.to_70))}
function rewritePanel(e){
 const root=e.rewriteOf||e.id,related=live().filter(x=>x.id!==e.id&&(x.id===root||x.rewriteOf===root));
 return panel('同题独立写作','<p class="muted">每次重写都是独立原文，不是目标范文。' + (related.length?' 已有关联 '+related.length+' 篇。':'')+'</p>'+related.map(x=>'<div class="row"><span>'+esc(x.review.essay.title)+' · '+esc(x.review.essay.written_at||'未填日期')+'</span>'+'<div class="toolbar">'+button('open','查看','data-id="'+esc(x.id)+'"')+button('compareRewrite','对比原文','data-id="'+esc(x.id)+'"')+'</div></div>').join('')+button('rewrite','＋ 同题独立重写','class="primary"'))
}
function summary(e){return '<div class="grid">'+panel('本篇复盘',Object.entries(e.review.review_summary).map(([k,v])=>'<h3>'+({strengths:'原文优势',priorities:'优先问题',takeaways:'可复用方法'}[k])+'</h3>'+list(v)).join('')+button('tab','深度复盘：查看题图','data-tab="question"')+button('done',e.status==='done'?'重新打开复盘':'标记已复盘','class="primary"'))+panel('下次目标',goals(e)+button('addgoal','添加目标')+button('editgoals','编辑目标'))+reflectionPanel(e)+'</div>'+rewritePanel(e)+panel('原文检查',e.review.checks.map(c=>'<div class="change"><strong>'+esc(c.category)+' · '+esc(c.status)+'</strong><p>'+esc(c.evidence)+'</p>'+esc(c.reason)+'</div>').join('')||'<p>未提供</p>')+panel('候选知识点',candidateList(e))+panel('AI 修改说明','<details><summary>展开逐项修改理由（不占对比阅读区）</summary>'+[6.5,7].map(b=>{let v=latest(e,b);return v?'<h3>目标 '+b.toFixed(1)+'</h3>'+arr(v.changes).map(c=>'<div class="change"><strong>'+esc(c.category)+'</strong> · '+esc(c.criteria.join('/'))+'<p>'+esc(c.reason)+'</p><p class="muted">'+esc(c.rule)+' · '+esc(c.condition)+'</p></div>').join(''):''}).join('')+'</details>')}
function candidateList(e,q=''){return e.candidates.filter(k=>!k.state&&JSON.stringify(k).toLowerCase().includes(q.toLowerCase())).map(k=>'<div class="row"><div><strong>'+esc(k.title)+'</strong><p>'+esc(k.rule)+'</p><span class="pill">'+esc(k.category)+'</span></div><div>'+button('candidate','收藏','data-id="'+e.id+'" data-k="'+k.localId+'"')+button('skipcandidate','忽略','data-id="'+e.id+'" data-k="'+k.localId+'"')+'</div></div>').join('')||'<p class="muted">暂无待处理候选</p>'}
let notebookScope='all',notePage=0,noteManage=false,noteChecked=new Set(),nbPurpose='all',nbMastery='all',nbDuplicates=false,nbHidden=false,nbReveal=new Set(),reviewPurpose='all';
function notebookRows(){
 return [...noteLive().slice().reverse().map(n=>({id:n.id,r:n,k:null,text:n.quote||n.title||n.rule,source:'essay'})),...state.knowledgeLinks.filter(l=>l.saved).flatMap(l=>{let k=state.knowledge.find(x=>x.id===l.knowledgeId);return k?[{id:'library:'+l.id,r:l,k,text:k.text||k.title,source:'library'}]:[]})];
}
function nbSelect(name,options,value,id){return '<select aria-label="'+name+'" data-nb-field="'+name+'" data-id="'+esc(id)+'">'+options.map(([v,label])=>'<option value="'+esc(v)+'" '+(v===value?'selected':'')+'>'+esc(label)+'</option>').join('')+'</select>'}
function notes(){
 const all=notebookRows(),counts=duplicateCounts(all),q=query.toLowerCase();
 let rows=all.filter(x=>(notebookScope==='all'||notebookScope===x.source||notebookScope==='candidate'&&x.source==='essay'&&x.r.category==='待整理')&&(x.k||noteFilter==='all'||(noteFilter==='pending'?x.r.category==='待整理':x.r.kind===noteFilter))&&(!q||[x.text,x.r.title,x.r.rule,x.r.category,x.r.memo,x.k?.meaning,x.k?.title,PURPOSES[x.r.purpose]].join(' ').toLowerCase().includes(q))&&(nbPurpose==='all'||(x.r.purpose||'unclassified')===nbPurpose)&&(nbMastery==='all'||(x.r.mastery||'已收藏')===nbMastery)&&(!nbDuplicates||(counts.get(duplicateKey(x.text))||0)>1));
 const pages=Math.max(1,Math.ceil(rows.length/24));notePage=Math.min(notePage,pages-1);const shown=rows.slice(notePage*24,(notePage+1)*24);
 const pending=live().filter(e=>e.candidates.some(k=>!k.state&&JSON.stringify(k).toLowerCase().includes(q)));
 const options=[['','待分类'],...Object.entries(PURPOSES)];
 return heading('知识笔记本','按写作用途复习，保留原始高亮与资料来源。')+'<div class="notebook-controls"><div class="notebook-scope segments">'+[['all','全部收藏'],['essay','作文笔记'],['library','资料库收藏'],['candidate','待整理']].map(([k,t])=>button('notebookScope',t,'data-scope="'+k+'" class="'+(notebookScope===k?'active':'')+'"')).join('')+'</div><div class="notebook-toolbar nb-filters"><div class="toolbar"><input id="search" placeholder="搜索词汇、分类、笔记" value="'+esc(query)+'">'+button('search','搜索')+'</div><label>写作用途 '+selectBox('nb-purpose',nbPurpose,['all','unclassified',...Object.keys(PURPOSES)],{...PURPOSES,unclassified:'待分类'})+'</label><label>掌握状态 '+selectBox('nb-mastery',nbMastery,['all',...MASTERY])+'</label>'+button('nbDuplicates',nbDuplicates?'仅重复 · 开':'重复待核对','aria-pressed="'+nbDuplicates+'"')+button('nbHide',nbHidden?'显示释义':'遮挡释义','aria-pressed="'+nbHidden+'"')+button('nbReset','重置筛选')+'</div><details class="nb-legacy"><summary>原笔记分类</summary>'+selectBox('notebook-filter',noteFilter,['all','error','expression','strength','planning','pending'],{error:'个人错题',expression:'优化语料',strength:'个人优势',planning:'审题方法',pending:'待分类'})+'</details></div>'+
 '<div class="notebook-list-head"><h2>'+({all:'全部收藏',essay:'作文笔记',library:'资料库收藏',candidate:'待分类笔记'}[notebookScope])+'</h2><span class="muted">'+rows.length+' / '+all.length+' 条</span></div>'+noteManagement(rows,pages)+
 (shown.length?'<section class="nb-list card">'+shown.map(x=>{const {r:n,k,id,text}=x,essay=k?null:state.essays.find(e=>e.id===n.essayId),v=essay?.versions?.find(x=>key(x)===n.versionLocal),source=k?((k.deleted?'已归档 · ':'')+(k.sources[0]?.title||k.sources[0]?.file||'个人知识')+(k.sources[0]?.page?' · P.'+k.sources[0].page:'')):(essay?.review.essay.title||'来源作文')+' · '+(v?vn(v):n.versionLocal==='original'?'我的原文':'历史版本'),suggestion=!n.purpose&&suggestPurpose(n,k||{}),hidden=nbHidden&&!nbReveal.has(id),duplicate=(counts.get(duplicateKey(text))||0)>1,sourceArgs=k?'data-k="'+esc(k.id)+'"':'data-id="'+esc(n.id)+'"';
 return '<article class="notebook-note nb-row">'+(noteManage?'<input type="checkbox" aria-label="选择笔记" data-note-check="'+esc(id)+'" '+(noteChecked.has(id)?'checked':'')+'>':'')+'<div class="nb-content"><div class="note-meta"><span class="note-kind">'+esc(k?knowledgeKind(k):n.confirmed?errorCategory(n.category):n.category||'未分类')+'</span>'+(duplicate?'<span class="nb-duplicate">疑似重复 · '+counts.get(duplicateKey(text))+'</span>':'')+'</div><button class="quote-link" data-action="'+(k?'knowledgeOpen':'source')+'" '+sourceArgs+'><span class="'+(!k?'quote-highlight highlight-'+noteColor(n.color):'')+'">'+esc(text)+'</span><span class="source-arrow">↗</span></button>'+
 (hidden?button('nbReveal','显示本条释义','data-id="'+esc(id)+'" class="textbtn"'):'<div class="nb-explanation">'+(!k&&n.title&&n.title!==text?'<strong>'+esc(n.title)+'</strong><br>':'')+'<span>'+esc(k?k.meaning||'':n.rule||'')+'</span></div>'+(k&&n.memo?'<p class="nb-explanation">'+esc(n.memo)+'</p>':'')+((k?k.condition:n.condition)?'<details><summary>适用条件</summary><p>'+esc(k?k.condition:n.condition)+'</p></details>':'')+(nbHidden?button('nbReveal','隐藏本条释义','data-id="'+esc(id)+'" class="textbtn"'):''))+
 '<div class="note-source"><span>'+esc(source)+'</span>'+button(k?'knowledgeOpen':'source','查看来源 ↗',sourceArgs+' class="textbtn"')+'</div></div><div class="nb-organize">'+nbSelect('写作用途',options,n.purpose||'',id)+(suggestion?button('nbApply','建议：'+PURPOSES[suggestion],'data-id="'+esc(id)+'" class="textbtn"'):'')+nbSelect('掌握状态',MASTERY.map(m=>[m,m]),n.mastery||'已收藏',id)+'<small class="muted">'+esc(n.due?'回顾 '+n.due:'尚未安排回顾')+'</small>'+button('nbReview','加入今日回顾','data-id="'+esc(id)+'" '+(k?.deleted?'disabled':''))+'<div class="note-actions">'+(k?button('knowledgeOpen','编辑',sourceArgs):button('editnote','编辑',sourceArgs)+button('confirmError',n.confirmed?'取消错误确认':'标记为错题',sourceArgs)+button('delnote','移除',sourceArgs+' class="textbtn danger"'))+'</div></div></article>'
 }).join('')+'</section>':'<div class="card empty">暂无匹配收藏。'+button('nbReset','清除筛选')+'</div>')+
 (notebookScope==='candidate'&&pending.length?'<details class="card"><summary>AI 候选笔记 · '+pending.reduce((n,e)=>n+e.candidates.filter(k=>!k.state).length,0)+'</summary>'+pending.map(e=>panel(e.review.essay.title,candidateList(e,query))).join('')+'</details>':'');
}

function noteManagement(ns,pages){
 if(!ns.length)return '';
 const controls=button('noteManage',noteManage?'退出管理':'管理笔记','class="textbtn"')+(noteManage?button('noteSelect','全选筛选结果','data-ids="'+esc(JSON.stringify(ns.map(n=>n.id)))+'"')+button('noteClear','清空选择')+button('noteBatchClass','批量分类','class="primary" '+(!noteLive().some(n=>noteChecked.has(n.id))?'disabled':''))+button('nbBatch','批量整理',' '+(!noteChecked.size?'disabled':''))+'<span class="muted">已选 '+noteChecked.size+' 条</span>':'');
 const pageNav=pages>1?'<div class="note-pagination">'+button('notePage','上一页','data-page="'+(notePage-1)+'" '+(notePage===0?'disabled':''))+'<select id="note-jump" aria-label="笔记页码">'+Array.from({length:pages},(_,i)=>'<option value="'+(i+1)+'" '+(i===notePage?'selected':'')+'>第 '+(i+1)+' / '+pages+' 页</option>').join('')+'</select>'+button('notePage','下一页','data-page="'+(notePage+1)+'" '+(notePage===pages-1?'disabled':''))+'</div>':'';
 return '<div class="note-management">'+controls+pageNav+'</div>';
}

function spellingMemo(k){return (state.spellingNotes||[]).find(n=>n.key===k)?.text||''}
function spellingBook(){
 const all=spellingGroups(live()),q=query.toLowerCase().trim(),groups=all.filter(g=>[g.correct,spellingMemo(g.key),...g.sources.flatMap(({essay,record})=>[record.wrong,record.meaning,essay.review.essay.title])].some(x=>String(x||'').toLowerCase().includes(q)));
 return heading('错词本','按正确拼写汇总 · 每次错误均关联原文')+'<div class="spelling-summary"><span><strong>'+all.length+'</strong> 个错词</span><span><strong>'+all.reduce((n,g)=>n+g.sources.length,0)+'</strong> 次错误</span><span><strong>'+new Set(all.flatMap(g=>g.sources.map(s=>s.essay.id))).size+'</strong> 篇文章</span></div><div class="toolbar"><input id="search" placeholder="搜索错词、正确拼写或文章" value="'+esc(query)+'">'+button('search','搜索')+'</div>'+
 (groups.length?'<div class="spelling-grid">'+groups.map(g=>{
 const r=g.sources[0].record,attrs='data-word="'+esc(g.key)+'"';
 const variants=[...new Set(g.sources.map(s=>s.record.wrong))];
 const memo=spellingMemo(g.key);
 const byEssay=new Map();for(const item of g.sources){if(!byEssay.has(item.essay.id))byEssay.set(item.essay.id,[]);byEssay.get(item.essay.id).push(item)}
 return '<article class="card spelling-card"><div class="spelling-head"><h2>'+esc(g.correct)+'</h2><span class="pill">'+g.sources.length+' 次 · '+byEssay.size+' 篇</span></div><div class="spelling-variants">'+variants.map(w=>'<del>'+esc(w)+'</del>').join(' <span> / </span> ')+'</div><p>'+esc(r.meaning)+(r.meaning&&r.reason?' · ':'')+esc(r.reason)+'</p>'+(r.hint?'<p class="muted">'+esc(r.hint)+'</p>':'')+'<div class="spelling-memo"><span class="muted">我的备注</span><p>'+esc(memo||'暂无备注')+'</p>'+button('spellMemo',memo?'编辑备注':'添加备注',attrs)+(memo?button('clearSpellMemo','删除备注',attrs+' class="textbtn danger"'):'')+'</div><details><summary>来源文章 · '+byEssay.size+' 篇</summary>'+[...byEssay.values()].map(items=>'<section class="spelling-source"><strong>'+esc(items[0].essay.review.essay.title)+'</strong><small>'+esc(items[0].essay.review.essay.written_at||'日期未填')+' · '+items.length+' 次</small>'+items.map(({essay,record})=>'<div class="spelling-occurrence"><span>'+esc(record.wrong)+' → '+esc(record.correct)+'</span>'+(record.version?'<small> · '+esc(vn(essay.versions.find(v=>key(v)===record.version)))+'</small>':'')+'<p>'+esc(record.paragraph.slice(Math.max(0,record.paragraphOffset-65),Math.max(0,record.paragraphOffset-65)+180))+'</p><div class="toolbar">'+button('spellSource',record.version&&record.version!=='original'?'定位修改稿':'定位原文','data-e="'+esc(essay.id)+'" data-spell-id="'+esc(record.id)+'"')+button('removeSpell','移除这次记录','data-e="'+esc(essay.id)+'" data-spell-id="'+esc(record.id)+'" class="textbtn danger"')+'</div></div>').join('')+'</section>').join('')+'</details></article>'
 }).join('')+'</div>':'<div class="card empty">'+(all.length?'没有匹配的错词。':'暂无错词。导入 AI 批改 JSON 后，已明确标记的拼写错误会自动汇总。')+'</div>');
}
function showSpell(e,id){
 const x=spellingRecords(e,false,'all').find(r=>r.id===id);if(!x)return;
 showDialog('<div class="spelling-dialog"><div class="muted">拼写错误 · LR</div><h2><del>'+esc(x.wrong)+'</del> <span>→</span> <strong>'+esc(x.correct)+'</strong></h2><p>'+esc(x.meaning)+'</p><p>'+esc(x.reason)+'</p><p class="muted">'+esc(x.hint)+'</p><div class="toolbar">'+button('copySpell','复制正确拼写','data-word="'+esc(x.correct)+'"')+button('openSpellBook','查看错词本')+button('close','关闭')+'</div></div>');
}
let reviewType='all',recallDraft='',recallHint='half';
function review(){let ns=due().filter(n=>(reviewType==='all'||reviewType==='notes'||n.kind===reviewType)&&(reviewPurpose==='all'||(n.purpose||'unclassified')===reviewPurpose)),n=ns.find(x=>x.id===reviewId)||ns[0];reviewId=n?.id;let kinds=[...new Set(noteLive().map(x=>x.kind).filter(Boolean))];return heading('回顾中心','先独立回忆，再核对答案与适用条件。')+'<div class="review-overview"><div><small>到期作文笔记</small><strong>'+due().length+'</strong></div><div><small>到期资料知识</small><strong>'+dueKnowledge().length+'</strong></div><div><small>复习范围</small><strong>'+esc(reviewType==='all'?'全部':reviewType==='library'?'资料库':'作文笔记')+'</strong></div></div>'+'<div class="toolbar"><label for="review-type">专项回顾</label>'+selectBox('review-type',reviewType,['all','library','notes',...kinds],{library:'资料库收藏',notes:'作文笔记',error:'错误',expression:'表达'})+selectBox('review-purpose',reviewPurpose,['all','unclassified',...Object.keys(PURPOSES)],{...PURPOSES,unclassified:'待分类'})+button('nav','知识笔记本','data-page="notes"')+button('nav','学习资料库','data-page="library"')+'</div>'+(['all','library'].includes(reviewType)?knowledgeRecall():'')+(reviewType==='library'?'':'<div class="grid">'+panel('今日回顾 · '+ns.length+' 条',n?'<span class="pill">'+esc(n.category)+'</span><h3>'+esc(n.title)+'</h3><p>'+esc(n.original||'请尝试回忆这个知识点的规则或适用条件。')+'</p><textarea id="recall-draft" placeholder="尝试独立复现…">'+esc(recallDraft)+'</textarea>'+button('reviewReveal',reviewReveal?'隐藏答案':'查看答案')+(reviewReveal?'<p class="notequote">'+esc(n.quote)+'</p><p>'+esc(n.rule)+'</p><div class="toolbar">'+['忘记','不熟练','能回忆'].map(t=>button('rate',t,'data-rate="'+t+'"')).join('')+'</div>':''):'<p class="empty">今日没有到期知识点</p>')+panel('考前速览','<details><summary>展开复习清单</summary>'+(noteLive().filter(x=>x.mastery!=='稳定掌握'&&x.id!==n?.id).map(n=>'<div class="row"><div><strong>'+esc(n.title)+'</strong><p>'+esc(n.rule)+'</p></div></div>').join('')||'<p class="muted">暂无其他待复习笔记</p>')+'</details>')+ '</div>')+button('print','打印 / 保存 PDF')}
function settings(){return heading('设置与备份','数据只存在当前浏览器和设备。请定期备份。')+panel('阅读设置','<label>正文字号 <input id="font" type="range" min="14" max="22" value="'+state.settings.font+'"></label>')+panel('完整数据备份',button('backup','导出 ZIP','class="primary"')+'<label>恢复备份<input id="restore" type="file" multiple accept=".zip"></label><p class="muted">恢复前检查内容；支持合并或备份后替换。</p>')+panel('外部 AI 文件','<a class="button" href="./schema.json?v=1.4.5.1" download>Schema</a> <a class="button" href="./AI-prompt.txt?v=1.4.5.1" download>批改指令</a> <a class="button" href="./iteration-prompt.txt?v=1.4.5.1" download>构思 / 修改稿诊断指令</a> <a class="button" href="./iteration-schema.json?v=1.4.5.1" download>诊断 Schema</a>')}
function showDialog(html){dialog.innerHTML=html;if(!dialog.querySelector('[data-action="close"]'))dialog.insertAdjacentHTML('afterbegin','<div class="dialog-close-row">'+button('close','×','aria-label="关闭弹窗" class="textbtn"')+'</div>');if(!dialog.open)dialog.showModal()}
dialog.addEventListener('cancel',ev=>{if(libraryBusy)ev.preventDefault()});
let backdropDown=false;
dialog.addEventListener('pointerdown',ev=>{backdropDown=ev.target===dialog&&outsideDialog(ev)});
dialog.addEventListener('click',ev=>{if(backdropDown&&ev.target===dialog&&outsideDialog(ev)&&!libraryBusy)dialog.close();backdropDown=false});
function outsideDialog(ev){const r=dialog.getBoundingClientRect();return ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom}

function noteDialog(n={}){
 hideSelectionMenu();let isEdit=!!n.id;
 showDialog('<div class="dialog-head"><h2>'+(isEdit?'编辑高亮 / 笔记':'原文批注')+'</h2>'+button('close','×','aria-label="关闭" class="textbtn"')+'</div><form id="noteform"><blockquote class="selected-quote">'+esc(n.quote||selection?.quote||'')+'</blockquote><label>笔记<textarea autofocus name="rule" placeholder="中文释义、同义替换、句式或审题思路…" rows="4">'+esc(n.rule||'')+'</textarea></label><div class="color-field"><span>高亮颜色</span><div class="radio-colors">'+Object.entries(colors).map(([c,t])=>'<label class="color-option"><input type="radio" name="color" value="'+c+'" '+(noteColor(n.color)===c?'checked':'')+'><i class="highlight-'+c+'"></i>'+t+'</label>').join('')+'</div></div><details class="note-more"><summary>分类与复习设置</summary><label>标题<input name="title" required value="'+esc(n.title||n.quote||selection?.quote||'')+'"></label><label>类型<select name="kind">'+[['expression','优化语料'],['error','个人错题'],['strength','个人优势'],['planning','审题方法']].map(([k,t])=>'<option value="'+k+'" '+(n.kind===k?'selected':'')+'>'+t+'</option>').join('')+'</select></label><label>分类<input name="category" list="note-categories" value="'+esc(n.category||'待整理')+'" required><datalist id="note-categories">'+['待整理','开头改写','概括','引入数值','趋势','比较','结构与分组','地图','流程','语法','拼写',...functionGroups.map(g=>g[1])].map(x=>'<option value="'+esc(x)+'"></option>').join('')+'</datalist></label><label>适用条件<input name="condition" value="'+esc(n.condition||'')+'"></label><label>掌握情况<select name="mastery">'+['已收藏','已理解','能回忆','已应用','稳定掌握'].map(x=>'<option '+(n.mastery===x?'selected':'')+'>'+x+'</option>').join('')+'</select></label></details><div class="toolbar"><button type="submit" class="primary">保存笔记</button>'+button('close','取消')+(isEdit?button('removeHighlight','移除高亮与收藏','data-id="'+esc(n.id)+'" class="danger textbtn"'):'')+'</div></form>');dialog.dataset.edit=n.id||''
}
async function backup(){let s=structuredClone(state),entries=[];for(let e of s.essays)for(let a of allEssayAssets(e)){let name='asset-'+a.id+'.bin';entries.push([name,await a.blob.arrayBuffer()]);delete a.blob;a.file=name}for(let r of s.resources||[]){if(r.blob){let n='resource-'+r.id+'.pdf';entries.push([n,await r.blob.arrayBuffer()]);delete r.blob;r.file=n}}entries.unshift(['manifest.json',JSON.stringify({format:'writing-lab-backup-1',created:new Date().toISOString()})],['database.json',JSON.stringify(s)]);let total=entries.reduce((n,[,v])=>n+(typeof v==='string'?new TextEncoder().encode(v).length:v.byteLength),0);if(entries.length>199||total>45*1024*1024){let parts=await makeBackupParts(entries,uid());for(let i=0;i<parts.length;i++)dl(parts[i],'Writing_Lab_backup_'+today()+'_part_'+(i+1)+'_of_'+parts.length+'.zip');toast('已生成 '+parts.length+' 卷备份；恢复时必须同时选择全部 ZIP');return}let blob=zip(entries);dl(blob,'Writing_Lab_backup_'+today()+'.zip');toast('已生成 ZIP 备份')}
async function restore(fs){let z=await readBackupParts(fs),decode=n=>JSON.parse(new TextDecoder().decode(z.get(n)));if(decode('manifest.json').format!=='writing-lab-backup-1')throw Error('不是 Writing Lab 备份');let s=decode('database.json');if(s.format!==empty().format||!Array.isArray(s.essays)||!Array.isArray(s.notes)||!s.settings||!Number.isInteger(s.settings.font)||s.settings.font<14||s.settings.font>22||!Array.isArray(s.settings.intervals)||s.settings.intervals.length!==3||!s.settings.intervals.every(n=>Number.isInteger(n)&&n>0&&n<=365))throw Error('备份结构错误');for(let e of s.essays){validate(schema,e.review,'$',true);semantic(e.review);if(!Array.isArray(e.versions)||!Array.isArray(e.assets)||!/^[a-f0-9-]{36}$/.test(e.id)||!e.versions.every(v=>/^[a-f0-9-]{36}$/.test(v.localId))||!Array.isArray(e.candidates)||!e.candidates.every(k=>/^[a-f0-9-]{36}$/.test(k.localId))||!Array.isArray(e.data)||!Array.isArray(e.goals)||!e.decisions)throw Error('档案格式错误');validateIterationBackup(e);for(let a of allEssayAssets(e)){if(!/^[a-f0-9-]{36}$/.test(a.id))throw Error('图片 ID 无效');let b=z.get(a.file);if(!b)throw Error('备份缺少图片');a.blob=(await imageAsset(a.name,b)).blob;delete a.file}}normalizeWorkspace(s);validateKnowledgeWorkspace(s);for(let r of s.resources){if(r.file){let b=z.get(r.file);if(!b||new TextDecoder().decode(b.slice(0,5))!=='%PDF-')throw Error('备份资料缺失或无效');if(/^[a-f0-9]{64}$/i.test(r.hash||'')){const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');if(hash!==r.hash.toLowerCase())throw Error('备份 PDF SHA-256 不匹配：'+r.name)}r.blob=new Blob([b],{type:'application/pdf'});delete r.file}}if(!s.notes.every(n=>/^[a-f0-9-]{36}$/.test(n.id)&&/^[a-f0-9-]{36}$/.test(n.essayId)))throw Error('笔记ID无效');restoreDraft=s;showDialog('<h2>恢复预览</h2><p>'+s.essays.length+' 篇作文 · '+s.notes.length+' 条笔记</p>'+button('restoreMerge','合并（保留已有记录）','class="primary"')+button('restoreReplace','先备份当前数据并替换')+button('close','取消'))}
async function persistRender(){await save();render()}
document.addEventListener('submit',async ev=>{ev.preventDefault();try{let f=ev.target,d=Object.fromEntries(new FormData(f));if(f.id==='rl-data-form'){const out=calculateData(d.a,d.b,d.mode);$('#rl-calculated').textContent='差值 '+out.difference+' '+out.unit+'；相对变化 '+(out.relative==null?'未定义':out.relative+'%')+'；倍数 '+(out.ratio==null?'未定义':out.ratio);return}
if(f.id==='rl-template-form'){const k=state.knowledge.find(x=>x.id===f.dataset.k),generated=fillTemplate(k,d);$('#rl-generated').value=generated;recordUsage(state,k.id,'generate',generated);await save();return}
if(f.id==='rl-apply-form'){const next=structuredClone(state),k=next.knowledge.find(x=>x.id===f.dataset.k),e=next.essays.find(x=>x.id===d.essayId&&!x.trash);if(!k||!isUsable(k)||!e||!PLAN_ROLES.includes(d.part)||!d.text.trim()||/\{\{.+?\}\}/.test(d.text))throw Error('选择作文、段落，并填完所有变量');const draft=structuredClone(draftOf(e));draft.parts??={};draft.parts[d.part]=[draft.parts[d.part],d.text.trim()].filter(Boolean).join('\n');if(planText(draft).length>30000)throw Error('构思超过长度限制');e.planDraft=draft;recordUsage(next,k.id,'apply_plan',d.text.trim(),{essayId:e.id,part:d.part});if(await save(next)){state=next;showDialog('<h2>已添加至构思草稿</h2><p>历史原文不变。</p>'+button('rlOpenDraft','打开构思','data-id="'+esc(e.id)+'" class="primary"')+button('close','继续查语料'));render()}return}
if(f.id==='rl-edit-form'){const next=structuredClone(state),k=next.knowledge.find(x=>x.id===f.dataset.k);if(!k)throw Error('知识不存在');const split=v=>String(v||'').split(/[,，]/).map(x=>x.trim()).filter(Boolean);k.legacySnapshot??={text:k.text,meaning:k.meaning,condition:k.condition,kind:k.kind};Object.assign(k,{title:d.title,text:d.text,meaning:d.meaning,condition:d.condition,kind:d.kind,forms:split(d.forms),logic:split(d.logic),parts:split(d.parts),functions:split(d.functions)});if(qualityFlags(k).length)throw Error(qualityFlags(k).join('；'));if(k.classification){k.classification={...k.classification,forms:k.forms,logic:k.logic,paragraphs:k.parts,scope:{...k.classification.scope,forms:k.forms.length?'specific':'unknown',logic:k.logic.length?'specific':'unknown',paragraphs:k.parts.length?'specific':'unknown'}}}k.reviewStatus='approved';if(await save(next)){state=next;dialog.close();libSelected=null;render();toast('已确认语料')}return}
if(f.id==='nb-batch-form'){let selected=notebookRows().filter(x=>noteChecked.has(x.id));for(const x of selected){if(d.purpose==='suggest'){let p=suggestPurpose(x.r,x.k||{});if(!x.r.purpose&&p)x.r.purpose=p}else if(d.purpose)x.r.purpose=d.purpose;if(d.mastery)setMastery(x.r,d.mastery,today())}dialog.close();noteChecked.clear();await persistRender()}else if(f.id==='note-batch-form'){if(!d.category.trim())throw Error('请填写分类');for(const n of noteLive().filter(n=>noteChecked.has(n.id))){n.kind=d.kind;n.category=d.category.trim()}noteChecked.clear();noteManage=false;dialog.close();await persistRender()}else if(f.id==='personal-version-form'){await submitPersonalVersion(f,d)}else if(f.id==='pair-picker-form'){const e=active();const vs=versionsOf(e);if(d.left===d.right||!vs.some(v=>key(v)===d.left)||!vs.some(v=>key(v)===d.right))throw Error('请选择两个不同版本');e.comparePair=[d.left,d.right];dialog.close();await persistRender()}else if(f.id==='plan-link-form'){const e=active(),v=versionsOf(e).find(v=>key(v)===f.dataset.version);if(!v||v!==originals(e)&&v.kind!=='personal')throw Error('版本不存在');const ref=validatePlanRef(state,e,d.plan);if(v===originals(e))e.originalPlanRef=ref;else{v.planRef=ref;if(d.title?.trim())v.title=d.title.trim().slice(0,100);for(const [i,p] of v.paragraphs.entries()){const role=d['role-'+i];if([...PLAN_ROLES,'other'].includes(role))p.role=role}}dialog.close();await persistRender()}else if(f.id==='plan-compare-form'){await showPlanComparison(f,d)}else if(f.id==='rewriteform'){
 let e=active();if(!e||!d.original.trim()||!d.title.trim())throw Error('请填写标题与独立原文');
 let q=e.review.question,r=manual(d.title.trim(),d.original,'','','','',q.prompt,d.date);
 r.question=structuredClone(q);validate(schema,r);semantic(r);
 const record=makeRecord(r,e.assets.map(a=>({...a,id:uid()})));record.rewriteOf=e.rewriteOf||e.id;if(d.plan)record.originalPlanRef=validatePlanRef(state,e,d.plan);
 const next=structuredClone(state);next.essays.push(record);next.last=record.id;
 if(await save(next)){state=next;dialog.close();detail(record.id)}
 }else if(f.id==='metaform'){let e=live().find(x=>x.id===dialog.dataset.essay),r=e.review;let copy=structuredClone(r);copy.essay.title=d.title.trim();copy.essay.written_at=d.date||null;if(d.form!==(primaryForm(e)==='unknown'?'':primaryForm(e)))copy.question.forms=d.form?[d.form]:[];if(d.logic!==(r.question.logic[0]||''))copy.question.logic=d.logic?[d.logic]:[];copy.essay.practice_type=d.practice;validate(schema,copy);e.review=copy;dialog.close();await persistRender()}else if(f.id==='knowledgeform'){let copy=structuredClone(state);mergeCorpus(copy,parseCorpus({format:'writing-lab-corpus-1',items:[{...d,id:uid()}]}),null,uid);if(await save(copy)){state=copy;dialog.close();render()}}else if(f.id==='workKnowledgeMemo'){let l=state.knowledgeLinks.find(x=>x.knowledgeId===f.dataset.k&&x.saved);if(!l)throw Error('请先收藏');l.memo=d.memo;if(l.mastery!==d.mastery)setMastery(l,d.mastery,today());await save();toast('知识笔记已保存');if(tab==='knowledge')refreshKnowledgeWorkspace();else renderKnowledgeDrawer()}else if(f.id==='knowledgeMemo'){let l=state.knowledgeLinks.find(x=>x.knowledgeId===dialog.dataset.knowledge);if(!l)throw Error('请先收藏');l.memo=d.memo;if(l.mastery!==d.mastery)setMastery(l,d.mastery,today());dialog.close();await persistRender()}else if(f.id==='editgoalsform'){let e=active();e.goals=d.goals.split(/\n/).map(t=>t.trim()).filter(Boolean).map(t=>e.goals.find(g=>g.t===t)||{t,done:false});dialog.close();await persistRender()}else if(f.id==='manual'){let r=manual(d.title,d.original,d.v65,d.v7,d.form,d.logic,d.prompt,d.date);validate(schema,r);importDraft={r,assets:files,warnings:semantic(r)};files=[];$('#preview').innerHTML=previewHtml()}else if(f.id==='noteform'){let id=dialog.dataset.edit,n=annotationLive().find(x=>x.id===id);if(n)Object.assign(n,d,{highlightOnly:false});else{n=selectionRecord(d.color);Object.assign(n,d);if(!state.notes.some(x=>x.id===n.id))state.notes.push(n)}n.color=noteColor(n.color);n.highlightOnly=false;showNotes=true;dialog.close();selection=null;getSelection()?.removeAllRanges();await persistRender();toast('笔记已保存并收藏')}else if(f.id==='appendform'){let e=active(),v=manual(e.review.essay.title,e.review.original.text,d.band==='6.5'?d.text:'',d.band==='7'?d.text:'','','','','').revisions[0];e.versions.push({...v,localId:uid()});delete e.comparePair;dialog.close();pair=d.band==='6.5'?'o65':'o7';await persistRender()}else if(f.id==='goalform'){active().goals.push({t:d.t,done:false});dialog.close();await persistRender()}}catch(e){toast(e.message)}});
document.addEventListener('click',ev=>{for(const m of document.querySelectorAll('.actions-menu[open],.display-menu[open]')){if(!m.contains(ev.target)||m.matches('.actions-menu')&&ev.target.closest('button')){m.open=false;if(m.matches('.display-menu'))displayOpen=false}}if(ev.target.closest('.display-menu summary'))displayOpen=!ev.target.closest('.display-menu').open;});
document.addEventListener('keydown',ev=>{if(ev.key==='Escape'){if(drawerState&&!dialog.open)closeKnowledgePanel();for(const m of document.querySelectorAll('.actions-menu[open],.display-menu[open]')){m.open=false;displayOpen=false;m.querySelector('summary')?.focus();}}});
document.addEventListener('click',async ev=>{let el=ev.target.closest('[data-action]');if(!el||el.tagName==='INPUT'||el.tagName==='SELECT'||el.tagName==='TEXTAREA')return;let a=el.dataset.action,d=el.dataset,e=active();try{switch(a){case'nav':if(d.page==='archive')resetArchive(d.pending==='true');go(d.page,d.pending==='true');break;
case'personalVersion':personalVersionDialog(e,d.plan||'');break;
case'pairPicker':pairPickerDialog(e);break;
case'swapPair':if(e.comparePair){e.comparePair.reverse();await persistRender()}break;
case'defaultPair':delete e.comparePair;pair=latest(e,7)?'o7':'o65';sourceVersion=null;await persistRender();break;
case'planLink':planLinkDialog(e,d.version);break;
case'planSave':await submitPlan(e);break;
case'planCopy':await copyPlanToDraft(e,d.id);break;
case'planZoom':{const previous=dialog.open?dialog.innerHTML:null;planZoomReturn=previous;const a=allEssayAssets(e).find(a=>a.id===d.id&&!a.removedAt);if(!a)throw Error('截图不存在');showDialog('<div class="dialog-head"><h2>构思截图</h2>'+(previous?button('planZoomBack','返回对照'):button('close','关闭'))+'</div><img class="zoom-image" src="'+objUrl(a.blob)+'" alt="'+esc(a.name)+'">');break}
case'planZoomBack':if(planZoomReturn){showDialog(planZoomReturn);planZoomReturn=null}break;
case'planRemoveSavedImage':await setSavedPlanImageRemoved(e,d.plan,d.id,true);break;
case'planRestoreSavedImage':await setSavedPlanImageRemoved(e,d.plan,d.id,false);break;
case'planRemoveDraftImage':{const draft=ensurePlanDraft(e);draft.assets=draft.assets.filter(a=>a.id!==d.id);await persistRender();break}
case'planCompare':planCompareDialog(e,d.id);break;
case'iterationBack':{const o=iterationOrigin;iterationOrigin=null;if(o&&live().some(x=>x.id===o.id)){detail(o.id,o.tab);if(o.tab==='question'&&o.plan){const h=$('#plan-history');if(h)h.open=true;const row=document.getElementById('plan-'+o.plan);if(row){row.open=true;requestAnimationFrame(()=>row.scrollIntoView({block:'center'}))}}else requestAnimationFrame(()=>window.scrollTo(0,o.scroll));}break}
case'planOpen':{iterationOrigin={id:e.id,tab,scroll:scrollY};let owner=live().find(x=>x.id===d.owner&&sameQuestion(x,e));if(!owner)throw Error('来源作文不存在');detail(owner.id,'question');requestAnimationFrame(()=>{const details=document.getElementById('plan-history');if(details)details.open=true;const target=document.getElementById('plan-'+d.id);if(target){target.open=true;target.scrollIntoView({block:'center'})}});break}
case'versionOpen':{iterationOrigin={id:e.id,tab,scroll:scrollY,plan:el.closest('.plan-record')?.id.slice(5)};let owner=live().find(x=>x.id===d.owner);if(!owner)throw Error('来源作文不存在');if(owner!==e)detail(owner.id,'compare');ensurePairFor(owner,versionsOf(owner).find(v=>key(v)===d.version));tab='compare';owner.position=tab;await persistRender();break}
case'versionDone':{let v=e.versions.find(v=>key(v)===d.version&&v.kind==='personal');if(v){v.status=v.status==='done'?'pending':'done';await persistRender()}break}
case'iterationExport':await exportIterationContext(e,d.type,d.target);break;
case'iterationImport':iterationImportDialog(e,d.type,d.target);break;
case'iterationCommit':await commitIterationReview(e);break;
case'highlightOnly':{const n=selectionRecord();n.highlightOnly=!state.notes.some(x=>x.id===n.id&&!x.highlightOnly);if(!state.notes.some(x=>x.id===n.id))state.notes.push(n);showNotes=true;selection=null;getSelection()?.removeAllRanges();await persistRender();toast('已高亮，不新增收藏');break}
case'manualLink':manualLinkDialog();break;
case'manualLinkPick':await manualLinkPick(d.k);break;
case'rejectMatch':{e.rejectedKnowledge=[...new Set([...(e.rejectedKnowledge||[]),d.matchKey])];workSelected=null;closeKnowledgePanel();await persistRender();toast('已隐藏这处关联');break}
case'resetRejected':if(confirm('恢复本篇已隐藏的知识关联？')){e.rejectedKnowledge=[];await persistRender()}break;
case'nbReset':nbPurpose=nbMastery=noteFilter='all';nbDuplicates=false;query='';notePage=0;noteChecked.clear();render();break;
case'nbDuplicates':nbDuplicates=!nbDuplicates;notePage=0;noteChecked.clear();render();break;
case'nbHide':nbHidden=!nbHidden;nbReveal.clear();render();break;
case'nbReveal':nbReveal.has(d.id)?nbReveal.delete(d.id):nbReveal.add(d.id);render();break;
case'nbApply':{const x=notebookRows().find(x=>x.id===d.id),p=x&&suggestPurpose(x.r,x.k||{});if(p&&!x.r.purpose){x.r.purpose=p;await persistRender()}break}
case'nbBatch':showDialog('<h2>批量整理</h2><p>选中 '+noteChecked.size+' 条；保留原分类、原文及来源。</p><form id="nb-batch-form"><label>写作用途<select name="purpose"><option value="">保持不变</option><option value="suggest">仅对未分类应用明确规则建议</option>'+Object.entries(PURPOSES).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select></label><label>掌握状态<select name="mastery"><option value="">保持不变</option>'+MASTERY.map(v=>'<option>'+v+'</option>').join('')+'</select></label><button class="primary">确认整理</button>'+button('close','取消')+'</form>');break;
case'nbReview':{const x=notebookRows().find(x=>x.id===d.id);if(!x||x.k?.deleted)break;x.r.due=today();reviewType=x.k?'library':'notes';reviewPurpose='all';reviewId=x.k?null:x.r.id;knowledgeReviewId=x.k?x.r.id:null;reviewReveal=knowledgeReveal=false;recallDraft=knowledgeDraft='';if(await save())go('review');break}
case'noteManage':noteManage=!noteManage;noteChecked.clear();render();break;
case'noteSelect':for(const id of JSON.parse(el.dataset.ids))noteChecked.add(id);render();break;
case'noteClear':noteChecked.clear();render();break;
case'notePage':notePage=Math.max(0,Number(d.page));render();break;
case'noteBatchClass':if(!noteLive().some(n=>noteChecked.has(n.id)))throw Error('请先选择笔记');showDialog('<h2>批量分类</h2><form id="note-batch-form"><label>笔记类别<select name="kind"><option value="expression">优化语料</option><option value="error">个人错题</option><option value="strength">个人优势</option><option value="planning">审题方法</option></select></label><label>具体分类<input name="category" maxlength="100" required placeholder="例如：趋势与变化"></label><button class="primary">应用到 '+noteLive().filter(n=>noteChecked.has(n.id)).length+' 条笔记</button>'+button('close','取消')+'</form>');break;
case'archiveReset':resetArchive();go('archive');break;

case'editmeta':metadataDialog(d.id||selected);break;
case'contextLibrary':rlView='search';rlFeature=rlSource=rlMastery=rlSubtype='all';libraryContext={id:e.id,tab,scroll:scrollY};libLogic=e.review.question.logic[0]||'all';libForm=primaryForm(e)==='unknown'?'all':primaryForm(e);libQuery='';libPart=libKind=libSaved=libPriority=libFunction='all';libSelected=null;libPage=0;go('library');break;
case'backToEssay':{let context=libraryContext;libraryContext=null;if(context){detail(context.id,context.tab);requestAnimationFrame(()=>window.scrollTo(0,context.scroll||0))}break}
case'syncScroll':state.settings.syncScroll=state.settings.syncScroll===false;await persistRender();break;
case'jumpEvidence':jumpToEvidence(e,d.version,+d.start,+d.end);break;
case'toggleKnowledge':closeKnowledgePanel();showKnowledge=!showKnowledge;rememberView();render();await save();break;
case'knowledgeVersion':knowledgeVersion=d.version;render();break;
case'knowledgeEvidence':{rememberOrigin();let ee=live().find(x=>x.id===d.id);if(!ee)break;if(dialog.open)dialog.close();if(page==='detail'&&tab==='knowledge'&&selected===ee.id){ee.knowledgeReviewVersion=d.version;workSelected={version:d.version,start:+d.start,end:+d.end,id:d.k||workSelected?.id||null};render();requestAnimationFrame(()=>locateKnowledgeRange(d.version,+d.start,+d.end));save();break}showKnowledge=true;if(page!=='detail'||selected!==ee.id)detail(ee.id,'compare');showKnowledge=true;rememberView();knowledgeVersion=d.version;jumpToEvidence(ee,d.version,+d.start,+d.end);break}
case'libSelectAll':{for(let k of libraryResults())libChecked.add(k.id);render();break}
case'libClearAll':libChecked.clear();render();break;
case'compareRewrite':{let other=live().find(x=>x.id===d.id);if(!other||!e||other.id===e.id||(other.rewriteOf||other.id)!==(e.rewriteOf||e.id))throw Error('关联作文不存在');let [a,b]=diff(e.review.original.text,other.review.original.text);const pane=(x,t)=>'<section><h3>'+esc(x.review.essay.title)+'</h3><p class="muted">'+esc(x.review.essay.written_at||'未填写日期')+' · '+wordCount(x.review.original.text)+' 词'+(originalBand(x)===null?' · 未评分':' · AI 估分 '+originalBand(x))+'</p><div class="essaytext">'+t.map(([v,k])=>'<span class="'+(k?'diff-'+k:'')+'">'+esc(v)+'</span>').join('')+'</div></section>';showDialog('<div class="dialog-head"><h2>同题独立原文对比</h2>'+button('close','关闭')+'</div><p class="muted">两次独立写作的文字差异，仅供复盘，不代表优劣或实际 IELTS 提分。</p><div class="grid rewrite-comparison">'+pane(e,a)+pane(other,b)+'</div>');break}
case'rewrite':showDialog('<h2>同题独立重写</h2><p class="muted">新建独立原文，保留题目与原始题图。不会修改已有档案，也不继承旧评分。</p><form id="rewriteform"><label>标题<input name="title" required value="'+esc(e.review.essay.title+' · 重写')+'"></label><label>日期<input type="date" name="date" value="'+today()+'"></label><label>独立写作全文<textarea name="original" rows="10" required maxlength="30000"></textarea></label>'+planLinkSelect(e,'')+'<div class="toolbar"><button class="primary">保存独立重写</button>'+button('close','取消')+'</div></form>');break;case'focusMode':focusMode=!focusMode;render();break;
case'scoreToggle':state.settings.showScores=!state.settings.showScores;await persistRender();break;
case'statsCell':archiveState='all';archiveQuery='';archiveForm=d.form;archiveNature=d.nature;archiveLimit=statsEssays().map(e=>e.id);go('archive');break;
case'rlView':{rlView=d.view;rlFeature=rlSubtype='all';libSaved=rlView==='saved'?'yes':'all';libSelected=null;libPage=0;libMobileDetail=false;libQuery='';libForm=libLogic=libPart=libKind=libPriority=libFunction=rlSource=rlMastery='all';render();break}
case'rlGuide':{rlView='search';libLogic=d.logic;libForm=d.form;libPart=libKind=libPriority=libFunction=libSaved=rlFeature=rlSource=rlMastery='all';rlSubtype=d.subtype||'all';libQuery='';libPage=0;libSelected=null;render();break}
case'rlFeature':{rlView='data';rlFeature=d.feature;libFunction='all';libSelected=null;libPage=0;libMobileDetail=false;render();requestAnimationFrame(()=>document.querySelector('.library-list')?.scrollIntoView({block:'start'}));break}
case'rlClearSubtype':rlSubtype='all';libPage=0;render();break;
case'rlTheme':{state.settings.libraryTheme=state.settings.libraryTheme==='dark'?'light':'dark';await persistRender();break}
case'rlCopy':{const k=state.knowledge.find(k=>k.id===d.k);if(!k)break;await navigator.clipboard.writeText($('#rl-generated')?.value||k.text);recordUsage(state,k.id,'copy',$('#rl-generated')?.value||k.text);await save();toast('已复制英文语料');break}
case'rlCloseDetail':libSelected=null;libMobileDetail=false;render();break;
case'rlApprove':{const next=structuredClone(state),k=next.knowledge.find(x=>x.id===d.k);if(!k||qualityFlags(k).length)throw Error('请先拆分或编辑异常语料');k.reviewStatus='approved';if(await save(next)){state=next;libSelected=null;render();toast('已确认语料')}break}
case'rlEdit':{const k=state.knowledge.find(x=>x.id===d.k);if(!k)break;showDialog('<h2>整理知识</h2><form id="rl-edit-form" data-k="'+esc(k.id)+'"><label>标题<input name="title" required value="'+esc(k.title)+'"></label><label>英文<textarea name="text" required rows="4">'+esc(k.text)+'</textarea></label><label>中文<textarea name="meaning">'+esc(k.meaning)+'</textarea></label><label>适用条件<textarea name="condition">'+esc(k.condition)+'</textarea></label><label>图表形式（逗号分隔 line,bar,pie,table,process,map,mixed）<input name="forms" value="'+esc(k.forms.join(','))+'"></label><label>逻辑（dynamic,static,mixed,process,spatial）<input name="logic" value="'+esc(k.logic.join(','))+'"></label><label>段落（intro,overview,body1,body2,body）<input name="parts" value="'+esc(k.parts.join(','))+'"></label><label>具体功能（中文标签，逗号分隔）<input name="functions" value="'+esc((k.functions||[]).join(','))+'"></label><label>类型<input name="kind" value="'+esc(k.kind)+'"></label><button class="primary">保存并确认</button></form>');break}
case'rlImportCancel':rlAbort?.abort();rlDraft=null;dialog.close();break;
case'rlImportApply':await commitResourceImport();break;
case'rlImportPage':{if(rlDraft){rlDraft.approve=$('#rl-import-approve')?.checked;rlDraft.backup=$('#rl-backup-confirm')?.checked;rlDraft.page=Math.max(0,Math.min(Math.ceil(rlDraft.items.length/24)-1,(rlDraft.page||0)+Number(d.step)));showResourceImport()}break}
case'rlHistory':{showDialog('<h2>导入历史</h2><p>回退保留原始 PDF、收藏、学习记录及作文原文；已有后续编辑时禁止自动覆盖。</p>'+[...state.importBatches].reverse().map(b=>'<article class="rl-history-row"><strong>'+esc(b.created||'')+'</strong><p>新增 '+esc(b.added)+' · 合并 '+esc(b.merged)+(b.rolledBack?' · 已回退':'')+'</p>'+(!b.rolledBack&&b.changes?button('rlRollback','回退批次','data-id="'+esc(b.id)+'" class="danger"'):'')+'</article>').join('')+button('close','关闭'));break}
case'rlRollback':{if(!confirm('回退此批次？新增知识将归档，所有收藏仍保留。'))break;const next=structuredClone(state);rollbackBatch(next,d.id);if(await save(next)){state=next;dialog.close();render();toast('批次已安全回退')}break}
case'rlApplyPlan':{const k=state.knowledge.find(x=>x.id===d.k);if(!k||!isUsable(k))break;const es=live();if(!es.length){toast('先导入一篇作文，才可应用到构思草稿');break}showDialog('<h2>应用到构思草稿</h2><p>只追加到指定段落的个人构思，不会改动作文原文。</p><form id="rl-apply-form" data-k="'+esc(k.id)+'"><label>作文<select name="essayId">'+es.map(e=>'<option value="'+esc(e.id)+'" '+(e.id===libraryContext?.id?'selected':'')+'>'+esc(e.review.essay.title)+'</option>').join('')+'</select></label><label>段落<select name="part">'+PLAN_ROLES.map(p=>'<option value="'+p+'">'+PLAN_LABELS[p]+'</option>').join('')+'</select></label><label>应用文字<textarea name="text" required rows="5">'+esc($('#rl-generated')?.value||k.text)+'</textarea></label><button class="primary">追加到个人构思</button></form>');break}
case'rlOpenDraft':{if(state.essays.some(e=>e.id===d.id&&!e.trash)){dialog.close();rememberOrigin();detail(d.id,'question')}break}

case'libSearch':libQuery=$('#lib-search').value;libPage=0;render();break;
case'libPage':jumpLibraryPage(libPage+Number(d.step));break;
case'libReset':rlFeature=rlSource=rlMastery=rlSubtype='all';libQuery='';libForm=libLogic=libPart=libKind=libSaved=libPriority=libFunction='all';libSelected=null;libPage=0;render();break;
case'libSelect':libSelected=d.k;libMobileDetail=window.innerWidth<=900;render();if(window.innerWidth<=900)document.getElementById('library-detail')?.scrollIntoView({block:'start'});else document.querySelector('.knowledge-row.selected')?.focus({preventScroll:true});break;
case'libBack':libMobileDetail=false;render();break;
case'libSidebar':libSidebar=!libSidebar;render();break;
case'libCategory':libKind=d.kind||'all';libPriority=d.priority||'all';libSaved=d.saved||'all';libSelected=null;libPage=0;libMobileDetail=false;render();break;
case'knowledgeOpen':if(page==='detail'&&['compare','knowledge'].includes(tab))openKnowledgeId(d.k,d.version,d.start,d.end);else knowledgeDialog(d.k);break;
case'workVersion':{closeKnowledgePanel();workSelected=null;workFilter='all';workPart='all';e.knowledgeReviewVersion=d.version;render();await save();break}
case'workPick':case'workTrace':{const m=essayMatches(e).find(x=>matchKey(x)===d.match);if(m){if(tab==='knowledge'&&currentWorkVersion(e)&&key(currentWorkVersion(e))!==m.version){e.knowledgeReviewVersion=m.version;workSelected={version:m.version,start:m.start,end:m.end,id:m.knowledgeId,match:matchKey(m)};render();requestAnimationFrame(()=>locateKnowledgeRange(m.version,m.start,m.end));save()}else if(tab==='compare'&&![...document.querySelectorAll('.essaytext[data-version]')].some(x=>x.dataset.version===m.version)){jumpToEvidence(e,m.version,m.start,m.end);chooseKnowledgeMatch(m)}else chooseKnowledgeMatch(m)}break}
case'workLocate':{const s=tab==='knowledge'?workSelected:drawerState;if(s?.version)locateKnowledgeRange(s.version,s.start,s.end,true);break}
case'workClear':workSelected=null;clearKnowledgeFocus();refreshKnowledgeWorkspace();break;
case'knowledgePanelClose':closeKnowledgePanel();break;
case'knowledgeSave':{let k=state.knowledge.find(x=>x.id===d.k);let l=state.knowledgeLinks.find(x=>x.knowledgeId===k.id);if(!l){l={id:uid(),knowledgeId:k.id,saved:true,mastery:'已收藏',memo:'',due:today()};state.knowledgeLinks.push(l)}else l.saved=!l.saved;await save();if(dialog.open)dialog.close();if(page==='detail'&&tab==='knowledge')refreshKnowledgeWorkspace();else if(drawerState)renderKnowledgeDrawer();else render();break}
case'pdfView':{let r=state.resources.find(x=>x.id===d.id);if(!r?.blob)throw Error('本地 PDF 不存在，请导入原始文件');const u=URL.createObjectURL(r.blob);window.open(u+'#page='+Math.max(1,Number(d.page)||1),'_blank','noopener,noreferrer');setTimeout(()=>URL.revokeObjectURL(u),600000);break}
case'pdfDownload':{let r=state.resources.find(x=>x.id===d.id);if(r?.blob)dl(r.blob,r.name);break}
case'knowledgeRemove':libraryDeleteConfirm([d.k],'单条知识');break;
case'libManage':libraryManageDialog();break;
case'libBatch':libBatch=!libBatch;libChecked.clear();render();break;
case'libSelectPage':{let ids=libraryResults().slice(libPage*24,(libPage+1)*24).map(k=>k.id),all=ids.every(id=>libChecked.has(id));for(let id of ids)all?libChecked.delete(id):libChecked.add(id);render();break}
case'libDeleteBatch':libraryDeleteConfirm([...libChecked],'选中的知识');break;
case'libDeleteAll':libraryDeleteConfirm(state.knowledge.filter(k=>!k.deleted).map(k=>k.id),'全部知识',true);break;
case'libDeleteCategory':{let kind=dialog.querySelector('#delete-category').value;libraryDeleteConfirm(state.knowledge.filter(k=>!k.deleted&&knowledgeKind(k)===kind).map(k=>k.id),'分类：'+kind);break}
case'libDeleteSource':{let value=dialog.querySelector('#delete-source').value;let entries=librarySources();let entry=entries.find(x=>x.key===value);if(entry)libraryDeleteConfirm(entry.ids,'来源：'+entry.label);break}
case'libDeleteNext':libraryDeleteSecond();break;
case'libDeleteCommit':await commitLibraryDelete();break;
case'libTrash':libraryTrashDialog();break;
case'libRestoreOne':await libraryRestore([d.k]);break;
case'libRestoreAll':await libraryRestore(state.knowledge.filter(k=>k.deleted).map(k=>k.id));break;
case'rlExport2':{const output=exportCorpus2(state,libraryResults(),uid());dl(new Blob([JSON.stringify(output,null,2)],{type:'application/json'}),'corpus-v2.json');break}
case'exportCorpus':{let e=page==='detail'?active():libraryContext?live().find(x=>x.id===libraryContext.id):null,ks=page==='detail'&&e?candidates(state,e):page==='library'?libraryResults():state.knowledge.filter(k=>!k.deleted);dl(new Blob([JSON.stringify({format:'writing-lab-corpus-context-1',essay_id:e?.id,items:ks.map(k=>({id:k.id,externalId:k.externalId,title:k.title||k.text,text:k.text,condition:k.condition||"",meaning:k.meaning||"",kind:knowledgeKind(k),forms:k.forms||[],logic:k.logic||[],parts:k.parts||[],priority:k.priority||"",examples:k.examples||[],keywords:k.keywords||[],sources:k.sources.map(({title,file,page})=>({title,file,page})),functions:k.functions||[],function_groups:[...new Set((k.functions||[]).map(functionGroup))].map(id=>functionGroups.find(g=>g[0]===id)?.[1]||'其他功能'),match_phrases:k.match_phrases||[]}))},null,2)],{type:'application/json'}),'corpus-context.json');break}
case'corpusAdopt':{let m=corpusMatches(e)[+d.i];if(m?.version!=='original'||!m.location||!m.known||m.status==='correct_use'||!m.replacement)throw Error('引用无法定位或不适合采纳');let p={...m.location,quote:m.quote,replacement:m.replacement,knowledgeId:m.knowledge_id};let old=e.corpusPatches||[];if(old.some(x=>x.start===p.start&&x.end===p.end&&x.replacement===p.replacement))throw Error('该改写已经采纳');compose(e.review.original.text,[...old,p]);let next=structuredClone(state);next.essays.find(x=>x.id===e.id).corpusPatches=[...old,p];if(await save(next)){state=next;render()}break}
case'corpusUndo':{let next=structuredClone(state);next.essays.find(x=>x.id===e.id).corpusPatches=(e.corpusPatches||[]).filter((_,i)=>i!==+d.i);if(await save(next)){state=next;render()}break}
case'corpusConfirm':{let m=corpusMatches(e)[+d.i];if(m?.version!=='original'||!m.location||m.status!=='correct_use'||!m.known)throw Error('无法确认该引用');let next=structuredClone(state),record=next.essays.find(x=>x.id===e.id);record.corpusConfirmed??=[];if(!record.corpusConfirmed.includes(m.knowledge_id))record.corpusConfirmed.push(m.knowledge_id);else record.corpusConfirmed=record.corpusConfirmed.filter(id=>id!==m.knowledge_id);if(await save(next)){state=next;render()}break}
case'editgoals':showDialog('<h2>编辑下次目标</h2><form id="editgoalsform"><textarea name="goals" rows="5">'+esc(e.goals.map(g=>g.t).join('\n'))+'</textarea><button class="primary">保存</button></form>');break;
case'knowledgeManual':showDialog('<div class="dialog-head"><h2>添加知识</h2>'+button('close','×','aria-label="关闭弹窗" class="textbtn"')+'</div><form id="knowledgeform"><label>标题<input name="title" required></label><label>语料<textarea name="text" required></textarea></label><label>中文解释<textarea name="meaning"></textarea></label><label>适用条件<textarea name="condition"></textarea></label><label>来源<input name="source"></label><div class="toolbar"><button class="primary">保存</button>'+button('close','取消')+'</div></form>');break;
case'knowledgeReveal':knowledgeReveal=!knowledgeReveal;render();break;case'knowledgeRate':{knowledgeDraft='';knowledgeReveal=false;let l=state.knowledgeLinks.find(x=>x.id===d.id);l.mastery=d.rate==='能回忆'?'能回忆':d.rate==='不熟练'?'已理解':'已收藏';l.due=new Date(Date.now()+86400000*(d.rate==='能回忆'?7:1)).toISOString().slice(0,10);l.logs??=[];l.logs.push({date:today(),rating:d.rate});await persistRender();break}

case'toggleSpelling':showSpelling=!showSpelling;rememberView();render();await save();break;
case'openSpellBook':dialog.close();go('spelling');break;
case'copySpell':await navigator.clipboard.writeText(d.word);toast('已复制正确拼写');break;
case'spellMemo':{let t=prompt('记录这个单词的记忆方法或备注',spellingMemo(d.word));if(t!==null){state.spellingNotes=(state.spellingNotes||[]).filter(n=>n.key!==d.word);if(t.trim())state.spellingNotes.push({key:d.word,text:t.trim()});await persistRender()}break}
case'clearSpellMemo':if(confirm('删除这条备注？')){state.spellingNotes=(state.spellingNotes||[]).filter(n=>n.key!==d.word);await persistRender()}break;
case'removeSpell':{let ee=live().find(x=>x.id===d.e);if(ee&&confirm('移除这次错词记录？原文和 AI 批改内容仍会保留。')){ee.spellingHidden=[...new Set([...(ee.spellingHidden||[]),d.spellId])];await persistRender()}break}
case'spellSource':{let ee=live().find(x=>x.id===d.e);if(!ee)break;detail(ee.id,'compare');showSpelling=true;const record=spellingRecords(ee,false,'all').find(r=>r.id===d.spellId);ensurePairFor(ee,versionsOf(ee).find(v=>key(v)===(record?.version||'original')));render();requestAnimationFrame(()=>{let target=[...document.querySelectorAll('[data-spell]')].find(x=>x.dataset.spell===d.spellId);if(target){target.scrollIntoView({block:'center'});target.focus({preventScroll:true});target.classList.add('focus-change')}else toast('无法定位原文')});break}
case'returnOrigin':restoreOrigin();break;case'open':rememberOrigin();if(dialog.open)dialog.close();detail(d.id,state.essays.find(x=>x.id===d.id).position);break;case'tab':closeKnowledgePanel();workSelected=null;displayOpen=false;tab=d.tab;e.position=tab;selection=null;await persistRender();break;case'pair':closeKnowledgePanel();pair=d.pair;e.resumePair=pair;delete e.comparePair;sourceVersion=null;selection=null;await persistRender();break;case'mode':mode=d.mode;rememberView();render();await save();break;case'toggleQuestion':showQuestion=!showQuestion;rememberView();render();await save();break;case'toggleNotes':showNotes=!showNotes;rememberView();render();await save();break;case'search':query=$('#search').value;if(page==='notes'){notePage=0;noteChecked.clear()}if(page==='archive')archiveQuery=query;render();break;case'commitImport':await commit();break;case'selection':{let n=selectionRecord();noteDialog(state.notes.some(x=>x.id===n.id)?n:{...n,id:null});break}case'quickHighlight':await quickHighlight(d.color);break;case'copySelection':if(selection?.quote){await navigator.clipboard.writeText(selection.quote);hideSelectionMenu();toast('已复制选区')}break;case'backNotes':go('notes');break;case'removeHighlight':{let n=state.notes.find(x=>x.id===d.id);if(n&&confirm('移除这条高亮和收藏？')){n.deleted=true;dialog.close();await persistRender()}break}case'editnote':noteDialog(state.notes.find(n=>n.id===d.id));break;case'close':dialog.close();break;case'append':showDialog('<h2>追加不可变版本</h2><form id="appendform"><label>目标档<select name="band"><option>6.5</option><option value="7">7.0</option></select></label><label>优化全文<textarea name="text" required></textarea></label><button class="primary">保存新版本</button></form>');break;case'attach':showDialog('<h2>上传原始题图</h2><p class="muted">将截图添加到当前作文，不会覆盖原文、优化版或笔记。</p><input id="attach" type="file" accept=".png,.jpg,.jpeg,.webp" multiple>'+button('close','取消'));break;case'archiveChart':{const record=live().find(x=>x.id===d.id);if(!record)throw Error('作文档案不存在');const assets=arr(record.assets).filter(a=>a.blob instanceof Blob&&a.blob.size>0&&['image/png','image/jpeg','image/webp'].includes(a.blob.type));if(!assets.length)throw Error('尚未上传题图');showDialog('<div class="dialog-head"><h2>原始题图</h2>'+button('close','关闭')+'</div><p class="muted">'+esc(record.review.essay.title)+'</p><div class="archive-chart-gallery">'+assets.map((asset,i)=>'<figure><img class="zoom-image" src="'+objUrl(asset.blob)+'" alt="原始题图 '+(i+1)+'：'+esc(asset.name)+'"><figcaption>'+esc(asset.name)+'</figcaption></figure>').join('')+'</div>');break}case'zoom':{let a=e.assets.find(x=>x.id===d.id);if(!a)throw Error('题图不存在');showDialog('<div class="dialog-head"><h2>原始题图</h2>'+button('close','关闭')+'</div><img class="zoom-image" src="'+objUrl(a.blob)+'" alt="原始题图">');break}case'verify':if(!e.assets.length)throw Error('请先上传原图');e.verified=!e.verified;await persistRender();break;case'reveal':reveal=!reveal;render();break;case'done':e.status=e.status==='done'?'pending':'done';await persistRender();break;case'addgoal':showDialog('<h2>下次练习目标</h2><form id="goalform"><input required name="t"><button class="primary">添加</button></form>');break;case'notebookScope':notebookScope=d.scope;noteFilter='all';query='';notePage=0;noteManage=false;noteChecked.clear();render();break;case'notefilter':noteFilter=d.filter;render();break;case'source':openSource(state.notes.find(x=>x.id===d.id));break;case'confirmError':{let n=state.notes.find(x=>x.id===d.id);n.confirmed=!n.confirmed;if(n.confirmed)n.kind='error';await persistRender();break}case'delnote':{let n=state.notes.find(x=>x.id===d.id);if(confirm('移除笔记？')){n.deleted=true;await persistRender()}break}case'candidate':case'skipcandidate':{let e=state.essays.find(x=>x.id===d.id),k=e.candidates.find(x=>x.localId===d.k);k.state=a==='candidate'?'saved':'skipped';if(a==='candidate'){let n={id:uid(),essayId:e.id,versionLocal:k.versionLocal,kind:k.kind,title:k.title,category:k.category,rule:k.rule,condition:k.condition,quote:k.revised_example||k.original_example,original:k.original_example,confirmed:false,mastery:'已收藏',due:today()};let v=[e.review.original,...e.versions].find(x=>key(x)===n.versionLocal);if(v&&n.quote){let pos=v.text.indexOf(n.quote);if(pos>=0&&v.text.indexOf(n.quote,pos+1)<0){n.start=pos;n.end=pos+n.quote.length}}n.color='yellow';state.notes.push(n)}await persistRender();break}case'jumpParagraph':{let v=[originals(e),...e.versions].find(v=>key(v)===d.version),p=v?.paragraphs.find(p=>p.role===d.role),pos=p?v.text.indexOf(p.text):-1;let el=[...document.querySelectorAll('.essaytext')].find(el=>el.dataset.version===d.version),target=el&&[...el.querySelectorAll('span')].find(x=>+x.dataset.offset<=pos&&+x.dataset.offset+x.textContent.length>pos);if(target)target.scrollIntoView({block:'center'});else toast('该段落暂无法准确定位');break}case'jumpchange':case'savechange':{let v=pair==='o65'?latest(e,6.5):latest(e,7),c=v?.changes.find(x=>x.id===d.c);if(!c)break;let aa=c.destination[0],loc=aa&&locate(v,aa),quote=aa?.quote||c.source[0]?.quote||'',p=loc?v.paragraphs.find(x=>x.id===loc.p):null,base=p?v.text.indexOf(p.text):-1;let start=base>=0?base+loc.start:null;if(a==='savechange'){selection={versionLocal:key(v),start,end:start===null?null:start+quote.length,quote};noteDialog({title:c.category,category:c.category,kind:c.is_error?'error':'expression',rule:c.reason+'；'+c.rule,condition:c.condition})}else if(start!==null){let spans=[...document.querySelectorAll('.essaytext[data-version="'+key(v)+'"] span')],span=spans.find(x=>+x.dataset.offset<=start&&+x.dataset.offset+x.textContent.length>start);if(span){span.classList.add('focus-change');span.scrollIntoView({block:'center'})}}else toast('此引用待人工核对');break}case'reviewReveal':recallDraft=$('#recall-draft')?.value||'';reviewReveal=!reviewReveal;render();break;case'rate':{let n=state.notes.find(x=>x.id===reviewId),days=state.settings.intervals[['忘记','不熟练','能回忆'].indexOf(d.rate)];n.due=new Date(Date.now()+days*86400000).toISOString().slice(0,10);n.mastery=d.rate==='能回忆'?'能回忆':d.rate==='不熟练'?'已理解':'已收藏';n.logs??=[];n.logs.push({date:today(),rating:d.rate});reviewReveal=false;reviewId=null;recallDraft='';await persistRender();break}case'print':window.print();break;case'backup':await backup();break;case'restoreMerge':case'restoreReplace':{let s=restoreDraft;if(a==='restoreReplace'){await backup();if(!confirm('请确认完整备份（如分卷，全部文件已下载并妥善保存）。确认替换本地记录？'))break}else{s=structuredClone(state);for(let e of restoreDraft.essays){const same=s.essays.find(x=>x.id===e.id);if(!same)s.essays.push(e);else mergeIteration(same,e)}for(let n of restoreDraft.notes)if(!s.notes.some(x=>x.id===n.id))s.notes.push(n);s.spellingNotes??=[];for(let n of restoreDraft.spellingNotes||[])if(!s.spellingNotes.some(x=>x.key===n.key))s.spellingNotes.push(n)}normalizeWorkspace(s);if(a==='restoreMerge'){for(let k of ['resources','knowledge','knowledgeLinks','importBatches','knowledgeGroups','knowledgeRelations','libraryEvents'])for(let x of restoreDraft[k]||[])if(!s[k].some(y=>y.id===x.id))s[k].push(x)}validateKnowledgeWorkspace(s);if(await save(s)){state=s;dialog.close();render();toast('恢复完成')}break}case'trash':{
 let target=state.essays.find(x=>x.id===(d.id||selected)&&!x.trash);
 if(!target)break;
 if(confirm('删除「'+target.review.essay.title+'」？\n作文将移入回收站，可随时恢复。')){
  let copy=structuredClone(state);copy.essays.find(x=>x.id===target.id).trash=true;if(copy.last===target.id)copy.last=null;
  if(await save(copy)){state=copy;if(page==='detail'){selected=null;go('archive')}else render();toast('已移入回收站')}
 }break
}
case'trashlist':trashDialog();break;
case'undoTrash':{
 let copy=structuredClone(state),target=copy.essays.find(x=>x.id===d.id&&x.trash);if(!target)break;
 target.trash=false;if(await save(copy)){state=copy;dialog.close();render();toast('作文已恢复')}break
}
}}catch(err){toast(err.message)}});
document.addEventListener('keydown',ev=>{if(ev.target.id==='search'&&ev.key==='Enter'){ev.preventDefault();query=ev.target.value;if(page==='notes'){notePage=0;noteChecked.clear()}if(page==='archive')archiveQuery=query;render();return}if(ev.target.id==='lib-search'&&ev.key==='Enter'){ev.preventDefault();libQuery=ev.target.value;libPage=0;libSelected=null;render();return}let row=ev.target.closest('.essay-row-copy');if(row&&['Enter',' '].includes(ev.key)){ev.preventDefault();row.click();return}let km=ev.target.closest('.essaytext span[data-knowledge]');if(km&&['Enter',' '].includes(ev.key)){ev.preventDefault();openKnowledgeSpan(km);return}let span=ev.target.closest('[data-spell]');if(span&&['Enter',' '].includes(ev.key)){ev.preventDefault();showSpell(active(),span.dataset.spell)}});
document.addEventListener('click',ev=>{let sp=ev.target.closest('[data-spell]');if(sp&&!getSelection()?.toString().trim()){showSpell(active(),sp.dataset.spell);return}let km=ev.target.closest('.essaytext span[data-knowledge]');if(km&&!getSelection()?.toString().trim()){openKnowledgeSpan(km);return}let span=ev.target.closest('.essaytext span[data-note]');if(getSelection()?.toString().trim())return;if(!span){if(tab==='knowledge'&&page==='detail'){let t=ev.target.closest('.essaytext span[data-offset]');if(t)openKnowledgeSpan(t)}return}let n=annotationLive().find(x=>x.id===span.dataset.note);if(n)noteDialog(n)});
async function attachImages(fs){let e=active();if(!e)throw Error('请先打开作文');let assets=[];for(let f of fs)assets.push(await imageAsset(f.name,new Uint8Array(await f.arrayBuffer())));e.assets=mergeAssets(e.assets,assets);if(dialog.open)dialog.close();await persistRender();toast('题图已保存')}
document.addEventListener('input',ev=>{if(ev.target.id==='knowledge-draft')knowledgeDraft=ev.target.value;if(ev.target.matches('[data-plan-field]'))updatePlanDraft(ev.target);if(ev.target.id==='manual-link-search')renderManualLinkResults(ev.target.value)});
document.addEventListener('change',async ev=>{let el=ev.target,d=el.dataset,e=active();try{if(d.rlDecision!==undefined&&rlDraft){rlDraft.decisions[d.rlDecision]=el.value;return}if(el.matches('[data-plan-field]')){clearTimeout(planTimer);await save()}else if(el.id==='work-version'){if(el.value){closeKnowledgePanel();workSelected=null;workFilter=workPart='all';e.knowledgeReviewVersion=el.value;await persistRender()}}else if(el.id==='plan-upload'){await addPlanImages(e,[...el.files])}else if(el.id==='personal-version-file'){await loadPersonalVersionFile(el.files[0])}else if(el.id==='iteration-review-file'){await previewIterationReview(e,el.files[0])}else if(el.id==='work-filter'){workFilter=el.value;workSelected=null;clearKnowledgeFocus();refreshKnowledgeWorkspace()}else if(el.id==='work-part'){workPart=el.value;workSelected=null;clearKnowledgeFocus();refreshKnowledgeWorkspace()}else if(el.dataset.nbField){let x=notebookRows().find(x=>x.id===el.dataset.id);if(x){if(el.dataset.nbField==='写作用途'){if(el.value)x.r.purpose=el.value;else delete x.r.purpose}else setMastery(x.r,el.value,today());await persistRender()}}else if(el.id==='nb-purpose'||el.id==='nb-mastery'){if(el.id==='nb-purpose')nbPurpose=el.value;else nbMastery=el.value;notePage=0;noteChecked.clear();render()}else if(el.id==='review-purpose'){reviewPurpose=el.value;reviewId=knowledgeReviewId=null;reviewReveal=knowledgeReveal=false;recallDraft=knowledgeDraft='';render()}else if(el.matches('[data-note-check]')){el.checked?noteChecked.add(el.dataset.noteCheck):noteChecked.delete(el.dataset.noteCheck);render()}else if(el.id==='note-jump'){notePage=Number(el.value)-1;render()}else if(el.id==='notebook-filter'){noteFilter=el.value;notePage=0;noteChecked.clear();render()}else if(el.id==='archive-state'){archiveState=el.value;render()}else if(el.id==='archive-form'){archiveForm=el.value;render()}else if(el.id==='archive-nature'){archiveNature=el.value;render()}else if(el.id==='stat-range'){statRange=el.value;render()}else if(el.id==='stat-from'){statFrom=el.value;render()}else if(el.id==='stat-to'){statTo=el.value;render()}else if(el.id==='review-type'){reviewType=el.value;reviewReveal=knowledgeReveal=false;reviewId=knowledgeReviewId=null;recallDraft=knowledgeDraft='';render()}else if(el.id==='lib-jump'){jumpLibraryPage(Number(el.value)-1)}else if(el.matches('[data-lib-check]')){el.checked?libChecked.add(el.dataset.libCheck):libChecked.delete(el.dataset.libCheck);render()}else if(el.id==='rl-source'){rlSource=el.value;libPage=0;libSelected=null;render()}else if(el.id==='rl-mastery'){rlMastery=el.value;libPage=0;libSelected=null;render()}else if(el.id==='lib-logic'){libLogic=el.value;libPage=0;render()}else if(el.id==='lib-part'){libPart=el.value;libPage=0;render()}else if(el.id==='lib-form'){libForm=el.value;libPage=0;render()}else if(el.id==='lib-kind'){libKind=el.value;libPage=0;render()}else if(el.id==='lib-function-group'){libFunction=el.value==='all'?'all':'group:'+el.value;libSelected=null;libPage=0;render()}else if(el.id==='lib-function'){libFunction=el.value==='all'?'group:'+currentFunctionGroup():el.value;libSelected=null;libPage=0;render()}else if(el.id==='lib-priority'){libPriority=el.value;libSelected=null;libPage=0;render()}else if(el.id==='lib-saved'){libSaved=el.value;libPage=0;render()}else if(el.id==='library-import'||el.id==='library-replace'){let fs=[...el.files];el.value='';if(fs.length)await importLibrary(fs,el.id==='library-replace')}else if(d.action==='reflection'){e.reflection=el.value;await save()}else if(d.action==='reviewcheck'){e.reviewChecks??={};e.reviewChecks[d.k]=el.checked;let progress=document.querySelector('.detail-status .muted');if(progress)progress.textContent='复盘清单 '+Object.values(e.reviewChecks).filter(Boolean).length+'/3';await save()}else if(el.id==='files'||el.id==='preview-images')await readFiles([...el.files]);else if(el.id==='attach'||el.id==='inline-attach')await attachImages([...el.files]);else if(el.id==='restore')await restore([...el.files]);else if(el.id==='font'){state.settings.font=+el.value;await persistRender()}else if(el.id==='change-filter'){filter=el.value;render()}else if(d.action==='goal'){state.essays.find(x=>x.id===d.id).goals[+d.i].done=el.checked;await save()}else if(d.action==='datum'){e.data[+d.i].value=el.value===''?null:+el.value;e.verified=false;await save()}else if(d.action==='plan'){e.personalPlan=el.value;await save()}else if(d.action==='decision'){let v=pair==='o65'?latest(e,6.5):latest(e,7);e.decisions[key(v)+'/'+d.c]=el.value;await save()}}catch(err){toast(err.message)}});
document.addEventListener('dragover',e=>{if(page==='import'||e.target.closest('.question-upload,.plan-upload-zone'))e.preventDefault()});document.addEventListener('drop',async e=>{if(e.target.closest('.plan-upload-zone')){e.preventDefault();try{await addPlanImages(active(),[...e.dataTransfer.files])}catch(err){toast(err.message)}}else if(page==='import'){e.preventDefault();await readFiles([...e.dataTransfer.files])}else if(e.target.closest('.question-upload')){e.preventDefault();try{await attachImages([...e.dataTransfer.files])}catch(err){toast(err.message)}}});

function changeReview(e){if(e.comparePair)return '';let v=pair==='o65'?latest(e,6.5):latest(e,7);if(!v||pair==='657')return '';return '<details class="card"><summary>修改说明 · '+arr(v.changes).length+' 项</summary>'+arr(v.changes).map(c=>'<div class="change"><strong>'+esc(c.is_error?'必须纠错':c.severity==='optional'?'可选表达':'建议调整')+' · '+esc(c.category)+'</strong><p>'+esc(c.reason)+'</p>'+button('jumpchange','定位优化文','data-c="'+esc(c.id)+'"')+button('savechange','收藏修改','data-c="'+esc(c.id)+'"')+'</div>').join('')+'</details>'}

let showKnowledge=true,knowledgeVersion='all';
let libBatch=false,libChecked=new Set(),libDeletePending=null;
let rlView='search',rlFeature='all',rlSource='all',rlMastery='all',rlSubtype='all',rlDraft=null,rlAbort=null;
let archiveState='all',archiveQuery='',archiveLimit=null,archiveForm='all',archiveNature='all',statRange='all',statFrom='',statTo='',libQuery='',libLogic='all',libPart='all',libForm='all',libKind='all',libSaved='all',libPage=0,libPriority='all',libFunction='all',libSelected=null,libSidebar=true,libMobileDetail=false,libraryBusy=false,libraryContext=null,focusMode=false;
const natureNames={all:'全部属性',dynamic:'动态',static:'静态',mixed:'混合',nondata:'非数据图',unknown:'未分类'};
function selectBox(id,value,opts,names={}){return '<select id="'+id+'" aria-label="'+esc(id)+'">'+opts.map(x=>'<option value="'+esc(x)+'" '+(x===value?'selected':'')+'>'+esc(names[x]|| (x==='all'?'全部':x))+'</option>').join('')+'</select>'}
function metadataDialog(id){let e=live().find(x=>x.id===id);if(!e)return;let r=e.review;const field=(name,vals,current,names)=>'<select name="'+name+'">'+vals.map(x=>'<option value="'+esc(x)+'" '+(x===current?'selected':'')+'>'+esc(names[x]||x||'未分类')+'</option>').join('')+'</select>';showDialog('<h2>编辑作文档案</h2><form id="metaform"><label>标题<input required name="title" value="'+esc(r.essay.title)+'"></label><label>作答日期<input name="date" type="date" value="'+esc(r.essay.written_at||'')+'"></label><label>图表形式'+field('form',['',...FORMS,'other'],primaryForm(e)==='unknown'?'':primaryForm(e),formNames)+'</label><label>数据属性'+field('logic',['',...LOGICS],r.question.logic[0]||'',{...natureNames,process:'流程',spatial:'空间'})+'</label><label>练习类型'+field('practice',['independent','rewrite'],r.essay.practice_type||'independent',{independent:'独立写作',rewrite:'独立重写'})+'</label><button class="primary">保存</button>'+button('close','取消')+'</form>');dialog.dataset.essay=id}
function statsEssays(){let cutoff=statRange==='all'||statRange==='custom'?'':new Date(Date.now()-(Number(statRange)-1)*86400000).toISOString().slice(0,10),es=dateSort(live()).filter(e=>{let d=e.review.essay.written_at;return (!cutoff||d&&d>=cutoff)&&(statRange!=='custom'||d&&(!statFrom||d>=statFrom)&&(!statTo||d<=statTo))});return es}
function errorCategory(category,criteria=[]){const c=String(category||'').toLowerCase();if(/拼写|spelling|typo/.test(c))return '拼写';if(/搭配|collocation|word choice|用词|词汇|lexical/.test(c))return '词汇与搭配';if(/时态|tense|主谓|agreement|冠词|article|介词|preposition|从句|clause|语法|grammar|sentence fragment|run.on|标点|punctuation/.test(c)||criteria.includes('GRA'))return '语法与句法';if(/数据|data|overview|概述|特征|task achievement/.test(c)||criteria.includes('TA'))return '任务与数据';if(/衔接|cohesion|coherence|分组|段落/.test(c)||criteria.includes('CC'))return '组织与衔接';return criteria.includes('LR')?'词汇与搭配':'其他已确认错误'}
function bars(groups,total){return '<div class="stat-bars">'+groups.map(([label,n])=>'<div class="stat-bar"><span>'+esc(label)+'</span><div class="stat-track"><i style="width:'+Math.round(n/Math.max(1,total)*100)+'%"></i></div><strong>'+n+'</strong></div>').join('')+'</div>'}
function statsView(){let es=statsEssays(),s=stats(es),show=state.settings.showScores===true;
let matrix='<div class="table-scroll"><table><thead><tr><th>数据属性</th>'+[...FORMS,'unknown'].map(f=>'<th>'+esc(formNames[f])+'</th>').join('')+'</tr></thead><tbody>'+['dynamic','static','mixed','nondata','unknown'].map(n=>'<tr><th>'+natureNames[n]+'</th>'+[...FORMS,'unknown'].map(f=>'<td>'+button('statsCell',String(s.coverage[n+'/'+f]||0),'data-form="'+f+'" data-nature="'+n+'"')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
let marks=es.filter(e=>originalBand(e)!==null),scoreRows=marks.map(e=>'<tr><td>'+button('open',e.review.essay.title,'data-id="'+esc(e.id)+'" class="textbtn"')+'</td><td>'+esc(e.review.essay.written_at||'—')+'</td><td>'+originalBand(e).toFixed(1)+'</td>'+['TA','CC','LR','GRA'].map(k=>'<td>'+esc(e.review.original.assessment.criteria[k].band)+'</td>').join('')+'</tr>').join('');
let errs=new Map();for(let e of es){let seen=new Set();for(let c of e.versions.flatMap(v=>arr(v.changes)).filter(c=>c.is_error===true&&c.severity==='required')){let k=c.category+'|'+JSON.stringify(c.source);if(seen.has(k))continue;seen.add(k);let category=errorCategory(c.category,c.criteria),g=errs.get(category)||new Set();g.add(e.id);errs.set(category,g)}}
for(const e of es){for(const r of spellingRecords(e)){let g=errs.get('拼写')||new Set();g.add(e.id);errs.set('拼写',g)}}for(const n of noteLive().filter(n=>n.confirmed&&es.some(e=>e.id===n.essayId))){const k=errorCategory(n.category),g=errs.get(k)||new Set();g.add(n.essayId);errs.set(k,g)}
return heading('学习统计','只分析真实独立写作；目标范文不计入。')+'<div class="toolbar">'+selectBox('stat-range',statRange,['all','7','30','90','custom'],{all:'全部时间',7:'近7天',30:'近30天',90:'近90天',custom:'自定义'})+(statRange==='custom'?'<input type="date" id="stat-from" value="'+esc(statFrom)+'"><input type="date" id="stat-to" value="'+esc(statTo)+'">':'')+button('scoreToggle',show?'隐藏成绩':'查看成绩')+'</div>'+'<div class="stats-overview">'+panel('题型练习分布',bars([...FORMS,'unknown'].map(f=>[formNames[f],es.filter(e=>primaryForm(e)===f).length]),s.count))+panel('复盘进度',bars([['已复盘',es.filter(e=>e.status==='done').length],['待复盘',es.filter(e=>e.status!=='done').length]],s.count)+'<h3 class="stats-subhead">数据属性</h3>'+bars(['dynamic','static','mixed','nondata','unknown'].map(n=>[natureNames[n],es.filter(e=>nature(e)===n).length]),s.count))+'</div>'+panel('练习覆盖 · '+s.count+' 篇',matrix)+panel('历史评分（AI 预估）',show?(s.scored?'<p>已评分 '+s.scored+' 篇 · 平均 '+s.average.toFixed(2)+' · 最高 '+s.max+' · 达到 6.5：'+s.reached+' 篇</p><div class="table-scroll"><table><thead><tr><th>作文</th><th>日期</th><th>总分</th><th>TA</th><th>CC</th><th>LR</th><th>GRA</th></tr></thead><tbody>'+scoreRows+'</tbody></table></div>':'<p class="muted">暂无有效评分</p>'):'<p class="muted">成绩已隐藏，可按需要查看。</p>')+panel('真实错误 · 按涉及作文统计',bars([...errs].map(([k,g])=>[k,g.size]),s.count)+[...errs].sort((a,b)=>b[1].size-a[1].size).map(([k,g])=>'<details><summary>'+esc(k)+' · '+g.size+' 篇</summary>'+es.filter(e=>g.has(e.id)).map(e=>button('open',e.review.essay.title,'data-id="'+esc(e.id)+'"')).join('')+'</details>').join('')||'<p class="muted">暂无明确错误</p>')+((es.some(e=>plansOf(e).length||e.versions.some(v=>v.kind==='personal')))?panel('构思与个人修改稿','<p>已保存 '+es.reduce((n,e)=>n+plansOf(e).length,0)+' 份构思 · '+es.reduce((n,e)=>n+e.versions.filter(v=>v.kind==='personal').length,0)+' 份个人修改稿</p><p class="muted">其中 '+es.reduce((n,e)=>n+e.versions.filter(v=>v.kind==='personal'&&v.status==='done').length,0)+' 份修改稿已复盘。个人修改稿不计入独立写作分数。</p>'):'')+panel('知识应用','<p>已收藏 '+state.knowledgeLinks.filter(l=>l.saved&&state.knowledge.some(k=>k.id===l.knowledgeId&&!k.deleted)).length+' 条有效知识 · 历史独立运用 '+new Set(es.flatMap(e=>e.corpusConfirmed||[])).size+' 条</p><p class="muted">不将采纳改写计入独立运用。</p>')}
// Presentation taxonomy only: never rewrite imported knowledge tags or references.
const functionGroups=[
 ['structure','审题与段落结构',['审题分组','开头改写','概括','衔接','审题','分组','Overview','介绍图表','段落组织','具体分类']],
 ['trend','趋势与变化',['趋势','上升','下降','稳定','波动','先升后降','先降后升','趋于平稳','变化幅度','变化速度','份额变化','增长','减少']],
 ['number','数值与占比',['引入数值','占比','百分点','约数','范围','数值','比例']],
 ['compare','比较与排名',['比较','对比','差值','倍数','极值','排名','反超','相似','差异']],
 ['process','流程与过程',['流程顺序','自然过程','分支','循环','转化','转换','同时','时间','流程','顺序']],
 ['map','地图与位置变化',['位置','新增','扩建','替换','保留','连接','拆除','搬迁','地图']],
 ['grammar','语法与用法',['语法','时态','搭配','句式','拼写']]
];
function functionGroup(tag){return functionGroups.find(g=>g[2].includes(tag))?.[0]||'other'}
function currentFunctionGroup(){return libFunction==='all'?'all':libFunction.startsWith('group:')?libFunction.slice(6):functionGroup(libFunction)}
function functionGroupSelect(tags){const available=[...functionGroups.map(g=>[g[0],g[1]]),['other','其他功能']].filter(([id])=>tags.some(t=>functionGroup(t)===id));const group=currentFunctionGroup();return '<label>写作功能'+selectBox('lib-function-group',group,['all',...available.map(g=>g[0])],{all:'全部功能',...Object.fromEntries(available)})+'</label>'+(group==='all'?'':'<label class="lib-function-detail">具体功能'+selectBox('lib-function',libFunction.startsWith('group:')?'all':libFunction,['all',...tags.filter(t=>functionGroup(t)===group)],{all:'该类全部'})+'</label>')}
function libraryResults(){const grouped=libFunction.startsWith('group:'),group=currentFunctionGroup();let results=filterKnowledge(state,{query:libQuery,form:libForm,logic:libLogic,part:libPart,kind:libKind,saved:libSaved,priority:libPriority,func:grouped?'all':libFunction,feature:rlFeature,source:rlSource,mastery:rlMastery,subtype:rlSubtype,pending:rlView==='pending'});if(rlView==='data'&&libKind==='all')results=results.filter(k=>['功能句式','短语','单词','核心词汇','数值表达规则','语法示例'].includes(knowledgeKind(k)));return grouped?results.filter(k=>(k.functions||[]).some(t=>functionGroup(t)===group)):results}
function libraryDetail(k){
 if(!k)return '<p class="empty">选择一条知识查看详情。</p>';
 const l=state.knowledgeLinks.find(x=>x.knowledgeId===k.id),meaning=k.meaning.split('｜例：')[0],examples=k.examples?.length?k.examples:(k.meaning.includes('｜例：')?[k.meaning.split('｜例：')[1]]:[]);
 const label=(name,values,names={})=>values?.length?'<div class="lib-meta-row"><span>'+name+'</span><div>'+values.map(v=>'<span class="lib-tag">'+esc(names[v]||v)+'</span>').join('')+'</div></div>':'';
 const refs=knowledgeReferences(k.id);
 return '<div class="rl-detail-close">'+button('rlCloseDetail','关闭详情')+'</div>'+flagsMarkup(k)+(rlView==='pending'?button('rlEdit','编辑并确认','data-k="'+esc(k.id)+'" class="primary"'):'')+'<div class="lib-detail-head"><span>'+esc(knowledgeKind(k))+'</span>'+(k.priority?'<span class="lib-tag priority">'+esc(k.priority)+'</span>':'')+'</div><h2 class="lib-english">'+esc(k.text)+'</h2><p class="lib-meaning">'+esc(meaning)+'</p>'+
 (isUsable(k)?toolMarkup(k)+button('rlApplyPlan','应用到构思草稿','data-k="'+esc(k.id)+'"'): '')+grammarBlock(k)+'<section class="lib-detail-section"><h3>适用条件</h3><p>'+esc(k.condition||'未填写')+'</p></section>'+
 (examples.length?'<section class="lib-detail-section"><h3>例句</h3>'+examples.map(x=>'<p class="lib-example">'+esc(x)+'</p>').join('')+'</section>':'')+
 '<section class="lib-detail-section"><h3>知识分类</h3>'+label('功能',k.functions)+label('题型',k.forms,formNames)+label('逻辑',k.logic,{dynamic:'动态',static:'静态',mixed:'混合',process:'流程',spatial:'空间'})+label('段落',k.parts,{intro:'开头',overview:'Overview',body1:'Body 1',body2:'Body 2',other:'通用'})+'</section>'+
 '<section class="lib-detail-section"><h3>来源</h3>'+k.sources.map(x=>'<div class="lib-source"><p>'+esc(x.title||x.file||'个人记录')+(x.page?' · 第 '+x.page+' 页':'')+'</p>'+(x.quote?'<details><summary>来源引文</summary><p>'+esc(x.quote)+'</p></details>':'')+(x.resourceId?button('pdfView','查看原文','data-id="'+esc(x.resourceId)+'" data-page="'+(x.page||1)+'"'): '')+'</div>').join('')+'</section>'+
 ((state.knowledgeRelations||[]).some(r=>r.from===k.id||r.to===k.id)?'<section class="lib-detail-section"><h3>关联知识</h3>'+ (state.knowledgeRelations||[]).filter(r=>r.from===k.id||r.to===k.id).map(r=>{const x=state.knowledge.find(i=>i.id===(r.from===k.id?r.to:r.from)&&isUsable(i));return x?button('knowledgeOpen',x.title,'data-k="'+esc(x.id)+'"'):''}).join('')+'</section>':'')+
 ((state.knowledgeGroups||[]).filter(g=>g.memberIds.includes(k.id)).map(g=>'<section class="lib-detail-section"><h3>'+esc(g.title)+'</h3>'+g.memberIds.map(id=>state.knowledge.find(x=>x.id===id)).filter(x=>x&&isUsable(x)).map(x=>button('knowledgeOpen',x.title,'data-k="'+esc(x.id)+'"')).join('')+'</section>').join(''))+
 '<section class="lib-detail-section"><h3>作文关联</h3>'+(refs.length?referenceRows(refs):'<p class="muted">暂未有明确引用，可从作文复盘中匹配。</p>')+'</section>'+
 '<div class="lib-detail-actions">'+button('knowledgeSave',l?.saved?'已收藏 · 取消':'收藏至笔记本','data-k="'+esc(k.id)+'" class="primary"')+button('knowledgeOpen','查看 / 编辑笔记','data-k="'+esc(k.id)+'"')+button('knowledgeRemove','删除知识','data-k="'+esc(k.id)+'" class="danger"')+'</div>';
}
function libraryView(){
 const ks=libraryResults(),pageSize=24,pages=Math.max(1,Math.ceil(ks.length/pageSize));libPage=Math.min(libPage,pages-1);
 const active=state.knowledge.filter(k=>rlView==='pending'?!k.deleted&&!isUsable(k):isUsable(k)),kinds=[...new Set(active.map(knowledgeKind))].sort(),functions=[...new Set(active.flatMap(k=>k.functions||[]))].sort(),context=libraryContext&&live().find(x=>x.id===libraryContext.id),savedIds=new Set(state.knowledgeLinks.filter(l=>l.saved).map(l=>l.knowledgeId));
 const visible=ks.slice(libPage*pageSize,(libPage+1)*pageSize),k=visible.find(x=>x.id===libSelected);libSelected=k?.id||null;
 const navItem=(name,count,attrs,selected)=>'<button class="lib-nav-item '+(selected?'selected':'')+'" data-action="libCategory" '+attrs+' aria-pressed="'+selected+'"><span>'+esc(name)+'</span><small>'+count+'</small></button>';
 const base=libKind=== 'all'&&libPriority==='all'&&libSaved==='all';
 const cat=navItem('全部知识',active.length,'',base)+navItem('核心必背',active.filter(k=>k.priority==='必背').length,'data-priority="必背"',libPriority==='必背')+navItem('我的收藏',active.filter(k=>savedIds.has(k.id)).length,'data-saved="yes"',libSaved==='yes')+'<div class="lib-nav-label">知识类型</div>'+kinds.map(t=>navItem(t,active.filter(k=>knowledgeKind(k)===t).length,'data-kind="'+esc(t)+'"',libKind===t)).join('');
 return heading('学习资料库','按写作功能查找表达，理解适用条件后再复现。','<div class="toolbar">'+button('libSidebar',libSidebar?'收起分类':'展开分类','aria-expanded="'+libSidebar+'"')+button('rlTheme',state.settings.libraryTheme==='dark'?'浅色':'深色')+button('libManage','管理知识')+button('knowledgeManual','＋ 添加知识','class="primary"')+'</div>')+
 resourceNav(rlView)+(rlView==='saved'?'<div class="rl-section"><div class="rl-filter-chip">已收藏 '+savedIds.size+' 条 · 生成 '+(state.libraryEvents||[]).filter(e=>e.action==='generate').length+' 次 · 应用至构思 '+(state.libraryEvents||[]).filter(e=>e.action==='apply_plan').length+' 次</div></div>':'')+(rlSubtype!=='all'?'<div class="rl-filter-chip">细分题型：'+esc(rlSubtype)+' '+button('rlClearSubtype','清除')+'</div>':'')+(rlView==='guide'?guideMarkup():rlView==='data'?dataMarkup(rlFeature,filterKnowledge(state,{form:libForm,logic:libLogic,part:libPart,source:rlSource,mastery:rlMastery}).filter(k=>['功能句式','短语','单词','核心词汇','数值表达规则','语法示例'].includes(knowledgeKind(k)))):rlView==='pending'?'<p class="rl-warning">待整理知识不参加正式检索。请检查内容、分类及适用条件后确认。</p>':'')+
 (context?'<section class="card library-context"><div><strong>当前题目 · '+esc(context.review.essay.title)+'</strong><p class="muted">已按题型和逻辑预筛选，可清除任一条件。</p></div>'+button('backToEssay','← 返回作文')+'</section>':'')+
 '<div class="library-layout lib-workspace '+(!libSidebar?'lib-collapsed ':'')+(libMobileDetail?'lib-mobile-detail ':'')+(k?'rl-detail-open':'rl-no-detail')+'">'+
 (libSidebar?'<aside class="card library-sources"><h2>分类</h2><div class="lib-nav">'+cat+'</div><details class="lib-management"><summary>资料管理</summary>'+button('rlHistory','导入历史 / 回退')+'<label class="button attach-label lib-import">导入 PDF / JSON<input id="library-import" type="file" multiple accept=".pdf,.json,.zip"></label><label class="button attach-label lib-replace">替换全部知识库<input id="library-replace" type="file" multiple accept=".pdf,.json,.zip"></label><p class="muted">选择精选 ZIP，或同时选择 JSON 与原始 PDF。旧知识归档，作文与笔记保留。建议先备份。</p><div class="toolbar"><a class="button" href="./corpus-schema-v2.json" download>语料规范 2.0</a><a class="button" href="./corpus-prompt-v2.txt" download>整理指令 2.0</a></div>'+state.resources.filter(r=>!r.archived).map(r=>'<div class="resource-row"><strong>'+esc(r.name)+'</strong><div class="toolbar">'+button('pdfView','预览','data-id="'+esc(r.id)+'"')+button('pdfDownload','下载','data-id="'+esc(r.id)+'"')+'</div></div>').join('')+'</details></aside>':'')+
 '<section class="card library-list"><div class="library-search"><input id="lib-search" value="'+esc(libQuery)+'" placeholder="搜索英文、中文或写作功能" aria-label="搜索语料">'+button('libSearch','搜索','class="primary"')+'</div><div class="library-filters">'+
 '<label>题型'+selectBox('lib-form',libForm,['all',...FORMS],{...formNames,all:'全部题型'})+'</label>'+functionGroupSelect(functions)+'</div><details class="lib-advanced" '+([libLogic,libPart,libPriority,libKind,libSaved].some(x=>x!=='all')?'open':'')+'><summary>更多筛选</summary><div class="library-filters">'+[['逻辑','lib-logic',libLogic,['all',...LOGICS],{dynamic:'动态',static:'静态',mixed:'混合',process:'流程',spatial:'空间'}],['段落','lib-part',libPart,['all','intro','overview','body','body1','body2','other'],{intro:'开头',overview:'Overview',body:'正文',body1:'Body 1',body2:'Body 2',other:'通用'}],['优先级','lib-priority',libPriority,['all','必背','进阶','拓展'],{}],['知识类型','lib-kind',libKind,['all',...kinds],{}],['收藏','lib-saved',libSaved,['all','yes','no'],{yes:'已收藏',no:'未收藏'}]].map(([label,id,v,options,names],i)=> '<label>'+label+selectBox(id,v,options,names)+'</label>').join('')+'</div><div class="library-filters"><label>来源'+selectBox('rl-source',rlSource,['all',...new Set(active.flatMap(k=>k.sources.map(x=>x.resourceId||x.file||x.title)).filter(Boolean))],{all:'全部来源',...Object.fromEntries(state.resources.map(r=>[r.id,r.name]))})+'</label><label>掌握状态'+selectBox('rl-mastery',rlMastery,['all','未学习','已收藏','已理解','能回忆','已应用','稳定掌握'],{all:'全部状态'})+'</label></div></details><div class="library-results"><span class="muted">'+ks.length+' 条知识</span><div class="toolbar">'+button('libReset','清除筛选')+button('exportCorpus','导出 AI 上下文')+button('rlExport2','导出 Corpus 2.0')+button('libBatch',libBatch?'退出多选':'批量选择')+'</div></div>'+
 (libBatch?'<div class="lib-batchbar">'+button('libSelectAll','全选筛选结果（'+ks.length+'）','class="primary" '+(ks.length?'':'disabled'))+button('libSelectPage','全选 / 取消本页')+button('libClearAll','取消全部选择',''+(libChecked.size?'':'disabled'))+'<span>已选 '+libChecked.size+' 条（跨页保留，含其他筛选）</span>'+button('libDeleteBatch','删除已选','class="danger" '+(libChecked.size?'':'disabled'))+'</div>':'')+
 visible.map(x=>'<div class="lib-select-row">'+(libBatch?'<label class="lib-check"><input type="checkbox" aria-label="选择 '+esc(x.title)+'" data-lib-check="'+esc(x.id)+'" '+(libChecked.has(x.id)?'checked':'')+'></label>':'')+'<button class="knowledge-row '+(x.id===libSelected?'selected':'')+'" data-action="libSelect" data-k="'+esc(x.id)+'" aria-pressed="'+(x.id===libSelected)+'"><div class="lib-row-head"><small>'+esc(x.title)+'</small>'+(x.priority?'<span class="lib-tag">'+esc(x.priority)+'</span>':'')+'</div><strong>'+esc(x.text)+'</strong><small class="lib-translate">'+esc(x.meaning.split('｜例：')[0])+'</small><small class="lib-row-meta">'+esc(knowledgeKind(x))+(savedIds.has(x.id)?' · 已收藏':'')+(x.sources[0]?.page?' · P.'+x.sources[0].page:'')+'</small>'+flagsMarkup(x)+'</button></div>').join('')+
 (ks.length?'':'<p class="empty">暂无匹配知识。清除筛选条件，或导入资料。</p>')+
 (pages>1?'<div class="toolbar library-page">'+button('libPage','上一页','data-step="-1" '+(libPage===0?'disabled':''))+'<label class="lib-page-jump">第 <select id="lib-jump" aria-label="跳转页码">'+Array.from({length:pages},(_,i)=>'<option value="'+(i+1)+'" '+(i===libPage?'selected':'')+'>'+(i+1)+'</option>').join('')+'</select> / '+pages+' 页</label>'+button('libPage','下一页','data-step="1" '+(libPage===pages-1?'disabled':''))+'</div>':'')+'</section><aside id="library-detail" class="card lib-detail"><div class="lib-mobile-back">'+button('libBack','← 返回列表')+'</div>'+libraryDetail(k)+'</aside></div>';
}
async function importLibrary(fs,replace=false){
 if(libraryBusy)throw Error('资料正在处理');libraryBusy=true;
 try{
  if(fs.some(f=>/\.zip$/i.test(f.name))){if(fs.length!==1)throw Error('请单独选择资料 ZIP');const zipFiles=await unzip(await fs[0].arrayBuffer());fs=[...zipFiles].map(([name,bytes])=>{if(!/^[^/\\]+\.(pdf|json)$/i.test(name))throw Error('资料 ZIP 只能包含 PDF 和 JSON');return new File([bytes],name)})}
  const copy=structuredClone(state),pdfs=[],items=[],reports=[],packages=[];let bytesTotal=0;
  for(const f of fs){bytesTotal+=f.size;if(f.size>25*1024*1024||bytesTotal>50*1024*1024)throw Error('资料超过大小限制');
   if(/\.pdf$/i.test(f.name)){let b=new Uint8Array(await f.arrayBuffer());if(new TextDecoder().decode(b.slice(0,5))!=='%PDF-')throw Error('PDF 格式无效');
    const hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',b)),v=>v.toString(16).padStart(2,'0')).join('');
    let r=copy.resources.find(r=>r.hash===hash);if(!r){r={id:uid(),name:f.name,hash,blob:new Blob([b],{type:'application/pdf'})};copy.resources.push(r)}r.archived=false;pdfs.push(r);
   }else if(/\.json$/i.test(f.name)){const parsed=JSON.parse(await f.text()),pItems=parseCorpus(parsed);if(parsed.format==='writing-lab-corpus-2'){const key=parsed.batchExternalId+'|'+parsed.documents.map(d=>d.sha256||d.externalDocumentId).join('|');for(const k of pItems)k.packageKey=key;packages.push({key,groups:parsed.groups,relations:parsed.relations})}items.push(...pItems)}else throw Error('仅支持 PDF 或 JSON');
  }
  if(items.length>5000)throw Error('批次超过5000条');
  if(packages.length)for(const r of pdfs)r.pageCount=await getLocalPDFPageCount(r.blob);
  if(replace&&!items.length)throw Error('替换必须选择含知识条目的 JSON，旧数据未修改。');
  // PDF-only import is an explicit local extract; JSON+PDF retains source bytes and structured items.
  if(!items.length&&pdfs.length){rlAbort=new AbortController();showDialog('<h2>正在本地解析 PDF</h2><p id="rl-progress">准备读取页面…</p>'+button('rlImportCancel','取消解析','class="danger"'));for(const r of pdfs){let result=await extractLocalPDF(r.blob,r.name,(i,n)=>{const el=$('#rl-progress');if(el)el.textContent=r.name+' · '+i+' / '+n+' 页'},rlAbort.signal);r.pageCount=result.pages;items.push(...result.items);reports.push(r.name+'：'+result.pages+' 页；扫描页 '+result.scanned.join(',')+'；失败页 '+result.failed.join(','))}if(rlAbort.signal.aborted)throw Error('已取消解析')}
  for(const k of items){for(const src of k.sourceRefs||[]){const r=pdfs.find(r=>src.hash?r.hash===src.hash:r.name===src.file);if(r&&src.pageCount&&r.pageCount&&src.pageCount!==r.pageCount)throw Error('来源页数不匹配');if(src.pageCount&&r)r.pageCount=src.pageCount;if(src.page&&r?.pageCount&&src.page>r.pageCount)throw Error('来源页码超限');if(replace&&src.file&&!r)throw Error('请同时选择对应的原始 PDF：'+src.file)}if(replace&&k.file&&!pdfs.some(r=>r.name===k.file))throw Error('请同时选择对应的原始 PDF：'+k.file)}
  if(items.length>5000)throw Error('批次超过5000条');
  rlDraft={copy,pdfs,items,replace,reports,packages,base:state,revision:storedRevision,decisions:{}};showResourceImport();
 }finally{libraryBusy=false;rlAbort=null}
}
function showResourceImport(){const d=rlDraft;if(!d)return;const clean=d.items.filter(k=>!qualityFlags(k).length&&!k.reviewStatus),pending=d.items.length-clean.length;showDialog('<div class="dialog-head"><h2>资料导入审核</h2>'+button('rlImportCancel','取消')+'</div><p>原始 PDF '+d.pdfs.length+' 份 · 候选 '+d.items.length+' 条 · 需整理/确认 '+pending+' 条</p>'+(d.replace?'<p class="rl-warning">替换会归档不再使用的旧条目；相同知识优先复用原 ID。请先通过设置导出完整备份。</p>':'')+d.reports.map(x=>'<p class="muted">'+esc(x)+'</p>').join('')+'<div class="rl-import-preview">'+d.items.slice((d.page||0)*24,((d.page||0)+1)*24).map((k,i)=>'<article><strong>'+esc(k.title)+'</strong><p>'+esc(k.text)+'</p><p class="muted">'+esc(k.meaning)+' · '+esc(k.file)+' P.'+esc(k.page||'?')+'</p>'+flagsMarkup(k)+'<label>条目处理<select data-rl-decision="'+((d.page||0)*24+i)+'">'+[['default','待确认'],['approve','确认此条'],['exclude','不导入']].map(([v,label])=>'<option value="'+v+'" '+((d.decisions[((d.page||0)*24+i)]||'default')===v?'selected':'')+'>'+label+'</option>').join('')+'</select></label></article>').join('')+'</div>'+(d.items.length>24?'<div class="toolbar">'+button('rlImportPage','上一页','data-step="-1" '+((d.page||0)===0?'disabled':''))+'<span>第 '+((d.page||0)+1)+' / '+Math.ceil(d.items.length/24)+' 页</span>'+button('rlImportPage','下一页','data-step="1" '+((d.page||0)+1>=Math.ceil(d.items.length/24)?'disabled':''))+'</div>':'')+'<label><input id="rl-import-approve" type="checkbox" '+(d.approve?'checked':'')+'> 我已核对全部无异常的结构化 JSON 语料，确认其内容和来源（PDF 自动提取仍待整理）</label>'+(d.replace?'<label><input id="rl-backup-confirm" type="checkbox" '+(d.backup?'checked':'')+'> 我已在设置中导出并保留完整备份</label>':'')+'<div class="toolbar">'+button('rlImportApply','确认导入','class="primary"')+button('rlImportCancel','取消')+'</div>')}
async function commitResourceImport(){
 const d=rlDraft;if(!d||libraryBusy)return;if(d.base!==state||d.revision!==storedRevision)throw Error('工作区已更新，请重新导入');if(d.replace&&!$('#rl-backup-confirm')?.checked)throw Error('请先备份当前学习数据');
 if(d.replace&&d.items.every((k,i)=>d.decisions[i]==='exclude'))throw Error('不能以空批次替换全部知识');const approved=$('#rl-import-approve')?.checked;const copy=d.copy;const oldIds=copy.knowledge.filter(k=>!k.deleted).map(k=>k.id);
 // Keep matching canonical IDs even when replacing. Archive only records not matched by this import.
 const touched=new Set(),mapped=new Map();let added=0,merged=0;
 for(let [index,k] of d.items.entries()){if(d.decisions[index]==='exclude')continue;const candidates=copy.knowledge.filter(i=>String(i.text).trim().replace(/\s+/g,' ').toLowerCase()===String(k.text).trim().replace(/\s+/g,' ').toLowerCase()&&String(i.condition||'').trim().replace(/\s+/g,' ').toLowerCase()===String(k.condition||'').trim().replace(/\s+/g,' ').toLowerCase()&&i.kind===k.kind&&(!i.classification||!k.classification||JSON.stringify(i.classification)===JSON.stringify(k.classification)));const old=candidates.find(i=>!i.deleted)||(d.replace?candidates[0]:null);
  k={...k,reviewStatus:(old&&isUsable(old))?'approved':(approved||d.decisions[index]==='approve')&&!qualityFlags(k).length&&k.origin!=='pdf-candidate'&&k.reviewStatus!=='rejected'?'approved':'pending'};
  const rs=(d.replace?d.pdfs:copy.resources).filter(r=>!r.archived&&r.name===k.file);const res=mergeCorpus(copy,[k],rs.length===1?rs[0].id:null,uid,{revive:d.replace});added+=res.added;merged+=res.merged;const localId=old?.id||copy.knowledge.at(-1).id;touched.add(localId);if(k.packageKey)mapped.set(k.packageKey+'|'+k.externalId,localId);}
 if(d.replace)archiveKnowledge(copy,oldIds.filter(id=>!touched.has(id)),'资料替换');
 copy.knowledgeGroups??=[];copy.knowledgeRelations??=[];
 for(const pkg of d.packages||[]){for(const g of pkg.groups){const members=g.memberIds.map(id=>mapped.get(pkg.key+'|'+id)).filter(Boolean);if(!members.length)continue;const key=pkg.key+'|'+g.groupId;let old=copy.knowledgeGroups.find(x=>x.key===key);if(old){if(JSON.stringify(old.memberIds)!==JSON.stringify(members))throw Error('模板组版本冲突，请使用新批次 ID')}else copy.knowledgeGroups.push({id:uid(),key,type:g.type,title:g.title,memberIds:members})}
 for(const r of pkg.relations){const from=mapped.get(pkg.key+'|'+r.from),to=mapped.get(pkg.key+'|'+r.to);if(!from||!to||from===to)continue;const key=pkg.key+'|'+r.relationId;let old=copy.knowledgeRelations.find(x=>x.key===key);if(old){if(old.from!==from||old.to!==to||old.type!==r.type)throw Error('知识关系版本冲突')}else copy.knowledgeRelations.push({id:uid(),key,from,to,type:r.type})}}
 linkPDFSources(copy);if(d.replace){const activeSources=new Set(copy.knowledge.filter(k=>!k.deleted).flatMap(k=>k.sources.map(s=>s.resourceId)));const imported=new Set(d.pdfs.map(r=>r.id));for(const r of copy.resources)r.archived=!activeSources.has(r.id)&&!imported.has(r.id)}copy.importBatches??=[];copy.importBatches.push(captureBatch(state,copy,uid(),{added,merged,replace:d.replace,knowledgeIds:[...touched]}));
 libraryBusy=true;try{if(await save(copy)){state=copy;rlDraft=null;dialog.close();rlView='search';libQuery='';libForm=libLogic=libPart=libKind=libSaved=libPriority=libFunction=rlFeature=rlSource=rlMastery=rlSubtype='all';libSelected=null;libPage=0;render();toast('已导入 '+added+' 条新知识，合并 '+merged+' 条；未确认条目在待整理')}}finally{libraryBusy=false}
}
function knowledgeDialog(id){let k=state.knowledge.find(x=>x.id===id);if(!k)return;let l=state.knowledgeLinks.find(x=>x.knowledgeId===id);showDialog('<div class="dialog-head"><h2>'+esc(k.title)+'</h2>'+button('close','关闭')+'</div><blockquote>'+esc(k.text)+'</blockquote><p>'+esc(k.meaning)+'</p>'+grammarBlock(k)+'<h3>适用条件</h3><p>'+esc(k.condition||'尚未提供')+'</p><h3>来源</h3>'+k.sources.map(s=>'<p>'+esc(s.title||s.file||'未提供')+(s.page?' · P.'+s.page:'')+(s.resourceId?button('pdfView','预览第 '+(s.page||1)+' 页','data-id="'+esc(s.resourceId)+'" data-page="'+(s.page||1)+'"')+button('pdfDownload','下载','data-id="'+esc(s.resourceId)+'"'):'')+'</p>').join('')+button('knowledgeSave',l?.saved?'取消收藏':'收藏至笔记本','data-k="'+esc(id)+'" class="primary"')+(l?.saved?'<form id="knowledgeMemo"><label>个人笔记<textarea name="memo">'+esc(l.memo)+'</textarea></label><label>掌握状态<select name="mastery">'+['已收藏','已理解','能回忆','已应用','稳定掌握'].map(x=>'<option '+(x===l.mastery?'selected':'')+'>'+x+'</option>').join('')+'</select></label><button>保存笔记</button></form>':'')+'<h3>关联作文</h3>'+referenceRows(knowledgeReferences(id))+(k.deleted?'<p class="muted">此知识已归档，个人笔记仍保留。</p>'+button('libRestoreOne','恢复知识','data-k="'+esc(id)+'"'):button('knowledgeRemove','删除知识','data-k="'+esc(id)+'" class="danger"')));dialog.dataset.knowledge=id}
function dueKnowledge(){return state.knowledgeLinks.filter(x=>x.saved&&(!x.due||x.due<=today())&&state.knowledge.some(k=>k.id===x.knowledgeId&&!k.deleted))}
let knowledgeDraft='',knowledgeReveal=false,knowledgeReviewId=null;
function knowledgeRecall(){let pending=dueKnowledge().filter(x=>reviewPurpose==='all'||(x.purpose||'unclassified')===reviewPurpose),l=pending.find(x=>x.id===knowledgeReviewId)||pending[0],k=l&&state.knowledge.find(x=>x.id===l.knowledgeId&&!x.deleted);return k?panel('资料库主动回忆','<p>'+esc(k.meaning||k.title)+'</p><textarea id="knowledge-draft" placeholder="先尝试独立写出表达…">'+esc(knowledgeDraft)+'</textarea>'+button('knowledgeReveal',knowledgeReveal?'隐藏答案':'查看答案')+(knowledgeReveal?'<p>'+esc(k.text)+'</p><p>'+esc(k.condition)+'</p>'+['忘记','不熟练','能回忆'].map(r=>button('knowledgeRate',r,'data-id="'+esc(l.id)+'" data-rate="'+r+'"')).join(''):'') ):'<div class="card empty">暂无到期资料知识。</div>'}
function corpusMatches(e){
 const rows=[e.review,...arr(e.imports)].flatMap(r=>arr(r.corpus_matches).map(m=>{
  const id=resolveKnowledgeId(state,m.knowledge_id)||m.knowledge_id,source=m.version_id===undefined?r.original:[r.original,...r.revisions].find(v=>v.id===m.version_id);
  // Match imported revision by immutable text and band, not by a potentially reused external ID.
  const v=source===r.original?e.review.original:source&&e.versions.find(x=>x.target_band===source.target_band&&x.text===source.text);
  return {...m,knowledge_id:id,known:state.knowledge.some(k=>k.id===id&&!k.deleted),version:v?key(v):null,location:v?resolvePatch(v.text,m.quote,m.occurrence):null}
 }));return rows.filter((m,i,a)=>a.findIndex(x=>x.knowledge_id===m.knowledge_id&&x.version===m.version&&(!m.version?x.version_id===m.version_id:true)&&x.quote===m.quote&&x.occurrence===m.occurrence&&x.replacement===m.replacement&&x.status===m.status)===i)
}
function corpusPanel(e){let ms=corpusMatches(e),ks=candidates(state,e),patches=e.corpusPatches||[],draft;try{draft=fmt(compose(e.review.original.text,patches))}catch{draft='<p class="warn">草稿定位失效，请撤销冲突改写；原文未改变。</p>'}return '<details class="card corpus-panel" '+(ms.length||patches.length?'open':'')+'><summary>资料库关联 · '+ms.length+' 条外部 AI 匹配 · '+ks.length+' 条题型候选</summary><p class="muted">下方是外部 AI 导入记录与宽泛题型候选；精确本地证据见各版本下方「关联知识」。</p>'+button('exportCorpus','导出本篇语料包')+ms.map((m,i)=>'<div class="change"><strong>'+esc({correct_use:m.version==='original'?'独立运用待确认':'范文用法 · 待核对',improvement:'表达优化',error:'知识运用错误',omission:'遗漏特征'}[m.status]||m.status)+'</strong><small> · '+esc(m.version?vn([originals(e),...e.versions].find(v=>key(v)===m.version)):'版本待核对')+'</small><p>'+esc(m.quote)+'</p><p>'+esc(m.replacement)+'</p><p>'+esc(m.reason)+'</p>'+(m.location?button('jumpEvidence','定位对应版本','data-version="'+esc(m.version)+'" data-start="'+m.location.start+'" data-end="'+m.location.end+'"'):'')+(state.knowledge.some(k=>k.id===m.knowledge_id)?button('knowledgeOpen',m.known?'查看知识':'查看历史归档知识','data-k="'+esc(m.knowledge_id)+'"'):'<p class="warn">资料 ID 未核实</p>')+(m.version==='original'&&m.location&&m.known&&m.status!=='correct_use'&&m.replacement?button('corpusAdopt','采纳改写','data-i="'+i+'"'):'')+(m.version==='original'&&m.location&&m.known&&m.status==='correct_use'?button('corpusConfirm',(e.corpusConfirmed||[]).includes(m.knowledge_id)?'已确认 · 撤销确认':'确认独立正确运用','data-i="'+i+'"'):'')+'</div>').join('')+'<h3>候选知识</h3>'+ks.slice(0,30).map(k=>button('knowledgeOpen',k.title,'data-k="'+esc(k.id)+'"')).join('')+(patches.length?'<h3>资料库改写草稿（不覆盖原文）</h3><div class="essaytext">'+draft+'</div>'+patches.map((p,i)=>'<div class="row"><span>'+esc(p.replacement)+'</span>'+button('corpusUndo','撤销','data-i="'+i+'"')+'</div>').join(''):'')+'</details>'}
function validateKnowledgeWorkspace(s){validateLibraryReferences(s);for(let k of ['resources','knowledge','knowledgeLinks'])if(!Array.isArray(s[k])||s[k].some(x=>!x||typeof x.id!=='string'||!/^[a-f0-9-]{36}$/.test(x.id)))throw Error('资料备份结构错误');for(let k of s.knowledge)if(typeof k.text!=='string'||!['forms','logic','parts','keywords','sources'].every(p=>Array.isArray(k[p])))throw Error('知识字段无效');for(let l of s.knowledgeLinks)if(!s.knowledge.some(k=>k.id===l.knowledgeId))throw Error('知识引用失效')}
function reflectionPanel(e){return panel('复盘清单',['审题与数据分组','理解必要纠错','整理可迁移语料'].map((t,i)=>'<label><input type="checkbox" data-action="reviewcheck" data-k="'+i+'" '+(e.reviewChecks?.[i]?'checked':'')+'> '+t+'</label>').join('')+'<label>本次收获<textarea data-action="reflection" rows="3">'+esc(e.reflection||'')+'</textarea></label>')}

const matchLabels={text_match:'文本吻合',grammar_check:'语法结构 · 待核对',data_check:'数值表达 · 待核对',review_error:'导入批改 · 语法错误',opportunity:'可参考 · 非自动改写',external:'外部 AI 匹配',manual:'个人关联'};
// Contextual knowledge review. All links are derived from existing local IDs and exact text ranges.
let drawerState=null,workSelected=null,workFilter='all',workPart='all';
const matchKey=m=>JSON.stringify([m.knowledgeId,m.version,m.start,m.end,m.status,m.replacement||'']);
const matchGroup=m=>m.status==='opportunity'||['improvement','omission'].includes(m.externalStatus)?'opportunity':m.status==='review_error'||m.externalStatus==='error'?'error':m.externalStatus==='correct_use'||['text_match','manual'].includes(m.status)?'evidence':'check';
const groupLabels={all:'全部匹配',evidence:'文本 / 批改证据',opportunity:'可参考表达',error:'批改错误关联',check:'待核对'};
const roleLabels={all:'全部段落',intro:'开头',overview:'Overview',body1:'Body 1',body2:'Body 2'};
function currentWorkVersion(e){return [originals(e),...e.versions].find(v=>key(v)===e.knowledgeReviewVersion)||originals(e)}
function matchRole(v,m){return arr(v.paragraphs).find(p=>{let i=v.text.indexOf(p.text);return i>=0&&v.text.indexOf(p.text,i+1)<0&&m.start>=i&&m.end<=i+p.text.length})?.role}
function sentenceAt(v,start,end){return sentences(v).find(s=>s.start<end&&s.end>start)||{start,end,quote:v.text.slice(start,end)}}
function clearKnowledgeFocus(){document.querySelectorAll('.essaytext .focus-change').forEach(x=>x.classList.remove('focus-change'))}
function locateKnowledgeRange(version,start,end,scroll=true){
 clearKnowledgeFocus();const pane=[...document.querySelectorAll('.essaytext[data-version]')].find(x=>x.dataset.version===version);
 if(!pane)return false;const spans=[...pane.querySelectorAll('span[data-offset]')].filter(x=>+x.dataset.offset<end&&+x.dataset.offset+x.textContent.length>start);
 if(!spans.length)return false;spans.forEach(x=>x.classList.add('focus-change'));if(scroll)spans[0].scrollIntoView({block:'center',inline:'nearest'});return true;
}
function contextualMatches(e,s,ms=essayMatches(e)){
 if(!s?.version)return [];let v=[originals(e),...e.versions].find(x=>key(x)===s.version);if(!v)return [];
 let sent=sentenceAt(v,s.start,s.end),items=ms.filter(m=>m.version===s.version&&m.start<sent.end&&m.end>sent.start);
 // Keep distinct knowledge and evidence, but don't show the same knowledge repeatedly for this sentence.
 return items.sort((a,b)=>Number(b.knowledgeId===s.id)-Number(a.knowledgeId===s.id)||Number(b.status==='review_error')-Number(a.status==='review_error')||Number(a.status==='opportunity')-Number(b.status==='opportunity')||a.start-b.start).filter((m,i,a)=>a.findIndex(x=>x.knowledgeId===m.knowledgeId)===i);
}
function chooseKnowledgeMatch(m,scroll=true){
 const context={version:m.version,start:m.start,end:m.end,id:m.knowledgeId,match:matchKey(m)};
 if(tab==='knowledge'){workSelected=context;refreshKnowledgeWorkspace()}else{drawerState=context;const old=$('#knowledge-drawer');if(old)old.scrollTop=0;renderKnowledgeDrawer()}
 locateKnowledgeRange(m.version,m.start,m.end,scroll);
 if(tab==='knowledge'&&matchMedia('(max-width: 900px)').matches)$('#work-right')?.scrollIntoView({block:'start'});
}
function openKnowledgeSpan(el){
 if(page!=='detail')return;const e=active(),version=el.closest('.essaytext')?.dataset.version,start=+el.dataset.offset,end=start+el.textContent.length;
 if(!version||!Number.isFinite(start))return;
 const ms=essayMatches(e),s={version,start,end,id:el.dataset.knowledge},matches=contextualMatches(e,s,ms),m=ms.find(x=>x.version===version&&x.knowledgeId===s.id&&x.start<end&&x.end>start)||matches[0];
 if(m)chooseKnowledgeMatch(m,false);
 else if(tab==='knowledge'){workSelected={version,start,end,id:null};refreshKnowledgeWorkspace();locateKnowledgeRange(version,start,end,false)}
}
function openKnowledgeId(id,version,start,end){
 let e=active(),ms=essayMatches(e),shown=[...document.querySelectorAll('.essaytext[data-version]')].map(x=>x.dataset.version);
 let m=ms.find(x=>x.knowledgeId===id&&x.version===version&&x.start===+start&&x.end===+end)||ms.find(x=>x.knowledgeId===id&&shown.includes(x.version));
 if(m){chooseKnowledgeMatch(m,true);return}if(tab==='knowledge'){workSelected={id};refreshKnowledgeWorkspace()}else{drawerState={id};renderKnowledgeDrawer()}
}
function closeKnowledgePanel(){drawerState=null;document.querySelector('#knowledge-drawer')?.remove();document.body.classList.remove('knowledge-drawer-open');clearKnowledgeFocus()}
function detailKnowledgeContent(e,s,ms=essayMatches(e)){
 if(!s)return '<p class="muted">点击左侧虚线或下方匹配条目查看知识。</p>';
 let k=state.knowledge.find(x=>x.id===s.id);if(!k)return '<div class="work-empty">这句话暂无可核实的知识匹配。可继续选择其他句子。</div>';
 let candidates=contextualMatches(e,s,ms),m=ms.find(x=>matchKey(x)===s.match)||candidates.find(x=>x.knowledgeId===s.id),l=state.knowledgeLinks.find(x=>x.knowledgeId===k.id),g=grammarRule(k);
 const meaning=k.meaning?.trim(),condition=k.condition?.trim();
 const source=k.sources.map(src=>'<div class="work-source"><div>'+esc(src.title||src.file||'个人资料')+(src.page?' · P.'+esc(src.page):'')+'</div>'+(src.resourceId?'<div class="toolbar">'+button('pdfView','预览第 '+(src.page||1)+' 页','data-id="'+esc(src.resourceId)+'" data-page="'+(src.page||1)+'"')+button('pdfDownload','下载 PDF','data-id="'+esc(src.resourceId)+'"')+'</div>':'')+'</div>').join('');
 const choice=candidates.length>1?'<div class="work-choices"><h3>本句关联知识 · '+candidates.length+'</h3>'+candidates.map(x=>{let entry=state.knowledge.find(y=>y.id===x.knowledgeId);return button('workPick',entry?.title||'知识','data-match="'+esc(matchKey(x))+'" class="'+(x.knowledgeId===k.id?'active':'')+'"')}).join('')+'</div>':'';
 const contextual=m?'<section class="work-context"><small>'+esc(matchLabels[m.status]||m.status)+' · '+esc(vn([originals(e),...e.versions].find(v=>key(v)===m.version)))+'</small><p class="work-quote">'+esc(m.quote)+'</p><p>'+esc(m.reason)+'</p>'+button('workLocate','定位原句','class="textbtn"')+button('rejectMatch','不适用此关联','data-match-key="'+esc(matchKeyStable(m))+'" class="textbtn"')+(m.replacement?'<small>导入批改建议（请核对）</small><p>'+esc(m.replacement)+'</p>':'')+'</section>':'<p class="muted">尚无当前句子定位证据，仅显示资料内容。</p>';
 const traces=versionsOf(e).map(v=>{let entries=ms.filter(x=>x.knowledgeId===k.id&&x.version===key(v));return '<div class="work-trace"><small>'+esc(vn(v))+'</small>'+(entries.length?entries.map(x=>button('workTrace',x.quote,'data-match="'+esc(matchKey(x))+'" title="'+esc(matchLabels[x.status]||x.status)+'" class="textbtn"')).join(''):'<span class="muted">暂无匹配证据</span>')+'</div>'}).join('');
 return '<div class="work-detail-body"><div class="work-detail-title"><small>'+esc(knowledgeKind(k))+'</small><h2>'+esc(k.title)+'</h2></div>'+contextual+choice+'<p class="work-expression">'+esc(k.text)+'</p>'+(meaning?'<p>'+esc(meaning)+'</p>':'')+(condition&&condition!==meaning?'<section class="work-section"><h3>适用条件</h3><p>'+esc(condition)+'</p></section>':'')+(g?'<details class="work-section"><summary>规则与补充示例（非 PDF 原文）</summary><p>'+esc(g.structure)+'</p>'+(g.condition!==condition?'<p>'+esc(g.condition)+'</p>':'')+'<p class="grammar-wrong">✗ '+esc(g.wrong)+'</p><p class="grammar-right">✓ '+esc(g.right)+'</p></details>':'')+'<section class="work-section"><h3>资料来源</h3>'+(source||'<p class="muted">尚未提供来源</p>')+'</section>'+button('knowledgeSave',l?.saved?'已收藏 · 取消收藏':'收藏至笔记本','data-k="'+esc(k.id)+'" class="primary work-save"')+(l?.saved?'<details class="work-section"><summary>个人笔记与掌握状态</summary><form id="workKnowledgeMemo" data-k="'+esc(k.id)+'"><label>笔记<textarea name="memo" rows="3">'+esc(l.memo)+'</textarea></label><label>掌握状态<select name="mastery">'+['已收藏','已理解','能回忆','已应用','稳定掌握'].map(x=>'<option '+(x===l.mastery?'selected':'')+'>'+x+'</option>').join('')+'</select></label><button>保存笔记</button></form></details>':'')+'<details class="work-section"><summary>本篇跨版本追踪</summary>'+traces+'</details><details class="work-section"><summary>历史作文引用</summary>'+referenceRows(knowledgeReferences(k.id).filter(x=>x.e.id!==e.id))+'</details></div>';
}
function renderKnowledgeDrawer(){
 let old=document.querySelector('#knowledge-drawer');
 if(!drawerState||page!=='detail'||tab!=='compare'){old?.remove();document.body.classList.remove('knowledge-drawer-open');return}
 let el=old||document.createElement('aside');el.id='knowledge-drawer';el.className='knowledge-drawer';el.setAttribute('aria-label','知识详情');let scroll=old?.scrollTop||0;
 el.innerHTML='<div class="drawer-head"><strong>知识详情</strong>'+button('knowledgePanelClose','关闭','aria-label="关闭知识详情" class="textbtn"')+'</div>'+detailKnowledgeContent(active(),drawerState);
 if(!old)document.body.append(el);document.body.classList.add('knowledge-drawer-open');el.scrollTop=scroll;
}
function workList(e,v,ms){
 let entries=ms.filter(m=>m.version===key(v)&& (workFilter==='all'||matchGroup(m)===workFilter)&&(workPart==='all'||matchRole(v,m)===workPart));
 let visible=entries.filter((m,i,a)=>a.findIndex(x=>x.knowledgeId===m.knowledgeId&&x.start===m.start&&x.end===m.end&&x.status===m.status)===i);
 return '<div class="work-list-head"><h3>本版本关联 · '+visible.length+' 处</h3>'+button('contextLibrary','资料库 ↗','class="textbtn"')+'</div><div class="work-filter">'+selectBox('work-filter',workFilter,Object.keys(groupLabels),groupLabels)+selectBox('work-part',workPart,Object.keys(roleLabels),roleLabels)+'</div>'+(visible.length?visible.map(m=>{const k=state.knowledge.find(x=>x.id===m.knowledgeId);return '<button class="work-match '+(workSelected?.match===matchKey(m)?'active':'')+'" data-action="workPick" data-match="'+esc(matchKey(m))+'"><small>'+esc(matchLabels[m.status]||m.status)+' · '+esc(roleLabels[matchRole(v,m)]||'段落未标注')+'</small><strong>'+esc(k?.title)+'</strong><span>'+esc(m.quote)+'</span></button>'}).join(''):'<p class="muted">当前筛选没有知识关联。</p>');
}
function refreshKnowledgeWorkspace(){
 let right=$('#work-right');if(!right||page!=='detail'||tab!=='knowledge')return;const e=active(),v=currentWorkVersion(e),ms=essayMatches(e);
 right.innerHTML='<div class="work-right-head"><h2>关联知识</h2>'+(workSelected?button('workClear','返回全部','class="textbtn"'):'')+'</div>'+(workSelected?detailKnowledgeContent(e,workSelected,ms):'')+workList(e,v,ms);right.scrollTop=0;
}
function knowledgeWorkspace(e){
 let v=currentWorkVersion(e),ms=essayMatches(e),versions=[originals(e),latest(e,6.5),latest(e,7)];const extra=e.versions.filter(x=>!versions.slice(0,3).includes(x));
 return '<div class="work-top"><div class="segments">'+[0,1,2].map(i=>button('workVersion',i===0?'我的原文':i===1?'Band 6.5':i===2?'Band 7.0':'历史版本',(versions[i]?'data-version="'+esc(key(versions[i]))+'"':'disabled')+' class="'+(versions[i]===v?'active':'')+'"')).join('')+(extra.length?'<label class="iteration-work-select"><select id="work-version" aria-label="更多作文版本"><option value="">其他版本</option>'+extra.map(x=>'<option value="'+esc(key(x))+'" '+(x===v?'selected':'')+'>'+esc(versionOption(e,x))+'</option>').join('')+'</select></label>':'')+'</div><div class="toolbar">'+button('toggleNotes',showNotes?'隐藏笔记':'显示笔记')+button('toggleSpelling',showSpelling?'隐藏错词':'显示错词')+((e.rejectedKnowledge||[]).length?button('resetRejected','恢复隐藏关联','class="textbtn"'):'')+'</div></div><div class="knowledge-study reading-grid" data-reading-key="knowledge/'+esc(key(v))+'"><section class="card work-reading"><div class="pane-heading"><h2>'+esc(vn(v))+'</h2><small>'+wordCount(v.text)+' 词</small></div><div class="paragraph-links">'+['intro','overview','body1','body2'].map((r,i)=>button('jumpParagraph',['开头','Overview','Body 1','Body 2'][i],'data-version="'+esc(key(v))+'" data-role="'+r+'"')).join('')+'</div><p class="muted work-hint">点击虚线查看知识，选中文字仍可高亮和记笔记。</p><div class="essaytext" data-version="'+esc(key(v))+'">'+tagged(e,v,[[v.text,'']],ms.filter(m=>m.version===key(v)))+'</div></section><aside class="card work-right" id="work-right"><div class="work-right-head"><h2>关联知识</h2>'+(workSelected?button('workClear','返回全部','class="textbtn"'):'')+'</div>'+(workSelected?detailKnowledgeContent(e,workSelected,ms):'')+workList(e,v,ms)+'</aside></div>';
}



function jumpLibraryPage(i){
 const pages=Math.max(1,Math.ceil(libraryResults().length/24));
 if(!Number.isInteger(i)||i<0||i>=pages)return;
 libPage=i;libSelected=null;libMobileDetail=false;render();
 document.querySelector('.library-list')?.scrollIntoView({block:'start'});
}
function librarySources(){
 const groups=new Map();
 for(const k of state.knowledge.filter(k=>!k.deleted)){
  for(const src of k.sources.length?k.sources:[{}]){
   const key=src.resourceId?'id:'+src.resourceId:'name:'+(src.file||src.title||'');
   if(!groups.has(key))groups.set(key,{key,label:state.resources.find(r=>r.id===src.resourceId)?.name||src.file||src.title||'无来源',ids:[]});
   const g=groups.get(key);if(!g.ids.includes(k.id))g.ids.push(k.id);
  }
 }
 return [...groups.values()].sort((a,b)=>a.label.localeCompare(b.label));
}
function libraryManageDialog(){
 const active=state.knowledge.filter(k=>!k.deleted),kinds=[...new Set(active.map(knowledgeKind))].sort(),sources=librarySources(),n=state.knowledge.length-active.length;
 showDialog('<div class="dialog-head"><h2>管理知识</h2>'+button('close','关闭')+'</div><p class="muted">当前 '+active.length+' 条有效知识。删除只移入回收站，原始 PDF、作文、笔记、错词均保留。</p><div class="lib-manage-group"><h3>按分类删除</h3><div class="lib-manage-line"><select id="delete-category" aria-label="删除分类">'+kinds.map(k=>'<option value="'+esc(k)+'">'+esc(k)+'（'+active.filter(x=>knowledgeKind(x)===k).length+'）</option>').join('')+'</select>'+button('libDeleteCategory','删除分类','class="danger" '+(kinds.length?'':'disabled'))+'</div></div><div class="lib-manage-group"><h3>按来源删除</h3><p class="muted">包含关联此来源的所有知识（含多来源条目），不删除 PDF 文件。</p><div class="lib-manage-line"><select id="delete-source" aria-label="删除来源">'+sources.map(g=>'<option value="'+esc(g.key)+'">'+esc(g.label)+'（'+g.ids.length+'）</option>').join('')+'</select>'+button('libDeleteSource','删除来源知识','class="danger" '+(sources.length?'':'disabled'))+'</div></div><div class="lib-manage-group lib-danger-zone"><h3>全部知识</h3><p>不受当前筛选条件影响，需要双重确认。</p>'+button('libDeleteAll','一键删除全部','class="danger" '+(active.length?'':'disabled'))+'</div><div class="toolbar">'+button('libTrash','知识回收站（'+n+'）')+'</div>');
}
function libraryDeleteConfirm(ids,label,all=false){
 const set=new Set(ids),items=state.knowledge.filter(k=>!k.deleted&&set.has(k.id));
 if(!items.length){toast('没有可删除的知识');return;}
 libDeletePending={ids:items.map(k=>k.id),label,phrase:all?'删除全部':'删除'};
 showDialog('<div class="dialog-head"><h2>确认删除 · 第 1 步 / 2</h2>'+button('close','关闭')+'</div><p>范围：'+esc(label)+'。将 '+items.length+' 条知识移入回收站。</p><ul>'+items.slice(0,5).map(k=>'<li>'+esc(k.title)+'</li>').join('')+(items.length>5?'<li>另有 '+(items.length-5)+' 条</li>':'')+'</ul><p class="muted">不会删除原始 PDF、历史作文、笔记、错词或已保存的作文改写。可在回收站恢复。</p><div class="toolbar">'+button('close','取消')+button('libDeleteNext','继续确认','class="danger"')+'</div>');
}
function libraryDeleteSecond(){
 if(!libDeletePending)return;
 const {ids,label,phrase}=libDeletePending;
 showDialog('<div class="dialog-head"><h2>最终确认 · 第 2 步 / 2</h2>'+button('close','关闭')+'</div><p>即将删除 '+esc(label)+'，共 '+ids.length+' 条。</p><label>请输入「'+phrase+'」<input id="lib-delete-phrase" autocomplete="off" autofocus></label><div class="toolbar">'+button('close','取消')+button('libDeleteCommit','确认删除','class="danger" disabled')+'</div>');
 let input=dialog.querySelector('#lib-delete-phrase'),commit=dialog.querySelector('[data-action="libDeleteCommit"]');
 input.addEventListener('input',()=>{commit.disabled=input.value!==phrase});
 input.focus();
}
async function commitLibraryDelete(){
 if(libraryBusy||!libDeletePending||dialog.querySelector('#lib-delete-phrase')?.value!==libDeletePending.phrase)return;
 const pending=libDeletePending,copy=structuredClone(state);
 const count=archiveKnowledge(copy,pending.ids,pending.label);
 libraryBusy=true;dialog.inert=true;
 try{if(await save(copy)){state=copy;libDeletePending=null;libChecked.clear();libBatch=false;libSelected=null;libMobileDetail=false;libPage=0;dialog.close();render();toast('已移入回收站 '+count+' 条知识')}}finally{libraryBusy=false;dialog.inert=false}
}
function libraryTrashDialog(){
 const entries=state.knowledge.filter(k=>k.deleted).sort((a,b)=>String(b.deletedAt||'').localeCompare(String(a.deletedAt||'')));
 showDialog('<div class="dialog-head"><h2>知识回收站 · '+entries.length+' 条</h2>'+button('close','关闭')+'</div><p class="muted">恢复后重新参与匹配；与现有知识重复的条目将留在回收站，不覆盖新知识。</p><div class="toolbar">'+button('libRestoreAll','恢复全部','class="primary" '+(entries.length?'':'disabled'))+'</div><div class="lib-trash-list">'+(entries.length?entries.map(k=>'<div class="trash-row"><div><strong>'+esc(k.title)+'</strong><small>'+esc(knowledgeKind(k))+' · '+esc(k.deletedReason||'历史归档')+'</small><small>'+esc(k.text)+'</small></div>'+button('libRestoreOne','恢复','data-k="'+esc(k.id)+'"')+'</div>').join(''):'<p class="empty">回收站为空</p>')+'</div>');
}
async function libraryRestore(ids){
 if(libraryBusy)return;
 const copy=structuredClone(state),result=restoreKnowledge(copy,ids);
 if(!result.restored){toast(result.skipped?'与有效知识重复，未恢复':'没有可恢复的知识');return;}
 libraryBusy=true;dialog.inert=true;
 try{if(await save(copy)){state=copy;libPage=0;libSelected=null;render();libraryTrashDialog();toast('已恢复 '+result.restored+' 条'+(result.skipped?' · 重复跳过 '+result.skipped+' 条':''))}}finally{libraryBusy=false;dialog.inert=false}
}

function evidenceAttrs(e,m){return 'data-id="'+esc(e.id)+'" data-version="'+esc(m.version)+'" data-start="'+m.start+'" data-end="'+m.end+'"'}
function localReview(e,v,ms){
 const entries=ms.filter(m=>m.version===key(v)).sort((a,b)=>a.start-b.start||a.status.localeCompare(b.status));
 const row=m=>{const k=state.knowledge.find(x=>x.id===m.knowledgeId);if(!k)return '';return '<article class="knowledge-evidence"><div class="knowledge-evidence-meta"><span>'+esc(matchLabels[m.status])+'</span><span>'+esc(knowledgeKind(k))+'</span></div><p class="evidence-quote">'+esc(m.sentence||m.quote)+'</p><strong>'+esc(k.title)+'</strong><p class="knowledge-expression">'+esc(k.text)+'</p><small>'+esc(m.reason)+'</small>'+(m.replacement?'<p>批改建议：'+esc(m.replacement)+'</p>':'')+'<div class="toolbar">'+button('knowledgeEvidence','定位句子',evidenceAttrs(e,m))+button('knowledgeOpen','查看知识','data-k="'+esc(k.id)+'" data-version="'+esc(m.version)+'" data-start="'+m.start+'" data-end="'+m.end+'"')+'</div></article>'};
 return '<section class="knowledge-workbench pane-knowledge" aria-label="'+esc(vn(v))+'知识关联"><div class="pane-knowledge-head"><h3>关联知识 <span>'+entries.length+'</span></h3>'+button('contextLibrary','资料库 ↗','class="textbtn"')+'</div><p class="muted">仅依据当前资料库；匹配不等于正确使用。</p><div class="knowledge-version-group">'+(entries.length?entries.slice(0,3).map(row).join('')+(entries.length>3?'<details class="more-evidence"><summary>其余 '+(entries.length-3)+' 条关联</summary>'+entries.slice(3).map(row).join('')+'</details>':''):'<p class="empty">暂无准确关联，可查看适用题型的资料。</p>')+'</div></section>';
}
function grammarBlock(k){
 const g=grammarRule(k);if(!g)return '';
 return '<section class="lib-detail-section grammar-rule"><h3>'+(g.id==='numeric'?'数值表达规则':'语法结构')+'（本地学习说明）</h3><p>'+esc(g.structure)+'</p><p>'+esc(g.condition)+'</p><h3>正误示例（补充示例，非 PDF 原文）</h3><p class="grammar-wrong">✗ '+esc(g.wrong)+'</p><p class="grammar-right">✓ '+esc(g.right)+'</p></section>';
}
function knowledgeReferences(id){
 if(!state.knowledge.some(k=>k.id===id&&!k.deleted))return [];
 return live().flatMap(e=>{
 return essayMatches(e).filter(m=>m.knowledgeId===id&&m.status!=='opportunity').map(m=>({e,m}))
 });
}
function referenceRows(refs){
 return refs.length?refs.map(({e,m})=>'<div class="lib-reference"><strong>'+esc(e.review.essay.title)+'</strong><small>'+esc(vn([originals(e),...e.versions].find(v=>key(v)===m.version)))+' · '+esc(matchLabels[m.status])+'</small><p>'+esc(m.quote)+'</p>'+button('knowledgeEvidence','定位作文原句',evidenceAttrs(e,m)+' data-k="'+esc(m.knowledgeId||'')+'"')+'</div>').join(''):'<p class="muted">暂无可定位的知识引用。</p>';
}

// V1.4.5 iteration workbench. Versions are immutable; editable metadata is stored separately.
function versionOption(e,v){
 if(!v)return '未提供';
 const count=v.target_band?e.versions.filter(x=>x.target_band===v.target_band):[];
 return vn(v)+(count.length>1?' · 第 '+(count.indexOf(v)+1)+' 版':'');
}
function ensurePairFor(e,v){
 if(!v||!e)return;
 if(e.comparePair?.includes(key(v)))return;
 const standard=versionPair({...e,comparePair:null});
 if(!e.comparePair&&standard.includes(v))return;
 const other=v===originals(e)?latest(e,7)||latest(e,6.5)||e.versions.at(-1):originals(e);
 if(other&&other!==v)e.comparePair=v===originals(e)?[key(v),key(other)]:[key(other),key(v)];
}
function versionSelect(e,name,current,omit){
 return '<select name="'+esc(name)+'" required>'+versionsOf(e).filter(v=>key(v)!==omit).map(v=>'<option value="'+esc(key(v))+'" '+(key(v)===current?'selected':'')+'>'+esc(versionOption(e,v))+'</option>').join('')+'</select>';
}
function pairPickerDialog(e){
 const [a,b]=versionPair(e);
 if(e.versions.length===0){personalVersionDialog(e);return}
 showDialog('<div class="dialog-head"><h2>选择对比版本</h2>'+button('close','×','aria-label="关闭"')+'</div><form id="pair-picker-form"><div class="grid"><label>左侧'+versionSelect(e,'left',key(a))+'</label><label>右侧'+versionSelect(e,'right',key(b||e.versions[0]))+'</label></div><div class="toolbar"><button class="primary">开始对比</button>'+button('close','取消')+'</div></form>');
}
function planLinkSelect(e,value){
 const choices=planOptions(state,e);if(!choices.length)return '';
 return '<label>关联构思（可选）<select name="plan"><option value="">暂不关联</option>'+choices.map(x=>'<option value="'+esc(refValue(x.owner,x.plan))+'" '+(refValue(x.owner,x.plan)===value?'selected':'')+'>'+esc(x.label)+'</option>').join('')+'</select></label>';
}
function personalVersionDialog(e,plan=''){
 showDialog('<div class="dialog-head"><h2>添加我的修改稿</h2>'+button('close','×','aria-label="关闭"')+'</div><p class="muted">保存自己的文章版本，不替换独立原文、AI 范文或历史高亮。不自动继承评分。</p><form id="personal-version-form"><label>版本名称<input name="title" maxlength="100" placeholder="我的修改稿 '+(e.versions.filter(v=>v.kind==='personal').length+1)+'"></label><label class="iteration-file">从本地文件读取 TXT / JSON<input id="personal-version-file" type="file" accept=".txt,.json"></label><label>全文<textarea name="text" rows="10" maxlength="30000" required placeholder="粘贴你自己更新的作文…"></textarea></label>'+planLinkSelect(e,plan)+'<div class="toolbar"><button class="primary">保存新版本</button>'+button('close','取消')+'</div></form>');
}
async function loadPersonalVersionFile(f){
 if(!f)return;if(f.size>500000)throw Error('文件超过500KB');
 let text=await f.text(),title='';
 if(/\.json$/i.test(f.name)){
  const x=JSON.parse(text);
  if(x?.format!=='writing-lab-personal-version-1'||typeof x.text!=='string'||(x.essay_id!=null&&x.essay_id!==active()?.id))throw Error('请选择个人修改稿 JSON（不要导入完整 AI 批改文件）');
  text=x.text;title=typeof x.title==='string'?x.title:'';
 }
 if(!text.trim()||text.length>30000)throw Error('全文为空或过长');
 const form=$('#personal-version-form');if(!form)return;form.elements.text.value=text;if(title.trim())form.elements.title.value=title.slice(0,100);toast('已读取全文，请确认后保存');
}
async function submitPersonalVersion(f,d){
 const e=active(),next=structuredClone(state),record=next.essays.find(x=>x.id===e.id),v=makePersonalVersion(record,d.text,d.title,validatePlanRef(state,e,d.plan));
 record.versions.push(v);const previous=versionPair(e)[1];
 const left=previous?.kind==='personal'?key(previous):'original';
 record.comparePair=[left,key(v)];record.position='compare';
 if(await save(next)){state=next;closeKnowledgePanel();dialog.close();sourceVersion=null;tab='compare';render();window.scrollTo(0,0);toast('修改稿已保存 · 原文不变')}
}
function planLinkDialog(e,version){
 const v=versionsOf(e).find(x=>key(x)===version),isOriginal=v===originals(e);
 if(!v||!isOriginal&&v.kind!=='personal')throw Error('仅支持本人文章关联构思');
 const ref=isOriginal?e.originalPlanRef:v.planRef;
 const meta=isOriginal?'':'<label>版本名称<input name="title" maxlength="100" required value="'+esc(v.title)+'"></label>';
 const roles=isOriginal?'':'<details class="version-more"><summary>段落位置（可选）</summary>'+v.paragraphs.map((p,i)=>'<label class="version-role">'+esc(p.text.slice(0,90))+(p.text.length>90?'…':'')+'<select name="role-'+i+'">'+['other',...PLAN_ROLES].map(k=>'<option value="'+k+'" '+(k===p.role?'selected':'')+'>'+esc(PLAN_LABELS[k]||'未标注')+'</option>').join('')+'</select></label>').join('')+'</details>';
 if(isOriginal&&!planOptions(state,e).length&&!ref){toast('请先保存自己的构思');return}
 showDialog('<h2>'+(isOriginal?'关联独立原文与构思':'编辑版本信息')+'</h2><form id="plan-link-form" data-version="'+esc(version)+'">'+meta+planLinkSelect(e,ref?ref.essayId+'/'+ref.planId:'')+roles+'<button class="primary">保存关联</button>'+button('close','取消')+'</form>');
}
function planLabel(owner,p){return '构思 '+(plansOf(owner).findIndex(x=>x.id===p.id)+1)}
function planRefInfo(e,v){
 const ref=v?.kind==='personal'?v.planRef:v===originals(e)?e.originalPlanRef:null;if(!ref)return '';
 const owner=state.essays.find(x=>x.id===ref.essayId),p=owner&&plansOf(owner).find(p=>p.id===ref.planId);
 return p&&!owner.trash?button('planOpen','关联 '+planLabel(owner,p)+' ↗','data-owner="'+esc(owner.id)+'" data-id="'+esc(p.id)+'" class="textbtn"'):'<span class="muted">关联构思暂不可用</span>';
}
function diagnosticHtml(e,type,id){
 const rs=diagnostics(e,type,id);if(!rs.length)return '';
 return '<details class="iteration-diagnostics"><summary>外部 AI 诊断 · '+rs.length+' 次</summary>'+rs.slice().reverse().map(r=>'<section><small>'+esc(r.created?.slice(0,10))+' · 外部 AI 参考</small>'+(r.transcript?'<h4>截图转写（AI，待核对）</h4><p class="iteration-pre">'+esc(r.transcript)+'</p>':'')+r.feedback.map(f=>'<div class="diagnostic-line"><strong>'+esc(PLAN_LABELS[f.role]||'整体')+'</strong><p>'+esc(f.comment)+'</p></div>').join('')+'</section>').join('')+'</details>';
}
function versionExtras(e,v){
 const id=key(v),ref=planRefInfo(e,v);
 if(v.kind!=='personal'&&!ref&&(v!==originals(e)||!planOptions(state,e).length))return '';
 return '<div class="version-extras"><div class="version-meta">'+ref+(v.kind==='personal'?button('planLink','编辑信息 / 关联构思','data-version="'+esc(id)+'" class="textbtn"')+button('versionDone',v.status==='done'?'重新复盘':'标记已复盘','data-version="'+esc(id)+'" class="textbtn"'):(v===originals(e)?button('planLink',ref?'更改构思':'关联构思','data-version="original" class="textbtn"'):'') )+'</div>'+(v.kind==='personal'?'<details class="version-more"><summary>诊断和版本记录</summary><small>个人修改稿 · '+esc(v.created?.slice(0,10))+' · 未继承评分</small><div class="toolbar">'+iterationActions('version_review',id)+'</div>'+diagnosticHtml(e,'version_review',id)+'</details>':'')+'</div>';
}
function iterationActions(type,id){
 const attrs='data-type="'+type+'" data-target="'+esc(id)+'"';
 return button('iterationExport','导出 AI 诊断材料',attrs)+button('iterationImport','导入诊断 JSON',attrs);
}
function ensurePlanDraft(e){
 if(!e.planDraft)e.planDraft=structuredClone(draftOf(e));
 e.planDraft.parts??={};e.planDraft.assets??=[];return e.planDraft;
}
let planTimer,planZoomReturn=null,planSaving=false;
function updatePlanDraft(el){
 const e=active();if(!e)return;const d=ensurePlanDraft(e),field=el.dataset.planField;
 if(field==='text')d.text=el.value;else if(PLAN_ROLES.includes(field))d.parts[field]=el.value;
 clearTimeout(planTimer);planTimer=setTimeout(()=>save(),250);
 
}
function visiblePlanAssets(p){return arr(p?.assets).filter(a=>!a.removedAt)}
function planImages(assets,draft=false,savedPlan=null){
 const visible=assets.filter(a=>!a.removedAt),removed=assets.filter(a=>a.removedAt);
 const gallery=visible.length?'<div class="plan-images">'+visible.map(a=>'<figure><button type="button" class="plan-image" data-action="planZoom" data-id="'+esc(a.id)+'"><img src="'+objUrl(a.blob)+'" alt="'+esc(a.name)+'"></button><figcaption>'+esc(a.name)+(draft?button('planRemoveDraftImage','移除','data-id="'+esc(a.id)+'" class="textbtn danger"'):savedPlan?button('planRemoveSavedImage','移除截图','data-plan="'+esc(savedPlan)+'" data-id="'+esc(a.id)+'" class="textbtn danger" aria-label="移除截图 '+esc(a.name)+'"'):'')+'</figcaption></figure>').join('')+'</div>':'';
 const trash=savedPlan&&removed.length?'<details class="plan-image-trash"><summary>已移除截图 · '+removed.length+' 张（可恢复）</summary>'+removed.map(a=>'<div class="plan-image-trash-row"><span>'+esc(a.name)+'</span>'+button('planRestoreSavedImage','恢复截图','data-plan="'+esc(savedPlan)+'" data-id="'+esc(a.id)+'" aria-label="恢复截图 '+esc(a.name)+'"')+'</div>').join('')+'</details>':'';
 return gallery+trash;
}
async function setSavedPlanImageRemoved(e,planId,assetId,removed){
 if(!e||planSaving)return;clearTimeout(planTimer);planSaving=true;
 try{
  const next=structuredClone(state),record=next.essays.find(x=>x.id===e.id&&!x.trash),p=plansOf(record||{}).find(x=>x.id===planId),a=arr(p?.assets).find(x=>x.id===assetId);
  if(!a)throw Error('截图不存在');if(!!a.removedAt===removed)return;
  if(removed)a.removedAt=new Date().toISOString();else delete a.removedAt;
  const scroll=scrollY,openPlans=[...document.querySelectorAll('.plan-record[open]')].map(x=>x.id);
  if(await save(next)){
   state=next;render();const h=$('#plan-history');if(h)h.open=true;
   for(const id of openPlans){const el=document.getElementById(id);if(el)el.open=true}
   const row=document.getElementById('plan-'+planId);if(row){row.open=true;if(removed){const trash=row.querySelector('.plan-image-trash');if(trash)trash.open=true}}
   requestAnimationFrame(()=>window.scrollTo(0,scroll));
   toast(removed?'截图已移除，可在已移除截图中恢复；构思和作文关联不变':'截图已恢复');
  }
 }finally{planSaving=false}
}
function planLinks(e,p){
 return live().filter(x=>sameQuestion(x,e)).flatMap(owner=>versionsOf(owner).map(v=>({owner,v,ref:v===originals(owner)?owner.originalPlanRef:v.planRef}))).filter(x=>x.ref?.essayId===e.id&&x.ref?.planId===p.id);
}
function personalPlanHtml(e){
 const d=draftOf(e),ps=plansOf(e);
 return '<section class="personal-plan"><div class="iteration-head"><div><h2>我的构思</h2><p class="muted">先记录思路，再保存为版本；上传截图也可以独立保存。</p></div><span id="plan-save-status" class="muted">草稿自动保存</span></div>'+
 '<textarea id="plan" data-plan-field="text" rows="3" maxlength="30000" placeholder="记录趋势、极值、分组等草稿…">'+esc(d.text)+'</textarea><details class="plan-structured" '+(PLAN_ROLES.some(k=>d.parts?.[k])?'open':'')+'><summary>按四段整理（可选）</summary><div class="plan-fields">'+PLAN_ROLES.map(k=>'<label>'+PLAN_LABELS[k]+'<textarea data-plan-field="'+k+'" rows="3" maxlength="7000">'+esc(d.parts?.[k]||'')+'</textarea></label>').join('')+'</div></details>'+
 planImages(arr(d.assets),true)+'<div class="plan-upload-zone"><label class="button iteration-file">＋ 上传 / 拖入构思截图<input id="plan-upload" type="file" accept="image/png,image/jpeg,image/webp" multiple></label><small>可直接粘贴截图 · 每张最多 10MB</small></div><div class="toolbar"><button class="primary" type="button" data-action="planSave">保存为新构思</button></div>'+
 (ps.length?'<details id="plan-history" class="plan-history" '+(ps.length===1?'open':'')+'><summary>已保存构思 · '+ps.length+' 版</summary>'+ps.map((p,i)=>{let links=planLinks(e,p);return '<details class="plan-record" id="plan-'+esc(p.id)+'" '+(i===ps.length-1?'open':'')+'><summary><strong>构思 '+(i+1)+'</strong><small>'+esc(p.created.slice(0,10))+' · '+visiblePlanAssets(p).length+' 张截图'+(links.length?' · '+links.length+' 个写作版本':'')+'</small></summary>'+(p.text?'<p class="iteration-pre">'+esc(p.text)+'</p>':'')+PLAN_ROLES.filter(k=>p.parts?.[k]).map(k=>'<div class="diagnostic-line"><strong>'+PLAN_LABELS[k]+'</strong><p>'+esc(p.parts[k])+'</p></div>').join('')+planImages(arr(p.assets),false,p.id)+ (links.length?'<div class="plan-related"><small>关联写作</small>'+links.map(x=>button('versionOpen',vn(x.v)+' ↗','data-owner="'+esc(x.owner.id)+'" data-version="'+esc(key(x.v))+'" class="textbtn"')).join('')+'</div>':'')+'<div class="toolbar">'+button('personalVersion','据此添加修改稿','data-plan="'+esc(refValue(e,p))+'" class="primary"')+button('planCompare','对照构思 / 作文','data-id="'+esc(p.id)+'"')+button('planCopy','基于此构思继续修改','data-id="'+esc(p.id)+'"')+'</div><details class="version-more"><summary>外部 AI 诊断</summary><div class="toolbar">'+iterationActions('plan_review',p.id)+'</div>'+diagnosticHtml(e,'plan_review',p.id)+'</details></details>'}).reverse().join('')+'</details>':'')+'</section>';
}
async function submitPlan(e){
 if(planSaving)return;clearTimeout(planTimer);planSaving=true;try{const next=structuredClone(state),record=next.essays.find(x=>x.id===e.id),p=savePlan(record,draftOf(record));
 if(await save(next)){state=next;render();document.getElementById('plan-history').open=true;toast('新构思已保存')}}finally{planSaving=false}
}
async function addPlanImages(e,fs){
 if(!e||!fs.length)return;const assets=[];
 for(const f of fs)assets.push(await imageAsset(f.name||'构思截图.png',new Uint8Array(await f.arrayBuffer())));
 const draft=ensurePlanDraft(e);if(draft.assets.length+assets.length>10)throw Error('一个构思最多10张截图');
 draft.assets.push(...assets);await persistRender();toast('截图已加入构思草稿');
}
async function copyPlanToDraft(e,id){
 const p=plansOf(e).find(p=>p.id===id),d=draftOf(e);if(!p)throw Error('构思不存在');
 if((planText(d).trim()||d.assets.length)&&!confirm('用已保存的构思填充当前未提交草稿？已保存的历史版本不受影响。'))return;
 e.planDraft={text:p.text,parts:structuredClone(p.parts),assets:visiblePlanAssets(p).map(a=>({...a,id:uid()}))};await persistRender();$('#plan')?.focus();
}
function planCompareDialog(e,id){
 const p=plansOf(e).find(p=>p.id===id);if(!p)throw Error('构思不存在');
 const alternatives=plansOf(e).filter(x=>x.id!==id);
 showDialog('<h2>对照 '+esc(planLabel(e,p))+'</h2><form id="plan-compare-form" data-id="'+esc(id)+'"><label>对照对象<select name="other">'+(alternatives.length?'<optgroup label="其他构思">'+alternatives.map(x=>'<option value="plan:'+esc(x.id)+'">'+esc(planLabel(e,x))+'</option>').join('')+'</optgroup>':'')+'<optgroup label="作文版本">'+versionsOf(e).map(v=>'<option value="essay:'+esc(key(v))+'">'+esc(versionOption(e,v))+'</option>').join('')+'</optgroup></select></label><div class="toolbar"><button class="primary">查看对照</button>'+button('close','取消')+'</div></form>');
}
function showPlanComparison(f,d){
 const e=active(),p=plansOf(e).find(p=>p.id===f.dataset.id),[type,id]=d.other.split(':'),other=type==='plan'?plansOf(e).find(p=>p.id===id):versionsOf(e).find(v=>key(v)===id);
 if(!p||!other)throw Error('对照对象不存在');
 const rows=PLAN_ROLES.map(k=>'<div class="plan-compare-row"><h3>'+PLAN_LABELS[k]+'</h3><div class="plan-compare-grid"><div>'+esc(p.parts?.[k]||'未单独标注')+'</div><div>'+esc(type==='plan'?other.parts?.[k]||'未单独标注':other.paragraphs?.filter(x=>x.role===k).map(x=>x.text).join('\n\n')||'未标注对应段落')+'</div></div></div>').join('');
 const structured=PLAN_ROLES.some(k=>p.parts?.[k])||(type==='plan'&&PLAN_ROLES.some(k=>other.parts?.[k]));const full=(p)=>'<p class="iteration-pre">'+esc(p.text||'')+'</p>'+planImages(arr(p.assets));const right=type==='plan'||!structured?full(other):'<p class="iteration-pre">'+esc(other.paragraphs?.filter(x=>!PLAN_ROLES.includes(x.role)).map(x=>x.text).join('\n\n')||'正文按段落显示于下方')+'</p>';
 showDialog('<div class="dialog-head"><h2>构思对照</h2>'+button('close','关闭')+'</div><div class="plan-compare-grid"><section><h3>'+esc(planLabel(e,p))+'</h3>'+full(p)+'</section><section><h3>'+esc(type==='plan'?planLabel(e,other):vn(other))+'</h3>'+right+'</section></div><p class="muted">按明确标注的段落对照。图片不做本地 OCR，未标注的内容不自动推断。</p>'+(structured?rows:''));
}
function allEssayAssets(e){
 return [...e.assets,...plansOf(e).flatMap(p=>arr(p.assets)),...arr(e.planDraft?.assets)];
}
function validateIterationBackup(e){
 const isID=x=>typeof x==='string'&&/^[a-f0-9-]{36}$/.test(x);
 if(e.plans!==undefined&&(!Array.isArray(e.plans)||e.plans.some(p=>!isID(p.id)||typeof p.text!=='string'||!Array.isArray(p.assets)||typeof p.created!=='string')))throw Error('构思版本备份格式无效');
 if(e.planDraft!==undefined&&(!e.planDraft||typeof e.planDraft.text!=='string'||!Array.isArray(e.planDraft.assets)))throw Error('构思草稿备份格式无效');
 if(e.iterationReviews!==undefined&&(!Array.isArray(e.iterationReviews)||e.iterationReviews.some(r=>!isID(r.id)||!Array.isArray(r.feedback)||!targetOf(e,r.type,r.targetId))))throw Error('诊断版本备份格式无效');
 if(e.manualKnowledge!==undefined&&!Array.isArray(e.manualKnowledge))throw Error('个人关联备份格式无效');
 const seen=new Set();for(const a of allEssayAssets(e)){if(seen.has(a.id))throw Error('备份包含重复的附件 ID');seen.add(a.id)}
}
function mergeIteration(a,b){
 if(a.review.original.text!==b.review.original.text)return;
 for(const k of ['versions','plans','iterationReviews'])if(b[k]?.length){a[k]??=[];for(const x of b[k])if(!a[k].some(y=>(y.localId||y.id)===(x.localId||x.id)))a[k].push(x)}
 if(!a.planDraft&&b.planDraft&&!a.personalPlan)a.planDraft=b.planDraft;
 if(b.manualKnowledge?.length){a.manualKnowledge??=[];for(const m of b.manualKnowledge)if(!a.manualKnowledge.some(x=>matchKeyStable(x)===matchKeyStable(m)))a.manualKnowledge.push(m)}
}
function iterationImportDialog(e,type,id){
 if(!targetOf(e,type,id))throw Error('目标版本不存在');
 showDialog('<div class="dialog-head"><h2>导入当前版本诊断</h2>'+button('close','×','aria-label="关闭"')+'</div><p class="muted">只接收带有当前作文 ID、版本 ID 及完全一致原文快照的 JSON。不会覆盖原始构思或修改稿。</p><input id="iteration-review-file" type="file" accept=".json" data-type="'+esc(type)+'" data-target="'+esc(id)+'"><div id="iteration-preview"></div>'+button('close','取消'));
}
let iterationImportDraft=null;
async function previewIterationReview(e,f){
 if(!f)return;iterationImportDraft=null;$('#iteration-preview').textContent='';
 if(f.size>2000000)throw Error('诊断 JSON 超过2MB');
 const payload=JSON.parse(await f.text()),el=$('#iteration-review-file');if(payload.type!==el.dataset.type||payload.target_id!==el.dataset.target)throw Error('诊断文件与当前打开的版本不匹配');
 const validated=validateReviewPayload(payload,e,state);
 iterationImportDraft={essayId:e.id,payload,validated};
 $('#iteration-preview').innerHTML='<div class="iteration-preview"><strong>已校验目标与引用</strong><p>'+validated.feedback.length+' 条反馈 · '+validated.knowledge.length+' 条知识引用 · '+validated.spelling.length+' 处拼写记录</p>'+validated.feedback.map(f=>'<p>'+esc(PLAN_LABELS[f.role]||'整体')+'：'+esc(f.comment)+'</p>').join('')+button('iterationCommit','确认添加诊断','class="primary"')+'</div>';
}
async function commitIterationReview(e){
 if(iterationImportDraft?.essayId!==e.id)throw Error('请重新选择诊断文件');
 const {payload}=iterationImportDraft,validated=validateReviewPayload(payload,e,state),next=structuredClone(state),r=next.essays.find(x=>x.id===e.id);
 r.iterationReviews??=[];if(r.iterationReviews.some(x=>x.type===payload.type&&x.targetId===payload.target_id&&JSON.stringify(x.feedback)===JSON.stringify(validated.feedback)&&JSON.stringify(x.knowledge)===JSON.stringify(validated.knowledge)&&JSON.stringify(x.spelling)===JSON.stringify(validated.spelling)&&x.transcript===validated.transcript))throw Error('相同的诊断已经导入');
 r.iterationReviews.push({...validated,type:payload.type,targetId:payload.target_id});if(await save(next)){state=next;iterationImportDraft=null;dialog.close();render();toast('诊断已追加，原始内容未修改')}
}
async function exportIterationContext(e,type,id){
 const t=targetOf(e,type,id);if(!t)throw Error('目标版本不存在');
 const context={format:'writing-lab-iteration-context-1',type,essay_id:e.id,target_id:id,source_text:type==='plan_review'?planText(t):t.text,question:e.review.question.prompt,question_forms:e.review.question.forms,question_logic:e.review.question.logic,paragraphs:type==='plan_review'?t.parts:t.paragraphs,knowledge:candidates(state,e).map(k=>({id:k.id,title:k.title,text:k.text,meaning:k.meaning,condition:k.condition,sources:k.sources.map(s=>({title:s.title,page:s.page})),functions:k.functions,parts:k.parts})),instruction:'请读取 iteration-prompt.txt，仅输出 writing-lab-iteration-1 JSON，保留准确目标和原文快照；不得上传到网站或替换源文本。'};
 const entries=[['context.json',JSON.stringify(context,null,2)],['AI-prompt.txt',await fetch('./iteration-prompt.txt?v=1.4.5.1').then(r=>{if(!r.ok)throw Error('无法读取诊断指令');return r.text()})]];
 for(const [i,a] of e.assets.entries())entries.push(['question-'+(i+1)+'.'+(a.blob.type.split('/')[1]||'png'),await a.blob.arrayBuffer()]);
 if(type==='plan_review')for(const [i,a] of visiblePlanAssets(t).entries())entries.push(['plan-'+(i+1)+'.'+(a.blob.type.split('/')[1]||'png'),await a.blob.arrayBuffer()]);
 const blob=zip(entries);if(blob.size>50*1024*1024)throw Error('诊断材料超过50MB，请单独准备图片');
 dl(blob,'Writing_Lab_'+type+'_'+today()+'.zip');toast('已导出本地材料，是否交给外部 AI 由你决定');
}
let manualAnchor=null;
function manualLinkDialog(){
 if(!selection)throw Error('请先选中正文');manualAnchor={...selection,essayId:selected};
 showDialog('<div class="dialog-head"><h2>关联学习资料</h2>'+button('close','×','aria-label="关闭"')+'</div><blockquote class="selected-quote">'+esc(selection.quote)+'</blockquote><label>查找知识<input id="manual-link-search" placeholder="搜索英文、中文或写作功能"></label><div id="manual-link-results"></div>'+button('close','取消'));
 renderManualLinkResults(selection.quote);
}
function renderManualLinkResults(q){
 const box=$('#manual-link-results'),e=active();if(!box||!e)return;
 let term=q.trim().toLowerCase(),hits=state.knowledge.filter(k=>!k.deleted&&(!term||[k.text,k.title,k.meaning,...arr(k.functions)].join(' ').toLowerCase().includes(term)));
 if(!hits.length&&q===manualAnchor?.quote)hits=candidates(state,e);
 box.innerHTML='<p class="muted">'+hits.length+' 条候选'+(hits.length>20?' · 输入关键词缩小范围':'')+'</p>'+hits.slice(0,20).map(k=>'<button type="button" class="manual-link-result" data-action="manualLinkPick" data-k="'+esc(k.id)+'"><strong>'+esc(k.title)+'</strong><span>'+esc(k.text)+'</span><small>'+esc(k.condition||'请核对适用条件')+'</small></button>').join('');
}
async function manualLinkPick(id){
 const e=active(),a=manualAnchor,v=versionsOf(e).find(v=>key(v)===a?.versionLocal);if(!a||a.essayId!==e.id||!v||v.text.slice(a.start,a.end)!==a.quote||!state.knowledge.some(k=>k.id===id&&!k.deleted))throw Error('选区或资料已失效');
 const m={version:a.versionLocal,knowledgeId:id,start:a.start,end:a.end,quote:a.quote};e.manualKnowledge??=[];
 if(!e.manualKnowledge.some(x=>matchKeyStable(x)===matchKeyStable(m)))e.manualKnowledge.push(m);
 e.rejectedKnowledge=(e.rejectedKnowledge||[]).filter(x=>x!==matchKeyStable(m));
 dialog.close();manualAnchor=null;selection=null;getSelection()?.removeAllRanges();showKnowledge=true;await persistRender();toast('已建立个人知识关联');
}
document.addEventListener('paste',async ev=>{
 if(page!=='detail'||tab!=='question'||dialog.open)return;
 const fs=[...ev.clipboardData.files].filter(f=>f.type.startsWith('image/'));if(!fs.length)return;
 // Paste only when focus is in the personal planning workbench or on its container.
 if(!ev.target.closest('.personal-plan'))return;ev.preventDefault();
 try{await addPlanImages(active(),fs)}catch(err){toast(err.message)}
});

try{schema=await fetch('./schema.json?v=1.4.5.1').then(r=>r.json());db=await openDB();state=normalizeWorkspace(await dbGet(db)||empty());storedRevision=state.workspaceRevision||0;init=true;render()}catch(e){app.textContent='无法启动本地存储：'+e.message}
