import {getChatGPTUser} from '@/app/chatgpt-auth';
import {socialOwner} from '@/lib/social';
import {startSocialOauth} from '@/lib/social-oauth';
export async function POST(request:Request){try{if(request.headers.get('origin')!==new URL(request.url).origin)return Response.json({error:'Invalid origin.'},{status:403});const u=await socialOwner(await getChatGPTUser()),b=await request.json() as {provider:string;board?:string};return Response.json({url:await startSocialOauth(u.userId,b.provider,b.board)},{headers:{'Cache-Control':'no-store'}});}catch(e){return Response.json({error:e instanceof Error?e.message:'Connection unavailable.'},{status:400});}}
