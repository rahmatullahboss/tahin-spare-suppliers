import { pathToFileURL } from "node:url";
import { writeFile } from "node:fs/promises";
import { createSearchConsoleClient } from "./search-console-client.mjs";
import { extractSitemapUrls } from "./seo-growth-snapshot.mjs";
import { inspectProducts } from "./seo-product-index-status.mjs";

const origin = "https://arktrading.co.jp";
const property = "sc-domain:arktrading.co.jp";
const sitemap = origin + "/dynamic-sitemap.xml";

export function isInventoryCandidate(value) {
  try {
    const u = new URL(value);
    return u.origin === origin && !u.username && !u.password && !u.search && !u.hash &&
      /^\/(?:en\/)?inventory\/[^/]+\/$/.test(u.pathname);
  } catch { return false; }
}
function attribute(tag, name) {
  return [...tag.matchAll(/([\w:-]+)\s*=\s*(["'])([^]*?)\2/g)]
    .find(m => m[1].toLowerCase() === name)?.[3]?.trim() ?? "";
}
export function classifyInventoryPage(html, url) {
  const meta = [...html.matchAll(/<meta\b[^>]*>/gi)].map(m => m[0]);
  const type = attribute(meta.find(tag => attribute(tag, "property") === "og:type") ?? "", "content");
  const links = [...html.matchAll(/<link\b[^>]*>/gi)].map(m => m[0]);
  const canonical = attribute(links.find(tag => attribute(tag, "rel") === "canonical") ?? "", "href");
  if (canonical !== url) return "canonical_mismatch";
  if (type === "product") return "product";
  if (type === "website") return "taxonomy";
  return "unclassified";
}

export async function discoverArkProducts(fetchImpl = fetch) {
  const response = await fetchImpl(sitemap, { redirect: "error", signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error("Ark sitemap unavailable");
  const candidates = [...new Set(extractSitemapUrls(await response.text()).filter(isInventoryCandidate))];
  const rows = new Array(candidates.length);
  let i = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (i < candidates.length) {
      const index = i++;
      const url = candidates[index];
      try {
        const r = await fetchImpl(url, { redirect: "manual", signal: AbortSignal.timeout(12000) });
        rows[index] = { url, status: r.status === 200 ? classifyInventoryPage(await r.text(), url) : "http_error" };
      } catch { rows[index] = { url, status: "fetch_error" }; }
    }
  }));
  return { candidates: rows.length, products: rows.filter(r => r.status === "product").map(r => r.url),
    taxonomy: rows.filter(r => r.status === "taxonomy").length,
    unresolved: rows.filter(r => !["product", "taxonomy"].includes(r.status)) };
}

export function exactArkAdapter(client) {
  return { async inspectUrl(url, siteUrl, languageCode = "en-US") {
    if (siteUrl !== property || !isInventoryCandidate(url)) throw new Error("Invalid Ark inspection scope");
    return client.request("https://searchconsole.googleapis.com/v1/urlInspection/index:inspect", {
      method: "POST", body: JSON.stringify({ inspectionUrl: url, siteUrl, languageCode }),
    });
  }};
}

async function main() {
  const args = process.argv.slice(2);
  const options = {};
  for (let i = 0; i < args.length; i += 2) {
    if (!["--offset","--limit","--output"].includes(args[i]) || !args[i+1]) throw new Error("Usage: --offset N --limit N --output FILE");
    options[args[i]] = args[i+1];
  }
  const client = createSearchConsoleClient({ ...process.env, GSC_SITE_URL: property, GSC_ALLOWED_ORIGIN: origin },
    (url, init = {}) => fetch(url, { ...init, signal: AbortSignal.timeout(20000) }));
  const sites = await client.listSites();
  if (!(sites.siteEntry ?? []).some(s => s.siteUrl === property && ["siteOwner","siteFullUser","siteRestrictedUser"].includes(s.permissionLevel))) throw new Error("Ark property is not accessible");
  const discovery = await discoverArkProducts();
  if (!discovery.products.length || discovery.unresolved.length) throw new Error("Inventory discovery incomplete; retry before inspecting");
  const results = await inspectProducts(exactArkAdapter(client), discovery.products, property, {
    offset: Number(options["--offset"] || 0), limit: Number(options["--limit"] || 8), concurrency: 4, exactCanonicalPaths: true,
  });
  const report = { generatedAt: new Date().toISOString(), property, sitemap, inventoryCandidates: discovery.candidates,
    taxonomyExcluded: discovery.taxonomy, productUrls: discovery.products.length, ...results };
  const json = JSON.stringify(report, null, 2) + "\n";
  if (options["--output"]) await writeFile(options["--output"], json, { mode: 0o600 });
  else process.stdout.write(json);
  if (results.rows.some(r => ["not_inspected","inspection_failed","unavailable"].includes(r.status))) process.exitCode = 1;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(() => { console.error("Ark inspection failed; check property access, discovery, or options"); process.exitCode = 1; });
}
