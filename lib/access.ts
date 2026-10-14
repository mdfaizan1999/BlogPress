import {readAppearance} from './appearance';
import {env} from 'cloudflare:workers';
import type {ChatGPTUser} from '@/app/chatgpt-auth';
import type {Access,SiteSettings,AdUnit} from './admin-types';
import {defaultSettings} from './admin-types';
export function adminDb():D1Database{if(!env.DB)throw new Error('Database unavailable.');return env.DB;}
export function ownerEmail(){return String((env as unknown as Record<string,unknown>).BLOGPRESS_OWNER_EMAIL??'').trim().toLowerCase();}
export async function accessFor(user:ChatGPTUser|null):Promise<Access>{
 if(!user)return {role:'reader',status:'active',trusted:false,owner:false};
 await adminDb().prepare("UPDATE profiles SET email=? WHERE id=? AND status<>'deleted' AND (email IS NULL OR email<>?)").bind(user.email,user.userId,user.email).run();
 if(ownerEmail()&&user.email.trim().toLowerCase()===ownerEmail())return {role:'admin',status:'active',trusted:true,owner:true};
 const row=await adminDb().prepare('SELECT role,status,trusted FROM profiles WHERE id=?').bind(user.userId).first<{role:Access['role'];status:Access['status'];trusted:number}>();
 return {role:row?.role??'contributor',status:row?.status??'active',trusted:row?.trusted===1,owner:false};
}
export function canManage(access:Access){return access.status==='active'&&['admin','editor'].includes(access.role)}
export function canPublish(access:Access,settings:SiteSettings){return canManage(access)||access.trusted||!settings.approvalRequired;}
export async function getSettings():Promise<SiteSettings>{const rows=await adminDb().prepare('SELECT key,value FROM site_settings').all<{key:string;value:string}>();const s={...defaultSettings};for(const row of rows.results){if(row.key in s){try{(s as unknown as Record<string,unknown>)[row.key]=JSON.parse(row.value)}catch{}}}s.appearance=readAppearance(s.appearance);return s;}
export async function publicAds(){return (await adminDb().prepare('SELECT id,name,placement,format,slot,enabled,updated_at AS updatedAt FROM ad_units WHERE enabled=1').all<AdUnit>()).results;}
export function logStatement(actor:string,action:string,target:string,summary:string){return adminDb().prepare('INSERT INTO activity_log(id,actor_id,action,target_id,summary,created_at) VALUES(?,?,?,?,?,?)').bind(crypto.randomUUID(),actor,action,target,summary,new Date().toISOString())}
