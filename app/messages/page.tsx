import {requireChatGPTUser} from '../chatgpt-auth';
import {messageUser,messageInbox} from '@/lib/messages';
import MessagesClient from './messages-client';
export const dynamic='force-dynamic';
export const metadata={title:'Messages — BlogPress',robots:{index:false,follow:false}};
export default async function Page({searchParams}:{searchParams:Promise<{to?:string}>}){await requireChatGPTUser('/messages');try{const u=await messageUser(),p=await searchParams;return <MessagesClient actor={u.userId} initial={await messageInbox(u.userId)} initialTo={typeof p.to==='string'?p.to.slice(0,100):''}/>;}catch{return <main className="community-page"><h1>Create an active profile to use Messages.</h1><a href="/studio">Open your profile</a></main>}}
