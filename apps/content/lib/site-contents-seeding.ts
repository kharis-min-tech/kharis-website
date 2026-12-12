import {
  sectionSlotCount,
  type ListSlot,
  type MediaItem,
  type SectionDef,
} from "./site-contents-schema";

/** Start a KP2 list with the visible site media before an editor changes it. */
export function seedKp2MediaList(value: ListSlot, defaults: MediaItem[]): MediaItem[] {
  return value.items.length || value.customized
    ? [...value.items]
    : defaults.map((item) => ({ ...item }));
}

/** Match the collapsed preview to the actual list, including deliberate emptiness. */
export function slotStripCount(section: SectionDef, list: ListSlot, defaultCount: number): number {
  if (section.kind === "fixedList")
    return Math.max(sectionSlotCount(section), list.items.length, defaultCount);
  return list.customized ? list.items.length : list.items.length || defaultCount;
}
