import {adminDb} from './access';
import {visibleStorySQL} from './reader';
import {searchExpression,languages,readingMinutes} from './reader-types';
export type SearchResult={id:string;title:string;excerpt:string;snippet:string;topic:string;language:string;creator:string;verified:number;handle:string;slug:string;content:string;minutes:number;redirectEnabled:number;redirectUrl:string};
export async function searchStories(params:URLSearchParams,userId=''){
 const query=(params.get('q')??'').trim().slice(0,120),expression=searchExpression(query),topic=(params.get('topic')??'').slice(0,60),creator=(params.get('creator')??'').slice(0,100),language=(params.get('language')??'').slice(0,10),time=params.get('time')??'',page=Math.max(1,Math.min(100,Number(params.get('page'))||1))|0;
 const sql=[visibleStorySQL],bindings:unknown[]=[userId,userId];
 if(query&&!expression)sql.push('0');if(expression){sql.push('story_search MATCH ?');bindings.push(expression);}
 if(topic){sql.push('(p.topic=? OR EXISTS (SELECT 1 FROM json_each(p.tags_json) t WHERE lower(t.value)=lower(?)))');bindings.push(topic,topic);}
 if(creator){sql.push('a.handle=?');bindings.push(creator);}
 if(language){if(!languages.some(x=>x[0]===language))sql.push('0');else{sql.push("COALESCE(m.language,'und')=?");bindings.push(language);}}
 // Match the UI's 200-word estimate, normalizing whitespace before counting in SQLite.
 let normalized="replace(replace(replace(p.content,char(10),' '),char(13),' '),char(9),' ')";for(let i=0;i<8;i++)normalized="replace("+normalized+",'  ',' ')";normalized='trim('+normalized+')';const words='(length('+normalized+')-length(replace('+normalized+",' ',''))+1)";
 if(time==='short')sql.push(words+'<=1000');else if(time==='medium')sql.push(words+'>1000 AND '+words+'<=2000');else if(time==='long')sql.push(words+'>2000');
 const from=`FROM posts p JOIN profiles a ON a.id=p.author_id LEFT JOIN post_reading_meta m ON m.post_id=p.id LEFT JOIN post_seo s ON s.post_id=p.id ${expression?'JOIN story_search ON story_search.rowid=p.rowid':''} WHERE ${sql.join(' AND ')}`;
 const db=adminDb(),rows=await db.prepare(`SELECT p.id,p.title,p.excerpt,p.content,p.topic,p.redirect_enabled AS redirectEnabled,p.redirect_url AS redirectUrl,a.name AS creator,a.verified,a.handle,COALESCE(m.language,'und') AS language,COALESCE(s.slug,p.id) AS slug,${expression?"snippet(story_search,2,'','',' … ',24)":"p.excerpt"} AS snippet ${from} ORDER BY ${expression?'bm25(story_search,5,3,1,1,1),':''} COALESCE(NULLIF(p.published_at,''),p.created_at) DESC,p.id LIMIT 20 OFFSET ?`).bind(...bindings,(page-1)*20).all<SearchResult>();
 const total=await db.prepare(`SELECT count(*) AS n ${from}`).bind(...bindings).first<{n:number}>();
 const options=await db.prepare(`SELECT DISTINCT a.handle,a.name AS creator,p.topic FROM posts p JOIN profiles a ON a.id=p.author_id WHERE ${visibleStorySQL} ORDER BY a.name,p.topic`).bind(userId,userId).all<{handle:string;creator:string;topic:string}>();
 return {query,page,total:total?.n??0,results:rows.results.map(r=>({...r,content:undefined,minutes:readingMinutes(r.content)})),options:options.results};
}
