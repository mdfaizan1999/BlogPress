import {getSettings,adminDb} from '@/lib/access';
import {publisherValid} from '@/lib/creator-ads-types';
export const dynamic='force-dynamic';
export async function GET(){const s=await getSettings(),rows=await adminDb().prepare("SELECT a.publisher_id AS publisherId FROM creator_ads a JOIN profiles p ON p.id=a.user_id WHERE a.status='approved' AND p.status='active'").all<{publisherId:string}>(),ids=new Set([...rows.results.map(r=>r.publisherId),s.publisherId].filter(publisherValid));return new Response(ids.size?[...ids].sort().map(id=>'google.com, '+id.replace(/^ca-/,'')+', DIRECT, f08c47fec0942fa0').join('\n')+'\n':'# No authorized Google publishers configured.\n',{headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'public, max-age=300'}});}
