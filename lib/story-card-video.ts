import type {Post} from './types';
import {parseContent,youtubeId} from './content';
export function storyCardVideo(post:Pick<Post,'content'|'contentFormat'|'link'>){return (post.contentFormat==='markdown'?parseContent(post.content).find(b=>b.kind==='video')?.url:null)??youtubeId(post.link);}
