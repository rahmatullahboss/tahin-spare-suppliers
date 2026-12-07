import assert from "node:assert/strict";
import test from "node:test";
import { auditProductHtml, auditInspectionClaims } from "../scripts/seo-inspection-claims.mjs";

const html = (content: string) => '<h1>Marine crane</h1><meta name="description" content="Ask for inspection report"><div class="product-info-wrap"><div class="content">' + content + '</div><div class="cta-box">Request test details</div><aside>Related item fully certified</aside>';

test("extracts listing-specific claim candidates, not related cards or CTA", () => {
  const rows = auditProductHtml(html("Fully inspected <strong>and tested</strong>."));
  assert.deepEqual(rows.map(row=>row.term), ["inspected","tested","inspection"]);
  assert.ok(rows.every(row=>!row.context.includes("Related item")));
});

test("fails closed when product markup is missing", () => {
  assert.throws(()=>auditProductHtml("<h1>Other page</h1>"), /Missing product information/);
  assert.throws(()=>auditProductHtml('<h1>Marine crane</h1><div class="product-info-wrap">tested'), /CTA boundary/);
});

test("sitemap audit excludes off-origin and duplicate URLs, reports missing products", async () => {
  const requested:string[]=[];
  const fetcher = async (url:string) => {
    requested.push(url);
    if(url.endsWith("/sitemap.xml"))return new Response("<urlset><loc>https://tahinspare.com/products/one</loc><loc>https://tahinspare.com/products/one</loc><loc>https://tahinspare.com/products/two</loc><loc>https://other.example/products/three</loc><loc>https://tahinspare.com/category/spare-parts</loc></urlset>");
    if(url.endsWith("/one"))return new Response(html("Reconditioned"));
    return new Response("not found",{status:404});
  };
  const report=await auditInspectionClaims(fetcher);
  assert.equal(report.total,2);
  assert.equal(report.scanned,1);
  assert.equal(report.candidateCount,1);
  assert.equal(report.errors.length,1);
  assert.equal(report.complete,false);
  assert.equal(requested.length,3);
});
