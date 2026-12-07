import { pathToFileURL } from "node:url";
import { extractSitemapUrls } from "./seo-growth-snapshot.mjs";

const ORIGIN = "https://tahinspare.com";
const USER_AGENT = "TahinSEOInspectionAudit/1.0";
const PATTERN = /\b(?:inspect(?:ed|ion|ions)|test(?:ed|ing|s| reports?)|certif(?:ied|ication|icate|icates)|overhaul(?:ed)?|recondition(?:ed|ing)|ready[- ]to[- ]run|fully operational|working condition|immediate (?:dispatch|shipping|export)|in stock)\b/gi;

function plainText(html) {
  return html.replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]*>/g, " ")
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/\s+/g, " ").trim();
}

export function auditProductHtml(html) {
  const start = html.search(/<div\b[^>]*class=["']product-info-wrap["'][^>]*>/i);
  if (start < 0) throw new Error("Missing product information");
  const section = html.slice(start);
  const end = section.search(/<div\b[^>]*class=["']cta-box["'][^>]*>/i);
  if (end < 0) throw new Error("Missing product CTA boundary");
  const title = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i)?.[1];
  if (!title) throw new Error("Missing product title");
  const fields = {
    title: plainText(title),
    details: plainText(section.slice(0, end)),
  };
  const metaTag = (html.match(/<meta\b[^>]*>/gi) ?? []).find(tag => /\bname=["']description["']/i.test(tag));
  if (metaTag) fields.meta = plainText(metaTag.match(/\bcontent=["']([^"']*)["']/i)?.[1] ?? "");
  const matches = [];
  for (const [field, value] of Object.entries(fields)) {
    for (const match of value.matchAll(PATTERN)) {
      matches.push({field, term:match[0], context:value.slice(Math.max(0, match.index - 70), match.index + match[0].length + 90)});
    }
  }
  return matches;
}

export async function auditInspectionClaims(fetcher = fetch) {
  const request = async url => {
    const response = await fetcher(url, {redirect:"manual",headers:{"user-agent":USER_AGENT},signal:AbortSignal.timeout(12000)});
    if (!response.ok) throw new Error("HTTP " + response.status);
    return response.text();
  };
  const xml = await request(ORIGIN + "/sitemap.xml");
  const urls = [...new Set(extractSitemapUrls(xml))].filter(value => {
    try {
      const url = new URL(value);
      return url.origin === ORIGIN && /^\/products\/[^/]+$/.test(url.pathname) && !url.search && !url.hash;
    } catch {
      return false;
    }
  });
  if (urls.length === 0) throw new Error("No canonical product URLs");
  const results = [];
  for (let index = 0; index < urls.length; index += 5) {
    results.push(...await Promise.all(urls.slice(index,index+5).map(async url => {
      try { return {url, matches:auditProductHtml(await request(url)), error:null}; }
      catch (error) { return {url, matches:[], error:error instanceof Error ? error.message : String(error)}; }
    })));
  }
  const errors = results.filter(row => row.error);
  return {
    generatedAt:new Date().toISOString(),
    source:"Public sitemap product HTML; keyword candidates only, no verification of certificates or condition",
    total:urls.length,
    scanned:results.length-errors.length,
    candidateCount:results.filter(row=>row.matches.length>0).length,
    errors,
    candidates:results.filter(row=>row.matches.length>0),
    complete:errors.length===0,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  auditInspectionClaims().then(report => {
    console.log(JSON.stringify(report,null,2));
    if (!report.complete) process.exitCode=1;
  }).catch(error => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode=1;
  });
}
