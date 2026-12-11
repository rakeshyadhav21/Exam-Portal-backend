import nodemailer from 'nodemailer';
import {env} from '../config/env.js';

let transporter;
function getTransporter(){
 if(!env.SMTP_HOST||!env.SMTP_USER||!env.SMTP_PASSWORD||!env.SMTP_FROM_EMAIL)return null;
 if(!transporter)transporter=nodemailer.createTransport({
  host:env.SMTP_HOST,port:env.SMTP_PORT,secure:env.SMTP_SECURE==='true',
  auth:{user:env.SMTP_USER,pass:env.SMTP_PASSWORD}
 });
 return transporter;
}
function escapeHtml(value){
 return String(value).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
}
export async function sendPasswordResetEmail(user,token){
 const defaultOrigin=env.FRONTEND_URL.split(',')[0].trim().replace(/\/$/,'');
 const resetUrl=env.PASSWORD_RESET_URL||`${defaultOrigin}/reset-password`;
 const url=new URL(resetUrl);url.searchParams.set('token',token);
 const mailer=getTransporter();
 if(!mailer)throw new Error('SMTP is not configured; set SMTP_HOST, SMTP_USER, SMTP_PASSWORD and SMTP_FROM_EMAIL');
 await mailer.sendMail({
  from:env.SMTP_FROM_EMAIL,to:user.email,subject:'Reset your CodeArena password',
  text:`Hello ${user.name},\n\nUse this link to reset your password. It expires in 30 minutes:\n${url.toString()}\n\nIf you did not request this, ignore this email.`,
  html:`<p>Hello ${escapeHtml(user.name)},</p><p>Use the link below to reset your password. It expires in 30 minutes.</p><p><a href="${url.toString()}">Reset password</a></p><p>If you did not request this, ignore this email.</p>`
 });
}
