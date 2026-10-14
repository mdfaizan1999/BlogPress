/** Only display the server-owned verification flag; profile text cannot grant a badge. */
export default function VerifiedBadge({verified,label=false}:{verified?:number|boolean;label?:boolean}){
 if(verified!==1&&verified!==true)return null;
 return <span className={'verified-badge'+(label?' verified-badge-label':'')} role="img" aria-label="Verified creator" title="Verified creator — approved by BlogPress administrators"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path fill="#1d9bf0" d="m12 1.5 2.7 1.8 3.2-.1 1.2 3 2.7 1.8-.8 3.1.8 3.1-2.7 1.8-1.2 3-3.2-.1-2.7 1.8-2.7-1.8-3.2.1-1.2-3-2.7-1.8.8-3.1-.8-3.1 2.7-1.8 1.2-3 3.2.1Z"/><path d="m7.6 11.9 2.8 2.8 5.8-5.8" fill="none" stroke="white" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round"/></svg>{label&&<span aria-hidden="true">Verified creator</span>}</span>;
}
