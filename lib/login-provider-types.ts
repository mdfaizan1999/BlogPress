export type LoginProvider='google'|'facebook';
export type LoginProviderSetup={provider:LoginProvider;appId:string;callbackUrl:string;hasSecret:boolean;revision:string;updatedAt:string;status:'draft'};
export type LoginProviderState={actor:string;storageReady:boolean;providers:LoginProviderSetup[]};
