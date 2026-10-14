import {requireChatGPTUser} from '../chatgpt-auth';
import {communityUser} from '@/lib/community';
import {calendarEvents} from '@/lib/creator-tools';
import CalendarClient from './calendar-client';
export const dynamic='force-dynamic';
export const metadata={title:'Editorial Calendar — BlogPress',robots:{index:false,follow:false}};
export default async function Page(){await requireChatGPTUser('/calendar');try{const u=await communityUser(true),month=new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Kolkata',year:'numeric',month:'2-digit'}).format(new Date());return <CalendarClient initialMonth={month} initialEvents={await calendarEvents(u.userId,month)}/>;}catch{return <main className="community-page"><h1>Active creator access required.</h1><a href="/studio">Open Creator Studio</a></main>}}
