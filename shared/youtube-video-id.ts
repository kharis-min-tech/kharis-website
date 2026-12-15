/** Extract a YouTube video ID from a link or an already supplied ID. */
export function youtubeVideoId(input: string | null | undefined): string | null {
  const value = input?.trim() ?? "";
  if (!value) return null;
  if (/^[A-Za-z0-9_-]{11}$/.test(value)) return value;
  const match = value.match(
    /(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|v\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i,
  );
  return match?.[1] ?? null;
}
