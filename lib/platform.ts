import {publishDueStories} from './publishing';
import {visibleComments} from './community';
import {readTags} from './publishing-types';
import {topics} from './types';
import {publicCreatorAds} from './creator-ads';
import {publicProfileDetails,blockedIds,isBlocked} from './profile-details';
import {publicSeo,listSeo} from './seo';
import {emailPreferences} from './email';
import {env} from 'cloudflare:workers';
import {getChatGPTUser} from '@/app/chatgpt-auth';
import {accessFor,getSettings,publicAds} from './access';
import {sampleProfiles,samplePosts,sampleLinks} from './samples';
import type {PlatformState,Profile,Post,LinkItem,Comment,Notice} from './types';
export function database():D1Database {if(!env.DB)throw new Error('Database connection is unavailable. Please try again.');return env.DB;}
export async function loadPlatform():Promise<PlatformState> {
 await publishDueStories();
 const user=await getChatGPTUser(), db=database();const [access,settings,ads]=await Promise.all([accessFor(user),getSettings(),publicAds()]);
 const [p,s,l,counts,cc,fc]=await Promise.all([
 db.prepare("SELECT id,handle,name,bio,avatar,topic,verified,created_at AS createdAt,details_json AS detailsJson,COALESCE((SELECT rss_enabled FROM creator_options WHERE user_id=profiles.id),1) AS rssEnabled FROM profiles WHERE status='active' OR id=?").bind(user?.userId??'').all<Profile&{detailsJson?:string}>(),
 db.prepare(`SELECT id,author_id AS authorId,title,excerpt,content,image,topic,status,link,created_at AS createdAt,updated_at AS updatedAt,review_note AS reviewNote,featured,content_format AS contentFormat,show_cover AS showCover,redirect_enabled AS redirectEnabled,redirect_url AS redirectUrl,tags_json AS tagsJson,scheduled_at AS scheduledAt,schedule_timezone AS scheduleTimezone,published_at AS publishedAt FROM posts WHERE (status='published' AND author_id IN (SELECT id FROM profiles WHERE status='active')) OR author_id=? ORDER BY COALESCE(NULLIF(published_at,''),created_at) DESC`).bind(user?.userId??'').all<Post>(),
 db.prepare("SELECT id,author_id AS authorId,title,url,position FROM links WHERE author_id IN (SELECT id FROM profiles WHERE status='active') ORDER BY position").all<LinkItem>(),
 db.prepare('SELECT post_id AS postId,COUNT(*) AS count FROM reactions GROUP BY post_id').all<{postId:string;count:number}>(),
 db.prepare('SELECT post_id AS postId,COUNT(*) AS count FROM comments GROUP BY post_id').all<{postId:string;count:number}>(),
 db.prepare('SELECT author_id AS authorId,COUNT(*) AS count FROM follows GROUP BY author_id').all<{authorId:string;count:number}>()
 ]);
 const hidden=new Set(user?await blockedIds(user.userId):[]),publishedIds=new Set(s.results.filter(p=>p.status==='published').map(p=>p.id));
 const profiles=[...p.results,...(settings.showSamples?sampleProfiles:[])].filter(x=>!hidden.has(x.id)).map(x=>{const {detailsJson,...publicFields}=x as Profile&{detailsJson?:string};return {...publicFields,details:publicProfileDetails(detailsJson??'{}',publishedIds),followers:fc.results.find(r=>r.authorId===x.id)?.count??0}});
 const trend=(await db.prepare(`SELECT p.id,(SELECT COUNT(DISTINCT e.visitor_id) FROM analytics_events e WHERE e.post_id=p.id AND e.created_at>=? AND e.seconds>=5) AS readers7,(SELECT COUNT(*) FROM reactions r JOIN profiles a ON a.id=r.user_id AND a.status='active' WHERE r.post_id=p.id AND r.user_id<>p.author_id AND r.created_at>=?) AS recentLikes,(SELECT COUNT(DISTINCT c.user_id) FROM comments c JOIN profiles a ON a.id=c.user_id AND a.status='active' WHERE c.post_id=p.id AND c.user_id<>p.author_id AND c.created_at>=?) AS recentComments FROM posts p WHERE p.status='published'`).bind(...Array(3).fill(new Date(Date.now()-7*86400000).toISOString())).all<{id:string;readers7:number;recentLikes:number;recentComments:number}>()).results;
 const allPosts=[...s.results,...(settings.showSamples?samplePosts:[])].filter(x=>!hidden.has(x.authorId)).map(x=>{const {tagsJson,...post}=x as Post&{tagsJson?:string},activity=trend.find(t=>t.id===x.id);return {...post,tags:readTags(tagsJson??x.tags),readers7:activity?.readers7??0,trendScore:activity?activity.readers7+2*activity.recentLikes+3*activity.recentComments:0,likes:counts.results.find(r=>r.postId===x.id)?.count??0,commentCount:cc.results.find(r=>r.postId===x.id)?.count??0}});
 const result:PlatformState={user:user?{id:user.userId,name:user.fullName??'Creator'}:null,profile:profiles.find(p=>p.id===user?.userId)??null,profiles,posts:allPosts.filter(p=>p.status==='published'),drafts:allPosts.filter(p=>p.status==='draft'),scheduled:allPosts.filter(p=>p.status==='scheduled'&&p.authorId===user?.userId),followedTopics:[],topicOptions:Array.from(new Set([...topics.slice(1),...allPosts.filter(p=>p.status==='published').flatMap(p=>p.tags??[])])),submissions:allPosts.filter(p=>['pending','rejected','removed'].includes(p.status)),access,settings,ads,creatorAds:(await publicCreatorAds()).filter(c=>profiles.some(p=>p.id===c.userId&&!p.sample)),seo:user? (await listSeo()).filter(s=>allPosts.some(p=>p.id===s.postId)):await publicSeo(),emailPreferences:user?await emailPreferences(user.userId):{stories:false,editorial:false},links:[...l.results,...(settings.showSamples?sampleLinks:[])].filter(l=>!hidden.has(l.authorId)),follows:[],bookmarks:[],reactions:[],comments:[],notifications:[]};
 if(user){const [f,b,r,n,tf]=await Promise.all([
 db.prepare('SELECT author_id AS id FROM follows WHERE user_id=?').bind(user.userId).all<{id:string}>(),
 db.prepare('SELECT post_id AS id FROM bookmarks WHERE user_id=?').bind(user.userId).all<{id:string}>(),
 db.prepare('SELECT post_id AS id FROM reactions WHERE user_id=?').bind(user.userId).all<{id:string}>(),
 db.prepare("SELECT n.id,n.post_id AS postId,n.title,n.read,n.created_at AS createdAt,n.comment_id AS commentId FROM notifications n WHERE n.user_id=? AND (n.comment_id IS NULL OR EXISTS(SELECT 1 FROM comments c JOIN profiles a ON a.id=c.user_id WHERE c.id=n.comment_id AND a.status='active' AND NOT EXISTS(SELECT 1 FROM user_blocks b WHERE (b.user_id=n.user_id AND b.blocked_id=c.user_id) OR (b.blocked_id=n.user_id AND b.user_id=c.user_id)))) ORDER BY n.created_at DESC LIMIT 100").bind(user.userId).all<Notice>(),
 db.prepare('SELECT topic_key AS topic FROM topic_follows WHERE user_id=?').bind(user.userId).all<{topic:string}>()]);
 result.followedTopics=tf.results.map(x=>x.topic);
 result.follows=f.results.map(x=>x.id);result.bookmarks=b.results.map(x=>x.id);result.reactions=r.results.map(x=>x.id);result.notifications=n.results.filter(n=>allPosts.some(p=>p.id===n.postId));
 }
 return result;
}
export async function findPublishedPost(id:string) {await publishDueStories();const post=((await getSettings()).showSamples?samplePosts.find(p=>p.id===id):null)??await database().prepare(`SELECT id,author_id AS authorId,title,status FROM posts WHERE id=? AND status='published' AND author_id IN (SELECT id FROM profiles WHERE status='active')`).bind(id).first<{id:string;authorId:string;title:string;status:string}>();const u=await getChatGPTUser();return post&&(!u||!await isBlocked(u.userId,post.authorId))?post:null;}
export async function postComments(postId:string){return visibleComments(postId,(await getChatGPTUser())?.userId);}
