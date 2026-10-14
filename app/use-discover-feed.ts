'use client';
import {useCallback,useEffect,useRef,useState} from 'react';
import {defaultDiscover,discoverPreferences,readDiscoverPosition,type DiscoverPreferences} from '@/lib/discover-feed';

export default function useDiscoverFeed(active:boolean,userId?:string){
 const storageKey='blogpress:discover:v1:'+(userId??'guest');
 const [stored,setStored]=useState<{key:string;preferences:DiscoverPreferences}|null>(null),[mobileScreen,setMobileScreen]=useState(false);
 const ready=stored?.key===storageKey,preferences=ready?stored.preferences:discoverPreferences(defaultDiscover);
 const position=useRef({...defaultDiscover}),positionOwner=useRef(storageKey);
 const save=useCallback(()=>{if(positionOwner.current!==storageKey)return;try{sessionStorage.setItem(storageKey,JSON.stringify(position.current));}catch{/* Browsing still works when storage is unavailable. */}},[storageKey]);
 useEffect(()=>{let restored={...defaultDiscover};try{restored=readDiscoverPosition(sessionStorage.getItem(storageKey));}catch{}position.current=restored;positionOwner.current=storageKey;setStored({key:storageKey,preferences:discoverPreferences(restored)});const media=window.matchMedia('(max-width: 600px)');const update=()=>setMobileScreen(media.matches);update();media.addEventListener('change',update);return()=>media.removeEventListener('change',update);},[storageKey]);
 useEffect(()=>{if(!ready||!active)return;position.current={...position.current,...preferences};save();},[preferences,ready,active,save]);
 const swipe=mobileScreen||preferences.feedView==='swipe';
 useEffect(()=>{if(!ready||!active)return;const frame=requestAnimationFrame(()=>{if(!swipe)window.scrollTo({top:position.current.scrollY,behavior:'instant'});});const scroll=()=>{position.current.scrollY=window.scrollY;};const leave=()=>{position.current.scrollY=window.scrollY;save();};window.addEventListener('scroll',scroll,{passive:true});window.addEventListener('pagehide',leave);return()=>{cancelAnimationFrame(frame);window.removeEventListener('scroll',scroll);window.removeEventListener('pagehide',leave);};},[active,ready,swipe,save]);
 function change<K extends keyof DiscoverPreferences>(key:K,value:DiscoverPreferences[K]){if(!ready||positionOwner.current!==storageKey)return;if(key!=='feedView'){position.current.storyId='';position.current.index=0;position.current.scrollY=0;}setStored(p=>p?.key===storageKey?{key:storageKey,preferences:{...p.preferences,[key]:value}}:p);}
 const remember=()=>{if(!ready||positionOwner.current!==storageKey)return;position.current={...position.current,...preferences,scrollY:window.scrollY};save();};
 const restore=()=>{if(!ready||positionOwner.current!==storageKey)return;try{const value=readDiscoverPosition(sessionStorage.getItem(storageKey));position.current=value;setStored({key:storageKey,preferences:discoverPreferences(value)});}catch{}};
 const onPosition=useCallback((storyId:string,index:number)=>{if(positionOwner.current!==storageKey)return;position.current.storyId=storyId;position.current.index=index;save();},[save,storageKey]);
 return {...preferences,ready,mobileScreen,swipe,position,remember,restore,onPosition,setTopic:(v:string)=>change('topic',v),setSearch:(v:string)=>change('search',v),setSort:(v:string)=>change('sort',v),setDiscoveryMode:(v:string)=>change('discoveryMode',v),setFeedView:(v:'grid'|'swipe')=>change('feedView',v)};
}
