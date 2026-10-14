import {requireChatGPTUser} from '../chatgpt-auth';
import {accessFor,adminDb} from '@/lib/access';
import {importState} from '@/lib/imports';
import ImportClient from './import-client';
export const dynamic='force-dynamic';
export default async function Page(){const u=await requireChatGPTUser('/imports'),a=await accessFor(u);if(a.status!=='active'||a.role==='reader'||!await adminDb().prepare('SELECT id FROM profiles WHERE id=?').bind(u.userId).first())return <main className="admin-denied"><h1>Create an active creator profile first.</h1><a href="/studio">Open Creator Studio</a></main>;return <ImportClient initial={await importState(u.userId)}/>;}
