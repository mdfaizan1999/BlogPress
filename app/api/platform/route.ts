import {addThreadComment} from '@/lib/community';
import {audienceIdentity,audienceEvent} from '@/lib/audience';
import {postFields,revisionStatement,validateTags,validateSchedule} from '@/lib/publishing';
import {topicKey} from '@/lib/publishing-types';
import type {Post} from '@/lib/types';
import {redirectFields} from '@/lib/story-redirect';
import {coverSetting} from '@/lib/article-cover';
import {isBlocked} from '@/lib/profile-details';
import {queuePublication,cancelUnavailableEmails} from '@/lib/email';
import {getChatGPTUser} from '@/app/chatgpt-auth';
import {database,loadPlatform,findPublishedPost,postComments} from '@/lib/platform';
import {accessFor,getSettings,canPublish,logStatement} from '@/lib/access';
import {sampleProfiles} from '@/lib/samples';
import {textValue,safeUrl,imageUrl,validHandle,validTopic} from '@/lib/validation';
export const dynamic='force-dynamic';
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
export async function GET(request:Request){try{const id=new URL(request.url).searchParams.get('comments');if(id){if(!await findPublishedPost(id))return json({error:'Story not found.'},404);return json({comments:await postComments(id)});}return json(await loadPlatform());}catch{return json({error:'Could not load the platform. Please try again.'},503)}}
export async function POST(request:Request){
 let audienceHeaders:Record<string,string>|undefined;
 try{
 const origin=request.headers.get('origin');if(origin&&origin!==new URL(request.url).origin)return json({error:'Invalid request origin.'},403);
 if(Number(request.headers.get('content-length')??0)>150000)return json({error:'This request is too large.'},413);
 const user=await getChatGPTUser();if(!user)return json({error:'Please sign in to continue.'},401);
 const db=database(),body=await request.json() as Record<string,unknown>,action=textValue(body.action,40,true),now=new Date().toISOString(),id=user.userId;
 const access=await accessFor(user),settings=await getSettings();if(access.status!=='active')return json({error:'Your account is '+access.status+'. Contact the site owner for assistance.'},403);
 const profile=await db.prepare('SELECT id FROM profiles WHERE id=?').bind(id).first();
 if(action==='profile'){
 if(!profile&&!settings.registrationEnabled&&!access.owner)return json({error:'New profile registration is currently paused.'},403);
 const handle=validHandle(body.handle),name=textValue(body.name,80,true),bio=textValue(body.bio,500),avatar=imageUrl(body.avatar),topic=validTopic(body.topic);
 if(sampleProfiles.some(p=>p.handle===handle))return json({error:'That handle is already taken. Try another.'},409);
 const existing=await db.prepare('SELECT id FROM profiles WHERE handle=? AND id<>?').bind(handle,id).first();if(existing)return json({error:'That handle is already taken. Try another.'},409);
 await db.prepare('INSERT INTO profiles (id,handle,name,bio,avatar,topic,created_at,email) VALUES (?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET handle=excluded.handle,name=excluded.name,bio=excluded.bio,avatar=excluded.avatar,topic=excluded.topic,email=excluded.email').bind(id,handle,name,bio,avatar,topic,now,user.email).run();
 }else{
 if(!profile)return json({error:'Create your creator profile first.',needsProfile:true},409);
 if(action==='post'){
 if(access.role==='reader')return json({error:'Your account has a Reader role. Ask an administrator for publishing access.'},403);
 const postId=textValue(body.id,100)||crypto.randomUUID(),title=textValue(body.title,160,true),content=textValue(body.content,50000,true),excerpt=textValue(body.excerpt,300)||content.slice(0,160),image=imageUrl(body.image),topic=validTopic(body.topic),link=safeUrl(body.link),requestedStatus=body.status==='published'?(canPublish(access,settings)?'published':'pending'):body.status==='scheduled'?(canPublish(access,settings)?'scheduled':'pending'):'draft';
 const old=await db.prepare('SELECT '+postFields+' FROM posts WHERE id=?').bind(postId).first<Post&{tagsJson:string}>();if(old&&old.authorId!==id)return json({error:'You can only edit your own stories.'},403);if(body.id&&!old)return json({error:'Story not found.'},404);
 if(old&&body.baseUpdatedAt!==undefined&&body.baseUpdatedAt!==old.updatedAt)return json({error:'This story changed in another editor. Your recovery copy is safe; reopen the latest story before saving.'},409);
 const schedule=validateSchedule(body.scheduledAt??old?.scheduledAt,body.scheduleTimezone??old?.scheduleTimezone),tags=validateTags(body.tags??(old?JSON.parse(old.tagsJson):[]));if(body.status==='scheduled'&&(!schedule.scheduledAt||Date.parse(schedule.scheduledAt)<=Date.now()))return json({error:'Choose a future date and time to schedule this story.'},400);
 const status=['published','scheduled'].includes(requestedStatus)&&old&&(['removed','rejected'].includes(old.status)||!!old.reviewNote)&&!['admin','editor'].includes(access.role)?'pending':requestedStatus;
 const scheduledAt=body.status==='scheduled'?schedule.scheduledAt:'',publishedAt=status==='published'?(old?.status==='published'?old.publishedAt||old.createdAt:now):old?.publishedAt||'';
 const format=body.contentFormat==='markdown'?'markdown':'plain',showCover=coverSetting(body.showCover,old?.showCover),redirect=redirectFields(body,old);
 const statements=[db.prepare('INSERT INTO posts (id,author_id,title,excerpt,content,image,topic,status,link,created_at,updated_at,content_format,show_cover,tags_json,scheduled_at,schedule_timezone,published_at,redirect_enabled,redirect_url) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET redirect_enabled=excluded.redirect_enabled,redirect_url=excluded.redirect_url,tags_json=excluded.tags_json,scheduled_at=excluded.scheduled_at,schedule_timezone=excluded.schedule_timezone,published_at=excluded.published_at,content_format=excluded.content_format,show_cover=excluded.show_cover,title=excluded.title,excerpt=excluded.excerpt,content=excluded.content,image=excluded.image,topic=excluded.topic,status=excluded.status,link=excluded.link,featured=0,updated_at=excluded.updated_at WHERE posts.updated_at=?').bind(postId,id,title,excerpt,content,image,topic,status,link,now,now,format,showCover,JSON.stringify(tags),scheduledAt,schedule.scheduleTimezone,publishedAt,redirect.redirectEnabled,redirect.redirectUrl,old?.updatedAt??'')];
 if(old){statements.unshift(revisionStatement(old,now));statements.push(db.prepare('DELETE FROM post_revisions WHERE post_id=? AND id NOT IN (SELECT id FROM post_revisions WHERE post_id=? ORDER BY created_at DESC LIMIT 20)').bind(postId,postId));}
 if(status!=='published'&&old?.status==='published')statements.push(db.prepare('DELETE FROM notifications WHERE post_id=? AND EXISTS(SELECT 1 FROM posts WHERE id=? AND updated_at=?)').bind(postId,postId,now));
 if(status==='published'&&old?.status!=='published')statements.push(db.prepare('INSERT INTO notifications (id,user_id,post_id,title,read,created_at) SELECT ? || user_id,user_id,?,?,0,? FROM follows WHERE author_id=? AND EXISTS(SELECT 1 FROM posts WHERE id=? AND status=\'published\' AND updated_at=?)').bind(crypto.randomUUID(),postId,title,now,id,postId,now));
 const saved=await db.batch(statements);if(!saved[old?1:0].meta.changes)return json({error:'This story changed while you were saving. Reopen the latest story; your recovery copy is safe.'},409);
 await cancelUnavailableEmails();
 if(status==='published'&&old?.status!=='published')await queuePublication(postId);
 return json({state:await loadPlatform(),postId,postStatus:status});
 }else if(action==='delete-post'){
 const postId=textValue(body.id,100,true);const post=await db.prepare('SELECT author_id AS authorId FROM posts WHERE id=?').bind(postId).first<{authorId:string}>();if(post?.authorId!==id)return json({error:'Story not found or not owned by you.'},403);
 await db.batch([db.prepare('DELETE FROM posts WHERE id=? AND author_id=?').bind(postId,id),db.prepare('DELETE FROM post_revisions WHERE post_id=?').bind(postId),db.prepare('DELETE FROM story_autosaves WHERE user_id=? AND story_key=?').bind(id,postId),db.prepare('DELETE FROM publication_jobs WHERE post_id=?').bind(postId),db.prepare('DELETE FROM bookmarks WHERE post_id=?').bind(postId),db.prepare('DELETE FROM reactions WHERE post_id=?').bind(postId),db.prepare('DELETE FROM comments WHERE post_id=?').bind(postId),db.prepare('DELETE FROM notifications WHERE post_id=?').bind(postId),db.prepare('DELETE FROM post_seo WHERE post_id=?').bind(postId),db.prepare('DELETE FROM analytics_events WHERE post_id=?').bind(postId),db.prepare("UPDATE email_queue SET status='cancelled' WHERE post_id=? AND status IN ('queued','failed')").bind(postId)]);
 }else if(action==='follow-topic'){
 const label=validateTags([body.topic])[0],key=topicKey(label);if(body.active===true)await db.prepare('INSERT OR IGNORE INTO topic_follows(user_id,topic_key,label,created_at) VALUES(?,?,?,?)').bind(id,key,label,now).run();else await db.prepare('DELETE FROM topic_follows WHERE user_id=? AND topic_key=?').bind(id,key).run();
 }else if(action==='follow'){
 const target=textValue(body.id,100,true);if(await isBlocked(id,target))return json({error:'This creator connection is unavailable.'},403);if(target===id)return json({error:'You cannot follow yourself.'},400);
 if(!sampleProfiles.some(p=>p.id===target)&&!await db.prepare('SELECT id FROM profiles WHERE id=? AND status=\'active\'').bind(target).first())return json({error:'Creator not found.'},404);
 if(body.active===true){const result=await db.prepare('INSERT OR IGNORE INTO follows(user_id,author_id,created_at) VALUES(?,?,?)').bind(id,target,now).run();if(result.meta.changes&&!sampleProfiles.some(p=>p.id===target)){const identity=await audienceIdentity(request);await audienceEvent(target,identity.visitor,'follow');audienceHeaders=identity.headers;}}else await db.prepare('DELETE FROM follows WHERE user_id=? AND author_id=?').bind(id,target).run();
 }else if(action==='bookmark'||action==='reaction'){
 const postId=textValue(body.id,100,true);if(!await findPublishedPost(postId))return json({error:'Story not found.'},404);
 if(action==='bookmark'){if(body.active===true)await db.prepare('INSERT OR IGNORE INTO bookmarks(user_id,post_id,created_at) VALUES(?,?,?)').bind(id,postId,now).run();else await db.prepare('DELETE FROM bookmarks WHERE user_id=? AND post_id=?').bind(id,postId).run();}
 else {if(body.active===true)await db.prepare('INSERT OR IGNORE INTO reactions(user_id,post_id,created_at) VALUES(?,?,?)').bind(id,postId,now).run();else await db.prepare('DELETE FROM reactions WHERE user_id=? AND post_id=?').bind(id,postId).run();}
 }else if(action==='link'){
 if(access.role==='reader')return json({error:'Reader accounts cannot publish links.'},403);
 const linkId=textValue(body.id,100)||crypto.randomUUID(),title=textValue(body.title,100,true),url=safeUrl(body.url,true);
 const old=await db.prepare('SELECT author_id AS authorId FROM links WHERE id=?').bind(linkId).first<{authorId:string}>();if(old&&old.authorId!==id)return json({error:'You can only edit your own links.'},403);if(body.id&&!old)return json({error:'Link not found.'},404);
 await db.prepare('INSERT INTO links(id,author_id,title,url,position) VALUES(?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET title=excluded.title,url=excluded.url').bind(linkId,id,title,url,Date.now()).run();
 }else if(action==='delete-link')await db.prepare('DELETE FROM links WHERE id=? AND author_id=?').bind(textValue(body.id,100,true),id).run();
 else if(action==='comment'){
 if(!settings.commentsEnabled)return json({error:'Comments are currently disabled.'},403);
 const postId=textValue(body.id,100,true),content=textValue(body.content,2000,true);if(!await findPublishedPost(postId))return json({error:'Story not found.'},404);
 await addThreadComment(id,postId,content);return json({comments:await postComments(postId),state:await loadPlatform()});
 }else if(action==='report'){
 if(!settings.reportsEnabled)return json({error:'Content reporting is currently disabled.'},403);
 const targetId=textValue(body.id,100,true),targetType=textValue(body.targetType,20,true),reason=textValue(body.reason,40,true),details=textValue(body.details,2000);
 if(!['post','comment'].includes(targetType)||!['Spam','Harassment','Copyright','Misinformation','Other'].includes(reason))return json({error:'Choose a valid report type and reason.'},400);
 if(targetId.startsWith('sample-'))return json({error:'Illustrative samples cannot be reported.'},400);
 const target=targetType==='post'?await findPublishedPost(targetId):await db.prepare('SELECT id,post_id AS postId FROM comments WHERE id=?').bind(targetId).first<{id:string;postId:string}>();if(targetType==='comment'&&target&&!await findPublishedPost((target as {postId:string}).postId))return json({error:'Content not found.'},404);if(!target)return json({error:'Content not found.'},404);
 if(await db.prepare("SELECT id FROM reports WHERE target_id=? AND target_type=? AND reporter_id=? AND status='open'").bind(targetId,targetType,id).first())return json({error:'You have already reported this content. The moderation team will review it.'},409);
 await db.prepare("INSERT INTO reports(id,target_id,target_type,reporter_id,reason,details,status,resolution,created_at) VALUES(?,?,?,?,?,?,'open','',?)").bind(crypto.randomUUID(),targetId,targetType,id,reason,details,now).run();
 }else if(action==='read-notifications')await db.prepare('UPDATE notifications SET read=1 WHERE user_id=?').bind(id).run();
 else return json({error:'Unknown action.'},400);
 }
 await cancelUnavailableEmails();
 return audienceHeaders?Response.json({state:await loadPlatform()},{headers:audienceHeaders}):json({state:await loadPlatform()});
 }catch(error){const msg=error instanceof Error?error.message:'Could not save. Please try again.';if(/UNIQUE constraint|profiles_handle_unique/i.test(msg))return json({error:'That handle is already taken.'},409);return json({error:/D1|SQL|binding|constraint/i.test(msg)?'Could not save your changes. Please try again.':msg},400);}
}
