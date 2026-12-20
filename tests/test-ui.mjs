import fs from 'node:fs';
import assert from 'node:assert/strict';
import {webcrypto} from 'node:crypto';
globalThis.crypto??=webcrypto;
const els=new Map(),listeners={};
const stub=()=>({innerHTML:'',textContent:'',style:{setProperty(){}},classList:{toggle(){},remove(){},add(){},contains(){return false}},dataset:{},querySelectorAll(){return []},querySelector(){return null},insertAdjacentHTML(){},addEventListener(){},remove(){},showModal(){this.open=true},close(){this.open=false},click(){},value:''});
globalThis.document={querySelector(s){if(!els.has(s))els.set(s,stub());return els.get(s)},querySelectorAll(){return []},addEventListener(e,fn){(listeners[e]??=[]).push(fn)},body:stub(),documentElement:stub()};
globalThis.window={addEventListener(){},scrollTo(){}};globalThis.confirm=()=>true;globalThis.requestAnimationFrame=()=>{};
const appURL=new URL('../src/site/app.js',import.meta.url);
let code=fs.readFileSync(appURL,'utf8').replace(/from '(\.{1,2}\/[^']+)'/g,(_,p)=>"from '"+new URL(p,appURL).href+"'");code=code.slice(0,code.indexOf('try{schema=await fetch'));
code+=`
export function setup(s,sc){state=normalizeWorkspace(s);schema=sc;init=true;render()}
export function renderPage(p){go(p);return app.innerHTML}
export function renderDetail(id,t){selected=id;page='detail';tab=t;render();return app.innerHTML}
export function testMetadata(id){metadataDialog(id);return dialog.innerHTML}
`;
let m=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
const review=JSON.parse(fs.readFileSync('resources/examples/demo-review.json','utf8')),schema=JSON.parse(fs.readFileSync('resources/schemas/schema.json','utf8'));
const e={id:'test',review,versions:review.revisions.map((v,i)=>({...v,localId:'v'+i})),assets:[],status:'pending',position:'compare',goals:[],data:review.question.data,candidates:[],decisions:{},personalPlan:'',trash:false};
const s={format:'writing-lab-workspace-1',essays:[e],notes:[],settings:{font:17,intervals:[1,3,7]},last:null};
m.setup(s,schema);
for(let p of ['home','archive','library','stats','notes','spelling','review','settings','import']) assert(m.renderPage(p).length>100,p);
assert(m.renderPage('home').includes('data-action="open"'));assert(!m.renderPage('home').includes('Band 7.0'));assert(m.renderPage('stats').includes('成绩已隐藏'));
for(let t of ['compare','question','score','summary'])assert(m.renderDetail(e.id,t).length>100,t);
assert(m.testMetadata(e.id).includes('编辑作文档案'));
console.log('PASS: 9 main views, 4 essay views and metadata dialog render in DOM stub; no browser interaction claims');
