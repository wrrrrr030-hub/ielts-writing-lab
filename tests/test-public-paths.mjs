// Repository organization regression: prior public URLs continue to exist.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
const out=resolve(process.argv[2]||'dist');
const root=resolve(import.meta.dirname,'..');
const manifest=JSON.parse(await readFile(join(out,'release.json'),'utf8'));
const paths=new Set(manifest.files.map(x=>x.path));
const grouped={
 'src/site':['app.js','backup-parts.js','core.js','import-compat.js','iteration.js','knowledge.js','library-history.js','library-ui.js','matching.js','notebook-ui.js','notebook.js','pdf-parser.js','resource-library.js','spelling.js'],
 'styles':['style.css','notebook-ui.css'],
 'resources/prompts':['AI-prompt.txt','corpus-prompt.txt','corpus-prompt-v2.txt','iteration-prompt.txt'],
 'resources/schemas':['schema.json','corpus-schema.json','corpus-schema-v2.json','iteration-schema.json','taxonomy-v2.json'],
 'resources/examples':['demo-import.zip','demo-review.json']
};
for(const [dir,names] of Object.entries(grouped)){
 for(const name of names){
  assert(paths.has(name),'missing public URL '+name);
  assert(!paths.has(dir+'/'+name),'source path leaked '+dir+'/'+name);
  if(!name.endsWith('.js'))assert.deepEqual(await readFile(join(out,name)),await readFile(join(root,dir,name)),name+' bytes changed');
 }
}
assert(paths.has('index.html')&&paths.has('preview/v2/index.html'),'entry and previous preview URLs');
assert.match(await readFile(join(out,'index.html'),'utf8'),/src="\.\/app\.js\?v=/);
assert.match(await readFile(join(out,'app.js'),'utf8'),/from '\.\/src\/features\//);
assert.match(await readFile(join(out,'pdf-parser.js'),'utf8'),/import\('\.\/preview\/v2\/vendor\/pdfjs\/pdf\.min\.mjs\?v=/);
console.log('PASS grouped source files retain original public URLs, static resource bytes and module references');
