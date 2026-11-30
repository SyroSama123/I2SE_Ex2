import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { readProject, readTextSubmission, SubmissionError } from '../server/assignment-content.js';

async function fixture(t, data) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'lecturehub-test-'));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  const file = path.join(dir, 'fixture');
  await fs.writeFile(file, data);
  return file;
}

// Minimal stored ZIP fixture builder; no additional test dependencies.
function crc32(data) {
  let crc = 0xffffffff;
  for (const byte of data) {
    crc ^= byte;
    for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ ((crc & 1) ? 0xedb88320 : 0);
  }
  return (crc ^ 0xffffffff) >>> 0;
}
function zip(entries) {
  const local = [], central = [];
  let offset = 0;
  for (const [name, value, mode = 0x81a4] of entries) {
    const n = Buffer.from(name), data = Buffer.from(value), crc = crc32(data);
    const h = Buffer.alloc(30), c = Buffer.alloc(46);
    h.writeUInt32LE(0x04034b50); h.writeUInt16LE(20, 4);
    h.writeUInt32LE(crc, 14); h.writeUInt32LE(data.length, 18); h.writeUInt32LE(data.length, 22); h.writeUInt16LE(n.length, 26);
    c.writeUInt32LE(0x02014b50); c.writeUInt16LE(0x314, 4); c.writeUInt16LE(20, 6);
    c.writeUInt32LE(crc, 16); c.writeUInt32LE(data.length, 20); c.writeUInt32LE(data.length, 24); c.writeUInt16LE(n.length, 28);
    c.writeUInt32LE((mode << 16) >>> 0, 38); c.writeUInt32LE(offset, 42);
    local.push(h, n, data); central.push(c, n); offset += h.length + n.length + data.length;
  }
  const directory = Buffer.concat(central), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50); end.writeUInt16LE(entries.length, 8); end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(directory.length, 12); end.writeUInt32LE(offset, 16);
  return Buffer.concat([...local, directory, end]);
}

for (const [name, content] of [['Main.java','class Main {}'], ['main.c','int main(void) { return 0; }'], ['Makefile','all:\n\tcc main.c'], ['notes.custom','שלום world']]) {
  test(`accepts readable ${name}`, async t => {
    assert.deepEqual(JSON.parse(await readTextSubmission(await fixture(t, content), name)), {path:name, content});
  });
}
test('accepts BOM-marked UTF-16', async t => {
  const file = await fixture(t, Buffer.concat([Buffer.from([255,254]), Buffer.from('hello שלום','utf16le')]));
  assert.equal(JSON.parse(await readTextSubmission(file,'text.txt')).content,'hello שלום');
});
for (const [label, data] of [['empty',''], ['whitespace','  \n'], ['binary',Buffer.from([0,255,1])], ['oversized','a'.repeat(1024*1024+1)]]) {
  test(`rejects ${label} text submission`, async t => {
    const file = await fixture(t,data);
    await assert.rejects(readTextSubmission(file,'input.txt'), SubmissionError);
  });
}
test('ZIP preserves paths and source contents while excluding binary and sensitive entries', async t => {
  const file = await fixture(t,zip([['src/','',0x41ed],['src/Main.java','class Main {}'],['src/main.c','int x;'],['README.md','Project'],['build/main.class',Buffer.from([0,255,1])],['.env','SECRET=fixture'],['node_modules/lib.js','dependency'],['.git/config','metadata'],['link','src/Main.java',0xa1ff]]));
  const result = JSON.parse(await readProject(file));
  assert.deepEqual(result.files,[{path:'src/Main.java',content:'class Main {}'},{path:'src/main.c',content:'int x;'},{path:'README.md',content:'Project'}]);
  assert.equal(result.structure.find(x=>x.path==='src/').status,'directory');
  assert.equal(result.structure.find(x=>x.path==='build/main.class').status,'binary or unsupported encoding');
  for (const name of ['.env','node_modules/lib.js','.git/config','link']) assert.equal(result.structure.find(x=>x.path===name).status,'excluded');
});
for (const [label, entries] of [['traversal',[['../escape.c','x']]],['duplicate paths',[['a.c','x'],['a.c','y']]],['binary-only',[['a.bin',Buffer.from([0,255])]]],['empty archive',[]],['too much text',[['a.c','a'.repeat(1024*1024+1)]]],['too many entries',Array.from({length:3001},(_,i)=>[`${i}.txt`,'x'])]]) {
  test(`rejects ZIP with ${label}`, async t => {
    const file = await fixture(t,zip(entries));
    await assert.rejects(readProject(file), SubmissionError);
  });
}
test('rejects corrupt ZIP', async t => {
  const file = await fixture(t,'not a zip');
  await assert.rejects(readProject(file), SubmissionError);
});
