import {ruleSnapshot} from "./rules.mjs";
import {publicTemplates} from "./templates.mjs";
import { createServer } from "node:http";
import { randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { readFile } from "node:fs/promises";
import { promisify } from "node:util";
import pg from "pg";
import {checkDue} from "./pricing.mjs";
import {recordRead} from "./ai-admin.mjs";
import { leases } from "./leases.mjs";
import { interviewSnapshot } from "./interview.mjs";
import { administer, editorSession } from "./admin.mjs";
import { clauseResponse } from "./clauses.mjs";

const pool = new pg.Pool({
  password: process.env.PGPASSWORD?.trim(),
  max: 4, connectionTimeoutMillis: 5000, statement_timeout: 6000,
});
pool.on("error", () => console.error("Idle PostgreSQL connection closed"));
import {deployLibrary} from "./deploy-library.mjs";
import {synchronization,schemaKey} from "./synchronization.mjs";
import {seedDecisions} from "./decisions.mjs";
const schema = await readFile(new URL("./schema.sql", import.meta.url), "utf-8");
const derive = promisify(scrypt);
const placeholder = randomBytes(32).toString("hex") + ":" + randomBytes(64).toString("hex");
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const fields = 'id, version, kind, body, author, status, created_at AS "createdAt"';
let initialized;

function json(response, status, value) {
  response.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store" });
  response.end(JSON.stringify(value));
}

async function readJson(request, limit = 24000) {
  let length = 0;
  const chunks = [];
  for await (const chunk of request) {
    length += chunk.length;
    if (length > limit) return null;
    chunks.push(chunk);
  }
  try {
    const value = JSON.parse(Buffer.concat(chunks).toString("utf8"));
    return value && typeof value === "object" && !Array.isArray(value) ? value : null;
  } catch {
    return null;
  }
}

function valid(value, min, max) {
  return typeof value === "string" && value.length >= min && value.length <= max;
}

async function allow(key, max, minutes) {
  const { rows } = await pool.query(
    "INSERT INTO standard_feedback_actions VALUES ($1, now(), 1) " +
    "ON CONFLICT (action_key) DO UPDATE SET " +
    "count = CASE WHEN standard_feedback_actions.window_start <= now() - make_interval(mins => $2) " +
    "THEN 1 ELSE standard_feedback_actions.count + 1 END, " +
    "window_start = CASE WHEN standard_feedback_actions.window_start <= now() - make_interval(mins => $2) " +
    "THEN now() ELSE standard_feedback_actions.window_start END RETURNING count", [key, minutes],
  );
  return rows[0].count <= max;
}

async function credentials(body, register, response) {
  const { username, password, displayName } = body;
  if (typeof username !== "string" || !/^[a-z0-9_]{3,24}$/.test(username) || !valid(password, 12, 128)) {
    return json(response, 400, { error: "Invalid account details" });
  }
  if (!await allow((register ? "register:" : "login:") + username, register ? 5 : 20, 15)) {
    return json(response, 429, { error: "Try again later" });
  }
  if (register) {
    if (!valid(displayName?.trim?.(), 2, 60)) return json(response, 400, { error: "Invalid display name" });
    const salt = randomBytes(32).toString("hex");
    const hash = await derive(password, salt, 64);
    const result = await pool.query(
      "INSERT INTO standard_accounts (id, username, display_name, password_hash) VALUES ($1, $2, $3, $4) " +
      "ON CONFLICT (username) DO NOTHING RETURNING id",
      [randomUUID(), username, displayName.trim(), salt + ":" + hash.toString("hex")],
    );
    return result.rows.length ? json(response, 201, { created: true })
      : json(response, 409, { error: "That username is already in use" });
  }
  const { rows } = await pool.query(
    'SELECT id, display_name AS name, password_hash, moderator FROM standard_accounts WHERE username = $1', [username],
  );
  const row = rows[0];
  const [salt, hash] = (row?.password_hash ?? placeholder).split(":");
  const value = await derive(password, salt, 64);
  if (!timingSafeEqual(value, Buffer.from(hash, "hex")) || !row) {
    return json(response, 401, { error: "Invalid credentials" });
  }
  return json(response, 200, { id: "account:" + row.id, name: row.name, moderator: row.moderator, editorGrant: await editorSession(pool, row.id) });
}

async function feedback(request, response, url) {
  if (request.method === "GET") {
    const version = url.searchParams.get("version");
    if (!valid(version, 1, 160)) return json(response, 400, { error: "Invalid version" });
    const { rows } = await pool.query(
      'SELECT ' + fields + ' FROM standard_feedback WHERE version = $1 ' +
      "AND (status = 'published' OR $3 OR (status = 'pending' AND author_id = $2)) " +
      "ORDER BY created_at DESC, id LIMIT 100",
      [version, url.searchParams.get("viewer"), url.searchParams.get("moderator") === "true"],
    );
    return json(response, 200, rows);
  }
  const body = await readJson(request);
  if (request.method === "POST" && body) {
    const { version, kind, author, authorId } = body;
    if (valid(version, 1, 160) && ["comment", "question", "revision-request"].includes(kind)
      && valid(body.body, 10, 4000) && valid(author, 1, 80) && valid(authorId, 1, 160)) {
      if (!await allow("feedback:" + authorId, 12, 15)) return json(response, 429, { error: "Try again later" });
      const { rows } = await pool.query(
        "INSERT INTO standard_feedback (id, version, kind, body, author, author_id) " +
        "VALUES ($1, $2, $3, $4, $5, $6) RETURNING " + fields,
        [randomUUID(), version, kind, body.body, author, authorId],
      );
      return json(response, 201, rows[0]);
    }
  }
  if (request.method === "PATCH" && body) {
    const { id, status, moderatorId } = body;
    if (typeof id === "string" && uuid.test(id) && ["published", "hidden"].includes(status) && valid(moderatorId, 1, 160)) {
      const { rowCount } = await pool.query(
        "UPDATE standard_feedback SET status = $2, moderated_by = $3, moderated_at = now() WHERE id = $1",
        [id, status, moderatorId],
      );
      return rowCount ? json(response, 200, { updated: true }) : json(response, 404, { error: "Unknown entry" });
    }
  }
  return json(response, 400, { error: "Invalid feedback request" });
}

async function initialize() {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    if(process.env.LEASEFORMS_DEPLOYMENT){
      await client.query("SET LOCAL lock_timeout='10s'");
      await client.query("SET LOCAL statement_timeout='30s'");
      await deployLibrary(client);
    }else{
      await client.query("SELECT pg_advisory_xact_lock(721647)");
      await client.query(schema);
      await seedDecisions(client);
      await client.query("INSERT INTO standard_clause_migrations(name) VALUES ($1) ON CONFLICT DO NOTHING",[schemaKey]);
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

// A staged production revision cannot become ready before its SQL checks pass.
if(process.env.LEASEFORMS_DEPLOYMENT){
  initialized=initialize();
  await initialized;
}
createServer(async (request, response) => {
  const url = new URL(request.url, "http://localhost");
  if (url.pathname === "/health" && request.method === "GET") return json(response, 200, { ready: true });
  try {
    if (request.method === "GET" && url.pathname === "/deployment") {
      initialized ??= initialize().catch(error=>{initialized=undefined;throw error;});
      await initialized;
      const {verified,commit,revision,releases}=await synchronization(pool);
      return json(response,verified?200:503,{verified,commit,revision,files:releases.filter(r=>r.sql).length,
        verifiedFiles:releases.filter(r=>r.sql&&r.status==="Verified").length});
    }
    if (request.method === "GET" && url.pathname === "/interview") {
      initialized ??= initialize().catch((error) => { initialized = undefined; throw error; });
      await initialized;
      const client = await pool.connect();
      try { return json(response, 200, await interviewSnapshot(client)); }
      finally { client.release(); }
    }
    if (request.method === "GET" && ["/clauses", "/catalog"].includes(url.pathname)) {
      const catalog=await clauseResponse(pool,url.pathname);
      if(url.pathname==="/catalog"&&request.headers["x-leaseforms-meter"]!==undefined){
        initialized ??= initialize().catch((error)=>{initialized=undefined;throw error;});
        await initialized;
        if(!await recordRead(pool,request.headers["x-leaseforms-meter"],request.headers["x-leaseforms-event"]))
          return json(response,403,{error:"MCP plan unavailable"});
      }
      return json(response,200,catalog);
    }
    initialized ??= initialize().catch((error) => { initialized = undefined; throw error; });
    await initialized;
    if (url.pathname==="/rules" && request.method==="GET") return json(response,200,await ruleSnapshot(pool));
    if (url.pathname==="/templates"&&request.method==="GET")return json(response,200,await publicTemplates(pool));
    if (url.pathname === "/leases" && request.method === "POST") {
      const body = await readJson(request, 1000000);
      if (!body) return json(response,400,{error:"Invalid lease request"});
      const client = await pool.connect();
      try {
        if(body.operation==="reserveAI"&&body.task)await checkDue(client);
        const result = await leases(client,body);
        return json(response,result.status,result.data);
      } finally { client.release(); }
    }
    if (url.pathname === "/clause-admin" && request.method === "POST") {
      const body = await readJson(request, 700000);
      if (!body) return json(response, 400, { error: "Invalid request" });
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const result = await administer(client, body);
        await client.query(result.status === 200 ? "COMMIT" : "ROLLBACK");
        return json(response, result.status, result.data);
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally { client.release(); }
    }
    if (url.pathname === "/feedback") return await feedback(request, response, url);
    if (request.method === "POST" && ["/accounts", "/sessions"].includes(url.pathname)) {
      const body = await readJson(request);
      if (!body) return json(response, 400, { error: "Invalid account request" });
      return await credentials(body, url.pathname === "/accounts", response);
    }
    return json(response, 404, { error: "Unknown route" });
  } catch (error) {
    console.error("Feedback service request failed", error.code ?? error.name);
    if (!response.headersSent) json(response, 503, { error: "Service unavailable" });
  }
}).listen(Number(process.env.PORT ?? 8080), "0.0.0.0");
