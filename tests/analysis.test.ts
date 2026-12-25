import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { analyze } from '../lib/analysis';

test('counts only selected-year UTC versions and latest file modifications',()=>{const r=analyze([{key:'a',name:'A',last_modified:'2026-03-01T00:00:00Z'},{key:'b',name:'B',last_modified:'2025-01-01T00:00:00Z'}],[{created_at:'2026-01-01T00:00:00Z'},{created_at:'2026-03-01T00:00:00Z'},{created_at:'2025-03-01T00:00:00Z'},{created_at:'invalid'}],2026,2);assert.equal(r.fileCount,2);assert.equal(r.updated,1);assert.equal(r.versionCount,2);assert.equal(r.months[0],1);assert.equal(r.months[2],1);});
test('personality is determined by transparent thresholds',()=>{const files=Array.from({length:5},(_,i)=>({key:String(i),name:'',last_modified:'2026-01-01'}));assert.equal(analyze(files,[],2026,0).personality,'No label yet');assert.equal(analyze([],Array.from({length:10},()=>({created_at:'2026-01-01'})),2026,1).personality,'The Iterationist');});

test('file insights associate versions with the right file and preserve unavailable history',()=>{const files=[{key:'a',name:'First',last_modified:'2026-03-01',folder_name:'Studio'},{key:'b',name:'Second',last_modified:'2026-04-01'}];const r=analyze(files,[{created_at:'2026-01-01',file_key:'a'},{created_at:'2025-01-01',file_key:'a'}],2026,1,['a']);assert.equal(r.files?.[0].name,'Second');assert.equal(r.files?.[0].historyAvailable,false);assert.equal(r.files?.[1].versions,1);assert.equal(r.files?.[1].folder,'Studio');});
