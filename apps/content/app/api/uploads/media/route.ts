import { NextResponse } from "next/server";
import { isBranchId } from "@/lib/branch-image-paths";
import {
  MAX_MEDIA_DOCUMENT_BYTES,
  MAX_MEDIA_IMAGE_BYTES,
  MAX_MEDIA_VIDEO_BYTES,
  MEDIA_PREFIX,
  branchIdFromMediaKey,
  isBranchMediaFolder,
  isDocumentContentType,
  isMediaContentType,
  isMediaFolder,
  isMediaObjectKey,
  isVideoContentType,
  mediaKeyFromUrl,
  mediaObjectKey,
} from "@/lib/media-paths";
import { branchImagePublicUrl, deleteMediaObject, storeMediaObject } from "@/lib/r2";
import {
  studioCanEditBranch,
  studioIsSuperAdmin,
  studioRunsAnyWorkspace,
  studioUserFromRequest,
  type StudioSession,
} from "@/lib/studio-auth";

export const dynamic = "force-dynamic";

/**
 * Folders a workspace admin may use, because their own pages upload into them:
 * Site contents, Spotlight, Fasting, and Announcements. They are shared between
 * the websites, which is safe -- an upload only stores bytes, and what publishes
 * them is the app_config row, scoped per workspace by RLS.
 */
const WORKSPACE_ADMIN_FOLDERS = new Set(["site-contents", "news", "spotlight", "fasting"]);

/**
 * Super admins can use any folder. Branch and workspace admins only folders tied
 * to a branch they edit, plus the two folders their own pages write to.
 */
async function forbiddenMedia(
  studio: StudioSession,
  branchId: string | null,
  branchFolder: boolean,
  folder: string | null = null,
) {
  if (branchId && (await studioCanEditBranch(studio, branchId))) return null;
  if (await studioIsSuperAdmin(studio)) return null;
  if (folder && WORKSPACE_ADMIN_FOLDERS.has(folder) && (await studioRunsAnyWorkspace(studio))) {
    return null;
  }
  const error = branchId
    ? "You can't edit this branch."
    : branchFolder
      ? "Choose one of your branches before uploading here."
      : "You don't have permission to change files here.";
  return NextResponse.json({ error }, { status: 403 });
}

/**
 * Uploads a studio video or picture to Cloudflare R2 (kharis-images, site-media/).
 * The file is sent as the raw request body so it streams straight into R2.
 *   Content-Type: the file's MIME type
 *   X-Media-Folder: one of MEDIA_FOLDERS
 *   X-Branch-Id: optional, for BRANCH_MEDIA_FOLDERS
 *   X-Media-Subfolder: optional nest (e.g. department name); sanitised into the key.
 *     When omitted, uploads land under a YYYY-MM month folder for browsability.
 *   X-File-Name: original file name (URI encoded)
 * Responds with { key, publicUrl }. The media row in Supabase stores the publicUrl
 * (and ideally the key as storage_path); the file itself lives in R2 under a
 * readable key such as site-media/sermons/2026-11/{uuid}-talk.jpg.
 */
export async function POST(request: Request) {
  const studio = await studioUserFromRequest(request);
  if (!studio) {
    return NextResponse.json({ error: "Sign in again to upload files." }, { status: 401 });
  }

  const contentType = (request.headers.get("content-type") || "").split(";")[0]!.trim();
  const folder = request.headers.get("x-media-folder") || "";
  const branchId = (request.headers.get("x-branch-id") || "").trim() || null;
  const subfolderHeader = request.headers.get("x-media-subfolder");
  const subfolder = subfolderHeader ? decodeURIComponent(subfolderHeader).trim() || null : null;
  const fileName = decodeURIComponent(request.headers.get("x-file-name") || "file");
  const size = Number(request.headers.get("content-length") || 0);

  if (!isMediaFolder(folder)) {
    return NextResponse.json({ error: "That upload folder is not supported." }, { status: 400 });
  }
  if (branchId && (!isBranchMediaFolder(folder) || !isBranchId(branchId))) {
    return NextResponse.json(
      { error: "That branch can't be used for this upload." },
      { status: 400 },
    );
  }
  const forbidden = await forbiddenMedia(studio, branchId, isBranchMediaFolder(folder), folder);
  if (forbidden) return forbidden;
  if (!isMediaContentType(contentType)) {
    return NextResponse.json(
      {
        error:
          "Use an MP4, MOV or WebM video, a JPEG, PNG, WebP, GIF or AVIF image, or a PDF document.",
      },
      { status: 400 },
    );
  }
  const video = isVideoContentType(contentType);
  const document = isDocumentContentType(contentType);
  const limit = video
    ? MAX_MEDIA_VIDEO_BYTES
    : document
      ? MAX_MEDIA_DOCUMENT_BYTES
      : MAX_MEDIA_IMAGE_BYTES;
  if (!size || size > limit) {
    return NextResponse.json(
      {
        error: video
          ? "Videos need to be 95MB or smaller."
          : document
            ? "PDFs need to be 20MB or smaller."
            : "Images need to be 8MB or smaller.",
      },
      { status: 413 },
    );
  }
  if (!request.body) {
    return NextResponse.json({ error: "The upload was empty." }, { status: 400 });
  }

  const key = mediaObjectKey(folder, fileName, branchId, subfolder);
  try {
    const stored = await storeMediaObject(key, request.body, contentType, size);
    if (!stored) {
      return NextResponse.json({ error: "File storage is not configured." }, { status: 503 });
    }
    const publicUrl = branchImagePublicUrl(stored.key, new URL(request.url).origin);
    return NextResponse.json({ key: stored.key, publicUrl });
  } catch (caught) {
    const detail = caught instanceof Error ? caught.message : String(caught);
    const certificate =
      /unable to verify the first certificate|UNABLE_TO_VERIFY_LEAF_SIGNATURE|self[- ]signed certificate/i.test(
        detail,
      );
    const knownLength = /known length|FixedLengthStream/i.test(detail);
    return NextResponse.json(
      {
        error: certificate
          ? "File storage TLS check failed on this machine. Local uploads need a trusted CA (or NODE_TLS_REJECT_UNAUTHORIZED=0 for local only)."
          : knownLength
            ? "File storage rejected the upload stream. Redeploy Content Studio with the R2 length fix."
            : "File storage could not be reached. Try again.",
      },
      { status: 502 },
    );
  }
}

/** Removes a replaced or cleared upload. Body: { url } or { key }. */
export async function DELETE(request: Request) {
  const studio = await studioUserFromRequest(request);
  if (!studio) {
    return NextResponse.json({ error: "Sign in again to remove files." }, { status: 401 });
  }
  const body = (await request.json().catch(() => null)) as { url?: string; key?: string } | null;
  const key = mediaKeyFromUrl(body?.key || body?.url);
  if (!isMediaObjectKey(key)) {
    return NextResponse.json({ error: "That file cannot be removed here." }, { status: 400 });
  }
  const keyFolder = key.startsWith(MEDIA_PREFIX)
    ? (key.slice(MEDIA_PREFIX.length).split("/")[0] ?? null)
    : null;
  const forbidden = await forbiddenMedia(studio, branchIdFromMediaKey(key), false, keyFolder);
  if (forbidden) return forbidden;
  try {
    await deleteMediaObject(key);
    return NextResponse.json({ removed: key });
  } catch {
    return NextResponse.json({ error: "The file could not be removed." }, { status: 502 });
  }
}
