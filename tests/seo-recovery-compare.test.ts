import test from "node:test";
import assert from "node:assert/strict";
import { parseRecoveryCsv, compareRecovery } from "../scripts/seo-recovery-compare.mjs";
const a = "https://tahinspare.com/products/a";
const b = "https://arktrading.co.jp/en/inventory/b/";
const base = parseRecoveryCsv(`url,status,last_crawl_time,language\n${a},unknown_to_google,,en\n${b},server_error,2026-08-01T00:00:00Z,en\n`);
const tahin = {property:"sc-domain:tahinspare.com",rows:[{url:a,status:"discovered_not_indexed",lastCrawlTime:null}]};
const ark = {property:"sc-domain:arktrading.co.jp",rows:[{url:b,status:"indexed",lastCrawlTime:"2026-12-06T00:00:00Z"}]};
test("recovery comparison matches exact URLs, reports status transitions and new index evidence separately", () => {
  const report = compareRecovery(base,[ark,tahin]);
  assert.equal(report.total,2);
  assert.equal(report.byProperty["sc-domain:tahinspare.com"].newlyIndexed,0);
  assert.equal(report.byProperty["sc-domain:tahinspare.com"].transitions["unknown_to_google -> discovered_not_indexed"],1);
  assert.equal(report.byProperty["sc-domain:arktrading.co.jp"].newlyIndexed,1);
  assert.equal(report.byProperty["sc-domain:arktrading.co.jp"].crawlTimestampChanged,1);
});
test("recovery comparison rejects missing, repeated, cross-property and failed inspection evidence", () => {
  assert.throws(()=>compareRecovery(base,[tahin]),/Incomplete/);
  assert.throws(()=>compareRecovery(base,[tahin,tahin,ark]),/duplicate/);
  assert.throws(()=>compareRecovery(base,[{...tahin,property:ark.property},ark]),/cross-property/);
  assert.throws(()=>compareRecovery(base,[tahin,{...ark,rows:[{url:b,status:"inspection_failed"}]}]),/failed/);
  assert.throws(()=>compareRecovery(base,[tahin,{...ark,rows:[{url:b.slice(0,-1),status:"indexed"}]}]),/Unexpected/);
});
