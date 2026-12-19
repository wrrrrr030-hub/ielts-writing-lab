export const uid=()=>crypto.randomUUID();
export const wordCount=s=>(s.match(/[\p{L}\p{N}]+(?:['’.-][\p{L}\p{N}]+)*/gu)||[]).length;
export const blankAssessment=()=>({criteria:Object.fromEntries(['TA','CC','LR','GRA'].map(x=>[x,{band:null,evidence:[],strengths:[],next_gap:[],priority:[]}])),overall:null,word_count:0,limitations:['未提供 AI 评分']});
export const paras=(s)=>s.split(/\n\s*\n/).filter(x=>x.trim()).map((text,i)=>({id:'p'+i,role:['intro','overview','body1','body2'][i]||'other',text}));
export function manual(title,original,t65,t70,forms,logic,prompt,date){
 const version=(text,band)=>({id:uid(),target_band:band,text,paragraphs:paras(text),assessment:blankAssessment(),changes:[],structural_reason:[]});
 return {schema_version:'1.2',essay:{title,source:'手动录入',written_at:date||null},question:{prompt:prompt||'未提供题目文字',forms:forms?[forms]:[],logic:logic?[logic]:[],images:[],data:[],verification:'unverified'},analysis:{groups:[],features:[],overview:[],body1:[],body2:[],uncertainties:[]},original:{id:'original',text:original,paragraphs:paras(original),assessment:blankAssessment()},checks:[],revisions:[...(t65?[version(t65,6.5)]:[]),...(t70?[version(t70,7)]:[])],knowledge_points:[],band_gap:{to_65:[],to_70:[]},review_summary:{strengths:[],priorities:[],takeaways:[]},next_goals:[]};
}
export function validate(s,v,p='$',legacy=false){
 const fail=m=>{throw Error(p+': '+m)};
 if(s.oneOf&&!legacy){let n=0;for(const option of s.oneOf){try{validate(option,v,p,legacy);n++}catch{}}if(n!==1)fail('不符合允许的字段结构')}
 if(s.const!==undefined&&s.const!==v)fail('固定值不符');
 const type=t=>t==='null'?v===null:t==='array'?Array.isArray(v):t==='object'?v!==null&&typeof v==='object'&&!Array.isArray(v):t==='integer'?Number.isInteger(v):t==='number'?typeof v==='number'&&Number.isFinite(v):typeof v===t;
 if(s.type&&![s.type].flat().some(type))fail('类型不符');
 if(s.enum&&!s.enum.includes(v))fail('值不在允许范围');
 if(typeof v==='string'){if(!legacy&&s.maxLength!==undefined&&v.length>s.maxLength)fail('文字过长');if(!legacy&&s.pattern&&!new RegExp(s.pattern).test(v))fail('文字格式无效');if(s.minLength&&v.length<s.minLength)fail('不能为空');if(v.length>(s.maxLength??100000))fail('文字过长');if(s.format==='date'&&(!/^\d{4}-\d{2}-\d{2}$/.test(v)||Number.isNaN(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v))fail('日期格式无效')}
 if(typeof v==='number'&&((s.minimum!==undefined&&v<s.minimum)||(s.maximum!==undefined&&v>s.maximum)||(s.multipleOf&&v%s.multipleOf)))fail('数值不符');
 if(Array.isArray(v)){if(v.length>(s.maxItems??10000))fail('项目过多');if(s.items)v.forEach((e,i)=>validate(s.items,e,p+'['+i+']',legacy))}
 if(v&&typeof v==='object'&&!Array.isArray(v)&&s.properties){for(const k of s.required||[])if(!Object.hasOwn(v,k))fail('缺少 '+k);for(const k of Object.keys(v)){if(!Object.hasOwn(s.properties,k)){if(s.additionalProperties===false)fail('未知字段 '+k)}else validate(s.properties[k],v[k],p+'.'+k,legacy)}}
}
export function locate(v,a){const p=v.paragraphs.find(x=>x.id===a.paragraph_id);if(!p)return null;let i=-1;for(let n=0;n<a.occurrence;n++){i=p.text.indexOf(a.quote,i+1);if(i<0)return null}return {p:p.id,start:i,end:i+a.quote.length}}
export function semantic(r){
 const warnings=[], ids=new Set(), bands=new Set();for(const v of [r.original,...r.revisions]){if(ids.has(v.id))throw Error('版本 ID 重复');ids.add(v.id);if(v.target_band){if(bands.has(v.target_band))throw Error('目标档重复');bands.add(v.target_band)}if(!v.text.trim()||v.text.length>30000)throw Error('文章为空或过长');let ps=new Set();for(const p of v.paragraphs){if(ps.has(p.id))throw Error('段落 ID 重复');ps.add(p.id)}if(v.text.replace(/\s+/g,' ').trim()!==v.paragraphs.map(p=>p.text).join(' ').replace(/\s+/g,' ').trim())warnings.push(v.id+' 段落与全文不同；以全文显示，引用待确认');const cs=Object.values(v.assessment.criteria).map(c=>c.band);if(cs.some(x=>x===null)&&v.assessment.overall!==null)warnings.push(v.id+' 评分缺项，整体不展示');let changes=new Set();for(const c of v.changes||[]){if(changes.has(c.id))throw Error('修改 ID 重复');changes.add(c.id);if((c.operation==='add'?c.source.length||!c.destination.length:c.operation==='delete'?c.destination.length||!c.source.length:!c.source.length||!c.destination.length))warnings.push(c.id+' 锚点数量异常');if(c.source.some(a=>!locate(r.original,a))||c.destination.some(a=>!locate(v,a)))warnings.push(c.id+' 引用待确认')}}
 let ks=new Set();for(const k of r.knowledge_points){if(ks.has(k.id))throw Error('知识点 ID 重复');ks.add(k.id);const v=[r.original,...r.revisions].find(v=>v.id===k.version_id);if(!v||k.change_ids.some(id=>!v.changes?.some(c=>c.id===id)))warnings.push(k.title+' 来源待确认')}
 for(const m of r.corpus_matches||[]){const version=m.version_id===undefined?r.original:[r.original,...r.revisions].find(v=>v.id===m.version_id);if(!version){warnings.push('资料关联版本不存在：'+m.version_id);continue}let pos=-1;for(let n=0;n<m.occurrence;n++){pos=version.text.indexOf(m.quote,pos+1);if(pos<0)break}if(pos<0)warnings.push('资料关联引用无法定位：'+m.quote)}
 for(const item of r.spelling_errors||[])if(!locate(r.original,item.source))warnings.push('拼写引用无法定位：'+item.source.quote);
 return warnings;
}
export function diff(a,b){let ta=a.match(/\d+(?:[.,]\d+)*%?|[\p{L}]+(?:['’][\p{L}]+)*|\s+|[^\s]/gu)||[],tb=b.match(/\d+(?:[.,]\d+)*%?|[\p{L}]+(?:['’][\p{L}]+)*|\s+|[^\s]/gu)||[];if(ta.length*tb.length>2000000)return [ta.map(t=>[t,'del']),tb.map(t=>[t,'add'])];let m=tb.length+1,d=new Uint16Array((ta.length+1)*m);for(let i=ta.length-1;i>=0;i--)for(let j=tb.length-1;j>=0;j--)d[i*m+j]=ta[i]===tb[j]?1+d[(i+1)*m+j+1]:Math.max(d[(i+1)*m+j],d[i*m+j+1]);let x=[],y=[],i=0,j=0;while(i<ta.length||j<tb.length){if(i<ta.length&&j<tb.length&&ta[i]===tb[j]){x.push([ta[i++],'']);y.push([tb[j++],''])}else if(i<ta.length&&(j===tb.length||d[(i+1)*m+j]>=d[i*m+j+1]))x.push([ta[i++],'del']);else y.push([tb[j++],'add'])}return[x,y]}
const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true}),MAX=100*1024*1024;
const crcTable=Array.from({length:256},(_,i)=>{for(let j=0;j<8;j++)i=i&1?0xedb88320^(i>>>1):i>>>1;return i>>>0});
function crc(a){let c=0xffffffff;for(const v of a)c=crcTable[(c^v)&255]^(c>>>8);return(c^0xffffffff)>>>0}
function header(n){let b=new Uint8Array(n),v=new DataView(b.buffer);return[b,v]}
function safeName(n){return n&&!n.includes('..')&&!/[\\/:\x00-\x1f]/.test(n)&&n.length<240}
export async function unzip(buf){if(buf.byteLength>50*1024*1024)throw Error('ZIP 超过 50MB');let bytes=new Uint8Array(buf),d=new DataView(buf),end=-1;for(let i=bytes.length-22;i>=Math.max(0,bytes.length-65557);i--)if(d.getUint32(i,true)===0x06054b50){end=i;break}if(end<0)throw Error('无效 ZIP');let count=d.getUint16(end+10,true),off=d.getUint32(end+16,true),out=new Map(),total=0;if(count>200||d.getUint16(end+4,true)||d.getUint16(end+6,true))throw Error('ZIP 文件数量或分卷不支持');for(let i=0;i<count;i++){if(d.getUint32(off,true)!==0x02014b50)throw Error('ZIP 目录损坏');let flag=d.getUint16(off+8,true),method=d.getUint16(off+10,true),check=d.getUint32(off+16,true),size=d.getUint32(off+20,true),raw=d.getUint32(off+24,true),nl=d.getUint16(off+28,true),xl=d.getUint16(off+30,true),cl=d.getUint16(off+32,true),lo=d.getUint32(off+42,true),name=dec.decode(bytes.slice(off+46,off+46+nl));if(!safeName(name)||out.has(name)||flag&1||![0,8].includes(method))throw Error('不支持或不安全的 ZIP 文件: '+name);total+=raw;if(total>MAX||raw>MAX||d.getUint32(lo,true)!==0x04034b50)throw Error('ZIP 解压超限');let start=lo+30+d.getUint16(lo+26,true)+d.getUint16(lo+28,true);if(start+size>off&&start+size>end)throw Error('ZIP 数据损坏');let data=bytes.slice(start,start+size);if(method===8){let reader=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(),parts=[],n=0;while(true){let {done,value}=await reader.read();if(done)break;n+=value.length;if(n>raw||n>MAX){await reader.cancel();throw Error('ZIP 解压超限')}parts.push(value)}data=new Uint8Array(n);let p=0;for(let x of parts){data.set(x,p);p+=x.length}}if(data.length!==raw||crc(data)!==check)throw Error('ZIP 校验失败');out.set(name,data);off+=46+nl+xl+cl}return out}
export function zip(entries){let parts=[],central=[],offset=0,sz=0;for(let [name,content] of entries){if(!safeName(name))throw Error('文件名无效');let n=enc.encode(name),b=typeof content==='string'?enc.encode(content):new Uint8Array(content),c=crc(b),[h,v]=header(30);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint32(14,c,true);v.setUint32(18,b.length,true);v.setUint32(22,b.length,true);v.setUint16(26,n.length,true);parts.push(h,n,b);let [ch,w]=header(46);w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);w.setUint16(6,20,true);w.setUint16(8,0x800,true);w.setUint32(16,c,true);w.setUint32(20,b.length,true);w.setUint32(24,b.length,true);w.setUint16(28,n.length,true);w.setUint32(42,offset,true);central.push(ch,n);offset+=h.length+n.length+b.length;sz+=ch.length+n.length}let [e,v]=header(22);v.setUint32(0,0x06054b50,true);v.setUint16(8,entries.length,true);v.setUint16(10,entries.length,true);v.setUint32(12,sz,true);v.setUint32(16,offset,true);return new Blob([...parts,...central,e],{type:'application/zip'})}
export async function imageAsset(name,bytes){if(bytes.length>10*1024*1024)throw Error('图片超过10MB');let type=bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71?'image/png':bytes[0]===255&&bytes[1]===216?'image/jpeg':String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP'?'image/webp':null;if(!type)throw Error('图片格式无效 '+name);let blob=new Blob([bytes],{type});let bitmap=await createImageBitmap(blob);bitmap.close();return {id:uid(),name,blob}}
export async function openDB(){return await new Promise((res,rej)=>{let r=indexedDB.open('ielts-writing-lab-v12',1);r.onupgradeneeded=()=>r.result.createObjectStore('workspace');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
export function dbGet(db){return new Promise((res,rej)=>{let r=db.transaction('workspace').objectStore('workspace').get('state');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
export function dbSave(db,state,expectedRevision){return new Promise((res,rej)=>{let t=db.transaction('workspace','readwrite'),store=t.objectStore('workspace'),conflict=false;t.oncomplete=res;t.onabort=t.onerror=()=>rej(conflict?Error('其他标签页已更新数据，请刷新后重试'):t.error||Error('保存失败'));if(expectedRevision===undefined){store.put(state,'state');return}let r=store.get('state');r.onsuccess=()=>{if((r.result?.workspaceRevision||0)!==expectedRevision){conflict=true;t.abort();return}store.put(state,'state')}})}

// Convert inline image payloads into the same local Blob assets used by ZIP uploads.
// Maintain a filename-only normalized review snapshot for V1.2 database compatibility.
export async function extractEmbeddedImages(input, makeAsset=imageAsset){
 const review=structuredClone(input),assets=[],warnings=[];
 if(!Array.isArray(review?.question?.images))return {review,assets,warnings};
 let total=0;
 for(const img of review.question.images){
  if(!img||typeof img!=='object'||Array.isArray(img))continue;
  const {data_url,mime_type,base64}=img;
  delete img.data_url;delete img.mime_type;delete img.base64;
  if(data_url===undefined&&base64===undefined)continue;
  try{
   if(typeof img.filename!=='string'||!img.filename.trim())throw Error('缺少图片文件名');
   let mime,payload;
   if(typeof data_url==='string'){
    const match=/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=\s]+)$/i.exec(data_url);
    if(!match)throw Error('不是受支持的 Base64 图片');
    [,mime,payload]=match;
   }else if(typeof base64==='string'&&typeof mime_type==='string'){mime=mime_type;payload=base64}
   else throw Error('图片内容缺失');
   mime=mime.toLowerCase();
   if(!['image/png','image/jpeg','image/webp'].includes(mime))throw Error('不支持的图片格式');
   if(mime_type!==undefined&&String(mime_type).toLowerCase()!==mime)throw Error('图片类型不匹配');
   payload=payload.replace(/\s/g,'');
   if(payload.length>Math.ceil(10*1024*1024/3)*4)throw Error('图片超过10MB');
   const bytes=Uint8Array.from(atob(payload),c=>c.charCodeAt(0));
   if(total+bytes.length>20*1024*1024)throw Error('内嵌图片总量超过20MB，请单独上传');
   const asset=await makeAsset(img.filename,bytes);
   if(asset.blob.type!==mime)throw Error('实际文件类型不匹配');
   total+=bytes.length;assets.push(asset);
  }catch(e){warnings.push('题图 '+(img.filename||'未命名')+' 未能读取：'+e.message+'。作文仍可导入，请补传截图。')}
 }
 return {review,assets,warnings};
}
