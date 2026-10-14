import {requireChatGPTUser} from '@/app/chatgpt-auth';
import {accessFor,canManage} from '@/lib/access';
import {newsletterState} from '@/lib/newsletters';
import NewsletterClient from '@/app/newsletters/newsletter-client';
export const dynamic='force-dynamic';
export default async function Page(){const u=await requireChatGPTUser('/admin/newsletters'),a=await accessFor(u);if(!canManage(a))return <main className="admin-denied"><h1>Editorial access required.</h1><a href="/">Back to BlogPress</a></main>;return <NewsletterClient initial={await newsletterState(u.userId,true)} admin/>;}
