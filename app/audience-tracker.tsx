'use client';
import {useEffect} from 'react';
export function trackLink(authorId:string,type:string,target:string){void fetch('/api/audience',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({authorId,kind:'link_click',type,target}),keepalive:true}).catch(()=>{});}
export default function AudienceTracker({authorId,sample}:{authorId:string;sample?:boolean}){useEffect(()=>{if(!sample)void fetch('/api/audience',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({authorId,kind:'profile_view'}),keepalive:true}).catch(()=>{});},[authorId,sample]);return null;}
