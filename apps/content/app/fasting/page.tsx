"use client";

import {
  ArrowLeftRight,
  BookOpen,
  ExternalLink,
  FileText,
  ImageIcon,
  Layers,
  Video,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ErrorNotice, IconTile, SectionCard } from "@/components/studio/blocks";
import { TextField, ToggleField } from "@/components/studio/fields";
import { MediaDrop, PdfDrop, safeMediaUrl } from "@/components/studio/image-drop";
import { PageHeader } from "@/components/studio/page-header";
import { PickWorkspace } from "@/components/studio/pick-workspace";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getFastingSettings,
  saveFastingSettings,
  syncFastingToWebsites,
  type FastingSyncMode,
} from "@/lib/site-contents";
import { isSiteContentsWorkspace, type SiteContentsWorkspace } from "@/lib/site-contents-schema";
import { useStudioRole } from "@/lib/studio-role";
import { cn } from "@/lib/utils";
import { useWorkspaceId } from "@/lib/workspace-context";
import { hrefWithWorkspace, workspacesForRole, type WorkspaceId } from "@/lib/workspaces";
import {
  DEFAULT_FASTING_SETTINGS,
  FASTING_SCHEDULE,
  fastingToolbarLabel,
  resolveFastingCoverMediaType,
  type FastingSettings,
} from "../../../../shared/fasting";

type FastingEditorWorkspace = SiteContentsWorkspace | "general";

function FastingEditor({ workspace }: { workspace: FastingEditorWorkspace }) {
  const { role, reach } = useStudioRole();
  const [draft, setDraft] = useState<FastingSettings | null>(null);
  const [syncMode, setSyncMode] = useState<FastingSyncMode>("full");
  const [useDevLocalCover, setUseDevLocalCover] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const safeCoverUrl = safeMediaUrl(draft?.coverImageUrl);
  const coverMediaType = draft ? resolveFastingCoverMediaType(draft) : "image";
  const devLocalCoverUrl =
    process.env.NODE_ENV === "development" &&
    safeCoverUrl.startsWith("https://images.kharis.org/site-media/")
      ? `/api/media/${safeCoverUrl.slice("https://images.kharis.org/".length)}`
      : "";
  const previewCoverSrc = useDevLocalCover && devLocalCoverUrl ? devLocalCoverUrl : safeCoverUrl;
  const safePdfUrl = safeMediaUrl(draft?.pdfUrl);

  useEffect(() => {
    setUseDevLocalCover(false);
  }, [safeCoverUrl]);

  const isGeneral = workspace === "general";
  const isKp2 = workspace === "kp2";
  const siteLabel = isGeneral ? "Shared (Kharis + KP2)" : isKp2 ? "KP2 Website" : "Kharis Website";
  const siteHost = isGeneral
    ? "kharis.org & kharis.org/kp2"
    : isKp2
      ? "kharis.org/kp2"
      : "kharis.org";
  const otherWorkspace: SiteContentsWorkspace = isKp2 ? "kharis" : "kp2";
  const otherLabel = isKp2 ? "Kharis Website" : "KP2 Website";
  const visibleWorkspaces = workspacesForRole(role, reach);
  const canOpenOther = !isGeneral && visibleWorkspaces.some((item) => item.id === otherWorkspace);
  const canOpenGeneral = !isGeneral && visibleWorkspaces.some((item) => item.id === "general");
  const showFullForm = !isGeneral || syncMode === "full";
  const uploadScope = isGeneral ? "shared" : workspace;

  useEffect(() => {
    let cancelled = false;
    setDraft(null);
    setError("");
    const load = isGeneral
      ? Promise.all([getFastingSettings("kharis"), getFastingSettings("kp2")]).then(
          ([kharisLoaded, kp2Loaded]) => kharisLoaded ?? kp2Loaded,
        )
      : getFastingSettings(workspace);

    load
      .then((loaded) => {
        if (cancelled) return;
        setDraft(loaded ?? { ...DEFAULT_FASTING_SETTINGS });
      })
      .catch((caught) => {
        if (!cancelled) {
          setError(caught instanceof Error ? caught.message : "Could not load fasting settings.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [workspace, isGeneral]);

  async function onSave(event: React.FormEvent) {
    event.preventDefault();
    if (!draft) return;
    setSaving(true);
    try {
      if (isGeneral) {
        const synced = await syncFastingToWebsites(draft, syncMode);
        setDraft(synced.kharis);
        toast.success(
          syncMode === "media"
            ? "Shared Fasting cover & PDF synced to Kharis & KP2"
            : "Full Fasting settings synced to Kharis & KP2",
        );
      } else {
        const saved = await saveFastingSettings(workspace, draft);
        setDraft(saved);
        toast.success(`${siteLabel} Fasting settings saved`);
      }
    } catch (caught) {
      toast.error(caught instanceof Error ? caught.message : "Could not save fasting settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-4xl space-y-6 pb-12">
      <PageHeader
        icon={<IconTile icon={isGeneral ? Layers : BookOpen} className="h-12 w-12 rounded-2xl" />}
        title={isGeneral ? "Shared Fasting" : `${siteLabel} Fasting`}
        description={
          isGeneral
            ? "Manage Fasting once and sync the toggle, schedule copy, cover photo or video, and booklet PDF to both Kharis Website and KP2 Website."
            : `Toggle Fasting on ${siteHost}, upload a schedule cover photo or video, and attach the fasting booklet PDF download.`
        }
        action={
          <div className="flex flex-wrap items-center gap-2">
            {canOpenGeneral ? (
              <Link
                href={hrefWithWorkspace("/fasting", "general")}
                className={buttonClasses("outline", "sm")}
              >
                <Layers className="h-3.5 w-3.5" />
                Shared Fasting
              </Link>
            ) : null}
            {canOpenOther ? (
              <Link
                href={hrefWithWorkspace("/fasting", otherWorkspace)}
                className={buttonClasses("outline", "sm")}
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
                Switch to {otherLabel}
              </Link>
            ) : null}
            {isGeneral ? (
              <>
                <Link
                  href={hrefWithWorkspace("/fasting", "kharis")}
                  className={buttonClasses("outline", "sm")}
                >
                  Kharis Fasting
                </Link>
                <Link
                  href={hrefWithWorkspace("/fasting", "kp2")}
                  className={buttonClasses("outline", "sm")}
                >
                  KP2 Fasting
                </Link>
              </>
            ) : null}
          </div>
        }
      />

      {error ? <ErrorNotice message={error} /> : null}

      {draft ? (
        <form className="space-y-6" onSubmit={onSave}>
          {isGeneral ? (
            <SectionCard
              title="Sync mode (Kharis Website + KP2 Website)"
              className="studio-card-enter"
              bodyClassName="space-y-3 p-5"
            >
              <p className="text-xs text-muted-foreground">
                Choose whether saving updates all Fasting settings on both websites or pushes only
                the shared cover media and booklet PDF.
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setSyncMode("full")}
                  className={cn(
                    "rounded-lg border p-3.5 text-left transition-colors",
                    syncMode === "full"
                      ? "border-primary bg-primary/10"
                      : "border-border bg-muted/30 hover:bg-muted/50",
                  )}
                >
                  <p className="text-sm font-semibold">Sync full Fasting</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Syncs visibility toggle, date badge, title, cover photo or video, and booklet
                    PDF to both Kharis and KP2.
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setSyncMode("media")}
                  className={cn(
                    "rounded-lg border p-3.5 text-left transition-colors",
                    syncMode === "media"
                      ? "border-primary bg-primary/10"
                      : "border-border bg-muted/30 hover:bg-muted/50",
                  )}
                >
                  <p className="text-sm font-semibold">Sync cover &amp; PDF only</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Updates the schedule cover media and booklet PDF on both sites while keeping
                    each site&apos;s own toggle and copy untouched.
                  </p>
                </button>
              </div>
            </SectionCard>
          ) : null}

          {/* 1. Feature Toggle & Schedule Header */}
          {showFullForm ? (
            <SectionCard
              title="Fasting visibility & schedule copy"
              className="studio-card-enter"
              bodyClassName="space-y-5 p-5"
              action={
                <Badge tone={draft.isEnabled ? "success" : "muted"}>
                  <span
                    className={cn(
                      "mr-1.5 inline-block h-1.5 w-1.5 rounded-full",
                      draft.isEnabled ? "bg-success animate-pulse" : "bg-muted-foreground/50",
                    )}
                  />
                  {draft.isEnabled ? "Visible in nav" : "Hidden"}
                </Badge>
              }
            >
              <div className="rounded-lg border border-border bg-muted/40 px-3.5 py-3">
                <ToggleField
                  label={`Show "Fasting" dropdown in ${siteHost} navigation`}
                  checked={draft.isEnabled}
                  onChange={(isEnabled) => setDraft({ ...draft, isEnabled })}
                />
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Turn this off outside fasting season to hide the Fasting dropdown from the header
                  and mobile menu without changing code.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <TextField
                  label="Date badge"
                  value={draft.dateBadge}
                  onChange={(event) => setDraft({ ...draft, dateBadge: event.target.value })}
                  placeholder="1st - 21st June 2026"
                />
                <TextField
                  label="Schedule title"
                  value={draft.title}
                  onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                  placeholder="Fasting Schedule"
                />
              </div>

              <TextField
                label="Download button text"
                value={draft.downloadLabel}
                onChange={(event) => setDraft({ ...draft, downloadLabel: event.target.value })}
                placeholder="Download Booklet (PDF)"
              />
            </SectionCard>
          ) : null}

          {/* 2. Optional Schedule Cover Photo or Video */}
          <SectionCard
            title="Schedule cover media (optional)"
            className="studio-card-enter"
            bodyClassName="space-y-4 p-5"
            action={
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                {coverMediaType === "video" ? (
                  <Video className="h-3.5 w-3.5" />
                ) : (
                  <ImageIcon className="h-3.5 w-3.5" />
                )}
                Replaces purple card when set
              </span>
            }
          >
            <p className="text-xs text-muted-foreground">
              Upload a poster, graphic, or video (.mp4, .mov, .webm) to replace the default purple
              &ldquo;Fasting Schedule&rdquo; box on{" "}
              <code className="text-[11px]">/fasting/schedule</code>. Leave blank to keep the
              branded purple cover card.
            </p>

            <MediaDrop
              label="Upload schedule photo or video"
              value={draft.coverImageUrl}
              mediaType={coverMediaType}
              folder="fasting"
              subfolder={`${uploadScope}/schedule`}
              preservePrevious
              onChange={(coverImageUrl, kind) =>
                setDraft({
                  ...draft,
                  coverImageUrl,
                  coverMediaType: coverImageUrl ? kind : undefined,
                })
              }
            />

            {draft.coverImageUrl.trim() ? (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 px-3.5 py-2.5">
                <span className="text-xs text-muted-foreground">Display cover as</span>
                <div className="inline-flex rounded-lg border border-border bg-muted/40 p-0.5">
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, coverMediaType: "image" })}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors",
                      coverMediaType === "image"
                        ? "bg-card text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    Photo
                  </button>
                  <button
                    type="button"
                    onClick={() => setDraft({ ...draft, coverMediaType: "video" })}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors",
                      coverMediaType === "video"
                        ? "bg-card text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <Video className="h-3.5 w-3.5" />
                    Video
                  </button>
                </div>
              </div>
            ) : null}

            <TextField
              label="Media description (alt text)"
              value={draft.coverImageAlt}
              onChange={(event) => setDraft({ ...draft, coverImageAlt: event.target.value })}
              placeholder="Fasting Schedule 1st - 21st June 2026"
            />

            {/* Live visual preview */}
            <div className="rounded-lg border border-border bg-muted/20 p-4">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Preview · {fastingToolbarLabel(draft.dateBadge)}
              </p>
              {previewCoverSrc ? (
                <div className="mx-auto max-w-md overflow-hidden border border-border bg-background">
                  {coverMediaType === "video" ? (
                    <video
                      src={previewCoverSrc}
                      controls
                      muted
                      loop
                      playsInline
                      preload="metadata"
                      aria-label={draft.coverImageAlt || draft.title}
                      onError={() => {
                        if (!useDevLocalCover && devLocalCoverUrl) setUseDevLocalCover(true);
                      }}
                      className="block h-auto w-full bg-black object-contain"
                    />
                  ) : (
                    <img
                      src={previewCoverSrc}
                      alt={draft.coverImageAlt || draft.title}
                      onError={() => {
                        if (!useDevLocalCover && devLocalCoverUrl) setUseDevLocalCover(true);
                      }}
                      className="block h-auto w-full object-contain"
                    />
                  )}
                </div>
              ) : (
                <div
                  className="mx-auto max-w-md p-8 text-center text-white"
                  style={{
                    background: "linear-gradient(155deg, #630ed4 0%, #3d0787 52%, #270659 100%)",
                  }}
                >
                  <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[#ffde59]">
                    {isKp2 ? FASTING_SCHEDULE.coverBrandKp2 : FASTING_SCHEDULE.coverBrandKharis}
                  </p>
                  <p className="mt-3 text-2xl font-extrabold">
                    {draft.title.trim() || FASTING_SCHEDULE.title}
                  </p>
                  <p className="mt-3 inline-block border border-white/25 bg-black/20 px-3 py-1 text-xs font-semibold">
                    {draft.dateBadge.trim() || FASTING_SCHEDULE.badge}
                  </p>
                </div>
              )}
            </div>
          </SectionCard>

          {/* 3. Booklet PDF Upload or Link */}
          <SectionCard
            title="Fasting booklet PDF"
            className="studio-card-enter"
            bodyClassName="space-y-4 p-5"
            action={
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <FileText className="h-3.5 w-3.5" />
                Upload or paste PDF link
              </span>
            }
          >
            <p className="text-xs text-muted-foreground">
              Upload the fasting schedule booklet PDF or paste a direct PDF link below. Pressing
              &ldquo;View Booklet&rdquo; opens an interactive page-flipping booklet on{" "}
              <code className="text-[11px]">/fasting/booklet</code>, with &ldquo;
              {draft.downloadLabel.trim() || FASTING_SCHEDULE.downloadLabel}&rdquo; right underneath
              to download the PDF.
            </p>

            <PdfDrop
              label="Upload booklet PDF"
              value={draft.pdfUrl}
              folder="fasting"
              subfolder={`${uploadScope}/booklet`}
              preservePrevious
              onChange={(pdfUrl) => setDraft({ ...draft, pdfUrl })}
            />

            <TextField
              label="Or paste PDF link"
              value={draft.pdfUrl}
              onChange={(event) => setDraft({ ...draft, pdfUrl: event.target.value })}
              placeholder="https://images.kharis.org/site-media/fasting/..."
            />

            {safePdfUrl ? (
              <div className="flex items-center justify-between rounded-lg border border-border bg-muted/30 px-3.5 py-2.5 text-xs">
                <span className="truncate font-medium text-foreground">
                  PDF linked and ready to download
                </span>
                <a
                  href={safePdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex shrink-0 items-center gap-1 font-semibold text-primary hover:underline"
                >
                  Test PDF
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                If left blank here, the site will fall back to the shared PDF uploaded under{" "}
                <Link href="/documents" className="font-medium text-primary underline">
                  General → Documents
                </Link>{" "}
                (if one is set).
              </p>
            )}
          </SectionCard>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-5 py-3.5 shadow-card">
            <div className="space-y-0.5">
              <p className="text-xs text-muted-foreground">
                {isGeneral ? (
                  <>
                    Syncs directly to <code className="font-mono">site_contents_kharis</code> &amp;{" "}
                    <code className="font-mono">site_contents_kp2</code>.
                  </>
                ) : (
                  <>
                    Saves directly to <code className="font-mono">site_contents_{workspace}</code>{" "}
                    and publishes to <strong className="text-foreground">{siteHost}</strong>.
                  </>
                )}
              </p>
              <Link
                href={hrefWithWorkspace("/spotlight", workspace)}
                className="inline-block text-xs font-medium text-muted-foreground hover:text-foreground hover:underline"
              >
                Manage Spotlight &amp; seasonal toggles →
              </Link>
            </div>
            <Button type="submit" disabled={saving}>
              {saving
                ? "Saving…"
                : isGeneral
                  ? syncMode === "media"
                    ? "Sync cover & PDF to Kharis & KP2"
                    : "Sync full Fasting to Kharis & KP2"
                  : `Save ${siteLabel} Fasting`}
            </Button>
          </div>
        </form>
      ) : !error ? (
        <Skeleton className="h-72" />
      ) : null}
    </div>
  );
}

function isFastingWorkspace(value: WorkspaceId): value is FastingEditorWorkspace {
  return value === "general" || isSiteContentsWorkspace(value);
}

export default function FastingStudioPage() {
  const workspace = useWorkspaceId();
  if (!workspace) return <PickWorkspace />;
  if (!isFastingWorkspace(workspace)) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
        Fasting belongs to General, Kharis Website, or KP2 Website. Open one of those from the
        sidebar.
      </div>
    );
  }
  return <FastingEditor workspace={workspace} />;
}
