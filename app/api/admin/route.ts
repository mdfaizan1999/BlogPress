import {validateAppearance} from '@/lib/appearance';
import {postFields,revisionStatement,validateTags} from '@/lib/publishing';
import type {Post} from '@/lib/types';
import {redirectFields} from '@/lib/story-redirect';
import {coverSetting} from '@/lib/article-cover';
import {queuePublication,queueEditorial,cancelUnavailableEmails} from '@/lib/email';
import {getChatGPTUser} from '@/app/chatgpt-auth';
import {adminDb,accessFor,canManage,ownerEmail,logStatement,getSettings} from '@/lib/access';
import {loadAdmin} from '@/lib/admin';
import {textValue,safeUrl,imageUrl,validTopic} from '@/lib/validation';
import type {SiteSettings} from '@/lib/admin-types';
export const dynamic='force-dynamic';
const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
export async function GET(){const user=await getChatGPTUser();if(!user)return json({error:'Sign in to access administration.'},401);const a=await accessFor(user);if(!canManage(a))return json({error:'You do not have administration access.'},403);try{return json(await loadAdmin())}catch{return json({error:'Could not load administration.'},503)}}
export async function POST(request:Request){try{
 const origin=request.headers.get('origin');if(origin&&origin!==new URL(request.url).origin)return json({error:'Invalid request origin.'},403);
 if(Number(request.headers.get('content-length')??0)>150000)return json({error:'Request too large.'},413);
 const user=await getChatGPTUser();if(!user)return json({error:'Sign in to access administration.'},401);const access=await accessFor(user);if(!canManage(access))return json({error:'You do not have administration access.'},403);
 const body=await request.json() as Record<string,unknown>,action=textValue(body.action,40,true),db=adminDb(),now=new Date().toISOString(),actor=user.userId;
 if(['user-update','settings','registration','appearance','ad-config','ad-unit','delete-ad'].includes(action)&&access.role!=='admin')return json({error:'Only administrators can manage this section.'},403);
 if(action==='appearance'){
 if(request.headers.get('origin')!==new URL(request.url).origin)return json({error:'Invalid request origin.'},403);if(body.actor!==actor)return json({error:'Account changed. Reload before saving.'},409);const appearance=validateAppearance(body.appearance);await db.batch([db.prepare('INSERT INTO site_settings(key,value,updated_at,updated_by) VALUES(?,?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at,updated_by=excluded.updated_by').bind('appearance',JSON.stringify(appearance),now,actor),logStatement(actor,'appearance','site','Updated website appearance: '+appearance.preset+(appearance.enabled?' (customized)':' (default)'))]);
 }else if(action==='registration'){
 if(origin!==new URL(request.url).origin)return json({error:'Invalid request origin.'},403);
 if(body.actor!==actor)return json({error:'Account changed. Reload before saving.'},409);
 if(typeof body.registrationEnabled!=='boolean'||Object.keys(body).some(k=>!['action','actor','registrationEnabled'].includes(k)))return json({error:'Provide only a registration setting. External login providers are not supported.'},400);
 await db.batch([db.prepare('INSERT INTO site_settings(key,value,updated_at,updated_by) VALUES(?,?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at,updated_by=excluded.updated_by').bind('registrationEnabled',JSON.stringify(body.registrationEnabled),now,actor),logStatement(actor,'registration','site',body.registrationEnabled?'Opened new profile registration':'Paused new profile registration')]);
 }else if(action==='user-update'){
 const id=textValue(body.id,100,true),role=textValue(body.role,20,true),status=textValue(body.status,20,true),note=textValue(body.note,500);
 if(!['admin','editor','contributor','reader'].includes(role)||!['active','suspended','banned'].includes(status))return json({error:'Choose a valid role and account status.'},400);
 const target=await db.prepare('SELECT id,email,name,status FROM profiles WHERE id=?').bind(id).first<{id:string;email:string|null;name:string;status:string}>();if(!target)return json({error:'User not found.'},404);
 if(target.status==='deleted')return json({error:'Deleted accounts cannot be restored.'},403);
 if(id===actor||target.email?.toLowerCase()===ownerEmail())return json({error:'The owner and your own administrator access are protected.'},403);
 await db.batch([db.prepare('UPDATE profiles SET role=?,status=?,trusted=?,verified=? WHERE id=?').bind(role,status,body.trusted===true?1:0,body.verified===true?1:0,id),logStatement(actor,'user-update',id,`${target.name}: ${role}, ${status}${note?' — '+note:''}`)]);
 }else if(action==='post-review'){
 const id=textValue(body.id,100,true),decision=textValue(body.decision,30,true),note=textValue(body.note,1000),post=await db.prepare('SELECT '+postFields+' FROM posts WHERE id=?').bind(id).first<Post>();if(!post)return json({error:'Story not found.'},404);
 if(!['approve','reject','unpublish','remove','feature','unfeature'].includes(decision))return json({error:'Choose a valid review action.'},400);
 if(access.role==='editor'&&post.status==='draft'&&post.authorId!==actor)return json({error:'Private drafts are only available to their author and administrators.'},403);
 if(['reject','remove'].includes(decision)&&!note)return json({error:'Add a reason so the creator understands the decision.'},400);
 if(decision==='approve'&&!await db.prepare("SELECT id FROM profiles WHERE id=? AND status='active'").bind(post.authorId).first())return json({error:'Restore the creator’s account before publishing their story.'},409);
 const statements:D1PreparedStatement[]=[revisionStatement(post,now)];
 if(['feature','unfeature'].includes(decision)){if(post.status!=='published')return json({error:'Only published stories can be featured.'},400);statements.push(db.prepare('UPDATE posts SET featured=?,updated_at=? WHERE id=?').bind(decision==='feature'?1:0,now,id));}
 else {const status=decision==='approve'?(post.scheduledAt&&Date.parse(post.scheduledAt)>Date.now()?'scheduled':'published'):decision==='reject'?'rejected':decision==='remove'?'removed':'draft';statements.push(db.prepare('UPDATE posts SET status=?,review_note=?,featured=0,updated_at=?,scheduled_at=?,published_at=? WHERE id=?').bind(status,note,now,decision==='approve'?post.scheduledAt||'':'',status==='published'?(post.status==='published'?post.publishedAt||now:now):post.publishedAt||'',id));if(status!=='published')statements.push(db.prepare('DELETE FROM notifications WHERE post_id=?').bind(id));if(status==='published'&&post.status!=='published')statements.push(db.prepare('INSERT INTO notifications(id,user_id,post_id,title,read,created_at) SELECT ? || user_id,user_id,?,?,0,? FROM follows WHERE author_id=?').bind(crypto.randomUUID(),id,post.title,now,post.authorId));}
 statements.push(db.prepare('DELETE FROM post_revisions WHERE post_id=? AND id NOT IN (SELECT id FROM post_revisions WHERE post_id=? ORDER BY created_at DESC LIMIT 20)').bind(id,id));
 statements.push(logStatement(actor,'post-'+decision,id,`${decision}: ${post.title}${note?' — '+note:''}`));await db.batch(statements);
 if(decision==='approve'&&post.status!=='published')await queuePublication(id);
 if(['approve','reject','remove','unpublish'].includes(decision))await queueEditorial(id,decision,note);
 }else if(action==='post-edit'){
 const id=textValue(body.id,100,true),post=await db.prepare('SELECT '+postFields+' FROM posts WHERE id=?').bind(id).first<Post&{tagsJson:string}>();if(!post)return json({error:'Story not found.'},404);if(access.role==='editor'&&post.status==='draft'&&post.authorId!==actor)return json({error:'This draft is private.'},403);
 const title=textValue(body.title,160,true),content=textValue(body.content,50000,true),excerpt=textValue(body.excerpt,300),topic=validTopic(body.topic),link=safeUrl(body.link),image=imageUrl(body.image),redirect=redirectFields(body,post);
 await db.batch([revisionStatement(post,now),db.prepare('UPDATE posts SET title=?,content=?,excerpt=?,topic=?,link=?,image=?,content_format=?,show_cover=?,redirect_enabled=?,redirect_url=?,tags_json=?,updated_at=? WHERE id=?').bind(title,content,excerpt,topic,link,image,body.contentFormat==='markdown'?'markdown':'plain',coverSetting(body.showCover,post.showCover),redirect.redirectEnabled,redirect.redirectUrl,JSON.stringify(validateTags(body.tags??JSON.parse(post.tagsJson))),now,id),logStatement(actor,'post-edit',id,'Edited story: '+title)]);
 }else if(action==='report-resolve'){
 const id=textValue(body.id,100,true),decision=textValue(body.decision,20,true),note=textValue(body.note,1000,true),report=await db.prepare('SELECT target_id AS targetId,target_type AS targetType,status FROM reports WHERE id=?').bind(id).first<{targetId:string;targetType:string;status:string}>();if(!report)return json({error:'Report not found.'},404);if(report.status!=='open')return json({error:'This report has already been resolved.'},409);if(!['dismiss','remove'].includes(decision))return json({error:'Choose a valid moderation decision.'},400);
 const statements:D1PreparedStatement[]=[];
 if(decision==='remove'){if(report.targetType==='post'){statements.push(db.prepare("UPDATE posts SET status='removed',scheduled_at='',review_note=?,featured=0,updated_at=? WHERE id=?").bind(note,now,report.targetId));statements.push(db.prepare('DELETE FROM notifications WHERE post_id=?').bind(report.targetId));}else if(report.targetType==='message')statements.push(db.prepare('DELETE FROM dm_messages WHERE id=?').bind(report.targetId));else statements.push(db.prepare('DELETE FROM comments WHERE id=?').bind(report.targetId));}
 statements.push(db.prepare('UPDATE reports SET status=?,resolution=?,resolved_by=?,resolved_at=? WHERE target_id=? AND target_type=? AND status=\'open\'').bind(decision==='remove'?'actioned':'dismissed',note,actor,now,report.targetId,report.targetType));statements.push(logStatement(actor,'report-'+decision,report.targetId,note));await db.batch(statements);
 }else if(action==='delete-comment'){
 const id=textValue(body.id,100,true),note=textValue(body.note,1000,true);if(!await db.prepare('SELECT id FROM comments WHERE id=?').bind(id).first())return json({error:'Comment not found.'},404);
 await db.batch([db.prepare('DELETE FROM comments WHERE id=?').bind(id),db.prepare("UPDATE reports SET status='actioned',resolution=?,resolved_by=?,resolved_at=? WHERE target_type='comment' AND target_id=? AND status='open'").bind(note,actor,now,id),logStatement(actor,'comment-remove',id,note)]);
 }else if(action==='settings'){
 const input=body.settings as Record<string,unknown>;if(!input||typeof input!=='object')return json({error:'Complete the site settings.'},400);
 const current=await getSettings();const settings:Partial<SiteSettings>={siteName:textValue(input.siteName,70,true),description:textValue(input.description,300,true),logoUrl:imageUrl(input.logoUrl),announcement:textValue(input.announcement,300),supportEmail:textValue(input.supportEmail,254),approvalRequired:input.approvalRequired===true,commentsEnabled:input.commentsEnabled===true,reportsEnabled:input.reportsEnabled===true,registrationEnabled:input.registrationEnabled===true,showSamples:input.showSamples===true,privacy:textValue(input.privacy,10000,true),terms:textValue(input.terms,10000,true),contentPolicy:textValue(input.contentPolicy,10000,true)};
 if(settings.supportEmail&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(settings.supportEmail))return json({error:'Enter a valid support email.'},400);
 await db.batch([...Object.entries(settings).map(([key,value])=>db.prepare('INSERT INTO site_settings(key,value,updated_at,updated_by) VALUES(?,?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at,updated_by=excluded.updated_by').bind(key,JSON.stringify(value),now,actor)),logStatement(actor,'settings','site','Updated site settings'+(current.approvalRequired!==settings.approvalRequired?'; changed post approval policy':''))]);
 }else if(action==='ad-config'){
 const enabled=body.enabled===true,publisher=textValue(body.publisherId,40);if(publisher&&!/^ca-pub-\d{16}$/.test(publisher))return json({error:'Use a publisher ID in the format ca-pub- followed by 16 digits.'},400);if(enabled&&(!publisher||body.confirmApproved!==true))return json({error:'An approved publisher ID and acknowledgement are required to enable ads.'},400);
 await db.batch([db.prepare('INSERT INTO site_settings(key,value,updated_at,updated_by) VALUES(?,?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at,updated_by=excluded.updated_by').bind('adsEnabled',JSON.stringify(enabled),now,actor),db.prepare('INSERT INTO site_settings(key,value,updated_at,updated_by) VALUES(?,?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at,updated_by=excluded.updated_by').bind('publisherId',JSON.stringify(publisher),now,actor),logStatement(actor,'ad-config','ads',enabled?'Enabled advertising delivery':'Advertising delivery disabled')]);
 }else if(action==='ad-unit'){
 const id=textValue(body.id,100)||crypto.randomUUID(),name=textValue(body.name,80,true),placement=textValue(body.placement,20,true),format=textValue(body.format,20,true),slot=textValue(body.slot,20,true);
 if(!['sidebar','story'].includes(placement)||!['rectangle','responsive'].includes(format)||!/^\d{6,20}$/.test(slot))return json({error:'Choose a supported placement and a numeric ad slot ID.'},400);
 const exists=await db.prepare('SELECT id FROM ad_units WHERE placement=? AND id<>?').bind(placement,id).first();if(exists)return json({error:'This placement already has an ad unit. Edit it instead.'},409);
 if(body.id&&!await db.prepare('SELECT id FROM ad_units WHERE id=?').bind(id).first())return json({error:'Ad unit not found.'},404);
 await db.batch([db.prepare('INSERT INTO ad_units(id,name,placement,format,slot,enabled,updated_at) VALUES(?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,placement=excluded.placement,format=excluded.format,slot=excluded.slot,enabled=excluded.enabled,updated_at=excluded.updated_at').bind(id,name,placement,format,slot,body.enabled===true?1:0,now),logStatement(actor,'ad-unit',id,'Saved ad unit: '+name)]);
 }else if(action==='delete-ad'){
 const id=textValue(body.id,100,true);await db.batch([db.prepare('DELETE FROM ad_units WHERE id=?').bind(id),logStatement(actor,'ad-delete',id,'Removed an ad unit')]);
 }else return json({error:'Unknown admin action.'},400);
 await cancelUnavailableEmails();
 return json({state:await loadAdmin()});
 }catch(error){const msg=error instanceof Error?error.message:'Could not save.';return json({error:/D1|SQL|constraint|binding/i.test(msg)?'Could not save the change. Please try again.':msg},400)}
}
