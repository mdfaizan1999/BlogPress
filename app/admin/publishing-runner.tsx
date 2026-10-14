'use client';
import {useRef,useState} from 'react';

const countKeys=['published','emailProcessed','sourcesSynced','digestsQueued','campaignsQueued','socialProcessed','pushProcessed'] as const;
const errorKeys=['syncErrors','newsletterErrors','socialErrors','pushErrors'] as const;
type TickResult=Record<typeof countKeys[number],number>&Record<typeof errorKeys[number],unknown[]>;
function validResult(value:unknown):value is TickResult{
 if(!value||typeof value!=='object'||Array.isArray(value))return false;
 const record=value as Record<string,unknown>;
 return countKeys.every(k=>typeof record[k]==='number'&&Number.isInteger(record[k])&&record[k]>=0)&&errorKeys.every(k=>Array.isArray(record[k]));
}
export default function PublishingRunner({onComplete}:{onComplete:()=>void}){
 const running=useRef(false);
 const [busy,setBusy]=useState(false),[message,setMessage]=useState('');
 async function run(){
  if(running.current)return;
  running.current=true;setBusy(true);setMessage('');
  try{
   const response=await fetch('/api/publishing-tick',{method:'POST'});
   const result=await response.json();
   if(!response.ok){const error=result&&typeof result==='object'&&'error' in result&&typeof result.error==='string'?result.error:'Could not confirm this run.';throw new Error(error);}
   if(!validResult(result))throw new Error('Could not confirm this run.');
   const errors=errorKeys.reduce((n,k)=>n+result[k].length,0);
   setMessage(`${result.published} stories published · ${result.sourcesSynced} sources checked · ${result.digestsQueued+result.campaignsQueued} newsletters queued · ${result.emailProcessed} emails processed · ${result.socialProcessed} social promotions processed · ${result.pushProcessed} push alerts processed.${errors?' '+errors+' delivery/source errors; review the relevant creator queues before another run.':' Batch complete. Review the result before running another batch.'}`);
   onComplete();
  }catch(e){setMessage((e instanceof Error?e.message:'Could not confirm this run.')+' No automatic retry was made. Check activity and delivery queues before running again.');}
  finally{running.current=false;setBusy(false);}
 }
 return <section className="admin-panel" aria-labelledby="publishing-runner-title"><div className="admin-panel-title"><div><h2 id="publishing-runner-title">Approved due work</h2><p>Scheduled publishing is paused. An administrator can run one batch here.</p></div></div><p>Processes approved due stories and configured opt-in email, newsletter, social and push deliveries. Source updates stay in creator review.</p><button type="button" className="admin-button" disabled={busy} onClick={run}>{busy?'Processing approved work…':'Run approved due work'}</button>{message&&<p role="status" aria-live="polite">{message}</p>}</section>;
}
