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

test('rejects encrypted ZIP entry', async t => {
  const data=zip([['main.c','int x;']]);
  data.writeUInt16LE(1,6);
  const central=data.indexOf(Buffer.from([0x50,0x4b,0x01,0x02]));
  data.writeUInt16LE(1,central+8);
  await assert.rejects(readProject(await fixture(t,data)),SubmissionError);
});
test('rejects declared expanded size above 100 MiB even for excluded entries',async t=>{
  const data=zip([['node_modules/huge.bin','x']]);
  const central=data.indexOf(Buffer.from([0x50,0x4b,0x01,0x02]));
  // Use deflate metadata so the stored-entry size equality check does not preempt the limit.
  data.writeUInt16LE(8,8);data.writeUInt16LE(8,central+10);
  data.writeUInt32LE(100*1024*1024+1,22);data.writeUInt32LE(100*1024*1024+1,central+24);
  await assert.rejects(readProject(await fixture(t,data)),/100 MB expanded size limit/);
});
test('accepts exactly 1 MiB of readable text',async t=>{
  const content='a'.repeat(1024*1024);
  assert.equal(JSON.parse(await readTextSubmission(await fixture(t,content),'main.c')).content.length,content.length);
});
test('rejects invalid UTF-8 rather than silently replacing bytes',async t=>{
  await assert.rejects(readTextSubmission(await fixture(t,Buffer.from([0xc3,0x28])),'main.c'),SubmissionError);
});
