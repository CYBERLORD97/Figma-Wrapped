import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {figma,FigmaError,retryAfterSeconds} from '../lib/figma';
test('parses Figma retry delays and dates',()=>{assert.equal(retryAfterSeconds('120'),120);assert.equal(retryAfterSeconds('Thu, 01 Jan 1970 00:00:10 GMT',0),10);assert.equal(retryAfterSeconds('bad'),undefined)});
test('does not retry earlier than a long Figma rate-limit window',async()=>{const original=globalThis.fetch;let calls=0;globalThis.fetch=async()=>{calls++;return new Response('',{status:429,headers:{'Retry-After':'60'}})};try{await assert.rejects(()=>figma('/me','token'),(e:unknown)=>e instanceof FigmaError&&e.status===429&&e.retryAfterSeconds===60&&e.message.includes('60 seconds'));assert.equal(calls,1)}finally{globalThis.fetch=original}});
