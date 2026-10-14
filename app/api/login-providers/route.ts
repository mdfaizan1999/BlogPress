import {getChatGPTUser} from '@/app/chatgpt-auth';
import {accessFor} from '@/lib/access';
import {loginProviderState,saveLoginProvider,LoginSetupError} from '@/lib/login-providers';
const json=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'no-store','Vary':'Cookie','X-Content-Type-Options':'nosniff'}});
async function admin(){const u=await getChatGPTUser();if(!u)return {error:json({error:'Sign in to manage login setup.'},401)};const a=await accessFor(u);if(a.status!=='active'||a.role!=='admin')return {error:json({error:'Only active administrators can manage login setup.'},403)};return {user:u};}
export async function GET(){try{const a=await admin();if(a.error)return a.error;return json(await loginProviderState(a.user!.userId));}catch{return json({error:'Could not load provider setup. Check secure storage and try again.'},503)}}
export async function POST(request:Request){try{
 if(request.headers.get('origin')!==new URL(request.url).origin)return json({error:'Invalid request origin.'},403);
 const a=await admin();if(a.error)return a.error;
 if(!request.headers.get('content-type')?.startsWith('application/json'))return json({error:'Use a JSON request.'},415);
 if(Number(request.headers.get('content-length')??0)>12000)return json({error:'Request too large.'},413);
 const text=await request.text();if(text.length>12000)return json({error:'Request too large.'},413);
 let body:Record<string,unknown>;try{body=JSON.parse(text)}catch{return json({error:'Invalid setup request.'},400)}
 if(!body||typeof body!=='object'||Array.isArray(body))return json({error:'Invalid setup request.'},400);
 if(body.actor!==a.user!.userId)return json({error:'Account changed. Reload before saving.'},409);
 return json({provider:await saveLoginProvider(body,a.user!.userId)});
 }catch(e){return e instanceof LoginSetupError?json({error:e.message},e.status):json({error:'Could not save provider setup. Please try again.'},503)}
}
