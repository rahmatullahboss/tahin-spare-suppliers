export const SITE_URL = "https://tahinspare.com";
export const SITE_NAME = "Tahin Spare Suppliers";

const TITLE_MAX_LENGTH = 70;
const META_MAX_LENGTH = 160;

export type ProductSeoSource = {
  title: string;
  brand?: string;
  modelNumber?: string;
  partNumber?: string;
  location?: string;
  seoTitle?: string;
  metaDescription?: string;
  focusKeyword?: string;
  imageAlt?: string;
};

export type ResolvedProductSeo = {
  seoTitle: string;
  metaDescription: string;
  focusKeyword: string;
  imageAlt: string;
};

export type ProductIdentitySource = {
  slug?: string;
  title: string;
  modelNumber?: string;
  seoTitle?: string;
  focusKeyword?: string;
};

function cleanText(value: string | undefined): string {
  return value?.replace(/\s+/g, " ").trim() ?? "";
}

function truncateAtWord(value: string, maxLength: number): string {
  const normalized = cleanText(value);
  if (normalized.length <= maxLength) return normalized;

  const slice = normalized.slice(0, maxLength - 1);
  const lastSpace = slice.lastIndexOf(" ");
  const safeSlice = lastSpace >= Math.floor(maxLength * 0.65) ? slice.slice(0, lastSpace) : slice;
  return `${safeSlice.trimEnd()}…`;
}

export function buildDefaultSeoTitle(title: string): string {
  const normalizedTitle = cleanText(title) || "Marine Equipment";
  const suffix = ` | ${SITE_NAME}`;
  const buyerTitle = /\bfor sale\b/i.test(normalizedTitle) ? normalizedTitle : `${normalizedTitle} for Sale`;

  if (`${buyerTitle}${suffix}`.length <= TITLE_MAX_LENGTH) {
    return `${buyerTitle}${suffix}`;
  }

  const maxBuyerTitleLength = TITLE_MAX_LENGTH - suffix.length;
  return `${truncateAtWord(buyerTitle, maxBuyerTitleLength)}${suffix}`;
}

export function buildDefaultMetaDescription(source: Pick<ProductSeoSource, "title" | "location">): string {
  const title = cleanText(source.title) || "Marine equipment";
  const location = cleanText(source.location) || "Bangladesh";
  const description = `${title} available from ${SITE_NAME}, ${location}. Contact us for specifications, current availability, price and worldwide shipping.`;
  return truncateAtWord(description, META_MAX_LENGTH);
}

export function buildDefaultImageAlt(source: Pick<ProductSeoSource, "title" | "modelNumber" | "partNumber">): string {
  const title = cleanText(source.title) || "Marine equipment";
  const modelNumber = cleanText(source.modelNumber);
  const partNumber = cleanText(source.partNumber);
  const identifiers = [
    modelNumber ? `model ${modelNumber}` : "",
    partNumber ? `part ${partNumber}` : ""
  ].filter(Boolean);

  return identifiers.length > 0
    ? `${title}, ${identifiers.join(", ")} product photo`
    : `${title} product photo`;
}

export function resolveProductSeo(source: ProductSeoSource): ResolvedProductSeo {
  return {
    seoTitle: cleanText(source.seoTitle) || buildDefaultSeoTitle(source.title),
    metaDescription: cleanText(source.metaDescription) || buildDefaultMetaDescription(source),
    focusKeyword: cleanText(source.focusKeyword) || cleanText(source.title),
    imageAlt: cleanText(source.imageAlt) || buildDefaultImageAlt(source)
  };
}

function normalizeIdentityCode(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function extractModelCodes(value: string | undefined): Array<{ raw: string; normalized: string; stem: string }> {
  const matches = cleanText(value).match(/\b(?=[a-z0-9/-]{3,}\b)(?=[a-z0-9/-]*[a-z])(?=[a-z0-9/-]*\d)[a-z0-9]+(?:[-/][a-z0-9]+)*\b/gi) ?? [];
  return matches.map((raw) => {
    const normalized = normalizeIdentityCode(raw);
    const stem = normalized.match(/^([a-z]+)\d/)?.[1]
      ?? normalized.match(/^\d+([a-z]+)/)?.[1]
      ?? "";
    return { raw, normalized, stem };
  });
}

export function findProductIdentityConflict(source: ProductIdentitySource): string | undefined {
  const modelCodes = extractModelCodes(source.modelNumber);
  if (modelCodes.length === 0) return undefined;

  const fields = [
    ["slug", source.slug?.replace(/-/g, " ")],
    ["title", source.title],
    ["SEO title", source.seoTitle],
    ["focus keyword", source.focusKeyword]
  ] as const;

  for (const modelCode of modelCodes) {
    for (const [fieldName, fieldValue] of fields) {
      if (!fieldValue) continue;
      const compactField = normalizeIdentityCode(fieldValue);
      if (compactField.includes(modelCode.normalized)) continue;

      const conflictingCode = extractModelCodes(fieldValue).find((candidate) => (
        Boolean(modelCode.stem)
        && candidate.stem === modelCode.stem
        && candidate.normalized !== modelCode.normalized
      ));
      if (conflictingCode) {
        return `Model ${modelCode.raw} conflicts with ${fieldName} model ${conflictingCode.raw}.`;
      }
    }
  }

  return undefined;
}

export function resolveCategorySeo(source: { slug: string; value: string }): { title: string; description: string } {
  if (source.slug === "marine-gearbox") {
    return {
      title: "Marine Gearbox Supplier | Tahin Spare Suppliers",
      description: "Compare marine reduction and reverse gearbox listings by maker and model. Send reduction ratio, engine power and RPM for a quotation."
    };
  }
  if (source.slug === "marine-propulsion-engine") {
    return {
      title: "Marine Propulsion Engine Supplier | Tahin Spare Suppliers",
      description: "Browse marine propulsion engines by maker and model. Send required power, RPM, vessel duty and installation details for a quotation."
    };
  }
  if (source.slug === "hydraulic-deck-crane-equipment") {
    return {
      title: "Marine Deck Crane & Hydraulic Equipment | Tahin Spare Suppliers",
      description: "Browse marine deck crane and hydraulic equipment listings. Send maker, model, load or component specifications for a quotation."
    };
  }
  if (source.slug === "spare-parts") {
    return {
      title: "Marine Spare Parts Supplier | Tahin Spare Suppliers",
      description: "Browse marine engine and equipment spare parts by brand and model. Request specifications, availability, price and worldwide shipping details from Tahin Spare Suppliers."
    };
  }
  if (source.slug === "turbocharger") {
    return {
      title: "Marine Turbocharger Supplier | Tahin Spare Suppliers",
      description: "Find marine exhaust-gas turbocharger listings by maker and model. Send the nameplate, engine model and part number for a quote and availability check."
    };
  }
  if (source.slug === "auxiliary-engine") {
    return {
      title: "Marine Auxiliary Engine Supplier | Tahin Spare Suppliers",
      description: "Browse marine auxiliary diesel engine listings. Send maker, model, rated power, RPM and application for a quotation and availability check."
    };
  }
  if (source.slug === "marine-generator-set") {
    return {
      title: "Marine Generator Set Supplier | Tahin Spare Suppliers",
      description: "Browse shipboard gensets by engine and alternator model. Request a quote with kVA, voltage, frequency, RPM and duty requirements."
    };
  }
  if (source.slug === "alternator") {
    return {
      title: "Marine Alternator Supplier | Tahin Spare Suppliers",
      description: "Browse marine and industrial alternator listings. Send maker, model, kVA, voltage, frequency and mounting details for a quotation."
    };
  }
  if (source.slug === "navigation-equipment") {
    return {
      title: "Marine Navigation & Automation | Tahin Spare Suppliers",
      description: "Browse marine navigation and automation equipment by maker and model. Request a quote with part number, revision and interface requirements."
    };
  }
  if (source.slug === "marine-pump") {
    return {
      title: "Marine Pump Supplier | Shipboard Pumps | Tahin Spare Suppliers",
      description: "Browse marine pump listings for cooling, seawater and other shipboard duties. Send maker, model, flow and head for a quote and compatibility check."
    };
  }
  return {
    title: `${source.value} Supplier & Exporter | ${SITE_NAME}`,
    description: `Browse current ${source.value} listings by brand and model. Request specifications, condition, availability, price and worldwide shipping from ${SITE_NAME}.`
  };
}

export function resolveBrandInventorySeo(brand: string, categories: readonly string[]): { title: string; description: string; heading: string } {
  const name = cleanText(brand) || "Marine";
  const groups = new Set(categories.map(toUrlSlug));
  const equipment = groups.size === 1 && (groups.has("diesel-gas-generator-set") || groups.has("diesel-generator-set"))
    ? "Generator Sets"
    : groups.size === 1 && groups.has("turbocharger") ? "Marine Turbochargers"
    : groups.size === 1 && groups.has("marine-pump") ? "Marine Pumps"
    : groups.size === 1 && groups.has("spare-parts") ? "Marine Spare Parts"
    : groups.size === 1 && (groups.has("marine-propulsion-engine") || groups.has("auxiliary-engine")) ? "Marine Engines"
    : groups.has("marine-propulsion-engine") && groups.has("spare-parts") ? "Marine Engines & Spare Parts"
    : "Marine Equipment Listings";
  const heading = `${name} ${equipment}`;
  const suffix = ` | ${SITE_NAME}`;
  return {
    title: truncateAtWord(heading, TITLE_MAX_LENGTH - suffix.length) + suffix,
    description: truncateAtWord(`Browse listed ${name} ${equipment.toLowerCase()}. Send your model, part number or technical requirements for a current quotation and availability check.`, META_MAX_LENGTH),
    heading
  };
}


export type BrandBuyerSeo = ReturnType<typeof resolveBrandInventorySeo> & {
  subtitle?: string;
  enquiryPrompt?: string;
};

/** Only specialize known buyer intent while the matching catalogue evidence exists. */
export function resolveBrandBuyerSeo(
  brand: string,
  products: readonly { slug: string; category: string }[]
): BrandBuyerSeo {
  const fallback = resolveBrandInventorySeo(brand, products.map(product => product.category));
  const key = toUrlSlug(brand);
  const slugs = new Set(products.map(product => product.slug));
  const groups = new Set(products.map(product => toUrlSlug(product.category)));
  if (key === "iop-marine-obel-p-products-made-in-denmark" && slugs.has("iop-marine-hpu-1500-high-pressure-hydraulic-pump")) {
    return {
      title: "IOP Marine HPU 1500 | Obel P Products | Tahin Spare Suppliers",
      description: "Browse IOP Marine (Obel P Products) HPU 1500 hydraulic power unit. Request a quote with rated pressure, flow, connections and nameplate details.",
      heading: "IOP Marine / Obel P Products Hydraulic Equipment",
      subtitle: "Explore the listed HPU 1500 hydraulic power unit and request current condition, availability and a quotation.",
      enquiryPrompt: "Send the exact HPU model, serial number, required pressure and flow, connection details and nameplate photos. The model number alone does not establish the rated pressure. For other units or parts, request an availability check."
    };
  }
  if (key === "mitsubishi" && groups.has("marine-propulsion-engine") && groups.has("spare-parts")) {
    return {
      title: "Mitsubishi Marine Engines & Spare Parts | Request Quote",
      description: "Compare listed Mitsubishi marine engines and spare parts. Send engine model, serial number, part number or required power for price and fitment checks.",
      heading: "Mitsubishi Marine Engines & Spare Parts",
      subtitle: "Browse Mitsubishi marine equipment listings and request pricing, compatibility and current availability for your required model.",
      enquiryPrompt: "For engines, send the exact model, rated power, RPM and gearbox requirements. For replacement parts, send engine serial and part numbers. Request item-specific photos and documentation; prices and condition depend on the offered item."
    };
  }
  if (key === "doosan" && slugs.has("doosan-350kw-diesel-generator-set") && groups.size === 1 &&
      (groups.has("diesel-gas-generator-set") || groups.has("diesel-generator-set"))) {
    return {
      title: "Doosan Diesel Generator Sets | Request Quote",
      description: "Browse the listed Doosan diesel generator. Need Doosan engine parts? Send the model and part number for an enquiry; confirm current availability.",
      heading: "Doosan Diesel Generator Sets",
      subtitle: "View the listed Doosan generator. For engine spare parts not shown here, send a separate sourcing enquiry.",
      enquiryPrompt: "For a generator, send the engine and alternator models, required kW or kVA, voltage, frequency and duty. For spare parts, send the engine serial and exact part number. A sourcing enquiry is not a confirmation of stock."
    };
  }
  return fallback;
}

export type CategoryBuyerGuide = Readonly<{
  href: string;
  title: string;
  prompt: string;
}>;

const CATEGORY_BUYER_GUIDES: Readonly<Record<string, CategoryBuyerGuide>> = Object.freeze({
  "spare-parts": {
    href: "/blog/marine-spare-parts-identification-checklist",
    title: "Marine spare-parts identification checklist",
    prompt: "Need help checking maker, model and part numbers?"
  },
  "turbocharger": {
    href: "/blog/how-to-identify-marine-turbocharger",
    title: "Marine turbocharger identification guide",
    prompt: "Not sure which turbocharger or component fits?"
  },
  "marine-pump": {
    href: "/blog/marine-spare-parts-identification-checklist",
    title: "Marine equipment and pump component identification checklist",
    prompt: "Need to identify a pump or replacement component?"
  },
  "marine-gearbox": {
    href: "/blog/marine-gearbox-identification-checklist",
    title: "Marine gearbox identification checklist",
    prompt: "Checking gearbox ratio, rotation and serial number?"
  },
  "auxiliary-engine": {
    href: "/blog/reconditioned-marine-engine-buying-checklist",
    title: "Marine engine condition and buying checklist",
    prompt: "Comparing an auxiliary engine quotation and documented condition?"
  },
  "marine-propulsion-engine": {
    href: "/blog/reconditioned-marine-engine-buying-checklist",
    title: "Reconditioned marine-engine buying checklist",
    prompt: "Comparing the condition and scope of a reconditioned engine?"
  },
  "hydraulic-deck-crane-equipment": {
    href: "/blog/marine-hydraulic-power-unit-hpu-quote-checklist",
    title: "Hydraulic power-unit quote checklist",
    prompt: "Enquiring about a hydraulic power unit?"
  }
});

export function resolveCategoryBuyerGuide(slug: string): CategoryBuyerGuide | undefined {
  return CATEGORY_BUYER_GUIDES[slug];
}


export function resolveAdditionalProductBuyerLinks(slug: string): { categoryHref: string; categoryLabel: string; heading: string; copy: string; guide: CategoryBuyerGuide } | undefined {
  if (!["spare-parts", "auxiliary-engine", "marine-pump", "marine-gearbox"].includes(slug)) return undefined;
  const guide = resolveCategoryBuyerGuide(slug);
  if (!guide) return undefined;
  if (slug === "spare-parts") return {
    categoryHref: "/category/spare-parts",
    categoryLabel: "Browse marine spare parts by maker and model",
    heading: "Check marine spare-parts identification",
    copy: "Send the equipment model, serial number, exact part reference and quantity for an enquiry. Similar appearance or a shared model family does not establish compatibility.",
    guide
  };
  if (slug === "marine-pump") return {
    categoryHref: "/category/marine-pump",
    categoryLabel: "Browse marine pump and test equipment listings",
    heading: "Compare marine pump requirements",
    copy: "For a pump, identify the maker, model, liquid, required flow and head or pressure. For hydraulic power units or fuel-valve test equipment, send the exact equipment reference and relevant pressure and connection requirements. Confirm configuration and current condition before ordering.",
    guide
  };
  if (slug === "marine-gearbox") return {
    categoryHref: "/category/marine-gearbox",
    categoryLabel: "Browse marine reduction and reverse gearboxes",
    heading: "Check gearbox ratio and fitment",
    copy: "Send the gearbox model, serial number, reduction ratio, input power and RPM, rotation and coupling details. A similar model name or ratio does not establish compatibility.",
    guide
  };
  return {
    categoryHref: "/category/auxiliary-engine",
    categoryLabel: "Browse marine auxiliary engine listings",
    heading: "Compare auxiliary engine specifications",
    copy: "Confirm the exact engine model, serial number, output, RPM, driven equipment and included accessories. Request the offered unit's current condition and any available test evidence.",
    guide
  };
}

/** Use existing primary and secondary catalogue assignments, deduplicated in order. */
export function resolveProductBuyerLinkGroups(categorySlugs: readonly string[]) {
  const unique = [...new Set(categorySlugs)];
  return unique.flatMap(slug => {
    const links = resolveAdditionalProductBuyerLinks(slug);
    return links ? [{ slug, ...links }] : [];
  });
}

const LEGACY_PRODUCT_REDIRECTS: Readonly<Record<string, string>> = Object.freeze({
  "connecting-rod-for-man-b-w-5l-16-24": "/products/man-b-w-5l16-24-genuine-spare-parts-5l-6l",
  "cummins-vta-28-d-m-marine-engine-815hp": "/products/cummins-vta28-dm-815hp-marine-engine",
  "yanmar-nz62-hydraulic-governor-for-sale": "/products/yanmar-nz61-hydraulic-governor-for-sale"
});

export function resolveLegacyProductRedirect(slug: string | undefined): string | undefined {
  const normalizedSlug = cleanText(slug).toLowerCase();
  return normalizedSlug ? LEGACY_PRODUCT_REDIRECTS[normalizedSlug] : undefined;
}

export function toUrlSlug(value: string): string {
  return cleanText(value)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function schemaConditionUrl(condition: string | undefined): string | undefined {
  const normalized = cleanText(condition).toLowerCase();
  if (!normalized) return undefined;
  if (/\b(new|unused)\b/.test(normalized)) return "https://schema.org/NewCondition";
  if (/recondition|refurbish|overhaul/.test(normalized)) return "https://schema.org/RefurbishedCondition";
  if (/used|as removed|second[- ]hand/.test(normalized)) return "https://schema.org/UsedCondition";
  return undefined;
}

export function parseRelatedProductSlugs(value: unknown): string[] {
  if (Array.isArray(value)) {
    return [...new Set(value.filter((item): item is string => typeof item === "string").map(toUrlSlug).filter(Boolean))];
  }

  if (typeof value !== "string" || value.trim().length === 0) return [];

  try {
    const parsed: unknown = JSON.parse(value);
    if (Array.isArray(parsed)) return parseRelatedProductSlugs(parsed);
  } catch {
    // Support the admin's comma-separated fallback and legacy text values.
  }

  return [...new Set(value.split(",").map(toUrlSlug).filter(Boolean))];
}

export function stringifyRelatedProductSlugs(value: unknown): string {
  return JSON.stringify(parseRelatedProductSlugs(value));
}

export function absoluteUrl(pathOrUrl: string): string {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const path = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
  return `${SITE_URL}${path}`;
}
