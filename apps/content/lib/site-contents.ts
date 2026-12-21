import { studioData } from "./studio-data";
import { assertNoLocalOnlyAddresses } from "./local-only-media";
import {
  DEFAULT_FASTING_SETTINGS,
  cleanFastingSettings,
  cleanSeasonalFeatures,
  parseFastingSettings,
  parseSeasonalFeatures,
  type FastingSettings,
  type SeasonalFeatures,
} from "../../../shared/fasting";
import {
  KP2_SPOTLIGHT_PRESETS,
  SPOTLIGHT_PRESETS,
  SPOTLIGHT_PRESET_KEYS,
  cleanSpotlightCampaign,
  extractSpotlightPreset,
  parseSpotlightCampaign,
  parseSpotlightSavedPresets,
  resolveSpotlightMedia,
  type SpotlightCampaign,
  type SpotlightSavedPresets,
} from "../../../shared/spotlight";
import {
  emptyListSlot,
  emptyMediaItem,
  emptySingleSlot,
  pageDef,
  pagesForWorkspace,
  sectionSlotCount,
  siteContentsConfigKey,
  type ListSlot,
  type MediaItem,
  type MediaKind,
  type PageDef,
  type SectionDef,
  type SingleSlot,
  type SiteContentsWorkspace,
} from "./site-contents-schema";

export type {
  ListSlot,
  MediaItem,
  MediaKind,
  PageDef,
  SectionDef,
  SingleSlot,
  SiteContentsWorkspace,
} from "./site-contents-schema";

export type PageContents = Record<string, SingleSlot | ListSlot>;

export type SiteContents = {
  pages: Record<string, PageContents>;
  updatedAt: string;
  spotlight?: SpotlightCampaign | null;
  spotlightPresets?: SpotlightSavedPresets;
  fasting?: FastingSettings | null;
  seasonal?: SeasonalFeatures | null;
};

function readString(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}

function readMediaItem(value: unknown, allowVideo: boolean): MediaItem {
  const row = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const kindRaw = readString(row.kind);
  const kind: MediaKind = allowVideo && kindRaw === "video" ? "video" : "image";
  const key = readString(row.key);
  return {
    kind,
    url: readString(row.url),
    posterUrl: readString(row.posterUrl),
    alt: readString(row.alt),
    ...(key ? { key } : {}),
  };
}

function readSingle(value: unknown): SingleSlot {
  const row = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  return {
    url: readString(row.url),
    alt: readString(row.alt),
  };
}

function readList(value: unknown, section: SectionDef): ListSlot {
  const row = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const rawItems = Array.isArray(row.items) ? row.items : [];
  const allowVideo = Boolean(section.allowVideo);
  const items = rawItems.map((item) => readMediaItem(item, allowVideo));

  if (section.kind === "fixedList") {
    const count = sectionSlotCount(section);
    const next = items.slice(0, count);
    while (next.length < count) next.push(emptyMediaItem());
    return { items: withSlotKeys(next, section) };
  }

  const max = section.maxItems ?? 24;
  return { items: items.slice(0, max), ...(row.customized === true ? { customized: true } : {}) };
}

function emptySection(section: SectionDef): SingleSlot | ListSlot {
  if (section.kind === "single") return emptySingleSlot();
  if (section.kind === "fixedList") {
    return emptyListSlot(sectionSlotCount(section), Boolean(section.allowVideo), section.items);
  }
  if (section.kind === "orderedList") return emptyListSlot(0, Boolean(section.allowVideo));
  return emptySingleSlot();
}

function emptyPage(page: PageDef): PageContents {
  return Object.fromEntries(page.sections.map((section) => [section.id, emptySection(section)]));
}

export function emptySiteContents(workspace: SiteContentsWorkspace): SiteContents {
  return {
    pages: Object.fromEntries(
      pagesForWorkspace(workspace).map((page) => [page.id, emptyPage(page)]),
    ),
    updatedAt: "",
    spotlight: null,
    fasting: null,
    seasonal: null,
  };
}

export function parseSiteContents(workspace: SiteContentsWorkspace, value: unknown): SiteContents {
  const root = value && typeof value === "object" ? (value as Record<string, unknown>) : {};
  const pagesRaw =
    root.pages && typeof root.pages === "object" ? (root.pages as Record<string, unknown>) : {};
  const pages: Record<string, PageContents> = {};

  for (const page of pagesForWorkspace(workspace)) {
    const pageRaw =
      pagesRaw[page.id] && typeof pagesRaw[page.id] === "object"
        ? (pagesRaw[page.id] as Record<string, unknown>)
        : {};
    const contents: PageContents = {};
    for (const section of page.sections) {
      if (section.kind === "deferred") {
        contents[section.id] = emptySingleSlot();
        continue;
      }
      if (section.kind === "single") {
        contents[section.id] = readSingle(pageRaw[section.id]);
      } else {
        contents[section.id] = readList(pageRaw[section.id], section);
      }
    }
    pages[page.id] = contents;
  }

  const spotlightPresets = parseSpotlightSavedPresets(root.spotlightPresets);
  return {
    pages,
    updatedAt: readString(root.updatedAt),
    spotlight: parseSpotlightCampaign(root.spotlight),
    ...(Object.keys(spotlightPresets).length ? { spotlightPresets } : {}),
    fasting: parseFastingSettings(root.fasting),
    seasonal: parseSeasonalFeatures(root.seasonal),
  };
}

export async function getSiteContents(workspace: SiteContentsWorkspace): Promise<SiteContents> {
  const key = siteContentsConfigKey(workspace);
  const [row] = await studioData.list<{ value: unknown }>("app_config", {
    where: { key },
    limit: 1,
  });
  return parseSiteContents(workspace, row?.value);
}

function cleanMediaItem(item: MediaItem, allowVideo: boolean): MediaItem {
  const kind: MediaKind = allowVideo && item.kind === "video" ? "video" : "image";
  const url = item.url.trim();
  const key = item.key?.trim();
  return {
    kind,
    url,
    posterUrl: kind === "video" ? item.posterUrl.trim() : "",
    alt: item.alt.trim(),
    ...(key ? { key } : {}),
  };
}

/**
 * Stamp each slot of a keyed section with the key the schema declares for
 * that position. The server decides this rather than trusting what arrived,
 * so a stale or hand-edited payload cannot bind a photograph to the wrong
 * activity.
 */
function withSlotKeys(items: MediaItem[], section: SectionDef): MediaItem[] {
  if (!section.items) return items;
  return items.map((item, index) => {
    const key = section.items?.[index]?.key;
    return key ? { ...item, key } : item;
  });
}

/**
 * Trim and square up one page against the schema: drop what no section
 * declares, pad a fixed list back to its slot count, re-stamp its keys.
 */
function cleanPage(page: PageDef, incoming: PageContents): PageContents {
  const nextPage: PageContents = {};
  for (const section of page.sections) {
    if (section.kind === "deferred") {
      nextPage[section.id] = emptySingleSlot();
      continue;
    }
    if (section.kind === "single") {
      const slot = (incoming[section.id] as SingleSlot | undefined) ?? emptySingleSlot();
      nextPage[section.id] = { url: slot.url.trim(), alt: slot.alt.trim() };
      continue;
    }
    const list = (incoming[section.id] as ListSlot | undefined) ?? emptyListSlot();
    const allowVideo = Boolean(section.allowVideo);
    let items = list.items.map((item) => cleanMediaItem(item, allowVideo));
    if (section.kind === "fixedList") {
      const count = sectionSlotCount(section);
      items = items.slice(0, count);
      while (items.length < count) items.push(emptyMediaItem());
      items = withSlotKeys(items, section);
    } else {
      items = items.filter((item) => item.url || item.alt || item.posterUrl);
      const max = section.maxItems ?? 24;
      items = items.slice(0, max);
    }
    nextPage[section.id] = {
      items,
      ...(section.kind === "orderedList" && list.customized ? { customized: true } : {}),
    };
  }
  return nextPage;
}

/** How many times a conditional save re-reads and re-applies before giving up. */
const SAVE_ATTEMPTS = 4;

export type SavedSitePage = {
  /** Everything now stored for the workspace, this page included. */
  contents: SiteContents;
  /**
   * True when this page had itself changed since `baseline` was read, so the
   * save replaced somebody else's edit to the same page rather than merging
   * alongside it. Null baseline means the caller didn't ask.
   */
  overwrote: boolean;
};

/**
 * Save one page without touching the rest of the workspace.
 *
 * The whole workspace lives in a single `app_config` row, so writing the
 * editor's copy back wholesale would undo every other page saved since it
 * loaded - two editors on entirely different pages used to clobber each other.
 * This re-reads the row, drops only this page in, and writes conditionally on
 * the `updatedAt` it just read. If someone slipped in between, it re-reads and
 * re-applies the same page onto the newer row, so no concurrent save is lost.
 *
 * Two editors on the *same* page still can't both win; `overwrote` says so.
 */
export async function saveSitePage(
  workspace: SiteContentsWorkspace,
  pageId: string,
  contents: SiteContents,
  baseline: PageContents | null = null,
): Promise<SavedSitePage> {
  const def = pageDef(workspace, pageId);
  if (!def) throw new Error("That page is not in the site contents map.");

  const key = siteContentsConfigKey(workspace);
  const page = cleanPage(def, contents.pages[pageId] ?? emptyPage(def));
  assertNoLocalOnlyAddresses(page, pageId);

  for (let attempt = 0; attempt < SAVE_ATTEMPTS; attempt += 1) {
    const [row] = await studioData.list<{ value: unknown }>("app_config", {
      where: { key },
      limit: 1,
    });
    const stored = parseSiteContents(workspace, row?.value);
    const next: SiteContents = {
      pages: { ...stored.pages, [pageId]: page },
      updatedAt: new Date().toISOString(),
      ...(stored.spotlight ? { spotlight: stored.spotlight } : {}),
      ...(stored.spotlightPresets ? { spotlightPresets: stored.spotlightPresets } : {}),
      ...(stored.fasting ? { fasting: stored.fasting } : {}),
      ...(stored.seasonal ? { seasonal: stored.seasonal } : {}),
    };
    const overwrote = Boolean(
      baseline && !samePage(def, stored.pages[pageId] ?? emptyPage(def), baseline),
    );

    // No row yet, or one written before saves were stamped: nothing to compare
    // against, so write it plainly. That write stamps the timestamp every save
    // after this one is guarded by.
    if (!row || !stored.updatedAt) {
      await studioData.upsert("app_config", { key, value: next });
      return { contents: next, overwrote };
    }

    const changed = await studioData.updateWhere(
      "app_config",
      { key, updatedAt: stored.updatedAt },
      { value: next },
    );
    if (changed) return { contents: next, overwrote };
  }

  throw new Error("Site contents are being saved by someone else. Try again in a moment.");
}

/**
 * Whether two copies of a page hold the same thing. Both sides are squared up
 * against the schema first, so the slot order is the schema's either way and a
 * string compare is enough.
 */
function samePage(def: PageDef, left: PageContents, right: PageContents) {
  return JSON.stringify(cleanPage(def, left)) === JSON.stringify(cleanPage(def, right));
}

export function sectionValue(
  contents: SiteContents,
  pageId: string,
  sectionId: string,
): SingleSlot | ListSlot | null {
  return contents.pages[pageId]?.[sectionId] ?? null;
}

export function ensurePage(
  contents: SiteContents,
  workspace: SiteContentsWorkspace,
  pageId: string,
) {
  const def = pageDef(workspace, pageId);
  if (!def) return contents;
  if (contents.pages[pageId]) return contents;
  return {
    ...contents,
    pages: { ...contents.pages, [pageId]: emptyPage(def) },
  };
}

/**
 * Write `site_contents_<workspace>` using conditional `updateWhere` when the
 * backend supports `PATCH /app_config`, falling back to `upsert` (`PUT`) if the
 * currently deployed Kharis API still rejects `PATCH /app_config` with
 * `"Studio can't update app_config"`.
 */
async function writeSiteContentsRow(
  key: string,
  hasRow: boolean,
  previousUpdatedAt: string,
  next: SiteContents,
): Promise<boolean> {
  if (!hasRow || !previousUpdatedAt) {
    await studioData.upsert("app_config", { key, value: next });
    return true;
  }
  try {
    const changed = await studioData.updateWhere(
      "app_config",
      { key, updatedAt: previousUpdatedAt },
      { value: next },
    );
    return Boolean(changed);
  } catch (error) {
    if (error instanceof Error && /can't update app_config/i.test(error.message)) {
      await studioData.upsert("app_config", { key, value: next });
      return true;
    }
    throw error;
  }
}

function withUpdatedSpotlightPreset(
  existing: SpotlightSavedPresets | undefined,
  campaign: SpotlightCampaign,
  savedAt: string,
  mascotChristmasHat?: boolean,
): SpotlightSavedPresets | undefined {
  const snapshot = extractSpotlightPreset(campaign, savedAt, mascotChristmasHat);
  if (!snapshot) return existing;
  return {
    ...(existing ?? {}),
    [snapshot.theme]: snapshot,
  };
}

export function mergeSpotlightSavedPresets(
  ...sources: (SpotlightSavedPresets | undefined)[]
): SpotlightSavedPresets {
  const merged: SpotlightSavedPresets = {};
  for (const key of SPOTLIGHT_PRESET_KEYS) {
    let best = merged[key];
    for (const source of sources) {
      const candidate = source?.[key];
      if (!candidate) continue;
      if (!best || (candidate.savedAt && candidate.savedAt >= (best.savedAt ?? ""))) {
        best = candidate;
      }
    }
    if (best) merged[key] = best;
  }
  return merged;
}

export async function getSavedSpotlightPresets(
  workspace: SiteContentsWorkspace | "general",
): Promise<SpotlightSavedPresets> {
  if (workspace === "general") {
    const [kharis, kp2] = await Promise.all([getSiteContents("kharis"), getSiteContents("kp2")]);
    return mergeSpotlightSavedPresets(kharis.spotlightPresets, kp2.spotlightPresets);
  }
  const contents = await getSiteContents(workspace);
  return contents.spotlightPresets ?? {};
}

export async function getSpotlightCampaign(
  workspace: SiteContentsWorkspace,
): Promise<SpotlightCampaign | null> {
  const contents = await getSiteContents(workspace);
  return contents.spotlight ?? null;
}

/**
 * Save the Spotlight campaign onto `site_contents_<workspace>` while keeping
 * every configured page media slot untouched via optimistic `updatedAt` locking.
 */
export async function saveSpotlightCampaign(
  workspace: SiteContentsWorkspace,
  campaign: SpotlightCampaign,
): Promise<SpotlightCampaign> {
  const cleaned = cleanSpotlightCampaign(campaign);
  if (!cleaned.title) throw new Error("A spotlight campaign needs a title.");
  if (!cleaned.startDate || !cleaned.endDate) {
    throw new Error("Choose both a start date and an end date.");
  }
  if (cleaned.endDate < cleaned.startDate) {
    throw new Error("End date must be on or after the start date.");
  }
  assertNoLocalOnlyAddresses(cleaned, "spotlight");

  const key = siteContentsConfigKey(workspace);

  for (let attempt = 0; attempt < SAVE_ATTEMPTS; attempt += 1) {
    const [row] = await studioData.list<{ value: unknown }>("app_config", {
      where: { key },
      limit: 1,
    });
    const stored = parseSiteContents(workspace, row?.value);
    const savedAt = new Date().toISOString();
    const spotlightPresets = withUpdatedSpotlightPreset(stored.spotlightPresets, cleaned, savedAt);
    const next: SiteContents = {
      pages: stored.pages,
      updatedAt: savedAt,
      spotlight: cleaned,
      ...(spotlightPresets ? { spotlightPresets } : {}),
      ...(stored.fasting ? { fasting: stored.fasting } : {}),
      ...(stored.seasonal ? { seasonal: stored.seasonal } : {}),
    };

    if (await writeSiteContentsRow(key, Boolean(row), stored.updatedAt, next)) {
      return cleaned;
    }
  }

  throw new Error("Spotlight settings are being saved by someone else. Try again in a moment.");
}

export type SpotlightSyncMode = "media" | "full";

function siteClosingRedirectUrl(
  workspace: SiteContentsWorkspace,
  rawUrl: string | undefined,
): string | undefined {
  const trimmed = rawUrl?.trim() ?? "";
  if (!trimmed || trimmed === "/locations" || trimmed === "/branches") {
    return workspace === "kp2" ? "/branches" : "/locations";
  }
  return trimmed;
}

/**
 * Sync Spotlight from General -> Spotlight to both `site_contents_kharis` and
 * `site_contents_kp2`.
 * - `"media"` updates only `media`, `mediaType`, and `mediaUrl` on each site while
 *   keeping each site's existing copy, dates, links, and seasonal settings intact.
 * - `"full"` updates the entire Spotlight campaign and seasonal toggles on both
 *   sites while mapping `/locations` vs `/branches` for the default closing button.
 */
export async function syncSpotlightToWebsites(
  campaign: SpotlightCampaign,
  features: SeasonalFeatures,
  mode: SpotlightSyncMode,
): Promise<{ kharis: SpotlightCampaign; kp2: SpotlightCampaign }> {
  const cleaned = cleanSpotlightCampaign(campaign);
  if (mode === "full") {
    if (!cleaned.title) throw new Error("A spotlight campaign needs a title.");
    if (!cleaned.startDate || !cleaned.endDate) {
      throw new Error("Choose both a start date and an end date.");
    }
    if (cleaned.endDate < cleaned.startDate) {
      throw new Error("End date must be on or after the start date.");
    }
  }

  const mediaItems = resolveSpotlightMedia(cleaned);
  const primaryMedia = mediaItems[0];
  const cleanedSeasonal = cleanSeasonalFeatures(features);
  assertNoLocalOnlyAddresses(mode === "full" ? cleaned : { media: mediaItems }, "spotlight");
  if (mode === "full") assertNoLocalOnlyAddresses(cleanedSeasonal, "seasonal");
  const targets: readonly SiteContentsWorkspace[] = ["kharis", "kp2"];
  const results = {} as Record<SiteContentsWorkspace, SpotlightCampaign>;

  for (const workspace of targets) {
    const key = siteContentsConfigKey(workspace);
    let savedSpotlight: SpotlightCampaign | null = null;

    for (let attempt = 0; attempt < SAVE_ATTEMPTS; attempt += 1) {
      const [row] = await studioData.list<{ value: unknown }>("app_config", {
        where: { key },
        limit: 1,
      });
      const stored = parseSiteContents(workspace, row?.value);

      const nextSpotlight: SpotlightCampaign =
        mode === "media"
          ? cleanSpotlightCampaign({
              ...(stored.spotlight ?? {
                ...(workspace === "kp2"
                  ? KP2_SPOTLIGHT_PRESETS.christmas
                  : SPOTLIGHT_PRESETS.christmas),
                isEnabled: false,
              }),
              media: mediaItems,
              mediaType: primaryMedia ? primaryMedia.kind : cleaned.mediaType,
              mediaUrl: primaryMedia ? primaryMedia.url : "",
            })
          : cleanSpotlightCampaign({
              ...cleaned,
              media: mediaItems,
              mediaType: primaryMedia ? primaryMedia.kind : cleaned.mediaType,
              mediaUrl: primaryMedia ? primaryMedia.url : "",
              closingRedirectUrl: siteClosingRedirectUrl(workspace, cleaned.closingRedirectUrl),
            });

      const savedAt = new Date().toISOString();
      const spotlightPresets =
        mode === "full"
          ? withUpdatedSpotlightPreset(
              stored.spotlightPresets,
              nextSpotlight,
              savedAt,
              cleanedSeasonal.mascotChristmasHat,
            )
          : stored.spotlightPresets;
      const next: SiteContents = {
        pages: stored.pages,
        updatedAt: savedAt,
        spotlight: nextSpotlight,
        ...(spotlightPresets ? { spotlightPresets } : {}),
        ...(stored.fasting ? { fasting: stored.fasting } : {}),
        ...(mode === "full"
          ? { seasonal: cleanedSeasonal }
          : stored.seasonal
            ? { seasonal: stored.seasonal }
            : {}),
      };

      if (await writeSiteContentsRow(key, Boolean(row), stored.updatedAt, next)) {
        savedSpotlight = nextSpotlight;
        break;
      }
    }

    if (!savedSpotlight) {
      throw new Error(
        `${workspace === "kp2" ? "KP2" : "Kharis"} spotlight is being saved by someone else. Try again in a moment.`,
      );
    }
    results[workspace] = savedSpotlight;
  }

  return results;
}

export async function getFastingSettings(
  workspace: SiteContentsWorkspace,
): Promise<FastingSettings | null> {
  const contents = await getSiteContents(workspace);
  return contents.fasting ?? null;
}

/**
 * Save Fasting toggle & schedule media onto `site_contents_<workspace>` while
 * preserving page slots, Spotlight, and Seasonal settings via `updatedAt` locking.
 */
export async function saveFastingSettings(
  workspace: SiteContentsWorkspace,
  settings: FastingSettings,
): Promise<FastingSettings> {
  const cleaned = cleanFastingSettings(settings);
  assertNoLocalOnlyAddresses(cleaned, "fasting");
  const key = siteContentsConfigKey(workspace);

  for (let attempt = 0; attempt < SAVE_ATTEMPTS; attempt += 1) {
    const [row] = await studioData.list<{ value: unknown }>("app_config", {
      where: { key },
      limit: 1,
    });
    const stored = parseSiteContents(workspace, row?.value);
    const next: SiteContents = {
      pages: stored.pages,
      updatedAt: new Date().toISOString(),
      ...(stored.spotlight ? { spotlight: stored.spotlight } : {}),
      ...(stored.spotlightPresets ? { spotlightPresets: stored.spotlightPresets } : {}),
      fasting: cleaned,
      ...(stored.seasonal ? { seasonal: stored.seasonal } : {}),
    };

    if (await writeSiteContentsRow(key, Boolean(row), stored.updatedAt, next)) {
      return cleaned;
    }
  }

  throw new Error("Fasting settings are being saved by someone else. Try again in a moment.");
}

export type FastingSyncMode = "media" | "full";

/**
 * Sync Fasting from General -> Fasting to both `site_contents_kharis` and
 * `site_contents_kp2`.
 * - `"media"` updates only the schedule cover photo/video, its alt text, and the
 *   booklet PDF link while keeping each site's toggle, dates, and copy intact.
 * - `"full"` updates all Fasting settings on both sites.
 */
export async function syncFastingToWebsites(
  settings: FastingSettings,
  mode: FastingSyncMode,
): Promise<{ kharis: FastingSettings; kp2: FastingSettings }> {
  const cleaned = cleanFastingSettings(settings);
  assertNoLocalOnlyAddresses(
    mode === "full" ? cleaned : { coverImageUrl: cleaned.coverImageUrl, pdfUrl: cleaned.pdfUrl },
    "fasting",
  );
  const targets: readonly SiteContentsWorkspace[] = ["kharis", "kp2"];
  const results = {} as Record<SiteContentsWorkspace, FastingSettings>;

  for (const workspace of targets) {
    const key = siteContentsConfigKey(workspace);
    let savedFasting: FastingSettings | null = null;

    for (let attempt = 0; attempt < SAVE_ATTEMPTS; attempt += 1) {
      const [row] = await studioData.list<{ value: unknown }>("app_config", {
        where: { key },
        limit: 1,
      });
      const stored = parseSiteContents(workspace, row?.value);

      const nextFasting: FastingSettings =
        mode === "media"
          ? cleanFastingSettings({
              ...(stored.fasting ?? DEFAULT_FASTING_SETTINGS),
              coverImageUrl: cleaned.coverImageUrl,
              coverMediaType: cleaned.coverMediaType,
              coverImageAlt: cleaned.coverImageAlt,
              pdfUrl: cleaned.pdfUrl,
            })
          : cleaned;

      const next: SiteContents = {
        pages: stored.pages,
        updatedAt: new Date().toISOString(),
        ...(stored.spotlight ? { spotlight: stored.spotlight } : {}),
        ...(stored.spotlightPresets ? { spotlightPresets: stored.spotlightPresets } : {}),
        fasting: nextFasting,
        ...(stored.seasonal ? { seasonal: stored.seasonal } : {}),
      };

      if (await writeSiteContentsRow(key, Boolean(row), stored.updatedAt, next)) {
        savedFasting = nextFasting;
        break;
      }
    }

    if (!savedFasting) {
      throw new Error(
        `${workspace === "kp2" ? "KP2" : "Kharis"} fasting settings are being saved by someone else. Try again in a moment.`,
      );
    }
    results[workspace] = savedFasting;
  }

  return results;
}

export async function getSeasonalFeatures(
  workspace: SiteContentsWorkspace,
): Promise<SeasonalFeatures | null> {
  const contents = await getSiteContents(workspace);
  return contents.seasonal ?? null;
}

/**
 * Save seasonal feature toggles (e.g. Grace's Mochi Christmas hat) onto
 * `site_contents_<workspace>` while preserving pages, Spotlight, and Fasting.
 */
export async function saveSeasonalFeatures(
  workspace: SiteContentsWorkspace,
  features: SeasonalFeatures,
): Promise<SeasonalFeatures> {
  const cleaned = cleanSeasonalFeatures(features);
  assertNoLocalOnlyAddresses(cleaned, "seasonal");
  const key = siteContentsConfigKey(workspace);

  for (let attempt = 0; attempt < SAVE_ATTEMPTS; attempt += 1) {
    const [row] = await studioData.list<{ value: unknown }>("app_config", {
      where: { key },
      limit: 1,
    });
    const stored = parseSiteContents(workspace, row?.value);
    const next: SiteContents = {
      pages: stored.pages,
      updatedAt: new Date().toISOString(),
      ...(stored.spotlight ? { spotlight: stored.spotlight } : {}),
      ...(stored.spotlightPresets ? { spotlightPresets: stored.spotlightPresets } : {}),
      ...(stored.fasting ? { fasting: stored.fasting } : {}),
      seasonal: cleaned,
    };

    if (await writeSiteContentsRow(key, Boolean(row), stored.updatedAt, next)) {
      return cleaned;
    }
  }

  throw new Error(
    "Seasonal feature settings are being saved by someone else. Try again in a moment.",
  );
}

/**
 * Atomically save Spotlight and Seasonal toggles in a single `site_contents_<workspace>`
 * write so back-to-back saves cannot read a stale row and revert cleared fields.
 */
export async function saveSpotlightAndSeasonal(
  workspace: SiteContentsWorkspace,
  campaign: SpotlightCampaign,
  features: SeasonalFeatures,
): Promise<{
  spotlight: SpotlightCampaign;
  seasonal: SeasonalFeatures;
  spotlightPresets?: SpotlightSavedPresets;
}> {
  const cleanedSpotlight = cleanSpotlightCampaign(campaign);
  if (!cleanedSpotlight.title) throw new Error("A spotlight campaign needs a title.");
  if (!cleanedSpotlight.startDate || !cleanedSpotlight.endDate) {
    throw new Error("Choose both a start date and an end date.");
  }
  if (cleanedSpotlight.endDate < cleanedSpotlight.startDate) {
    throw new Error("End date must be on or after the start date.");
  }
  const cleanedSeasonal = cleanSeasonalFeatures(features);
  assertNoLocalOnlyAddresses(cleanedSpotlight, "spotlight");
  assertNoLocalOnlyAddresses(cleanedSeasonal, "seasonal");
  const key = siteContentsConfigKey(workspace);

  for (let attempt = 0; attempt < SAVE_ATTEMPTS; attempt += 1) {
    const [row] = await studioData.list<{ value: unknown }>("app_config", {
      where: { key },
      limit: 1,
    });
    const stored = parseSiteContents(workspace, row?.value);
    const savedAt = new Date().toISOString();
    const spotlightPresets = withUpdatedSpotlightPreset(
      stored.spotlightPresets,
      cleanedSpotlight,
      savedAt,
      cleanedSeasonal.mascotChristmasHat,
    );
    const next: SiteContents = {
      pages: stored.pages,
      updatedAt: savedAt,
      spotlight: cleanedSpotlight,
      ...(spotlightPresets ? { spotlightPresets } : {}),
      ...(stored.fasting ? { fasting: stored.fasting } : {}),
      seasonal: cleanedSeasonal,
    };

    if (await writeSiteContentsRow(key, Boolean(row), stored.updatedAt, next)) {
      return {
        spotlight: cleanedSpotlight,
        seasonal: cleanedSeasonal,
        ...(spotlightPresets ? { spotlightPresets } : {}),
      };
    }
  }

  throw new Error("Spotlight settings are being saved by someone else. Try again in a moment.");
}
