import test from "node:test";
import assert from "node:assert/strict";
import { build } from "esbuild";
import { fileURLToPath } from "node:url";

type Row = Record<string, unknown>;
type SendInput = { to: string; subject: string; html: string; headers?: Record<string, string>; idempotencyKey?: string };
type TestEnv = { db: FakeDb; authorized: boolean; lookup?: () => Promise<{ data?: { message_id?: string }; error?: { name: string } }>; send: (input: SendInput) => Promise<{ id: string; resendId: string }> };

const source: Row = {
  id: "source-001",
  to_address: "fixture@example.net",
  subject: "Marine engine quotation",
  created_at: "2026-10-01T00:00:00Z",
  resend_id: "resend-original",
  message_id: "<original-001@example.net>",
  delivery_status: "delivered",
};

class FakeDb {
  drafts = new Map<string, Row>();
  sent: Row[] = [];
  eligible = true;
  sources: Row[] = [{ ...source }];
  ineligibleIds = new Set<string>();
  eligibilityReads = 0;

  async query(sql: string, values: unknown[] = []): Promise<Row[]> {
    if (/UPDATE email_followup_drafts[\s\S]*INTERVAL '15 minutes'/.test(sql)) return [];
    if (sql.includes("WITH eligible AS MATERIALIZED")) {
      this.eligibilityReads++;
      const eligible = this.eligible ? this.sources.filter(s => !this.ineligibleIds.has(String(s.id))) : [];
      const offset = Number(values[0] ?? 0);
      const page = eligible.slice(offset, offset + 100);
      return page.length ? page.map(s => ({...s, candidate_total:eligible.length})) : [{id:null,candidate_total:eligible.length}];
    }
    if (sql.includes("COUNT(*) AS total")) return [{ total: this.eligible ? this.sources.length : 0 }];
    if (sql.includes("FROM sent_emails s") && sql.includes("s.delivery_status")) {
      this.eligibilityReads++;
      if (!this.eligible) return [];
      if (sql.includes("s.id = ANY($1::text[])")) {
        const ids = new Set(values[0] as string[]);
        return this.sources.filter(s => ids.has(String(s.id)) && !this.ineligibleIds.has(String(s.id))).map(s => ({...s}));
      }
      const id = sql.includes("s.id = $1") ? String(values[0]) : "";
      return this.sources.filter((s) => (!id || s.id === id) && !this.ineligibleIds.has(String(s.id))).map((s) => ({ ...s }));
    }
    if (sql.includes("FROM email_followup_drafts f JOIN sent_emails s")) {
      return [...this.drafts.values()].filter((d) => ["draft","approved","sending","uncertain"].includes(String(d.status)));
    }
    if (sql.includes("SELECT id, source_sent_id, subject, body, status FROM email_followup_drafts")) {
      const d = this.drafts.get(String(values[0]));
      return d ? [d] : [];
    }
    if (sql.includes("SELECT id, source_sent_id, status FROM email_followup_drafts")) {
      const d = this.drafts.get(String(values[0]));
      return d ? [d] : [];
    }
    if (sql.includes("SELECT id, to_address, subject FROM sent_emails WHERE id = $1")) {
      const s = this.sources.find((item) => item.id === values[0]);
      return s ? [s] : [];
    }
    if (sql.includes("SET status = 'cancelled', send_error = 'dismissed_by_admin'") && sql.includes("WHERE id = $1")) {
      const d = this.drafts.get(String(values[0]));
      if (!d || !["draft","approved","uncertain"].includes(String(d.status))) return [];
      d.status = "cancelled";
      d.send_error = "dismissed_by_admin";
      return [{ id: d.id }];
    }
    if (sql.includes("SET status = 'cancelled', send_error = 'dismissed_by_admin'") && sql.includes("WHERE source_sent_id = $1")) {
      for (const d of this.drafts.values()) {
        if (d.source_sent_id === values[0] && ["draft","approved","uncertain"].includes(String(d.status))) {
          d.status = "cancelled";
          d.send_error = "dismissed_by_admin";
        }
      }
      return [];
    }
    if (sql.includes("INSERT INTO email_followup_drafts") && sql.includes("'dismissed_by_admin'")) {
      const [id, sourceSentId, recipient, subject] = values;
      const d = { id, source_sent_id: sourceSentId, recipient, subject, body: "", status: "cancelled", resend_id: "", send_error: "dismissed_by_admin", delivery_mode: "unreviewed" };
      this.drafts.set(String(id), d);
      return [d];
    }
    if (sql.includes("SET subject = $2, body = $3, status = 'approved', delivery_mode = $4")) {
      const d = this.drafts.get(String(values[0]));
      if (!d || !["draft","approved"].includes(String(d.status))) return [];
      d.subject = values[1];
      d.body = values[2];
      d.status = "approved";
      d.delivery_mode = values[3];
      d.send_error = "";
      return [{ id: d.id, status: d.status }];
    }
    if (sql.includes("UPDATE sent_emails SET message_id")) {
      const s = this.sources.find(item => item.id === values[0]);
      if (s && !s.message_id) s.message_id = values[1];
      return [];
    }
    if (sql.includes("INSERT INTO email_followup_drafts")) {
      const [id, sourceSentId, recipient, subject, body] = values;
      if ([...this.drafts.values()].some((d) => d.source_sent_id === sourceSentId && ["draft","approved","sending","uncertain"].includes(String(d.status)))) return [];
      const d = { id, source_sent_id:sourceSentId, recipient, subject, body, status: "draft", resend_id: "", delivery_mode: "unreviewed" };
      this.drafts.set(String(id), d);
      return [d];
    }
    if (sql.includes("SET subject = $2, body = $3")) {
      const d = this.drafts.get(String(values[0]));
      if (!d || !["draft","approved"].includes(String(d.status))) return [];
      const changed = d.subject !== values[1] || d.body !== values[2];
      d.subject = values[1]; d.body = values[2];
      d.status = values[3] === "approved" ? "approved" : changed ? "draft" : d.status;
      d.delivery_mode = values[3] === "approved" ? values[4] : changed ? "unreviewed" : d.delivery_mode;
      return [{ id:d.id, status:d.status }];
    }
    if (sql.includes("SET send_error = $2")) {
      const d = this.drafts.get(String(values[0]));
      if (d && ["draft","approved"].includes(String(d.status))) d.send_error = values[1];
      return [];
    }
    if (sql.includes("SET status = 'sending'")) {
      const d = this.drafts.get(String(values[0]));
      if (!d || d.status !== "approved" || d.delivery_mode !== values[1]) return [];
      d.status = "sending";
      return [{ ...d }];
    }
    if (sql.includes("SET status = 'replied'")) {
      const d = this.drafts.get(String(values[0]));
      if (d && ["draft","approved","sending"].includes(String(d.status))) d.status = "replied";
      return [];
    }
    if (sql.includes("SET status = 'cancelled'")) {
      const d = this.drafts.get(String(values[0]));
      if (!d || !["draft","approved"].includes(String(d.status))) return [];
      d.status = "cancelled"; return [{ id:d.id }];
    }
    if (sql.includes("SET resend_id = $2")) {
      const d = this.drafts.get(String(values[0])); if (d) d.resend_id = values[1]; return [];
    }
    if (sql.includes("INSERT INTO sent_emails")) {
      this.sent.push({ id:values[0], recipient:values[1], provider_id:values[5], parent_id:values[6], draft_id:values[7] });
      return [];
    }
    if (sql.includes("SET status = 'sent'")) {
      const d = this.drafts.get(String(values[0])); if (d?.status === "sending") d.status="sent"; return [];
    }
    if (sql.includes("SET status = 'uncertain'")) {
      const d = this.drafts.get(String(values[0])); if(d?.status === "sending"){d.status="uncertain"; d.send_error=values[1];} return [];
    }
    if (sql.includes("SET status = 'approved', send_error = $2")) {
      const d = this.drafts.get(String(values[0]));
      if (d?.status === "sending" && !d.resend_id) { d.status = "approved"; d.send_error = values[1]; }
      return [];
    }
    throw new Error(`Unexpected DB query: ${sql.slice(0,110)}`);
  }
}

async function handlers(): Promise<{
  GET: (context: Row) => Promise<Response>;
  PATCH: (context: Row) => Promise<Response>;
  POST: (context: Row) => Promise<Response>;
}> {
  const path = fileURLToPath(new URL("../src/pages/api/admin/emails/followups.ts", import.meta.url));
  const fragments: Record<string, string> = {
    api: "export async function requireAdminRequest(){return globalThis.__fuE2E.authorized ? globalThis.__fuE2E : null}",
    db: "export async function ensureSchema(){}; export function getDb(){return globalThis.__fuE2E.db}",
    "email-service": "export async function sendEmail(_env,input){return globalThis.__fuE2E.send(input)}; export function getResendClient(){return {emails:{get:async()=>globalThis.__fuE2E.lookup ? globalThis.__fuE2E.lookup() : ({data:{message_id:'<original-001@example.net>'}})}}}",
    "email-content": "export function plainTextEmailToHtml(s){return '<p>'+s.replace(/\\n/g,'<br>')+'</p>'}",
    "email-signature": "export async function getEmailSignatureSettings(){return {}}; export function renderEmailSignatureHtml(){return ''}; export function appendEmailSignature(html){return html}",
  };
  const bundle = await build({
    entryPoints: [path], bundle: true, format: "esm", platform: "neutral", write: false,
    plugins: [{
      name: "isolated-provider-and-db",
      setup(ctx) {
        ctx.onResolve({ filter: /\/(api|db|email-service|email-content|email-signature)$/ }, (args) => {
          const key = args.path.split("/").at(-1) ?? "";
          return fragments[key] ? { path: key, namespace:"e2e-fake" } : undefined;
        });
        ctx.onLoad({ filter: /.*/, namespace:"e2e-fake" }, (args) => ({contents:fragments[args.path], loader:"js"}));
      }
    }]
  });
  const url = `data:text/javascript;base64,${Buffer.from(bundle.outputFiles[0].text).toString("base64")}`;
  return import(url) as Promise<{ GET:(context:Row)=>Promise<Response>; PATCH:(context:Row)=>Promise<Response>; POST:(context:Row)=>Promise<Response> }>;
}

function context(method:string, body?:Row):Row {
  const url=new URL("https://fixture.test/api/admin/emails/followups");
  return { url, request:new Request(url,{method,headers:body?{"Content-Type":"application/json"}:undefined,body:body?JSON.stringify(body):undefined}) };
}
async function json(response:Response):Promise<Row> {
  return await response.json() as Row;
}
function setup():TestEnv {
  const db = new FakeDb();
  const sent: SendInput[] = [];
  const env: TestEnv = {db,authorized:true,send:async (input) => {
    sent.push(input);
    return { id:`stored-${sent.length}`, resendId:`resend-followup-${sent.length}` };
  }};
  (env as TestEnv & { sentInputs: SendInput[] }).sentInputs=sent;
  (globalThis as typeof globalThis & {__fuE2E:TestEnv}).__fuE2E = env;
  return env;
}
function inputs(env:TestEnv):SendInput[] {
  return (env as TestEnv & {sentInputs:SendInput[]}).sentInputs;
}

test("workspace list uses server-side filtering, global counts and bounded pages without returning raw wire IDs", async () => {
  const route = await handlers();
  const env = setup();
  const queries: {sql:string;params:unknown[]}[] = [];
  const original = env.db.query.bind(env.db);
  env.db.query = async (sql, params = []) => {
    if (sql.includes("WITH filtered AS MATERIALIZED")) {
      queries.push({sql,params});
      return [{id:"fixture",recipient:"qa@example.invalid",status:"draft",original_message_id:"<wire@example.invalid>",total:136}];
    }
    if (sql.includes("AS issues") && sql.includes("AS drafts")) {
      queries.push({sql,params});
      return [{due:12,drafts:136,approved:2,sent:4,issues:3}];
    }
    return original(sql,params);
  };
  const ctx = context("GET");
  ctx.url = new URL("https://fixture.test/api/admin/emails/followups?tab=drafts&page=3&q=quotation&sort=newest");
  const res = await route.GET(ctx);
  assert.equal(res.status,200);
  assert.equal(res.headers.get("Cache-Control"),"private, no-store");
  const result = await json(res);
  assert.equal(result.total,136);
  assert.equal(result.totalPages,6);
  assert.equal(result.page,3);
  assert.equal((result.counts as Row).due,12);
  assert.equal((result.rows as Row[])[0].thread_verified,true);
  assert.equal("original_message_id" in (result.rows as Row[])[0],false);
  assert.deepEqual(queries[0].params,["quotation",7,50]);
  assert.match(queries[0].sql,/LIMIT 25 OFFSET \$3/);
  assert.match(queries[0].sql,/f\.status='draft'/);
  assert.match(queries[0].sql,/ORDER BY sort_at DESC, id DESC/);
  for (const tab of ["due","approved","sent","issues"]) {
    ctx.url = new URL("https://fixture.test/api/admin/emails/followups?tab="+tab+"&days=30");
    const result = await route.GET(ctx);
    assert.equal(result.status,200);
  }
});

test("functional follow-up: create, edit, approve, unchanged save, explicit send, retry blocked", async () => {
  const route = await handlers();
  const env = setup();
  const due = await json(await route.GET(context("GET")));
  assert.equal(due.candidateCount, 1);
  assert.equal(env.db.eligibilityReads, 1);
  const created = await json(await route.POST(context("POST",{action:"create",ids:["source-001"]})));
  assert.equal((created.results as Row[])[0].ok, true);
  const draftId=String([...env.db.drafts.keys()][0]);
  const updated = await json(await route.PATCH(context("PATCH",{action:"save",id:draftId,subject:"Re: Marine engine quotation",body:"Hello, checking back."})));
  assert.equal((updated.draft as Row).status,"draft");
  const approved = await json(await route.PATCH(context("PATCH",{action:"approve",id:draftId,subject:"Re: Marine engine quotation",body:"Hello, checking back."})));
  assert.equal((approved.draft as Row).status,"approved");
  // Saving the same content must never silently remove approval.
  const unchanged = await json(await route.PATCH(context("PATCH",{action:"save",id:draftId,subject:"Re: Marine engine quotation",body:"Hello, checking back."})));
  assert.equal((unchanged.draft as Row).status,"approved");
  assert.equal(inputs(env).length,0);
  const response=await json(await route.POST(context("POST",{action:"send",ids:[draftId]})));
  assert.equal((response.results as Row[])[0].ok,true);
  assert.equal(env.db.drafts.get(draftId)?.status,"sent");
  assert.equal(inputs(env).length,1);
  assert.equal(inputs(env)[0].to,"fixture@example.net");
  assert.equal(inputs(env)[0].headers?.["In-Reply-To"],"<original-001@example.net>");
  assert.equal(inputs(env)[0].idempotencyKey,`followup/${draftId}`);
  assert.equal(env.db.sent.length,1);
  assert.equal(env.db.sent[0].parent_id,"source-001");
  const repeat=await json(await route.POST(context("POST",{action:"send",ids:[draftId]})));
  assert.equal((repeat.results as Row[])[0].ok,false);
  assert.equal(inputs(env).length,1);
});

test("legacy follow-up drafts survive missing Message-ID; only verified thread may send", async () => {
  const route = await handlers();
  const env = setup();
  env.db.sources[0].message_id = "";
  let lookups = 0;
  env.lookup = async () => { lookups++; return { error: { name: "not_found" } }; };
  const created = await json(await route.POST(context("POST", { action: "create", ids: ["source-001"] })));
  assert.equal((created.results as Row[])[0].ok, true);
  assert.equal(lookups, 0);
  const id = [...env.db.drafts.keys()][0];
  const detail = { action: "approve", id, subject: "Re: Marine engine quotation", body: "Checking back." };
  const unavailable = await route.PATCH(context("PATCH", detail));
  assert.equal(unavailable.status, 409);
  assert.match(String((await json(unavailable)).error), /expired retention/);
  assert.equal(env.db.drafts.get(id)?.status, "draft");
  const blocked = await json(await route.POST(context("POST", { action: "send", ids: [id] })));
  assert.equal((blocked.results as Row[])[0].ok, false);
  assert.equal(inputs(env).length, 0);
  env.lookup = async () => ({ data: {} });
  const missing = await route.PATCH(context("PATCH", detail));
  assert.equal(missing.status, 409);
  assert.match(String((await json(missing)).error), /lacks a valid Message-ID/);
  env.lookup = async () => ({ data: { message_id: "<recovered@example.net>" } });
  assert.equal((await route.PATCH(context("PATCH", detail))).status, 200);
  assert.equal(env.db.sources[0].message_id, "<recovered@example.net>");
  assert.equal(inputs(env).length, 0);
  const sent = await json(await route.POST(context("POST", { action: "send", ids: [id] })));
  assert.equal((sent.results as Row[])[0].ok, true);
  assert.equal(inputs(env)[0].headers?.["In-Reply-To"], "<recovered@example.net>");
  assert.equal(inputs(env)[0].headers?.References, "<recovered@example.net>");
});

test("standalone fallback requires explicit approval and send, preserves duplicate and reply guards", async () => {
  const route = await handlers();
  const env = setup();
  env.db.sources[0].message_id = "";
  env.lookup = async () => ({ error: { name: "not_found" } });
  await route.POST(context("POST", { action: "create", ids: ["source-001"] }));
  const id = [...env.db.drafts.keys()][0];
  const detail = { id, subject: "Marine engine quotation", body: "Checking back." };
  const send = async (action: string) => (await json(await route.POST(context("POST", { action, ids: [id] })))).results as Row[];
  assert.equal((await send("send_new"))[0].ok, false);
  env.lookup = async () => ({ error: { name: "rate_limit_exceeded" } });
  assert.equal((await route.PATCH(context("PATCH", { ...detail, action: "approve_new" }))).status, 409);
  env.lookup = async () => ({ error: { name: "restricted_api_key" } });
  assert.equal((await route.PATCH(context("PATCH", { ...detail, action: "approve_new" }))).status, 409);
  env.lookup = async () => ({ data: {} });
  assert.equal((await route.PATCH(context("PATCH", { ...detail, action: "approve_new" }))).status, 200);
  assert.equal(inputs(env).length, 0);
  assert.equal(env.db.drafts.get(id)?.delivery_mode, "new");
  assert.equal((await send("send"))[0].ok, false);
  assert.equal(inputs(env).length, 0);
  env.lookup = async () => ({ error: { name: "rate_limit_exceeded" } });
  assert.equal((await send("send_new"))[0].ok, false);
  env.lookup = async () => ({ error: { name: "not_found" } });
  assert.equal((await send("send_new"))[0].ok, true);
  assert.equal(inputs(env).length, 1);
  assert.equal(inputs(env)[0].headers, undefined);
  assert.equal(env.db.sent[0].parent_id, "");
  assert.equal(env.db.sent[0].draft_id, id);
  assert.equal((await send("send_new"))[0].ok, false);
  assert.equal(inputs(env).length, 1);
});

test("standalone fallback refuses recoverable original thread or newly received reply", async () => {
  const route = await handlers();
  const env = setup();
  const detail = { subject: "Marine engine quotation", body: "Checking back." };
  await route.POST(context("POST", { action: "create", ids: ["source-001"] }));
  const id = [...env.db.drafts.keys()][0];
  const approve = () => route.PATCH(context("PATCH", { ...detail, id, action: "approve_new" }));
  assert.equal((await approve()).status, 409);
  env.db.sources[0].message_id = "";
  env.lookup = async () => ({ error: { name: "not_found" } });
  assert.equal((await approve()).status, 200);
  env.lookup = async () => ({ data: { message_id: "<restored@example.net>" } });
  const recovered = await json(await route.POST(context("POST", { action: "send_new", ids: [id] })));
  assert.equal((recovered.results as Row[])[0].ok, false);
  assert.equal(inputs(env).length, 0);
  env.db.eligible = false;
  const replied = await json(await route.POST(context("POST", { action: "send_new", ids: [id] })));
  assert.equal((replied.results as Row[])[0].ok, false);
  assert.equal(env.db.drafts.get(id)?.status, "replied");
  assert.equal(inputs(env).length, 0);
});

test("functional follow-up: saving an edited approved message revokes approval", async () => {
  const route=await handlers(); const env=setup();
  await route.POST(context("POST",{action:"create",ids:["source-001"]}));
  const id=[...env.db.drafts.keys()][0];
  await route.PATCH(context("PATCH",{action:"approve",id,subject:"Re: Marine engine quotation",body:"Hello"}));
  const edited=await json(await route.PATCH(context("PATCH",{action:"save",id,subject:"Re: Marine engine quotation",body:"New text"})));
  assert.equal((edited.draft as Row).status,"draft");
  const attempt=await json(await route.POST(context("POST",{action:"send",ids:[id]})));
  assert.equal((attempt.results as Row[])[0].ok,false);
  assert.equal(inputs(env).length,0);
});

test("functional follow-up: reply before send stops delivery", async () => {
  const route=await handlers(); const env=setup();
  await route.POST(context("POST",{action:"create",ids:["source-001"]}));
  const id=[...env.db.drafts.keys()][0];
  await route.PATCH(context("PATCH",{action:"approve",id,subject:"Re: Marine engine quotation",body:"Hello"}));
  env.db.eligible=false;
  const result=await json(await route.POST(context("POST",{action:"send",ids:[id]})));
  assert.equal((result.results as Row[])[0].ok,false);
  assert.equal(env.db.drafts.get(id)?.status,"replied");
  assert.equal(inputs(env).length,0);
});

test("functional follow-up: pre-provider validation failure preserves approval and never sends", async () => {
  const route = await handlers(); const env = setup();
  await route.POST(context("POST", { action: "create", ids: ["source-001"] }));
  const id = [...env.db.drafts.keys()][0];
  await route.PATCH(context("PATCH", { action: "approve", id, subject: "Re: Marine engine quotation", body: "Hello" }));
  // Simulate a stale/invalid subject discovered only during final preflight.
  const draft = env.db.drafts.get(id)!;
  draft.subject = "Re: Unrelated topic";
  const result = await json(await route.POST(context("POST", { action: "send", ids: [id] })));
  assert.equal((result.results as Row[])[0].ok, false);
  assert.equal(inputs(env).length, 0);
  assert.equal(draft.status, "approved");
  assert.match(String(draft.send_error), /no longer matches/);
});

test("functional follow-up: ambiguous provider failure is uncertain and never auto-retried", async () => {
  const route=await handlers(); const env=setup();
  await route.POST(context("POST",{action:"create",ids:["source-001"]}));
  const id=[...env.db.drafts.keys()][0];
  await route.PATCH(context("PATCH",{action:"approve",id,subject:"Re: Marine engine quotation",body:"Hello"}));
  let calls=0; env.send=async()=>{calls++;throw new Error("Provider timed out after unknown acceptance");};
  const result=await json(await route.POST(context("POST",{action:"send",ids:[id]})));
  assert.equal((result.results as Row[])[0].ok,false);
  assert.equal(env.db.drafts.get(id)?.status,"uncertain");
  await route.POST(context("POST",{action:"send",ids:[id]}));
  assert.equal(calls,1);
});

test("explicit provider quota rejection preserves approvals and stops the remaining batch", async () => {
  const route = await handlers();
  const env = setup();
  env.db.sources = [source, {...source, id:"source-002", to_address:"second@example.net"}];
  await route.POST(context("POST",{action:"create",ids:["source-001","source-002"]}));
  const ids = [...env.db.drafts.keys()];
  for (const id of ids) {
    assert.equal((await route.PATCH(context("PATCH",{action:"approve",id,subject:"Re: Marine engine quotation",body:"Hello"}))).status,200);
  }
  let calls = 0;
  env.send = async () => {calls++; const error = new Error("Resend daily email quota exhausted."); error.name="ResendLimitRejected"; throw error;};
  const response = await json(await route.POST(context("POST",{action:"send",ids})));
  assert.equal(calls,1);
  assert.equal(env.db.sent.length,0);
  assert.ok((response.results as Row[]).every(r=>r.ok===false&&r.stop===true));
  assert.ok(ids.every(id=>env.db.drafts.get(id)?.status==="approved"));
  assert.match(String(env.db.drafts.get(ids[0])?.send_error),/daily email quota/);
  assert.equal(env.db.drafts.get(ids[1])?.send_error,undefined);
  env.send = async () => {calls++;return {id:"stored",resendId:"provider"};};
  assert.equal(((await json(await route.POST(context("POST",{action:"send",ids:[ids[0]]})))).results as Row[])[0].ok,true);
  assert.equal(calls,2);
});

test("functional follow-up: fifteen different clients send once each; sixteen rejected", async () => {
  const route = await handlers();
  const env = setup();
  env.db.sources = Array.from({ length: 16 }, (_, index) => ({
    ...source,
    id: `source-${index + 1}`,
    to_address: `fixture-${index + 1}@example.net`,
    message_id: `<original-${index + 1}@example.net>`,
  }));
  const sourceIds = env.db.sources.map((item) => String(item.id));
  const created = await json(await route.POST(context("POST",{ action:"create",ids:sourceIds })));
  assert.equal((created.results as Row[]).filter((item) => item.ok).length,16);
  assert.equal(env.db.eligibilityReads,4);
  const drafts = [...env.db.drafts.entries()];
  assert.equal(drafts.length,16);
  for (const [id] of drafts) {
    const res = await route.PATCH(context("PATCH",{
      action:"approve",id,subject:"Re: Marine engine quotation",body:"Checking back after seven days."
    }));
    assert.equal(res.status,200);
  }
  assert.equal(inputs(env).length,0);
  const draftIds = drafts.map(([id]) => id);
  const tooMany = await route.POST(context("POST",{action:"send",ids:draftIds}));
  assert.equal(tooMany.status,400);
  assert.equal(inputs(env).length,0);
  const sent = await json(await route.POST(context("POST",{action:"send",ids:draftIds.slice(0,15)})));
  assert.equal((sent.results as Row[]).filter((item) => item.ok).length,15);
  assert.equal(inputs(env).length,15);
  assert.equal(new Set(inputs(env).map((item) => item.to)).size,15);
  assert.equal(new Set(inputs(env).map((item) => item.idempotencyKey)).size,15);
  assert.equal(env.db.sent.length,15);
  assert.equal(env.db.drafts.get(draftIds[15])?.status,"approved");
  const last = await json(await route.POST(context("POST",{action:"send",ids:[draftIds[15]]})));
  assert.equal((last.results as Row[])[0].ok,true);
  assert.equal(inputs(env).length,16);
});

test("functional follow-up: two simultaneous send clicks claim one draft only once", async () => {
  const route=await handlers();const env=setup();
  await route.POST(context("POST",{action:"create",ids:["source-001"]}));
  const id=[...env.db.drafts.keys()][0];
  await route.PATCH(context("PATCH",{action:"approve",id,subject:"Re: Marine engine quotation",body:"Hello"}));
  const responses=await Promise.all([
    route.POST(context("POST",{action:"send",ids:[id]})),
    route.POST(context("POST",{action:"send",ids:[id]}))
  ]);
  const results=await Promise.all(responses.map(json));
  assert.equal(results.flatMap((item)=>item.results as Row[]).filter((item)=>item.ok).length,1);
  assert.equal(inputs(env).length,1);
});

test("SQL and JS subject normalization agree about reply prefixes and repeated whitespace", async () => {
  const { normalizeEmailSubject, normalizedEmailSubjectSql } =
    await import("../src/lib/server/email-thread.ts");
  assert.equal(normalizeEmailSubject("  Re: FWD: Marine  Engine  Quotation "), "marine engine quotation");
  assert.equal(normalizeEmailSubject("Marine Engine Quotation"), "marine engine quotation");
  const sql = normalizedEmailSubjectSql("s.subject");
  assert.match(sql, /regexp_replace\(regexp_replace\(s\.subject,/);
  assert.ok(sql.includes("'\\s+', ' ', 'g'"));
});

test("follow-up UI keeps reviewed selections, blocks silent loss of unsaved drafts", async () => {
  const page = await (await import("node:fs/promises")).readFile(
    new URL("../src/pages/admin/emails/followups.astro",import.meta.url),"utf8"
  );
  assert.match(page,/selected=new Set<string>\(\)/);
  assert.match(page,/renderSelection\(\)/);
  assert.match(page,/if\(dirty&&!await saveActive\(\)\)return/);
  assert.match(page,/if\(saving\)return/);
  assert.match(page,/review\.showModal\(\)/);
  assert.match(page,/Approve &amp; next/);
  assert.match(page,/send-confirm/);
});

test("functional follow-up: unauthenticated requests cannot read or send", async () => {
  const route=await handlers(); const env=setup();
  env.authorized=false;
  assert.equal((await route.GET(context("GET"))).status,401);
  assert.equal((await route.POST(context("POST",{action:"send",ids:["source-001"]}))).status,401);
  assert.equal((await route.PATCH(context("PATCH",{action:"approve",id:"draft-1",subject:"Re: Test",body:"Test"}))).status,401);
});

test("functional follow-up: bulk approve approves multiple drafts at once and supports new-email fallback", async () => {
  const route = await handlers();
  const env = setup();
  env.db.sources = [
    { ...source, id: "source-a", to_address: "a@example.net", subject: "Quote A", message_id: "<a@example.net>" },
    { ...source, id: "source-b", to_address: "b@example.net", subject: "Quote B", message_id: "" }
  ];
  env.lookup = async () => ({ error: { name: "not_found" } });
  await route.POST(context("POST", { action: "create", ids: ["source-a", "source-b"] }));
  const draftIds = [...env.db.drafts.keys()];
  assert.equal(draftIds.length, 2);

  const approved = await json(await route.POST(context("POST", { action: "approve", ids: draftIds, allowNewFallback: true })));
  assert.equal((approved.results as Row[]).filter((item) => item.ok).length, 2);
  const statuses = [...env.db.drafts.values()].map((d) => ({ source: d.source_sent_id, status: d.status, mode: d.delivery_mode }));
  assert.deepEqual(statuses, [
    { source: "source-a", status: "approved", mode: "reply" },
    { source: "source-b", status: "approved", mode: "new" }
  ]);
  assert.equal(inputs(env).length, 0);
});

test("functional follow-up: dismiss removes due and draft conversations from follow-ups", async () => {
  const route = await handlers();
  const env = setup();
  env.db.sources = [
    { ...source, id: "test-due-1", to_address: "mdtahin738@gmail.com", subject: "Mail testing" },
    { ...source, id: "test-draft-2", to_address: "tahin591@gmail.com", subject: "Hloooo" }
  ];
  await route.POST(context("POST", { action: "create", ids: ["test-draft-2"] }));
  const draftId = [...env.db.drafts.keys()][0];

  const dismissed = await json(await route.POST(context("POST", { action: "dismiss", ids: ["test-due-1", draftId] })));
  assert.equal((dismissed.results as Row[]).filter((item) => item.ok).length, 2);
  assert.equal(env.db.drafts.get(draftId)?.status, "cancelled");
  assert.equal(env.db.drafts.get(draftId)?.send_error, "dismissed_by_admin");
  assert.ok([...env.db.drafts.values()].some((d) => d.source_sent_id === "test-due-1" && d.status === "cancelled" && d.send_error === "dismissed_by_admin"));
});
