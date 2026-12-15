import { NextResponse } from "next/server";
import { readBranchImage } from "@/lib/r2";

export const dynamic = "force-dynamic";

function cleanDownloadName(key: string): string {
  const raw = key.split("/").pop() || "document";
  // Strip leading UUID prefix (`xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx-`) if present.
  const stripped = raw.replace(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-/i,
    "",
  );
  return (stripped || raw).replace(/["\r\n]/g, "_");
}

/** Serves a branch photo or site-media object from Cloudflare R2 (or local Miniflare R2 in dev). */
export async function GET(request: Request, context: { params: Promise<{ key: string[] }> }) {
  const { key: parts } = await context.params;
  const key = parts.map((part) => decodeURIComponent(part)).join("/");
  if (!(key.startsWith("branch-images/") || key.startsWith("site-media/")) || key.includes("..")) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  try {
    const object = await readBranchImage(key);
    if (!object) return NextResponse.json({ error: "Not found" }, { status: 404 });
    const copy = new Uint8Array(object.bytes.byteLength);
    copy.set(object.bytes);
    const wantDownload = new URL(request.url).searchParams.get("download") === "1";
    const filename = cleanDownloadName(key);
    return new NextResponse(new Blob([copy]), {
      headers: {
        "Content-Type": object.contentType,
        "Cache-Control": "public, max-age=86400",
        "Access-Control-Allow-Origin": "*",
        ...(wantDownload ? { "Content-Disposition": `attachment; filename="${filename}"` } : {}),
      },
    });
  } catch {
    return NextResponse.json({ error: "The file could not be loaded." }, { status: 502 });
  }
}
