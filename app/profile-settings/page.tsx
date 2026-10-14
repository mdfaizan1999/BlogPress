import {requireChatGPTUser} from '../chatgpt-auth';
import {loadProfileSettings} from '@/lib/profile-settings';
import ProfileSettings from './settings-client';
export const dynamic='force-dynamic';
export const metadata={title:'Profile Settings — BlogPress.blog',robots:{index:false,follow:false}};
export default async function Page({searchParams}:{searchParams:Promise<{tab?:string}>}){const {tab}=await searchParams;await requireChatGPTUser('/profile-settings');return <ProfileSettings initial={await loadProfileSettings()} initialTab={tab}/>;}
