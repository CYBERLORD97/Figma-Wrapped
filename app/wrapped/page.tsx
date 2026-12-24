import Wrapped from '@/components/Wrapped';
export default async function Page({searchParams}:{searchParams:Promise<{demo?:string}>}){const p=await searchParams;return <Wrapped demo={p.demo==='1'}/>}
