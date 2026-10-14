export type MessagePerson={id:string;name:string;handle:string;avatar:string;verified:number};
export type Conversation={id:string;userA:string;userB:string;requesterId:string;recipientId:string;status:'pending'|'accepted'|'declined'|'cancelled'|'closed';createdAt:string;updatedAt:string;readA:number;readB:number;person:MessagePerson;unread:number;preview:string};
export type DirectMessage={id:number;senderId:string;content:string;createdAt:string;clientId:string};
export type MessageThread={conversation:Conversation;messages:DirectMessage[];hasMore:boolean};
export type MessageInbox={conversations:Conversation[];people:MessagePerson[]};
