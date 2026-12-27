import {test} from 'node:test';
import {strict as assert} from 'node:assert';
import {isVersionHistoryPartial,versionCountLabel,safePersonality} from '../lib/version-presentation';
import type {Result} from '../lib/analysis';
const result:Result={year:2026,fileCount:1,updated:1,months:[0,0,0,0,0,0,0,0,0,0,0,5],versionCount:5,versionFiles:1,personality:'The Idea Shaper',method:''};
test('incomplete and older results do not claim a complete version count or personality',()=>{assert.equal(isVersionHistoryPartial(result),true);assert.equal(versionCountLabel(result),'At least 5 versions retrieved');assert.equal(safePersonality(result),'No label yet');});
test('available design-based label stays independent of incomplete version history',()=>{assert.equal(safePersonality({...result,personality:'The Vector Explorer',personalityRule:'5 vector layers'}),'The Vector Explorer');});
test('unavailable history is not zero and complete retrieval is labelled',()=>{assert.equal(versionCountLabel({...result,versionFiles:0}),'Version history unavailable');assert.equal(versionCountLabel({...result,versionHistoryPartial:false}),'5 versions retrieved');});
