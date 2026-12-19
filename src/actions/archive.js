// Actions owned by this feature; context is explicit.
export async function run(__lab,a,d,e,el,ev){switch(a){case'archiveReset':__lab.resetArchive();__lab.go('archive');break;
case'editmeta':__lab.metadataDialog(d.id||__lab.selected);break;
case'open':__lab.rememberOrigin();if(__lab.dialog.open)__lab.dialog.close();__lab.detail(d.id,__lab.state.essays.find(x=>x.id===d.id).position);break;
case'archiveChart':{const record=__lab.live().find(x=>x.id===d.id);if(!record)throw Error('作文档案不存在');const assets=__lab.arr(record.assets).filter(a=>a.blob instanceof Blob&&a.blob.size>0&&['image/png','image/jpeg','image/webp'].includes(a.blob.type));if(!assets.length)throw Error('尚未上传题图');__lab.showDialog('<div class="dialog-head"><h2>原始题图</h2>'+__lab.button('close','关闭')+'</div><p class="muted">'+__lab.esc(record.review.essay.title)+'</p><div class="archive-chart-gallery">'+assets.map((asset,i)=>'<figure><img class="zoom-image" src="'+__lab.objUrl(asset.blob)+'" alt="原始题图 '+(i+1)+'：'+__lab.esc(asset.name)+'"><figcaption>'+__lab.esc(asset.name)+'</figcaption></figure>').join('')+'</div>');break}
case'trash':{
 let target=__lab.state.essays.find(x=>x.id===(d.id||__lab.selected)&&!x.trash);
 if(!target)break;
 if(confirm('删除「'+target.review.essay.title+'」？\n作文将移入回收站，可随时恢复。')){
  let copy=structuredClone(__lab.state);copy.essays.find(x=>x.id===target.id).trash=true;if(copy.last===target.id)copy.last=null;
  if(await __lab.save(copy)){__lab.state=copy;if(__lab.page==='detail'){__lab.selected=null;__lab.go('archive')}else __lab.render();__lab.toast('已移入回收站')}
 }break
}
case'trashlist':__lab.trashDialog();break;
case'undoTrash':{
 let copy=structuredClone(__lab.state),target=copy.essays.find(x=>x.id===d.id&&x.trash);if(!target)break;
 target.trash=false;if(await __lab.save(copy)){__lab.state=copy;__lab.dialog.close();__lab.render();__lab.toast('作文已恢复')}break
}}}
