// Actions owned by this feature; context is explicit.
export async function run(__lab,a,d,e,el,ev){switch(a){case'highlightOnly':{const n=__lab.selectionRecord();n.highlightOnly=!__lab.state.notes.some(x=>x.id===n.id&&!x.highlightOnly);if(!__lab.state.notes.some(x=>x.id===n.id))__lab.state.notes.push(n);__lab.showNotes=true;__lab.selection=null;getSelection()?.removeAllRanges();await __lab.persistRender();__lab.toast('已高亮，不新增收藏');break}
case'nbPick':__lab.nbSelected=d.id;__lab.nbMobileDetail=true;__lab.render();if(__lab.$('.nb-detail-scroll'))__lab.$('.nb-detail-scroll').scrollTop=0;break;
case'nbBack':__lab.nbMobileDetail=false;__lab.render();break;
case'nbFilters':__lab.nbFiltersOpen=!__lab.nbFiltersOpen;__lab.render();break;
case'nbTheme':__lab.nbTheme=(__lab.nbTheme||__lab.state.settings.libraryTheme||'light')==='dark'?'light':'dark';__lab.render();break;
case'nbCategory':{const f=d.filter;__lab.notebookScope=__lab.noteFilter=__lab.nbPurpose=__lab.nbMastery='all';__lab.nbLearning=f==='learning';if(f==='pending')__lab.nbPurpose='unclassified';else if(f==='mastered')__lab.nbMastery='稳定掌握';else if(Object.hasOwn(__lab.PURPOSES,f))__lab.nbPurpose=f;__lab.resetNotebookSelection();__lab.render();break}
case'nbReset':__lab.nbPurpose=__lab.nbMastery=__lab.noteFilter=__lab.notebookScope='all';__lab.nbDuplicates=__lab.nbLearning=false;__lab.query='';__lab.resetNotebookSelection();__lab.render();break;
case'nbDuplicates':__lab.nbDuplicates=!__lab.nbDuplicates;__lab.resetNotebookSelection();__lab.render();break;
case'nbHide':__lab.nbHidden=!__lab.nbHidden;__lab.nbReveal.clear();__lab.render();break;
case'nbReveal':__lab.nbReveal.has(d.id)?__lab.nbReveal.delete(d.id):__lab.nbReveal.add(d.id);__lab.render();break;
case'nbApply':{const x=__lab.notebookRows().find(x=>x.id===d.id),p=x&&__lab.suggestPurpose(x.r,x.k||{});if(p&&!x.r.purpose){x.r.purpose=p;await __lab.persistRender()}break}
case'nbBatch':__lab.showDialog('<h2>批量整理</h2><p>选中 '+__lab.noteChecked.size+' 条；保留原分类、原文及来源。</p><form id="nb-batch-form"><label>写作用途<select name="purpose"><option value="">保持不变</option><option value="suggest">仅对未分类应用明确规则建议</option>'+Object.entries(__lab.PURPOSES).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select></label><label>掌握状态<select name="mastery"><option value="">保持不变</option>'+__lab.MASTERY.map(v=>'<option>'+v+'</option>').join('')+'</select></label><button class="primary">确认整理</button>'+__lab.button('close','取消')+'</form>');break;
case'nbReview':{const x=__lab.notebookRows().find(x=>x.id===d.id);if(!x||x.k?.deleted)break;x.r.due=__lab.today();__lab.reviewType=x.k?'library':'notes';__lab.reviewPurpose='all';__lab.reviewId=x.k?null:x.r.id;__lab.knowledgeReviewId=x.k?x.r.id:null;__lab.reviewReveal=__lab.knowledgeReveal=false;__lab.recallDraft=__lab.knowledgeDraft='';if(await __lab.save())__lab.go('review');break}
case'noteManage':__lab.noteManage=!__lab.noteManage;__lab.noteChecked.clear();__lab.render();break;
case'noteSelect':for(const id of JSON.parse(el.dataset.ids))__lab.noteChecked.add(id);__lab.render();break;
case'noteClear':__lab.noteChecked.clear();__lab.render();break;
case'notePage':__lab.notePage=Math.max(0,Number(d.page));__lab.nbResetScroll=true;__lab.nbMobileDetail=false;__lab.render();break;
case'noteBatchClass':if(!__lab.noteLive().some(n=>__lab.noteChecked.has(n.id)))throw Error('请先选择笔记');__lab.showDialog('<h2>批量分类</h2><form id="note-batch-form"><label>笔记类别<select name="kind"><option value="expression">优化语料</option><option value="error">个人错题</option><option value="strength">个人优势</option><option value="planning">审题方法</option></select></label><label>具体分类<input name="category" maxlength="100" required placeholder="例如：趋势与变化"></label><button class="primary">应用到 '+__lab.noteLive().filter(n=>__lab.noteChecked.has(n.id)).length+' 条笔记</button>'+__lab.button('close','取消')+'</form>');break;
case'notebookScope':__lab.notebookScope=d.scope;__lab.noteFilter='all';__lab.nbLearning=false;__lab.resetNotebookSelection();__lab.render();break;
case'notefilter':__lab.noteFilter=d.filter;__lab.render();break;}}
