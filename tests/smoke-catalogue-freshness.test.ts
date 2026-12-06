import assert from "node:assert/strict";
import test from "node:test";
import { checkCatalogueFreshness, readMetadata } from "../scripts/smoke-catalogue-freshness.mjs";
const url = "https://tahinspare.com/category/spare-parts";
const html = (title = "Marine Spare Parts", description = "Request a quote", canonical = url) =>
  `<html><head><title>${title}</title><meta content="${description}" name="description"><link href="${canonical}" rel="canonical"></head></html>`;
function response(body: string, cache: string | null, status = 200) {
  const headers = new Headers({"Content-Type":"text/html"});
  if (cache) headers.set("X-Tahin-Catalogue-Cache",cache);
  return new Response(body,{headers,status});
}
test("metadata parser accepts reversed attribute order", () => {
  assert.deepEqual(readMetadata(html()),{title:"Marine Spare Parts",description:"Request a quote",canonical:url});
});
test("matching ordinary and fresh response succeeds without requiring a warm cache", async () => {
  for (const status of ["MISS","HIT"]) {
    const seen: string[] = [];
    assert.equal(await checkCatalogueFreshness(url, async (_url: string, init: RequestInit) => {
      const fresh = new Headers(init.headers).get("Cache-Control") === "no-cache";
      seen.push(fresh?"fresh":"ordinary");
      assert.equal(init.redirect,"manual");
      return response(html(),fresh?null:status);
    }), status);
    assert.deepEqual(seen,["ordinary","fresh"]);
  }
});
test("stale metadata fails even with HTTP 200", async () => {
  await assert.rejects(checkCatalogueFreshness(url,async (_url:string,init:RequestInit) => {
    const fresh = new Headers(init.headers).get("Cache-Control") === "no-cache";
    return response(html(fresh?"New":"Old"),fresh?null:"HIT");
  }), /Cached SEO title differs/);
});
test("rejects cache bypass failure, missing header, bad canonical, missing metadata and HTTP error", async () => {
  await assert.rejects(checkCatalogueFreshness(url,async()=>response(html(),"HIT")),/did not bypass/);
  await assert.rejects(checkCatalogueFreshness(url,async()=>response(html(),null)),/cache header missing/);
  await assert.rejects(checkCatalogueFreshness(url,async()=>response(html("Title","Desc","https://other.example/"),"HIT")),/Canonical URL mismatch/);
  await assert.rejects(checkCatalogueFreshness(url,async()=>response("<html></html>","HIT")),/Missing SEO metadata/);
  await assert.rejects(checkCatalogueFreshness(url,async()=>response(html(),"HIT",503)),/Expected HTTP 200/);
});
