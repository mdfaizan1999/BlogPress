import {adminDb} from './access';
import {readerPreferences,type ReaderState} from './reader-types';
export const visibleStorySQL="p.status='published' AND a.status='active' AND NOT EXISTS (SELECT 1 FROM user_blocks b WHERE (b.user_id=? AND b.blocked_id=p.author_id) OR (b.blocked_id=? AND b.user_id=p.author_id))";
export async function readerState(userId:string):Promise<ReaderState>{
 const db=adminDb(),row=await db.prepare('SELECT preferences_json FROM reader_preferences WHERE user_id=?').bind(userId).first<{preferences_json:string}>();let preferences=readerPreferences(null),historyRevision='';try{const value=JSON.parse(row?.preferences_json??'{}');preferences=readerPreferences(value);if(typeof value?.historyRevision==='string')historyRevision=value.historyRevision;}catch{}
 const history=preferences.remember?(await db.prepare(`SELECT r.post_id AS postId,r.revision,r.progress,r.updated_at AS updatedAt,p.topic,p.title,COALESCE(s.slug,p.id) AS slug FROM reading_progress r JOIN posts p ON p.id=r.post_id JOIN profiles a ON a.id=p.author_id LEFT JOIN post_seo s ON s.post_id=p.id WHERE r.user_id=? AND ${visibleStorySQL} AND r.revision=p.updated_at ORDER BY r.updated_at DESC LIMIT 100`).bind(userId,userId,userId).all<ReaderState['history'][number]>()).results:[];
 return {preferences,history,historyRevision};
}
