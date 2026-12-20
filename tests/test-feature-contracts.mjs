import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as ui from '../src/shared/ui.js';
import * as notebook from '../src/features/notebook.js';
import * as notebookActions from '../src/actions/notebook.js';
import * as archive from '../src/features/archive-dashboard.js';
const manifest=JSON.parse(fs.readFileSync('src/feature-manifest.json','utf8')),owners=new Set(),actions=new Set();
for(const [name,entry] of Object.entries(manifest)){
 const mod=await import('../'+entry.file);
 for(const f of entry.functions||[]){assert.equal(typeof mod[f],'function');assert(!owners.has(f),'duplicate function '+f);owners.add(f)}
 for(const a of entry.actions||[]){assert.equal(typeof mod.run,'function');assert(!actions.has(a),'duplicate action '+a);actions.add(a)}
}
assert.equal(actions.size,164);assert(owners.size>140);
assert.equal(ui.esc('<script>'), '&lt;script&gt;');
assert.match(ui.heading('<x>'),/&lt;x&gt;/);assert.match(ui.button('a','<x>'),/&lt;x&gt;/);
const state={essays:[{id:'historic',notes:['protected']}],notes:[{id:'n',text:'historical'}]},original=structuredClone(state);
let renders=0,scroll={scrollTop:15};
const ctx={state,nbSelected:null,nbMobileDetail:false,render(){renders++},$:()=>scroll,query:'some',notePage:4,nbResetScroll:false,noteChecked:new Set(['n'])};
await notebookActions.run(ctx,'nbPick',{id:'n'},null,null,null);
assert.equal(ctx.nbSelected,'n');assert.equal(ctx.nbMobileDetail,true);assert.equal(scroll.scrollTop,0);assert.equal(renders,1);
notebook.resetNotebookSelection(ctx);assert.equal(ctx.notePage,0);assert.equal(ctx.nbSelected,null);assert.equal(ctx.nbMobileDetail,false);assert.equal(ctx.noteChecked.size,0);assert.deepEqual(state,original);
const sorted=archive.dateSort({},[{id:1,review:{essay:{written_at:'2024-01-01'}}},{id:2,review:{essay:{written_at:'2025-01-01'}}}]);assert.equal(sorted[0].id,2);
console.log('PASS independent feature imports, action ownership, component escaping, notebook selection/state isolation and archive sorting');
