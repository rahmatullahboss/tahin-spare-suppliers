const SITE_URL = "https://tahinspare.com";
const SITE_HOST = "tahinspare.com";
const INDEXNOW_ENDPOINT = "https://api.indexnow.org/indexnow";
const INDEXNOW_KEY_LOCATION = `${SITE_URL}/indexnow-key.txt`;

export type IndexNowEnv = {
  INDEXNOW_KEY?: string;
};

export type IndexNowContentType = "products" | "parts" | "blog";
export type IndexNowResult = "disabled" | "empty" | "accepted" | "rejected" | "error";

const CONTENT_PATHS: Record<IndexNowContentType, string> = {
  products: "products",
  parts: "parts",
  blog: "blog",
};

export function getIndexNowKey(env: IndexNowEnv): string {
  const key = env.INDEXNOW_KEY?.trim() ?? "";
  return /^[A-Za-z0-9-]{8,128}$/.test(key) ? key : "";
}

export function contentPublicUrl(type: IndexNowContentType, slug: string): string {
  const normalizedSlug = slug.trim().replace(/^\/+|\/+$/g, "");
  return `${SITE_URL}/${CONTENT_PATHS[type]}/${encodeURIComponent(normalizedSlug).replace(/%2F/gi, "/")}`;
}

function canonicalUrls(urls: string[]): string[] {
  const unique = new Set<string>();

  for (const value of urls) {
    try {
      const url = new URL(value);
      if (url.protocol !== "https:" || url.host !== SITE_HOST) continue;
      url.hash = "";
      unique.add(url.toString());
    } catch {
      // Ignore malformed/non-canonical URLs rather than submitting them.
    }
  }

  return [...unique];
}

export async function notifyIndexNow(
  env: IndexNowEnv,
  urls: string[],
  fetchImpl: typeof fetch = fetch,
): Promise<IndexNowResult> {
  const key = getIndexNowKey(env);
  if (!key) return "disabled";

  const urlList = canonicalUrls(urls);
  if (urlList.length === 0) return "empty";

  try {
    const response = await fetchImpl(INDEXNOW_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json; charset=utf-8" },
      signal: AbortSignal.timeout(2500),
      body: JSON.stringify({
        host: SITE_HOST,
        key,
        keyLocation: INDEXNOW_KEY_LOCATION,
        urlList,
      }),
    });

    const accepted = response.status === 200 || response.status === 202;
    const outcome = response.status === 200 ? "received" : response.status === 202 ? "validation_pending" : "rejected";
    // Log only delivery metadata: never the request body, verification value,
    // response body, or URLs that could contain query parameters.
    const event = { outcome, httpStatus: response.status, urlCount: urlList.length };
    if (accepted) console.info("indexnow_submission", event);
    else console.warn("indexnow_submission", event);
    return accepted ? "accepted" : "rejected";
  } catch {
    console.warn("indexnow_submission", { outcome: "network_error", httpStatus: null, urlCount: urlList.length });
    return "error";
  }
}

/** Keep a notification alive on Workers; await the bounded delivery when no execution context exists. */
export async function completeIndexNowNotification(
  notification: Promise<IndexNowResult>,
  executionContext?: { waitUntil(promise: Promise<unknown>): void },
): Promise<void> {
  const delivery = notification.catch(() => {
    // An already-committed content write must not become a misleading HTTP 500.
    console.warn("indexnow_submission", { outcome: "unexpected_error", httpStatus: null });
  });
  if (typeof executionContext?.waitUntil === "function") {
    try {
      executionContext.waitUntil(delivery);
      return;
    } catch {
      // If scheduling is unavailable, keep the request alive until delivery settles.
    }
  }
  await delivery;
}

export async function notifyContentChange(
  env: IndexNowEnv,
  type: IndexNowContentType,
  slugs: Array<string | undefined>,
  fetchImpl: typeof fetch = fetch,
): Promise<IndexNowResult> {
  const urls = slugs
    .map((slug) => slug?.trim() ?? "")
    .filter(Boolean)
    .map((slug) => contentPublicUrl(type, slug));

  return notifyIndexNow(env, urls, fetchImpl);
}
