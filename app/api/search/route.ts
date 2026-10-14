import {getChatGPTUser} from '@/app/chatgpt-auth';
import {searchStories} from '@/lib/search';
export const dynamic='force-dynamic';
export async function GET(request:Request){try{return Response.json(await searchStories(new URL(request.url).searchParams,(await getChatGPTUser())?.userId),{headers:{'Cache-Control':'private, no-store'}});}catch{return Response.json({error:'Search is unavailable. Please try again.'},{status:503,headers:{'Cache-Control':'no-store'}});}}
