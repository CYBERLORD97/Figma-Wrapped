export class FigmaError extends Error { constructor(public status:number, message:string, public retryAfterSeconds?:number){super(message)} }
/** Retry-After may be a delay in seconds or an HTTP date. */
export function retryAfterSeconds(header:string|null, now=Date.now()):number|undefined {
 if(!header)return undefined;
 const value=header.trim();
 if(/^\d+$/.test(value)){const n=Number(value);return Number.isSafeInteger(n)?n:undefined}
 const date=Date.parse(value);return Number.isFinite(date)?Math.max(0,Math.ceil((date-now)/1000)):undefined;
}
export async function figma<T>(path:string,token:string):Promise<T> {
 for(let attempt=0;attempt<3;attempt++) {
  const res=await fetch(`https://api.figma.com/v1${path}`,{headers:{Authorization:`Bearer ${token}`},cache:'no-store'});
  if(res.ok)return res.json() as Promise<T>;
  const retry=retryAfterSeconds(res.headers.get('retry-after'));
  // Never retry earlier than Figma asks. Long waits are surfaced rather than holding a serverless request open.
  if(res.status===429){
   if(attempt<2 && retry!==undefined && retry<=3){await new Promise(r=>setTimeout(r,retry*1000));continue}
   const guidance=retry!==undefined?` Please wait at least ${retry} ${retry===1?'second':'seconds'} before trying again.`:' Please wait a few minutes before trying again.';
   throw new FigmaError(429,`Figma is rate limiting requests.${guidance} Using fewer files may also help.`,retry);
  }
  if(res.status>=500&&attempt<2){await new Promise(r=>setTimeout(r,1000));continue;}
  throw new FigmaError(res.status,res.status===403?'This account cannot access that project. Check its permissions.':res.status===401?'Your Figma session expired. Please reconnect.':'Figma could not complete this request. Check the project ID and try again.');
 }
 throw new Error('Figma request failed');
}
