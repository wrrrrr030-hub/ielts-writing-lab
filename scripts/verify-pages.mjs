// Independently check the generated package, including all runtime module URLs and checksum manifest.
import {readFile,readdir,lstat} from 'node:fs/promises';
import {resolve,dirname,join,relative} from 'node:path';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
const root=resolve(process.argv[2]||'dist');
const hash=b=>createHash('sha256').update(b).digest('hex');
const manifest=JSON.parse(await readFile(join(root,'release.json'),'utf8'));
assert.equal(manifest.format,'writing-lab-pages-1');
const allowed=new Set(['release.json','.nojekyll',...manifest.files.map(x=>x.path)]);
assert.equal(allowed.size,manifest.files.length+2);
const actual=[];
async function scan(dir){for(const n of await readdir(dir)){const p=join(dir,n),s=await lstat(p);assert(!s.isSymbolicLink(),'Symlink in release');if(s.isDirectory())await scan(p);else actual.push(relative(root,p).replaceAll('\\','/'))}}
await scan(root);
assert.deepEqual(new Set(actual),allowed);
for(const f of manifest.files){
 const p=resolve(root,f.path);assert(p.startsWith(root+'/'));const bytes=await readFile(p);assert.equal(bytes.length,f.bytes);assert.equal(hash(bytes),f.sha256);
 assert(!/(^|\/)(?:test[^/]*\.mjs|node_modules|\.github|\.git|package(?:-lock)?\.json)(?:\/|$)/.test(f.path),f.path);
 if(/\.(?:html|js)$/.test(f.path)&&!f.path.includes('/vendor/')){
  const src=bytes.toString('utf8');
  for(const match of src.matchAll(/['"](\.{1,2}\/[\w./-]+\.(?:m?js|css|json|txt)(?:\?v=[\w.-]+)?)['"]/g)){
   const url=match[1];
   // Import specifiers resolve from the module file. In extracted browser code
   // fetch('./...') and emitted href="./..." resolve from the HTML document.
   // The new src modules are used by the root document, not the legacy preview.
   const context=src.slice(Math.max(0,match.index-35),match.index);
   const documentRelative=f.path.startsWith('src/')&&/(?:\bhref\s*=\s*|\bfetch\s*\(\s*)$/.test(context);
   const target=resolve(documentRelative?root:dirname(p),url.split('?')[0]);
   assert(target.startsWith(root+'/')&&allowed.has(relative(root,target).replaceAll('\\','/')),f.path+' references omitted '+url);
   assert(url.endsWith('?v='+manifest.assetVersion),'Unversioned asset '+url);
  }
 }
}
for(const p of ['index.html','preview/v2/index.html','preview/v2/vendor/pdfjs/pdf.min.mjs','preview/v2/vendor/pdfjs/pdf.worker.min.mjs','preview/v2/vendor/pdfjs/LICENSE','iteration-prompt.txt','corpus-schema-v2.json'])assert(allowed.has(p),'Missing '+p);
console.log('PASS Pages artifact: exact file allowlist, checksums, cache versions, relative module/asset paths, legacy preview and PDF.js license.');
