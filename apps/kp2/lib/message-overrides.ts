import { youtubeVideoId } from "../../../shared/youtube-video-id";
import type { MediaItem } from "./site-contents";
import type { MessageVideo } from "./youtube";

/** Apply only explicitly selected replacements; the rest of the feed stays live. */
export function applyMessageOverrides(
  messages: MessageVideo[],
  overrides: MediaItem[],
): MessageVideo[] {
  const replacements = new Map<string, MediaItem>();
  const additions: MessageVideo[] = [];
  for (const item of overrides) {
    const id = youtubeVideoId(item.url);
    if (!id) continue;
    const original = youtubeVideoId(item.key);
    if (original) replacements.set(original, item);
    else
      additions.push({
        id,
        title: item.alt || "Message",
        thumbnail: item.posterUrl || `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
      });
  }
  const combined = [
    ...additions,
    ...messages.map((message) => {
      const item = replacements.get(message.id);
      const id = item && youtubeVideoId(item.url);
      if (!item || !id) return message;
      return {
        ...message,
        id,
        publishedAt: id === message.id ? message.publishedAt : undefined,
        title: item.alt || message.title,
        thumbnail:
          item.posterUrl ||
          (id === message.id ? message.thumbnail : `https://i.ytimg.com/vi/${id}/hqdefault.jpg`),
      };
    }),
  ];
  const seen = new Set<string>();
  return combined.filter((message) => {
    if (seen.has(message.id)) return false;
    seen.add(message.id);
    return true;
  });
}
