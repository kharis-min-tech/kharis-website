"use client";

import { FileText, ImagePlus, Video, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { type BranchImageCategory } from "@/lib/branch-image-paths";
import { uploadBranchImage } from "@/lib/branch-images";
import {
  pathFromPublicUrl,
  removeStored,
  uploadDocument,
  uploadImage,
  uploadVideo,
} from "@/lib/media-repo";
import { cn } from "@/lib/utils";

async function clearUrl(url: string) {
  const path = pathFromPublicUrl(url);
  if (path) await removeStored(path).catch(() => undefined);
}

/** Allow only http(s), safe root-relative paths, or optional blob: object URLs in DOM src/href sinks. */
export function safeMediaUrl(raw: string | null | undefined, allowBlob = false): string {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return "";

  let candidate = "";
  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.startsWith("/\\")) {
    candidate = trimmed;
  } else {
    try {
      const parsed = new URL(trimmed);
      if (
        parsed.protocol === "https:" ||
        parsed.protocol === "http:" ||
        (allowBlob && parsed.protocol === "blob:")
      ) {
        candidate = parsed.href;
      }
    } catch {
      return "";
    }
  }

  return candidate.replace(/["'<>]/g, (ch) => `%${ch.charCodeAt(0).toString(16).toUpperCase()}`);
}

// Site contents are published only on Save, and the same file may be used in
// several slots. Keep the old object when changing an unsaved draft.

export function ImageDrop({
  label,
  value,
  folder,
  mediaBranchId,
  subfolder,
  preservePrevious = false,
  onChange,
  branch,
  onQueue,
}: {
  label: string;
  value: string;
  folder?: string;
  mediaBranchId?: string | null;
  /** Optional nest under the folder, e.g. a title slug; otherwise the API uses YYYY-MM. */
  subfolder?: string | null;
  preservePrevious?: boolean;
  onChange: (url: string, key?: string) => void;
  branch?: { id: string | null; category: BranchImageCategory };
  onQueue?: (file: File) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [paste, setPaste] = useState("");
  const [localPreview, setLocalPreview] = useState<string | null>(null);
  const [useDevLocal, setUseDevLocal] = useState(false);
  const waitingForSave = Boolean(branch && !branch.id);
  const needsSave = waitingForSave && !onQueue;

  const basePreviewSrc = safeMediaUrl(localPreview, true) || safeMediaUrl(value);
  const devFallbackSrc =
    process.env.NODE_ENV === "development" &&
    basePreviewSrc.startsWith("https://images.kharis.org/site-media/")
      ? `/api/media/${basePreviewSrc.slice("https://images.kharis.org/".length)}`
      : "";
  const previewSrc = useDevLocal && devFallbackSrc ? devFallbackSrc : basePreviewSrc;

  useEffect(() => {
    setUseDevLocal(false);
  }, [basePreviewSrc]);

  async function takeFile(file: File | undefined) {
    if (!file) return;
    if (waitingForSave) {
      if (!onQueue) {
        toast.error("Save the branch before uploading images.");
        return;
      }
      setLocalPreview((current) => {
        if (current) URL.revokeObjectURL(current);
        return URL.createObjectURL(file);
      });
      onQueue(file);
      toast.success("Ready. This image uploads when you save.");
      return;
    }
    setUploading(true);
    setProgress(branch ? 0 : null);
    try {
      if (branch?.id) {
        const uploaded = await uploadBranchImage({
          branchId: branch.id,
          category: branch.category,
          file,
          onProgress: setProgress,
        });
        if (value && !preservePrevious && folder !== "site-contents") await clearUrl(value);
        onChange(uploaded.publicUrl, uploaded.key);
      } else {
        const uploaded = await uploadImage(
          file,
          folder ?? "uploads",
          undefined,
          mediaBranchId,
          subfolder,
        );
        if (value && !preservePrevious && folder !== "site-contents") await clearUrl(value);
        onChange(uploaded.url, uploaded.path);
      }
      toast.success("Image uploaded");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setUploading(false);
      setProgress(null);
    }
  }

  return (
    <div>
      <p className="mb-1.5 text-sm font-medium">{label}</p>
      <label
        className={cn(
          "flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-background px-4 py-4 text-center text-sm text-muted-foreground",
          uploading && "opacity-60",
        )}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          void takeFile(event.dataTransfer.files[0]);
        }}
      >
        {previewSrc ? (
          <img
            src={previewSrc}
            alt=""
            onError={() => {
              if (!useDevLocal && devFallbackSrc) setUseDevLocal(true);
            }}
            className="max-h-36 rounded-md object-cover"
          />
        ) : (
          <ImagePlus className="h-5 w-5" />
        )}
        <span>
          {uploading
            ? `Uploading${progress != null ? ` ${progress}%` : "…"}`
            : "Drop an image, or click to browse"}
        </span>
        {progress != null ? (
          <span className="h-1 w-full max-w-xs overflow-hidden rounded-full bg-muted">
            <span className="block h-full bg-primary" style={{ width: `${progress}%` }} />
          </span>
        ) : null}
        {waitingForSave ? (
          <span>Save the branch to create its Cloudflare folder and upload this image.</span>
        ) : null}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
          className="sr-only"
          disabled={needsSave || uploading}
          onChange={(event) => {
            void takeFile(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </label>
      <div className="mt-2 flex gap-2">
        <Input
          value={paste}
          placeholder="Or paste an image URL"
          onChange={(event) => setPaste(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              const safe = safeMediaUrl(paste);
              if (safe) onChange(safe);
              else if (paste.trim()) toast.error("Enter a valid http(s) or relative image URL.");
              setPaste("");
            }
          }}
        />
        <Button
          variant="outline"
          onClick={() => {
            const safe = safeMediaUrl(paste);
            if (safe) onChange(safe);
            else if (paste.trim()) toast.error("Enter a valid http(s) or relative image URL.");
            setPaste("");
          }}
        >
          Use URL
        </Button>
        {value ? (
          <Button
            variant="ghost"
            size="icon"
            aria-label="Remove image"
            onClick={() => {
              if (!preservePrevious && folder !== "site-contents") void clearUrl(value);
              onChange("");
            }}
          >
            <X className="h-4 w-4" />
          </Button>
        ) : null}
      </div>
    </div>
  );
}

export function MultiImageDrop({
  items,
  onChange,
  branchId,
  onQueueFiles,
}: {
  items: { key: string; id?: string; url: string; path?: string }[];
  onChange: (items: { key: string; id?: string; url: string; path?: string }[]) => void;
  branchId?: string | null;
  onQueueFiles?: (files: File[]) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [queued, setQueued] = useState<{ key: string; url: string }[]>([]);
  const usesR2 = branchId !== undefined;
  const waitingForSave = usesR2 && !branchId;
  const needsSave = waitingForSave && !onQueueFiles;

  async function takeFiles(files: FileList | File[]) {
    const list = [...files].filter((file) => file.type.startsWith("image/"));
    if (!list.length) return;
    if (waitingForSave) {
      if (!onQueueFiles) {
        toast.error("Save the branch before uploading images.");
        return;
      }
      setQueued((current) => [
        ...current,
        ...list.map((file) => ({ key: crypto.randomUUID(), url: URL.createObjectURL(file) })),
      ]);
      onQueueFiles(list);
      toast.success(
        list.length === 1
          ? "Ready. This image uploads when you save."
          : `${list.length} images upload when you save.`,
      );
      return;
    }
    setUploading(true);
    setProgress(usesR2 ? 0 : null);
    try {
      const uploaded = [];
      for (const [index, file] of list.entries()) {
        if (branchId) {
          const image = await uploadBranchImage({
            branchId,
            category: "gallery",
            file,
            onProgress: (percent) =>
              setProgress(Math.round(((index + percent / 100) / list.length) * 100)),
          });
          uploaded.push({ key: crypto.randomUUID(), url: image.publicUrl, path: image.key });
        } else {
          throw new Error("Save the branch before uploading gallery images.");
        }
      }
      onChange([...items, ...uploaded]);
      toast.success(
        uploaded.length === 1 ? "Image uploaded" : `${uploaded.length} images uploaded`,
      );
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setUploading(false);
      setProgress(null);
    }
  }

  return (
    <div>
      <p className="mb-1.5 text-sm font-medium">Gallery</p>
      <label
        className="flex min-h-24 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-background px-4 py-4 text-sm text-muted-foreground"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          void takeFiles(event.dataTransfer.files);
        }}
      >
        <ImagePlus className="h-5 w-5" />
        <span>
          {uploading
            ? `Uploading${progress != null ? ` ${progress}%` : "…"}`
            : "Drop gallery images, or click to browse"}
        </span>
        {progress != null ? (
          <span className="h-1 w-full max-w-xs overflow-hidden rounded-full bg-muted">
            <span className="block h-full bg-primary" style={{ width: `${progress}%` }} />
          </span>
        ) : null}
        {waitingForSave ? (
          <span>Save the branch to create its Cloudflare folder and upload these images.</span>
        ) : null}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/avif"
          multiple
          className="sr-only"
          disabled={needsSave || uploading}
          onChange={(event) => {
            if (event.target.files) void takeFiles(event.target.files);
            event.target.value = "";
          }}
        />
      </label>
      {items.length || queued.length ? (
        <ul className="mt-3 grid grid-cols-3 gap-2">
          {queued.map((item) => (
            <li key={item.key} className="relative">
              <img src={item.url} alt="" className="h-24 w-full rounded-md object-cover" />
            </li>
          ))}
          {items.map((item, index) => (
            <li key={item.key} className="relative">
              <img src={item.url} alt="" className="h-24 w-full rounded-md object-cover" />
              <Button
                variant="secondary"
                size="icon"
                className="absolute right-1 top-1 h-7 w-7"
                aria-label="Remove gallery image"
                onClick={() => {
                  void removeStored(item.path || item.url).catch(() => undefined);
                  onChange(items.filter((_, itemIndex) => itemIndex !== index));
                }}
              >
                <X className="h-3 w-3" />
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-muted-foreground">No gallery images yet.</p>
      )}
    </div>
  );
}

export function VideoDrop({
  label,
  value,
  folder,
  mediaBranchId,
  subfolder,
  preservePrevious = false,
  onChange,
}: {
  label?: string;
  value: string;
  folder?: string;
  mediaBranchId?: string | null;
  /** Optional nest under the folder, e.g. a department name for department-videos. */
  subfolder?: string | null;
  preservePrevious?: boolean;
  onChange: (url: string, key?: string) => void | Promise<void>;
}) {
  const [uploading, setUploading] = useState(false);

  async function takeFile(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      const uploaded = await uploadVideo(
        file,
        folder ?? "videos",
        undefined,
        mediaBranchId,
        subfolder,
      );
      if (value && !preservePrevious && folder !== "site-contents") await clearUrl(value);
      await onChange(uploaded.url, uploaded.path);
      toast.success("Video uploaded");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Video upload failed");
    } finally {
      setUploading(false);
    }
  }

  const safeVideoSrc = safeMediaUrl(value);
  const isDirectVideo =
    Boolean(safeVideoSrc) &&
    (/\.(mp4|mov|m4v|webm)(\?|#|$)/i.test(safeVideoSrc) ||
      safeVideoSrc.includes("/storage/v1/object/public/"));

  return (
    <div>
      {label ? <p className="mb-1.5 text-sm font-medium">{label}</p> : null}
      <div className="space-y-2">
        {value ? (
          <div className="flex flex-col gap-2 rounded-lg border border-border bg-background p-3 sm:flex-row sm:items-center sm:justify-between">
            {isDirectVideo ? (
              <video
                src={safeVideoSrc}
                controls
                playsInline
                preload="metadata"
                className="max-h-40 rounded-md bg-black object-contain"
              />
            ) : (
              <p className="truncate text-xs text-muted-foreground">{value}</p>
            )}
            <div className="flex shrink-0 items-center gap-2">
              <label
                className={cn(
                  "inline-flex h-9 cursor-pointer items-center justify-center rounded-md border border-border bg-background px-3 text-xs font-medium hover:bg-muted",
                  uploading && "pointer-events-none opacity-60",
                )}
              >
                <span>{uploading ? "Uploading…" : "Replace video"}</span>
                <input
                  type="file"
                  accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.m4v,.webm"
                  className="sr-only"
                  disabled={uploading}
                  onChange={(event) => {
                    void takeFile(event.target.files?.[0]);
                    event.target.value = "";
                  }}
                />
              </label>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={uploading}
                onClick={async () => {
                  if (!preservePrevious && folder !== "site-contents") await clearUrl(value);
                  await onChange("");
                }}
              >
                <X className="mr-1 h-4 w-4" />
                Remove
              </Button>
            </div>
          </div>
        ) : (
          <label
            className={cn(
              "flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-background px-4 py-4 text-center text-sm text-muted-foreground",
              uploading && "opacity-60",
            )}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              void takeFile(event.dataTransfer.files[0]);
            }}
          >
            <Video className="h-5 w-5" />
            <span>
              {uploading
                ? "Uploading video…"
                : "Drop a video file (.mp4 or .mov), or click to choose from Finder"}
            </span>
            <input
              type="file"
              accept="video/mp4,video/quicktime,video/webm,.mp4,.mov,.m4v,.webm"
              className="sr-only"
              disabled={uploading}
              onChange={(event) => {
                void takeFile(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
          </label>
        )}
      </div>
    </div>
  );
}

export function PdfDrop({
  label,
  value,
  folder = "documents",
  subfolder,
  preservePrevious = false,
  onChange,
}: {
  label?: string;
  value: string;
  folder?: string;
  subfolder?: string | null;
  preservePrevious?: boolean;
  onChange: (url: string, key?: string) => void | Promise<void>;
}) {
  const [uploading, setUploading] = useState(false);

  async function takeFile(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      const uploaded = await uploadDocument(file, folder, undefined, subfolder);
      if (value && !preservePrevious) await clearUrl(value);
      await onChange(uploaded.url, uploaded.path);
      toast.success("PDF uploaded");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "PDF upload failed");
    } finally {
      setUploading(false);
    }
  }

  async function clear() {
    if (value && !preservePrevious) await clearUrl(value);
    await onChange("");
  }

  const safePdfHref = safeMediaUrl(value);
  const fileName = value ? decodeURIComponent(value.split("/").pop()?.split("?")[0] || "PDF") : "";

  return (
    <div className="space-y-2">
      {label ? <p className="text-sm font-medium">{label}</p> : null}
      <div>
        {value ? (
          <div className="flex items-center gap-3 rounded-lg border border-border bg-background px-3 py-3">
            <FileText className="h-5 w-5 shrink-0 text-muted-foreground" />
            <div className="min-w-0 flex-1">
              {safePdfHref ? (
                <a
                  href={safePdfHref}
                  target="_blank"
                  rel="noreferrer"
                  className="block truncate text-sm font-medium text-primary underline-offset-2 hover:underline"
                >
                  {fileName}
                </a>
              ) : (
                <p className="truncate text-sm font-medium text-muted-foreground">{fileName}</p>
              )}
              <p className="text-xs text-muted-foreground">PDF ready on the site</p>
            </div>
            <div className="flex shrink-0 gap-2">
              <label
                className={cn(
                  "inline-flex h-9 cursor-pointer items-center rounded-md border border-input bg-background px-3 text-sm font-medium",
                  uploading && "pointer-events-none opacity-60",
                )}
              >
                {uploading ? "Uploading…" : "Replace"}
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  className="sr-only"
                  disabled={uploading}
                  onChange={(event) => {
                    void takeFile(event.target.files?.[0]);
                    event.target.value = "";
                  }}
                />
              </label>
              <Button type="button" variant="outline" size="sm" onClick={() => void clear()}>
                <X className="mr-1 h-4 w-4" />
                Remove
              </Button>
            </div>
          </div>
        ) : (
          <label
            className={cn(
              "flex min-h-28 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-background px-4 py-4 text-center text-sm text-muted-foreground",
              uploading && "opacity-60",
            )}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              event.preventDefault();
              void takeFile(event.dataTransfer.files[0]);
            }}
          >
            <FileText className="h-5 w-5" />
            <span>
              {uploading ? "Uploading PDF…" : "Drop a PDF, or click to choose from your computer"}
            </span>
            <input
              type="file"
              accept="application/pdf,.pdf"
              className="sr-only"
              disabled={uploading}
              onChange={(event) => {
                void takeFile(event.target.files?.[0]);
                event.target.value = "";
              }}
            />
          </label>
        )}
      </div>
    </div>
  );
}

const VIDEO_FILE_PATTERN = /\.(mp4|mov|m4v|webm|ogv)(\?|#|$)/i;

function isVideoFile(file: File) {
  return file.type.startsWith("video/") || VIDEO_FILE_PATTERN.test(file.name);
}

export function MediaDrop({
  label,
  value,
  mediaType,
  folder,
  mediaBranchId,
  subfolder,
  preservePrevious = false,
  onChange,
}: {
  label: string;
  value: string;
  mediaType: "image" | "video";
  folder?: string;
  mediaBranchId?: string | null;
  subfolder?: string | null;
  preservePrevious?: boolean;
  onChange: (url: string, kind: "image" | "video", key?: string) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [paste, setPaste] = useState("");
  const [useDevLocal, setUseDevLocal] = useState(false);

  const basePreviewSrc = safeMediaUrl(value);
  const devFallbackSrc =
    process.env.NODE_ENV === "development" &&
    basePreviewSrc.startsWith("https://images.kharis.org/site-media/")
      ? `/api/media/${basePreviewSrc.slice("https://images.kharis.org/".length)}`
      : "";
  const previewSrc = useDevLocal && devFallbackSrc ? devFallbackSrc : basePreviewSrc;

  useEffect(() => {
    setUseDevLocal(false);
  }, [basePreviewSrc]);

  async function takeFile(file: File | undefined) {
    if (!file) return;
    const video = isVideoFile(file);
    setUploading(true);
    setProgress(0);
    try {
      const uploaded = video
        ? await uploadVideo(file, folder ?? "uploads", setProgress, mediaBranchId, subfolder)
        : await uploadImage(file, folder ?? "uploads", setProgress, mediaBranchId, subfolder);
      if (value && !preservePrevious && folder !== "site-contents") await clearUrl(value);
      onChange(uploaded.url, video ? "video" : "image", uploaded.path);
      toast.success(video ? "Video uploaded" : "Image uploaded");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Upload failed");
    } finally {
      setUploading(false);
      setProgress(null);
    }
  }

  function applyPastedUrl() {
    const safe = safeMediaUrl(paste);
    if (safe) {
      const kind = VIDEO_FILE_PATTERN.test(safe) ? "video" : "image";
      onChange(safe, kind);
    } else if (paste.trim()) {
      toast.error("Enter a valid http(s) or relative image or video URL.");
    }
    setPaste("");
  }

  return (
    <div>
      <p className="mb-1.5 text-sm font-medium">{label}</p>
      <label
        className={cn(
          "flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-border bg-background px-4 py-4 text-center text-sm text-muted-foreground",
          uploading && "opacity-60",
        )}
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          void takeFile(event.dataTransfer.files[0]);
        }}
      >
        {previewSrc ? (
          mediaType === "video" ? (
            <video
              src={previewSrc}
              muted
              playsInline
              preload="metadata"
              onError={() => {
                if (!useDevLocal && devFallbackSrc) setUseDevLocal(true);
              }}
              className="max-h-36 rounded-md bg-black object-contain"
            />
          ) : (
            <img
              src={previewSrc}
              alt=""
              onError={() => {
                if (!useDevLocal && devFallbackSrc) setUseDevLocal(true);
              }}
              className="max-h-36 rounded-md object-cover"
            />
          )
        ) : (
          <div className="flex items-center gap-2">
            <ImagePlus className="h-5 w-5" />
            <Video className="h-5 w-5" />
          </div>
        )}
        <span>
          {uploading
            ? `Uploading${progress != null ? ` ${progress}%` : "…"}`
            : "Drop an image or video (.mp4, .mov, .webm), or click to browse"}
        </span>
        {progress != null ? (
          <span className="h-1 w-full max-w-xs overflow-hidden rounded-full bg-muted">
            <span className="block h-full bg-primary" style={{ width: `${progress}%` }} />
          </span>
        ) : null}
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp,image/gif,image/avif,video/mp4,video/quicktime,video/webm,.mp4,.mov,.m4v,.webm"
          className="sr-only"
          disabled={uploading}
          onChange={(event) => {
            void takeFile(event.target.files?.[0]);
            event.target.value = "";
          }}
        />
      </label>
      <div className="mt-2 flex gap-2">
        <Input
          value={paste}
          placeholder="Or paste an image or video URL"
          onChange={(event) => setPaste(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              applyPastedUrl();
            }
          }}
        />
        <Button type="button" variant="outline" onClick={applyPastedUrl}>
          Use URL
        </Button>
        {value ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Remove media"
            onClick={() => {
              if (!preservePrevious && folder !== "site-contents") void clearUrl(value);
              onChange("", "image");
            }}
          >
            <X className="h-4 w-4" />
          </Button>
        ) : null}
      </div>
    </div>
  );
}
