import assert from "node:assert/strict";
import { createServer } from "node:http";
import test from "node:test";
import { buildSnapshot } from "../scripts/seo-growth-snapshot.mjs";

test("crawler profile applies consistently and flags non-HTML product responses", async () => {
  const seen: string[] = [];
  const server = createServer((req, res) => {
    seen.push(req.headers["user-agent"] ?? "");
    const origin = `http://${req.headers.host}`;
    if (req.url === "/sitemap.xml") {
      res.setHeader("content-type", "application/xml");
      res.end(`<urlset><url><loc>${origin}/products/example</loc></url></urlset>`);
    } else if (req.url === "/products/example") {
      res.setHeader("content-type", "application/json");
      res.end("{}");
    } else if (req.url === "/indexnow-key.txt") {
      res.statusCode = 404;
      res.end();
    } else {
      res.setHeader("content-type", "text/html");
      res.end(`<!doctype html><link rel="canonical" href="${origin}/">`);
    }
  });
  await new Promise<void>(resolve => server.listen(0, "127.0.0.1", resolve));
  try {
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const report = await buildSnapshot({
      baseUrl: `http://127.0.0.1:${address.port}`,
      timeoutMs: 5000,
      concurrency: 2,
      userAgent: "Googlebot",
    });
    assert.equal(seen.length, 5);
    assert.ok(seen.every(value => value === "Googlebot"));
    assert.equal(report.userAgent, "Googlebot");
    assert.equal(report.crawlerIdentityVerified, false);
    assert.equal(report.sitemap.nonHtmlProductCount, 1);
    assert.equal(report.anomalies.nonHtmlProducts[0].url.endsWith("/products/example"), true);
    assert.equal(report.healthy, false);
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  }
});
