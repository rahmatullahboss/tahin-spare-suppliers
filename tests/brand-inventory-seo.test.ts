import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { resolveBrandInventorySeo } from "../src/lib/seo.ts";

test("single-category brand metadata reflects catalogue rather than invented spare-parts range", () => {
  const seo = resolveBrandInventorySeo("Doosan", [{category:"Marine Generator Set"}]);
  assert.equal(seo.title, "Doosan Marine Generator Set | Tahin Spare Suppliers");
  assert.match(seo.description, /Marine Generator Set listings/);
  assert.doesNotMatch(seo.description, /spare parts|in stock/i);
});
test("multiple categories are deterministic and deduplicated", () => {
  const products = [{category:"Turbocharger"}, {category:"Marine Pump"}, {category:"Turbocharger"}, {category:"Uncategorized"}];
  const seo = resolveBrandInventorySeo("Example", products);
  assert.equal(seo.title, "Example Equipment Inventory | Tahin Spare Suppliers");
  assert.match(seo.description, /Marine Pump, Turbocharger/);
  assert.deepEqual(seo, resolveBrandInventorySeo("Example", [...products].reverse()));
});
test("empty or unusually long input stays bounded without claiming unsupported categories", () => {
  const seo = resolveBrandInventorySeo("Long manufacturer name ".repeat(10), []);
  assert.ok(seo.title.length <= 70);
  assert.ok(seo.description.length <= 160);
  assert.doesNotMatch(seo.description, /Uncategorized|spare parts/i);
});
test("brand template reuses existing inventory projection with no new data lookup", async () => {
  const page = await readFile(new URL("../src/pages/brands/[brand].astro", import.meta.url), "utf8");
  assert.match(page, /resolveBrandInventorySeo\(brandName, brandProducts\)/);
  assert.match(page, /listBrandProductSummaries/);
  assert.doesNotMatch(page, /Marine Engines & Spare Parts/);
});
