// Small post-deploy check; no Search Console or mutation requests.
function attribute(tag, name) {
  return tag.match(new RegExp("\\b" + name + "\\s*=\\s*([\"'])([^]*?)\\1", "i"))?.[2]?.trim() ?? "";
}

export function readMetadata(html) {
  const meta = html.match(/<meta\b[^>]*>/gi) ?? [];
  const links = html.match(/<link\b[^>]*>/gi) ?? [];
  return {
    title: html.match(/<title\b[^>]*>([^]*?)<\/title>/i)?.[1]?.trim() ?? "",
    description: attribute(meta.find(tag => attribute(tag, "name").toLowerCase() === "description") ?? "", "content"),
    canonical: attribute(links.find(tag => attribute(tag, "rel").toLowerCase() === "canonical") ?? "", "href"),
  };
}

export async function checkCatalogueFreshness(url, fetchImpl = fetch) {
  async function read(fresh) {
    const response = await fetchImpl(url, {
      redirect: "manual",
      headers: fresh ? { "Cache-Control": "no-cache" } : {},
      signal: AbortSignal.timeout(10000),
    });
    if (response.status !== 200 || !response.headers.get("Content-Type")?.toLowerCase().includes("text/html")) {
      throw new Error("Expected HTTP 200 HTML");
    }
    const metadata = readMetadata(await response.text());
    if (Object.values(metadata).some(value => !value)) throw new Error("Missing SEO metadata");
    if (new URL(metadata.canonical).href !== new URL(url).href) throw new Error("Canonical URL mismatch");
    return { metadata, cache: response.headers.get("X-Tahin-Catalogue-Cache") };
  }
  const ordinary = await read(false);
  const fresh = await read(true);
  if (!["HIT", "MISS"].includes(ordinary.cache)) throw new Error("Catalogue cache header missing");
  if (fresh.cache !== null) throw new Error("Fresh request did not bypass catalogue cache");
  for (const field of ["title", "description", "canonical"]) {
    if (ordinary.metadata[field] !== fresh.metadata[field]) throw new Error("Cached SEO " + field + " differs from fresh response");
  }
  return ordinary.cache;
}
