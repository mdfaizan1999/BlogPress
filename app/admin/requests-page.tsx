import {requireChatGPTUser} from '../chatgpt-auth';
import {accessFor} from '@/lib/access';
import {profileRequestsForAdmin} from '@/lib/profile-settings';
import RequestsClient from './requests-client';
export default async function RequestsPage(){const u=await requireChatGPTUser('/admin/requests'),a=await accessFor(u);if(a.role!=='admin'||a.status!=='active')return <main className="admin-denied"><h1>Administrator access required.</h1><a href="/">Back to BlogPress</a></main>;return <RequestsClient initial={await profileRequestsForAdmin()} name={u.fullName??'Administrator'}/>;}
