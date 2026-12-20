import assert from 'node:assert/strict';
import {parseCorpus,mergeCorpus,normalizeWorkspace,filterKnowledge,archiveKnowledge} from '../src/site/knowledge.js';
import {qualityFlags,calculateData,fillTemplate,featureIds} from '../src/site/resource-library.js';
import {layoutLines,pageCandidates} from '../src/site/pdf-parser.js';
const s=normalizeWorkspace({essays:[{id:'essay',text:'unchanged'}],notes:[{id:'note'}]});
const data={format:'writing-lab-corpus-1',items:[
 {id:'a',title:'Recovery',text:'A fell to X before recovering to Y.',meaning:'先降后升',logic:['dynamic'],forms:['line','table'],parts:['body'],functions:['先降后升'],kind:'功能句式'},
 {id:'b',title:'Share',text:'A accounted for X% of the total.',meaning:'占比',logic:['static'],forms:['pie'],parts:['body1'],functions:['占比'],kind:'功能句式'},
 {id:'c',text:'Line graph: The line graph shows A. Bar chart: The bar chart shows B.'},
 {id:'d',text:'中文单独入库'},{id:'e',text:'An unknown expression.'}]};
let n=0;const id=()=>String(++n);const items=parseCorpus(data);mergeCorpus(s,items,null,id);
assert.equal(filterKnowledge(s,{logic:'static',form:'pie'}).length,1);
assert.equal(filterKnowledge(s,{query:'recover',logic:'dynamic',part:'body2'}).length,1);
assert.equal(filterKnowledge(s,{pending:true}).length,2);
assert.equal(filterKnowledge(s,{logic:'dynamic',form:'pie'}).length,0);
const old=s.knowledge[0].id;s.knowledgeLinks.push({knowledgeId:old,saved:true,memo:'keep'});
archiveKnowledge(s,[old],'replace');mergeCorpus(s,[items[0]],null,id,{revive:true});assert.equal(s.knowledge[0].id,old);assert.equal(filterKnowledge(s,{saved:'yes'}).length,1);
assert.deepEqual(s.essays,[{id:'essay',text:'unchanged'}]);assert.equal(s.knowledgeLinks[0].memo,'keep');
assert.equal(calculateData('16.4','27.4','percent').difference,11);assert.equal(calculateData('0','20','percent').ratio,null);assert.throws(()=>calculateData('105','20','percent'));
assert.equal(fillTemplate({text:'{{a}} rose to {{v}}.',slots:[{key:'a',type:'subject',required:true},{key:'v',type:'value',required:true}]},{a:'Sales',v:'42%'}),'Sales rose to 42%.');
assert.deepEqual(featureIds(['赶超']),['overtake']);assert(qualityFlags(items[2]).length);
assert.deepEqual(layoutLines([{str:'English',width:10,transform:[1,0,0,1,50,20]},{str:'Label',width:8,transform:[1,0,0,1,10,20]}]),['Label English']);
assert.equal(pageCandidates(['The figure rose steadily.','数值稳步上升。'],3,'demo.pdf')[0].reviewStatus,'pending');
assert.throws(()=>parseCorpus({format:'writing-lab-corpus-2',schemaVersion:'2.0',taxonomyVersion:'2.0.0',items:[]}));
console.log('PASS resource library: contextual search, quarantine, stable replacement, history, unit arithmetic, slots and PDF candidate layout.');
const {exportCorpus2,parseCorpus2}=await import('../src/site/resource-library.js');
const packet=exportCorpus2(s,s.knowledge.filter(k=>!k.deleted),'test-export');
assert.equal(parseCorpus2(packet).length,packet.items.length);
