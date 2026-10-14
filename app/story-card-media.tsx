'use client';
import type {MouseEvent} from 'react';
import {Pin,Video} from 'lucide-react';
import type {Post} from '@/lib/types';
import {storyCardVideo} from '@/lib/story-card-video';
import './story-card-media.css';
export default function StoryCardMedia({post,href,onNavigate,pinned=false}:{post:Post;href:string;onNavigate:(event:MouseEvent<HTMLAnchorElement>,href:string)=>void;pinned?:boolean}){const video=storyCardVideo(post);if(video)return <div className="card-video-media"><div className="card-video-player"><iframe src={'https://www.youtube-nocookie.com/embed/'+video} title={'YouTube video: '+post.title} loading="lazy" allow="encrypted-media; picture-in-picture" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/></div><div className="card-video-meta"><span className="topic-tag">{post.topic}</span><span className="card-video-label"><Video size={12}/> YouTube</span>{pinned&&<span className="card-video-pin"><Pin size={11}/> Pinned</span>}</div></div>;return <a className="cover-button" href={href} onClick={e=>onNavigate(e,href)}><img src={post.image||'/images/writing.jpg'} alt={post.title} loading="lazy"/><span className="topic-tag">{post.topic}</span>{pinned&&<span className="pin-label"><Pin size={11}/> Pinned</span>}</a>;}
