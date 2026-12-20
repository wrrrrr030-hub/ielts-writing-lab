import {zip,unzip} from './core.js';
const enc=new TextEncoder(),dec=new TextDecoder(),MB=1024*1024;
async function digest(bytes){return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')}
export async function makeBackupParts(entries,id,limit=35*MB){
 const all=[],catalog=[];let index=0;
 for(const [name,raw] of entries){const bytes=typeof raw==='string'?enc.encode(raw):new Uint8Array(raw),chunks=[];for(let off=0;off<Math.max(1,bytes.length);off+=8*MB){const chunk=bytes.slice(off,off+8*MB),key='entry-'+index++;all.push([key,chunk]);chunks.push(key)}catalog.push({name,chunks,size:bytes.length,sha256:await digest(bytes)})}
 const bins=[];let bin=[],size=0;for(const [key,data] of all){if(bin.length>=150||size+data.byteLength>limit&&bin.length){bins.push(bin);bin=[];size=0}bin.push([key,data]);size+=data.byteLength}if(bin.length)bins.push(bin);
 if(bins.length>100)throw Error('备份超过100卷，请分设备或整理资料');
 return bins.map((entries,i)=>zip([['part-manifest.json',JSON.stringify({format:'writing-lab-backup-part-2',id,part:i+1,total:bins.length,catalog:i===0?catalog:null})],...entries]));
}
export async function readBackupParts(files){
 if(!files.length||files.length>100)throw Error('请选择完整备份文件');
 const maps=await Promise.all(files.map(async f=>unzip(await f.arrayBuffer())));
 if(maps.length===1&&maps[0].has('manifest.json'))return maps[0];
 const parts=maps.map(m=>{if(!m.has('part-manifest.json'))throw Error('不能混用普通及分卷备份');return {m,p:JSON.parse(dec.decode(m.get('part-manifest.json')))}});
 const first=parts.find(x=>x.p.part===1)?.p;
 if(!first||first.format!=='writing-lab-backup-part-2'||first.total!==parts.length||!Array.isArray(first.catalog)||parts.some(x=>x.p.format!==first.format||x.p.id!==first.id||x.p.total!==first.total||!Number.isInteger(x.p.part)||x.p.part<1||x.p.part>first.total)||new Set(parts.map(x=>x.p.part)).size!==parts.length)throw Error('备份缺卷、重复或批次不一致');
 let bag=new Map();for(const {m} of parts)for(const [k,v] of m){if(k==='part-manifest.json')continue;if(bag.has(k))throw Error('分卷条目重复');bag.set(k,v)}
 const out=new Map();for(const e of first.catalog){if(typeof e.name!=='string'||out.has(e.name)||!Array.isArray(e.chunks)||!Number.isInteger(e.size)||e.size<0||e.size>512*MB)throw Error('分卷目录无效');let n=0;const chunks=e.chunks.map(k=>{const b=bag.get(k);if(!b)throw Error('分卷缺数据');n+=b.byteLength;bag.delete(k);return b});if(n!==e.size)throw Error('分卷长度不符');const b=new Uint8Array(n);let off=0;for(const c of chunks){b.set(c,off);off+=c.byteLength}if(await digest(b)!==e.sha256)throw Error('分卷 SHA-256 校验失败');out.set(e.name,b)}if(bag.size)throw Error('分卷含未声明数据');return out;
}
