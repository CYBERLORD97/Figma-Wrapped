import Brand from '@/components/Brand';
import Dashboard from '@/components/Dashboard';
import { getSession } from '@/lib/session';
export default async function Page({searchParams}:{searchParams:Promise<{error?:string;disconnected?:string}>}){const session=await getSession(); const params=await searchParams;return <main className="app-shell"><header className="app-header"><div className="nav wrap"><Brand/><a href="/" className="text-link">Back to home ↗</a></div></header><Dashboard name={session?.name} contentEnabled={!!session?.content} error={params.error} disconnected={!!params.disconnected}/></main>}
