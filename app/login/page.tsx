import AccountPage from '../account-page';
export const dynamic='force-dynamic';
export const metadata={title:'Log In — BlogPress',robots:{index:false,follow:false}};
export default async function LoginPage({searchParams}:{searchParams:Promise<{return_to?:string}>}){const q=await searchParams;return <AccountPage mode="login" returnTo={typeof q.return_to==='string'?q.return_to:'/'}/>;}
