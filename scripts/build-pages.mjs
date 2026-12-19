// Reproducible static Pages package. No personal data, repository internals or test files.
import { readFile, writeFile, mkdir, lstat, readdir } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { resolve, dirname, join } from 'node:path';
import assert from 'node:assert/strict';
const root=resolve(import.meta.dirname,'..');
const out=resolve(process.argv[2]||join(root,'dist'));
const sha=process.env.RELEASE_SHA||'local';
assert(/^(local|[0-9a-f]{40})$/.test(sha),'RELEASE_SHA must be a Git commit SHA');
const hash=b=>createHash('sha256').update(b).digest('hex');
const assets=[
 "src/features/archive-dashboard.js","src/features/archive-stats.js","src/features/essay-import.js","src/features/essay-review.js","src/features/knowledge-workspace.js","src/features/notebook.js","src/features/resource-library.js","src/features/settings-backup.js","src/features/shared-components.js","src/features/spelling-review.js","src/features/version-iteration.js","src/actions/archive.js","src/actions/iteration.js","src/actions/knowledge-library.js","src/actions/notebook.js","src/actions/practice-review.js","src/actions/shell.js","src/shared/ui.js",
 'index.html','style.css','app.js','notebook.js','notebook-ui.js','notebook-ui.css','core.js','backup-parts.js','import-compat.js','iteration.js','knowledge.js','library-history.js','library-ui.js','matching.js','pdf-parser.js','resource-library.js','spelling.js',
 'AI-prompt.txt','corpus-prompt.txt','corpus-prompt-v2.txt','iteration-prompt.txt','schema.json','corpus-schema.json','corpus-schema-v2.json','iteration-schema.json','taxonomy-v2.json','demo-review.json','demo-import.zip',
 // Keep previously published preview URL and its demo assets; do not deploy its tests or workflows.
 ...['index.html','style.css','app.js','core.js','knowledge.js','learning.js','pdf-parser.js','spelling.js','AI-prompt.txt','corpus-prompt.txt','corpus-schema.json','schema.json','match-schema.json','demo-review.json','demo-import.zip','vendor/pdfjs/pdf.min.mjs','vendor/pdfjs/pdf.worker.min.mjs','vendor/pdfjs/LICENSE'].map(f=>'preview/v2/'+f)
];
assert(!assets.includes(out),'Output must be a new directory');
const raw=new Map();
for(const file of assets){
 const src=join(root,file);const stat=await lstat(src);assert(stat.isFile()&&!stat.isSymbolicLink(),'Invalid asset '+file);raw.set(file,await readFile(src));
}
const digest=hash(Buffer.from(assets.map(p=>p+':'+hash(raw.get(p))).join('\n')));
const version=sha==='local'?digest.slice(0,16):sha.slice(0,16);
// Only local versioned/executable references; leave dependency code and content intact.
const stamp=(src)=>src.replace(/(['"])(\.\/[\w./-]+\.(?:m?js|css|json|txt))(?:\?v=[\w.-]+)?\1/g,(m,q,path)=>q+path+'?v='+version+q);
try{await mkdir(out,{recursive:false})}catch(e){throw Error('Create a fresh output directory: '+out,{cause:e})}
const entries=[];
for(const [file,input] of raw){
 const bytes=/\.(?:html|js)$/.test(file)&&!file.includes('/vendor/')?Buffer.from(stamp(input.toString('utf8'))):input;
 const dest=join(out,file);await mkdir(dirname(dest),{recursive:true});await writeFile(dest,bytes);
 entries.push({path:file,bytes:bytes.length,sha256:hash(bytes)});
}
await writeFile(join(out,'.nojekyll'),'');
await writeFile(join(out,'release.json'),JSON.stringify({format:'writing-lab-pages-1',commit:sha,assetVersion:version,sourceDigest:digest,files:entries},null,2)+'\n');
assert.equal((await readdir(out)).includes('test.mjs'),false);
console.log('Pages artifact:',entries.length,'runtime assets,',entries.reduce((n,f)=>n+f.bytes,0),'bytes; version',version);
