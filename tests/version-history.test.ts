import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {collectVersionHistory} from '../lib/version-history';
const key='abcdef123456';
const link=(query:string)=>`https://api.figma.com/v1/files/${key}/versions?${query}`;
const item=(id:string,created_at:string)=>({id,created_at});
test('walks older and newer cursors and deduplicates overlapping version IDs',async()=>{
 const queries:string[]=[];
 const result=await collectVersionHistory(key,async q=>{queries.push(q.toString());assert.equal(q.get('page_size'),'50');if(!q.has('before')&&!q.has('after'))return {versions:[item('b','2026-12-01T00:00:00Z')],pagination:{prev_page:link('before=b'),next_page:link('after=b')}};if(q.get('before')==='a')return {versions:[]};if(q.get('before')==='b')return {versions:[item('b','2026-12-01T00:00:00Z'),item('a','2026-03-01T00:00:00Z')],pagination:{prev_page:link('before=a')}};return {versions:[]};},4);
 assert.equal(result.available,true);assert.equal(result.versions.length,2);assert.deepEqual(result.versions.map(v=>v.created_at).sort(),['2026-03-01T00:00:00Z','2026-12-01T00:00:00Z']);assert.ok(queries.length<=4);assert.equal(result.partial,false);
});
test('terminates on empty pages despite navigational links',async()=>{let calls=0;const r=await collectVersionHistory(key,async()=>{calls++;return {versions:[],pagination:{prev_page:link('before=x'),next_page:link('after=y')}}});assert.equal(calls,1);assert.equal(r.partial,false);assert.equal(r.available,true)});
test('flags page caps, inaccessible pages, invalid responses, and unsafe links as partial',async()=>{
 const bounded=await collectVersionHistory(key,async()=>({versions:[item('one','2026-01-01T00:00:00Z')],pagination:{prev_page:link('before=x')}}),1);assert.equal(bounded.partial,true);
 const denied=await collectVersionHistory(key,async()=>{throw new Error('denied')});assert.equal(denied.available,false);assert.equal(denied.partial,true);
 const invalid=await collectVersionHistory(key,async()=>({versions:'unexpected'}));assert.equal(invalid.partial,true);
 const unsafe=await collectVersionHistory(key,async()=>({versions:[item('one','2026-01-01T00:00:00Z')],pagination:{prev_page:'https://example.com/v1/files/x/versions?before=x'}}));assert.equal(unsafe.partial,true);
});

test('rethrows expired-session and rate-limit errors',async()=>{const {FigmaError}=await import('../lib/figma');await assert.rejects(()=>collectVersionHistory(key,async()=>{throw new FigmaError(401,'expired')}));await assert.rejects(()=>collectVersionHistory(key,async()=>{throw new FigmaError(429,'limited')}));});
