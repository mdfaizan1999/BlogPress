// Deterministic hook/effect unit tests. No browser, production identity, storage,
// network or delivery is used; controlled promises reproduce response races.
import {createRequire} from 'node:module';
import {mkdir} from 'node:fs/promises';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url),wr=createRequire(require.resolve('wrangler')),{build}=wr('esbuild');
await mkdir('.sites-runtime/tests',{recursive:true});
await build({stdin:{contents:`export {default as useReader} from './app/use-reader';export {default as useDiscoverFeed} from './app/use-discover-feed';export {defaultReader} from './lib/reader-types';export {defaultDiscover} from './lib/discover-feed';`,resolveDir:process.cwd(),loader:'ts'},bundle:true,platform:'node',format:'esm',outfile:'.sites-runtime/tests/client-state.mjs',plugins:[{name:'controlled-hooks',setup(b){b.onResolve({filter:/^react$/},()=>({path:'hooks',namespace:'fixture'}));b.onLoad({filter:/.*/,namespace:'fixture'},()=>({contents:`export const useState=(...a)=>globalThis.__qaHooks.useState(...a),useRef=(...a)=>globalThis.__qaHooks.useRef(...a),useEffect=(...a)=>globalThis.__qaHooks.useEffect(...a),useCallback=(...a)=>globalThis.__qaHooks.useCallback(...a);`,loader:'js'}));}}]});
const {useReader,useDiscoverFeed,defaultReader,defaultDiscover}=await import('../.sites-runtime/tests/client-state.mjs');
let checks=0;
const eq=(a,b,message)=>{assert.deepEqual(a,b,message);checks++};
const same=(a,b)=>a&&b&&a.length===b.length&&a.every((v,i)=>Object.is(v,b[i]));
class Hooks{
 constructor(hook,args){this.hook=hook;this.args=args;this.slots=[];this.dirty=true;this.pending=[];}
 useState(initial){const i=this.cursor++;if(!this.slots[i])this.slots[i]={value:typeof initial==='function'?initial():initial};return [this.slots[i].value,value=>{const old=this.slots[i].value,next=typeof value==='function'?value(old):value;if(!Object.is(old,next)){this.slots[i].value=next;this.dirty=true;}}];}
 useRef(initial){const i=this.cursor++;return (this.slots[i]??={value:{current:initial}}).value;}
 useCallback(callback,deps){const i=this.cursor++,old=this.slots[i];if(!old||!same(old.deps,deps))this.slots[i]={value:callback,deps};return this.slots[i].value;}
 useEffect(effect,deps){const i=this.cursor++,old=this.slots[i];if(!old||!same(old.deps,deps)){this.slots[i]={deps,cleanup:old?.cleanup};this.pending.push({i,effect,cleanup:old?.cleanup});}}
 render(args=this.args){this.args=args;this.cursor=0;this.dirty=false;globalThis.__qaHooks=this;this.value=this.hook(...args);return this.value;}
 flush(){for(let n=0;n<20;n++){if(this.dirty)this.render();const effects=this.pending.splice(0);for(const e of effects)e.cleanup?.();for(const e of effects)this.slots[e.i].cleanup=e.effect();if(!this.dirty&&!this.pending.length)return this.value;}throw new Error('Hook did not settle');}
 dispose(){for(const s of this.slots)s?.cleanup?.();}
}
const storage=()=>{const data=new Map();return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k),clear:()=>data.clear()};};
globalThis.sessionStorage=storage();globalThis.localStorage=storage();
globalThis.window={scrollY:0,scrollTo(){},matchMedia:()=>({matches:false,addEventListener(){},removeEventListener(){}}),addEventListener(){},removeEventListener(){}};
globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{};
const requests=[];
globalThis.fetch=(url,options={})=>new Promise((resolve,reject)=>requests.push({url,options,resolve:body=>resolve(Response.json(body)),reject}));
const tick=async()=>{for(let i=0;i<4;i++)await new Promise(resolve=>setImmediate(resolve));};
const selected=process.argv[2];
const key=id=>'blogpress:discover:v1:'+id;
async function discoverAccount(){
 sessionStorage.clear();const a={...defaultDiscover,search:'private search A',topic:'Travel',storyId:'story-a',index:4},b={...defaultDiscover,search:'saved search B',topic:'Food',storyId:'story-b',index:1};
 sessionStorage.setItem(key('A'),JSON.stringify(a));sessionStorage.setItem(key('B'),JSON.stringify(b));
 const h=new Hooks(useDiscoverFeed,[true,'A']);h.flush();eq(h.value.search,a.search);
 const stale=h.value;
 h.render([false,'B']);h.flush();h.render([true,'B']);h.flush();eq(h.value.search,b.search);
 stale.remember();stale.restore();stale.setSearch('late A change');stale.onPosition('late A story',9);h.flush();eq(h.value.search,b.search);
 eq(JSON.parse(sessionStorage.getItem(key('B'))).search,b.search,'Switching accounts must not overwrite B storage with A search');
 eq(JSON.parse(sessionStorage.getItem(key('B'))).storyId,b.storyId);h.dispose();
}
async function discoverPosition(){
 sessionStorage.clear();sessionStorage.setItem(key('A'),JSON.stringify({...defaultDiscover,storyId:'old-story',index:2}));
 const h=new Hooks(useDiscoverFeed,[true,'A']);h.flush();h.value.onPosition('current-story',5);h.value.setFeedView('swipe');h.flush();
 eq(JSON.parse(sessionStorage.getItem(key('A'))).storyId,'current-story','Changing view must retain the latest captured story');
 eq(JSON.parse(sessionStorage.getItem(key('A'))).index,5);h.dispose();
}
async function readerHistory(disable=false){
 requests.length=0;const prefs={...defaultReader,remember:true},existing={postId:'old',revision:'v1',progress:15,updatedAt:'now'};
 const h=new Hooks(useReader,['A']);h.flush();requests.shift().resolve({userId:'A',preferences:prefs,history:[existing],historyRevision:'initial'});await tick();h.flush();eq(h.value.ready,true);
 const progress=h.value.record({postId:'late',revision:'v1',progress:50,updatedAt:'now'}),pending=requests.shift();
 eq(JSON.parse(pending.options.body).historyRevision,'initial');
 const action=disable?h.value.save({...prefs,remember:false}):h.value.clear();const changing=requests.shift();await h.value.record({postId:'during-clear',revision:'v1',progress:50,updatedAt:'now'});eq(requests.length,0,'No progress request while preferences/history are changing');changing.resolve({userId:'A',preferences:{...prefs,remember:!disable},history:[],historyRevision:'changed'});await action;h.flush();eq(h.value.state.history,[]);
 pending.resolve({ok:true});await progress;h.flush();eq(h.value.state.history,[],'A late progress response must not restore cleared or disabled reading history');h.dispose();
}
const cases=[['discover-account',discoverAccount],['discover-position',discoverPosition],['reader-clear',()=>readerHistory()],['reader-disable',()=>readerHistory(true)]];
for(const [name,test]of cases)if(!selected||selected===name)await test();
 console.log(`Client state: ${checks} checks passed for account-isolated feed storage, stale callback isolation, view/position preservation and cleared/disabled reading history under delayed responses. No browser or production requests.`);
