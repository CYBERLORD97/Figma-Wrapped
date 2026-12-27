export type Device='mobile'|'tablet'|'laptop';
export type FrameCandidate={id:string; name:string; width:number; height:number; device:Device};
export type FramePreview={name:string; imageUrl:string; device:'mobile'|'tablet'|'laptop'};
function obj(value:unknown):Record<string,unknown>|null{return value!==null&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:null}
/** Dimensions suggest a device, but cannot prove its intended use. Tall web pages use their viewport width, not the full-page aspect ratio. */
export function inferDevice(width:number,height:number):Device {
 if(width>=1100)return 'laptop';
 if(width<600 || height<=500)return 'mobile';
 return 'tablet';
}
/** First eligible top-level frames in the order returned by Figma, across pages. */
export function pickFrames(document:unknown):FrameCandidate[]{
 const root=obj(document);if(!Array.isArray(root?.children))return [];
 const candidates:FrameCandidate[]=[];
 for(const pageValue of root.children){const page=obj(pageValue);if(page?.type!=='CANVAS'||page.visible===false||!Array.isArray(page.children))continue;
  for(const nodeValue of page.children){const node=obj(nodeValue);const box=obj(node?.absoluteBoundingBox);if(node?.type!=='FRAME'||node.visible===false||node.opacity===0||typeof node.id!=='string'||!/^\d+:\d+$/.test(node.id)||!box)continue;
   const {width,height}=box;if(typeof width!=='number'||typeof height!=='number'||!Number.isFinite(width)||!Number.isFinite(height)||width<100||height<100||width>10000||height>10000)continue;
   const device=inferDevice(width,height);
   candidates.push({id:node.id,name:typeof node.name==='string'?node.name.slice(0,100):'Untitled frame',width,height,device});
  }
 }
 return candidates.slice(0,3);
}
/** Accept only image hosts controlled by Figma; never fetch arbitrary URLs on the server. */
export function allowedPreviewUrl(value:unknown):string|null{
 if(typeof value!=='string'||value.length>8192)return null;try{const url=new URL(value);const host=url.hostname.toLowerCase();if(url.protocol!=='https:'||url.username||url.password||url.port||!(host==='figma.com'||host.endsWith('.figma.com')||host==='figma-alpha-api.s3.us-west-2.amazonaws.com'))return null;return url.toString()}catch{return null}
}
export function mapPreviews(frames:FrameCandidate[],result:unknown):FramePreview[]{const objResult=obj(result);const images=obj(objResult?.images);if(!images)return [];return frames.flatMap(frame=>{const imageUrl=allowedPreviewUrl(images[frame.id]);return imageUrl?[{name:frame.name,imageUrl,device:frame.device}]:[]})}
