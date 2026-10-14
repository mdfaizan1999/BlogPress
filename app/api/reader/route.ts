import {getChatGPTUser} from '@/app/chatgpt-auth';
import {accessFor,adminDb} from '@/lib/access';
import {readerState,visibleStorySQL} from '@/lib/reader';
import {readerPreferences} from '@/lib/reader-types';
import {textValue} from '@/lib/validation';
export const dynamic='force-dynamic';
const json=(v:unknown,status=200)=>Response.json(v,{status,headers:{'Cache-Control':'private, no-store'}});
export async function GET(){const u=await getChatGPTUser();if(!u)return json({error:'Sign in to sync reading preferences.'},401);if((await accessFor(u)).status!=='active')return json({error:'An active account is required.'},403);return json({userId:u.userId,...await readerState(u.userId)});}
export async function POST(request:Request){try{
 if(request.headers.get('origin')!==new URL(request.url).origin)return json({error:'Invalid origin.'},403);
 const u=await getChatGPTUser();if(!u)return json({error:'Sign in to continue.'},401);if((await accessFor(u)).status!=='active')return json({error:'An active account is required.'},403);
 const raw=await request.text();if(raw.length>10000)return json({error:'Request too large.'},413);const b=JSON.parse(raw) as Record<string,unknown>,db=adminDb(),now=new Date().toISOString();if(b.actor!==u.userId)return json({error:'Account changed. Reload your reading settings.'},409);
 if(b.action==='preferences'){const p=readerPreferences(b.preferences);await db.batch([db.prepare('INSERT INTO reader_preferences(user_id,preferences_json,updated_at) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET preferences_json=excluded.preferences_json,updated_at=excluded.updated_at').bind(u.userId,JSON.stringify({...p,historyRevision:crypto.randomUUID()}),now),...(p.remember?[]:[db.prepare('DELETE FROM reading_progress WHERE user_id=?').bind(u.userId)])]);}
 else if(b.action==='clear'){await db.batch([db.prepare("UPDATE reader_preferences SET preferences_json=json_set(preferences_json,'$.historyRevision',?),updated_at=? WHERE user_id=?").bind(crypto.randomUUID(),now,u.userId),db.prepare('DELETE FROM reading_progress WHERE user_id=?').bind(u.userId)]);}
 else if(b.action==='progress'){
 const state=await readerState(u.userId);if(!state.preferences.remember)return json({error:'Enable Continue Reading first.'},409);
 const id=textValue(b.postId,100,true),revision=textValue(b.revision,100,true),progress=Number(b.progress);if(!Number.isFinite(progress)||progress<0||progress>100)return json({error:'Invalid reading progress.'},400);
 const post=await db.prepare(`SELECT p.updated_at FROM posts p JOIN profiles a ON a.id=p.author_id WHERE p.id=? AND ${visibleStorySQL}`).bind(id,u.userId,u.userId).first<{updated_at:string}>();if(!post)return json({error:'Published story unavailable.'},404);if(post.updated_at!==revision)return json({error:'This story has changed. Reload before saving progress.'},409);
 const historyRevision=typeof b.historyRevision==='string'?b.historyRevision:'';if(historyRevision!==(state.historyRevision??''))return json({error:'Reading history changed. Reload before saving progress.'},409);
 // Check consent and current publication in the write itself to close concurrent disable/unpublish races.
 const write=await db.prepare(`INSERT INTO reading_progress(user_id,post_id,revision,progress,updated_at) SELECT ?,p.id,p.updated_at,?,? FROM posts p JOIN profiles a ON a.id=p.author_id WHERE p.id=? AND p.updated_at=? AND ${visibleStorySQL} AND EXISTS (SELECT 1 FROM reader_preferences rp WHERE rp.user_id=? AND json_extract(rp.preferences_json,'$.remember')=1 AND COALESCE(json_extract(rp.preferences_json,'$.historyRevision'),'')=?) ON CONFLICT(user_id,post_id) DO UPDATE SET revision=excluded.revision,progress=excluded.progress,updated_at=excluded.updated_at`).bind(u.userId,Math.round(progress),now,id,revision,u.userId,u.userId,u.userId,historyRevision).run();
 if(write.meta.changes!==1)return json({error:'Reading preferences or story changed. Reload before saving progress.'},409);
 await db.prepare('DELETE FROM reading_progress WHERE user_id=? AND post_id NOT IN (SELECT post_id FROM reading_progress WHERE user_id=? ORDER BY updated_at DESC LIMIT 100)').bind(u.userId,u.userId).run();return json({ok:true});
 }else return json({error:'Unknown reading action.'},400);
 return json({userId:u.userId,...await readerState(u.userId)});
 }catch{return json({error:'Could not save reading settings.'},400);}}
