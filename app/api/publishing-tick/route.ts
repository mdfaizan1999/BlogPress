import {publishingTick} from '@/lib/publishing';
import {getChatGPTUser} from '@/app/chatgpt-auth';
import {accessFor} from '@/lib/access';
export const dynamic='force-dynamic';
const noStore={'Cache-Control':'no-store'};
const fail=(error:string,status:number)=>Response.json({error},{status,headers:noStore});
async function hasRequestBody(request:Request){
 if(Number(request.headers.get('content-length')??0)>0)return true;
 if(!request.body)return false;
 const reader=request.body.getReader();
 let timer:ReturnType<typeof setTimeout>|undefined;
 try{
  const chunk=await Promise.race([reader.read(),new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(new Error('Body read timed out')),3000)})]);
  return !chunk.done;
 }finally{clearTimeout(timer);void reader.cancel().catch(()=>{})}
}

// The Site is public. A consumed Sites service bearer supplies no visitor
// identity, so it cannot authorize this writer. Only an active hosted admin
// can run due work; unattended access is paused until independently supported.
export async function POST(request:Request){
 try{
  const origin=request.headers.get('origin');
  const user=await getChatGPTUser();
  if(!user)return fail('Sign in with an active administrator account.',401);
  if(origin!==new URL(request.url).origin)return fail('Invalid request origin.',403);
  const access=await accessFor(user);
  if(access.status!=='active'||access.role!=='admin')return fail('An active administrator is required.',403);
  if(await hasRequestBody(request))return fail('The updater accepts no request body.',400);
  return Response.json(await publishingTick(),{headers:noStore});
 }catch{return fail('Scheduled publishing check failed.',503)}
}

export async function GET(){return Response.json({operation:'Publish approved due stories; stage verified opt-in WordPress updates; queue approved due newsletters and digests; process configured opt-in emails and creator-approved social promotions and reader-opt-in story push alerts.',method:'POST',authorization:'active-admin',serviceAccess:false,batchLimit:50,emailBatchLimit:5,sourceBatchLimit:3,sourcePageLimit:20,digestBatchLimit:5,campaignBatchLimit:5,socialBatchLimit:5,pushBatchLimit:5,requestBodyRequired:false},{headers:{'Cache-Control':'no-store'}})}
