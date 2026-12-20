// Feature functions with explicit live dependencies. No implicit application globals.
export function versionOption(__lab,e,v){
 if(!v)return '未提供';
 const count=v.target_band?e.versions.filter(x=>x.target_band===v.target_band):[];
 return __lab.vn(v)+(count.length>1?' · 第 '+(count.indexOf(v)+1)+' 版':'');
}

export function ensurePairFor(__lab,e,v){
 if(!v||!e)return;
 if(e.comparePair?.includes(__lab.key(v)))return;
 const standard=__lab.versionPair({...e,comparePair:null});
 if(!e.comparePair&&standard.includes(v))return;
 const other=v===__lab.originals(e)?__lab.latest(e,7)||__lab.latest(e,6.5)||e.versions.at(-1):__lab.originals(e);
 if(other&&other!==v)e.comparePair=v===__lab.originals(e)?[__lab.key(v),__lab.key(other)]:[__lab.key(other),__lab.key(v)];
}

export function versionSelect(__lab,e,name,current,omit){
 return '<select name="'+__lab.esc(name)+'" required>'+__lab.versionsOf(e).filter(v=>__lab.key(v)!==omit).map(v=>'<option value="'+__lab.esc(__lab.key(v))+'" '+(__lab.key(v)===current?'selected':'')+'>'+__lab.esc(__lab.versionOption(e,v))+'</option>').join('')+'</select>';
}

export function pairPickerDialog(__lab,e){
 const [a,b]=__lab.versionPair(e);
 if(e.versions.length===0){__lab.personalVersionDialog(e);return}
 __lab.showDialog('<div class="dialog-head"><h2>选择对比版本</h2>'+__lab.button('close','×','aria-label="关闭"')+'</div><form id="pair-picker-form"><div class="grid"><label>左侧'+__lab.versionSelect(e,'left',__lab.key(a))+'</label><label>右侧'+__lab.versionSelect(e,'right',__lab.key(b||e.versions[0]))+'</label></div><div class="toolbar"><button class="primary">开始对比</button>'+__lab.button('close','取消')+'</div></form>');
}

export function planLinkSelect(__lab,e,value){
 const choices=__lab.planOptions(__lab.state,e);if(!choices.length)return '';
 return '<label>关联构思（可选）<select name="plan"><option value="">暂不关联</option>'+choices.map(x=>'<option value="'+__lab.esc(__lab.refValue(x.owner,x.plan))+'" '+(__lab.refValue(x.owner,x.plan)===value?'selected':'')+'>'+__lab.esc(x.label)+'</option>').join('')+'</select></label>';
}

export function personalVersionDialog(__lab,e,plan=''){
 __lab.showDialog('<div class="dialog-head"><h2>添加我的修改稿</h2>'+__lab.button('close','×','aria-label="关闭"')+'</div><p class="muted">保存自己的文章版本，不替换独立原文、AI 范文或历史高亮。不自动继承评分。</p><form id="personal-version-form"><label>版本名称<input name="title" maxlength="100" placeholder="我的修改稿 '+(e.versions.filter(v=>v.kind==='personal').length+1)+'"></label><label class="iteration-file">从本地文件读取 TXT / JSON<input id="personal-version-file" type="file" accept=".txt,.json"></label><label>全文<textarea name="text" rows="10" maxlength="30000" required placeholder="粘贴你自己更新的作文…"></textarea></label>'+__lab.planLinkSelect(e,plan)+'<div class="toolbar"><button class="primary">保存新版本</button>'+__lab.button('close','取消')+'</div></form>');
}

export async function loadPersonalVersionFile(__lab,f){
 if(!f)return;if(f.size>500000)throw Error('文件超过500KB');
 let text=await f.text(),title='';
 if(/\.json$/i.test(f.name)){
  const x=JSON.parse(text);
  if(x?.format!=='writing-lab-personal-version-1'||typeof x.text!=='string'||(x.essay_id!=null&&x.essay_id!==__lab.active()?.id))throw Error('请选择个人修改稿 JSON（不要导入完整 AI 批改文件）');
  text=x.text;title=typeof x.title==='string'?x.title:'';
 }
 if(!text.trim()||text.length>30000)throw Error('全文为空或过长');
 const form=__lab.$('#personal-version-form');if(!form)return;form.elements.text.value=text;if(title.trim())form.elements.title.value=title.slice(0,100);__lab.toast('已读取全文，请确认后保存');
}

export async function submitPersonalVersion(__lab,f,d){
 const e=__lab.active(),next=structuredClone(__lab.state),record=next.essays.find(x=>x.id===e.id),v=__lab.makePersonalVersion(record,d.text,d.title,__lab.validatePlanRef(__lab.state,e,d.plan));
 record.versions.push(v);const previous=__lab.versionPair(e)[1];
 const left=previous?.kind==='personal'?__lab.key(previous):'original';
 record.comparePair=[left,__lab.key(v)];record.position='compare';
 if(await __lab.save(next)){__lab.state=next;__lab.closeKnowledgePanel();__lab.dialog.close();__lab.sourceVersion=null;__lab.tab='compare';__lab.render();window.scrollTo(0,0);__lab.toast('修改稿已保存 · 原文不变')}
}

function draftDialog(l,e,v,mode){
 const id=l.key(v),remove=mode==='remove',snapshot=l.state;
 const linked=(e.iterationReviews||[]).filter(r=>r.type==='version_review'&&r.targetId===id);
 const anchors=snapshot.notes.filter(n=>n.essayId===e.id&&n.versionLocal===id).concat((e.manualKnowledge||[]).filter(m=>m.version===id));
 const copy=linked.length>0||anchors.length>0;
 const title=l.esc(v.title);
 l.showDialog('<div class="dialog-head"><h2>'+(remove?'删除修改稿':'编辑正文')+'</h2>'+l.button('close','取消')+'</div><h3>'+title+'</h3>'+
 (remove?'<p>仅删除这份个人稿，不影响原文、范文、构思或其他修改稿。无法撤销。</p><p>此稿的 '+linked.length+' 份诊断及其错词结果、手动关联将一并移除。个人笔记保留，但无法跳回已删除的正文。</p>':
 '<p class="muted">'+(copy?'此稿有关联笔记、高亮或诊断。保存时将另存一版，原稿和标注保持原样。':'保存后将更新这一稿的正文、字数和对比结果。')+'</p><textarea id="draft-body" aria-label="修改稿正文" rows="14" maxlength="30000">'+l.esc(v.text)+'</textarea>')+
 '<p role="alert" id="draft-error"></p><button type="button" id="draft-commit" class="'+(remove?'danger':'primary')+'">'+(remove?'确认删除此稿':copy?'另存为修订版':'保存正文')+'</button>');
 const commit=l.$('#draft-commit'),error=l.$('#draft-error');
 commit.onclick=async()=>{
  if(commit.disabled)return;
  try{
   if(snapshot!==l.state||l.active()!==e)throw Error('记录已更新，请重新打开修改稿。');
   const next=structuredClone(snapshot),record=next.essays.find(x=>x.id===e.id);
   const index=record.versions.findIndex(x=>x.kind==='personal'&&l.key(x)===id);
   if(index<0)throw Error('未找到个人修改稿');
   if(remove){
    record.versions.splice(index,1);
    if(record.iterationReviews)record.iterationReviews=record.iterationReviews.filter(r=>r.type!=='version_review'||r.targetId!==id);
    if(record.manualKnowledge)record.manualKnowledge=record.manualKnowledge.filter(m=>m.version!==id);
    const other=l.versionPair(e).find(x=>x&&l.key(x)!==id&&l.key(x)!=='original')||record.versions.at(-1);
    if(other)record.comparePair=['original',l.key(other)];else delete record.comparePair;
   }else{
    const text=l.$('#draft-body').value;
    if(text===v.text.replace(/\r\n?/g,'\n'))throw Error('正文没有变化。');
    const fresh=l.makePersonalVersion(record,text,copy?v.title.slice(0,94)+' · 修订':v.title,v.planRef);
    if(fresh.paragraphs.length===v.paragraphs.length)fresh.paragraphs.forEach((p,i)=>p.role=v.paragraphs[i].role);
    if(copy){record.versions.push(fresh);record.comparePair=l.versionPair(e).map(x=>l.key(x)===id?fresh.localId:l.key(x))}
    else Object.assign(record.versions[index],{text,paragraphs:fresh.paragraphs,status:'pending'});
   }
   commit.disabled=true;
   if(!await l.save(next))throw Error('保存失败，请检查本地存储。');
   l.state=next;l.dialog.close();l.closeKnowledgePanel();l.sourceVersion=null;l.render();
   l.toast(remove?'已删除个人修改稿':copy?'已另存修订版，原标注保留':'正文已更新');
  }catch(err){error.textContent=err.message;commit.disabled=false}
 };
}

export function planLinkDialog(__lab,e,version,mode){
 const v=__lab.versionsOf(e).find(x=>__lab.key(x)===version),isOriginal=v===__lab.originals(e);
 if(!v||!isOriginal&&v.kind!=='personal')throw Error('仅支持本人文章关联构思');
 if(mode&&v.kind==='personal')return draftDialog(__lab,e,v,mode);
 const ref=isOriginal?e.originalPlanRef:v.planRef;
 const meta=isOriginal?'':'<label>版本名称<input name="title" maxlength="100" required value="'+__lab.esc(v.title)+'"></label>';
 const roles=isOriginal?'':'<details class="version-more"><summary>段落位置（可选）</summary>'+v.paragraphs.map((p,i)=>'<label class="version-role">'+__lab.esc(p.text.slice(0,90))+(p.text.length>90?'…':'')+'<select name="role-'+i+'">'+['other',...__lab.PLAN_ROLES].map(k=>'<option value="'+k+'" '+(k===p.role?'selected':'')+'>'+__lab.esc(__lab.PLAN_LABELS[k]||'未标注')+'</option>').join('')+'</select></label>').join('')+'</details>';
 if(isOriginal&&!__lab.planOptions(__lab.state,e).length&&!ref){__lab.toast('请先保存自己的构思');return}
 __lab.showDialog('<h2>'+(isOriginal?'关联独立原文与构思':'编辑版本信息')+'</h2><form id="plan-link-form" data-version="'+__lab.esc(version)+'">'+meta+__lab.planLinkSelect(e,ref?ref.essayId+'/'+ref.planId:'')+roles+'<button class="primary">保存关联</button>'+__lab.button('close','取消')+'</form>');
}

export function planLabel(__lab,owner,p){return '构思 '+(__lab.plansOf(owner).findIndex(x=>x.id===p.id)+1)}

export function planRefInfo(__lab,e,v){
 const ref=v?.kind==='personal'?v.planRef:v===__lab.originals(e)?e.originalPlanRef:null;if(!ref)return '';
 const owner=__lab.state.essays.find(x=>x.id===ref.essayId),p=owner&&__lab.plansOf(owner).find(p=>p.id===ref.planId);
 return p&&!owner.trash?__lab.button('planOpen','关联 '+__lab.planLabel(owner,p)+' ↗','data-owner="'+__lab.esc(owner.id)+'" data-id="'+__lab.esc(p.id)+'" class="textbtn"'):'<span class="muted">关联构思暂不可用</span>';
}

export function diagnosticHtml(__lab,e,type,id){
 const rs=__lab.diagnostics(e,type,id);if(!rs.length)return '';
 return '<details class="iteration-diagnostics"><summary>外部 AI 诊断 · '+rs.length+' 次</summary>'+rs.slice().reverse().map(r=>'<section><small>'+__lab.esc(r.created?.slice(0,10))+' · 外部 AI 参考</small>'+(r.transcript?'<h4>截图转写（AI，待核对）</h4><p class="iteration-pre">'+__lab.esc(r.transcript)+'</p>':'')+r.feedback.map(f=>'<div class="diagnostic-line"><strong>'+__lab.esc(__lab.PLAN_LABELS[f.role]||'整体')+'</strong><p>'+__lab.esc(f.comment)+'</p></div>').join('')+'</section>').join('')+'</details>';
}

export function versionExtras(__lab,e,v){
 const id=__lab.key(v),ref=__lab.planRefInfo(e,v);
 if(v.kind!=='personal'&&!ref&&(v!==__lab.originals(e)||!__lab.planOptions(__lab.state,e).length))return '';
 return '<div class="version-extras"><div class="version-meta">'+ref+(v.kind==='personal'?__lab.button('planLink','编辑正文','data-mode="edit" data-version="'+__lab.esc(id)+'" class="textbtn"')+__lab.button('planLink','删除此稿','data-mode="remove" data-version="'+__lab.esc(id)+'" class="textbtn"')+__lab.button('planLink','编辑信息 / 关联构思','data-version="'+__lab.esc(id)+'" class="textbtn"')+__lab.button('versionDone',v.status==='done'?'重新复盘':'标记已复盘','data-version="'+__lab.esc(id)+'" class="textbtn"'):(v===__lab.originals(e)?__lab.button('planLink',ref?'更改构思':'关联构思','data-version="original" class="textbtn"'):'') )+'</div>'+(v.kind==='personal'?'<details class="version-more"><summary>诊断和版本记录</summary><small>个人修改稿 · '+__lab.esc(v.created?.slice(0,10))+' · 未继承评分</small><div class="toolbar">'+__lab.iterationActions('version_review',id)+'</div>'+__lab.diagnosticHtml(e,'version_review',id)+'</details>':'')+'</div>';
}

export function iterationActions(__lab,type,id){
 const attrs='data-type="'+type+'" data-target="'+__lab.esc(id)+'"';
 return __lab.button('iterationExport','导出 AI 诊断材料',attrs)+__lab.button('iterationImport','导入诊断 JSON',attrs);
}

export function ensurePlanDraft(__lab,e){
 if(!e.planDraft)e.planDraft=structuredClone(__lab.draftOf(e));
 e.planDraft.parts??={};e.planDraft.assets??=[];return e.planDraft;
}

export function updatePlanDraft(__lab,el){
 const e=__lab.active();if(!e)return;const d=__lab.ensurePlanDraft(e),field=el.dataset.planField;
 if(field==='text')d.text=el.value;else if(__lab.PLAN_ROLES.includes(field))d.parts[field]=el.value;
 clearTimeout(__lab.planTimer);__lab.planTimer=setTimeout(()=>__lab.save(),250);
 
}

export function visiblePlanAssets(__lab,p){return __lab.arr(p?.assets).filter(a=>!a.removedAt)}

export function planImages(__lab,assets,draft=false,savedPlan=null){
 const visible=assets.filter(a=>!a.removedAt),removed=assets.filter(a=>a.removedAt);
 const gallery=visible.length?'<div class="plan-images">'+visible.map(a=>'<figure><button type="button" class="plan-image" data-action="planZoom" data-id="'+__lab.esc(a.id)+'"><img src="'+__lab.objUrl(a.blob)+'" alt="'+__lab.esc(a.name)+'"></button><figcaption>'+__lab.esc(a.name)+(draft?__lab.button('planRemoveDraftImage','移除','data-id="'+__lab.esc(a.id)+'" class="textbtn danger"'):savedPlan?__lab.button('planRemoveSavedImage','移除截图','data-plan="'+__lab.esc(savedPlan)+'" data-id="'+__lab.esc(a.id)+'" class="textbtn danger" aria-label="移除截图 '+__lab.esc(a.name)+'"'):'')+'</figcaption></figure>').join('')+'</div>':'';
 const trash=savedPlan&&removed.length?'<details class="plan-image-trash"><summary>已移除截图 · '+removed.length+' 张（可恢复）</summary>'+removed.map(a=>'<div class="plan-image-trash-row"><span>'+__lab.esc(a.name)+'</span>'+__lab.button('planRestoreSavedImage','恢复截图','data-plan="'+__lab.esc(savedPlan)+'" data-id="'+__lab.esc(a.id)+'" aria-label="恢复截图 '+__lab.esc(a.name)+'"')+'</div>').join('')+'</details>':'';
 return gallery+trash;
}

export async function setSavedPlanImageRemoved(__lab,e,planId,assetId,removed){
 if(!e||__lab.planSaving)return;clearTimeout(__lab.planTimer);__lab.planSaving=true;
 try{
  const next=structuredClone(__lab.state),record=next.essays.find(x=>x.id===e.id&&!x.trash),p=__lab.plansOf(record||{}).find(x=>x.id===planId),a=__lab.arr(p?.assets).find(x=>x.id===assetId);
  if(!a)throw Error('截图不存在');if(!!a.removedAt===removed)return;
  if(removed)a.removedAt=new Date().toISOString();else delete a.removedAt;
  const scroll=scrollY,openPlans=[...document.querySelectorAll('.plan-record[open]')].map(x=>x.id);
  if(await __lab.save(next)){
   __lab.state=next;__lab.render();const h=__lab.$('#plan-history');if(h)h.open=true;
   for(const id of openPlans){const el=document.getElementById(id);if(el)el.open=true}
   const row=document.getElementById('plan-'+planId);if(row){row.open=true;if(removed){const trash=row.querySelector('.plan-image-trash');if(trash)trash.open=true}}
   requestAnimationFrame(()=>window.scrollTo(0,scroll));
   __lab.toast(removed?'截图已移除，可在已移除截图中恢复；构思和作文关联不变':'截图已恢复');
  }
 }finally{__lab.planSaving=false}
}

export function planLinks(__lab,e,p){
 return __lab.live().filter(x=>__lab.sameQuestion(x,e)).flatMap(owner=>__lab.versionsOf(owner).map(v=>({owner,v,ref:v===__lab.originals(owner)?owner.originalPlanRef:v.planRef}))).filter(x=>x.ref?.essayId===e.id&&x.ref?.planId===p.id);
}

export function personalPlanHtml(__lab,e){
 const d=__lab.draftOf(e),ps=__lab.plansOf(e);
 return '<section class="personal-plan"><div class="iteration-head"><div><h2>我的构思</h2><p class="muted">先记录思路，再保存为版本；上传截图也可以独立保存。</p></div><span id="plan-save-status" class="muted">草稿自动保存</span></div>'+
 '<textarea id="plan" data-plan-field="text" rows="3" maxlength="30000" placeholder="记录趋势、极值、分组等草稿…">'+__lab.esc(d.text)+'</textarea><details class="plan-structured" '+(__lab.PLAN_ROLES.some(k=>d.parts?.[k])?'open':'')+'><summary>按四段整理（可选）</summary><div class="plan-fields">'+__lab.PLAN_ROLES.map(k=>'<label>'+__lab.PLAN_LABELS[k]+'<textarea data-plan-field="'+k+'" rows="3" maxlength="7000">'+__lab.esc(d.parts?.[k]||'')+'</textarea></label>').join('')+'</div></details>'+
 __lab.planImages(__lab.arr(d.assets),true)+'<div class="plan-upload-zone"><label class="button iteration-file">＋ 上传 / 拖入构思截图<input id="plan-upload" type="file" accept="image/png,image/jpeg,image/webp" multiple></label><small>可直接粘贴截图 · 每张最多 10MB</small></div><div class="toolbar"><button class="primary" type="button" data-action="planSave">保存为新构思</button></div>'+
 (ps.length?'<details id="plan-history" class="plan-history" '+(ps.length===1?'open':'')+'><summary>已保存构思 · '+ps.length+' 版</summary>'+ps.map((p,i)=>{let links=__lab.planLinks(e,p);return '<details class="plan-record" id="plan-'+__lab.esc(p.id)+'" '+(i===ps.length-1?'open':'')+'><summary><strong>构思 '+(i+1)+'</strong><small>'+__lab.esc(p.created.slice(0,10))+' · '+__lab.visiblePlanAssets(p).length+' 张截图'+(links.length?' · '+links.length+' 个写作版本':'')+'</small></summary>'+(p.text?'<p class="iteration-pre">'+__lab.esc(p.text)+'</p>':'')+__lab.PLAN_ROLES.filter(k=>p.parts?.[k]).map(k=>'<div class="diagnostic-line"><strong>'+__lab.PLAN_LABELS[k]+'</strong><p>'+__lab.esc(p.parts[k])+'</p></div>').join('')+__lab.planImages(__lab.arr(p.assets),false,p.id)+ (links.length?'<div class="plan-related"><small>关联写作</small>'+links.map(x=>__lab.button('versionOpen',__lab.vn(x.v)+' ↗','data-owner="'+__lab.esc(x.owner.id)+'" data-version="'+__lab.esc(__lab.key(x.v))+'" class="textbtn"')).join('')+'</div>':'')+'<div class="toolbar">'+__lab.button('personalVersion','据此添加修改稿','data-plan="'+__lab.esc(__lab.refValue(e,p))+'" class="primary"')+__lab.button('planCompare','对照构思 / 作文','data-id="'+__lab.esc(p.id)+'"')+__lab.button('planCopy','基于此构思继续修改','data-id="'+__lab.esc(p.id)+'"')+'</div><details class="version-more"><summary>外部 AI 诊断</summary><div class="toolbar">'+__lab.iterationActions('plan_review',p.id)+'</div>'+__lab.diagnosticHtml(e,'plan_review',p.id)+'</details></details>'}).reverse().join('')+'</details>':'')+'</section>';
}

export async function submitPlan(__lab,e){
 if(__lab.planSaving)return;clearTimeout(__lab.planTimer);__lab.planSaving=true;try{const next=structuredClone(__lab.state),record=next.essays.find(x=>x.id===e.id),p=__lab.savePlan(record,__lab.draftOf(record));
 if(await __lab.save(next)){__lab.state=next;__lab.render();document.getElementById('plan-history').open=true;__lab.toast('新构思已保存')}}finally{__lab.planSaving=false}
}

export async function addPlanImages(__lab,e,fs){
 if(!e||!fs.length)return;const assets=[];
 for(const f of fs)assets.push(await __lab.imageAsset(f.name||'构思截图.png',new Uint8Array(await f.arrayBuffer())));
 const draft=__lab.ensurePlanDraft(e);if(draft.assets.length+assets.length>10)throw Error('一个构思最多10张截图');
 draft.assets.push(...assets);await __lab.persistRender();__lab.toast('截图已加入构思草稿');
}

export async function copyPlanToDraft(__lab,e,id){
 const p=__lab.plansOf(e).find(p=>p.id===id),d=__lab.draftOf(e);if(!p)throw Error('构思不存在');
 if((__lab.planText(d).trim()||d.assets.length)&&!confirm('用已保存的构思填充当前未提交草稿？已保存的历史版本不受影响。'))return;
 e.planDraft={text:p.text,parts:structuredClone(p.parts),assets:__lab.visiblePlanAssets(p).map(a=>({...a,id:__lab.uid()}))};await __lab.persistRender();__lab.$('#plan')?.focus();
}

export function planCompareDialog(__lab,e,id){
 const p=__lab.plansOf(e).find(p=>p.id===id);if(!p)throw Error('构思不存在');
 const alternatives=__lab.plansOf(e).filter(x=>x.id!==id);
 __lab.showDialog('<h2>对照 '+__lab.esc(__lab.planLabel(e,p))+'</h2><form id="plan-compare-form" data-id="'+__lab.esc(id)+'"><label>对照对象<select name="other">'+(alternatives.length?'<optgroup label="其他构思">'+alternatives.map(x=>'<option value="plan:'+__lab.esc(x.id)+'">'+__lab.esc(__lab.planLabel(e,x))+'</option>').join('')+'</optgroup>':'')+'<optgroup label="作文版本">'+__lab.versionsOf(e).map(v=>'<option value="essay:'+__lab.esc(__lab.key(v))+'">'+__lab.esc(__lab.versionOption(e,v))+'</option>').join('')+'</optgroup></select></label><div class="toolbar"><button class="primary">查看对照</button>'+__lab.button('close','取消')+'</div></form>');
}

export function showPlanComparison(__lab,f,d){
 const e=__lab.active(),p=__lab.plansOf(e).find(p=>p.id===f.dataset.id),[type,id]=d.other.split(':'),other=type==='plan'?__lab.plansOf(e).find(p=>p.id===id):__lab.versionsOf(e).find(v=>__lab.key(v)===id);
 if(!p||!other)throw Error('对照对象不存在');
 const rows=__lab.PLAN_ROLES.map(k=>'<div class="plan-compare-row"><h3>'+__lab.PLAN_LABELS[k]+'</h3><div class="plan-compare-grid"><div>'+__lab.esc(p.parts?.[k]||'未单独标注')+'</div><div>'+__lab.esc(type==='plan'?other.parts?.[k]||'未单独标注':other.paragraphs?.filter(x=>x.role===k).map(x=>x.text).join('\n\n')||'未标注对应段落')+'</div></div></div>').join('');
 const structured=__lab.PLAN_ROLES.some(k=>p.parts?.[k])||(type==='plan'&&__lab.PLAN_ROLES.some(k=>other.parts?.[k]));const full=(p)=>'<p class="iteration-pre">'+__lab.esc(p.text||'')+'</p>'+__lab.planImages(__lab.arr(p.assets));const right=type==='plan'||!structured?full(other):'<p class="iteration-pre">'+__lab.esc(other.paragraphs?.filter(x=>!__lab.PLAN_ROLES.includes(x.role)).map(x=>x.text).join('\n\n')||'正文按段落显示于下方')+'</p>';
 __lab.showDialog('<div class="dialog-head"><h2>构思对照</h2>'+__lab.button('close','关闭')+'</div><div class="plan-compare-grid"><section><h3>'+__lab.esc(__lab.planLabel(e,p))+'</h3>'+full(p)+'</section><section><h3>'+__lab.esc(type==='plan'?__lab.planLabel(e,other):__lab.vn(other))+'</h3>'+right+'</section></div><p class="muted">按明确标注的段落对照。图片不做本地 OCR，未标注的内容不自动推断。</p>'+(structured?rows:''));
}

export function allEssayAssets(__lab,e){
 return [...e.assets,...__lab.plansOf(e).flatMap(p=>__lab.arr(p.assets)),...__lab.arr(e.planDraft?.assets)];
}

export function validateIterationBackup(__lab,e){
 const isID=x=>typeof x==='string'&&/^[a-f0-9-]{36}$/.test(x);
 if(e.plans!==undefined&&(!Array.isArray(e.plans)||e.plans.some(p=>!isID(p.id)||typeof p.text!=='string'||!Array.isArray(p.assets)||typeof p.created!=='string')))throw Error('构思版本备份格式无效');
 if(e.planDraft!==undefined&&(!e.planDraft||typeof e.planDraft.text!=='string'||!Array.isArray(e.planDraft.assets)))throw Error('构思草稿备份格式无效');
 if(e.iterationReviews!==undefined&&(!Array.isArray(e.iterationReviews)||e.iterationReviews.some(r=>!isID(r.id)||!Array.isArray(r.feedback)||!__lab.targetOf(e,r.type,r.targetId))))throw Error('诊断版本备份格式无效');
 if(e.manualKnowledge!==undefined&&!Array.isArray(e.manualKnowledge))throw Error('个人关联备份格式无效');
 const seen=new Set();for(const a of __lab.allEssayAssets(e)){if(seen.has(a.id))throw Error('备份包含重复的附件 ID');seen.add(a.id)}
}

export function mergeIteration(__lab,a,b){
 if(a.review.original.text!==b.review.original.text)return;
 for(const k of ['versions','plans','iterationReviews'])if(b[k]?.length){a[k]??=[];for(const x of b[k])if(!a[k].some(y=>(y.localId||y.id)===(x.localId||x.id)))a[k].push(x)}
 if(!a.planDraft&&b.planDraft&&!a.personalPlan)a.planDraft=b.planDraft;
 if(b.manualKnowledge?.length){a.manualKnowledge??=[];for(const m of b.manualKnowledge)if(!a.manualKnowledge.some(x=>__lab.matchKeyStable(x)===__lab.matchKeyStable(m)))a.manualKnowledge.push(m)}
}

export function iterationImportDialog(__lab,e,type,id){
 if(!__lab.targetOf(e,type,id))throw Error('目标版本不存在');
 __lab.showDialog('<div class="dialog-head"><h2>导入当前版本诊断</h2>'+__lab.button('close','×','aria-label="关闭"')+'</div><p class="muted">只接收带有当前作文 ID、版本 ID 及完全一致原文快照的 JSON。不会覆盖原始构思或修改稿。</p><input id="iteration-review-file" type="file" accept=".json" data-type="'+__lab.esc(type)+'" data-target="'+__lab.esc(id)+'"><div id="iteration-preview"></div>'+__lab.button('close','取消'));
}

export async function previewIterationReview(__lab,e,f){
 if(!f)return;__lab.iterationImportDraft=null;__lab.$('#iteration-preview').textContent='';
 if(f.size>2000000)throw Error('诊断 JSON 超过2MB');
 const payload=JSON.parse(await f.text()),el=__lab.$('#iteration-review-file');if(payload.type!==el.dataset.type||payload.target_id!==el.dataset.target)throw Error('诊断文件与当前打开的版本不匹配');
 const validated=__lab.validateReviewPayload(payload,e,__lab.state);
 __lab.iterationImportDraft={essayId:e.id,payload,validated};
 __lab.$('#iteration-preview').innerHTML='<div class="iteration-preview"><strong>已校验目标与引用</strong><p>'+validated.feedback.length+' 条反馈 · '+validated.knowledge.length+' 条知识引用 · '+validated.spelling.length+' 处拼写记录</p>'+validated.feedback.map(f=>'<p>'+__lab.esc(__lab.PLAN_LABELS[f.role]||'整体')+'：'+__lab.esc(f.comment)+'</p>').join('')+__lab.button('iterationCommit','确认添加诊断','class="primary"')+'</div>';
}

export async function commitIterationReview(__lab,e){
 if(__lab.iterationImportDraft?.essayId!==e.id)throw Error('请重新选择诊断文件');
 const {payload}=__lab.iterationImportDraft,validated=__lab.validateReviewPayload(payload,e,__lab.state),next=structuredClone(__lab.state),r=next.essays.find(x=>x.id===e.id);
 r.iterationReviews??=[];if(r.iterationReviews.some(x=>x.type===payload.type&&x.targetId===payload.target_id&&JSON.stringify(x.feedback)===JSON.stringify(validated.feedback)&&JSON.stringify(x.knowledge)===JSON.stringify(validated.knowledge)&&JSON.stringify(x.spelling)===JSON.stringify(validated.spelling)&&x.transcript===validated.transcript))throw Error('相同的诊断已经导入');
 r.iterationReviews.push({...validated,type:payload.type,targetId:payload.target_id});if(await __lab.save(next)){__lab.state=next;__lab.iterationImportDraft=null;__lab.dialog.close();__lab.render();__lab.toast('诊断已追加，原始内容未修改')}
}

export async function exportIterationContext(__lab,e,type,id){
 const t=__lab.targetOf(e,type,id);if(!t)throw Error('目标版本不存在');
 const context={format:'writing-lab-iteration-context-1',type,essay_id:e.id,target_id:id,source_text:type==='plan_review'?__lab.planText(t):t.text,question:e.review.question.prompt,question_forms:e.review.question.forms,question_logic:e.review.question.logic,paragraphs:type==='plan_review'?t.parts:t.paragraphs,knowledge:__lab.candidates(__lab.state,e).map(k=>({id:k.id,title:k.title,text:k.text,meaning:k.meaning,condition:k.condition,sources:k.sources.map(s=>({title:s.title,page:s.page})),functions:k.functions,parts:k.parts})),instruction:'请读取 iteration-prompt.txt，仅输出 writing-lab-iteration-1 JSON，保留准确目标和原文快照；不得上传到网站或替换源文本。'};
 const entries=[['context.json',JSON.stringify(context,null,2)],['AI-prompt.txt',await fetch('./iteration-prompt.txt?v=1.4.5.1').then(r=>{if(!r.ok)throw Error('无法读取诊断指令');return r.text()})]];
 for(const [i,a] of e.assets.entries())entries.push(['question-'+(i+1)+'.'+(a.blob.type.split('/')[1]||'png'),await a.blob.arrayBuffer()]);
 if(type==='plan_review')for(const [i,a] of __lab.visiblePlanAssets(t).entries())entries.push(['plan-'+(i+1)+'.'+(a.blob.type.split('/')[1]||'png'),await a.blob.arrayBuffer()]);
 const blob=__lab.zip(entries);if(blob.size>50*1024*1024)throw Error('诊断材料超过50MB，请单独准备图片');
 __lab.dl(blob,'Writing_Lab_'+type+'_'+__lab.today()+'.zip');__lab.toast('已导出本地材料，是否交给外部 AI 由你决定');
}

export function manualLinkDialog(__lab){
 if(!__lab.selection)throw Error('请先选中正文');__lab.manualAnchor={...__lab.selection,essayId:__lab.selected};
 __lab.showDialog('<div class="dialog-head"><h2>关联学习资料</h2>'+__lab.button('close','×','aria-label="关闭"')+'</div><blockquote class="selected-quote">'+__lab.esc(__lab.selection.quote)+'</blockquote><label>查找知识<input id="manual-link-search" placeholder="搜索英文、中文或写作功能"></label><div id="manual-link-results"></div>'+__lab.button('close','取消'));
 __lab.renderManualLinkResults(__lab.selection.quote);
}

export function renderManualLinkResults(__lab,q){
 const box=__lab.$('#manual-link-results'),e=__lab.active();if(!box||!e)return;
 let term=q.trim().toLowerCase(),hits=__lab.state.knowledge.filter(k=>!k.deleted&&(!term||[k.text,k.title,k.meaning,...__lab.arr(k.functions)].join(' ').toLowerCase().includes(term)));
 if(!hits.length&&q===__lab.manualAnchor?.quote)hits=__lab.candidates(__lab.state,e);
 box.innerHTML='<p class="muted">'+hits.length+' 条候选'+(hits.length>20?' · 输入关键词缩小范围':'')+'</p>'+hits.slice(0,20).map(k=>'<button type="button" class="manual-link-result" data-action="manualLinkPick" data-k="'+__lab.esc(k.id)+'"><strong>'+__lab.esc(k.title)+'</strong><span>'+__lab.esc(k.text)+'</span><small>'+__lab.esc(k.condition||'请核对适用条件')+'</small></button>').join('');
}

export async function manualLinkPick(__lab,id){
 const e=__lab.active(),a=__lab.manualAnchor,v=__lab.versionsOf(e).find(v=>__lab.key(v)===a?.versionLocal);if(!a||a.essayId!==e.id||!v||v.text.slice(a.start,a.end)!==a.quote||!__lab.state.knowledge.some(k=>k.id===id&&!k.deleted))throw Error('选区或资料已失效');
 const m={version:a.versionLocal,knowledgeId:id,start:a.start,end:a.end,quote:a.quote};e.manualKnowledge??=[];
 if(!e.manualKnowledge.some(x=>__lab.matchKeyStable(x)===__lab.matchKeyStable(m)))e.manualKnowledge.push(m);
 e.rejectedKnowledge=(e.rejectedKnowledge||[]).filter(x=>x!==__lab.matchKeyStable(m));
 __lab.dialog.close();__lab.manualAnchor=null;__lab.selection=null;getSelection()?.removeAllRanges();__lab.showKnowledge=true;await __lab.persistRender();__lab.toast('已建立个人知识关联');
}
