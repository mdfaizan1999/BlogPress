export default function AccountLinks({returnTo='/',active}:{returnTo?:string;active?:'login'|'signup'}){
 return <nav className="account-links" aria-label="Account access"><a className={'account-signup'+(active==='signup'?' is-active':'')} href="/signup" aria-current={active==='signup'?'page':undefined}>Sign Up</a><a className={'account-login'+(active==='login'?' is-active':'')} href={'/login?return_to='+encodeURIComponent(returnTo)} aria-current={active==='login'?'page':undefined}>Log In</a></nav>;
}
