import {communityUser,ownLists} from '@/lib/community';
import {loadPlatform} from '@/lib/platform';
import {requireChatGPTUser} from '../chatgpt-auth';
import ListsClient from './lists-client';
export const dynamic='force-dynamic';
export const metadata={title:'Reading Lists — BlogPress',robots:{index:false,follow:false}};
export default async function Page(){await requireChatGPTUser('/reading-lists');try{const u=await communityUser(),state=await loadPlatform();return <ListsClient actor={u.userId} initial={await ownLists(u.userId)} saved={state.posts.filter(p=>state.bookmarks.includes(p.id)&&!p.sample).map(p=>({id:p.id,title:p.title}))}/>;}catch{return <main className="community-page"><h1>Create an active profile first.</h1><a href="/studio">Open your profile</a></main>}}
