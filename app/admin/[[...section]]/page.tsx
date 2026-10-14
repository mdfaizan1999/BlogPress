import {requireChatGPTUser} from '@/app/chatgpt-auth';
import {accessFor,canManage} from '@/lib/access';
import {loadAdmin} from '@/lib/admin';
import CreatorAdsPage from '../creator-ads-page';
import RequestsPage from '../requests-page';
import GrowthPage from '../../growth-page';
import AdminPanel from '../admin-client';
import '../admin.css';
export const dynamic='force-dynamic';
export const metadata={title:'Administration — BlogPress.blog',robots:{index:false,follow:false}};
export default async function AdminPage({params}:{params:Promise<{section?:string[]}>}){
 const {section}=await params,path=section?.[0]??'dashboard',user=await requireChatGPTUser('/admin'+(section?.length?'/'+section.join('/'):'')),access=await accessFor(user);
 if(!canManage(access)||(['users','ads','settings','authentication','appearance','email','requests','creator-ads'].includes(path)&&access.role!=='admin'))return <main className="admin-denied"><span className="brand-icon">B</span><h1>Administration access required</h1><p>This section is available to active administrators{['dashboard','posts','moderation'].includes(path)?' and editors':''}. Sign in with an authorized account.</p><a className="primary-button" href="/">Back to BlogPress</a><a className="text-button" href="/signout-with-chatgpt?return_to=%2Fadmin" target="_top">Use another account</a></main>;
 if(!['dashboard','users','posts','moderation','ads','settings','authentication','appearance','seo','email','analytics','requests','creator-ads'].includes(path))return <main className="admin-denied"><h1>Page not found</h1><a className="primary-button" href="/admin">Open dashboard</a></main>;
 if(path==='creator-ads')return <CreatorAdsPage/>;
 if(path==='requests')return <RequestsPage/>;
 if(['seo','email','analytics'].includes(path))return <GrowthPage section={path} admin/>;
 return <AdminPanel initial={await loadAdmin()} section={path}/>;
}
