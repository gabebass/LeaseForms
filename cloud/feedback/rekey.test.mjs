import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { importR107 } from "./import-r107.mjs";
import { migrate } from "./migrate.mjs";
import { rekey } from "./rekey.mjs";
import { clauseResponse } from "./clauses.mjs";

test("clause rekey preserves approvals, publications, drafts and feedback atomically", async t => {
  const db = new PGlite();
  t.after(() => db.close());
  await migrate(db);
  await importR107(db);
  await db.exec(readFileSync(new URL("./schema.sql", import.meta.url), "utf8"));
  const old = "r107.preamble.p0001", id = old + "@source-1";
  const owner = "00000000-0000-0000-0000-000000000001";
  await db.query("INSERT INTO standard_accounts VALUES ($1,'sample','Sample','unused')",[owner]);
  await db.query("INSERT INTO standard_feedback (id,version,kind,body,author,author_id) VALUES ($1,$2,'comment','Example feedback','sample','test')",[owner,id]);
  await db.query("INSERT INTO standard_clause_drafts (variant,base_id,base_hash,wording,revision,editor) VALUES ($1,$2,'hash','draft',$3,$3)",[old,id,owner]);
  await db.query("INSERT INTO standard_clause_versions SELECT $1,library_path,5,family_id,wording,$2 FROM standard_clause_versions WHERE id=$3",
    [old+"@source-2",JSON.stringify({publishedRevision:"2026",parentVersionId:id,variantId:old}),id]);
  await db.query("INSERT INTO standard_clause_publications (base_id,version_id,revision,approver) VALUES ($1,$2,$3,$3)",[id,old+"@source-2",owner]);
  const before = await clauseResponse(db,"/catalog");
  await rekey(db,true);
  assert.deepEqual(await clauseResponse(db,"/catalog"),before);
  await rekey(db);
  assert.equal(await rekey(db),false);
  const one = async sql => (await db.query(sql)).rows[0];
  assert.equal((await one("SELECT version FROM standard_feedback")).version,"leaseforms.preamble@1");
  assert.deepEqual(await one("SELECT variant,base_id FROM standard_clause_drafts"),{variant:"leaseforms.preamble",base_id:"leaseforms.preamble@1"});
  assert.deepEqual(await one("SELECT version_id,base_id FROM standard_clause_publications"),{version_id:"leaseforms.preamble@2",base_id:"leaseforms.preamble@1"});
  const after = await clauseResponse(db,"/catalog");
  assert.ok(after.every(g => g.versions.every(v => v.id.startsWith("leaseforms."))));
  assert.equal(after.find(g=>g.slug==="leaseforms-preamble").versions[1].assemblyRoot,"leaseforms.preamble@1");
});
