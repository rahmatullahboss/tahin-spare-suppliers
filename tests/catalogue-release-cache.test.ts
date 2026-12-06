import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { serveCatalogHtml, invalidateCatalogOnWrite, revisionedKey, type CacheVersionStore, type EdgeResponseCache } from "../src/lib/server/cache-policy.ts";

const request = new Request("https://tahinspare.com/brands/doosan");
test("new Worker release cannot serve prior-release or legacy HTML, even before KV propagation", async () => {
  const values = new Map<string, string>();
  const store: CacheVersionStore = { get: async key => values.get(key) ?? null, put: async (key,value) => { values.set(key,value); } };
  const responses = new Map<string, Response>();
  const cache: EdgeResponseCache = { match: async key => responses.get(key.url)?.clone(), put: async (key,response) => { responses.set(key.url,response.clone()); } };
  let renders = 0;
  const render = async () => new Response("version " + ++renders, {headers: {"content-type":"text/html"}});
  const base = {request,versionStore:store,cache,render};
  assert.equal(await (await serveCatalogHtml(base)).text(), "version 1");
  const a = {...base,releaseId:"release-a"};
  const b = {...base,releaseId:"release-b"};
  assert.equal(await (await serveCatalogHtml(a)).text(), "version 2");
  assert.equal(await (await serveCatalogHtml(a)).text(), "version 2");
  assert.equal(await (await serveCatalogHtml(b)).text(), "version 3");
  assert.equal(await (await serveCatalogHtml(b)).text(), "version 3");
  await invalidateCatalogOnWrite(new Request("https://tahinspare.com/api/products/abc",{method:"PUT"}),new Response("ok"),store);
  assert.equal(await (await serveCatalogHtml(b)).text(), "version 4");
  assert.equal(renders,4);
});
test("release ID preserves category page and catalogue data revision in cache key", () => {
  const key = new URL(revisionedKey(new Request("https://tahinspare.com/category/spare-parts?page=2&utm_source=test"),"data-rev","worker-rev").url);
  assert.equal(key.searchParams.get("page"),"2");
  assert.equal(key.searchParams.get("__tahin_catalogue_revision"),"data-rev");
  assert.equal(key.searchParams.get("__tahin_worker_release"),"worker-rev");
  assert.equal(key.searchParams.has("utm_source"),false);
});
test("production binding is connected at worker entrypoint and missing binding bypasses cache", async () => {
  const config = JSON.parse(await readFile(new URL("../wrangler.jsonc",import.meta.url),"utf8"));
  const worker = await readFile(new URL("../src/worker.ts",import.meta.url),"utf8");
  assert.equal(config.version_metadata.binding,"CF_VERSION_METADATA");
  assert.match(worker,/env\.CF_VERSION_METADATA\?\.id\?\.trim\(\)/);
  assert.match(worker,/if \(!releaseId \|\| !env\.SESSION/);
  assert.match(worker,/versionStore: env\.SESSION,\s*releaseId,/);
});
