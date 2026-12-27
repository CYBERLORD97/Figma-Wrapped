import type { DesignInsights } from './design-analysis';
import type { FramePreview } from './frame-previews';
export type FileRecord = {key:string; name:string; last_modified:string; folder_name?:string; editor_type?:string; design?:DesignInsights; previews?:FramePreview[]; previewStatus?:'available'|'partial'|'none'|'unavailable'};
export type Version = {created_at:string; file_key?:string; label?:string};
export type FileInsight = {name:string; folder?:string; editorType?:string; lastModified:string; versions:number; historyAvailable:boolean; months?:number[]; design?:DesignInsights; previews?:FramePreview[]; previewStatus?:'available'|'partial'|'none'|'unavailable'};
export type RateLimitNotice={area:'versions'|'content';retryAfterSeconds?:number;retryAt?:number};
export type Result = {year:number; fileCount:number; updated:number; months:number[]; versionCount:number; versionFiles:number; personality:string; personalityRule?:string; method:string; files?:FileInsight[]; demo?:boolean; capped?:boolean; versionHistoryPartial?:boolean;rateLimits?:RateLimitNotice[];design?:DesignInsights};
export function analyze(files:FileRecord[], versions:Version[], year:number, versionFiles:number, historyKeys:string[]=[]):Result {
 const months=Array(12).fill(0); const byFile=new Map<string,number>(); const monthsByFile=new Map<string,number[]>();
 for(const v of versions){const d=new Date(v.created_at); if(!Number.isNaN(d.valueOf())&&d.getUTCFullYear()===year){months[d.getUTCMonth()]++; if(v.file_key){byFile.set(v.file_key,(byFile.get(v.file_key)||0)+1);const fileMonths=monthsByFile.get(v.file_key)||Array(12).fill(0);fileMonths[d.getUTCMonth()]++;monthsByFile.set(v.file_key,fileMonths)}}}
 const count=months.reduce((a,b)=>a+b,0);
 return {year,fileCount:files.length,updated:files.filter(f=>new Date(f.last_modified).getUTCFullYear()===year).length,months,versionCount:count,versionFiles,personality:count>=10?'The Iterationist':count>0?'The Idea Shaper':'No label yet',method:'Selected files only. Latest file modification and available version timestamps are shown in UTC. Version history may be incomplete and does not measure all editing activity.',files:files.map(f=>({name:f.name,folder:f.folder_name,editorType:f.editor_type,lastModified:f.last_modified,versions:byFile.get(f.key)||0,historyAvailable:historyKeys.includes(f.key),months:historyKeys.includes(f.key)?monthsByFile.get(f.key)||Array(12).fill(0):undefined,design:f.design,previews:f.previews,previewStatus:f.previewStatus})).sort((a,b)=>Date.parse(b.lastModified)-Date.parse(a.lastModified))};
}
