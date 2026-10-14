import {XMLParser} from 'fast-xml-parser';
import {parseDocument} from 'htmlparser2';
type AnyNode=ReturnType<typeof parseDocument>['children'][number];
import {youtubeId} from './content';
import type {StorySnapshot} from './publishing-types';
import {safeUrl,imageUrl,validTopic} from './validation';
export type ImportedStory={externalId:string;sourceUrl:string;remoteUpdatedAt:string;snapshot:StorySnapshot};
const list=(v:unknown):any[]=>v==null?[]:Array.isArray(v)?v:[v];
const str=(v:any):string=>typeof v==='object'&&v!==null?String(v['#text']??''):String(v??'');
function url(v:unknown,image=false){try{return image?imageUrl(v):safeUrl(v)}catch{return ''}}
export function htmlMarkdown(html:string){
 const walk=(node:AnyNode):string=>{if(node.type==='text')return node.data.replace(/\u0000/g,'');if(!('children' in node))return '';const name='name' in node?node.name:'',a='attribs' in node?node.attribs:{};
 if(['script','style','form','button','input','object','embed','svg','noscript'].includes(name))return '';
 if(name==='iframe'){const id=youtubeId(a.src??'');return id?'\n\n@youtube(https://www.youtube.com/watch?v='+id+')\n\n':'';}
 const inner=node.children.map(walk).join('');if(name==='img'){const src=url(a.src,true);return src?'\n\n!['+(a.alt??'Image').replace(/[\[\]\r\n]/g,'')+']('+src+')\n\n':'';}
 if(name==='a'){const href=url(a.href);return href?'['+inner.replace(/[\[\]\r\n]/g,' ')+']('+href+')':inner;}
 if(/^h[1-6]$/.test(name))return '\n\n'+'#'.repeat(Math.min(3,Number(name[1])))+' '+inner.trim()+'\n\n';
 if(name==='br')return '\n';if(name==='li')return '\n- '+inner.trim();if(name==='blockquote')return '\n\n'+inner.trim().split('\n').map(x=>'> '+x).join('\n')+'\n\n';
 if(name==='pre')return '\n\n```\n'+inner.replace(/```/g,'').trim()+'\n```\n\n';if(['p','div','section','ul','ol','figure'].includes(name))return '\n\n'+inner+'\n\n';return inner;
 };return parseDocument(html).children.map(walk).join('').replace(/\n{3,}/g,'\n\n').trim();
}
export function importedStory(v:{id:string;title:string;content:string;excerpt?:string;image?:string;link?:string;updated?:string;tags?:string[]},topic:string):ImportedStory{
 const content=htmlMarkdown(v.content);if(!content||!v.title.trim())throw new Error('A source article is missing its title or content.');if(content.length>50000||v.title.length>160)throw new Error('An article exceeds the editor limits; shorten it at the source before importing.');
 const tags=(v.tags??[]).filter(x=>/^[\p{L}\p{N}][\p{L}\p{N}\p{M} _-]*$/u.test(x)&&x.length<=32).slice(0,8);
 return {externalId:v.id.slice(0,200),sourceUrl:url(v.link),remoteUpdatedAt:v.updated&&Number.isFinite(Date.parse(v.updated))?new Date(v.updated).toISOString():'',snapshot:{id:'',title:v.title.trim(),content,excerpt:htmlMarkdown(v.excerpt??'').replace(/[#*\[\]]/g,'').slice(0,300),image:url(v.image,true),link:'',topic:validTopic(topic),tags,contentFormat:'markdown',showCover:true,redirectEnabled:false,redirectUrl:'',scheduledAt:'',scheduleTimezone:'Asia/Kolkata',baseUpdatedAt:''}};
}
export function parseExport(xml:string,topic:string){if(new TextEncoder().encode(xml).length>2*1024*1024)throw new Error('Exports must be smaller than 2 MB. Split larger exports.');if(/<!DOCTYPE|<!ENTITY/i.test(xml))throw new Error('XML declarations containing document types or entities are not supported.');const root=new XMLParser({ignoreAttributes:false,attributeNamePrefix:'@_',parseTagValue:false,trimValues:false}).parse(xml);const items:ImportedStory[]=[];let kind='',origin='',label='';
 if(root.rss?.channel){const c=root.rss.channel;kind='wordpress-file';origin=url(str(c['wp:base_blog_url']??c.link));label=str(c.title);const rows=list(c.item),covers=new Map<string,string>();for(const r of rows)if(str(r['wp:post_type'])==='attachment')covers.set(str(r['wp:post_id']),url(str(r['wp:attachment_url']),true));for(const r of rows){if(str(r['wp:post_type'])!=='post'||!['publish','draft','pending','future','private'].includes(str(r['wp:status'])))continue;const cover=list(r['wp:postmeta']).find(m=>str(m['wp:meta_key'])==='_thumbnail_id');items.push(importedStory({id:str(r['wp:post_id'])||str(r.guid),title:str(r.title),content:str(r['content:encoded']),excerpt:str(r['excerpt:encoded']),image:cover?covers.get(str(cover['wp:meta_value'])):'',link:str(r.link),updated:str(r['wp:post_modified_gmt']),tags:list(r.category).filter(x=>x['@_domain']==='post_tag').map(str)},topic));}}
 else if(root.feed){const f=root.feed;kind='blogger-file';origin=str(f.id);label=str(f.title);for(const r of list(f.entry)){if(!list(r.category).some(c=>String(c['@_term']??'').endsWith('#post')))continue;items.push(importedStory({id:str(r.id),title:str(r.title),content:str(r.content),link:str(list(r.link).find(x=>x['@_rel']==='alternate')?.['@_href']),updated:str(r.updated),tags:list(r.category).filter(x=>!String(x['@_term']??'').includes('schemas.google.com')).map(x=>str(x['@_term']))},topic));}}
 else throw new Error('Upload a WordPress WXR export or a Blogger Atom/XML backup.');if(!origin||!items.length)throw new Error('No supported posts or source identity were found.');if(items.length>200)throw new Error('Import up to 200 articles per export. Split larger exports.');return {kind,origin:origin.slice(0,1000),label:label.slice(0,100)||'Imported blog',items};}
