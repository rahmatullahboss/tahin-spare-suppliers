import { canonicalizeBrand } from "../inventory-quality.ts";

type Row = Record<string, unknown>;
type ProductIdentity = { id: string; brand?: string; category?: string; relatedProducts?: string[] };

export function hasCategoryPeerScope(product: ProductIdentity): boolean {
  return Boolean(product.category?.trim() && product.category !== "Uncategorized");
}

/** One stable next neighbor across the exact primary category, regardless of brand.
 * This is a browsing link, never a claim of interchangeability. */
export function selectCategoryPeer(rows: Row[], product: ProductIdentity): Row | undefined {
  if (!hasCategoryPeerScope(product)) return undefined;
  const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
  const peers = rows.filter(row => String(row.id) !== product.id && String(row.category ?? "") === product.category)
    .sort((a, b) => compare(String(a.id), String(b.id)));
  return peers.find(row => compare(String(row.id), product.id) > 0) ?? peers[0];
}

/** Preserve manual priority and legacy brand normalization. Automatic links circulate among relevant peers instead of always pointing at the newest three. */
export function selectRelatedProductRows(rows: Row[], product: ProductIdentity): Row[] {
  const manualSlugs = new Set(product.relatedProducts ?? []);
  const manual: Row[] = [];
  const fallback: Row[] = [];
  for (const row of rows) {
    if (row.id === product.id) continue;
    if (manualSlugs.has(String(row.slug))) {
      manual.push(row);
      if (manual.length === 3) return manual;
    } else if (
      product.brand &&
      canonicalizeBrand(row.brand) === product.brand &&
      (String(row.category ?? "") || "Uncategorized") === product.category
    ) {
      fallback.push(row);
    }
  }
  // Keep explicitly curated recommendations and the second detail-read order intact.
  if (manual.length || fallback.length <= 3) return [...manual, ...fallback].slice(0, 3);
  // Stable ID order is independent of publication timestamps. The next three
  // matching peers form a ring, giving older relevant inventory a path too.
  const compare = (a: string, b: string) => a < b ? -1 : a > b ? 1 : 0;
  const sorted = [...fallback].sort((a, b) => compare(String(a.id), String(b.id)));
  const next = sorted.findIndex(row => compare(String(row.id), product.id) > 0);
  const start = next < 0 ? 0 : next;
  return [...sorted.slice(start), ...sorted.slice(0, start)].slice(0, 3);
}
