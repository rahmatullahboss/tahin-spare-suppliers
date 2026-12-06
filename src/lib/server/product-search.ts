import type { DatabaseReader } from "./pg-adapter.ts";
import { mapProductSummary, type ProductSummary } from "./product-summary.ts";

export const PRODUCT_SEARCH_LIMIT = 24;
export const PRODUCT_SEARCH_MAX_LENGTH = 80;

export function normalizeProductSearch(value: string | null): string | null {
  if (value === null || value.length > PRODUCT_SEARCH_MAX_LENGTH) return null;
  const query = value.trim().replace(/\s+/g, " ");
  if (query.length < 2 || !/[a-z0-9]/i.test(query)) return null;
  return query;
}

export async function readProductSearch(sql: DatabaseReader, raw: string): Promise<{products: ProductSummary[]; hasMore: boolean}> {
  const query = normalizeProductSearch(raw);
  if (!query) return {products: [], hasMore: false};
  // Only allow literal, bounded identifier tokens in the technical-specification
  // match. Never treat visitor input as a LIKE wildcard or regex expression.
  const identifier = /^[a-z0-9][a-z0-9-]{5,79}$/i.test(query) && /\d/.test(query)
    ? "(^|[^a-z0-9-])" + query.toLowerCase() + "($|[^a-z0-9-])"
    : null;
  const rows = await sql.query(`
    SELECT p.id, p.slug, p.name, p.short_description, p.image_url, p.updated_at,
           p.category, p.subcategory, p.brand, p.model_number, p.part_number, p.image_alt
    FROM products p
    WHERE strpos(lower(concat_ws(' ', p.name, p.brand, p.model_number, p.part_number, p.category)), lower($1)) > 0
       OR ($2::text IS NOT NULL AND lower(COALESCE(p.technical_specifications, '')) ~ $2)
    ORDER BY CASE
      WHEN lower(trim(COALESCE(p.part_number, ''))) = lower($1) THEN 0
      WHEN lower(trim(COALESCE(p.model_number, ''))) = lower($1) THEN 1
      WHEN $2::text IS NOT NULL AND lower(COALESCE(p.technical_specifications, '')) ~ $2 THEN 2
      ELSE 3 END,
      p.updated_at DESC, p.id ASC
    LIMIT 25
  `, [query, identifier]);
  return {products: rows.slice(0, PRODUCT_SEARCH_LIMIT).map(mapProductSummary), hasMore: rows.length > PRODUCT_SEARCH_LIMIT};
}
