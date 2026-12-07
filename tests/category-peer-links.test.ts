import assert from "node:assert/strict";
import test from "node:test";
import { selectCategoryPeer } from "../src/lib/server/related-product-rows.ts";
import { readRelatedProductSummaries } from "../src/lib/server/related-product-data.ts";
const row = (id: string, brand: string, category = "Cranes") => ({id, slug:id, name:id, brand, category});
test("every product in a multi-brand category receives a stable incoming neighbor link", () => {
  const rows = [row("a","NMF"),row("b","Discrane"),row("c","MacGregor"),row("d","MacGregor")];
  const unrelated = row("x","NMF","Engines");
  const inbound = new Map(rows.map(r=>[r.id,0]));
  for(const product of rows) {
    const peer = selectCategoryPeer([...rows,unrelated].reverse(),product);
    assert.ok(peer);
    assert.notEqual(peer.id,product.id);
    assert.equal(peer.category,product.category);
    assert.equal(selectCategoryPeer(rows,product)?.id,peer.id);
    inbound.set(String(peer.id),inbound.get(String(peer.id))!+1);
  }
  assert.deepEqual([...inbound.values()],[1,1,1,1]);
});
test("unknown, uncategorized and solitary category never link across categories", () => {
  const rows = [row("a","NMF","Uncategorized"),row("b","NMF","Engines")];
  assert.equal(selectCategoryPeer(rows,{id:"self"}),undefined);
  assert.equal(selectCategoryPeer(rows,{id:"self",category:"Uncategorized"}),undefined);
  assert.equal(selectCategoryPeer(rows,{id:"b",category:"Engines"}),undefined);
});
test("reader preserves three curated/same-brand items and adds at most one category neighbor with two reads", async () => {
  const product = {...row("a","NMF"),relatedProducts:["m"]};
  const rows = [row("m","Other","Parts"),row("c","NMF"),row("d","NMF"),row("b","Discrane"),row("x","NMF","Engines")];
  let calls = 0;
  const result = await readRelatedProductSummaries({query:async (_sql,params)=>{
    if(++calls===1) return rows;
    assert.deepEqual(params,[["m","c","d","b"]]);
    return rows.filter(r=>(params?.[0] as string[]).includes(r.id)).reverse();
  }},product);
  assert.equal(calls,2);
  assert.deepEqual(result.map(r=>r.id),["m","c","d","b"]);
});
test("reader handles brandless category and rechecks changed or removed neighbors", async () => {
  for(const changed of [false,true]) {
    let calls=0;
    const result=await readRelatedProductSummaries({query:async (_sql,params)=>{
      if(++calls===1) {
        assert.equal(params?.[2],true);
        return [row("b","Discrane")];
      }
      return changed?[row("b","Discrane","Engines")]:[row("b","Discrane")];
    }},{id:"a",category:"Cranes"});
    assert.deepEqual(result.map(r=>r.id),changed?[]:["b"]);
  }
});
test("existing category neighbor is not duplicated", async () => {
  let calls=0;
  const b=row("b","NMF");
  const results=await readRelatedProductSummaries({query:async (_sql,params)=>{
    if(++calls===2) assert.deepEqual(params,[["b"]]);
    return [b];
  }},row("a","NMF"));
  assert.deepEqual(results.map(r=>r.id),["b"]);
});
