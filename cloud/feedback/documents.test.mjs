import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {createHash,randomUUID} from "node:crypto";
import {PGlite} from "@electric-sql/pglite";
import {migrate} from "./migrate.mjs";
import {leases} from "./leases.mjs";
import {createServer} from "node:http";
import {cloudStorage,documentPart} from "./documents.mjs";

test("originals require the right lease and owner, complete in order and preserve exact bytes",async t=>{
  const db=new PGlite();
  t.after(()=>db.close());
  await migrate(db);
  await db.exec(readFileSync(new URL("./schema.sql",import.meta.url),"utf8"));
  const owner="account:owner",other="account:other";
  const create=async()=> (await leases(db,{operation:"create",owner,title:"Test"},async()=>({}))).data.id;
  const id=await create(),another=await create();
  const open=async()=> (await leases(db,{owner,id,operation:"open"})).data;
  const {revision}=await open();
  const objects=new Map();
  const storage={
    async start(key){objects.set(key,Buffer.alloc(0));return "private-session";},
    async write(session,key,pos,size,bytes){
      assert.equal(session,"private-session");
      assert.equal(pos,objects.get(key).length);
      objects.set(key,Buffer.concat([objects.get(key),bytes]));
      return pos+bytes.length===size?"67":null;
    },
    async read(key,gen,pos,n){assert.equal(gen,"67");return objects.get(key).subarray(pos,pos+n);}
  };
  const body=Buffer.alloc(5000000,32);body.write("%PDF-1.7");
  const part=524288;
  const put={id,owner,revision,name:"Agreement.pdf",operation:"upload",offset:0,
    size:body.length,sha256:createHash("sha256").update(body).digest("hex"),bytes:body.subarray(0,part).toString("base64")};
  const request=q=>documentPart(db,q,storage);
  for(const [change,status] of [[{owner:other},404],[{revision:randomUUID()},409],[{size:5000001},400],[{name:"bad.exe"},400],[{name:"bad.docx"},400]])
    assert.equal((await request({...put,...change})).status,status);
  assert.equal(objects.size,0);
  const {data:{documentId}}=await request(put);
  const get={id,owner,operation:"download",documentId,offset:0};
  assert.equal((await request(get)).status,404);
  assert.deepEqual((await open()).originals,[]);
  assert.equal((await request({...put,documentId,offset:2*part})).status,409);
  let original;
  for(let offset=part;offset<body.length;offset+=part){
    const result=await request({...put,documentId,offset,bytes:body.subarray(offset,offset+part).toString("base64")});
    assert.equal(result.status,200);
    original=result.data.original;
  }
  assert.equal(original.id,documentId);
  assert.equal((await request({...get,id:another})).status,404);
  assert.equal((await request({...get,owner:other})).status,404);
  assert.equal((await request(put)).data.original.id,documentId);
  assert.equal(objects.size,1);
  const saved=await open();
  assert.equal(saved.revision,revision);
  assert.equal(saved.originals[0].id,documentId);
  assert.ok(!JSON.stringify(saved).includes("private-session"));
  const pieces=[];
  for(let offset=0;offset<body.length;offset+=part){
    const {data}=await request({...get,offset});
    pieces.push(Buffer.from(data.bytes,"base64"));
  }
  assert.deepEqual(Buffer.concat(pieces),body);
});

test("GCS 308 Resume Incomplete is acknowledged without following redirects",async t=>{
  const server=createServer((req,res)=>{
    req.resume();
    res.writeHead(308,{Range:"bytes=0-524287"});
    res.end();
  });
  await new Promise(resolve=>server.listen(0,"127.0.0.1",resolve));
  const native=global.fetch;
  t.after(()=>{global.fetch=native;server.close();});
  global.fetch=(_,init)=>native("http://127.0.0.1:"+server.address().port,init);
  const url="https://storage.googleapis.com/test";
  assert.equal(await cloudStorage.write(url,"file",0,600000,Buffer.alloc(524288)),null);
  await assert.rejects(cloudStorage.write(url,"file",0,600000,Buffer.alloc(256)),"Incorrect range");
});
