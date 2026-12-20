// Feature functions with explicit live dependencies. No implicit application globals.
export function dateSort(__lab,es){return [...es].sort((a,b)=>(b.review.essay.written_at||'').localeCompare(a.review.essay.written_at||'')||String(b.created||'').localeCompare(String(a.created||'')))}

export function archiveChartPreview(__lab,e){
 const assets=__lab.arr(e.assets).filter(a=>a.blob instanceof Blob&&a.blob.size>0&&['image/png','image/jpeg','image/webp'].includes(a.blob.type));
 if(!assets.length)return '<div class="archive-chart-empty"><span aria-hidden="true">▧</span><small>暂无题图</small></div>';
 const first=assets[0];
 return '<button type="button" class="archive-chart-preview" data-action="archiveChart" data-id="'+__lab.esc(e.id)+'" aria-label="预览原始题图：'+__lab.esc(e.review.essay.title)+'（'+assets.length+' 张）"><img loading="lazy" decoding="async" alt="" src="'+__lab.objUrl(first.blob)+'"><span class="archive-chart-count">'+assets.length+' 张 · 放大</span></button>';
}

export function essayRow(__lab,e,withPreview=false){
 let r=e.review,parts=r.essay.title.split(/\s*[｜|]\s*/),title=parts.shift(),sub=parts.join(' | '),current=e.id===__lab.state.last&&e.status!=='done',types=r.question.forms.map(x=>__lab.formNames[x]||x).join(' / ')||'未分类',attrs='data-id="'+__lab.esc(e.id)+'"';
 return '<article class="essay-row'+(withPreview?' essay-row-with-preview':'')+'">'+(withPreview?__lab.archiveChartPreview(e):'')+'<div class="essay-row-copy" role="button" tabindex="0" data-action="open" '+attrs+'><div class="essay-row-title">'+__lab.esc(title)+'</div>'+(sub?'<div class="essay-row-sub">'+__lab.esc(sub)+'</div>':'')+'<div class="essay-row-meta"><span>'+__lab.esc(r.essay.written_at||'日期未填写')+'</span><span>'+__lab.esc(types)+'</span><span>'+__lab.wordCount(r.original.text)+' 词</span></div><div class="essay-row-tags"><span class="essay-state '+(e.status==='done'?'done':'pending')+'">'+(e.status==='done'?'已复盘':'待复盘')+'</span>'+'</div></div><div class="essay-row-actions">'+__lab.button('open',current?'继续复盘':'打开',attrs+' class="essay-open"')+__lab.button('editmeta','编辑',attrs)+__lab.button('trash','删除',attrs+' class="essay-delete" aria-label="删除作文 '+__lab.esc(r.essay.title)+'"')+'</div></article>';
}

export function dashboardPanel(__lab,title,body,action=''){return '<section class="dashboard-panel"><div class="dashboard-panel-head"><h2>'+__lab.esc(title)+'</h2>'+action+'</div>'+body+'</section>'}

export function home(__lab){
 let es=__lab.dateSort(__lab.live()),pending=es.filter(x=>x.status!=='done'),last=es.find(e=>e.id===__lab.state.last)||pending[0]||es[0],errs=__lab.noteLive().filter(n=>n.kind==='error'&&n.confirmed),spell=__lab.spellingGroups(es);
 const types=['line','bar','pie','table','mixed','process','map','diagram'];
 const covered=new Set(es.map(__lab.primaryForm).filter(f=>types.includes(f)));
 const next=pending.find(e=>e.id===__lab.state.last)||pending[0];
 const focus=next?'<section class="next-review"><div><small>继续复盘 · 还有 '+pending.length+' 篇</small><h2>'+__lab.esc(next.review.essay.title.split(/[｜|]/)[0])+'</h2></div>'+__lab.button('open','继续复盘 →','data-id="'+__lab.esc(next.id)+'" class="primary"')+'</section>':'';
 const gaps=types.filter(f=>!covered.has(f));
 const coverage='<div class="coverage-line">'+(gaps.length?'尚未练习 · '+gaps.map(f=>__lab.esc(__lab.formNames[f]||f)).join('、'):'已练习全部 8 种题型')+'</div>';
 let metrics=[['作文档案',es.length,'archive'],['待复盘',pending.length,'archive',true],['题型覆盖',covered.size+'/8','stats']];
 let recent=es.length?es.slice(0,5).map(e=>__lab.essayRow(e)).join(''):'<div class="dashboard-empty"><strong>还没有作文</strong><p>导入 AI 批改 JSON，开始第一次复盘。</p>'+__lab.button('nav','导入作文','data-page="import" class="primary"')+'</div>';
 let target=last?'<div class="goal-context">目标来源 · '+__lab.esc(last.review.essay.title.split(/\s*[｜|]\s*/)[0])+'</div><div class="dashboard-goals">'+__lab.goals(last)+'</div>':'<p class="dashboard-muted">导入批改结果后，显示下一次练习目标。</p>';
 let weakness=errs.length?Object.entries(errs.reduce((a,n)=>{let k=__lab.errorCategory(n.category);a[k]=(a[k]||0)+1;return a},{})).sort((a,b)=>b[1]-a[1]).map(([k,v])=>'<div class="weakness-row"><span>'+__lab.esc(k)+'</span><strong>'+v+'</strong></div>').join(''):'';
 return '<div class="dashboard"><div class="pagehead"><div><h1>学习总览</h1><p>复盘写作记录与下一次练习目标</p></div>'+__lab.button('trashlist','回收站','class="dashboard-secondary"')+'</div>'+focus+'<div class="dashboard-metrics">'+metrics.map(([t,n,route,onlyPending])=>'<button type="button" class="dashboard-metric" data-action="nav" data-page="'+route+'"'+(onlyPending?' data-pending="true"':'')+'><span>'+__lab.esc(t)+'</span><strong>'+n+'</strong><span class="metric-arrow" aria-hidden="true">↗</span></button>').join('')+'</div>'+coverage+'<div class="dashboard-layout"><div>'+__lab.dashboardPanel('最近写作',recent,__lab.button('nav','全部档案 →','data-page="archive" class="dashboard-link"'))+'</div><aside class="dashboard-side">'+__lab.dashboardPanel('下一篇写作目标',target)+(weakness?__lab.dashboardPanel('个人薄弱项',weakness,__lab.button('nav','笔记本 →','data-page="notes" class="dashboard-link"')):'')+'</aside></div></div>';
}

export function resetArchive(__lab,pending=false){__lab.archiveLimit=null;__lab.archiveState=pending?'pending':'all';__lab.archiveForm='all';__lab.archiveNature='all';__lab.archiveQuery='';__lab.query=''}

export function archiveFiltered(__lab){return __lab.archiveLimit!==null||__lab.archiveState!=='all'||__lab.archiveForm!=='all'||__lab.archiveNature!=='all'||!!__lab.query.trim()}

export function archive(__lab){
 let es=__lab.dateSort(__lab.live()),matches=es.filter(e=>(!__lab.archiveLimit||__lab.archiveLimit.includes(e.id))).filter(e=>(__lab.archiveForm==='all'||__lab.primaryForm(e)===__lab.archiveForm)&&(__lab.archiveNature==='all'||__lab.nature(e)===__lab.archiveNature)).filter(e=>(__lab.archiveState==='all'||(__lab.archiveState==='done')===(e.status==='done'))&&(JSON.stringify(e.review.essay).toLowerCase().includes(__lab.query.toLowerCase())||e.review.question.forms.some(f=>f.includes(__lab.query)||(__lab.formNames[f]||'').includes(__lab.query))||e.review.question.logic.join(' ').includes(__lab.query)));
 let filtered=__lab.archiveFiltered();
 return '<div class="dashboard archive-page">'+(__lab.archiveLimit!==null?'<div class="archive-back">'+__lab.button('nav','← 返回学习统计','data-page="stats" class="textbtn"')+'</div>':'')+'<div class="pagehead"><div><h1>写作档案</h1><p>'+es.length+' 篇作文 · 保留独立原文与优化版本</p></div>'+__lab.button('trashlist','回收站','class="dashboard-secondary"')+'</div><div class="archive-search"><input id="search" placeholder="搜索题目、题型、日期" value="'+__lab.esc(__lab.query)+'">'+__lab.button('search','搜索')+__lab.selectBox('archive-form',__lab.archiveForm,['all',...__lab.FORMS,'unknown'],{...__lab.formNames,all:'全部题型'})+__lab.selectBox('archive-nature',__lab.archiveNature,['all','dynamic','static','mixed','nondata','unknown'],__lab.natureNames)+__lab.selectBox('archive-state',__lab.archiveState,['all','pending','done'],{all:'全部状态',pending:'待复盘',done:'已复盘'})+__lab.button('archiveReset','清除筛选','class="archive-reset" '+(!filtered?'disabled':''))+'</div>'+__lab.dashboardPanel(filtered?'筛选结果':'全部作文',matches.length?matches.map(e=>__lab.essayRow(e,true)).join(''):'<div class="dashboard-empty">没有匹配记录'+(filtered?'<p>'+__lab.button('archiveReset','查看全部作文')+'</p>':'')+'</div>','<span class="dashboard-muted">'+(filtered?'显示 '+matches.length+' / '+es.length+' 篇':matches.length+' 篇')+'</span>')+'</div>';
}

export function trashDialog(__lab){
 const trashed=__lab.dateSort(__lab.state.essays.filter(x=>x.trash));
 __lab.showDialog('<div class="trash-head"><h2>回收站</h2>'+__lab.button('close','关闭')+'</div><p class="muted">已删除的作文不会出现在写作档案和复盘统计中，恢复后可继续学习。</p>'+(trashed.length?trashed.map(e=>'<div class="trash-row"><div><strong>'+__lab.esc(e.review.essay.title)+'</strong><small>'+__lab.esc(e.review.essay.written_at||'日期未填写')+'</small></div>'+__lab.button('undoTrash','恢复','data-id="'+__lab.esc(e.id)+'"')+'</div>').join(''):'<div class="dashboard-empty">回收站为空</div>'));
}
