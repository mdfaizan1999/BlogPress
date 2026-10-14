import {env} from 'cloudflare:workers';
export function socialEnv(key:string){return String((env as unknown as Record<string,unknown>)[key]??'');}
export function encryptionReady(){return socialEnv('BLOGPRESS_SOCIAL_ENCRYPTION_KEY').length>=32;}
const enc=new TextEncoder();
function bytes(value:string){return Uint8Array.from(atob(value),x=>x.charCodeAt(0));}
function b64(value:Uint8Array){return btoa(String.fromCharCode(...value));}
async function key(){if(!encryptionReady())throw new Error('Secure account storage needs administrator setup.');return crypto.subtle.importKey('raw',await crypto.subtle.digest('SHA-256',enc.encode(socialEnv('BLOGPRESS_SOCIAL_ENCRYPTION_KEY'))),{name:'AES-GCM'},false,['encrypt','decrypt']);}
export async function seal(value:unknown,owner:string){const iv=crypto.getRandomValues(new Uint8Array(12));const body=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:enc.encode(owner)},await key(),enc.encode(JSON.stringify(value)));return b64(iv)+'.'+b64(new Uint8Array(body));}
export async function unseal<T>(value:string,owner:string):Promise<T>{const [iv,body]=value.split('.');return JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:bytes(iv),additionalData:enc.encode(owner)},await key(),bytes(body))));}
