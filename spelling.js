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
export function spellingRecords(e, includeHidden = false) {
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
  return [...result.values()].filter(x => includeHidden || !(e.spellingHidden || []).includes(x.id)).sort((a,b)=>a.start-b.start);
}
export function spellingGroups(essays) {
  const groups = new Map();
  for (const e of essays) for (const record of spellingRecords(e)) {
    const key = record.correct.toLowerCase();
    if (!groups.has(key)) groups.set(key, {key, correct: record.correct, sources: []});
    groups.get(key).sources.push({essay: e, record});
  }
  return [...groups.values()].sort((a,b)=>b.sources.length-a.sources.length || a.key.localeCompare(b.key));
}
