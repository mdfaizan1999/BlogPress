import {topics} from './types';
export function textValue(value:unknown,max:number,required=false):string {
 if(typeof value!=='string') {if(required)throw new Error('Please complete the required fields.');return '';}
 const result=value.trim();if(result.length>max)throw new Error(`Please keep this field under ${max} characters.`);if(required&&!result)throw new Error('Please complete the required fields.');return result;
}
export function safeUrl(value:unknown,required=false):string {
 const s=textValue(value,2048,required);if(!s)return '';let url:URL;try{url=new URL(s)}catch{throw new Error('Please enter a complete URL starting with https://.');}
 if(!['https:','http:'].includes(url.protocol)||url.username||url.password)throw new Error('Please use a valid http or https link.');return url.toString();
}
export function imageUrl(value:unknown):string {const s=textValue(value,2048);if(s.startsWith('/media/')||s.startsWith('/images/'))return s;if(!s)return '';const url=safeUrl(s);if(!url.startsWith('https://'))throw new Error('Images must use https://.');return url;}
export function validHandle(value:unknown):string {const s=textValue(value,30,true).toLowerCase();if(!/^[a-z0-9][a-z0-9._-]{2,29}$/.test(s)||['admin','blogpress','support','studio'].includes(s))throw new Error('Choose a unique handle of 3–30 letters, numbers, dots or underscores.');return s;}
export function validTopic(value:unknown):string {const s=textValue(value,40,true);if(!topics.slice(1).includes(s))throw new Error('Choose a topic from the list.');return s;}
