import type { ListSlot, MediaItem } from "./site-contents-schema";

/** Start a KP2 list with the visible site media before an editor changes it. */
export function seedKp2MediaList(value: ListSlot, defaults: MediaItem[]): MediaItem[] {
  return value.items.length || value.customized
    ? [...value.items]
    : defaults.map((item) => ({ ...item }));
}
