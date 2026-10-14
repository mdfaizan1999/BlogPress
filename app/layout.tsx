import type {Metadata} from 'next';
import {getSettings} from '@/lib/access';
import './globals.css';
import './verified-badge.css';
import './site-appearance.css';
import {appearanceStyle} from '@/lib/appearance';
import type {CSSProperties} from 'react';
import {getChatGPTUser} from './chatgpt-auth';
import PwaBoot from './pwa-boot';
export async function generateMetadata():Promise<Metadata>{const settings=await getSettings();return {title:settings.siteName+' — Your stories belong here',description:settings.description,manifest:'/manifest.webmanifest',appleWebApp:{capable:true,title:'BlogPress',statusBarStyle:'default'},icons:{icon:settings.logoUrl||'/favicon.svg',apple:'/icons/icon-192.png'}};}
export default async function RootLayout({children}:{children:React.ReactNode}){const [u,settings]=await Promise.all([getChatGPTUser(),getSettings()]);const a=settings.appearance;return <html lang="en"><body data-site-appearance={a.enabled?'custom':'default'} data-site-columns={a.columns} data-site-density={a.density} style={appearanceStyle(a) as CSSProperties}><PwaBoot userId={u?.userId}/>{children}</body></html>}
