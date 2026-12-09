import test from "node:test";
import assert from "node:assert/strict";
import { checkBuyerLinks, checkProductBuyerLinks, paginationPaths, productPaths } from "../scripts/seo-buyer-links.mjs";

test("buyer-link smoke follows scoped pagination and deduplicates product links", () => {
  const html='<a href="/category/marine-pump?page=2#category-products">Next</a><a href="/category/other?page=2">Other</a><a href="/category/marine-pump?page=85">Too far</a><a href="/products/example">Item</a><a href="/products/example">Duplicate</a>';
  assert.deepEqual(paginationPaths(html,"/category/marine-pump"),["/category/marine-pump?page=2"]);
  assert.deepEqual(productPaths(html),["/products/example"]);
});
test("unrelated page-wide links do not satisfy contextual section", () => {
  const html='<a href="/category/marine-pump">Pump</a><a href="/blog/guide">Guide</a>';
  assert.deepEqual(checkProductBuyerLinks(html,"marine-pump","/blog/guide"),{section:false,category:false,guide:false});
  const section='<section aria-labelledby="additional-buyer-heading-marine-pump"><a href="/category/marine-pump">Pump</a><a href="/blog/guide">Guide</a></section>';
  assert.deepEqual(checkProductBuyerLinks(section,"marine-pump","/blog/guide"),{section:true,category:true,guide:true});
});
test("live checker follows page two, requires canonical and fails missing contextual links",async()=>{
  const base="https://example.test",cat="/category/marine-pump",guide="/blog/guide";
  const wrap=(path,html)=>'<link rel="canonical" href="'+base+path+'">'+html;
  const section='<section aria-labelledby="additional-buyer-heading-marine-pump"><a href="'+cat+'">Pump</a><a href="'+guide+'">Guide</a></section>';
  const map=new Map([
    [cat,wrap(cat,'<a href="'+guide+'">Guide</a><a href="/products/a">A</a><a href="'+cat+'?page=2">Next</a>')],
    [cat+"?page=2",wrap(cat+"?page=2",'<a href="'+guide+'">Guide</a><a href="/products/b">B</a>')],
    [guide,wrap(guide,'<a href="'+cat+'">Pump</a>')],
    ["/products/a",wrap("/products/a",section)],
    ["/products/b",wrap("/products/b",section)]
  ]);
  const fetchImpl=async url=>{const path=url.slice(base.length);return new Response(map.get(path)??"",{status:map.has(path)?200:404});};
  const options={baseUrl:base,fetchImpl,groups:[["marine-pump",guide]]};
  const report=await checkBuyerLinks(options);
  assert.equal(report.pass,true);assert.equal(report.uniqueProductCount,2);assert.equal(report.groups[0].pages.length,2);
  map.set("/products/b",wrap("/products/b",'<a href="'+guide+'">Guide only</a>'));
  assert.equal((await checkBuyerLinks(options)).pass,false);
});
