import type {Post} from './types';
import {safeUrl} from './validation';

export function redirectSwitch(value:unknown,fallback=0){if(value===undefined)return fallback===1?1:0;if(typeof value!=='boolean')throw new Error('Choose on or off for Read Full Story redirect.');return value?1:0;}
export function redirectFields(value:Record<string,unknown>,previous?:Pick<Post,'redirectEnabled'|'redirectUrl'>|null){
 const redirectEnabled=redirectSwitch(value.redirectEnabled,previous?.redirectEnabled);
 const redirectUrl=safeUrl(value.redirectUrl===undefined?previous?.redirectUrl:value.redirectUrl,redirectEnabled===1);
 return {redirectEnabled,redirectUrl};
}
// Validate again at the point of use, including older records and recovery data.
export function readFullStoryUrl(post:Pick<Post,'redirectEnabled'|'redirectUrl'>){if(post.redirectEnabled!==1)return '';try{return safeUrl(post.redirectUrl,true);}catch{return '';}}
