import {requireChatGPTUser} from '../chatgpt-auth';
import {creatorAdsState} from '@/lib/creator-ads';
import CreatorAdsClient from './setup-client';
export const dynamic='force-dynamic';
export const metadata={title:'AdSense Setup — BlogPress.blog',robots:{index:false,follow:false}};
export default async function Page(){const u=await requireChatGPTUser('/earnings');return <CreatorAdsClient initial={await creatorAdsState(u.userId)} name={u.fullName??'Creator'}/>;}
