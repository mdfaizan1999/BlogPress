import type {Post} from './types';
export const languages=[['und','Not specified'],['hi','Hindi'],['en','English'],['ur','Urdu'],['bn','Bengali'],['mr','Marathi'],['ta','Tamil'],['te','Telugu'],['gu','Gujarati'],['kn','Kannada'],['ml','Malayalam'],['pa','Punjabi'],['th','Thai'],['ja','Japanese'],['es','Spanish'],['fr','French'],['de','German'],['ar','Arabic']] as const;
export type ReaderPreferences={theme:'light'|'dark'|'sepia';fontSize:number;lineHeight:number;focus:boolean;remember:boolean;personalization:boolean;interests:string[]};
export const defaultReader:ReaderPreferences={theme:'light',fontSize:18,lineHeight:1.8,focus:false,remember:false,personalization:false,interests:[]};
export type ReadingEntry={postId:string;revision:string;progress:number;updatedAt:string;topic?:string;title?:string;slug?:string};
export type ReaderState={preferences:ReaderPreferences;history:ReadingEntry[];historyRevision?:string};
export function readerPreferences(value:unknown):ReaderPreferences{const b=value&&typeof value==='object'?value as Record<string,unknown>:{};return {theme:['light','dark','sepia'].includes(String(b.theme))?b.theme as ReaderPreferences['theme']:'light',fontSize:Number.isFinite(Number(b.fontSize))?Math.max(16,Math.min(26,Math.round(Number(b.fontSize)/2)*2)):18,lineHeight:[1.5,1.8,2.2].includes(Number(b.lineHeight))?Number(b.lineHeight):1.8,focus:b.focus===true,remember:b.remember===true,personalization:b.personalization===true,interests:Array.isArray(b.interests)?Array.from(new Set(b.interests.filter((v):v is string=>typeof v==='string').map(v=>v.trim().slice(0,60)).filter(Boolean))).slice(0,12):[]};}
export function readingEntries(value:unknown):ReadingEntry[]{if(!Array.isArray(value))return [];return value.filter(x=>x&&typeof x==='object'&&typeof x.postId==='string'&&typeof x.revision==='string'&&Number.isFinite(x.progress)).slice(0,100).map(x=>({postId:x.postId.slice(0,100),revision:x.revision.slice(0,100),progress:Math.round(Math.max(0,Math.min(100,x.progress))),updatedAt:typeof x.updatedAt==='string'?x.updatedAt.slice(0,40):'',topic:typeof x.topic==='string'?x.topic.slice(0,60):'',title:typeof x.title==='string'?x.title.slice(0,200):'',slug:typeof x.slug==='string'?x.slug.slice(0,200):undefined}));}
export function readingMinutes(content:string){return Math.max(1,Math.ceil(content.trim().split(/\s+/u).filter(Boolean).length/200));}
export function articleProgress(top:number,height:number,viewport:number){return Math.round(Math.max(0,Math.min(100,(-top+viewport*0.15)/Math.max(1,height-viewport*0.55)*100)));}
export function resumeOffset(height:number,viewport:number,progress:number){return Math.max(1,height-viewport*0.55)*Math.max(0,Math.min(100,progress))/100-viewport*0.15;}
export function searchExpression(value:string){const tokens=value.slice(0,120).match(/[\p{L}\p{N}\p{M}]+/gu)?.slice(0,8)??[];return tokens.map(t=>'"'+t+'"*').join(' AND ');}
// Only opt-in history contributes to recommendations. Published, visible candidates come from loadPlatform.
export function personalizedScore(post:Post,prefs:ReaderPreferences,history:ReadingEntry[],now=Date.now()){
 if(!prefs.personalization)return 0;
 const topic=post.topic.toLocaleLowerCase(),interested=prefs.interests.some(x=>x.toLocaleLowerCase()===topic);
 const affinity=prefs.remember?history.filter(x=>x.topic?.toLocaleLowerCase()===topic&&x.progress>=20).slice(0,8).length:0;
 const seen=prefs.remember&&history.some(x=>x.postId===post.id&&x.revision===post.updatedAt&&x.progress>=90);
 const age=Math.max(0,(now-Date.parse(post.publishedAt||post.createdAt))/86400000);
 return (interested?30:0)+Math.min(24,affinity*4)+(Number.isFinite(age)?Math.max(0,7-age):0)-(seen?40:0);
}
