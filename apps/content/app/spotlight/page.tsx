"use client";

import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  ImageIcon,
  Layers,
  Plus,
  Sparkles,
  Trash2,
  Video,
} from "lucide-react";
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
  getSavedSpotlightPresets,
  getSeasonalFeatures,
  getSpotlightCampaign,
  saveSpotlightAndSeasonal,
  syncSpotlightToWebsites,
  type SpotlightSyncMode,
} from "@/lib/site-contents";
import { DEFAULT_SEASONAL_FEATURES, type SeasonalFeatures } from "../../../../shared/fasting";
import { isSiteContentsWorkspace, type SiteContentsWorkspace } from "@/lib/site-contents-schema";
import { useStudioRole } from "@/lib/studio-role";
import { cn } from "@/lib/utils";
import { useWorkspaceId } from "@/lib/workspace-context";
import { hrefWithWorkspace, workspacesForRole, type WorkspaceId } from "@/lib/workspaces";
import {
  KP2_SPOTLIGHT_PRESETS,
  MAX_SPOTLIGHT_MEDIA,
  SPOTLIGHT_PRESETS,
  SPOTLIGHT_THEMES,
  applyDefaultSpotlightPreset,
  applySpotlightPreset,
  extractSpotlightPreset,
  formatLocalDateKey,
  isSpotlightActive,
  isSpotlightDateActive,
  isSpotlightPresetKey,
  parseDateKey,
  resolveSpotlightMedia,
  slugifyCampaignId,
  type SpotlightCampaign,
  type SpotlightDetail,
  type SpotlightHighlight,
  type SpotlightMediaItem,
  type SpotlightMediaType,
  type SpotlightPresetKey,
  type SpotlightSavedPresets,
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

type SpotlightEditorWorkspace = SiteContentsWorkspace | "general";

function withSyncedPrimaryMedia(
  campaign: SpotlightCampaign,
  media: SpotlightMediaItem[],
): SpotlightCampaign {
  const capped = media.slice(0, MAX_SPOTLIGHT_MEDIA);
  const first = capped.find((item) => item.url.trim()) ?? capped[0];
  return {
    ...campaign,
    media: capped,
    mediaType: first ? first.kind : campaign.mediaType,
    mediaUrl: first ? first.url : "",
  };
}

function SpotlightEditor({ workspace }: { workspace: SpotlightEditorWorkspace }) {
  const { role, reach } = useStudioRole();
  const [draft, setDraft] = useState<SpotlightCampaign | null>(null);
  const [savedPresets, setSavedPresets] = useState<SpotlightSavedPresets>({});
  const [seasonal, setSeasonal] = useState<SeasonalFeatures>(DEFAULT_SEASONAL_FEATURES);
  const [syncMode, setSyncMode] = useState<SpotlightSyncMode>("media");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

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
  const presets = isKp2 ? KP2_SPOTLIGHT_PRESETS : SPOTLIGHT_PRESETS;

  useEffect(() => {
    let cancelled = false;
    setDraft(null);
    setError("");
    const load = isGeneral
      ? Promise.all([
          getSpotlightCampaign("kharis"),
          getSpotlightCampaign("kp2"),
          getSeasonalFeatures("kharis"),
          getSavedSpotlightPresets("general"),
        ]).then(([kharisLoaded, kp2Loaded, loadedSeasonal, loadedPresets]) => ({
          loaded: kharisLoaded ?? kp2Loaded,
          loadedSeasonal,
          loadedPresets,
        }))
      : Promise.all([
          getSpotlightCampaign(workspace),
          getSeasonalFeatures(workspace),
          getSavedSpotlightPresets(workspace),
        ]).then(([loaded, loadedSeasonal, loadedPresets]) => ({
          loaded,
          loadedSeasonal,
          loadedPresets,
        }));

    load
      .then(({ loaded, loadedSeasonal, loadedPresets }) => {
        if (cancelled) return;
        const fallback = isKp2 ? KP2_SPOTLIGHT_PRESETS.christmas : SPOTLIGHT_PRESETS.christmas;
        const initial = loaded ?? {
          ...fallback,
          isEnabled: false,
          body: "",
          details: [],
          highlights: [],
        };
        setDraft({
          ...initial,
          media: resolveSpotlightMedia(initial),
        });
        setSavedPresets(loadedPresets);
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
  }, [workspace, isGeneral, isKp2]);

  async function onSave(event: React.FormEvent) {
    event.preventDefault();
    if (!draft) return;
    const validateDetails = !isGeneral || syncMode === "full";
    if (validateDetails) {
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
    }

    setSaving(true);
    try {
      if (isGeneral) {
        const synced = await syncSpotlightToWebsites(draft, seasonal, syncMode);
        setDraft({
          ...synced.kharis,
          media: resolveSpotlightMedia(synced.kharis),
        });
        if (syncMode === "full") {
          const snapshot = extractSpotlightPreset(
            synced.kharis,
            undefined,
            seasonal.mascotChristmasHat,
          );
          if (snapshot) {
            setSavedPresets((current) => ({ ...current, [snapshot.theme]: snapshot }));
          }
        }
        toast.success(
          syncMode === "media"
            ? "Shared Spotlight media synced to Kharis & KP2"
            : "Full Spotlight & seasonal settings synced to Kharis & KP2",
        );
      } else {
        const {
          spotlight: saved,
          seasonal: savedSeasonal,
          spotlightPresets: nextPresets,
        } = await saveSpotlightAndSeasonal(workspace, draft, seasonal);
        setDraft({
          ...saved,
          media: resolveSpotlightMedia(saved),
        });
        if (nextPresets) setSavedPresets(nextPresets);
        setSeasonal(savedSeasonal);
        toast.success(`${siteLabel} spotlight & seasonal toggles saved`);
      }
    } catch (caught) {
      toast.error(caught instanceof Error ? caught.message : "Could not save spotlight campaign.");
    } finally {
      setSaving(false);
    }
  }

  function rememberCurrentHat(theme: SpotlightTheme, checked: boolean) {
    if (!isSpotlightPresetKey(theme)) return;
    setSavedPresets((current) => {
      const existing = current[theme];
      if (!existing && !draft) return current;
      const base = existing ?? extractSpotlightPreset(draft!, undefined, checked);
      if (!base) return current;
      return {
        ...current,
        [theme]: { ...base, mascotChristmasHat: checked },
      };
    });
  }

  function loadSavedTheme(presetKey: SpotlightPresetKey) {
    const label =
      presetKey === "christmas" ? "Christmas" : presetKey === "nye" ? "New Year" : "Convention";
    if (draft) {
      rememberCurrentHat(draft.theme, seasonal.mascotChristmasHat);
    }
    const saved = savedPresets[presetKey];
    const defaultPreset = presets[presetKey];
    setDraft((current) => {
      if (!current) return current;
      return saved
        ? applySpotlightPreset(current, saved)
        : applyDefaultSpotlightPreset(current, defaultPreset);
    });
    const nextHat =
      typeof saved?.mascotChristmasHat === "boolean"
        ? saved.mascotChristmasHat
        : presetKey === "christmas";
    setSeasonal((current) => ({ ...current, mascotChristmasHat: nextHat }));
    toast.success(saved ? `Loaded latest saved ${label} theme` : `Loaded default ${label} preset`);
  }

  function loadDefaultPreset() {
    if (!draft) return;
    const presetKey: SpotlightPresetKey = isSpotlightPresetKey(draft.theme)
      ? draft.theme
      : "christmas";
    const label =
      presetKey === "christmas" ? "Christmas" : presetKey === "nye" ? "New Year" : "Convention";
    const defaultPreset = presets[presetKey];
    setDraft((current) =>
      current ? applyDefaultSpotlightPreset(current, defaultPreset) : current,
    );
    setSeasonal((current) => ({ ...current, mascotChristmasHat: presetKey === "christmas" }));
    toast.success(`Reset to default ${label} preset`);
  }

  function updateMediaSlots(next: SpotlightMediaItem[]) {
    setDraft((current) => (current ? withSyncedPrimaryMedia(current, next) : current));
  }

  function addMediaSlot(kind: SpotlightMediaType) {
    setDraft((current) => {
      if (!current) return current;
      const slots = current.media ?? resolveSpotlightMedia(current);
      if (slots.length >= MAX_SPOTLIGHT_MEDIA) return current;
      return withSyncedPrimaryMedia(current, [...slots, { kind, url: "", label: "" }]);
    });
  }

  function updateMediaSlot(index: number, patch: Partial<SpotlightMediaItem>) {
    setDraft((current) => {
      if (!current) return current;
      const slots = [...(current.media ?? resolveSpotlightMedia(current))];
      slots[index] = { ...(slots[index] ?? { kind: "poster", url: "" }), ...patch };
      return withSyncedPrimaryMedia(current, slots);
    });
  }

  function moveMediaSlot(index: number, delta: -1 | 1) {
    setDraft((current) => {
      if (!current) return current;
      const slots = [...(current.media ?? resolveSpotlightMedia(current))];
      const target = index + delta;
      if (target < 0 || target >= slots.length) return current;
      const [moved] = slots.splice(index, 1);
      if (!moved) return current;
      slots.splice(target, 0, moved);
      return withSyncedPrimaryMedia(current, slots);
    });
  }

  function removeMediaSlot(index: number) {
    setDraft((current) => {
      if (!current) return current;
      const slots = (current.media ?? resolveSpotlightMedia(current)).filter(
        (_, itemIndex) => itemIndex !== index,
      );
      return withSyncedPrimaryMedia(current, slots);
    });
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
  const mediaSlots = draft ? (draft.media ?? resolveSpotlightMedia(draft)) : [];
  const showFullForm = !isGeneral || syncMode === "full";
  const uploadSubfolder = `${isGeneral ? "shared" : workspace}/${draft?.id.trim() || draft?.theme || "campaign"}`;

  return (
    <div className="max-w-4xl space-y-6 pb-12">
      <PageHeader
        icon={<IconTile icon={isGeneral ? Layers : Sparkles} className="h-12 w-12 rounded-2xl" />}
        title={isGeneral ? "Shared Spotlight" : `${siteLabel} Spotlight`}
        description={
          isGeneral
            ? "Upload Spotlight media once (up to 4 photos or videos) and sync media or full campaigns to both Kharis Website and KP2 Website."
            : `Populate the seasonal Spotlight pop-up, photos or videos, schedule, and newsletter details for ${siteHost}.`
        }
        action={
          <div className="flex flex-wrap items-center gap-2">
            {canOpenGeneral ? (
              <Link
                href={hrefWithWorkspace("/spotlight", "general")}
                className={buttonClasses("outline", "sm")}
              >
                <Layers className="h-3.5 w-3.5" />
                Shared Spotlight
              </Link>
            ) : null}
            {canOpenOther ? (
              <Link
                href={hrefWithWorkspace("/spotlight", otherWorkspace)}
                className={buttonClasses("outline", "sm")}
              >
                <ArrowLeftRight className="h-3.5 w-3.5" />
                Switch to {otherLabel}
              </Link>
            ) : null}
            {isGeneral ? (
              <>
                <Link
                  href={hrefWithWorkspace("/spotlight", "kharis")}
                  className={buttonClasses("outline", "sm")}
                >
                  Kharis Spotlight
                </Link>
                <Link
                  href={hrefWithWorkspace("/spotlight", "kp2")}
                  className={buttonClasses("outline", "sm")}
                >
                  KP2 Spotlight
                </Link>
              </>
            ) : null}
          </div>
        }
      />

      {error ? <ErrorNotice message={error} /> : null}

      {draft && badge ? (
        <form className="space-y-6" onSubmit={onSave}>
          {isGeneral ? (
            <SectionCard
              title="Sync mode (Kharis Website + KP2 Website)"
              className="studio-card-enter"
              bodyClassName="space-y-3 p-5"
            >
              <p className="text-xs text-muted-foreground">
                Choose whether saving pushes only the shared media below or replaces the full
                Spotlight copy, dates, and seasonal toggles on both websites.
              </p>
              <div className="grid gap-3 sm:grid-cols-2">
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
                  <p className="text-sm font-semibold">Sync media only</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Updates the 1–4 photos &amp; videos on both Kharis and KP2 while keeping each
                    site&apos;s own text, dates, and links untouched.
                  </p>
                </button>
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
                  <p className="text-sm font-semibold">Sync full Spotlight</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Syncs media, dates, headline, and details to both sites (automatically mapping{" "}
                    <code className="font-mono">/locations</code> and{" "}
                    <code className="font-mono">/branches</code>).
                  </p>
                </button>
              </div>
            </SectionCard>
          ) : null}

          {/* 1. Status, schedule & quick seasonal templates */}
          {showFullForm ? (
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
                  <span className="mr-1 text-xs font-medium text-muted-foreground">
                    Saved themes:
                  </span>
                  <Button size="sm" variant="outline" onClick={() => loadSavedTheme("christmas")}>
                    {savedPresets.christmas ? (
                      <span
                        className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-primary"
                        aria-hidden
                      />
                    ) : null}
                    Christmas
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => loadSavedTheme("nye")}>
                    {savedPresets.nye ? (
                      <span
                        className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-primary"
                        aria-hidden
                      />
                    ) : null}
                    New Year
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => loadSavedTheme("announcement")}
                  >
                    {savedPresets.announcement ? (
                      <span
                        className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-primary"
                        aria-hidden
                      />
                    ) : null}
                    Convention
                  </Button>
                  <Button size="sm" variant="ghost" onClick={loadDefaultPreset}>
                    Load default preset
                  </Button>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-muted/25 px-3.5 py-3">
                <ToggleField
                  label={`Show seasonal Christmas hat on Grace's Mochi mascot (${siteHost})`}
                  checked={seasonal.mascotChristmasHat}
                  onChange={(mascotChristmasHat) => {
                    rememberCurrentHat(draft.theme, mascotChristmasHat);
                    setSeasonal({ ...seasonal, mascotChristmasHat });
                  }}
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
                  onChange={(event) => {
                    const nextTheme = event.target.value as SpotlightTheme;
                    rememberCurrentHat(draft.theme, seasonal.mascotChristmasHat);
                    setDraft({ ...draft, theme: nextTheme });
                    if (isSpotlightPresetKey(nextTheme)) {
                      const saved = savedPresets[nextTheme];
                      const nextHat =
                        typeof saved?.mascotChristmasHat === "boolean"
                          ? saved.mascotChristmasHat
                          : nextTheme === "christmas";
                      setSeasonal((current) => ({ ...current, mascotChristmasHat: nextHat }));
                    }
                  }}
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
                Change the Campaign ID when launching a new seasonal edition.
              </p>
            </SectionCard>
          ) : null}

          {/* 2. Media upload (Up to 4 mixed Photos or Videos -> Cloudflare R2) */}
          <SectionCard
            title={`Spotlight media (${mediaSlots.length}/${MAX_SPOTLIGHT_MEDIA})`}
            bodyClassName="space-y-4 p-5"
            action={
              <div className="flex flex-wrap items-center gap-2">
                {mediaSlots.length ? (
                  <Button size="sm" variant="ghost" onClick={() => updateMediaSlots([])}>
                    Clear all
                  </Button>
                ) : null}
                <Button
                  size="sm"
                  variant="outline"
                  disabled={mediaSlots.length >= MAX_SPOTLIGHT_MEDIA}
                  onClick={() => addMediaSlot("poster")}
                >
                  <ImageIcon className="h-3.5 w-3.5" />
                  Add photo
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={mediaSlots.length >= MAX_SPOTLIGHT_MEDIA}
                  onClick={() => addMediaSlot("video")}
                >
                  <Video className="h-3.5 w-3.5" />
                  Add video
                </Button>
              </div>
            }
          >
            <p className="text-xs text-muted-foreground">
              Add up to 4 mixed photos and videos (for example: a New Year video, Year Declaration
              poster, and Month Declaration poster). Visitors can switch between them with 4
              buttons, or they advance automatically after each video ends / every few seconds.
            </p>

            {mediaSlots.length ? (
              <div className="space-y-4">
                {mediaSlots.map((slot, index) => (
                  <div
                    key={index}
                    className="space-y-3 rounded-xl border border-border bg-muted/25 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge tone={index === 0 ? "accent" : "muted"}>
                          {index === 0 ? "Slot 1 · Hero" : `Slot ${index + 1}`}
                        </Badge>
                        <div className="inline-flex rounded-lg border border-border bg-muted/40 p-0.5">
                          <button
                            type="button"
                            onClick={() => updateMediaSlot(index, { kind: "poster" })}
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors",
                              slot.kind === "poster"
                                ? "bg-card text-foreground shadow-sm"
                                : "text-muted-foreground hover:text-foreground",
                            )}
                          >
                            <ImageIcon className="h-3.5 w-3.5" />
                            Photo
                          </button>
                          <button
                            type="button"
                            onClick={() => updateMediaSlot(index, { kind: "video" })}
                            className={cn(
                              "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-semibold transition-colors",
                              slot.kind === "video"
                                ? "bg-card text-foreground shadow-sm"
                                : "text-muted-foreground hover:text-foreground",
                            )}
                          >
                            <Video className="h-3.5 w-3.5" />
                            Video
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-1">
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Move media ${index + 1} up`}
                          disabled={index === 0}
                          onClick={() => moveMediaSlot(index, -1)}
                        >
                          <ArrowUp className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Move media ${index + 1} down`}
                          disabled={index === mediaSlots.length - 1}
                          onClick={() => moveMediaSlot(index, 1)}
                        >
                          <ArrowDown className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Remove media ${index + 1}`}
                          onClick={() => removeMediaSlot(index)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    <TextField
                      label="Switcher button label (optional)"
                      name={`media-label-${index}`}
                      value={slot.label ?? ""}
                      placeholder={`Leave blank to show just ${index + 1}`}
                      onChange={(event) => updateMediaSlot(index, { label: event.target.value })}
                    />

                    {slot.kind === "poster" ? (
                      <ImageDrop
                        label="Photo (uploaded to Cloudflare R2)"
                        folder="spotlight"
                        subfolder={uploadSubfolder}
                        value={slot.url}
                        preservePrevious
                        onChange={(url) => updateMediaSlot(index, { url })}
                      />
                    ) : (
                      <div className="space-y-3">
                        <VideoDrop
                          label="Video (.mp4, .mov, or .webm)"
                          folder="spotlight"
                          subfolder={uploadSubfolder}
                          value={slot.url}
                          preservePrevious
                          onChange={(url) => updateMediaSlot(index, { url })}
                        />
                        <TextField
                          label="Or paste a direct video, YouTube, or Vimeo URL"
                          name={`media-url-${index}`}
                          type="url"
                          value={slot.url}
                          placeholder="https://images.kharis.org/... or https://www.youtube.com/live/..."
                          onChange={(event) => updateMediaSlot(index, { url: event.target.value })}
                        />
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-border bg-muted/20 p-6 text-center">
                <p className="text-sm font-medium">No custom Spotlight media added yet</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Leave empty to use the seasonal default artwork, or add up to 4 photos and videos
                  above.
                </p>
              </div>
            )}
          </SectionCard>

          {/* 3. Hero copy, CTA & link */}
          {showFullForm ? (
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

              <AreaField
                label="Hero subtitle"
                name="subtitle"
                rows={2}
                value={draft.subtitle}
                onChange={(event) => setDraft({ ...draft, subtitle: event.target.value })}
              />

              <div className="grid gap-4 sm:grid-cols-3">
                <TextField
                  label="Hero button text"
                  name="ctaText"
                  value={draft.ctaText}
                  placeholder="Watch a Special Christmas Service"
                  onChange={(event) => setDraft({ ...draft, ctaText: event.target.value })}
                />
                <TextField
                  label="Hero button redirect URL"
                  name="redirectUrl"
                  value={draft.redirectUrl}
                  placeholder="https://www.youtube.com/live/..."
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
          ) : null}

          {/* 4. Scrollable newsletter / mini-page content */}
          {showFullForm ? (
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
                  <div className="flex items-center gap-2">
                    {details.length ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setDraft({ ...draft, details: [] })}
                      >
                        Clear all
                      </Button>
                    ) : null}
                    <Button size="sm" variant="outline" onClick={addDetail}>
                      <Plus className="h-3.5 w-3.5" />
                      Add detail
                    </Button>
                  </div>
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
              <div className="space-y-3">
                <TextField
                  label="Message section heading"
                  name="bodyHeading"
                  value={
                    draft.bodyHeading ??
                    (isKp2 ? "The Word for This Season" : "From the Kharis Family")
                  }
                  placeholder={isKp2 ? "The Word for This Season" : "From the Kharis Family"}
                  onChange={(event) => setDraft({ ...draft, bodyHeading: event.target.value })}
                />
                <AreaField
                  label="Editorial / newsletter message (separate paragraphs with a blank line)"
                  name="body"
                  rows={5}
                  value={draft.body ?? ""}
                  placeholder="Write a warm seasonal welcome note or church newsletter update..."
                  onChange={(event) => setDraft({ ...draft, body: event.target.value })}
                />
              </div>

              {/* Programme highlights */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold">Programme highlights / line-up</p>
                    <p className="text-xs text-muted-foreground">
                      Schedule blocks or featured moments shown in a 2-column grid.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {highlights.length ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setDraft({ ...draft, highlights: [] })}
                      >
                        Clear all
                      </Button>
                    ) : null}
                    <Button size="sm" variant="outline" onClick={addHighlight}>
                      <Plus className="h-3.5 w-3.5" />
                      Add highlight
                    </Button>
                  </div>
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
                            onChange={(event) =>
                              updateHighlight(index, { time: event.target.value })
                            }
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
                          onChange={(event) =>
                            updateHighlight(index, { detail: event.target.value })
                          }
                        />
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">
                    No programme highlights added yet.
                  </p>
                )}
              </div>

              {/* Closing note & footer button */}
              <div className="space-y-3">
                <TextField
                  label="Closing section heading"
                  name="closingHeading"
                  value={draft.closingHeading ?? (isKp2 ? "" : "Join Us This Season")}
                  placeholder="Join Us This Season"
                  onChange={(event) => setDraft({ ...draft, closingHeading: event.target.value })}
                />
                <AreaField
                  label="Closing note or scripture"
                  name="closingNote"
                  rows={2}
                  value={draft.closingNote ?? ""}
                  placeholder="Optional scripture verse or warm sign-off shown in the footer banner."
                  onChange={(event) => setDraft({ ...draft, closingNote: event.target.value })}
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <TextField
                  label="Bottom button text"
                  name="closingCtaText"
                  value={draft.closingCtaText ?? ""}
                  placeholder="Find a Branch"
                  onChange={(event) => setDraft({ ...draft, closingCtaText: event.target.value })}
                />
                <TextField
                  label="Bottom button redirect URL"
                  name="closingRedirectUrl"
                  value={draft.closingRedirectUrl ?? ""}
                  placeholder={isKp2 ? "/branches" : "/locations"}
                  onChange={(event) =>
                    setDraft({ ...draft, closingRedirectUrl: event.target.value })
                  }
                />
              </div>
            </SectionCard>
          ) : null}

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border bg-card px-5 py-3.5 shadow-card">
            <p className="text-xs text-muted-foreground">
              {isGeneral ? (
                <>
                  Syncs directly to <code className="font-mono">site_contents_kharis</code> &amp;{" "}
                  <code className="font-mono">site_contents_kp2</code>.
                </>
              ) : (
                <>
                  Saves directly to <code className="font-mono">site_contents_{workspace}</code> and
                  publishes to <strong className="text-foreground">{siteHost}</strong>.
                </>
              )}
            </p>
            <Button type="submit" disabled={saving}>
              {saving
                ? "Saving…"
                : isGeneral
                  ? syncMode === "media"
                    ? "Sync media to Kharis & KP2"
                    : "Sync full Spotlight to Kharis & KP2"
                  : `Save ${siteLabel} spotlight`}
            </Button>
          </div>
        </form>
      ) : error ? null : (
        <Skeleton className="h-96" />
      )}
    </div>
  );
}

function isSpotlightWorkspace(value: WorkspaceId): value is SpotlightEditorWorkspace {
  return value === "general" || isSiteContentsWorkspace(value);
}

export default function SpotlightPage() {
  const workspace = useWorkspaceId();
  if (!workspace) return <PickWorkspace />;
  if (!isSpotlightWorkspace(workspace)) {
    return (
      <div className="rounded-xl border border-border bg-card p-6 text-sm text-muted-foreground">
        Spotlight belongs to General, Kharis Website, or KP2 Website. Open one of those from the
        sidebar.
      </div>
    );
  }
  return <SpotlightEditor workspace={workspace} />;
}
