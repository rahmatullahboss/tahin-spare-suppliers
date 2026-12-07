import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { reviewProductQuality } from "../src/lib/product-quality-review.ts";
const now = new Date("2026-12-07T03:00:00Z");
const valid = {brand:"Yanmar",model:"N18",specifications:"Model N18",excerpt:"Engine parts",availability:"In Stock",availabilityVerifiedAt:"2026-12-01",condition:"Used",conditionVerifiedAt:"2026-12-01"};
test("fresh verified positive stock and complete fields need no warnings",()=>assert.deepEqual(reviewProductQuality({...valid,body:"In stock"},now),[]));
test("unverified, expired, future and terminal stock flag wording without changing input",()=>{
  for(const input of [
    {...valid,availabilityVerifiedAt:"",seoTitle:"Ready to ship"},
    {...valid,availabilityVerifiedAt:"2026-10-01",excerpt:"In stock"},
    {...valid,availabilityVerifiedAt:"2027-01-01",specifications:"Ready stock"},
    {...valid,availability:"Sold",body:"Immediate shipment"}
  ]) {
    const before=structuredClone(input);
    const result=reviewProductQuality(input,now);
    assert.ok(result.some(w=>w.code==="stock"));
    assert.deepEqual(input,before);
  }
});
test("configured freshness window and source completeness are respected",()=>{
  assert.ok(reviewProductQuality(valid,now,2).some(w=>w.code==="stock"));
  assert.deepEqual(reviewProductQuality({},now).map(w=>w.code),["brand","model","specifications","summary"]);
  assert.ok(reviewProductQuality({...valid,conditionVerifiedAt:"2027-01-01"},now).some(w=>w.code==="condition"));
});
test("scientific notation is an advisory source check, not reconstructed digits",()=>{
  assert.ok(reviewProductQuality({...valid,partNumber:"7.4667E+10"},now).some(w=>w.code==="identifier"));
  assert.ok(reviewProductQuality({...valid,body:"Piston ring 7.4667E+10"},now).some(w=>w.code==="identifier"));
  assert.ok(!reviewProductQuality({...valid,partNumber:"146673-11120"},now).some(w=>w.code==="identifier"));
});
test("product editor review has refresh events and plain-text warning rendering",()=>{
  const editor=readFileSync(new URL("../src/components/admin/ContentEditor.astro",import.meta.url),"utf8");
  assert.match(editor,/reviewProductQuality\(/);
  assert.match(editor,/data-product-quality-review/);
  assert.match(editor,/li\.textContent = warning\.message/);
  assert.match(editor,/editor\.addEventListener\("product-quality-refresh", refresh\)/);
  assert.match(editor,/data-type="products"/);
});
