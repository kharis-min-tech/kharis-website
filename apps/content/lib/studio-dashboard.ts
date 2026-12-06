import type { EventRow } from "./types";

/** "daniel.boateng@kharis.org" → "Daniel". Falls back to "there". */
export function displayName(email: string | null | undefined) {
  const local = (email ?? "").split("@")[0] ?? "";
  const first = local.split(/[._+\-\d]+/).find(Boolean) ?? "";
  if (!first) return "there";
  return first.charAt(0).toUpperCase() + first.slice(1).toLowerCase();
}

/** Two letters for an avatar: "daniel.boateng@…" → "DB", "grace@…" → "GR". */
export function initials(email: string | null | undefined) {
  const local = (email ?? "").split("@")[0] ?? "";
  const parts = local.split(/[._+\-\d]+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0]![0]}${parts[1]![0]}`.toUpperCase();
  return (parts[0] ?? "?").slice(0, 2).toUpperCase();
}

export function greeting(hour: number) {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

type Schedule = Pick<
  EventRow,
  "start_time" | "end_time" | "recurrence" | "recurrence_days" | "recurrence_until"
>;

/**
 * When the event next happens, at or after `now`. One-off events count while
 * they are still running. Weekly events repeat on recurrence_days (0 = Sunday)
 * at the start time, from the first date until recurrence_until.
 */
export function nextOccurrence(event: Schedule, now: Date): Date | null {
  const start = new Date(event.start_time);
  if (Number.isNaN(start.getTime())) return null;
  const days = event.recurrence_days ?? [];

  if (event.recurrence !== "weekly" || !days.length) {
    if (start >= now) return start;
    const end = event.end_time ? new Date(event.end_time) : null;
    return end && end >= now ? start : null;
  }

  const until = event.recurrence_until ? new Date(`${event.recurrence_until}T23:59:59`) : null;
  const base = start > now ? start : now;
  for (let offset = 0; offset < 8; offset += 1) {
    const candidate = new Date(base);
    candidate.setDate(base.getDate() + offset);
    candidate.setHours(start.getHours(), start.getMinutes(), 0, 0);
    if (!days.includes(candidate.getDay())) continue;
    if (candidate < now || candidate < start) continue;
    if (until && !Number.isNaN(until.getTime()) && candidate > until) return null;
    return candidate;
  }
  return null;
}

/** "just now", "5m ago", "3h ago", "2d ago", then a short date. */
export function timeAgo(iso: string | null | undefined, now: Date) {
  if (!iso) return "";
  const then = new Date(iso);
  if (Number.isNaN(then.getTime())) return "";
  const minutes = Math.round((now.getTime() - then.getTime()) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  return then.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}
