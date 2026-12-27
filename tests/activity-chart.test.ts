import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {analyze} from '../lib/analysis';
import {activityMonths,activityLabels} from '../lib/activity-chart';
const files=[{key:'a',name:'A',last_modified:'2026-01-01'},{key:'b',name:'B',last_modified:'2026-02-01'}];
test('groups returned records by UTC month and selected file without mixing files or years',()=>{const r=analyze(files,[{file_key:'a',created_at:'2026-01-01T00:00:00Z'},{file_key:'a',created_at:'2026-02-01T00:00:00Z'},{file_key:'b',created_at:'2026-02-03T00:00:00Z'},{file_key:'a',created_at:'2025-02-01T00:00:00Z'}],2026,2,['a','b']);assert.deepEqual(activityMonths(r,null)?.slice(0,3),[1,2,0]);const a=r.files!.findIndex(f=>f.name==='A');assert.deepEqual(activityMonths(r,a)?.slice(0,3),[1,1,0]);assert.deepEqual(activityLabels(activityMonths(r,a)).slice(0,3),[1,1,null])});
test('never treats inaccessible history or older cached data as zero activity',()=>{const r=analyze(files,[],2026,1,['a']);const b=r.files!.findIndex(f=>f.name==='B');assert.equal(activityMonths(r,b),null);assert.equal(activityLabels(null).every(n=>n===null),true);delete r.files![1].months;assert.equal(activityMonths(r,1),null);assert.equal(activityMonths({...r,versionFiles:0},null),null)});
test('partial data preserves observed lower bounds and does not fabricate empty months',()=>{const r=analyze(files,[{file_key:'a',created_at:'2026-12-05T00:00:00Z'}],2026,1,['a']);r.versionHistoryPartial=true;const labels=activityLabels(activityMonths(r,null));assert.equal(labels[11],1);assert.equal(labels[0],null)});
