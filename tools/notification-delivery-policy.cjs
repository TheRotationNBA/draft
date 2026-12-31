'use strict';
// Pure staging-only policy. No email provider, credentials, production scheduler,
// data persistence or send endpoint is configured by this module. The default is OFF.
const topics=new Set(['weekly_gm','game','injury','trade']);
const validDate=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&Number.isFinite(Date.parse(v+'T00:00:00Z'))&&new Date(v+'T00:00:00Z').toISOString().slice(0,10)===v;
function previousEasternWeek(now=new Date()){
 const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(now);
 if(!validDate(today))throw Error('Invalid reference date');
 const end=new Date(today+'T12:00:00Z');end.setUTCDate(end.getUTCDate()-((end.getUTCDay()+6)%7)-1);
 const start=new Date(end);start.setUTCDate(start.getUTCDate()-6);return {start:start.toISOString().slice(0,10),end:end.toISOString().slice(0,10)}
}
function canQueue(subscription,event,now=Date.now()){
 if(!subscription||subscription.status!=='verified'||subscription.revokedAt||!Number.isFinite(subscription.verifiedAt)||subscription.verifiedAt>now||!topics.has(event?.topic)||subscription.topics?.[event.topic]!==true)return false;
 if(event.verified!==true||typeof event.key!=='string'||!event.key||event.key.length>200||!Number.isFinite(event.at)||!Number.isFinite(event.expiresAt)||event.at<subscription.verifiedAt||event.at>now||event.expiresAt<=now)return false;
 if(event.topic!=='weekly_gm'&&(!Array.isArray(event.follows)||!event.follows.some(x=>subscription.follows?.includes(x))))return false;
 return true;
}
function key(subscription,event){if(typeof subscription?.id!=='string'||!subscription.id||!topics.has(event?.topic)||typeof event.key!=='string')throw Error('Invalid outbox identity');return JSON.stringify([subscription.id,event.topic,event.key])}
function candidate(subscription,event,outbox,now=Date.now()){
 if(!canQueue(subscription,event,now))return null;
 const id=key(subscription,event);if(outbox.has(id))return null;
 return {id,subscriptionId:subscription.id,topic:event.topic,eventKey:event.key,eventAt:event.at,expiresAt:event.expiresAt,follows:event.follows||[],verified:true,status:'pending'};
}
function canDeliver(config,row,subscription,now=Date.now()){
 if(config?.notificationsEnabled!==true||config?.providerVerified!==true||!Number.isSafeInteger(config.remainingDailyCap)||config.remainingDailyCap<1||!row||!['pending','leased','retry'].includes(row.status)||row.subscriptionId!==subscription?.id)return false;
 return canQueue(subscription,{topic:row.topic,key:row.eventKey,at:row.eventAt,expiresAt:row.expiresAt,follows:row.follows,verified:row.verified},now);
}
module.exports={previousEasternWeek,canQueue,key,candidate,canDeliver};
