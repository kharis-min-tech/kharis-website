"use client";

import {
  AlertCircle,
  ChevronDown,
  ChevronRight,
  ExternalLink,
  GripVertical,
  Pencil,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { ImageDrop, VideoDrop, safeMediaUrl } from "@/components/studio/image-drop";
import { YoutubeOverridesEditor } from "@/components/studio/youtube-overrides-editor";
import { youtubeVideoId } from "../../../../shared/youtube-video-id";
import { TextField } from "@/components/studio/fields";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  ensurePage,
  getSiteContents,
  saveSitePage,
  type ListSlot,
  type MediaItem,
  type PageContents,
  type SingleSlot,
  type SiteContents,
  type SiteContentsWorkspace,
} from "@/lib/site-contents";
import {
  type DefaultMedia,
  sectionDefaults,
  sectionPreviewUrl,
  studioMediaUrl,
} from "@/lib/site-contents-defaults";
import {
  emptyListSlot,
  emptyMediaItem,
  emptySingleSlot,
  pageDef,
  pagesForWorkspace,
  sectionSlotCount,
  type MediaKind,
  type SectionDef,
} from "@/lib/site-contents-schema";
import { fillSummary, pageFill, sectionFill } from "@/lib/site-contents-fill";
import { seedKp2MediaList, slotStripCount } from "@/lib/site-contents-seeding";
import { hrefWithWorkspace, workspaceById } from "@/lib/workspaces";
import { cn } from "@/lib/utils";

function uploadSubfolder(workspace: SiteContentsWorkspace, pageId: string, sectionId: string) {
  return `${workspace}/${pageId}/${sectionId}`;
}

function addItemLabel(section: SectionDef) {
  if (section.id === "hero" || section.id === "heroMosaic") return "Add slide";
  if (section.allowVideo) return "Add media";
  return "Add photo";
}

function MediaThumb({
  workspace,
  item,
  alt,
  usingDefault,
  active,
  onChangeClick,
}: {
  workspace: SiteContentsWorkspace;
  item: DefaultMedia;
  alt: string;
  usingDefault?: boolean;
  active?: boolean;
  onChangeClick?: () => void;
}) {
  const src = safeMediaUrl(
    studioMediaUrl(workspace, item.kind === "video" ? item.posterUrl || item.url : item.url),
  );
  return (
    <button
      type="button"
      onClick={onChangeClick}
      className={cn(
        "group relative aspect-video w-full overflow-hidden rounded-md border bg-muted text-left transition",
        active ? "border-brand ring-2 ring-brand/40" : "border-border hover:border-brand/60",
        onChangeClick ? "cursor-pointer" : "cursor-default",
      )}
    >
      {src ? (
        item.kind === "video" && !item.posterUrl ? (
          <video src={src} className="h-full w-full object-cover" muted playsInline />
        ) : (
          <img src={src} alt={alt} className="h-full w-full object-cover" />
        )
      ) : (
        <div className="flex h-full items-center justify-center px-3 text-center text-[11px] text-muted-foreground">
          No preview
        </div>
      )}
      {usingDefault ? (
        <span className="absolute bottom-1.5 left-1.5 rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-medium text-white">
          Site default
        </span>
      ) : null}
      {onChangeClick ? (
        <span className="absolute right-1.5 top-1.5 inline-flex items-center gap-1 rounded-md bg-black/75 px-1.5 py-1 text-[10px] font-medium text-white opacity-100 shadow-sm transition sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-visible:opacity-100">
          <Pencil className="h-3 w-3" />
          Change
        </span>
      ) : null}
    </button>
  );
}

function previewList(
  section: SectionDef,
  value: ListSlot | null,
  defaults: DefaultMedia[],
): Array<{ item: DefaultMedia; usingDefault: boolean }> {
  const items = value?.items ?? [];
  if (section.kind === "orderedList" && value?.customized && items.length === 0) return [];
  const studioFilled = items.some((item) => item.url.trim());

  if (!studioFilled && !value?.customized) {
    if (defaults.length) {
      return defaults.map((item) => ({ item, usingDefault: true }));
    }
    return items.map((item) => ({
      item: {
        kind: item.kind,
        url: item.url,
        posterUrl: item.posterUrl,
        alt: item.alt,
      },
      usingDefault: !item.url,
    }));
  }

  const count =
    section.kind === "fixedList" ? Math.max(sectionSlotCount(section), items.length) : items.length;

  return Array.from({ length: count }, (_, index) => {
    const studio = items[index];
    const fallback = defaults[index];
    if (studio?.url) {
      return {
        item: {
          kind: studio.kind,
          url: studio.url,
          posterUrl: studio.posterUrl,
          alt: studio.alt,
        },
        usingDefault: false,
      };
    }
    if (fallback && !value?.customized) return { item: fallback, usingDefault: true };
    return {
      item: { kind: "image" as const, url: "", posterUrl: "", alt: "" },
      usingDefault: true,
    };
  });
}

function SectionPreview({
  workspace,
  pageId,
  section,
  value,
  activeSlotIndex,
  onSelectSlot,
}: {
  workspace: SiteContentsWorkspace;
  pageId: string;
  section: SectionDef;
  value: SingleSlot | ListSlot | null;
  activeSlotIndex: number | null;
  onSelectSlot: (index: number) => void;
}) {
  const defaults = sectionDefaults(workspace, pageId, section.id);
  const previewHref = sectionPreviewUrl(workspace, pageId, section.id);

  if (section.kind === "deferred") {
    return (
      <div className="rounded-lg border border-dashed border-border bg-muted/40 p-4 text-sm text-muted-foreground">
        This section is not editable yet. The live site keeps using its built-in media.
      </div>
    );
  }

  const siteLink = previewHref ? (
    <a
      href={previewHref}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 text-xs font-medium text-brand hover:underline"
    >
      View on site
      <ExternalLink className="h-3.5 w-3.5" />
    </a>
  ) : null;

  if (section.kind === "single") {
    const slot = (value as SingleSlot | null) ?? { url: "", alt: "" };
    const fallback = defaults[0];
    const usingDefault = !slot.url.trim();
    const shown: DefaultMedia = usingDefault
      ? (fallback ?? { kind: "image", url: "", posterUrl: "", alt: "" })
      : { kind: "image", url: slot.url, posterUrl: "", alt: slot.alt };
    return (
      <div className="space-y-3">
        <MediaThumb
          workspace={workspace}
          item={shown}
          alt={shown.alt || section.label}
          usingDefault={usingDefault && Boolean(shown.url)}
          active={activeSlotIndex === 0}
          onChangeClick={() => onSelectSlot(0)}
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">{section.hint}</p>
          {siteLink}
        </div>
      </div>
    );
  }

  const tiles = previewList(section, value as ListSlot | null, defaults);
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        {tiles.length ? (
          tiles.map(({ item, usingDefault }, index) => (
            <MediaThumb
              workspace={workspace}
              key={`${item.url}-${index}`}
              item={item}
              alt={item.alt || slotLabel(section, index)}
              usingDefault={usingDefault}
              active={activeSlotIndex === index}
              onChangeClick={() => onSelectSlot(index)}
            />
          ))
        ) : (
          <div className="col-span-2 rounded-lg border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
            No media in this section.
          </div>
        )}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">{section.hint}</p>
        {siteLink}
      </div>
    </div>
  );
}

/**
 * A closed section's pictures, small.
 *
 * Shows at most eight so a long list does not push the next section off the
 * screen, and draws an empty slot as a dashed outline rather than leaving it
 * out - a missing picture is the thing most worth noticing on this screen.
 */
function SlotStrip({
  workspace,
  pageId,
  section,
  value,
}: {
  workspace: SiteContentsWorkspace;
  pageId: string;
  section: SectionDef;
  value: SingleSlot | ListSlot;
}) {
  if (section.kind === "deferred") return null;

  const defaults = sectionDefaults(workspace, pageId, section.id);
  const LIMIT = 8;

  const tiles: { src: string; kind: MediaKind; alt: string; own: boolean }[] = [];
  if (section.kind === "single") {
    const slot = value as SingleSlot;
    if (slot.url.trim()) tiles.push({ src: slot.url, kind: "image", alt: slot.alt, own: true });
    else if (defaults[0]?.url)
      tiles.push({
        src: defaults[0].posterUrl || defaults[0].url,
        kind: defaults[0].kind,
        alt: defaults[0].alt,
        own: false,
      });
    else tiles.push({ src: "", kind: "image", alt: "", own: false });
  } else {
    const list = value as ListSlot;
    const items = list.items;
    const count = slotStripCount(section, list, defaults.length);
    for (let index = 0; index < count; index += 1) {
      const own = items[index];
      const fallback = defaults[index];
      if (own?.url.trim())
        tiles.push({
          src: own.posterUrl || own.url,
          kind: own.kind,
          alt: own.alt,
          own: true,
        });
      else if (fallback?.url && !list.customized)
        tiles.push({
          src: fallback.posterUrl || fallback.url,
          kind: fallback.kind,
          alt: fallback.alt,
          own: false,
        });
      else tiles.push({ src: "", kind: "image", alt: "", own: false });
    }
  }

  if (!tiles.length) return null;
  const extra = tiles.length - LIMIT;

  return (
    <span className="mt-3 flex flex-wrap items-center gap-2">
      {tiles.slice(0, LIMIT).map((tile, index) =>
        tile.src ? (
          <span
            key={`${tile.src}-${index}`}
            className="relative block h-11 w-[3.875rem] shrink-0 overflow-hidden rounded-md bg-muted"
          >
            <img
              src={safeMediaUrl(studioMediaUrl(workspace, tile.src))}
              alt={tile.alt || slotLabel(section, index)}
              className="h-full w-full object-cover"
            />
            {tile.kind === "video" ? (
              <span className="absolute bottom-0.5 right-0.5 rounded bg-black/70 px-1 text-[9px] font-bold text-white">
                Video
              </span>
            ) : null}
          </span>
        ) : (
          <span
            key={`gap-${index}`}
            title={`${slotLabel(section, index)} — nothing in it yet`}
            className="flex h-11 w-[3.875rem] shrink-0 items-center justify-center rounded-md border border-dashed border-gold-line"
          >
            <Plus className="h-3.5 w-3.5 text-gold" />
          </span>
        ),
      )}
      {extra > 0 ? (
        <span className="text-[13px] font-semibold text-muted-foreground">+{extra} more</span>
      ) : null}
    </span>
  );
}

/**
 * What a slot is called. A section that declares `items` is keyed: its slots
 * stand for named things rather than positions, so show the name. The count
 * comes from `sectionSlotCount`, shared with the server.
 */
function slotLabel(section: SectionDef, index: number) {
  return section.items?.[index]?.label ?? `${section.label} ${index + 1}`;
}

function MediaItemFields({
  workspace,
  item,
  fallback,
  label,
  allowVideo,
  videoOnly,
  subfolder,
  active,
  draggable,
  onChange,
  onRemove,
  onDragStart,
  onDragOver,
  onDrop,
}: {
  workspace: SiteContentsWorkspace;
  item: MediaItem;
  fallback?: DefaultMedia;
  /** Shown instead of a slot number, for sections whose slots are named. */
  label?: string;
  allowVideo: boolean;
  videoOnly?: boolean;
  subfolder: string;
  active?: boolean;
  draggable?: boolean;
  onChange: (next: MediaItem) => void;
  onRemove?: () => void;
  onDragStart?: () => void;
  onDragOver?: (event: React.DragEvent) => void;
  onDrop?: () => void;
}) {
  const [selectedKind, setSelectedKind] = useState<"image" | "video" | null>(null);
  const current =
    !item.url && fallback && (videoOnly || !selectedKind || selectedKind === fallback.kind)
      ? { ...item, ...fallback }
      : item;
  return (
    <div
      ref={(node) => {
        if (active && node) {
          node.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      }}
      draggable={draggable}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={(event) => {
        event.preventDefault();
        onDrop?.();
      }}
      className={cn(
        "space-y-3 rounded-lg border bg-background p-3 transition",
        active ? "border-brand ring-2 ring-brand/30" : "border-border",
        draggable ? "cursor-grab active:cursor-grabbing" : null,
      )}
    >
      {label ? <p className="font-medium text-sm text-foreground">{label}</p> : null}
      <div className="flex items-center gap-2">
        {draggable ? (
          <span className="text-muted-foreground" aria-hidden>
            <GripVertical className="h-4 w-4" />
          </span>
        ) : null}
        {videoOnly ? (
          <p className="text-xs font-medium text-muted-foreground">Video</p>
        ) : allowVideo ? (
          <>
            <Button
              type="button"
              size="sm"
              variant={current.kind === "image" ? "default" : "outline"}
              onClick={() => {
                setSelectedKind("image");
                onChange({ ...item, kind: "image", posterUrl: "" });
              }}
            >
              Image
            </Button>
            <Button
              type="button"
              size="sm"
              variant={current.kind === "video" ? "default" : "outline"}
              onClick={() => {
                setSelectedKind("video");
                onChange({ ...item, kind: "video" });
              }}
            >
              Video
            </Button>
          </>
        ) : (
          <p className="text-xs font-medium text-muted-foreground">Photo</p>
        )}
        {onRemove ? (
          <Button type="button" size="sm" variant="ghost" className="ml-auto" onClick={onRemove}>
            <Trash2 className="h-4 w-4" />
          </Button>
        ) : null}
      </div>

      {current.kind === "video" || videoOnly ? (
        <>
          <VideoDrop
            label="Video file"
            value={studioMediaUrl(workspace, current.url)}
            folder="site-contents"
            subfolder={subfolder}
            onChange={(url) =>
              onChange({
                ...current,
                kind: "video",
                url,
                posterUrl: url === current.url ? current.posterUrl : "",
              })
            }
          />
          <ImageDrop
            label="Poster image"
            value={studioMediaUrl(workspace, current.posterUrl)}
            folder="site-contents"
            subfolder={`${subfolder}/posters`}
            onChange={(url) => onChange({ ...current, kind: "video", posterUrl: url })}
          />
        </>
      ) : (
        <ImageDrop
          label="Image"
          value={studioMediaUrl(workspace, current.url)}
          folder="site-contents"
          subfolder={subfolder}
          onChange={(url) => onChange({ ...current, url })}
        />
      )}
      <TextField
        label="Alt text"
        value={current.alt}
        onChange={(event) => onChange({ ...current, alt: event.target.value })}
      />
    </div>
  );
}

function SectionEditor({
  workspace,
  pageId,
  section,
  value,
  open,
  onToggle,
  onChange,
}: {
  workspace: SiteContentsWorkspace;
  pageId: string;
  section: SectionDef;
  value: SingleSlot | ListSlot;
  open: boolean;
  onToggle: () => void;
  onChange: (next: SingleSlot | ListSlot) => void;
}) {
  const subfolder = uploadSubfolder(workspace, pageId, section.id);
  const allowVideo = Boolean(section.allowVideo);
  const [activeSlotIndex, setActiveSlotIndex] = useState<number | null>(null);
  const dragFrom = useRef<number | null>(null);
  const singleRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) setActiveSlotIndex(null);
  }, [open]);

  function ensureOrderedSlot(index: number) {
    if (section.kind !== "orderedList" && section.kind !== "fixedList") return;
    const list = value as ListSlot;
    if (section.kind === "fixedList") {
      setActiveSlotIndex(index);
      return;
    }
    if (list.items.length > index) {
      setActiveSlotIndex(index);
      return;
    }
    const next = section.seedFromDefaults
      ? seedKp2MediaList(list, sectionDefaults(workspace, pageId, section.id))
      : [...list.items];
    while (next.length <= index) next.push(emptyMediaItem(allowVideo ? "image" : "image"));
    onChange({ items: next });
    setActiveSlotIndex(index);
  }

  function selectSlot(index: number) {
    if (section.kind === "single") {
      setActiveSlotIndex(0);
      singleRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      return;
    }
    ensureOrderedSlot(index);
  }

  function reorder(from: number, to: number) {
    if (from === to || from < 0 || to < 0) return;
    const list = value as ListSlot;
    if (to >= list.items.length) return;
    const items = [...list.items];
    const [moved] = items.splice(from, 1);
    if (!moved) return;
    items.splice(to, 0, moved);
    onChange({ items });
    setActiveSlotIndex(to);
  }

  const fill = sectionFill(workspace, pageId, section, value);

  return (
    <div
      className={cn(
        "overflow-hidden rounded-xl border transition",
        open ? "border-border bg-card" : "border-transparent hover:bg-card",
      )}
    >
      {/* Closed, a section reads rather than lists: what it is called, what it
          says, and the pictures themselves - including a dashed outline where
          one is missing, so a gap is something you see and not something you
          read a count of. */}
      <button
        type="button"
        className="flex w-full items-start gap-4 px-3.5 py-3.5 text-left"
        onClick={onToggle}
        aria-expanded={open}
      >
        <span className="studio-eyebrow hidden w-[6.125rem] shrink-0 pt-1.5 sm:block">
          {section.label}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-heading text-base font-extrabold sm:hidden">
            {section.label}
          </span>
          <span className="block text-[15px] leading-relaxed text-muted-foreground">
            {section.hint}
          </span>
          {open ? null : (
            <SlotStrip workspace={workspace} pageId={pageId} section={section} value={value} />
          )}
          {fill.empty && !open ? (
            <span className="mt-2 block text-[13px] font-bold text-gold">
              {fill.empty} of {fill.slots} still empty
            </span>
          ) : null}
        </span>
        <span className="flex shrink-0 items-center gap-2 pt-1">
          <span className="text-sm font-extrabold text-brand">{open ? "Done" : "Change"}</span>
          <ChevronDown className={cn("h-4 w-4 transition", open && "rotate-180")} />
        </span>
      </button>
      {open ? (
        <div className="grid gap-4 border-t border-border p-4 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
          <div className="space-y-3">
            {section.kind === "deferred" ? (
              <p className="text-sm text-muted-foreground">
                This section is reserved for a later release. Nothing to upload here yet.
              </p>
            ) : null}
            {section.kind === "single" ? (
              <div
                ref={singleRef}
                className={cn(
                  "space-y-3 rounded-lg border p-3 transition",
                  activeSlotIndex === 0
                    ? "border-brand ring-2 ring-brand/30"
                    : "border-transparent",
                )}
              >
                <ImageDrop
                  label="Image"
                  value={studioMediaUrl(workspace, (value as SingleSlot).url)}
                  folder="site-contents"
                  subfolder={subfolder}
                  onChange={(url) => onChange({ ...(value as SingleSlot), url })}
                />
                <TextField
                  label="Alt text"
                  value={(value as SingleSlot).alt}
                  onChange={(event) =>
                    onChange({ ...(value as SingleSlot), alt: event.target.value })
                  }
                />
              </div>
            ) : null}
            {section.kind === "fixedList" || section.kind === "orderedList" ? (
              <div className="space-y-3">
                {(value as ListSlot).items.map((item, index) => (
                  <MediaItemFields
                    workspace={workspace}
                    key={`${section.id}-${index}`}
                    item={item}
                    fallback={
                      section.kind === "fixedList"
                        ? sectionDefaults(workspace, pageId, section.id)[index]
                        : undefined
                    }
                    label={section.items ? slotLabel(section, index) : undefined}
                    allowVideo={allowVideo}
                    videoOnly={section.videoOnly}
                    subfolder={`${subfolder}/${section.items?.[index]?.key ?? index + 1}`}
                    active={activeSlotIndex === index}
                    draggable={section.kind === "orderedList"}
                    onDragStart={() => {
                      dragFrom.current = index;
                    }}
                    onDragOver={(event) => {
                      if (section.kind !== "orderedList") return;
                      event.preventDefault();
                    }}
                    onDrop={() => {
                      if (section.kind !== "orderedList") return;
                      const from = dragFrom.current;
                      dragFrom.current = null;
                      if (from == null) return;
                      reorder(from, index);
                    }}
                    onChange={(next) => {
                      const items = [...(value as ListSlot).items];
                      /* Stamp the declared key, so the slot keeps pointing at
                         the same activity however the list later shifts. */
                      const key = section.items?.[index]?.key;
                      items[index] = key ? { ...next, key } : next;
                      onChange({ items });
                    }}
                    onRemove={
                      section.kind === "orderedList"
                        ? () => {
                            const items = (value as ListSlot).items.filter((_, i) => i !== index);
                            onChange({ items });
                            setActiveSlotIndex(null);
                          }
                        : undefined
                    }
                  />
                ))}
                {section.kind === "orderedList" &&
                (value as ListSlot).items.length < (section.maxItems ?? 24) &&
                !(
                  workspace === "kp2" &&
                  pageId === "home" &&
                  section.id === "appScreens" &&
                  ((value as ListSlot).items.length ||
                    sectionDefaults(workspace, pageId, section.id).length) >= 3
                ) ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const current = (value as ListSlot).items;
                      const items = section.seedFromDefaults
                        ? seedKp2MediaList(
                            value as ListSlot,
                            sectionDefaults(workspace, pageId, section.id),
                          )
                        : current;
                      const nextIndex = items.length;
                      onChange({
                        items: [...items, emptyMediaItem()],
                      });
                      setActiveSlotIndex(nextIndex);
                    }}
                  >
                    <Plus className="mr-1.5 h-4 w-4" />
                    {addItemLabel(section)}
                  </Button>
                ) : null}
                {section.kind === "orderedList" ? (
                  <p className="text-xs text-muted-foreground">
                    Drag a card by the handle to change its position in the band.
                  </p>
                ) : null}
              </div>
            ) : null}
          </div>
          <div>
            <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Preview
            </p>
            <SectionPreview
              workspace={workspace}
              pageId={pageId}
              section={section}
              value={value}
              activeSlotIndex={activeSlotIndex}
              onSelectSlot={selectSlot}
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}

/**
 * The pages of one website, as rows.
 *
 * This was a grid of tiles saying "7 sections", which is a number nobody
 * arrives wanting. An editor arrives knowing the page and roughly what is
 * wrong with it, so each row says what the page is for, how many pictures it
 * holds, and - the only number worth acting on - how many slots are empty.
 */
export function SiteContentsIndex({ workspace }: { workspace: SiteContentsWorkspace }) {
  const pages = pagesForWorkspace(workspace);
  const site = workspaceById(workspace);
  const [contents, setContents] = useState<SiteContents | null>(null);
  const [query, setQuery] = useState("");
  const [onlyGaps, setOnlyGaps] = useState(false);

  useEffect(() => {
    let cancelled = false;
    getSiteContents(workspace)
      .then((loaded) => {
        if (!cancelled) setContents(loaded);
      })
      // A failed load is not worth a screen of its own here: the rows still
      // open, they just cannot say what is in them yet.
      .catch(() => {
        if (!cancelled) setContents({ pages: {}, updatedAt: "" });
      });
    return () => {
      cancelled = true;
    };
  }, [workspace]);

  const rows = useMemo(
    () =>
      pages.map((page) => ({
        page,
        fill: pageFill(workspace, page, contents?.pages[page.id] ?? null),
      })),
    [pages, workspace, contents],
  );

  const gaps = rows.reduce((total, row) => total + row.fill.empty, 0);

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return rows.filter(({ page, fill }) => {
      if (onlyGaps && !fill.empty) return false;
      if (!needle) return true;
      // Section labels are searchable too, so "pastor" finds the About page
      // without anyone having to know which page a picture sits on.
      return (
        page.label.toLowerCase().includes(needle) ||
        page.hint.toLowerCase().includes(needle) ||
        page.sections.some((section) => section.label.toLowerCase().includes(needle))
      );
    });
  }, [rows, query, onlyGaps]);

  return (
    <div className="max-w-5xl">
      <p className="studio-eyebrow">{workspace === "kp2" ? "kharis.org/kp2" : "kharis.org"}</p>
      <h1 className="mt-1.5 font-heading text-[2rem] font-extrabold md:text-[2.375rem]">
        {site?.name ?? "Site contents"}
      </h1>
      <p className="mt-3 max-w-[62ch] text-[15px] leading-relaxed text-muted-foreground">
        {pages.length} pages. Open one to read down it and change any picture. A slot you leave
        alone keeps the picture built into the site.
      </p>

      <div className="relative mt-6 max-w-[32.5rem]">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-[1.1rem] w-[1.1rem] -translate-y-1/2 text-muted-foreground" />
        <label htmlFor="site-contents-search" className="sr-only">
          Search the pages and sections you can change
        </label>
        <input
          id="site-contents-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search: “hero”, “pastor”, “testimony”"
          className="h-[2.875rem] w-full rounded-lg border border-border bg-card pl-11 pr-4 text-[15px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      {gaps ? (
        <div className="mt-6 flex flex-wrap items-center gap-2.5 rounded-lg border border-gold-line bg-gold-soft px-4 py-3">
          <AlertCircle className="h-[1.0625rem] w-[1.0625rem] shrink-0 text-gold" />
          <span className="text-[13px] font-bold text-gold">
            {gaps} slot{gaps === 1 ? " has" : "s have"} nothing in {gaps === 1 ? "it" : "them"} yet
          </span>
          <button
            type="button"
            onClick={() => setOnlyGaps((value) => !value)}
            className="text-[13px] font-extrabold text-gold underline-offset-2 hover:underline"
          >
            {onlyGaps ? "Show every page" : "Show me"}
          </button>
        </div>
      ) : null}

      <h2 className="studio-eyebrow mt-9">Pages</h2>
      <ul className="mt-0.5">
        {shown.map(({ page, fill }) => (
          <li key={page.id}>
            <Link
              href={hrefWithWorkspace(`/site-contents/${page.id}`, workspace)}
              className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 border-t border-border px-1.5 py-3.5 transition-colors hover:bg-card sm:grid-cols-[9.25rem_minmax(0,1fr)_auto_auto_1.125rem]"
            >
              <span className="font-heading text-base font-extrabold">{page.label}</span>
              <span className="truncate text-[15px] text-muted-foreground">{page.hint}</span>
              <span className="whitespace-nowrap text-[13px] text-muted-foreground">
                {contents ? fillSummary(fill) : null}
              </span>
              <span>
                {fill.empty ? (
                  <span className="inline-flex h-[1.375rem] items-center rounded-md bg-gold-soft px-2 text-[11px] font-bold text-gold">
                    {fill.empty} empty
                  </span>
                ) : null}
              </span>
              <ChevronRight className="hidden h-[1.0625rem] w-[1.0625rem] text-muted-foreground sm:block" />
            </Link>
          </li>
        ))}
      </ul>
      {shown.length ? null : (
        <p className="border-t border-border px-1.5 py-8 text-sm text-muted-foreground">
          {onlyGaps ? "Every slot has something in it." : `Nothing matches “${query.trim()}”.`}
        </p>
      )}
    </div>
  );
}

export function SiteContentsPageEditor({
  workspace,
  pageId,
}: {
  workspace: SiteContentsWorkspace;
  pageId: string;
}) {
  const def = pageDef(workspace, pageId);
  const [contents, setContents] = useState<SiteContents | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [openSection, setOpenSection] = useState<string | null>(null);
  const [onlyGaps, setOnlyGaps] = useState(false);
  const pagePreviewHref = useMemo(() => {
    if (!def) return null;
    const first = def.sections.find((section) => section.kind !== "deferred");
    return first
      ? sectionPreviewUrl(workspace, pageId, first.id)
      : sectionPreviewUrl(workspace, pageId, "home");
  }, [def, workspace, pageId]);

  // What this page held when it was loaded. The save compares against it to
  // tell "merged alongside another page" from "replaced this page".
  const baseline = useRef<PageContents | null>(null);

  useEffect(() => {
    baseline.current = null;
    getSiteContents(workspace)
      .then((loaded) => {
        const ready = ensurePage(loaded, workspace, pageId);
        baseline.current = ready.pages[pageId] ?? null;
        setContents(ready);
      })
      .catch((caught) =>
        setError(caught instanceof Error ? caught.message : "Could not load site contents."),
      );
  }, [workspace, pageId]);

  const pageContents: PageContents | null = useMemo(() => {
    if (!contents || !def) return null;
    return contents.pages[pageId] ?? null;
  }, [contents, def, pageId]);

  if (!def) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">That page is not in the site contents map.</p>
        <Link
          href={hrefWithWorkspace("/site-contents", workspace)}
          className="inline-flex h-10 items-center justify-center rounded-md border border-border bg-background px-4 text-sm font-medium transition-colors hover:bg-muted"
        >
          Back to pages
        </Link>
      </div>
    );
  }

  function patchSection(sectionId: string, next: SingleSlot | ListSlot) {
    setContents((current) => {
      if (!current) return current;
      const page = current.pages[pageId] ?? {};
      const section = def?.sections.find((item) => item.id === sectionId);
      const saved =
        section?.allowEmptyOverride && section?.kind === "orderedList" && "items" in next
          ? { ...next, customized: true }
          : next;
      return {
        ...current,
        pages: {
          ...current.pages,
          [pageId]: { ...page, [sectionId]: saved },
        },
      };
    });
  }

  async function onSave(event: React.FormEvent) {
    event.preventDefault();
    if (!contents) return;
    if (workspace === "kp2" && pageId === "messages") {
      const slot = contents.pages.messages?.youtubeOverrides as ListSlot | undefined;
      if (
        slot?.items.some(
          (item) => !youtubeVideoId(item.url) || (item.key && !youtubeVideoId(item.key)),
        )
      ) {
        toast.error("Enter a valid YouTube link for each replacement and original message.");
        return;
      }
    }
    setSaving(true);
    try {
      const saved = await saveSitePage(workspace, pageId, contents, baseline.current);
      baseline.current = saved.contents.pages[pageId] ?? null;
      setContents(saved.contents);
      if (saved.overwrote) {
        toast.warning("Saved, but someone else had changed this page. Yours is what's live now.");
      } else {
        toast.success("Site contents saved");
      }
    } catch (caught) {
      toast.error(caught instanceof Error ? caught.message : "Could not save site contents.");
    } finally {
      setSaving(false);
    }
  }

  const gaps = pageContents
    ? def.sections.reduce(
        (total, section) =>
          total + sectionFill(workspace, pageId, section, pageContents[section.id] ?? null).empty,
        0,
      )
    : 0;

  const sections = onlyGaps
    ? def.sections.filter(
        (section) =>
          sectionFill(workspace, pageId, section, pageContents?.[section.id] ?? null).empty,
      )
    : def.sections;

  return (
    <form onSubmit={onSave}>
      {/* The page read down, so the header stays with you rather than
          scrolling away on a page with a dozen sections. */}
      <div className="sticky top-0 z-20 -mx-4 border-b border-border bg-background/90 px-4 pb-4 pt-5 backdrop-blur sm:-mx-6 sm:px-6 md:-mx-10 md:px-10">
        <div className="max-w-[55rem]">
          <p className="text-[13px] text-muted-foreground">
            <Link
              href={hrefWithWorkspace("/site-contents", workspace)}
              className="font-bold text-foreground hover:underline"
            >
              {workspaceById(workspace)?.name ?? "Site contents"}
            </Link>
            <span className="px-1.5 text-muted-foreground/60">/</span>
            {def.label}
          </p>
          <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-2">
            <h1 className="font-heading text-[1.875rem] font-extrabold">{def.label}</h1>
            {pagePreviewHref ? (
              <a
                href={pagePreviewHref}
                target="_blank"
                rel="noopener noreferrer"
                className="ml-auto inline-flex items-center gap-1.5 text-sm font-extrabold text-brand hover:underline"
              >
                See it on the site
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            ) : null}
          </div>
          <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-2">
            <p className="text-[13px] text-muted-foreground">{def.hint}</p>
            {gaps ? (
              <button
                type="button"
                onClick={() => setOnlyGaps((value) => !value)}
                className={cn(
                  "inline-flex h-7 items-center rounded-md border px-2.5 text-[12px] font-bold transition-colors",
                  onlyGaps
                    ? "border-gold-line bg-gold text-[#111113]"
                    : "border-gold-line bg-gold-soft text-gold",
                )}
              >
                {onlyGaps ? `Showing ${gaps} empty` : `${gaps} empty`}
              </button>
            ) : null}
          </div>
        </div>
      </div>

      {error ? <p className="mt-5 text-sm text-destructive">{error}</p> : null}
      {!contents || !pageContents ? (
        <div className="mt-6 max-w-[55rem] space-y-3">
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-24 w-full" />
        </div>
      ) : (
        <div className="mt-5 max-w-[55rem] divide-y divide-border pb-28">
          {sections.map((section) => {
            if (section.editor === "youtube-overrides") {
              return (
                <YoutubeOverridesEditor
                  key={section.id}
                  value={(pageContents[section.id] as ListSlot | undefined) ?? emptyListSlot()}
                  open={openSection === section.id}
                  onToggle={() =>
                    setOpenSection((current) => (current === section.id ? null : section.id))
                  }
                  onChange={(next) => patchSection(section.id, next)}
                />
              );
            }
            return (
              <SectionEditor
                key={section.id}
                workspace={workspace}
                pageId={pageId}
                section={section}
                value={
                  pageContents[section.id] ??
                  (section.kind === "single" || section.kind === "deferred"
                    ? emptySingleSlot()
                    : emptyListSlot(
                        section.kind === "fixedList" ? sectionSlotCount(section) : 0,
                        Boolean(section.allowVideo),
                        section.items,
                      ))
                }
                open={openSection === section.id}
                onToggle={() =>
                  setOpenSection((current) => (current === section.id ? null : section.id))
                }
                onChange={(next) => patchSection(section.id, next)}
              />
            );
          })}
          {sections.length ? null : (
            <p className="py-8 text-sm text-muted-foreground">
              Every slot on this page has something in it.
            </p>
          )}
          <NextPage workspace={workspace} pageId={pageId} />
        </div>
      )}

      {/* The only fixed furniture on the screen. A page can be long, and the
          save covers all of it, so it should never be scrolled away from. */}
      <div className="fixed bottom-0 left-0 right-0 z-30 flex flex-wrap items-center gap-3 border-t border-border bg-card px-4 py-3 sm:px-6 md:left-64 md:px-10">
        <p className="text-[13px] text-muted-foreground">
          {saving ? "Saving…" : "Changes are not live until you save."}
        </p>
        <Button type="submit" className="ml-auto" disabled={!contents || saving}>
          {saving ? "Saving…" : "Save and publish"}
        </Button>
      </div>
    </form>
  );
}

/** Where to go when this page is done, so reading the site is a straight line. */
function NextPage({ workspace, pageId }: { workspace: SiteContentsWorkspace; pageId: string }) {
  const pages = pagesForWorkspace(workspace);
  const next = pages[pages.findIndex((page) => page.id === pageId) + 1];
  if (!next) return null;
  return (
    <div className="flex flex-wrap items-center gap-3 py-5">
      <span className="text-[13px] text-muted-foreground">Next page</span>
      <Link
        href={hrefWithWorkspace(`/site-contents/${next.id}`, workspace)}
        className="font-heading text-base font-extrabold text-brand hover:underline"
      >
        {next.label} &rarr;
      </Link>
    </div>
  );
}
