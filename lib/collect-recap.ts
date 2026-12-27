import { analyze, FileRecord, RateLimitNotice, Version } from './analysis';
import { FigmaError } from './figma';
import { collectVersionHistory } from './version-history';
import { pickFrames, mapPreviews } from './frame-previews';
import { collectDesign, createDesignCounts, summarizeDesign, designArchetype } from './design-analysis';

function notice(area:RateLimitNotice['area'],seconds?:number):RateLimitNotice {
 const retryAt=seconds!==undefined&&seconds<=315360000?Date.now()+seconds*1000:undefined;
 return {area,retryAfterSeconds:seconds,retryAt};
}
type FetchFigma = <T>(path:string)=>Promise<T>;
/** Complete as much as possible without continuing to hammer a rate-limited endpoint tier. */
export async function collectRecap(files:FileRecord[], year:number, includeDesign:boolean, includePreviews:boolean, fetchFigma:FetchFigma) {
 let versionFiles=0;const versions:Version[]=[];const historyKeys:string[]=[];let versionHistoryPartial=false;let versionStopped=false;
 const rateLimits:RateLimitNotice[]=[];
 for(const file of files){
  if(versionStopped){versionHistoryPartial=true;continue}
  const history=await collectVersionHistory(file.key,query=>fetchFigma<unknown>(`/files/${encodeURIComponent(file.key)}/versions?${query}`));
  if(history.available){versionFiles++;historyKeys.push(file.key)}
  if(history.partial||!history.available)versionHistoryPartial=true;
  versions.push(...history.versions);
  if(history.rateLimited){versionStopped=true;rateLimits.push(notice('versions',history.rateLimited.retryAfterSeconds))}
 }
 let design;
 if(includeDesign||includePreviews){
  const counts=createDesignCounts();let filesAnalyzed=0;let partial=false;let contentStopped=false;
  const stopContent=(error:FigmaError)=>{contentStopped=true;partial=true;rateLimits.push(notice('content',error.retryAfterSeconds))};
  for(const file of files){
   if(contentStopped){if(includePreviews)file.previewStatus='unavailable';partial=true;continue}
   try{
    const response=await fetchFigma<{document?:unknown}>(`/files/${encodeURIComponent(file.key)}?depth=4`);
    if(!response.document||typeof response.document!=='object'){partial=true;if(includePreviews)file.previewStatus='unavailable';continue}
    if(includeDesign){const local=createDesignCounts();const localPartial=collectDesign(response.document,local);partial=collectDesign(response.document,counts)||localPartial||partial;filesAnalyzed++;file.design=summarizeDesign(local,1,1,localPartial)}
    if(includePreviews){
     const frames=pickFrames(response.document);
     if(!frames.length){file.previews=[];file.previewStatus='none'}
     else try{
      const q=new URLSearchParams({ids:frames.map(f=>f.id).join(','),format:'png',scale:'0.5'});
      const rendered=await fetchFigma<unknown>(`/images/${encodeURIComponent(file.key)}?${q}`);
      file.previews=mapPreviews(frames,rendered);file.previewStatus=file.previews.length===frames.length?'available':file.previews.length?'partial':'unavailable';
     }catch(e){if(e instanceof FigmaError&&e.status===401)throw e;if(e instanceof FigmaError&&e.status===429)stopContent(e);file.previewStatus='unavailable'}
    }
   }catch(e){
    if(e instanceof FigmaError&&e.status===401)throw e;
    if(e instanceof FigmaError&&e.status===429)stopContent(e);
    partial=true;if(includePreviews)file.previewStatus='unavailable';
   }
  }
  if(includeDesign)design=summarizeDesign(counts,filesAnalyzed,files.length,partial);
 }
 const result=analyze(files,versions,year,versionFiles,historyKeys);const archetype=design?designArchetype(design):null;
 return {...result,personality:archetype?.name||(versionHistoryPartial?'No label yet':result.personality),personalityRule:archetype?.rule,versionHistoryPartial,design,rateLimits};
}
