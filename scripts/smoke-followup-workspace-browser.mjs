// Real Chromium UI interaction test using the actual component markup, CSS,
// and TypeScript compiled by esbuild. All network requests are intercepted.
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join, delimiter, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { transform } from "esbuild";
const bin=process.env.PATH.split(delimiter).find(p=>existsSync(join(p,"../playwright/index.mjs")));
assert.ok(bin,"Run through npm exec with playwright");
const {chromium}=await import(pathToFileURL(resolve(bin,"../playwright/index.mjs")));
const source=await readFile(new URL("../src/pages/admin/emails/followups.astro",import.meta.url),"utf8");
const markup=source.split('<AdminLayout title="Client Follow-ups" active="emails">')[1].split("</AdminLayout>")[0].replace(/\{\["Due","Drafts","Approved","Sent","Issues"\]\.map\(label => [^\n]+\)\}/,["Due","Drafts","Approved","Sent","Issues"].map(label=>'<button type="button" data-tab="'+label.toLowerCase()+'" aria-pressed="'+(label==="Due")+'">'+label+' <span data-count="'+label.toLowerCase()+'">—</span></button>').join(""));
const style=source.split("<style>")[1].split("</style>")[0].replace(/:global\(([^)]+)\)/g,"$1");
const js=(await transform(source.split("<script>")[1].split("</script>")[0],{loader:"ts",format:"esm"})).code;
const browser=await chromium.launch({headless:true,executablePath:existsSync("/usr/bin/google-chrome")?"/usr/bin/google-chrome":undefined,args:["--no-sandbox"]});
try{
 const page=await browser.newPage({viewport:{width:390,height:844}});
 const now=new Date().toISOString(),old=new Date(Date.now()-12*86400000).toISOString();
 const fixture=(id,verified)=>({id,source_sent_id:id,recipient:"qa-"+id+"@example.invalid",subject:"QA quotation "+id,body:"",status:"due",delivery_mode:"unreviewed",send_error:"",delivery_status:"",original_sent_at:old,sort_at:old,original_subject:"QA quotation "+id,original_preview:"Original fixture message",thread_verified:verified,sent_at:null});
 const entries=[fixture("a",true),fixture("b",false)],mutations=[],errors=[];
 page.on("pageerror",e=>errors.push(e.message));page.on("dialog",d=>d.accept());
 await page.route("**/*",async route=>{
  const req=route.request(),url=new URL(req.url());
  if(url.origin!=="https://fixture.invalid")return route.abort();
  if(url.pathname==="/")return route.fulfill({contentType:"text/html",body:'<!doctype html><html><meta name="viewport" content="width=device-width, initial-scale=1"><style>body{margin:8px;font-family:system-ui}'+style+'</style>'+markup+'<script type="module">'+js+'</script></html>'});
  if(url.pathname!=="/api/admin/emails/followups")return route.abort();
  const respond=data=>route.fulfill({json:data});
  if(req.method()==="GET"){
   if(url.searchParams.has("preview"))return respond({messages:[{direction:"received",subject:"QA previous reply",preview:"Fixture conversation history",created_at:old}]});
   const tab=url.searchParams.get("tab"),q=url.searchParams.get("q")||"";
   const counts={due:entries.filter(e=>e.status==="due").length,drafts:entries.filter(e=>e.status==="draft").length,approved:entries.filter(e=>e.status==="approved").length,sent:entries.filter(e=>e.status==="sent").length,issues:0};
   const selected=entries.filter(e=>e.status===({due:"due",drafts:"draft",approved:"approved",sent:"sent",issues:"uncertain"}[tab])&&(e.subject+" "+e.recipient).includes(q));
   return respond({rows:selected,counts,total:selected.length,page:1,totalPages:1,pageSize:25});
  }
  const body=req.postDataJSON();mutations.push(body);
  if(body.action==="create")return respond({results:body.ids.map(id=>{const e=entries.find(x=>x.id===id);e.status="draft";e.subject="Re: "+e.subject;e.body="Initial fixture draft";return {id,ok:true}})});
  if(["save","approve","approve_new"].includes(body.action)){const e=entries.find(x=>x.id===body.id);e.subject=body.subject;e.body=body.body;e.status=body.action==="save"?"draft":"approved";e.delivery_mode=body.action==="approve_new"?"new":body.action==="approve"?"reply":"unreviewed";return respond({ok:true})}
  if(body.action==="send"||body.action==="send_new")return respond({results:body.ids.map(id=>{const e=entries.find(x=>x.id===id);assert.equal(e.delivery_mode,body.action==="send_new"?"new":"reply");assert.equal(e.status,"approved");e.status="sent";e.sent_at=now;e.delivery_status="accepted";return {id,ok:true}})});
  throw new Error("Unexpected fixture action");
 });
 const idle=()=>page.waitForFunction(()=>!document.querySelector("#reload").disabled);
 await page.goto("https://fixture.invalid/");await page.locator(".entry").first().waitFor();await idle();
 assert.equal(await page.locator(".entry").count(),2);assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
 await page.locator("#search").fill("qa-a");await page.waitForFunction(()=>document.querySelectorAll(".entry").length===1);await idle();
 await page.locator("#search").fill("");await page.waitForFunction(()=>document.querySelectorAll(".entry").length===2);await idle();
 await page.locator("#select-all").check();await page.locator("#bulk-action").click();
 await page.waitForFunction(()=>document.querySelector('[data-tab="drafts"]').getAttribute("aria-pressed")==="true"&&document.querySelectorAll(".entry").length===2);await idle();
 await page.locator("#select-all").check();await page.locator("#bulk-edit").click();await page.locator("#bulk-body").fill("Reviewed fixture body");await page.locator("#bulk-save").click();
 await page.waitForFunction(()=>document.querySelector("#followups-status").textContent.includes("2 drafts updated"));await idle();
 await page.locator("#select-all").check();await page.locator("#bulk-action").click();await page.locator("#review[open]").waitFor();
 assert.equal(await page.locator("#review").evaluate(e=>e.getBoundingClientRect().width<=window.innerWidth),true);
 await page.locator("#conversation-preview summary").click();await page.getByText("Fixture conversation history").waitFor();
 const first=await page.locator("#recipient").textContent();
 await page.locator("#draft-body").fill("Autosaved fixture");await page.waitForFunction(()=>document.querySelector("#review-status").textContent==="Draft saved");
 if(first.includes("qa-b"))await page.locator('input[name="mode"][value="new"]').check();
 await page.locator("#approve-draft").click();await page.waitForFunction(recipient=>document.querySelector("#recipient").textContent!==recipient,first);await idle();
 if((await page.locator("#recipient").textContent()).includes("qa-b"))await page.locator('input[name="mode"][value="new"]').check();
 await page.locator("#approve-draft").click();await page.locator("#review").waitFor({state:"hidden"});await idle();
 await page.locator('[data-tab="approved"]').click();await page.waitForFunction(()=>document.querySelectorAll(".entry").length===2);await idle();
 assert.equal(mutations.filter(x=>x.action.startsWith("send")).length,0);
 await page.locator("#select-all").check();await page.locator("#bulk-action").click();await page.locator("#confirm-send[open]").waitFor();
 assert.match(await page.locator("#send-recipients").textContent(),/New email/);assert.match(await page.locator("#send-recipients").textContent(),/Thread reply/);
 await page.locator("#send-cancel").click();assert.equal(mutations.filter(x=>x.action.startsWith("send")).length,0);
 await page.locator("#bulk-action").click();await page.locator("#send-confirm").click();await page.waitForFunction(()=>document.querySelector("#followups-status").textContent.includes("2 sent"));await idle();
 assert.equal(mutations.filter(x=>x.action==="send").length,1);assert.equal(mutations.filter(x=>x.action==="send_new").length,1);
 await page.locator('[data-tab="sent"]').click();await page.waitForFunction(()=>document.querySelectorAll(".entry").length===2);await idle();
 await page.setViewportSize({width:1440,height:900});await page.locator(".open-row").first().click();await page.locator("#review[open]").waitFor();
 const box=await page.locator("#review").boundingBox();assert.ok(box.x>700&&box.width<=560);assert.deepEqual(errors,[]);
 console.log("PASS Chromium fixture: mobile/desktop, search, bulk create/edit, autosave, approve-next, cancelled and mixed-mode explicit send, history; API intercepted, no real mail.");
}finally{await browser.close()}
