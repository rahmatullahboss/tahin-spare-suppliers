import { normalizeVerificationDate, resolvePublicAvailability } from "./inventory-quality.ts";

type ReviewInput = {
  title?: string;
  model?: string;
  brand?: string;
  partNumber?: string;
  availability?: string;
  availabilityVerifiedAt?: string;
  condition?: string;
  conditionVerifiedAt?: string;
  specifications?: string;
  excerpt?: string;
  body?: string;
  seoTitle?: string;
  metaDescription?: string;
};
export type ProductQualityWarning = { code: string; message: string };

export function reviewProductQuality(input: ReviewInput, now = new Date(), maxAgeDays = 30): ProductQualityWarning[] {
  const warnings: ProductQualityWarning[] = [];
  const add = (code: string, message: string) => warnings.push({ code, message });
  if (!input.brand?.trim()) add("brand", "Add the confirmed manufacturer or brand.");
  if (!input.model?.trim()) add("model", "Add the exact model from the product label or source record.");
  if (!input.specifications?.trim()) add("specifications", "Technical specifications field is empty. Check existing details and add only confirmed specifications.");
  if (!input.excerpt?.trim()) add("summary", "Add a concise, factual product summary.");
  const stock = resolvePublicAvailability({ availability: input.availability, verifiedAt: input.availabilityVerifiedAt, now, maxAgeDays });
  const terminal = /\b(sold|out of stock|unavailable|not available|discontinued)\b/i.test(input.availability ?? "");
  const fields = [
    ["product name", input.title], ["summary", input.excerpt], ["details", input.body],
    ["technical specifications", input.specifications], ["SEO title", input.seoTitle], ["meta description", input.metaDescription],
  ] as const;
  // Advisory phrase detection only; quotations, historical statements and negations
  // may match. Never infer stock or silently rewrite the seller's source text.
  const positiveWording = /\b(?:ready[\s-]+to[\s-]+ship|ready stock|in stock|immediate shipment)\b/i;
  const flagged = fields.filter(([,value]) => positiveWording.test(value ?? "")).map(([name]) => name);
  if (!stock.positive && (flagged.length || (!terminal && /\b(verified|in stock|available|ready)\b/i.test(input.availability ?? "")))) {
    add("stock", "Review stock wording" + (flagged.length ? " in " + flagged.join(", ") : "") + ". Current positive availability is not verified; confirm physical stock or use enquiry-based wording.");
  }
  const conditionDate = normalizeVerificationDate(input.conditionVerifiedAt);
  if (input.condition?.trim() && (!conditionDate || Date.parse(conditionDate + "T00:00:00Z") > now.getTime())) {
    add("condition", "Condition verification date is missing or invalid. Set it only after a real condition check.");
  }
  const scientific = /(?:^|[^a-z0-9.])\d+(?:\.\d+)?e\+\d+(?![a-z0-9])/i;
  if ([input.partNumber, input.specifications, input.body].some(value => scientific.test(value ?? ""))) {
    add("identifier", "Possible scientific-notation identifier. Compare with the original part-number record; do not reconstruct missing digits.");
  }
  return warnings;
}
