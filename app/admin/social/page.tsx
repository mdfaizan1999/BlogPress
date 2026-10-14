import {requireChatGPTUser} from '@/app/chatgpt-auth';
import {accessFor,canManage,adminDb} from '@/lib/access';
import SocialClient from '@/app/social/social-client';
import type {SocialJob} from '@/lib/social-types';
export const dynamic='force-dynamic';
export default async function Page(){const u=await requireChatGPTUser('/admin/social');if(!canManage(await accessFor(u)))return <main className="admin-denied"><h1>Editorial access required.</h1></main>;const jobs=(await adminDb().prepare("SELECT j.*,p.title,a.name AS account_name FROM social_jobs j JOIN posts p ON p.id=j.post_id LEFT JOIN social_accounts a ON a.id=j.account_id JOIN profiles c ON c.id=j.author_id WHERE j.status='pending' AND p.status='published' AND c.status='active' ORDER BY j.created_at LIMIT 100").all<SocialJob>()).results;return <SocialClient review initial={{accounts:[],jobs,stories:[],oauth:{},encryptionReady:false,metrics:{clicks:0,readers:0,followers:0},traffic:[]}}/>;}
