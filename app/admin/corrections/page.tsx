import {requireChatGPTUser} from '../../chatgpt-auth';
import {correctionReviewState} from '@/lib/creator-tools';
import ReviewClient from './review-client';
export const dynamic='force-dynamic';
export const metadata={title:'Correction Review — BlogPress',robots:{index:false,follow:false}};
export default async function Page(){const u=await requireChatGPTUser('/admin/corrections');try{return <ReviewClient actor={u.userId} initial={await correctionReviewState()}/>;}catch{return <main className="admin-denied"><h1>Editorial access required.</h1><a href="/">Back to BlogPress</a></main>}}
