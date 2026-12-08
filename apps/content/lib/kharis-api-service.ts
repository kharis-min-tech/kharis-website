import { getCloudflareContext } from "@opennextjs/cloudflare";

/**
 * The Kharis API, reached from the Worker rather than from the browser.
 *
 * On Cloudflare the API Worker is bound as `KHARIS_API` (see wrangler.jsonc),
 * so a call to it never leaves the machine: "When you use Service Bindings,
 * there is zero overhead or added latency", and the call "does not incur
 * additional request fees". Locally that binding does not exist, so this falls
 * back to an ordinary fetch at NEXT_PUBLIC_KHARIS_API_URL, which is what the
 * browser used to do and what `next dev` still needs.
 *
 * https://developers.cloudflare.com/workers/runtime-apis/bindings/service-bindings/
 */
type ServiceBinding = { fetch: (request: Request) => Promise<Response> };

async function binding(): Promise<ServiceBinding | null> {
  // `next dev` does hand back a binding, but it is a stub that expects the API
  // Worker to be running locally too, and answers 503 "Worker not found" when
  // it is not. Development talks to the real API over the network instead,
  // which is what the browser did before this proxy existed.
  if (process.env.NODE_ENV !== "production") return null;
  try {
    const { env } = await getCloudflareContext({ async: true });
    return (env as unknown as { KHARIS_API?: ServiceBinding }).KHARIS_API ?? null;
  } catch {
    return null;
  }
}

/** The origin to fetch when there is no binding: local dev, and tests. */
export function fallbackOrigin() {
  return (process.env.NEXT_PUBLIC_KHARIS_API_URL ?? "").trim().replace(/\/+$/, "");
}

/**
 * Sends a request to the API. `path` starts with a slash and carries its own
 * query string, e.g. "/v1/studio/me".
 */
export async function callKharisApi(path: string, init: RequestInit): Promise<Response> {
  const service = await binding();
  // The binding ignores the hostname, but Request still needs an absolute URL.
  const origin = service ? "https://kharis-api.invalid" : fallbackOrigin();
  if (!origin) {
    throw new Error("The Kharis API address is not set. Add NEXT_PUBLIC_KHARIS_API_URL.");
  }
  const request = new Request(`${origin}${path}`, init);
  return service ? service.fetch(request) : fetch(request);
}
