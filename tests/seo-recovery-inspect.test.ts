import test from "node:test";
import assert from "node:assert/strict";
import { planRecoveryBatch, inspectRecoveryBatch } from "../scripts/seo-recovery-inspect.mjs";
const a = "https://tahinspare.com/products/a";
const b = "https://arktrading.co.jp/en/inventory/b/";
test("fixed recovery scope is exact and bounded", () => {
  const plan = planRecoveryBatch([{url:a},{url:a+"-2"}],"tahin",1,16);
  assert.deepEqual(plan.urls,[a+"-2"]);
  assert.equal(plan.total,2);
  for (const row of [b,a+"/",a+"?x=1","https://tahinspare.com/blog/a"]) assert.throws(()=>planRecoveryBatch([{url:row}],"tahin",0,16),/scope/);
  assert.throws(()=>planRecoveryBatch([{url:a},{url:a}],"tahin",0,16),/duplicate/);
  assert.throws(()=>planRecoveryBatch([{url:a}],"tahin",0,21),/batch size/);
  assert.throws(()=>planRecoveryBatch([{url:a}],"__proto__",0,1),/Unknown/);
});
test("Ark batch preserves exact slash and property; report works with comparison", async () => {
  const plan = planRecoveryBatch([{url:b}],"ark",0,16);
  const report = await inspectRecoveryBatch(plan,"ark",{async request(_url: string, init: {body:string}) {
    assert.deepEqual(JSON.parse(init.body),{inspectionUrl:b,siteUrl:"sc-domain:arktrading.co.jp",languageCode:"en-US"});
    return {inspectionResult:{indexStatusResult:{verdict:"PASS"}}};
  }});
  assert.equal(report.property,plan.property);
  assert.equal(report.rows[0].url,b);
  assert.equal(report.rows[0].status,"indexed");
});
test("quota failure is preserved instead of claiming full coverage", async () => {
  const plan = planRecoveryBatch([{url:a}],"tahin",0,1);
  const report = await inspectRecoveryBatch(plan,"tahin",{async inspectUrl(){throw Object.assign(new Error("quota"),{status:429});}});
  assert.equal(report.stopStatus,429);
  assert.equal(report.rows[0].status,"inspection_failed");
});
