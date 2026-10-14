import {getChatGPTUser} from '@/app/chatgpt-auth';
import {accessFor,adminDb} from '@/lib/access';
import {healthState,checkStoryHealth,setStoryLanguage} from '@/lib/content-health';
import {textValue} from '@/lib/validation';
export const dynamic='force-dynamic';
const json=(v:unknown,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'private, no-store'}});
async function owner(){const u=await getChatGPTUser();if(!u)throw new Error('Sign in first.');const a=await accessFor(u);if(a.status!=='active'||a.role==='reader'||!await adminDb().prepare('SELECT id FROM profiles WHERE id=?').bind(u.userId).first())throw new Error('An active creator profile is required.');return u.userId;}
export async function GET(){try{return json(await healthState(await owner()));}catch{return json({error:'An active creator profile is required.'},403);}}
export async function POST(request:Request){try{if(request.headers.get('origin')!==new URL(request.url).origin)return json({error:'Invalid origin.'},403);const raw=await request.text();if(raw.length>2000)return json({error:'Request too large.'},413);const userId=await owner(),b=JSON.parse(raw) as Record<string,unknown>,id=textValue(b.id,100,true);if(b.action==='check')await checkStoryHealth(userId,id);else if(b.action==='language')await setStoryLanguage(userId,id,textValue(b.language,10,true));else return json({error:'Unknown action.'},400);return json(await healthState(userId));}catch(e){return json({error:e instanceof Error&&!/D1|SQL|constraint/i.test(e.message)?e.message:'Could not check this story.'},400);}}
