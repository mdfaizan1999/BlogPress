import {getChatGPTUser} from '@/app/chatgpt-auth';
import {listContent} from '@/lib/community';
import {notFound} from 'next/navigation';
import '../../community.css';
import VerifiedBadge from '../../verified-badge';
export const dynamic='force-dynamic';
export const metadata={title:'Reading List — BlogPress',robots:{index:false,follow:true}};
export default async function Page({params}:{params:Promise<{id:string}>}){const {id}=await params;let data;try{data=await listContent(id,(await getChatGPTUser())?.userId)}catch{notFound()}return <main className="community-page"><div className="community-top"><a href="/">← BlogPress</a>{data.owner&&<a href="/reading-lists">Manage lists</a>}</div><span className="community-label">{data.list.visibility==='public'?'SHARED READING LIST':'YOUR PRIVATE LIST'}</span><h1>{data.list.name}</h1><p className="community-muted">{data.list.description}</p><a href={'/@'+data.list.ownerHandle}>Curated by {data.list.ownerName}<VerifiedBadge verified={data.list.ownerVerified}/></a><section className="community-panel">{data.posts.length?data.posts.map(p=><div className="community-story" key={p.id}><div><a href={'/story/'+p.slug}>{p.title}</a><small>{p.creator}<VerifiedBadge verified={p.verified}/></small><p>{p.excerpt}</p></div></div>):<p className="community-muted">No available stories in this list yet.</p>}</section></main>}
