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
 "src/features/archive-dashboard.js","src/features/archive-stats.js","src/features/essay-import.js","src/features/essay-review.js","src/features/review-reader.js","src/features/library-starter.js","src/features/knowledge-workspace.js","src/features/notebook.js","src/features/resource-library.js","src/features/settings-backup.js","src/features/shared-components.js","src/features/spelling-review.js","src/features/version-iteration.js","src/actions/archive.js","src/actions/iteration.js","src/actions/knowledge-library.js","src/actions/notebook.js","src/actions/practice-review.js","src/actions/shell.js","src/shared/ui.js","src/shared/library-intent.js",
 'index.html','style.css','app.js','notebook.js','notebook-ui.js','notebook-ui.css','core.js','backup-parts.js','import-compat.js','iteration.js','knowledge.js','library-history.js','library-ui.js','matching.js','pdf-parser.js','resource-library.js','spelling.js',
 'AI-prompt.txt','corpus-prompt.txt','corpus-prompt-v2.txt','iteration-prompt.txt','schema.json','corpus-schema.json','corpus-schema-v2.json','iteration-schema.json','taxonomy-v2.json','demo-review.json','demo-import.zip',
 // Keep previously published preview URL and its demo assets; do not deploy its tests or workflows.
 ...['index.html','style.css','app.js','core.js','knowledge.js','learning.js','pdf-parser.js','spelling.js','AI-prompt.txt','corpus-prompt.txt','corpus-schema.json','schema.json','match-schema.json','demo-review.json','demo-import.zip','vendor/pdfjs/pdf.min.mjs','vendor/pdfjs/pdf.worker.min.mjs','vendor/pdfjs/LICENSE'].map(f=>'preview/v2/'+f)
];
assert(!assets.includes(out),'Output must be a new directory');
const sourcePaths = {
  "app.js": "src/site/app.js",
  "backup-parts.js": "src/site/backup-parts.js",
  "core.js": "src/site/core.js",
  "import-compat.js": "src/site/import-compat.js",
  "iteration.js": "src/site/iteration.js",
  "knowledge.js": "src/site/knowledge.js",
  "library-history.js": "src/site/library-history.js",
  "library-ui.js": "src/site/library-ui.js",
  "matching.js": "src/site/matching.js",
  "notebook-ui.js": "src/site/notebook-ui.js",
  "notebook.js": "src/site/notebook.js",
  "pdf-parser.js": "src/site/pdf-parser.js",
  "resource-library.js": "src/site/resource-library.js",
  "spelling.js": "src/site/spelling.js",
  "notebook-ui.css": "styles/notebook-ui.css",
  "style.css": "styles/style.css",
  "AI-prompt.txt": "resources/prompts/AI-prompt.txt",
  "corpus-prompt-v2.txt": "resources/prompts/corpus-prompt-v2.txt",
  "corpus-prompt.txt": "resources/prompts/corpus-prompt.txt",
  "iteration-prompt.txt": "resources/prompts/iteration-prompt.txt",
  "schema.json": "resources/schemas/schema.json",
  "corpus-schema.json": "resources/schemas/corpus-schema.json",
  "corpus-schema-v2.json": "resources/schemas/corpus-schema-v2.json",
  "iteration-schema.json": "resources/schemas/iteration-schema.json",
  "taxonomy-v2.json": "resources/schemas/taxonomy-v2.json",
  "demo-review.json": "resources/examples/demo-review.json",
  "demo-import.zip": "resources/examples/demo-import.zip"
};
const sourcePath = file => sourcePaths[file] || file;
// Emit the old public URLs and the exact previous module specifiers; source imports remain valid in src/site/.
function publicBytes(file,input){
 if(file==='app.js'||file==='resource-library.js')return Buffer.from(input.toString('utf8').replace(/from '\.\.\/(shared|features|actions)\//g,"from './src/$1/"));
 if(file==='pdf-parser.js')return Buffer.from(input.toString('utf8').replace("import('../../preview/","import('./preview/"));
 return input;
}
const raw=new Map();
for(const file of assets){
 const src=join(root,sourcePath(file));const stat=await lstat(src);assert(stat.isFile()&&!stat.isSymbolicLink(),'Invalid asset '+file);raw.set(file,publicBytes(file,await readFile(src)));
}
const digest=hash(Buffer.from(assets.map(p=>p+':'+hash(raw.get(p))).join('\n')));
const version=sha==='local'?digest.slice(0,16):sha.slice(0,16);
// Only local versioned/executable references; leave dependency code and content intact.
const stamp=(src)=>src.replace(/(['"])(\.{1,2}\/[\w./-]+\.(?:m?js|css|json|txt))(?:\?v=[\w.-]+)?\1/g,(m,q,path)=>q+path+'?v='+version+q);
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
