import { callKharisApi } from "@/lib/kharis-api-service";

/**
 * The Kharis API, served from this app's own origin.
 *
 * The studio used to call the API Worker directly at its *.workers.dev
 * address. That address is on blocklists - the domain is shared by every
 * Cloudflare tenant and heavily used for phishing - so a DNS filter, a privacy
 * extension or a school or office network could stop an editor signing in,
 * with nothing on screen but "We couldn't check your access". Same-origin
 * fixes that, and drops the CORS preflight that preceded every call.
 *
 * Nothing is decided here. The bearer token is passed through untouched and
 * the API answers to it exactly as it did before, so this adds no way in that
 * did not already exist.
 */
const FORWARDED = ["authorization", "content-type", "accept"];

async function proxy(request: Request, path: string[]) {
  const search = new URL(request.url).search;
  const headers = new Headers();
  for (const name of FORWARDED) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }

  // GET and HEAD must not carry one, and Request rejects a body on them.
  const hasBody = request.method !== "GET" && request.method !== "HEAD";

  const response = await callKharisApi(`/v1/${path.map(encodeURIComponent).join("/")}${search}`, {
    method: request.method,
    headers,
    body: hasBody ? await request.arrayBuffer() : undefined,
  });

  // Rebuilt rather than returned as-is: the API's CORS headers were for a
  // cross-origin caller and mean nothing now, and hop-by-hop headers must not
  // be passed on.
  const out = new Headers();
  const contentType = response.headers.get("content-type");
  if (contentType) out.set("content-type", contentType);
  return new Response(response.body, { status: response.status, headers: out });
}

type Context = { params: Promise<{ path: string[] }> };

export async function GET(request: Request, { params }: Context) {
  return proxy(request, (await params).path);
}

export async function POST(request: Request, { params }: Context) {
  return proxy(request, (await params).path);
}

export async function PATCH(request: Request, { params }: Context) {
  return proxy(request, (await params).path);
}

export async function PUT(request: Request, { params }: Context) {
  return proxy(request, (await params).path);
}

export async function DELETE(request: Request, { params }: Context) {
  return proxy(request, (await params).path);
}
