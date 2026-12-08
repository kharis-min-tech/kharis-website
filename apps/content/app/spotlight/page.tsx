"use client";

import { ArrowLeftRight, ImageIcon, Plus, Sparkles, Trash2, Video } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ErrorNotice, IconTile, SectionCard } from "@/components/studio/blocks";
import { AreaField, SelectField, TextField, ToggleField } from "@/components/studio/fields";
import { ImageDrop, VideoDrop } from "@/components/studio/image-drop";
import { PageHeader } from "@/components/studio/page-header";
import { PickWorkspace } from "@/components/studio/pick-workspace";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button, buttonClasses } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  getSeasonalFeatures,
  getSpotlightCampaign,
  saveSeasonalFeatures,
  saveSpotlightCampaign,
} from "@/lib/site-contents";
import { DEFAULT_SEASONAL_FEATURES, type SeasonalFeatures } from "../../../../shared/fasting";
import { isSiteContentsWorkspace, type SiteContentsWorkspace } from "@/lib/site-contents-schema";
import { useStudioRole } from "@/lib/studio-role";
import { cn } from "@/lib/utils";
import { useWorkspaceId } from "@/lib/workspace-context";
import { hrefWithWorkspace, workspacesForRole } from "@/lib/workspaces";
import {
  KP2_SPOTLIGHT_PRESETS,
  SPOTLIGHT_PRESETS,
  SPOTLIGHT_THEMES,
  formatLocalDateKey,
  isSpotlightActive,
  isSpotlightDateActive,
  parseDateKey,
  slugifyCampaignId,
  type SpotlightCampaign,
  type SpotlightDetail,
  type SpotlightHighlight,
  type SpotlightMediaType,
  type SpotlightTheme,
} from "../../../../shared/spotlight";

function statusFor(campaign: SpotlightCampaign): { label: string; tone: BadgeTone; live: boolean } {
  if (!campaign.isEnabled) return { label: "Off", tone: "muted", live: false };
  if (isSpotlightActive(campaign)) return { label: "Active now", tone: "success", live: true };

  const start = parseDateKey(campaign.startDate);
  const end = parseDateKey(campaign.endDate);
  const today = formatLocalDateKey(new Date());
  if (start && start > today && (!end || end >= start)) {
    return { label: "Scheduled", tone: "gold", live: false };
  }
  if (end && end < today && !isSpotlightDateActive(campaign)) {
    return { label: "Ended", tone: "muted", live: false };
  }
  return { label: "Check dates", tone: "danger", live: false };
}

function SpotlightEditor({ workspace }: { workspace: SiteContentsWorkspace }) {
  const { role, reach } = useStudioRole();
  const [draft, setDraft] = useState<SpotlightCampaign | null>(null);
  const [seasonal, setSeasonal] = useState<SeasonalFeatures>(DEFAULT_SEASONAL_FEATURES);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const isKp2 = workspace === "kp2";
  const siteLabel = isKp2 ? "KP2 Website" : "Kharis Website";
  const siteHost = isKp2 ? "kharis.org/kp2" : "kharis.org";
  const otherWorkspace: SiteContentsWorkspace = isKp2 ? "kharis" : "kp2";
  const otherLabel = isKp2 ? "Kharis Website" : "KP2 Website";
  const canOpenOther = workspacesForRole(role, reach).some((item) => item.id === otherWorkspace);
  const presets = isKp2 ? KP2_SPOTLIGHT_PRESETS : SPOTLIGHT_PRESETS;

  useEffect(() => {
    let cancelled = false;
    setDraft(null);
    setError("");
    Promise.all([getSpotlightCampaign(workspace), getSeasonalFeatures(workspace)])
      .then(([loaded, loadedSeasonal]) => {
        if (cancelled) return;
        const fallback = isKp2 ? KP2_SPOTLIGHT_PRESETS.christmas : SPOTLIGHT_PRESETS.christmas;
        setDraft(loaded ?? { ...fallback, isEnabled: false });
        setSeasonal(loadedSeasonal ?? { ...DEFAULT_SEASONAL_FEATURES });
      })
      .catch((caught) => {
        if (!cancelled) {
          setError(caught instanceof Error ? caught.message : "Could not load spotlight settings.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [workspace, isKp2]);

  async function onSave(event: React.FormEvent) {
    event.preventDefault();
    if (!draft) return;
    if (!draft.title.trim()) {
      toast.error("Add a headline title.");
      return;
    }
    const start = parseDateKey(draft.startDate);
    const end = parseDateKey(draft.endDate);
    if (!start || !end) {
      toast.error("Choose both a valid start date and end date.");
      return;
    }
    if (end < start) {
      toast.error("End date must be on or after the start date.");
      return;
    }

    setSaving(true);
    try {
      const saved = await saveSpotlightCampaign(workspace, draft);
      const savedSeasonal = await saveSeasonalFeatures(workspace, seasonal);
      setDraft(saved);
      setSeasonal(savedSeasonal);
      toast.success(`${siteLabel} spotlight & seasonal toggles saved`);
    } catch (caught) {
      toast.error(caught instanceof Error ? caught.message : "Could not save spotlight campaign.");
    } finally {
      setSaving(false);
    }
  }

  function applyPreset(presetKey: keyof typeof SPOTLIGHT_PRESETS) {
    const preset = presets[presetKey];
    setDraft((current) => ({
      ...preset,
      isEnabled: current?.isEnabled ?? preset.isEnabled,
      mediaUrl: current?.mediaUrl ?? preset.mediaUrl,
    }));
    toast.success(
      `Loaded ${presetKey === "christmas" ? "Christmas" : presetKey === "nye" ? "New Year" : "Convention"} template`,
    );
  }

  function setMediaType(mediaType: SpotlightMediaType) {
    setDraft((current) => (current ? { ...current, mediaType } : current));
  }

  function updateDetail(index: number, patch: Partial<SpotlightDetail>) {
    setDraft((current) => {
      if (!current) return current;
      const details = [...(current.details ?? [])];
      details[index] = { ...(details[index] ?? { label: "", value: "" }), ...patch };
      return { ...current, details };
    });
  }

  function addDetail() {
    setDraft((current) => {
      if (!current) return current;
      return {
        ...current,
        details: [...(current.details ?? []), { label: "", value: "" }],
      };
    });
  }

  function removeDetail(index: number) {
    setDraft((current) => {
      if (!current) return current;
      return {
        ...current,
        details: (current.details ?? []).filter((_, itemIndex) => itemIndex !== index),
      };
    });
  }

  function updateHighlight(index: number, patch: Partial<SpotlightHighlight>) {
    setDraft((current) => {
      if (!current) return current;
      const highlights = [...(current.highlights ?? [])];
      highlights[index] = {
        ...(highlights[index] ?? { time: "", title: "", detail: "" }),
        ...patch,
      };
      return { ...current, highlights };
    });
  }

  function addHighlight() {
    setDraft((current) => {
      if (!current) return current;
      return {
        ...current,
        highlights: [...(current.highlights ?? []), { time: "", title: "", detail: "" }],
      };
    });
  }

  function removeHighlight(index: number) {
    setDraft((current) => {
      if (!current) return current;
      return {
        ...current,
        highlights: (current.highlights ?? []).filter((_, itemIndex) => itemIndex !== index),
      };
    });
  }

  const badge = draft ? statusFor(draft) : null;
  const details = draft?.details ?? [];
  const highlights = draft?.highlights ?? [];
  const uploadSubfolder = `${workspace}/${draft?.id.trim() || draft?.theme || "campaign"}`;

  return (
    <div className="max-w-4xl space-y-6 pb-12">
      <PageHeader
        icon={<IconTile icon={Sparkles} className="h-12 w-12 rounded-2xl" />}
        title={`${siteLabel} Spotlight`}
        description={`Populate the seasonal Spotlight pop-up, photo or video, schedule, and newsletter details for ${siteHost}.`}
        action={
          canOpenOther ? (
            <Link
              href={hrefWithWorkspace("/spotlight", otherWorkspace)}
              className={buttonClasses("outline", "sm")}
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              Switch to {otherLabel}
            </Link>
          ) : undefined
        }
      />

      {error ? <ErrorNotice message={error} /> : null}

      {draft && badge ? (
        <form className="space-y-6" onSubmit={onSave}>
          {/* 1. Status, schedule & quick seasonal templates */}
          <SectionCard
            title="Status, theme & schedule"
            className="studio-card-enter"
            bodyClassName="space-y-5 p-5"
            action={
              <Badge tone={badge.tone}>
                <span
                  className={cn(
                    "mr-1.5 inline-block h-1.5 w-1.5 rounded-full",
                    badge.live ? "bg-success animate-pulse" : "bg-muted-foreground/50",
                  )}
                />
                {badge.label}
              </Badge>
            }
          >
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/40 px-3.5 py-3">
              <ToggleField
                label={`Show Spotlight on ${siteHost} during the active dates`}
                checked={draft.isEnabled}
                onChange={(isEnabled) => setDraft({ ...draft, isEnabled })}
              />
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 text-xs font-medium text-muted-foreground">Load preset:</span>
                <Button size="sm" variant="outline" onClick={() => applyPreset("christmas")}>
                  Christmas
                </Button>
                <Button size="sm" variant="outline" onClick={() => applyPreset("nye")}>
                  New Year
                </Button>
                <Button size="sm" variant="outline" onClick={() => applyPreset("announcement")}>
                  Convention
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/25 px-3.5 py-3">
              <ToggleField
                label={`Show seasonal Christmas hat on Grace's Mochi mascot (${siteHost})`}
                checked={seasonal.mascotChristmasHat}
                onChange={(mascotChristmasHat) => setSeasonal({ ...seasonal, mascotChristmasHat })}
              />
              <Link
                href={hrefWithWorkspace("/fasting", workspace)}
                className="text-xs font-semibold text-primary hover:underline"
              >
                Fasting toggle &amp; schedule →
              </Link>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <SelectField
                label="Visual theme"
                name="theme"
                value={draft.theme}
                onChange={(event) =>
                  setDraft({ ...draft, theme: event.target.value as SpotlightTheme })
                }
              >
                {SPOTLIGHT_THEMES.map((theme) => (
                  <option key={theme} value={theme}>
                    {theme === "christmas"
                      ? "Christmas (Snowfall)"
                      : theme === "nye"
                        ? "New Year (Fireworks)"
                        : theme === "announcement"
                          ? "Announcement"
                          : "Custom"}
                  </option>
                ))}
              </SelectField>

              <TextField
                label="Start date (inclusive)"
                name="startDate"
                type="date"
                required
                value={draft.startDate}
                onChange={(event) => setDraft({ ...draft, startDate: event.target.value })}
              />

              <TextField
                label="End date (inclusive)"
                name="endDate"
                type="date"
                required
                value={draft.endDate}
                onChange={(event) => setDraft({ ...draft, endDate: event.target.value })}
              />

              <TextField
                label="Campaign ID (slug)"
                name="id"
                value={draft.id}
                placeholder="christmas-carol-service-2026"
                onChange={(event) => setDraft({ ...draft, id: event.target.value })}
                onBlur={() => {
                  if (!draft.id.trim() && draft.title.trim()) {
                    setDraft({ ...draft, id: slugifyCampaignId(draft.title) });
                  }
                }}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Dismissals are stored per Campaign ID for the visitor&apos;s session. Change the ID
              when launching a new seasonal edition so returning visitors see the new Spotlight.
            </p>
          </SectionCard>

          {/* 2. Media upload (Photo or Video -> Cloudflare R2) */}
          <SectionCard title="Spotlight photo or video" bodyClassName="space-y-4 p-5">
            <p className="text-xs text-muted-foreground">
              Upload directly to Cloudflare R2 (images.kharis.org) or paste a media / YouTube /
              Vimeo URL.
            </p>
            <div className="inline-flex rounded-lg border border-border bg-muted/40 p-1">
              <button
                type="button"
                onClick={() => setMediaType("poster")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
                  draft.mediaType === "poster"
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <ImageIcon className="h-3.5 w-3.5" />
                Poster photo
              </button>
              <button
                type="button"
                onClick={() => setMediaType("video")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors",
                  draft.mediaType === "video"
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Video className="h-3.5 w-3.5" />
                Video player
              </button>
            </div>

            {draft.mediaType === "poster" ? (
              <ImageDrop
                label="Poster image (leave empty to show the seasonal graphic artwork)"
                folder="spotlight"
                subfolder={uploadSubfolder}
                value={draft.mediaUrl}
                onChange={(url) => setDraft({ ...draft, mediaUrl: url })}
              />
            ) : (
              <div className="space-y-3">
                <VideoDrop
                  label="Spotlight video (.mp4, .mov, or .webm)"
                  folder="spotlight"
                  subfolder={uploadSubfolder}
                  value={draft.mediaUrl}
                  onChange={(url) => setDraft({ ...draft, mediaUrl: url })}
                />
                <TextField
                  label="Or paste a direct video, YouTube, or Vimeo URL"
                  name="mediaUrl"
                  type="url"
                  value={draft.mediaUrl}
                  placeholder="https://images.kharis.org/... or https://www.youtube.com/live/..."
                  onChange={(event) => setDraft({ ...draft, mediaUrl: event.target.value })}
                />
              </div>
            )}
          </SectionCard>

          {/* 3. Hero copy, CTA & link */}
          <SectionCard title="Headline, button & link" bodyClassName="space-y-4 p-5">
            <p className="text-xs text-muted-foreground">
              What visitors see at the top of the Spotlight and where clicking the poster or main
              button takes them.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <TextField
                label="Headline"
                name="title"
                required
                value={draft.title}
                onChange={(event) => setDraft({ ...draft, title: event.target.value })}
              />
              <TextField
                label="Date / time badge"
                name="dateBadge"
                value={draft.dateBadge}
                placeholder="Sunday 20 Dec · 6:00 PM"
                onChange={(event) => setDraft({ ...draft, dateBadge: event.target.value })}
              />
            </div>

            <TextField
              label="Top masthead eyebrow"
              name="eyebrow"
              value={draft.eyebrow ?? ""}
              placeholder={
                isKp2
                  ? "KP2 SPOTLIGHT // CHRISTMAS EDITION"
                  : "Kharis Church Spotlight · Christmas Edition"
              }
              onChange={(event) => setDraft({ ...draft, eyebrow: event.target.value })}
            />

            <AreaField
              label="Hero subtitle"
              name="subtitle"
              rows={2}
              value={draft.subtitle}
              onChange={(event) => setDraft({ ...draft, subtitle: event.target.value })}
            />

            <div className="grid gap-4 sm:grid-cols-3">
              <TextField
                label="Primary CTA button text"
                name="ctaText"
                value={draft.ctaText}
                placeholder="Watch a Special Christmas Service"
                onChange={(event) => setDraft({ ...draft, ctaText: event.target.value })}
              />
              <TextField
                label="Redirect URL (page or YouTube link)"
                name="redirectUrl"
                value={draft.redirectUrl}
                placeholder="/locations or https://www.youtube.com/live/..."
                onChange={(event) => setDraft({ ...draft, redirectUrl: event.target.value })}
              />
              <TextField
                label="Short campaign label"
                name="pillLabel"
                value={draft.pillLabel}
                placeholder="Carol Service"
                onChange={(event) => setDraft({ ...draft, pillLabel: event.target.value })}
              />
            </div>
          </SectionCard>

          {/* 4. Scrollable newsletter / mini-page content */}
          <SectionCard
            title="Scrollable Spotlight content (mini-page / newsletter)"
            bodyClassName="space-y-6 p-5"
          >
            <p className="text-xs text-muted-foreground">
              Optional extra sections displayed as visitors scroll down inside the Spotlight.
            </p>
            {/* Quick details strip */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold">At-a-glance details</p>
                  <p className="text-xs text-muted-foreground">
                    Up to 4 quick info tiles (e.g. Date, Doors Open, Locations, Admission).
                  </p>
                </div>
                <Button size="sm" variant="outline" onClick={addDetail}>
                  <Plus className="h-3.5 w-3.5" />
                  Add detail
                </Button>
              </div>
              {details.length ? (
                <div className="space-y-2.5">
                  {details.map((item, index) => (
                    <div
                      key={index}
                      className="grid gap-2 rounded-lg border border-border bg-muted/30 p-3 sm:grid-cols-[10rem_minmax(0,1fr)_auto]"
                    >
                      <Input
                        aria-label={`Detail ${index + 1} label`}
                        value={item.label}
                        placeholder="Date"
                        onChange={(event) => updateDetail(index, { label: event.target.value })}
                      />
                      <Input
                        aria-label={`Detail ${index + 1} value`}
                        value={item.value}
                        placeholder="Sunday, 20 December 2026"
                        onChange={(event) => updateDetail(index, { value: event.target.value })}
                      />
                      <Button
                        size="icon"
                        variant="ghost"
                        aria-label="Remove detail"
                        onClick={() => removeDetail(index)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">No quick detail tiles added yet.</p>
              )}
            </div>

            {/* Editorial welcome / newsletter message */}
            <AreaField
              label="Editorial / newsletter message (separate paragraphs with a blank line)"
              name="body"
              rows={5}
              value={draft.body ?? ""}
              placeholder="Write a warm seasonal welcome note or church newsletter update..."
              onChange={(event) => setDraft({ ...draft, body: event.target.value })}
            />

            {/* Programme highlights */}
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold">Programme highlights / line-up</p>
                  <p className="text-xs text-muted-foreground">
                    Schedule blocks or featured moments shown in a 2-column grid.
                  </p>
                </div>
                <Button size="sm" variant="outline" onClick={addHighlight}>
                  <Plus className="h-3.5 w-3.5" />
                  Add highlight
                </Button>
              </div>
              {highlights.length ? (
                <div className="space-y-3">
                  {highlights.map((item, index) => (
                    <div
                      key={index}
                      className="space-y-2 rounded-lg border border-border bg-muted/30 p-3.5"
                    >
                      <div className="grid gap-2 sm:grid-cols-[9rem_minmax(0,1fr)_auto]">
                        <Input
                          aria-label={`Highlight ${index + 1} time or step`}
                          value={item.time}
                          placeholder="6:00 PM"
                          onChange={(event) => updateHighlight(index, { time: event.target.value })}
                        />
                        <Input
                          aria-label={`Highlight ${index + 1} title`}
                          value={item.title}
                          placeholder="Candlelit Carols & Live Choir"
                          onChange={(event) =>
                            updateHighlight(index, { title: event.target.value })
                          }
                        />
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label="Remove highlight"
                          onClick={() => removeHighlight(index)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <Input
                        aria-label={`Highlight ${index + 1} description`}
                        value={item.detail}
                        placeholder="Short description of what happens during this moment."
                        onChange={(event) => updateHighlight(index, { detail: event.target.value })}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">No programme highlights added yet.</p>
              )}
            </div>

            {/* Closing note */}
            <AreaField
              label="Closing note or scripture"
              name="closingNote"
              rows={2}
              value={draft.closingNote ?? ""}
              placeholder="Optional scripture verse or warm sign-off shown in the footer banner."
              onChange={(event) => setDraft({ ...draft, closingNote: event.target.value })}
            />
          </SectionCard>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-5 py-3.5 shadow-card">
            <p className="text-xs text-muted-foreground">
              Saves directly to <code className="font-mono">site_contents_{workspace}</code> and
              publishes to <strong className="text-foreground">{siteHost}</strong>.
            </p>
            <Button type="submit" disabled={saving}>
              {saving ? "Saving…" : `Save ${siteLabel} spotlight`}
            </Button>
          </div>
        </form>
      ) : error ? null : (
        <Skeleton className="h-96" />
      )}
    </div>
  );
}

export default function SpotlightPage() {
  const workspace = useWorkspaceId();
  if (!workspace) return <PickWorkspace />;
  if (!isSiteContentsWorkspace(workspace)) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
        Spotlight belongs to the Kharis Website or KP2 Website workspace. Open one of those from the
        sidebar.
      </div>
    );
  }
  return <SpotlightEditor workspace={workspace} />;
}
