import type { Version } from './analysis';
import { FigmaError } from './figma';

export type VersionPageFetcher = (query: URLSearchParams) => Promise<unknown>;
export type HistoryResult = { versions:Version[]; available:boolean; partial:boolean; rateLimited?:{retryAfterSeconds?:number} };
const PAGE_SIZE=50;
const MAX_PAGES=10;
const cursorParams=['column','secondary_column','before','after','secondary_before','secondary_after'];
function record(value:unknown):Record<string,unknown>|null {return value!==null && typeof value==='object' && !Array.isArray(value) ? value as Record<string,unknown> : null;}
/** Read Figma's cursors but never fetch a provider-supplied URL directly. */
function cursor(link:unknown, fileKey:string): URLSearchParams|null {
 if (typeof link!=='string' || link.length>4096) return null;
 try {
  const url=new URL(link);
  if(url.origin!=='https://api.figma.com'||url.pathname!==`/v1/files/${fileKey}/versions`||url.username||url.password)return null;
  const query=new URLSearchParams({page_size:String(PAGE_SIZE)});
  for(const key of cursorParams){const value=url.searchParams.get(key);if(value){if(value.length>512)return null;query.set(key,value)}}
  if(!query.has('before')&&!query.has('after'))return null;
  return query;
 } catch {return null;}
}
/** Walk both returned cursor directions, deduplicating version IDs and bounding API work. */
export async function collectVersionHistory(fileKey:string,fetchPage:VersionPageFetcher,maxPages=MAX_PAGES):Promise<HistoryResult>{
 const queue=[new URLSearchParams({page_size:String(PAGE_SIZE)})];const seenQueries=new Set<string>();const seenIds=new Set<string>();const versions:Version[]=[];let available=false;let partial=false;let pages=0;let rateLimited:HistoryResult['rateLimited'];
 while(queue.length&&pages<maxPages){
  const query=queue.shift()!;const queryKey=query.toString();if(seenQueries.has(queryKey))continue;seenQueries.add(queryKey);pages++;
  let page:Record<string,unknown>|null;
  try{page=record(await fetchPage(query))}catch(e){if(e instanceof FigmaError&&e.status===401)throw e;if(e instanceof FigmaError&&e.status===429){rateLimited={retryAfterSeconds:e.retryAfterSeconds};partial=true;break}partial=true;continue}
  if(!page||!Array.isArray(page.versions)){partial=true;continue}
  available=true;
  let validRows=true;
  for(const item of page.versions){const row=record(item);if(!row||typeof row.id!=='string'||!row.id||typeof row.created_at!=='string'||!Number.isFinite(Date.parse(row.created_at))){validRows=false;continue}if(!seenIds.has(row.id)){seenIds.add(row.id);versions.push({created_at:row.created_at,file_key:fileKey})}}
  if(!validRows)partial=true;
  // Figma can return an empty page with a continuation cursor. Follow unseen cursors
  // even here; query deduplication and the page budget bound cycles.
  const pagination=page.pagination===undefined||page.pagination===null?null:record(page.pagination);
  if(page.pagination!=null&&!pagination){partial=true;continue}
  for(const value of [pagination?.prev_page,pagination?.next_page]){
   if(value===null||value===undefined||value==='')continue;
   const next=cursor(value,fileKey);if(!next){partial=true;continue}if(!seenQueries.has(next.toString()))queue.push(next);
  }
 }
 if(queue.some(q=>!seenQueries.has(q.toString())))partial=true;
 return {versions,available,partial,rateLimited};
}
