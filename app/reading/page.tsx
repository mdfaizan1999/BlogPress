import {loadPlatform} from '@/lib/platform';
import ReadingClient from './reading-client';
export const dynamic='force-dynamic';
export const metadata={title:'Reading Settings — BlogPress.blog',robots:{index:false,follow:false}};
export default async function Page(){const state=await loadPlatform();return <ReadingClient userId={state.user?.id} posts={state.posts.map(p=>({id:p.id,title:p.title,updatedAt:p.updatedAt,topic:p.topic,slug:state.seo.find(s=>s.postId===p.id)?.slug??p.id}))} topics={state.topicOptions}/>;}
