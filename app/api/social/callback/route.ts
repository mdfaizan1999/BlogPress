import {getChatGPTUser} from '@/app/chatgpt-auth';
import {socialOwner} from '@/lib/social';
import {finishSocialOauth} from '@/lib/social-oauth';
import {siteOrigin} from '@/lib/site-origin';
export async function GET(request:Request){const u=new URL(request.url);try{if(u.searchParams.has('error'))throw new Error('Account connection was cancelled.');const owner=await socialOwner(await getChatGPTUser());await finishSocialOauth(owner.userId,u.searchParams.get('state')??'',u.searchParams.get('code')??'');return Response.redirect(siteOrigin+'/social?connected=1',303);}catch{return Response.redirect(siteOrigin+'/social?connectionError=1',303);}}
