import {requireChatGPTUser} from '../chatgpt-auth';
import {accessFor,getSettings} from '@/lib/access';
import {reviewCreatorAds} from '@/lib/creator-ads';
import CreatorAdsAdmin from './creator-ads-client';
export default async function Page(){const u=await requireChatGPTUser('/admin/creator-ads'),a=await accessFor(u);if(a.role!=='admin'||a.status!=='active')return <main className="admin-denied"><h1>Administrator access required.</h1><a href="/">Back to BlogPress</a></main>;return <CreatorAdsAdmin initial={await reviewCreatorAds()} deliveryEnabled={(await getSettings()).creatorAdsEnabled}/>;}
