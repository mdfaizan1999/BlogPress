export const socialProviders=[
 {id:'whatsapp',name:'WhatsApp',mode:'share',limit:4000},
 {id:'telegram',name:'Telegram',mode:'publish',limit:850},
 {id:'linkedin',name:'LinkedIn',mode:'publish',limit:2800},
 {id:'facebook',name:'Facebook Page',mode:'publish',limit:5000},
 {id:'instagram',name:'Instagram',mode:'publish',limit:2100},
 {id:'youtube',name:'YouTube',mode:'import',limit:4000},
 {id:'pinterest',name:'Pinterest',mode:'publish',limit:500},
 {id:'x',name:'X',mode:'publish',limit:230},
 {id:'threads',name:'Threads',mode:'publish',limit:400},
 {id:'bluesky',name:'Bluesky',mode:'publish',limit:230},
] as const;
export type SocialProvider=typeof socialProviders[number]['id'];
export type SocialAccount={id:string;provider:SocialProvider;remote_id:string;name:string;status:string;created_at:string;updated_at:string};
export type SocialJob={id:string;author_id:string;account_id:string;post_id:string;provider:SocialProvider;caption:string;image:string;destination:string;status:string;scheduled_at:string;remote_id:string;error:string;review_note:string;created_at:string;sent_at:string;title?:string;account_name?:string};
export type SocialStory={id:string;title:string;excerpt:string;image:string;content:string;topic:string;redirect_enabled:number;redirect_url:string;tags_json:string};
export type SocialState={accounts:SocialAccount[];jobs:SocialJob[];stories:SocialStory[];oauth:Record<string,boolean>;encryptionReady:boolean;metrics:{clicks:number;readers:number;followers:number};traffic:{provider:string;clicks:number;readers:number}[]};
export function socialCopy(story:SocialStory,provider:string){const max=socialProviders.find(p=>p.id===provider)?.limit??2000;const tags=(()=>{try{return JSON.parse(story.tags_json) as string[]}catch{return []}})().slice(0,3).map(x=>'#'+x.replace(/[^\p{L}\p{N}_]/gu,'')).join(' ');return [story.title,story.excerpt,tags].filter(Boolean).join('\n\n').slice(0,max);}
