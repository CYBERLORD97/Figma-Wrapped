import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { parseFileLinks } from '../lib/file-input';
test('extracts unique keys from supported Figma links', () => {
 assert.deepEqual(parseFileLinks('https://www.figma.com/design/abcdefghijk/Test?node-id=1\nhttps://www.figma.com/file/abcdefghijk/Test\nhttps://www.figma.com/board/ZYXWVUTSRQP/Board'), ['abcdefghijk','ZYXWVUTSRQP']);
});
test('rejects folder links, untrusted hosts, and excessive input', () => {
 assert.throws(() => parseFileLinks('https://www.figma.com/files/folder/123'));
 assert.throws(() => parseFileLinks('https://www.figma.com.evil.test/design/abcdefghijk/test'));
 assert.throws(() => parseFileLinks(Array(21).fill('https://www.figma.com/design/abcdefghijk/test').join('\n')));
});
