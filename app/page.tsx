import {loadPlatform} from '@/lib/platform';
import Platform from './platform-client';
export const dynamic='force-dynamic';
export default async function Page(){return <Platform initial={await loadPlatform()} initialPath="/"/>}
