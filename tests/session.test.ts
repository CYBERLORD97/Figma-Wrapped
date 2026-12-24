import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { seal, unseal } from '../lib/session';
test('session encryption authenticates and hides the payload',()=>{process.env.SESSION_SECRET='a'.repeat(40);const value=seal({token:'private-token'});assert.ok(!value.includes('private-token'));assert.deepEqual(unseal(value),{token:'private-token'});const bytes=Buffer.from(value,'base64url');bytes[bytes.length-1]^=1;assert.throws(()=>unseal(bytes.toString('base64url')));});
