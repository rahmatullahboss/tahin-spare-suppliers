import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { completeIndexNowNotification, type IndexNowResult } from "../src/lib/server/indexnow.ts";

function pendingDelivery() {
  let resolve!: (value: IndexNowResult) => void;
  const notification = new Promise<IndexNowResult>(done => { resolve = done; });
  return { notification, resolve };
}

test("execution context registers pending delivery without delaying successful CMS response", async () => {
  const { notification, resolve } = pendingDelivery();
  const scheduled: Promise<unknown>[] = [];
  await completeIndexNowNotification(notification, { waitUntil(promise) { scheduled.push(promise); } });
  assert.equal(scheduled.length, 1);
  resolve("accepted");
  await scheduled[0];
});

test("missing or throwing execution context awaits delivery", async () => {
  for (const context of [undefined, { waitUntil() { throw new Error("unavailable"); } }]) {
    const { notification, resolve } = pendingDelivery();
    let completed = false;
    const finish = completeIndexNowNotification(notification, context).then(() => { completed = true; });
    await Promise.resolve();
    assert.equal(completed, false);
    resolve("accepted");
    await finish;
    assert.equal(completed, true);
  }
});

test("unexpected notification rejection does not fail a committed write", async t => {
  const warn = t.mock.method(console, "warn", () => {});
  await completeIndexNowNotification(Promise.reject(new Error("private fixture")));
  assert.equal(warn.mock.callCount(), 1);
  assert.doesNotMatch(JSON.stringify(warn.mock.calls[0].arguments), /private fixture/);
});

test("all mutation paths await scheduling or bounded fallback", async () => {
  const api = await readFile(new URL("../src/lib/server/api.ts", import.meta.url), "utf8");
  const trash = await readFile(new URL("../src/pages/api/admin/blog-trash.ts", import.meta.url), "utf8");
  assert.equal([...api.matchAll(/await queueContentChange\(context, env, type,/g)].length, 3);
  assert.match(api, /return completeIndexNowNotification\(notifyContentChange/);
  assert.match(trash, /await completeIndexNowNotification\(notification,/);
});
