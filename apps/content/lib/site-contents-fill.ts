import { sectionDefaults } from "./site-contents-defaults";
import {
  sectionSlotCount,
  type PageDef,
  type SectionDef,
  type SiteContentsWorkspace,
} from "./site-contents-schema";
import type { ListSlot, PageContents, SingleSlot } from "./site-contents";

/**
 * What a section or page has in it.
 *
 * Three states per slot, and the difference between the last two is the whole
 * point: a slot filled here shows what an editor uploaded, a slot on its
 * default shows a picture that lives in the site's code, and an empty slot
 * shows nothing at all. Only the last one is a hole on the live site, so only
 * the last one is worth putting in front of someone.
 */
export type Fill = {
  slots: number;
  /** Media uploaded through the studio. */
  filled: number;
  /** No studio media, but the site has a built-in picture for the slot. */
  usingDefault: number;
  /** Nothing here and no default: the site renders a gap. */
  empty: number;
};

const ZERO: Fill = { slots: 0, filled: 0, usingDefault: 0, empty: 0 };

function add(a: Fill, b: Fill): Fill {
  return {
    slots: a.slots + b.slots,
    filled: a.filled + b.filled,
    usingDefault: a.usingDefault + b.usingDefault,
    empty: a.empty + b.empty,
  };
}

function has(url: string | undefined) {
  return Boolean(url && url.trim());
}

/**
 * How many slots a section has.
 *
 * A fixed list declares its own count, so it keeps it even when nothing has
 * been saved - that is what makes an unfilled slot visible rather than
 * absent. An ordered list is as long as whatever is in it, or as long as the
 * defaults it falls back to, because editors add and remove its items
 * themselves.
 */
function slotCount(section: SectionDef, value: SingleSlot | ListSlot | null, defaults: number) {
  if (section.kind === "single" || section.kind === "deferred") return 1;
  if (section.kind === "fixedList") {
    const saved = (value as ListSlot | null)?.items.length ?? 0;
    return Math.max(sectionSlotCount(section), saved, defaults);
  }
  const saved = (value as ListSlot | null)?.items.length ?? 0;
  if ((value as ListSlot | null)?.customized) return saved;
  return saved || defaults;
}

export function sectionFill(
  workspace: SiteContentsWorkspace,
  pageId: string,
  section: SectionDef,
  value: SingleSlot | ListSlot | null,
): Fill {
  // Nothing is editable here yet, so it is neither filled nor a hole.
  if (section.kind === "deferred") return ZERO;

  const defaults = sectionDefaults(workspace, pageId, section.id);

  if (section.kind === "single") {
    const slot = value as SingleSlot | null;
    if (has(slot?.url)) return { slots: 1, filled: 1, usingDefault: 0, empty: 0 };
    if (has(defaults[0]?.url)) return { slots: 1, filled: 0, usingDefault: 1, empty: 0 };
    return { slots: 1, filled: 0, usingDefault: 0, empty: 1 };
  }

  const items = (value as ListSlot | null)?.items ?? [];
  const count = slotCount(section, value, defaults.length);
  const fill = { ...ZERO, slots: count };
  for (let index = 0; index < count; index += 1) {
    if (has(items[index]?.url)) fill.filled += 1;
    else if (!(value as ListSlot | null)?.customized && has(defaults[index]?.url))
      fill.usingDefault += 1;
    else fill.empty += 1;
  }
  return fill;
}

export function pageFill(
  workspace: SiteContentsWorkspace,
  page: PageDef,
  contents: PageContents | null,
): Fill {
  return page.sections.reduce(
    (total, section) =>
      add(total, sectionFill(workspace, page.id, section, contents?.[section.id] ?? null)),
    ZERO,
  );
}

/** "14 pictures · 1 empty", in the order an editor cares about. */
export function fillSummary(fill: Fill): string {
  if (!fill.slots) return "Nothing to change yet";
  const parts = [`${fill.slots} picture${fill.slots === 1 ? "" : "s"}`];
  if (fill.usingDefault) parts.push(`${fill.usingDefault} from the site`);
  return parts.join(" · ");
}
