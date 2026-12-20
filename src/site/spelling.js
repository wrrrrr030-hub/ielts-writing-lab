import {locate} from './core.js?v=1.2.3';

// Resolve anchors in the immutable text, in paragraph order (including repeated paragraphs).
function absolute(original, anchor) {
  const loc = locate(original, anchor);
  if (!loc) return null;
  let cursor = 0;
  for (const p of original.paragraphs) {
    const base = original.text.indexOf(p.text, cursor);
    if (base < 0) return null;
    if (p.id === loc.p) return {start: base + loc.start, end: base + loc.end, paragraph: p.text, paragraphOffset: loc.start};
    cursor = base + p.text.length;
  }
  return null;
}
const word = /^[\p{L}]+(?:[-'’][\p{L}]+)*$/u;
const spellingCategory = /^(?:拼写(?:错误|纠正|问题)?|spelling(?: error| correction| mistake)?|misspelling)$/i;
export function spellingRecords(e, includeHidden = false, version = 'original') {
  const original = e.review.original, result = new Map();
  function add(anchor, correct, info) {
    if (!anchor || !word.test(anchor.quote) || !word.test(correct) || anchor.quote.toLowerCase() === correct.toLowerCase()) return;
    const loc = absolute(original, anchor);
    if (!loc || original.text.slice(loc.start, loc.end) !== anchor.quote) return;
    if (/[\p{L}\p{N}]/u.test(original.text.charAt(loc.start - 1)) || /[\p{L}\p{N}]/u.test(original.text.charAt(loc.end))) return;
    const id = String(loc.start);
    if (result.has(id)) return;
    result.set(id, {id, ...loc, wrong: anchor.quote, correct, reason: info.reason || '', meaning: info.meaning || '', hint: info.hint || ''});
  }
  // Explicit records take precedence; duplicate target revisions count once.
  for (const r of [e.review, ...(e.imports || [])].slice().reverse()) {
    for (const x of r.spelling_errors || []) add(x.source, x.correct, x);
  }
  for (const v of e.versions || []) {
    for (const c of v.changes || []) {
      if (c.is_error && c.operation === 'replace' && spellingCategory.test(c.category.trim()) && c.source.length === 1 && c.destination.length === 1 && locate(v,c.destination[0])) {
        add(c.source[0], c.destination[0].quote, {reason: c.reason, hint: c.rule});
      }
    }
  }
  if(version==='all'||version!=='original'){
    if(version!=='all')result.clear();
    for(const r of e.iterationReviews||[])if(r.type==='version_review'&&r.targetId!=='original'&&(version==='all'||r.targetId===version)){
      const v=e.versions.find(x=>x.localId===r.targetId);if(!v)continue;
      for(const x of r.spelling||[]){if(v.text.slice(x.start,x.end)!==x.wrong)continue;const id=r.targetId+':'+x.start;if(!result.has(id))result.set(id,{...x,id,version:r.targetId,paragraph:v.text,paragraphOffset:x.start});}
    }
  }
  // External targeted diagnosis of the original shares the old offset ID.
  if(version==='original'||version==='all')for(const r of e.iterationReviews||[])if(r.type==='version_review'&&r.targetId==='original')for(const x of r.spelling||[]){const id=String(x.start);if(original.text.slice(x.start,x.end)===x.wrong&&!result.has(id))result.set(id,{...x,id,paragraph:original.text,paragraphOffset:x.start});}
  for(const x of Array.isArray(e.readerWords)?e.readerWords:[]){
    if(version!=='all'&&x.version!==version)continue;
    const v=x.version==='original'?original:e.versions.find(v=>v.localId===x.version);
    if(!v||!word.test(x.correct)||v.text.slice(x.start,x.end)!==x.wrong)continue;
    if([...result.values()].some(y=>(y.version||'original')===x.version&&y.start===x.start))continue;
    result.set(x.id,{...x,paragraph:v.text,paragraphOffset:x.start,reason:'手动记录'});
  }
  return [...result.values()].filter(x => includeHidden || !(e.spellingHidden || []).includes(x.id)).sort((a,b)=>a.start-b.start);
}
export function spellingGroups(essays) {
  const groups = new Map();
  for (const e of essays) for (const record of spellingRecords(e,false,'all')) {
    const key = record.correct.toLowerCase();
    if (!groups.has(key)) groups.set(key, {key, correct: record.correct, sources: []});
    groups.get(key).sources.push({essay: e, record});
  }
  return [...groups.values()].sort((a,b)=>b.sources.length-a.sources.length || a.key.localeCompare(b.key));
}
