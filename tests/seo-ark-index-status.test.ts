import test from "node:test";
import assert from "node:assert/strict";
import { isInventoryCandidate, classifyInventoryPage, discoverArkProducts, exactArkAdapter } from "../scripts/seo-ark-index-status.mjs";
import { inspectProducts } from "../scripts/seo-product-index-status.mjs";
const url = "https://arktrading.co.jp/en/inventory/example/";
const property = "sc-domain:arktrading.co.jp";
test("Ark selection preserves exact canonical URLs and distinguishes quote-only inventory from taxonomy", async () => {
  const tax = "https://arktrading.co.jp/inventory/excavators/";
  assert.equal(isInventoryCandidate(url), true);
  assert.equal(isInventoryCandidate(url.slice(0,-1)), false);
  assert.equal(isInventoryCandidate(url+"?q=1"), false);
  assert.equal(isInventoryCandidate("https://other.example/inventory/example/"), false);
  const html = (canonical: string, type: string) => `<meta content="${type}" property="og:type"><link href="${canonical}" rel="canonical">`;
  assert.equal(classifyInventoryPage(html(url,"product"),url),"product");
  assert.equal(classifyInventoryPage(html(url.slice(0,-1),"product"),url),"canonical_mismatch");
  const result = await discoverArkProducts(async (u: string) => new Response(u.endsWith(".xml") ? `<urlset><url><loc>${url}</loc></url><url><loc>${tax}</loc></url></urlset>` : html(u,u===url?"product":"website")));
  assert.deepEqual(result,{candidates:2,products:[url],taxonomy:1,unresolved:[]});
});
test("Ark exact adapter retains the trailing slash in the inspection request", async () => {
  const bodies: unknown[] = [];
  const adapter = exactArkAdapter({ async request(endpoint: string, options: {method:string;body:string}) {
    assert.equal(endpoint,"https://searchconsole.googleapis.com/v1/urlInspection/index:inspect");
    bodies.push(JSON.parse(options.body));
    return {inspectionResult:{indexStatusResult:{verdict:"PASS"}}};
  }});
  const result = await inspectProducts(adapter,[url],property,{exactCanonicalPaths:true});
  assert.deepEqual(result.counts,{indexed:1});
  assert.deepEqual(bodies,[{inspectionUrl:url,siteUrl:property,languageCode:"en-US"}]);
  await assert.rejects(()=>adapter.inspectUrl(url,"sc-domain:other.example"));
  await assert.rejects(()=>adapter.inspectUrl(url.slice(0,-1),property));
});
