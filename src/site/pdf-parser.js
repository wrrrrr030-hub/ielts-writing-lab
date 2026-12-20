// Local PDF.js assets already vendored in preview/v2. No upload or OCR.
const EN=/[A-Za-z]{2}/,ZH=/[\u3400-\u9fff]/u;
export function pageCandidates(lines,page,file){
 let candidates=[],current=null;
 const flush=()=>{if(current?.text&&EN.test(current.text)){candidates.push({...current,externalId:'pdf-'+page+'-'+candidates.length,file,source:file,page,kind:'功能句式',forms:[],logic:[],parts:[],functions:[],keywords:[],examples:current.examples||[],match_phrases:[],priority:'',condition:'请核对图表、段落、单位和语料适用条件。',reviewStatus:'pending',origin:'pdf-candidate'})}current=null};
 for(const raw of lines){let line=raw.trim().replace(/\s+/g,' ');if(!line||/^\d+$|^返回目录|IELTS TASK 1\s*\/\s*STUDY GUIDE|IELTS TASK 1\s*[·•]\s*\d+|^目录\s*\/\s*Contents/i.test(line))continue;
  if(/^\d{2}\s+.+\s*\/\s*(必背|进阶)/.test(line)){flush();continue}
  if(/^例\s/.test(line)){if(current)current.examples.push(line.replace(/^例\s*/,''));continue}
  if(ZH.test(line)&&!EN.test(line)){if(current&&!/^(注意|中文：|目录|考场|易错点)/.test(line))current.meaning+=(current.meaning?' ':'')+line;continue}
  // Mixed rows are candidates, not silently split/approved; use original source view for editing.
  if(ZH.test(line)&&EN.test(line)){flush();if(line.length>12)current={title:'待核对 · P'+page,text:line,meaning:'',examples:[]};continue}
  if(EN.test(line)&&line.length>=8){if(current&&!/[.!?]$/.test(current.text)&&/^[a-z]/.test(line))current.text+=' '+line;else{flush();current={title:line.slice(0,65),text:line,meaning:'',examples:[]}}}
 }
 flush();return candidates;
}
export function layoutLines(items){
 const rows=[];for(const item of items){if(typeof item.str!=='string'||!item.str.trim())continue;const [,,,,x,y]=item.transform||[];if(!Number.isFinite(x)||!Number.isFinite(y))continue;let row=rows.find(r=>Math.abs(r.y-y)<=3);if(!row){row={y,cells:[]};rows.push(row)}row.cells.push({x,text:item.str,width:item.width||0})}
 return rows.sort((a,b)=>b.y-a.y).flatMap(r=>{const cells=r.cells.sort((a,b)=>a.x-b.x);let chunks=[],chunk=[],end=-Infinity;for(const c of cells){if(chunk.length&&c.x-end>35){chunks.push(chunk.join(' ').trim());chunk=[]}chunk.push(c.text);end=Math.max(end,c.x+c.width)}if(chunk.length)chunks.push(chunk.join(' ').trim());return chunks});
}
async function openLocalPDF(blob){
 const lib=await import('../../preview/v2/vendor/pdfjs/pdf.min.mjs');
 lib.GlobalWorkerOptions.workerSrc=new URL('./preview/v2/vendor/pdfjs/pdf.worker.min.mjs',import.meta.url).href;
 return lib.getDocument({data:new Uint8Array(await blob.arrayBuffer()),isEvalSupported:false,useSystemFonts:false,disableFontFace:true,useWasm:false});
}
export async function getLocalPDFPageCount(blob){const task=await openLocalPDF(blob);try{const n=(await task.promise).numPages;if(n<1||n>200)throw Error('PDF 页数不在1–200范围');return n}finally{await task.destroy()}}
export async function extractLocalPDF(blob,file,onProgress=()=>{},signal){const task=await openLocalPDF(blob);
 try{const doc=await task.promise;if(doc.numPages>200)throw Error('PDF 超过200页，请拆分');const result={pages:doc.numPages,items:[],failed:[],scanned:[]};
  for(let i=1;i<=doc.numPages;i++){if(signal?.aborted)throw Error('已取消PDF解析');try{const p=await doc.getPage(i);const content=await p.getTextContent();const lines=layoutLines(content.items);if(lines.length)result.items.push(...pageCandidates(lines,i,file));else result.scanned.push(i);p.cleanup()}catch{result.failed.push(i)}if(result.items.length>5000)throw Error('候选超过5000条，请拆分');onProgress(i,doc.numPages)}
  return result;
 }finally{await task.destroy()}
}
