import {pwaWorker} from '@/lib/pwa-worker';
export function GET(){return new Response(pwaWorker,{headers:{'Content-Type':'application/javascript; charset=utf-8','Cache-Control':'no-cache','Service-Worker-Allowed':'/','X-Content-Type-Options':'nosniff'}});}
