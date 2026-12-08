import { NextResponse } from "next/server";
import { serverFetch } from "@/lib/server-fetch";
import { fetchSiteContents } from "@/lib/site-contents";
import { fetchSiteDocuments } from "@/lib/site-documents";

export const dynamic = "force-dynamic";

const R2_CDN_PREFIX = "https://images.kharis.org/site-media/";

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

export async function GET() {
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

  try {
    let upstream = await serverFetch(pdfUrl, { cache: "no-store" });
    // In local dev, files uploaded without R2 S3 credentials live in local Content Studio's
    // Miniflare bucket at localhost:3002/api/media/... even if an older save recorded images.kharis.org.
    if (
      !upstream.ok &&
      process.env.NODE_ENV === "development" &&
      pdfUrl.startsWith(R2_CDN_PREFIX)
    ) {
      const key = pdfUrl.slice("https://images.kharis.org/".length);
      const localUrl = `http://localhost:3002/api/media/${key}`;
      upstream = await serverFetch(localUrl, { cache: "no-store" });
    }

    if (!upstream.ok) {
      return NextResponse.json(
        { error: "The fasting booklet PDF could not be retrieved." },
        { status: 502 },
      );
    }

    const bytes = await upstream.arrayBuffer();
    const filename = cleanPdfFilename(pdfUrl);
    return new NextResponse(bytes, {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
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
