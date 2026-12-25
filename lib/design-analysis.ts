/** Counts only observed visible layers in a shallow current-file snapshot. Never retains text content. */
export type DesignInsights = {
  fonts: {name:string; layers:number}[];
  colors: {hex:string; layers:number}[];
  textLayers:number;
  layers: {frames:number; vectors:number; instances:number; components:number; componentSets:number; autoLayout:number; shapes:number};
  filesAnalyzed:number;
  filesRequested:number;
  partial:boolean;
};
type Counts={fonts:Map<string,number>;colors:Map<string,number>;textLayers:number;layers:DesignInsights["layers"]};
function object(value:unknown):Record<string,unknown>|null {return value!==null&&typeof value==='object'&&!Array.isArray(value)?value as Record<string,unknown>:null}
function hexColor(value:unknown):string|null {
 const c=object(value);if(!c||![c.r,c.g,c.b].every(v=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=1))return null;
 return '#'+[c.r,c.g,c.b].map(x=>Math.round((x as number)*255).toString(16).padStart(2,'0')).join('').toUpperCase();
}
export function collectDesign(root:unknown,counts:Counts):boolean {
 const stack=[root];let seen=0;let partial=false;
 while(stack.length){if(seen>=50000){partial=true;break}const node=object(stack.pop());if(!node)continue;seen++;if(node.visible===false||node.opacity===0)continue;
  if(node.type==='FRAME')counts.layers.frames++;
  if(['VECTOR','BOOLEAN_OPERATION','STAR','LINE','POLYGON'].includes(String(node.type)))counts.layers.vectors++;
  if(['RECTANGLE','ELLIPSE'].includes(String(node.type)))counts.layers.shapes++;
  if(node.type==='INSTANCE')counts.layers.instances++;
  if(node.type==='COMPONENT')counts.layers.components++;
  if(node.type==='COMPONENT_SET')counts.layers.componentSets++;
  if(['HORIZONTAL','VERTICAL'].includes(String(node.layoutMode)))counts.layers.autoLayout++;
  if(node.type==='TEXT'){counts.textLayers++;const families=new Set<string>();const style=object(node.style);if(typeof style?.fontFamily==='string'&&style.fontFamily.trim())families.add(style.fontFamily.trim().slice(0,100));
   const overrides=object(node.styleOverrideTable);const usedIds=new Set(Array.isArray(node.characterStyleOverrides)?node.characterStyleOverrides.filter((id:unknown)=>typeof id==='number'&&id>0).map(String):[]);if(overrides)for(const id of usedIds){const val=object(overrides[id]);if(typeof val?.fontFamily==='string'&&val.fontFamily.trim())families.add(val.fontFamily.trim().slice(0,100))}
   for(const family of families)counts.fonts.set(family,(counts.fonts.get(family)||0)+1);
  }
  if(Array.isArray(node.fills)){const layerColors=new Set<string>();for(const fill of node.fills){const paint=object(fill);if(paint?.type==='SOLID'&&paint.visible!==false&&(paint.opacity===undefined||(typeof paint.opacity==='number'&&paint.opacity>0))){const c=object(paint.color);if(typeof c?.a==='number'&&c.a<=0)continue;const hex=hexColor(paint.color);if(hex)layerColors.add(hex)}}for(const hex of layerColors)counts.colors.set(hex,(counts.colors.get(hex)||0)+1)}
  if(Array.isArray(node.children))stack.push(...node.children);
 }
 return partial;
}
export function createDesignCounts():Counts{return {fonts:new Map(),colors:new Map(),textLayers:0,layers:{frames:0,vectors:0,instances:0,components:0,componentSets:0,autoLayout:0,shapes:0}}}
export function summarizeDesign(counts:Counts,filesAnalyzed:number,filesRequested:number,partial:boolean):DesignInsights {
 const top=(map:Map<string,number>)=>[...map].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0])).slice(0,5);
 return {fonts:top(counts.fonts).map(([name,layers])=>({name,layers})),colors:top(counts.colors).map(([hex,layers])=>({hex,layers})),textLayers:counts.textLayers,layers:counts.layers,filesAnalyzed,filesRequested,partial};
}

/** A playful description of the observed sample, not a diagnosis of a person's style. */
export function designArchetype(design:DesignInsights):{name:string; rule:string}|null {
 const m=design.layers;
 if (!design.filesAnalyzed || !m) return null;
 if (m.instances>=5) return {name:'The System Builder',rule:`${m.instances} component instance layers in the sampled files (threshold: 5).`};
 if (m.vectors>=5) return {name:'The Vector Explorer',rule:`${m.vectors} vector, line, star, polygon or boolean layers in the sampled files (threshold: 5).`};
 if (design.textLayers>=5 && design.fonts.length>=2) return {name:'The Type Lover',rule:`${design.textLayers} text layers and ${design.fonts.length} observed font families in the sample (threshold: 5 layers and 2 families).`};
 if (design.colors.length>=3) return {name:'The Color Composer',rule:`${design.colors.length} observed solid-fill colors in the sample (threshold: 3).`};
 return null;
}
