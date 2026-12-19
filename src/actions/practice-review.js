// Actions owned by this feature; context is explicit.
export async function run(__lab,a,d,e,el,ev){switch(a){case'toggleSpelling':__lab.showSpelling=!__lab.showSpelling;__lab.rememberView();__lab.render();await __lab.save();break;
case'openSpellBook':__lab.dialog.close();__lab.go('spelling');break;
case'copySpell':await navigator.clipboard.writeText(d.word);__lab.toast('已复制正确拼写');break;
case'spellMemo':{let t=prompt('记录这个单词的记忆方法或备注',__lab.spellingMemo(d.word));if(t!==null){__lab.state.spellingNotes=(__lab.state.spellingNotes||[]).filter(n=>n.key!==d.word);if(t.trim())__lab.state.spellingNotes.push({key:d.word,text:t.trim()});await __lab.persistRender()}break}
case'clearSpellMemo':if(confirm('删除这条备注？')){__lab.state.spellingNotes=(__lab.state.spellingNotes||[]).filter(n=>n.key!==d.word);await __lab.persistRender()}break;
case'removeSpell':{let ee=__lab.live().find(x=>x.id===d.e);if(ee&&confirm('移除这次错词记录？原文和 AI 批改内容仍会保留。')){ee.spellingHidden=[...new Set([...(ee.spellingHidden||[]),d.spellId])];await __lab.persistRender()}break}
case'spellSource':{let ee=__lab.live().find(x=>x.id===d.e);if(!ee)break;__lab.detail(ee.id,'compare');__lab.showSpelling=true;const record=__lab.spellingRecords(ee,false,'all').find(r=>r.id===d.spellId);__lab.ensurePairFor(ee,__lab.versionsOf(ee).find(v=>__lab.key(v)===(record?.version||'original')));__lab.render();requestAnimationFrame(()=>{let target=[...document.querySelectorAll('[data-spell]')].find(x=>x.dataset.spell===d.spellId);if(target){target.scrollIntoView({block:'center'});target.focus({preventScroll:true});target.classList.add('focus-change')}else __lab.toast('无法定位原文')});break}
case'reviewReveal':__lab.recallDraft=__lab.$('#recall-draft')?.value||'';__lab.reviewReveal=!__lab.reviewReveal;__lab.render();break;}}
