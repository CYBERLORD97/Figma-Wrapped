import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {pickFrames,allowedPreviewUrl,mapPreviews} from '../lib/frame-previews';
test('chooses up to three visible top-level frames by area and infers device shape',()=>{
 const frame=(id:string,width:number,height:number,other:object={})=>({id,type:'FRAME',name:id,absoluteBoundingBox:{width,height},...other});
 const d={type:'DOCUMENT',children:[{type:'CANVAS',children:[frame('1:1',400,800),frame('1:2',1000,800),frame('1:3',1200,700),frame('1:4',200,200),frame('1:5',3000,3000,{visible:false}),{type:'RECTANGLE',id:'1:6',absoluteBoundingBox:{width:5000,height:5000}}]}]};
 assert.deepEqual(pickFrames(d).map(x=>[x.id,x.device]),[['1:3','laptop'],['1:2','tablet'],['1:1','mobile']]);
});
test('only uses allowlisted HTTPS Figma export URLs and ignores null images',()=>{assert.equal(allowedPreviewUrl('https://example.com/a'),null);assert.equal(allowedPreviewUrl('https://figma.com.evil.test/a'),null);assert.equal(allowedPreviewUrl('http://s3-alpha.figma.com/a'),null);const frames=pickFrames({children:[{type:'CANVAS',children:[{type:'FRAME',id:'1:1',name:'Home',absoluteBoundingBox:{width:375,height:812}}]}]});assert.equal(mapPreviews(frames,{images:{'1:1':'https://s3-alpha.figma.com/a'}}).length,1);assert.equal(mapPreviews(frames,{images:{'1:1':null}}).length,0)});
