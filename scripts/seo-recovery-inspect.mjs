import { readFile, open } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { createSearchConsoleClient } from "./search-console-client.mjs";
import { inspectProducts } from "./seo-product-index-status.mjs";
import { exactArkAdapter, isInventoryCandidate } from "./seo-ark-index-status.mjs";
import { parseRecoveryCsv } from "./seo-recovery-compare.mjs";

const sites = {
  tahin: { property: "sc-domain:tahinspare.com", origin: "https://tahinspare.com" },
  ark: { property: "sc-domain:arktrading.co.jp", origin: "https://arktrading.co.jp" },
};

export function planRecoveryBatch(baseline, site, offset, limit) {
  const config = sites[site];
  if (!config || !Object.hasOwn(sites, site)) throw new Error("Unknown recovery site");
  const urls = baseline.map(row => row.url);
  if (!urls.length || new Set(urls).size !== urls.length) throw new Error("Empty or duplicate recovery baseline");
  for (const value of urls) {
    const url = new URL(value);
    if (url.origin !== config.origin || url.search || url.hash || url.username || url.password ||
      !(site === "ark" ? isInventoryCandidate(value) : /^\/products\/[^/]+$/.test(url.pathname))) {
      throw new Error("Recovery baseline contains an out-of-scope URL");
    }
  }
  if (!Number.isInteger(offset) || offset < 0 || offset >= urls.length || !Number.isInteger(limit) || limit < 1 || limit > 20) throw new Error("Use a valid offset and batch size 1–20");
  return { ...config, urls: urls.slice(offset, offset + limit), offset, total: urls.length };
}

export async function inspectRecoveryBatch(plan, site, client) {
  const result = await inspectProducts(site === "ark" ? exactArkAdapter(client) : client,
    plan.urls, plan.property, { limit: plan.urls.length, concurrency: 4, exactCanonicalPaths: site === "ark" });
  return { generatedAt: new Date().toISOString(), property: plan.property, offset: plan.offset,
    baselineTotal: plan.total, ...result };
}

async function main() {
  const args = process.argv.slice(2);
  const options = {};
  for (let i = 0; i < args.length; i += 2) {
    if (!["--site", "--baseline", "--offset", "--limit", "--output"].includes(args[i]) || !args[i+1]) throw new Error("Usage: --site tahin|ark --baseline CSV --offset N --limit N --output JSON");
    options[args[i]] = args[i+1];
  }
  if (!options["--output"] || !options["--baseline"]) throw new Error("Baseline and new output file required");
  const site = options["--site"];
  const plan = planRecoveryBatch(parseRecoveryCsv(await readFile(options["--baseline"], "utf8")), site, Number(options["--offset"] ?? 0), Number(options["--limit"] ?? 16));
  // Refuse to overwrite an existing batch before issuing any API request.
  const output = await open(options["--output"], "wx", 0o600);
  try {
    const client = createSearchConsoleClient({ ...process.env, GSC_SITE_URL: plan.property, GSC_ALLOWED_ORIGIN: plan.origin },
      (url, init = {}) => fetch(url, { ...init, signal: AbortSignal.timeout(20000) }));
    const access = await client.listSites();
    if (!(access.siteEntry ?? []).some(entry => entry.siteUrl === plan.property && ["siteOwner","siteFullUser","siteRestrictedUser"].includes(entry.permissionLevel))) throw new Error("Recovery property unavailable");
    const report = await inspectRecoveryBatch(plan, site, client);
    await output.writeFile(JSON.stringify(report, null, 2) + "\n");
    console.log(JSON.stringify({ property: plan.property, offset: plan.offset, counts: report.counts, stopStatus: report.stopStatus }));
    if (report.rows.some(row => ["inspection_failed","not_inspected","unavailable"].includes(row.status))) process.exitCode = 1;
  } finally { await output.close(); }
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch(() => {
  console.error("Recovery batch failed. Check scope, access and unused output filename.");
  process.exitCode = 1;
});
