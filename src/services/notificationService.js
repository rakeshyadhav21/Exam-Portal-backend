import Notification from '../models/Notification.js';

export async function notifyUser(userId,{title,message='',type='info',link=''}) {
 if(!userId||!title)return null;
 return Notification.create({user:userId,title,message,type,link});
}
export async function notifyUsers(userIds,payload) {
 const ids=[...new Set((userIds||[]).filter(Boolean).map(String))];
 if(!ids.length||!payload?.title)return [];
 return Notification.insertMany(ids.map(user=>({user,...payload})),{ordered:false});
}
