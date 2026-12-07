import assert from "node:assert/strict";
import test from "node:test";
import { readProductSearch, normalizeProductSearch } from "../src/lib/server/product-search.ts";
import { isAnonymousCatalogRequest } from "../src/lib/server/cache-policy.ts";
import { readFileSync } from "node:fs";

test("search inputs are bounded and empty or punctuation-only queries are rejected", async () => {
  for (const raw of ["", "a", "%_", "a".repeat(81)]) {
    assert.equal(normalizeProductSearch(raw), null);
    assert.deepEqual(await readProductSearch({query: async () => {throw Error("must not query");}},raw),{products:[],hasMore:false});
  }
  assert.equal(normalizeProductSearch(" Yanmar   N18 "), "Yanmar N18");
});

test("search binds literal values and only safe identifiers become bounded regex", async () => {
  for (const [q, pattern] of [["146673-11120","(^|[^a-z0-9-])146673-11120($|[^a-z0-9-])"],["RR212-6H","(^|[^a-z0-9-])rr212-6h($|[^a-z0-9-])"],["Yanmar N18",null],["%' OR 1=1 --",null]]) {
    let calls = 0;
    await readProductSearch({query: async (sql, params) => {
      calls++;
      assert.deepEqual(params,[q,pattern]);
      assert.match(sql,/LIMIT 25/);
      assert.match(sql,/strpos\(/);
      assert.match(sql,/technical_specifications/);
      assert.doesNotMatch(sql, /SELECT p\.\*/);
      assert.ok(!sql.includes(q as string));
      return [];
    }},q as string);
    assert.equal(calls,1);
  }
});

test("search returns bounded summary cards and reports additional matches", async () => {
  const rows = Array.from({length:25},(_,i)=>({id:String(i),slug:"model-"+i,name:"Model "+i,part_number:"ABC123"}));
  const result = await readProductSearch({query:async()=>rows},"ABC123");
  assert.equal(result.products.length,24);
  assert.equal(result.products[0].partNumber,"ABC123");
  assert.equal(result.hasMore,true);
});

test("public search query is not cached or indexed; plain catalogue remains cacheable", () => {
  assert.equal(isAnonymousCatalogRequest(new Request("https://tahinspare.com/products?q=RR212-6H")),false);
  assert.equal(isAnonymousCatalogRequest(new Request("https://tahinspare.com/products")),true);
  const page = readFileSync(new URL("../src/pages/products.astro",import.meta.url),"utf8");
  assert.match(page,/noindex=\{hasSearch\}/);
  assert.match(page,/private, no-store/);
  assert.match(page,/X-Robots-Tag/);
  assert.match(page,/canonicalUrl="https:\/\/tahinspare\.com\/products"/);
});
