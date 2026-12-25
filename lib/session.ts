import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'crypto';
import { cookies } from 'next/headers';
const cookieName = 'fw_session';
function key() { const s=process.env.SESSION_SECRET; if (!s || s.length < 32) throw new Error('SESSION_SECRET must be at least 32 characters'); return createHash('sha256').update(s).digest(); }
export function seal(value: object) { const iv=randomBytes(12); const cipher=createCipheriv('aes-256-gcm',key(),iv); const encrypted=Buffer.concat([cipher.update(JSON.stringify(value)),cipher.final()]); return Buffer.concat([iv,cipher.getAuthTag(),encrypted]).toString('base64url'); }
export function unseal<T>(value:string):T { const b=Buffer.from(value,'base64url'); const d=createDecipheriv('aes-256-gcm',key(),b.subarray(0,12)); d.setAuthTag(b.subarray(12,28)); return JSON.parse(Buffer.concat([d.update(b.subarray(28)),d.final()]).toString()); }
export type Session={token:string; expires:number; name:string; content?:boolean};
export async function getSession():Promise<Session|null> { try { const value=(await cookies()).get(cookieName)?.value; if(!value)return null; const s=unseal<Session>(value); return s.expires>Date.now()?s:null; } catch { return null; } }
export const sessionCookie=cookieName;
export const cookieOptions={httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax' as const,path:'/'};
