import {requireChatGPTUser} from '../chatgpt-auth';
import {communityUser} from '@/lib/community';
import {creatorToolState} from '@/lib/creator-tools';
import ToolsClient from './tools-client';
export const dynamic='force-dynamic';
export const metadata={title:'Creator Content Library — BlogPress',robots:{index:false,follow:false}};
export default async function Page(){await requireChatGPTUser('/creator-library');try{const u=await communityUser(true);return <ToolsClient actor={u.userId} initial={await creatorToolState(u.userId)}/>;}catch{return <main className="community-page"><h1>Active creator access required.</h1><a href="/studio">Open Creator Studio</a></main>}}
