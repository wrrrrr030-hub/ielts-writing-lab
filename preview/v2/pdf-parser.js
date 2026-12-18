// PDF text extraction only; no scripts, rendering, OCR, or external requests.
// Imported blocks are review candidates, never automatically confirmed knowledge.
import {intents} from './learning.js?v=2.0.0-rc1';
const chinese=/[\u3400-\u9fff]/u, english=/[A-Za-z]{2,}/;
export function parsePageLines(lines,page,file){
 let out=[],pending=null;
 let noise=s=>/^(?:\d+\s*$|返回目录|IELTS TASK 1\s*\/\s*STUDY GUIDE|目录\s*\/\s*Contents|Contents\s*$)/i.test(s)||/IELTS TASK 1\s*·\s*\d+\s*$/.test(s);
 const flush=()=>{if(pending){let text=pending.text.trim();if(text.length>=10&&english.test(text)){let kind=/\[[^\]]+\]|\b[XYZ]\b/.test(text)?'功能句式':'待确认表达';out.push({...pending,externalId:'pdf-'+page+'-'+out.length,title:text.slice(0,65),text,kind,functions:intents(text+' '+pending.meaning),keywords:[],forms:[],logic:[],parts:[],examples:[],priority:'必背',origin:'pdf-unconfirmed',source:file,file,page,condition:'PDF 自动提取候选；核对原文、语境与分类后再确认。',include:false})}pending=null}};
 for(let raw of lines){let s=raw.replace(/\s+/g,' ').trim();if(!s||noise(s))continue;
  if(/^中文[：:]/.test(s)){if(pending)pending.meaning+=(pending.meaning?' ':'')+s.replace(/^中文[：:]\s*/,'');continue}
  if(chinese.test(s)&&!english.test(s)){if(pending)pending.meaning+=(pending.meaning?' ':'')+s;continue}
  // Avoid treating whole mixed CJK labels, table-of-contents entries or headings as confirmed phrases.
  if(chinese.test(s)){flush();continue}
  if(/^(?:line graph|bar chart|pie charts?|table)\s*:/i.test(s))s=s.replace(/^[^:]+:\s*/,'');
  if(/\b(?:the|a|an|was|were|rose|fell|stood|increased|decreased|figure|share|number|overall|compares|shows|illustrates|growth|decline)\b/i.test(s)&&s.length>=15){
   if(pending&& !/[.!?]$/.test(pending.text) && /^[a-z]/.test(s))pending.text+=' '+s;
   else{flush();pending={text:s,meaning:''}}
  }else if(pending&&!/[.!?]$/.test(pending.text)&&/^[a-z]/.test(s))pending.text+=' '+s;else flush();
 }
 flush();return out;
}
export async function extractPDF(blob,file,onProgress=()=>{},signal,loader=()=>import('./vendor/pdfjs/pdf.min.mjs')){
 let lib=await loader();lib.GlobalWorkerOptions.workerSrc=new URL('./vendor/pdfjs/pdf.worker.min.mjs',import.meta.url).href;
 let task=lib.getDocument({data:new Uint8Array(await blob.arrayBuffer()),isEvalSupported:false,useSystemFonts:false,disableFontFace:true,useWasm:false}),doc;
 let result={items:[],scanned:[],failed:[],pages:0};try{doc=await task.promise;result.pages=doc.numPages;if(doc.numPages>200)throw Error('PDF 超过200页，请拆分文件');
 for(let i=1;i<=doc.numPages;i++){if(signal?.aborted)throw Error('解析已取消');try{let p=await doc.getPage(i),content=await p.getTextContent(),lines=[],line='',y=null;for(let item of content.items){if(typeof item.str!=='string')continue;let yy=item.transform?.[5];if(y!==null&&Math.abs(yy-y)>3){lines.push(line);line=''}line+=(line?' ':'')+item.str;y=yy;if(item.hasEOL){lines.push(line);line='';y=null}}if(line)lines.push(line);if(!lines.join('').trim())result.scanned.push(i);else result.items.push(...parsePageLines(lines,i,file));p.cleanup()}catch{result.failed.push(i)}onProgress(i,doc.numPages);if(result.items.length>5000)throw Error('候选数量超过5000，请拆分资料')}
 return result}finally{await task.destroy()}
}
