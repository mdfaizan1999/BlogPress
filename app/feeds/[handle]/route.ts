import {getChatGPTUser} from '@/app/chatgpt-auth';
import {creatorFeed} from '@/lib/creator-tools';
import {CommunityError} from '@/lib/community';
export const dynamic='force-dynamic';
export async function GET(_r:Request,{params}:{params:Promise<{handle:string}>}){try{const {handle}=await params;if(!/^[a-z0-9][a-z0-9._-]{2,29}$/.test(handle))return new Response('Feed not found',{status:404});return new Response(await creatorFeed(handle,(await getChatGPTUser())?.userId),{headers:{'Content-Type':'application/rss+xml; charset=utf-8','Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});}catch(e){return new Response(e instanceof CommunityError?e.message:'Feed unavailable',{status:e instanceof CommunityError?e.status:503});}}
