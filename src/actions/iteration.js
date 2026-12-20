// Actions owned by this feature; context is explicit.
export async function run(__lab,a,d,e,el,ev){switch(a){case'personalVersion':__lab.personalVersionDialog(e,d.plan||'');break;
case'pairPicker':__lab.pairPickerDialog(e);break;
case'swapPair':if(e.comparePair){e.comparePair.reverse();await __lab.persistRender()}break;
case'defaultPair':delete e.comparePair;__lab.pair=__lab.latest(e,7)?'o7':'o65';__lab.sourceVersion=null;await __lab.persistRender();break;
case'planLink':__lab.planLinkDialog(e,d.version,d.mode);break;
case'planSave':await __lab.submitPlan(e);break;
case'planCopy':await __lab.copyPlanToDraft(e,d.id);break;
case'planZoom':{const previous=__lab.dialog.open?__lab.dialog.innerHTML:null;__lab.planZoomReturn=previous;const a=__lab.allEssayAssets(e).find(a=>a.id===d.id&&!a.removedAt);if(!a)throw Error('截图不存在');__lab.showDialog('<div class="dialog-head"><h2>构思截图</h2>'+(previous?__lab.button('planZoomBack','返回对照'):__lab.button('close','关闭'))+'</div><img class="zoom-image" src="'+__lab.objUrl(a.blob)+'" alt="'+__lab.esc(a.name)+'">');break}
case'planZoomBack':if(__lab.planZoomReturn){__lab.showDialog(__lab.planZoomReturn);__lab.planZoomReturn=null}break;
case'planRemoveSavedImage':await __lab.setSavedPlanImageRemoved(e,d.plan,d.id,true);break;
case'planRestoreSavedImage':await __lab.setSavedPlanImageRemoved(e,d.plan,d.id,false);break;
case'planRemoveDraftImage':{const draft=__lab.ensurePlanDraft(e);draft.assets=draft.assets.filter(a=>a.id!==d.id);await __lab.persistRender();break}
case'planCompare':__lab.planCompareDialog(e,d.id);break;
case'iterationBack':{const o=__lab.iterationOrigin;__lab.iterationOrigin=null;if(o&&__lab.live().some(x=>x.id===o.id)){__lab.detail(o.id,o.tab);if(o.tab==='question'&&o.plan){const h=__lab.$('#plan-history');if(h)h.open=true;const row=document.getElementById('plan-'+o.plan);if(row){row.open=true;requestAnimationFrame(()=>row.scrollIntoView({block:'center'}))}}else requestAnimationFrame(()=>window.scrollTo(0,o.scroll));}break}
case'planOpen':{__lab.iterationOrigin={id:e.id,tab:__lab.tab,scroll:scrollY};let owner=__lab.live().find(x=>x.id===d.owner&&__lab.sameQuestion(x,e));if(!owner)throw Error('来源作文不存在');__lab.detail(owner.id,'question');requestAnimationFrame(()=>{const details=document.getElementById('plan-history');if(details)details.open=true;const target=document.getElementById('plan-'+d.id);if(target){target.open=true;target.scrollIntoView({block:'center'})}});break}
case'versionOpen':{__lab.iterationOrigin={id:e.id,tab:__lab.tab,scroll:scrollY,plan:el.closest('.plan-record')?.id.slice(5)};let owner=__lab.live().find(x=>x.id===d.owner);if(!owner)throw Error('来源作文不存在');if(owner!==e)__lab.detail(owner.id,'compare');__lab.ensurePairFor(owner,__lab.versionsOf(owner).find(v=>__lab.key(v)===d.version));__lab.tab='compare';owner.position=__lab.tab;await __lab.persistRender();break}
case'versionDone':{let v=e.versions.find(v=>__lab.key(v)===d.version&&v.kind==='personal');if(v){v.status=v.status==='done'?'pending':'done';await __lab.persistRender()}break}
case'iterationExport':await __lab.exportIterationContext(e,d.type,d.target);break;
case'iterationImport':__lab.iterationImportDialog(e,d.type,d.target);break;
case'iterationCommit':await __lab.commitIterationReview(e);break;}}
