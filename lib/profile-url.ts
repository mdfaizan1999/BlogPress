/** Creator URLs keep the @ in the path; the database stores only the handle. */
export function profilePath(handle:string){return '/@'+encodeURIComponent(handle.toLowerCase());}
export function profileHandle(path:string):string|null {
 let parts:string[];try{parts=path.split('/').filter(Boolean).map(decodeURIComponent);}catch{return null;}
 const raw=parts.length===1&&parts[0].startsWith('@')?parts[0].slice(1):parts.length===2&&parts[0]==='u'?parts[1]:null;
 if(raw===null)return null;const handle=raw.toLowerCase();return /^[a-z0-9][a-z0-9._-]{2,29}$/.test(handle)?handle:null;
}
