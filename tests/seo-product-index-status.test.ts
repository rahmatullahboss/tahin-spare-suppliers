import assert from "node:assert/strict";
import test from "node:test";
import { productUrls, classifyInspection, inspectProducts } from "../scripts/seo-product-index-status.mjs";

test("selects only same-origin unique product URLs including English pages", () => {
  const origin = "https://example.com";
  const urls = ["/products/a", "/products/a", "/en/products/a", "/products/", "/products/a?draft=1", "/category/a"].map(path => origin + path);
  const xml = "<urlset>" + [...urls, "https://other.com/products/a"].map(url => "<url><loc>" + url + "</loc></url>").join("") + "</urlset>";
  assert.deepEqual(productUrls(xml, origin), [origin + "/products/a", origin + "/en/products/a"]);
});

test("preserves distinct Google coverage states and does not infer missing data", () => {
  assert.equal(classifyInspection({ verdict: "PASS" }), "indexed");
  assert.equal(classifyInspection({ pageFetchState: "SERVER_ERROR" }), "server_error");
  assert.equal(classifyInspection({ coverageState: "Discovered - currently not indexed" }), "discovered_not_indexed");
  assert.equal(classifyInspection({ coverageState: "Crawled - currently not indexed" }), "crawled_not_indexed");
  assert.equal(classifyInspection({ coverageState: "URL is unknown to Google" }), "unknown_to_google");
  assert.equal(classifyInspection(undefined), "unavailable");
  assert.equal(classifyInspection({ verdict: "FAIL" }), "other_or_unconfirmed");
});

test("stops on authorization or quota rejection and preserves uninspected URLs", async () => {
  const urls = ["a","b","c"].map(slug => "https://example.com/products/" + slug);
  const result = await inspectProducts({
    async inspectUrl(url: string) {
      if (url === urls[0]) return { inspectionResult: { indexStatusResult: { verdict: "PASS" } } };
      throw Object.assign(new Error("quota"), { status: 429 });
    }
  }, urls, "sc-domain:example.com", { limit: 3, concurrency: 1 });
  assert.equal(result.stopStatus, 429);
  assert.deepEqual(result.counts, { indexed: 1, inspection_failed: 1, not_inspected: 1 });
});

test("offset selects the intended inspection window without classifying skipped URLs", async () => {
  const urls = ["a","b","c","d"].map(slug => "https://example.com/products/" + slug);
  const seen: string[] = [];
  const result = await inspectProducts({ async inspectUrl(url: string) {
    seen.push(url);
    return { inspectionResult: { indexStatusResult: { verdict: "PASS" } } };
  } }, urls, "sc-domain:example.com", { offset: 1, limit: 2, concurrency: 1 });
  assert.deepEqual(seen, urls.slice(1,3));
  assert.deepEqual(result.counts, { not_inspected: 2, indexed: 2 });
});
