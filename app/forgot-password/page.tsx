import {getSettings} from '@/lib/access';
import RecoveryView from './recovery-view';
export const dynamic='force-dynamic';
export const metadata={title:'Forgot Password — BlogPress',robots:{index:false,follow:false}};
export default async function ForgotPasswordPage(){const settings=await getSettings();return <RecoveryView siteName={settings.siteName} logoUrl={settings.logoUrl}/>;}
