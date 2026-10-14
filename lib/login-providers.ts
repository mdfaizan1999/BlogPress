import {adminDb} from './access';
import {encryptionReady,seal,unseal} from './social-crypto';
import type {LoginProvider,LoginProviderSetup,LoginProviderState} from './login-provider-types';
type Stored={appId:string;callbackUrl:string;appSecret:string;revision:string;updatedAt:string};
const providers:LoginProvider[]=['google','facebook'];
const storageKey=(p:LoginProvider)=>'private.login-provider.'+p;
export class LoginSetupError extends Error{constructor(message:string,public status=400){super(message)}}
function provider(value:unknown):LoginProvider{if(!providers.includes(value as LoginProvider))throw new LoginSetupError('Choose Google or Facebook.');return value as LoginProvider;}
async function read(p:LoginProvider){const row=await adminDb().prepare('SELECT value FROM site_settings WHERE key=?').bind(storageKey(p)).first<{value:string}>();if(!row)return {raw:'',value:{appId:'',callbackUrl:'',appSecret:'',revision:'',updatedAt:''} as Stored};try{return {raw:row.value,value:await unseal<Stored>(row.value,storageKey(p))}}catch{throw new LoginSetupError('Saved provider setup could not be read. Check secure storage before replacing it.',503)}}
const redact=(p:LoginProvider,v:Stored):LoginProviderSetup=>({provider:p,appId:v.appId,callbackUrl:v.callbackUrl,hasSecret:!!v.appSecret,revision:v.revision,updatedAt:v.updatedAt,status:'draft'});
export async function loginProviderState(actor:string):Promise<LoginProviderState>{return {actor,storageReady:encryptionReady(),providers:await Promise.all(providers.map(async p=>redact(p,(await read(p)).value)))}}
function field(value:unknown,max:number,name:string){if(typeof value!=='string'||value.length>max||/[\u0000-\u001f\u007f]/.test(value))throw new LoginSetupError('Enter a valid '+name+'.');return value.trim();}
export async function saveLoginProvider(body:Record<string,unknown>,actor:string){
 if(!encryptionReady())throw new LoginSetupError('Secure credential storage needs administrator setup.',503);
 if(Object.keys(body).some(k=>!['actor','provider','appId','appSecret','callbackUrl','clearSecret','revision'].includes(k)))throw new LoginSetupError('Only provider setup fields can be saved. Login activation is unavailable.');
 const p=provider(body.provider),appId=field(body.appId,200,'App ID'),callbackUrl=field(body.callbackUrl,2048,'Callback URL'),appSecret=field(body.appSecret,4096,'App Secret'),revision=field(body.revision,100,'setup revision');
 if(typeof body.clearSecret!=='boolean')throw new LoginSetupError('Choose a valid secret removal option.');
 if(appId&&(p==='google'?!/^[A-Za-z0-9_-]+\.apps\.googleusercontent\.com$/.test(appId):!/^\d{5,40}$/.test(appId)))throw new LoginSetupError(p==='google'?'Google App ID must be an OAuth Client ID ending in .apps.googleusercontent.com.':'Facebook App ID must contain 5–40 digits.');
 if(callbackUrl){let url:URL;try{url=new URL(callbackUrl)}catch{throw new LoginSetupError('Enter a complete HTTPS Callback URL.')}if(url.protocol!=='https:'||url.username||url.password||url.hash||/\s/.test(callbackUrl))throw new LoginSetupError('Callback URL must use HTTPS, without credentials or a fragment.');}
 if(appSecret&&(/\s/.test(appSecret)||appSecret.length<8))throw new LoginSetupError('Enter a valid App Secret without spaces.');
 if(appSecret&&body.clearSecret)throw new LoginSetupError('Replace or remove the saved secret, not both.');
 const previous=await read(p);if(previous.value.revision!==revision)throw new LoginSetupError('Provider setup changed. Reload before saving.',409);
 if(previous.value.appSecret&&previous.value.appId!==appId&&!appSecret&&!body.clearSecret)throw new LoginSetupError('App ID changed. Replace or remove the saved secret before saving.');
 const now=new Date().toISOString(),next:Stored={appId,callbackUrl,appSecret:body.clearSecret?'':appSecret||previous.value.appSecret,revision:crypto.randomUUID(),updatedAt:now},raw=await seal(next,storageKey(p)),db=adminDb();
 const results=await db.batch([
 db.prepare('INSERT INTO site_settings(key,value,updated_at,updated_by) VALUES(?,?,?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at,updated_by=excluded.updated_by WHERE site_settings.value=?').bind(storageKey(p),raw,now,actor,previous.raw),
 db.prepare('INSERT INTO activity_log(id,actor_id,action,target_id,summary,created_at) SELECT ?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM site_settings WHERE key=? AND value=?)').bind(crypto.randomUUID(),actor,'login-provider-setup',p,'Saved '+p+' login setup draft'+(body.clearSecret?'; removed saved secret':''),now,storageKey(p),raw)
 ]);
 if(results[0].meta.changes!==1)throw new LoginSetupError('Provider setup changed. Reload before saving.',409);
 return redact(p,next);
}
