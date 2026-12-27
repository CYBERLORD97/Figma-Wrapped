import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {pickFrames,allowedPreviewUrl,mapPreviews,inferDevice} from '../lib/frame-previews';
test('chooses up to three visible top-level frames in document order and infers device shape',()=>{
 const frame=(id:string,width:number,height:number,other:object={})=>({id,type:'FRAME',name:id,absoluteBoundingBox:{width,height},...other});
 const d={type:'DOCUMENT',children:[{type:'CANVAS',children:[frame('1:1',400,800),frame('1:2',1000,800),frame('1:3',1200,700),frame('1:4',200,200),frame('1:5',3000,3000,{visible:false}),{type:'RECTANGLE',id:'1:6',absoluteBoundingBox:{width:5000,height:5000}}]}]};
 assert.deepEqual(pickFrames(d).map(x=>[x.id,x.device]),[['1:1','mobile'],['1:2','tablet'],['1:3','laptop']]);
});
test('only uses allowlisted HTTPS Figma export URLs and ignores null images',()=>{assert.equal(allowedPreviewUrl('https://example.com/a'),null);assert.equal(allowedPreviewUrl('https://figma.com.evil.test/a'),null);assert.equal(allowedPreviewUrl('http://s3-alpha.figma.com/a'),null);const frames=pickFrames({children:[{type:'CANVAS',children:[{type:'FRAME',id:'1:1',name:'Home',absoluteBoundingBox:{width:375,height:812}}]}]});assert.equal(mapPreviews(frames,{images:{'1:1':'https://s3-alpha.figma.com/a'}}).length,1);assert.equal(mapPreviews(frames,{images:{'1:1':null}}).length,0)});

test('uses page and frame order while skipping hidden and unsuitable nodes',()=>{const f=(id:string,width:number,visible=true)=>({id,type:'FRAME',visible,absoluteBoundingBox:{width,height:200}});const doc={children:[{type:'CANVAS',visible:false,children:[f('1:1',200)]},{type:'CANVAS',children:[f('2:1',50),f('2:2',200,false),f('2:3',200),f('2:4',200)]},{type:'CANVAS',children:[f('3:1',200),f('3:2',5000)]}]};assert.deepEqual(pickFrames(doc).map(f=>f.id),['2:3','2:4','3:1'])});

test('uses viewport-sized widths for long pages and handles landscape phones',()=>{assert.equal(inferDevice(1280,6657),'laptop');assert.equal(inferDevice(1440,900),'laptop');assert.equal(inferDevice(390,892),'mobile');assert.equal(inferDevice(844,390),'mobile');assert.equal(inferDevice(768,2000),'tablet');assert.equal(inferDevice(1024,768),'tablet')});
