export const PURPOSES={intro:'开头改写',overview:'总览概括',trend:'趋势与变化',comparison:'比较与排名',number:'数值与比例',process:'流程与顺序',map:'地图与位置',cohesion:'衔接与组织',grammar:'语法与拼写',other:'其他'};
export const MASTERY=['已收藏','已理解','能回忆','已应用','稳定掌握'];
const rules={
 intro:/开头|题目改写|paraphras|(?:chart|graph|table|diagram)\s+(?:shows|compares|illustrates)/i,
 overview:/概括|总览|overview|overall\b/i,
 trend:/趋势|上涨|上升|下降|增长|减少|波动|稳定|先升|先降|变化幅度|变化速度|\b(?:rise|rose|risen|rising|increase[ds]?|decrease[ds]?|decline[ds]?|fell|fall|fluctuat\w*|remain(?:ed)? stable|peak\w*)\b/i,
 comparison:/比较|对比|排名|反超|极值|差值|\b(?:whereas|compared (?:with|to)|higher than|lower than|largest|smallest|respectively|overtook)\b/i,
 number:/数值|百分|倍数|占比|份额|约数|\b(?:stood at|account(?:ed|s)? for|amounted to|percentage points?|proportion|doubled|tripled)\b/i,
 process:/流程|工序|循环|分支|过程|\b(?:subsequently|manufactur\w*|process diagram|first stage|next stage)\b/i,
 map:/地图|位置|扩建|新增|替换|拆除|\b(?:located|demolished|replaced by|converted into|to the north)\b/i,
 cohesion:/衔接|组织|分组|审题|连接词|cohesion|grouping/i,
 grammar:/语法|拼写|时态|主谓|词性|grammar|spelling|tense|subject.verb/i
};
function hits(s){return Object.entries(rules).filter(([,r])=>r.test(s)).map(([p])=>p)}
export function suggestPurpose(r,k={}){
 const label=[r.category,k.title,...(k.functions||[])].filter(Boolean).join(' ');
 const strong=hits(label);if(strong.length===1)return strong[0];if(strong.length>1)return null;
 const body=[r.quote,r.title,r.rule,k.text,k.meaning].filter(Boolean).join(' ');
 const weak=hits(body);return weak.length===1?weak[0]:null;
}
export function duplicateKey(s){return String(s||'').normalize('NFKC').toLowerCase().replace(/[‘’]/g,"'").replace(/\s+/g,' ').trim().replace(/[.!?。！？]+$/,'')}
export function duplicateCounts(rows){const out=new Map();for(const r of rows){const k=duplicateKey(r.text);if(k)out.set(k,(out.get(k)||0)+1)}return out}
export function setMastery(record,value,date){if(!MASTERY.includes(value))throw Error('无效掌握状态');record.mastery=value;const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+[0,1,7,14,30][MASTERY.indexOf(value)]);record.due=d.toISOString().slice(0,10)}
