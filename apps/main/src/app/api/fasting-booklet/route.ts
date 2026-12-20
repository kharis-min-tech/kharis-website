import { NextResponse } from "next/server";
import { serverFetch } from "@/lib/server-fetch";
import { fetchSiteContents } from "@/lib/site-contents";
import { fetchSiteDocuments } from "@/lib/site-documents";

export const dynamic = "force-dynamic";

const R2_CDN_PREFIX = "https://images.kharis.org/site-media/";
const DEV_LOCAL_PREFIX = "http://localhost:3002/api/media/site-media/";
/** Matches Content Studio's MAX_MEDIA_DOCUMENT_BYTES (20MB) so Workers memory stays bounded. */
const MAX_BOOKLET_BYTES = 20 * 1024 * 1024;

function isAllowedBookletUrl(rawUrl: string): boolean {
  if (!rawUrl || rawUrl.includes("..") || rawUrl.includes("\\")) return false;
  try {
    const parsed = new URL(rawUrl);
    if (
      parsed.protocol === "https:" &&
      parsed.origin === "https://images.kharis.org" &&
      parsed.pathname.startsWith("/site-media/")
    ) {
      return true;
    }
    if (
      process.env.NODE_ENV === "development" &&
      parsed.protocol === "http:" &&
      parsed.origin === "http://localhost:3002" &&
      parsed.pathname.startsWith("/api/media/site-media/")
    ) {
      return true;
    }
  } catch {
    return false;
  }
  return false;
}

async function readBoundedBytes(response: Response, maxBytes: number): Promise<Uint8Array | null> {
  const headerLength = Number(response.headers.get("content-length") || 0);
  if (Number.isFinite(headerLength) && headerLength > maxBytes) {
    return null;
  }

  if (!response.body) {
    const buf = new Uint8Array(await response.arrayBuffer());
    return buf.byteLength > maxBytes ? null : buf;
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => undefined);
      return null;
    }
    chunks.push(value);
  }

  const combined = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return combined;
}

function cleanPdfFilename(url: string): string {
  try {
    const pathname = new URL(url, "https://kharis.org").pathname;
    const raw = decodeURIComponent(pathname.split("/").pop() || "");
    const stripped = raw.replace(
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-/i,
      "",
    );
    const candidate = (stripped || raw).replace(/["\r\n]/g, "_");
    if (candidate) {
      return candidate.toLowerCase().endsWith(".pdf") ? candidate : `${candidate}.pdf`;
    }
  } catch {
    // Fall through to default filename.
  }
  return "Kharis-Church-Fasting-Booklet.pdf";
}

export async function GET(request: Request) {
  const inline = new URL(request.url).searchParams.get("inline") === "1";
  const [contents, documents] = await Promise.all([
    fetchSiteContents("kharis"),
    fetchSiteDocuments(),
  ]);
  const pdfUrl = (
    contents.fasting?.pdfUrl ||
    documents.fasting.booklet.url ||
    documents.fasting.schedule.url ||
    ""
  ).trim();

  if (!pdfUrl) {
    return NextResponse.json({ error: "No fasting booklet PDF is configured." }, { status: 404 });
  }

  if (!isAllowedBookletUrl(pdfUrl)) {
    return NextResponse.json(
      { error: "The fasting booklet URL must be hosted on images.kharis.org." },
      { status: 403 },
    );
  }

  try {
    let upstream = await serverFetch(pdfUrl, { cache: "no-store", redirect: "error" });
    // In local dev, files uploaded without R2 S3 credentials live in local Content Studio's
    // Miniflare bucket at localhost:3002/api/media/... even if an older save recorded images.kharis.org.
    if (
      !upstream.ok &&
      process.env.NODE_ENV === "development" &&
      pdfUrl.startsWith(R2_CDN_PREFIX)
    ) {
      const key = pdfUrl.slice(R2_CDN_PREFIX.length);
      const localUrl = `${DEV_LOCAL_PREFIX}${key}`;
      upstream = await serverFetch(localUrl, { cache: "no-store", redirect: "error" });
    }

    if (!upstream.ok) {
      return NextResponse.json(
        { error: "The fasting booklet PDF could not be retrieved." },
        { status: 502 },
      );
    }

    const bytes = await readBoundedBytes(upstream, MAX_BOOKLET_BYTES);
    if (!bytes) {
      return NextResponse.json(
        { error: "The fasting booklet PDF exceeds the 20MB limit." },
        { status: 413 },
      );
    }

    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    const filename = cleanPdfFilename(pdfUrl);
    const disposition = inline ? "inline" : "attachment";
    return new NextResponse(new Blob([copy]), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `${disposition}; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "The fasting booklet PDF could not be downloaded." },
      { status: 502 },
    );
  }
}
