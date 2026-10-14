export type DiscoverPreferences={topic:string;search:string;sort:string;discoveryMode:string;feedView:'grid'|'swipe'};
export type DiscoverPosition=DiscoverPreferences&{storyId:string;index:number;scrollY:number};
export const defaultDiscover:DiscoverPosition={topic:'For you',search:'',sort:'Recommended',discoveryMode:'For you',feedView:'grid',storyId:'',index:0,scrollY:0};
export function discoverPreferences(position:DiscoverPosition):DiscoverPreferences{const {topic,search,sort,discoveryMode,feedView}=position;return {topic,search,sort,discoveryMode,feedView};}
export function readDiscoverPosition(raw:string|null):DiscoverPosition{
 try{const value=JSON.parse(raw??'null');if(!value||typeof value!=='object'||Array.isArray(value))return {...defaultDiscover};
 const text=(key:string,max:number,fallback:string)=>typeof value[key]==='string'?value[key].slice(0,max):fallback;
 const number=(key:string,max:number)=>typeof value[key]==='number'&&Number.isFinite(value[key])?Math.max(0,Math.min(max,Math.floor(value[key]))):0;
 return {topic:text('topic',100,'For you'),search:text('search',200,''),sort:['Recommended','Latest stories','Most loved'].includes(value.sort)?value.sort:'Recommended',discoveryMode:['For you','Trending this week','Editor’s Picks'].includes(value.discoveryMode)?value.discoveryMode:'For you',feedView:value.feedView==='swipe'?'swipe':'grid',storyId:text('storyId',160,''),index:number('index',10000),scrollY:number('scrollY',1000000)};
 }catch{return {...defaultDiscover};}
}
export function restoredFeedIndex(ids:string[],storyId:string,index:number){if(!ids.length)return 0;const found=ids.indexOf(storyId);return found>=0?found:Math.min(Math.max(0,index),ids.length-1);}
