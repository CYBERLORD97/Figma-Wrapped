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
test('follows an empty page continuation and prevents cursor cycles',async()=>{let calls=0;const r=await collectVersionHistory(key,async q=>{calls++;if(!q.has('after'))return {versions:[],pagination:{next_page:link('column=date&secondary_column=default&after=2026-05-12+13%3A41%3A58+UTC&secondary_after=123')}};assert.equal(q.get('secondary_after'),'123');return {versions:[item('older','2026-05-01T00:00:00Z')],pagination:{next_page:link('column=date&secondary_column=default&after=2026-05-12+13%3A41%3A58+UTC&secondary_after=123')}}});assert.equal(calls,2);assert.equal(r.versions.length,1);assert.equal(r.partial,false);assert.equal(r.available,true)});
test('marks empty-page cursor chains partial at the page limit',async()=>{let n=0;const r=await collectVersionHistory(key,async()=>({versions:[],pagination:{next_page:link(`after=${++n}`)}}),3);assert.equal(n,3);assert.equal(r.partial,true)});
test('flags page caps, inaccessible pages, invalid responses, and unsafe links as partial',async()=>{
 const bounded=await collectVersionHistory(key,async()=>({versions:[item('one','2026-01-01T00:00:00Z')],pagination:{prev_page:link('before=x')}}),1);assert.equal(bounded.partial,true);
 const denied=await collectVersionHistory(key,async()=>{throw new Error('denied')});assert.equal(denied.available,false);assert.equal(denied.partial,true);
 const invalid=await collectVersionHistory(key,async()=>({versions:'unexpected'}));assert.equal(invalid.partial,true);
 const unsafe=await collectVersionHistory(key,async()=>({versions:[item('one','2026-01-01T00:00:00Z')],pagination:{prev_page:'https://example.com/v1/files/x/versions?before=x'}}));assert.equal(unsafe.partial,true);
});

test('rethrows expired sessions and preserves prior versions on rate limiting',async()=>{const {FigmaError}=await import('../lib/figma');await assert.rejects(()=>collectVersionHistory(key,async()=>{throw new FigmaError(401,'expired')}));let calls=0;const r=await collectVersionHistory(key,async()=>{if(++calls===1)return {versions:[item('a','2026-01-01T00:00:00Z')],pagination:{next_page:link('after=a')}};throw new FigmaError(429,'limited',120)});assert.equal(r.versions.length,1);assert.equal(r.available,true);assert.equal(r.partial,true);assert.equal(r.rateLimited?.retryAfterSeconds,120);assert.equal(calls,2)});
