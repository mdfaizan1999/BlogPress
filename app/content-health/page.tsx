import {requireChatGPTUser} from '../chatgpt-auth';
import {accessFor,adminDb} from '@/lib/access';
import {healthState} from '@/lib/content-health';
import HealthClient from './health-client';
export const dynamic='force-dynamic';
export const metadata={title:'Content Health — BlogPress.blog',robots:{index:false,follow:false}};
export default async function Page(){const u=await requireChatGPTUser('/content-health'),a=await accessFor(u);if(a.status!=='active'||a.role==='reader'||!await adminDb().prepare('SELECT id FROM profiles WHERE id=?').bind(u.userId).first())return <main className="admin-denied"><h1>Create an active creator profile first.</h1><a href="/studio">Open Creator Studio</a></main>;return <HealthClient initial={await healthState(u.userId)}/>;}
