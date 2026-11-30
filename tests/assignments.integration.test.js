import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs/promises';
import { httpServer } from '../server/index.js';

let base;
const lecturer = {'x-user-role':'Lecturer'};
const student = {'x-user-role':'Student'};
const root = new URL('../server/data/assignments/',import.meta.url);
before(async () => {
  await new Promise((resolve,reject)=>{httpServer.once('error',reject);httpServer.listen(0,'127.0.0.1',resolve);});
  base = `http://127.0.0.1:${httpServer.address().port}`;
});
after(async()=>{await new Promise(resolve=>httpServer.close(resolve));});
function room(t) {
  const code = `T-${randomUUID().slice(0,18).toUpperCase()}`;
  const directory = new URL(`${code}/`,root);
  t.after(()=>fs.rm(directory,{recursive:true,force:true}));
  return {url:`${base}/api/lectures/${code}/assignments`,directory};
}
function create(url,id='ex1',headers=lecturer) {
  return fetch(url,{method:'POST',headers:{...headers,'content-type':'application/json'},body:JSON.stringify({id,title:'Test assignment',instructions:'Write code'})});
}
function remove(url,headers=lecturer) {return fetch(url,{method:'DELETE',headers});}

test('lecturer creates, lists and deletes assignment with notes and saved review fixtures',async t=>{
  const {url,directory}=room(t);
  assert.equal((await create(url)).status,201);
  assert.equal((await create(url)).status,409);
  assert.equal((await (await fetch(url)).json()).assignments[0].id,'ex1');
  assert.equal((await fetch(`${url}/ex1/notes`,{headers:lecturer})).status,200);
  const reviewDir=new URL('ex1/submissions/test-student/',directory);
  await fs.mkdir(reviewDir,{recursive:true});
  await fs.writeFile(new URL('review.json',reviewDir),'{}');
  const response=await remove(`${url}/ex1`);
  assert.equal(response.status,200);
  assert.deepEqual(await response.json(),{ok:true});
  assert.deepEqual((await (await fetch(url)).json()).assignments,[]);
  await assert.rejects(fs.stat(new URL('ex1/',directory)),{code:'ENOENT'});
  assert.equal((await fetch(`${url}/ex1/notes`,{headers:lecturer})).status,404);
  assert.equal((await remove(`${url}/ex1`)).status,404);
});
test('students and requests without role cannot create or delete assignments',async t=>{
  const {url}=room(t);
  assert.equal((await create(url,'ex1',student)).status,403);
  assert.equal((await create(url)).status,201);
  for(const headers of [student,{}]) assert.equal((await remove(`${url}/ex1`,headers)).status,403);
  assert.equal((await (await fetch(url)).json()).assignments.length,1);
});
test('deletion rejects invalid IDs and lecture codes',async t=>{
  const {url}=room(t);
  assert.equal((await remove(`${url}/INVALID!`)).status,400);
  assert.equal((await remove(`${base}/api/lectures/%20/assignments/ex1`)).status,400);
});
test('deleting assignment in one lecture leaves same ID in another lecture intact',async t=>{
  const a=room(t),b=room(t);
  assert.equal((await create(a.url)).status,201);
  assert.equal((await create(b.url)).status,201);
  assert.equal((await remove(`${a.url}/ex1`)).status,200);
  assert.equal((await (await fetch(b.url)).json()).assignments[0].id,'ex1');
});
