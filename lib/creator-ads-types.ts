export type CreatorAd = {userId:string;publisherId:string;storySlot:string;profileSlot:string;enabled:number;domainApproved:number;status:'pending'|'approved'|'rejected';note:string;updatedAt:string;reviewedAt:string;name?:string;handle?:string;accountStatus?:string};
export type PublicCreatorAd = Pick<CreatorAd,'userId'|'publisherId'|'storySlot'|'profileSlot'>;
export type CreatorAdsState = {config:CreatorAd|null;deliveryEnabled:boolean;profileReady:boolean;domain:string};
export const publisherValid=(s:string)=>/^ca-pub-\d{16}$/.test(s);
export const slotValid=(s:string)=>/^\d{6,20}$/.test(s);
export function eligibleCreatorAd(c:CreatorAd,delivery:boolean):boolean{return delivery&&c.status==='approved'&&c.enabled===1&&c.domainApproved===1&&c.accountStatus==='active'&&publisherValid(c.publisherId)&&(!c.storySlot||slotValid(c.storySlot))&&(!c.profileSlot||slotValid(c.profileSlot))&&!!(c.storySlot||c.profileSlot);}
export function creatorPlacement(configs:PublicCreatorAd[],authorId:string,placement:'story'|'profile',published:boolean,sample=false){if(!published||sample)return null;const c=configs.find(c=>c.userId===authorId),slot=c?.[placement==='story'?'storySlot':'profileSlot'];return c&&publisherValid(c.publisherId)&&slot&&slotValid(slot)?{publisherId:c.publisherId,slot}:null;}
