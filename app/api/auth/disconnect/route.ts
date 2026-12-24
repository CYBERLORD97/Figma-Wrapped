import { NextResponse } from 'next/server';
export async function POST(request:Request){ const origin=request.headers.get('origin'); if(origin!==new URL(request.url).origin)return new NextResponse('Forbidden',{status:403}); const r=NextResponse.redirect(new URL('/dashboard?disconnected=1',request.url),303);r.cookies.delete('fw_session');return r; }
