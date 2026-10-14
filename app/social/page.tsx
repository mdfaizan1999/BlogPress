import {requireChatGPTUser} from '../chatgpt-auth';
import {socialOwner,socialState} from '@/lib/social';
import SocialClient from './social-client';
export const dynamic='force-dynamic';
export default async function Page(){const u=await requireChatGPTUser('/social');try{await socialOwner(u);return <SocialClient initial={await socialState(u.userId)}/>;}catch{return <main className="admin-denied"><h1>Create an active creator profile first.</h1><a href="/studio">Open Creator Studio</a></main>;}}
