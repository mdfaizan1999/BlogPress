import {createRequire} from 'node:module';
import {readFile,readdir,mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';

const require=createRequire(import.meta.url),wr=createRequire(require.resolve('wrangler'));
const {Miniflare}=wr('miniflare'),{build}=wr('esbuild');
await mkdir('.sites-runtime/tests',{recursive:true});
await build({
 stdin:{contents:`import {GET,POST} from './app/api/publishing-tick/route';import {loadAdmin} from './lib/admin';import AdminPanel from './app/admin/admin-client';import React from 'react';import {renderToStaticMarkup} from 'react-dom/server';
 export default {async fetch(r){const incoming=new Headers(r.headers);if(incoming.has('x-fixture-empty-origin'))incoming.set('Origin','');if(incoming.has('x-fixture-empty-identity')){incoming.set('oai-authenticated-user-id','');incoming.set('oai-authenticated-user-email','');}r=new Request(r,{headers:incoming});globalThis.__tickHeaders=r.headers;globalThis.__tickFail=r.headers.has('x-fixture-fail');globalThis.fetch=async()=>{throw new Error('Real network forbidden')};if(new URL(r.url).pathname==='/fixture-dashboard')return Response.json({html:renderToStaticMarkup(React.createElement(AdminPanel,{initial:await loadAdmin(),section:'dashboard'}))});const response=await (r.method==='GET'?GET():POST(r));const h=new Headers(response.headers);h.set('x-fixture-calls',String(globalThis.__tickCalls||0));return new Response(response.body,{status:response.status,headers:h});}};`,resolveDir:process.cwd(),loader:'ts'},
 bundle:true,format:'esm',platform:'browser',target:'es2022',outfile:'.sites-runtime/tests/publishing-access-worker.mjs',external:['cloudflare:workers'],loader:{'.css':'empty'},
 plugins:[{name:'isolated-publishing',setup(b){
  b.onResolve({filter:/^next\/headers$/},()=>({path:'headers',namespace:'fixture'}));
  b.onResolve({filter:/^next\/navigation$/},()=>({path:'navigation',namespace:'fixture'}));
  b.onResolve({filter:/^@\/lib\/publishing$/},()=>({path:'publishing',namespace:'fixture'}));
  b.onLoad({filter:/.*/,namespace:'fixture'},({path})=>({loader:'js',contents:path==='headers'?'export async function headers(){return globalThis.__tickHeaders}':path==='navigation'?'export function redirect(){throw new Error("Unexpected redirect")}':`export async function publishingTick(){globalThis.__tickCalls=(globalThis.__tickCalls||0)+1;if(globalThis.__tickFail)throw new Error('Private fixture failure');return {published:0,emailProcessed:0,sourcesSynced:0,digestsQueued:0,campaignsQueued:0,socialProcessed:0,pushProcessed:0,syncErrors:[],newsletterErrors:[],socialErrors:[],pushErrors:[]}}`}));
 }}]
});
const mf=new Miniflare({modules:true,scriptPath:'.sites-runtime/tests/publishing-access-worker.mjs',compatibilityDate:'2026-05-15',compatibilityFlags:['nodejs_compat'],d1Databases:['DB'],bindings:{BLOGPRESS_OWNER_EMAIL:'owner@example.test'}});
let checks=0,calls=0;
const eq=(a,b)=>{assert.deepEqual(a,b);checks++},ok=v=>{assert(v);checks++};
const origin='https://blogpress.test';
const identity=id=>({'oai-authenticated-user-id':id,'oai-authenticated-user-email':id+'@example.test'});
async function request({user=null,headers={},body,method='POST',status=403,invoked=false}={}){
 const r=await mf.dispatchFetch(origin+'/api/publishing-tick',{method,headers:{...(user?identity(user):{}),...headers},...(body===undefined?{}:{body})});
 assert.equal(r.status,status,JSON.stringify({user,headers,body,method}));checks++;eq(r.headers.get('cache-control'),'no-store');
 if(invoked)calls++;
 eq(Number(r.headers.get('x-fixture-calls')),calls);
 const data=await r.json();ok(!JSON.stringify(data).includes('Private fixture failure'));return data;
}
try{
 const db=await mf.getD1Database('DB');
 for(const f of (await readdir('drizzle')).filter(f=>f.endsWith('.sql')).sort())for(const sql of (await readFile('drizzle/'+f,'utf8')).split('--> statement-breakpoint').filter(s=>s.trim()))await db.exec(sql.replace(/\n/g,' '));
 for(const [id,role,status]of [['owner','contributor','active'],['admin','admin','active'],['editor','editor','active'],['creator','contributor','active'],['reader','reader','active'],['suspended','admin','suspended'],['deleted','admin','deleted']])await db.prepare('INSERT INTO profiles(id,handle,name,role,status,created_at) VALUES(?,?,?,?,?,?)').bind(id,id,id,role,status,'now').run();
 for(const user of [null,'reader','admin']){
  const c=await request({user,method:'GET',status:200});eq(c.method,'POST');eq(c.requestBodyRequired,false);eq(c.authorization,'active-admin');eq(c.serviceAccess,false);eq([c.batchLimit,c.emailBatchLimit,c.sourceBatchLimit,c.sourcePageLimit,c.digestBatchLimit,c.campaignBatchLimit,c.socialBatchLimit,c.pushBatchLimit],[50,5,3,20,5,5,5,5]);
  ok(!JSON.stringify(c).includes('example.test'));
 }
 // A consumed Site bearer cannot authorize a public writer: every identity-
 // less request is rejected, regardless of browser metadata or spoofed headers.
 await request({status:401});
 for(const h of [{Origin:origin},{Origin:'https://evil.test'},{'x-fixture-empty-origin':'1'},{Cookie:'session=fixture'},{'Sec-Fetch-Site':'same-origin'},{'Sec-Fetch-User':'?1'},{'Sec-Fetch-Dest':'empty'},{'Sec-Fetch-Mode':'cors'},{'OAI-Sites-Authorization':'Bearer isolated-fake-token'}])await request({headers:h,status:401});
 for(const h of [{'oai-authenticated-user-id':'admin'},{'oai-authenticated-user-email':'admin@example.test'},{'x-fixture-empty-identity':'1'}])await request({headers:h,status:401});
 for(const user of ['reader','creator','editor','suspended','deleted','no-profile'])for(const h of [{},{Origin:origin},{Origin:'https://evil.test'}])await request({user,headers:h});
 for(const user of ['owner','admin']){
  await request({user});await request({user,headers:{Origin:'https://evil.test'}});
  const result=await request({user,headers:{Origin:origin},status:200,invoked:true});
  for(const key of ['published','emailProcessed','sourcesSynced','digestsQueued','campaignsQueued','socialProcessed','pushProcessed'])eq(result[key],0);
  for(const key of ['syncErrors','newsletterErrors','socialErrors','pushErrors'])eq(result[key],[]);
 }
 for(const user of [null,'admin'])for(const body of ['{}','publish everything'])await request({user,headers:user?{Origin:origin}:{},body,status:user?400:401});
 await request({user:'admin',headers:{Origin:origin,'x-fixture-fail':'1'},status:503,invoked:true});
 for(const user of ['admin','editor']){
  const r=await mf.dispatchFetch(origin+'/fixture-dashboard',{headers:identity(user)});eq(r.status,200);const {html}=await r.json();eq(html.includes('Run approved due work'),user==='admin');
  if(user==='admin'){ok(html.includes('Scheduled publishing is paused'));ok(html.includes('Source updates stay in creator review'));ok(html.includes('type="button"'));}
 }
 await db.prepare("UPDATE profiles SET status='suspended' WHERE id='admin'").run();await request({user:'admin',headers:{Origin:origin}});
 await db.exec('DROP TABLE profiles');await request({user:'admin',headers:{Origin:origin},status:503});
 console.log(`Publishing access: ${checks} checks passed for public anonymous/service denial, visitor role/status and origin gates, incomplete identity, no-body contract, no work on rejected requests and failure handling. No production calls or deliveries.`);
}finally{await mf.dispose();}
