import { pathToFileURL } from "node:url";
import { writeFile } from "node:fs/promises";
import { createSearchConsoleClient, DEFAULT_SITE_URL, DEFAULT_ALLOWED_ORIGIN } from "./search-console-client.mjs";
import { extractSitemapUrls } from "./seo-growth-snapshot.mjs";

export function productUrls(xml, origin) {
  return [...new Set(extractSitemapUrls(xml).map(value => new URL(value)).filter(url =>
    url.origin === origin && !url.search && !url.hash &&
    /^\/(?:en\/)?products\/[^/]+\/?$/.test(url.pathname)
  ).map(url => url.href))];
}

export function classifyInspection(status) {
  if (!status) return "unavailable";
  if (status.verdict === "PASS") return "indexed";
  if (status.pageFetchState === "SERVER_ERROR") return "server_error";
  const coverage = status.coverageState ?? "";
  if (/discovered.*(?:not indexed|currently not indexed)/i.test(coverage)) return "discovered_not_indexed";
  if (/crawled.*(?:not indexed|currently not indexed)/i.test(coverage)) return "crawled_not_indexed";
  if (/unknown to google/i.test(coverage)) return "unknown_to_google";
  return "other_or_unconfirmed";
}

export async function inspectProducts(client, urls, siteUrl, { limit = 200, concurrency = 2, offset = 0, exactCanonicalPaths = false } = {}) {
  if (!Number.isInteger(offset) || offset < 0 || offset >= urls.length || !Number.isInteger(limit) || limit < 1 || limit > 200 || !Number.isInteger(concurrency) || concurrency < 1 || concurrency > 4) {
    throw new Error("Inspection offset must select an existing URL, limit 1–200 and concurrency 1–4");
  }
  // The shared client normalizes trailing slashes. Do not inspect a different canonical URL.
  if (!exactCanonicalPaths && urls.some(url => new URL(url).pathname.endsWith("/"))) throw new Error("Exact trailing-slash inspection requires an exact-path adapter");
  let cursor = offset;
  let stopStatus = null;
  const rows = urls.map(url => ({ url, status: "not_inspected" }));
  const count = Math.min(urls.length, offset + limit);
  async function worker() {
    while (!stopStatus && cursor < count) {
      const index = cursor++;
      const url = urls[index];
      try {
        const payload = await client.inspectUrl(url, siteUrl, "en-US");
        const result = payload.inspectionResult?.indexStatusResult;
        rows[index] = { url, status: classifyInspection(result),
          verdict: result?.verdict ?? null, coverageState: result?.coverageState ?? null,
          pageFetchState: result?.pageFetchState ?? null, lastCrawlTime: result?.lastCrawlTime ?? null,
          googleCanonical: result?.googleCanonical ?? null, userCanonical: result?.userCanonical ?? null };
      } catch (error) {
        const httpStatus = Number(error?.status) || null;
        rows[index] = { url, status: "inspection_failed", httpStatus };
        if ([401, 403, 429].includes(httpStatus)) stopStatus = httpStatus;
      }
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, count - offset) }, worker));
  return { stopStatus, rows, counts: rows.reduce((acc, row) => {
    acc[row.status] = (acc[row.status] ?? 0) + 1;
    return acc;
  }, {}) };
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes("--help")) {
    console.log("Usage: npm run seo:index-status -- --sitemap URL --output FILE [--limit 200] [--offset 0] [--concurrency 2]. Uses existing GSC_SITE_URL, GSC_ALLOWED_ORIGIN and GSC_TOKEN_FILE configuration.");
    return;
  }
  const options = {};
  for (let i = 0; i < args.length; i += 2) {
    if (!["--sitemap","--output","--limit","--offset","--concurrency"].includes(args[i]) || !args[i+1] || args[i+1].startsWith("--")) throw new Error("Invalid arguments; use --help");
    options[args[i]] = args[i+1];
  }
  const siteUrl = process.env.GSC_SITE_URL || DEFAULT_SITE_URL;
  const origin = new URL(process.env.GSC_ALLOWED_ORIGIN || DEFAULT_ALLOWED_ORIGIN).origin;
  const sitemap = new URL(options["--sitemap"] || origin + "/sitemap.xml");
  if (sitemap.origin !== origin || sitemap.protocol !== "https:") throw new Error("Sitemap must be on the configured HTTPS origin");
  const client = createSearchConsoleClient(process.env, (url, init = {}) => fetch(url, { ...init, signal: AbortSignal.timeout(20000) }));
  const sites = await client.listSites();
  if (!(sites.siteEntry ?? []).some(site => site.siteUrl === siteUrl && ["siteOwner","siteFullUser","siteRestrictedUser"].includes(site.permissionLevel))) throw new Error("Configured property is not accessible");
  const response = await fetch(sitemap, { redirect: "error", signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error("Sitemap fetch failed");
  const xml = await response.text();
  if (/<sitemapindex\b/i.test(xml)) throw new Error("Specify the direct product-containing sitemap, not the sitemap index");
  const urls = productUrls(xml, origin);
  if (!urls.length) throw new Error("No product URLs found; check sitemap and origin");
  const results = await inspectProducts(client, urls, siteUrl, { limit: Number(options["--limit"] || 200), offset: Number(options["--offset"] || 0), concurrency: Number(options["--concurrency"] || 2) });
  const report = { generatedAt: new Date().toISOString(), siteUrl, sitemap: sitemap.href, total: urls.length, source: "Google URL Inspection API (last indexed crawl, not live fetch)", ...results };
  const json = JSON.stringify(report, null, 2) + "\n";
  if (options["--output"]) await writeFile(options["--output"], json, { mode: 0o600 });
  else process.stdout.write(json);
  if (results.rows.some(row => ["inspection_failed", "not_inspected", "unavailable"].includes(row.status))) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    // Avoid logging raw OAuth responses or file paths.
    console.error("Index inspection failed", Number(error?.status) || "", error?.name === "SearchConsoleError" ? "Search Console request rejected" : "Check configuration, sitemap and output path");
    process.exitCode = 1;
  });
}
