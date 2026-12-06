import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const origins = {
  "https://tahinspare.com": "sc-domain:tahinspare.com",
  "https://arktrading.co.jp": "sc-domain:arktrading.co.jp",
};
const statuses = new Set(["indexed", "server_error", "unknown_to_google", "discovered_not_indexed", "crawled_not_indexed", "other_or_unconfirmed"]);
function propertyFor(url) {
  const u = new URL(url);
  if (!origins[u.origin] || u.username || u.password || u.search || u.hash) throw new Error("Invalid recovery URL");
  return origins[u.origin];
}
export function parseRecoveryCsv(text) {
  // Recovery CSVs contain canonical URLs, status, optional crawl time and an optional fourth field.
  const [header, ...lines] = text.trim().split(/\r?\n/);
  if (!/^url,(google_status|status),last_crawl_(utc|time)(,.*)?$/.test(header)) throw new Error("Unexpected recovery CSV header");
  return lines.map(line => {
    const [url, status, lastCrawlTime] = line.split(",");
    propertyFor(url);
    if (!statuses.has(status)) throw new Error("Invalid baseline status");
    return { url, status, lastCrawlTime: lastCrawlTime || null };
  });
}
export function compareRecovery(baseline, reports) {
  const previous = new Map(baseline.map(row => [row.url, row]));
  if (!baseline.length || previous.size !== baseline.length) throw new Error("Baseline empty or duplicate URL");
  const observed = new Map();
  for (const report of reports) {
    for (const row of report.rows) {
      if (!previous.has(row.url) || propertyFor(row.url) !== report.property || observed.has(row.url)) throw new Error("Unexpected, cross-property or duplicate report URL");
      if (!statuses.has(row.status)) throw new Error("Incomplete or failed inspection");
      observed.set(row.url, row);
    }
  }
  if (observed.size !== previous.size) throw new Error("Incomplete recovery comparison");
  const byProperty = {};
  for (const before of baseline) {
    const after = observed.get(before.url);
    const property = propertyFor(before.url);
    const summary = byProperty[property] ??= { total: 0, before: {}, after: {}, transitions: {}, newlyIndexed: 0, crawlTimestampChanged: 0 };
    summary.total++;
    summary.before[before.status] = (summary.before[before.status] ?? 0) + 1;
    summary.after[after.status] = (summary.after[after.status] ?? 0) + 1;
    const transition = before.status + " -> " + after.status;
    summary.transitions[transition] = (summary.transitions[transition] ?? 0) + 1;
    if (before.status !== "indexed" && after.status === "indexed") summary.newlyIndexed++;
    if ((before.lastCrawlTime ?? null) !== (after.lastCrawlTime ?? null)) summary.crawlTimestampChanged++;
  }
  return { total: baseline.length, byProperty };
}
async function main() {
  const args = process.argv.slice(2);
  const baselineFiles = [], reportFiles = [];
  for (let i = 0; i < args.length; i += 2) {
    if (!["--baseline","--report"].includes(args[i]) || !args[i+1]) throw new Error("Usage: repeat --baseline CSV and --report JSON");
    (args[i] === "--baseline" ? baselineFiles : reportFiles).push(args[i+1]);
  }
  const baseline = (await Promise.all(baselineFiles.map(async path => parseRecoveryCsv(await readFile(path, "utf8"))))).flat();
  const reports = await Promise.all(reportFiles.map(async path => JSON.parse(await readFile(path, "utf8"))));
  console.log(JSON.stringify(compareRecovery(baseline, reports), null, 2));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
