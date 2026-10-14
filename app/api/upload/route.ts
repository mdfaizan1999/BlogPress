import {accessFor} from '@/lib/access';
import {env} from 'cloudflare:workers';
import {getChatGPTUser} from '@/app/chatgpt-auth';
export async function POST(request:Request){
 const user=await getChatGPTUser();if(!user)return Response.json({error:'Sign in to upload an image.'},{status:401});
 if((await accessFor(user)).status!=='active')return Response.json({error:'This account cannot upload images.'},{status:403});
 const origin=request.headers.get('origin');if(origin&&origin!==new URL(request.url).origin)return Response.json({error:'Invalid request origin.'},{status:403});
 if(Number(request.headers.get('content-length')??0)>6*1024*1024)return Response.json({error:'Choose an image smaller than 5 MB.'},{status:413});
 try{
 const data=await request.formData(),file=data.get('file');if(!(file instanceof File)||file.size>5*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type))return Response.json({error:'Use a JPG, PNG, or WebP image under 5 MB.'},{status:400});
 const bytes=await file.arrayBuffer(),signature=new Uint8Array(bytes);const jpeg=signature[0]===255&&signature[1]===216&&signature[2]===255,png=signature[0]===137&&signature[1]===80&&signature[2]===78&&signature[3]===71,webp=String.fromCharCode(...signature.slice(0,4))==='RIFF'&&String.fromCharCode(...signature.slice(8,12))==='WEBP';
 if(!(file.type==='image/jpeg'&&jpeg||file.type==='image/png'&&png||file.type==='image/webp'&&webp))return Response.json({error:'This file is not a supported image.'},{status:400});
 if(!env.BUCKET)throw new Error('Storage unavailable');const key=crypto.randomUUID();await env.BUCKET.put(key,bytes,{httpMetadata:{contentType:file.type}});return Response.json({url:'/media/'+key});
 }catch{return Response.json({error:'Image upload failed. Please try again.'},{status:503});}
}
