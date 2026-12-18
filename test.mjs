import assert from 'node:assert/strict';
import fs from 'node:fs';
import {validate,semantic,diff,zip,unzip,manual,locate,wordCount} from './core.js';
const schema=JSON.parse(fs.readFileSync(new URL('./schema.json',import.meta.url)));
const review=JSON.parse(fs.readFileSync(new URL('./demo-review.json',import.meta.url)));
validate(schema,review);assert.deepEqual(semantic(review),[]);
for(let [a,b] of [[review.original.text,review.revisions[0].text],[review.original.text,review.revisions[1].text],[review.revisions[0].text,review.revisions[1].text]]){let [x,y]=diff(a,b);assert.equal(x.map(z=>z[0]).join(''),a);assert.equal(y.map(z=>z[0]).join(''),b);assert(x.some(z=>z[1]==='del'));assert(y.some(z=>z[1]==='add'))}
let malformed=structuredClone(review);delete malformed.original;assert.throws(()=>validate(schema,malformed),/缺少/);
malformed=structuredClone(review);malformed.revisions[1].target_band=6.5;assert.throws(()=>semantic(malformed),/重复/);
let m=manual('manual','A graph.','A chart.','','bar','static','','');validate(schema,m);semantic(m);assert.equal(m.revisions.length,1);
let z=zip([['manifest.json','{"format":"test"}'],['database.json',JSON.stringify(review)],['image.bin',new Uint8Array([1,2,3])]]),u=await unzip(await z.arrayBuffer());assert.deepEqual(JSON.parse(new TextDecoder().decode(u.get('database.json'))),review);assert.deepEqual([...u.get('image.bin')],[1,2,3]);assert.throws(()=>zip([['../bad','x']]),/无效/);
const compressed=fs.readFileSync(new URL('./demo-import.zip',import.meta.url));const entries=await unzip(compressed.buffer.slice(compressed.byteOffset,compressed.byteOffset+compressed.byteLength));assert.deepEqual(JSON.parse(new TextDecoder().decode(entries.get('review.json'))),review);assert(entries.get('question.png').length>0);
assert.equal(wordCount('The figure was 13.5%.'),4);
console.log('PASS: valid JSON, invalid JSON, duplicate bands, manual missing version, all three diff pairs, stored ZIP roundtrip, path traversal rejected, deflate ZIP import, word count');
