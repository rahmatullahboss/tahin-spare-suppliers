import type { DatabaseReader } from "./pg-adapter.ts";
import { hasCategoryPeerScope, selectCategoryPeer, selectRelatedProductRows } from "./related-product-rows.ts";
import { mapProductSummary, type ProductSummary } from "./product-summary.ts";

export async function readRelatedProductSummaries(sql: DatabaseReader, product: { id: string; brand?: string; category?: string; relatedProducts?: string[] }): Promise<ProductSummary[]> {
  const slugs = product.relatedProducts ?? [];
  if (slugs.length === 0 && !product.brand && !hasCategoryPeerScope(product)) return [];
  // Preserve the newest-1000 candidate window and manual/same-brand semantics.
  // The category neighbor reuses the same bounded candidate read.
  const rows = await sql.query(`
    SELECT recent.* FROM (
      SELECT p.id, p.slug, p.updated_at, p.category, p.brand
      FROM products p ORDER BY p.updated_at DESC LIMIT 1000
    ) recent
    WHERE recent.id <> $1
      AND (recent.slug = ANY($2::text[]) OR
           ($3::boolean AND COALESCE(NULLIF(recent.category, ''), 'Uncategorized') = $4))
    ORDER BY recent.updated_at DESC
  `, [product.id, slugs, Boolean(product.brand) || hasCategoryPeerScope(product), product.category ?? ""]);
  const selected = selectRelatedProductRows(rows, product);
  const neighbor = selectCategoryPeer(rows, product);
  const ids = selected.map(row => String(row.id));
  const extraId = neighbor && !ids.includes(String(neighbor.id)) ? String(neighbor.id) : undefined;
  if (extraId) ids.push(extraId);
  if (!ids.length) return [];
  const details = await sql.query(`
    SELECT p.id, p.slug, p.name, p.short_description, p.image_url, p.updated_at,
           p.category, p.subcategory, p.brand, p.model_number, p.part_number, p.image_alt
    FROM products p WHERE p.id = ANY($1::text[])
  `, [ids]);
  const detailsById = new Map(details.map(row => [String(row.id), row]));
  // Recheck the matching authority after the second read in case a product
  // changed or was removed between the two statements.
  const ordered = ids.filter(id => id !== extraId).flatMap(id => {
    const row = detailsById.get(id);
    return row ? [row] : [];
  });
  const related = selectRelatedProductRows(ordered, product).map(mapProductSummary);
  const extra = extraId ? detailsById.get(extraId) : undefined;
  if (extra && selectCategoryPeer([extra], product)) related.push(mapProductSummary(extra));
  return related;
}

