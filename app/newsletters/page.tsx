import {requireChatGPTUser} from '../chatgpt-auth';
import {accessFor,adminDb} from '@/lib/access';
import {newsletterState} from '@/lib/newsletters';
import NewsletterClient from './newsletter-client';
export const dynamic='force-dynamic';
export default async function Page(){const u=await requireChatGPTUser('/newsletters'),a=await accessFor(u);if(a.status!=='active'||a.role==='reader'||!await adminDb().prepare('SELECT id FROM profiles WHERE id=?').bind(u.userId).first())return <main className="admin-denied"><h1>Create an active creator profile first.</h1><a href="/studio">Open Creator Studio</a></main>;return <NewsletterClient initial={await newsletterState(u.userId)} admin={false}/>;}
