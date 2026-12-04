import type { LifeActivity } from "@/lib/life-activities";
import { localImage } from "@/lib/local-image";
import { keyedSlot, listSlot, type SiteContents } from "@/lib/site-contents";

/**
 * Lay Content Studio's media over the activity list.
 *
 * Slots are matched on the activity's slug, never on position: /life renders
 * only `activeLifeActivities()`, and an activity being hidden or seasonal
 * changes how many come before it. A positional match would quietly hand a
 * photograph to the wrong activity the first time one of those flags moved.
 *
 * Empty slots keep what the list already carries, so Studio adds to the site
 * rather than replacing it, and an activity nobody has touched in Studio
 * looks exactly as it does now.
 */
export function withStudioMedia(
  activities: LifeActivity[],
  contents: SiteContents,
): LifeActivity[] {
  return activities.map((activity) => {
    const slot = keyedSlot(contents, "life", "tunnel", activity.slug);
    const gallery = listSlot(contents, "life", `gallery:${activity.slug}`).filter((item) =>
      item.url.trim(),
    );

    /* A video slot carries the clip in `url` and its still in `posterUrl`,
       which is the other way round from how an activity stores them. */
    const isVideo = slot?.kind === "video" && Boolean(slot.url.trim());
    const image = isVideo
      ? localImage(slot?.posterUrl, activity.image)
      : localImage(slot?.url, activity.image);
    const video = isVideo ? slot?.url.trim() : activity.video;

    return {
      ...activity,
      image,
      alt: slot?.alt.trim() || activity.alt,
      ...(video ? { video } : {}),
      ...(gallery.length
        ? { gallery: gallery.map((item) => ({ src: item.url, alt: item.alt })) }
        : {}),
      /* The flag means "standing in until the real photograph arrives". An
         editor supplying one is that photograph arriving. */
      ...(slot?.url.trim() ? { placeholder: undefined } : {}),
    };
  });
}
