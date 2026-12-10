"use client";

import { ArrowLeftRight, BookOpen, ExternalLink, FileText, ImageIcon } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ErrorNotice, IconTile, SectionCard } from "@/components/studio/blocks";
import { TextField, ToggleField } from "@/components/studio/fields";
import { ImageDrop, PdfDrop } from "@/components/studio/image-drop";
import { PageHeader } from "@/components/studio/page-header";
import { PickWorkspace } from "@/components/studio/pick-workspace";
import { Badge } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getFastingSettings, saveFastingSettings } from "@/lib/site-contents";
import { isSiteContentsWorkspace, type SiteContentsWorkspace } from "@/lib/site-contents-schema";
import { useStudioRole } from "@/lib/studio-role";
import { cn } from "@/lib/utils";
import { useWorkspaceId } from "@/lib/workspace-context";
import { hrefWithWorkspace, workspacesForRole } from "@/lib/workspaces";
import {
  DEFAULT_FASTING_SETTINGS,
  FASTING_SCHEDULE,
  fastingToolbarLabel,
  type FastingSettings,
} from "../../../../shared/fasting";

function safeHttpOrRelativeUrl(raw: string | null | undefined): string {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.startsWith("/\\")) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") return parsed.href;
  } catch {
    return "";
  }
  return "";
}

function FastingEditor({ workspace }: { workspace: SiteContentsWorkspace }) {
  const { role, reach } = useStudioRole();
  const [draft, setDraft] = useState<FastingSettings | null>(null);
  const [useDevLocalCover, setUseDevLocalCover] = useState(false);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const safeCoverUrl = safeHttpOrRelativeUrl(draft?.coverImageUrl);
  const devLocalCoverUrl =
    process.env.NODE_ENV === "development" &&
    safeCoverUrl.startsWith("https://images.kharis.org/site-media/")
      ? `/api/media/${safeCoverUrl.slice("https://images.kharis.org/".length)}`
      : "";
  const previewCoverSrc = useDevLocalCover && devLocalCoverUrl ? devLocalCoverUrl : safeCoverUrl;
  const safePdfUrl = safeHttpOrRelativeUrl(draft?.pdfUrl);

  useEffect(() => {
    setUseDevLocalCover(false);
  }, [safeCoverUrl]);

  const isKp2 = workspace === "kp2";
  const siteLabel = isKp2 ? "KP2 Website" : "Kharis Website";
  const siteHost = isKp2 ? "kharis.org/kp2" : "kharis.org";
  const otherWorkspace: SiteContentsWorkspace = isKp2 ? "kharis" : "kp2";
  const otherLabel = isKp2 ? "Kharis Website" : "KP2 Website";
  const canOpenOther = workspacesForRole(role, reach).some((item) => item.id === otherWorkspace);

  useEffect(() => {
    let cancelled = false;
    setDraft(null);
    setError("");
    getFastingSettings(workspace)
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
  }, [workspace]);

  async function onSave(event: React.FormEvent) {
    event.preventDefault();
    if (!draft) return;
    setSaving(true);
    try {
      const saved = await saveFastingSettings(workspace, draft);
      setDraft(saved);
      toast.success(`${siteLabel} Fasting settings saved`);
    } catch (caught) {
      toast.error(caught instanceof Error ? caught.message : "Could not save fasting settings.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-4xl space-y-6 pb-12">
      <PageHeader
        icon={<IconTile icon={BookOpen} className="h-12 w-12 rounded-2xl" />}
        title={`${siteLabel} Fasting`}
        description={`Toggle Fasting on ${siteHost}, upload a schedule cover picture, and attach the fasting booklet PDF download.`}
        action={
          canOpenOther ? (
            <Link
              href={hrefWithWorkspace("/fasting", otherWorkspace)}
              className={buttonClasses("outline", "sm")}
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              Switch to {otherLabel}
            </Link>
          ) : undefined
        }
      />

      {error ? <ErrorNotice message={error} /> : null}

      {draft ? (
        <form className="space-y-6" onSubmit={onSave}>
          {/* 1. Feature Toggle & Schedule Header */}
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

          {/* 2. Optional Schedule Cover Picture */}
          <SectionCard
            title="Schedule cover picture (optional)"
            className="studio-card-enter"
            bodyClassName="space-y-4 p-5"
            action={
              <span className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                <ImageIcon className="h-3.5 w-3.5" />
                Replaces purple card when set
              </span>
            }
          >
            <p className="text-xs text-muted-foreground">
              Upload a poster or graphic to replace the default purple &ldquo;Fasting
              Schedule&rdquo; box on <code className="text-[11px]">/fasting/schedule</code>. Leave
              blank to keep the branded purple cover card.
            </p>

            <ImageDrop
              label="Upload schedule picture"
              value={draft.coverImageUrl}
              folder="fasting"
              subfolder={`${workspace}/schedule`}
              onChange={(coverImageUrl) => setDraft({ ...draft, coverImageUrl })}
            />

            <TextField
              label="Image description (alt text)"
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
                  <img
                    src={previewCoverSrc}
                    alt={draft.coverImageAlt || draft.title}
                    onError={() => {
                      if (!useDevLocalCover && devLocalCoverUrl) setUseDevLocalCover(true);
                    }}
                    className="block h-auto w-full object-contain"
                  />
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
              Upload the fasting schedule booklet PDF or paste a direct PDF link below. Pressing the
              booklet cover or &ldquo;{draft.downloadLabel.trim() || FASTING_SCHEDULE.downloadLabel}
              &rdquo; button downloads this file for visitors.
            </p>

            <PdfDrop
              label="Upload booklet PDF"
              value={draft.pdfUrl}
              folder="fasting"
              subfolder={`${workspace}/booklet`}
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

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
            <Link
              href={hrefWithWorkspace("/spotlight", workspace)}
              className="text-xs font-medium text-muted-foreground hover:text-foreground hover:underline"
            >
              Manage Spotlight &amp; seasonal toggles →
            </Link>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : `Save ${siteLabel} Fasting`}
            </Button>
          </div>
        </form>
      ) : !error ? (
        <Skeleton className="h-72" />
      ) : null}
    </div>
  );
}

export default function FastingStudioPage() {
  const workspace = useWorkspaceId();
  if (!workspace) return <PickWorkspace />;
  if (!isSiteContentsWorkspace(workspace)) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
        Fasting belongs to the Kharis Website or KP2 Website workspace. Open one of those from the
        sidebar.
      </div>
    );
  }
  return <FastingEditor workspace={workspace} />;
}
