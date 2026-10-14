'use client';
import {useEffect,useRef,useState,type MouseEvent,type ReactNode} from 'react';
import {ArrowUpRight,ExternalLink,Bookmark,Heart,Play,Share2,Video,X} from 'lucide-react';
import type {Post,Profile} from '@/lib/types';
import {storyCardVideo} from '@/lib/story-card-video';
import {readFullStoryUrl} from '@/lib/story-redirect';
import {restoredFeedIndex} from '@/lib/discover-feed';
import {profilePath} from '@/lib/profile-url';
import './article-swipe-feed.css';
import VerifiedBadge from './verified-badge';

type Props={posts:Post[];profiles:Profile[];saved:string[];reactions:string[];busy:boolean;initialStoryId:string;initialIndex:number;onPosition:(id:string,index:number)=>void;storyPath:(id:string)=>string;onNavigate:(event:MouseEvent<HTMLAnchorElement>,href:string)=>void;onSave:(post:Post)=>void;onReact:(post:Post)=>void;onShare:(post:Post)=>void;followButton:(profile:Profile)=>ReactNode};
export default function ArticleSwipeFeed({posts,profiles,saved,reactions,busy,initialStoryId,initialIndex,onPosition,storyPath,onNavigate,onSave,onReact,onShare,followButton}:Props){
 const scroll=useRef<HTMLDivElement>(null),anchor=useRef(initialStoryId),fallback=useRef(initialIndex),[current,setCurrent]=useState(0),[playing,setPlaying]=useState('');
 const ids=posts.map(p=>p.id),listKey=JSON.stringify(ids);
 useEffect(()=>{const el=scroll.current;if(!el)return;const restore=()=>{const index=restoredFeedIndex(ids,anchor.current,fallback.current);const card=el.children[index] as HTMLElement|undefined;if(card)el.scrollTo({top:card.offsetTop,behavior:'instant'});setCurrent(index);anchor.current=ids[index]??'';fallback.current=index;if(anchor.current)onPosition(anchor.current,index);};restore();const observer=new ResizeObserver(restore);observer.observe(el);return()=>observer.disconnect();},[listKey,onPosition]);
 useEffect(()=>{setPlaying('');},[current]);
 function at(index:number){const el=scroll.current,card=el?.children[index] as HTMLElement|undefined;if(!el||!card)return;el.scrollTo({top:card.offsetTop,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}
 function capture(){const el=scroll.current;if(!el||!posts.length)return;let nearest=0,distance=Infinity;Array.from(el.children).forEach((card,i)=>{const d=Math.abs((card as HTMLElement).offsetTop-el.scrollTop);if(d<distance){distance=d;nearest=i;}});if(anchor.current===posts[nearest].id&&fallback.current===nearest)return;anchor.current=posts[nearest].id;fallback.current=nearest;setCurrent(nearest);onPosition(posts[nearest].id,nearest);}
 const navigate=(event:MouseEvent<HTMLAnchorElement>,href:string)=>{capture();onNavigate(event,href);};
 return <section className="article-swipe-shell" aria-label="Discover stories in swipe view">
  <div className="article-swipe-scroll" ref={scroll} tabIndex={0} aria-label="Story previews. Scroll, or use arrow keys to browse." onScroll={capture} onKeyDown={e=>{if(e.target!==e.currentTarget)return;const next=e.key==='ArrowDown'||e.key==='PageDown'?Math.min(current+1,posts.length-1):e.key==='ArrowUp'||e.key==='PageUp'?Math.max(current-1,0):e.key==='Home'?0:e.key==='End'?posts.length-1:null;if(next!==null){e.preventDefault();at(next);}}}>
   {posts.map((post,index)=>{const author=profiles.find(p=>p.id===post.authorId);if(!author)return null;const video=storyCardVideo(post),image=video?'https://i.ytimg.com/vi/'+video+'/hqdefault.jpg':post.showCover!==0?post.image||'/images/writing.jpg':'';const href=storyPath(post.id),external=readFullStoryUrl(post),readHref=external||href;return <article className={'article-swipe-card '+(image?'with-image':'text-only')} key={post.id} aria-label={'Story '+(index+1)+': '+post.title}>
    {image&&<img className="swipe-cover" src={image} alt="" loading={index<2?'eager':'lazy'}/>}
    <div className="swipe-shade"/>
    <div className="swipe-card-content"><div className="swipe-author-row"><a href={profilePath(author.handle)} onClick={e=>navigate(e,profilePath(author.handle))} className="swipe-author">{author.avatar?<img src={author.avatar} alt="" loading="lazy"/>:<span>{author.name.slice(0,1)}</span>}<div><strong>{author.name}<VerifiedBadge verified={author.verified}/></strong><small>@{author.handle}</small></div></a>{followButton(author)}</div>
     <div className="swipe-story-copy"><div className="swipe-story-meta"><span>{post.topic}</span><span>{Math.max(1,Math.ceil(post.content.split(/\s+/).length/200))} min read</span>{post.sample&&<span>Sample</span>}{video&&<span><Video size={13}/> YouTube</span>}</div><a href={href} onClick={e=>navigate(e,href)}><h2>{post.title}</h2></a><p>{post.excerpt||'Open the full story to read more from this creator.'}</p>{external&&<span className="swipe-external-destination"><ExternalLink size={12}/> Opens {new URL(external).hostname}</span>}<div className="swipe-actions"><a className="swipe-read" href={readHref} aria-label={external?'Read Full Story on '+new URL(external).hostname:undefined} onClick={e=>{capture();if(!external)onNavigate(e,readHref);}}>Read Full Story <ArrowUpRight size={17}/></a><button className={reactions.includes(post.id)?'selected':''} disabled={busy} aria-label={(reactions.includes(post.id)?'Unlike ':'Like ')+post.title} aria-pressed={reactions.includes(post.id)} onClick={()=>onReact(post)}><Heart size={20} fill={reactions.includes(post.id)?'currentColor':'none'}/><small>{post.likes}</small></button><button className={saved.includes(post.id)?'selected':''} disabled={busy} aria-label={saved.includes(post.id)?'Remove saved story':'Save story'} aria-pressed={saved.includes(post.id)} onClick={()=>onSave(post)}><Bookmark size={20} fill={saved.includes(post.id)?'currentColor':'none'}/></button><button aria-label={'Share '+post.title} onClick={()=>onShare(post)}><Share2 size={20}/></button></div></div>
    </div>
    {video&&playing!==post.id&&<button className="swipe-play" aria-label={'Play YouTube video: '+post.title} onClick={()=>setPlaying(post.id)}><Play size={25} fill="currentColor"/><span>Play video</span></button>}
    {video&&playing===post.id&&current===index&&<div className="swipe-video"><button aria-label="Close video" onClick={()=>setPlaying('')}><X size={19}/></button><iframe src={'https://www.youtube-nocookie.com/embed/'+video} title={'YouTube video: '+post.title} allow="encrypted-media; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/></div>}
   </article>;})}
  </div>
 </section>;
}
