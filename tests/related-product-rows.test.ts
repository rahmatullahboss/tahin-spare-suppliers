import assert from "node:assert/strict";
import test from "node:test";
import { selectRelatedProductRows } from "../src/lib/server/related-product-rows.ts";

const row = (id: string, brand: string, category: string) => ({ id, slug: id, brand, category });

test("related cards preserve manual priority, legacy brand aliases, order and limit", () => {
  const rows = [
    row("self", "Caterpillar", "Engines"),
    row("a", "CAT", "Engines"),
    row("wrong-category", "CAT", "Parts"),
    row("b", "Caterpiller", "Engines"),
    row("manual", "Other", "Parts"),
    row("c", "Caterpillar", "Engines"),
  ];
  assert.deepEqual(selectRelatedProductRows(rows, {
    id: "self", brand: "Caterpillar", category: "Engines", relatedProducts: ["self", "manual"],
  }).map(r => r.id), ["manual", "a", "b"]);
});

test("automatic recommendations distribute links among older and newer relevant inventory", () => {
  const peers = ["a", "b", "c", "d", "e", "f"].map(id => row(id, "Yanmar", "Engines"));
  const unrelated = row("x", "Yanmar", "Parts");
  const inbound = new Map(peers.map(peer => [peer.id, 0]));
  for (const peer of peers) {
    const selected = selectRelatedProductRows([...peers].reverse().concat(unrelated), peer);
    assert.equal(selected.length, 3);
    assert.equal(selected.some(candidate => candidate.id === peer.id || candidate.id === "x"), false);
    assert.deepEqual(selectRelatedProductRows(selected, peer), selected);
    assert.deepEqual(selectRelatedProductRows(peers.concat(unrelated), peer), selected);
    for (const candidate of selected) inbound.set(String(candidate.id), inbound.get(String(candidate.id))! + 1);
  }
  assert.deepEqual([...inbound.values()], [3, 3, 3, 3, 3, 3]);
});

test("manual selection works without a brand and fallback handles empty category", () => {
  const rows = [row("a", "Yamnar", ""), row("b", "Yanmar", "Uncategorized"), row("c", "Yanmar", "Parts")];
  assert.deepEqual(selectRelatedProductRows(rows, { id: "self", relatedProducts: ["c"] }).map(r => r.id), ["c"]);
  assert.deepEqual(selectRelatedProductRows(rows, { id: "self", brand: "Yanmar", category: "Uncategorized" }).map(r => r.id), ["a", "b"]);
  assert.deepEqual(selectRelatedProductRows(rows, { id: "self" }), []);
});
