'use client';
import AdPlacement from './ad-placement';
import {creatorPlacement,type PublicCreatorAd} from '@/lib/creator-ads-types';
import {defaultSettings} from '@/lib/admin-types';
export default function CreatorAdPlacement({configs,authorId,placement,published,sample=false}:{configs:PublicCreatorAd[];authorId:string;placement:'story'|'profile';published:boolean;sample?:boolean}){const c=creatorPlacement(configs,authorId,placement,published,sample);if(!c)return null;return <AdPlacement key={c.publisherId+':'+c.slot} settings={{...defaultSettings,adsEnabled:true,publisherId:c.publisherId}} placement="story" units={[{id:authorId,name:'Creator ad',placement:'story',format:'responsive',slot:c.slot,enabled:1,updatedAt:''}]}/>;}
