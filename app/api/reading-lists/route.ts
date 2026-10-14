import {getChatGPTUser} from '@/app/chatgpt-auth';
import {adminDb} from '@/lib/access';
import {CommunityError,communityUser,ownLists,listContent,saveList,updateListItem} from '@/lib/community';
import {textValue} from '@/lib/validation';
export const dynamic='force-dynamic';
const json=(v:unknown,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'private, no-store'}});
function failure(e:unknown){return json({error:e instanceof CommunityError?e.message:'Could not update reading lists.'},e instanceof CommunityError?e.status:400)}
export async function GET(r:Request){try{const id=new URL(r.url).searchParams.get('id');if(id)return json(await listContent(textValue(id,100,true),(await getChatGPTUser())?.userId));const u=await communityUser();return json({lists:await ownLists(u.userId)});}catch(e){return failure(e)}}
export async function POST(r:Request){try{if(r.headers.get('origin')!==new URL(r.url).origin)return json({error:'Invalid origin.'},403);const u=await communityUser(),raw=await r.text();if(raw.length>5000)return json({error:'Request too large.'},413);const b=JSON.parse(raw) as Record<string,unknown>;if(b.actor!==u.userId)return json({error:'Account changed. Reload before saving.'},409);if(b.action==='save'){const id=await saveList(u.userId,b);return json({id,lists:await ownLists(u.userId)});}const id=textValue(b.id,100,true);if(b.action==='delete'){await adminDb().prepare('DELETE FROM reading_lists WHERE id=? AND user_id=?').bind(id,u.userId).run();return json({lists:await ownLists(u.userId)});}if(b.action==='add'||b.action==='remove'){await updateListItem(u.userId,id,textValue(b.postId,100,true),b.action==='add');return json(await listContent(id,u.userId));}throw new CommunityError('Unknown list action.');}catch(e){return failure(e)}}
