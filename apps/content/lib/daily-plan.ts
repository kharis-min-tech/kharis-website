import { bibleBooks, referenceFromPassage } from "@/lib/bible-reference";

/**
 * Laying a reading plan across a stretch of dates.
 *
 * The church reads through books: a chapter a day, sometimes one book for a
 * month, sometimes a few stitched together to fill one (Isaiah 60-66, then
 * Ruth, then on). So a plan is a list of segments, each a book or a range of
 * its chapters, laid end to end from a start date.
 *
 * Days that already have a reading are stepped over rather than written to, and
 * the run carries on the next free day. Dropping the chapter instead would put
 * a hole in the middle of a sequential read, which is never what was meant.
 */
export type PlanSegment = {
  /** A book name as bibleBooks() gives it. */
  book: string;
  /** Inclusive chapter range. The whole book when it is not narrowed. */
  from: number;
  to: number;
};

export type PlannedDay = {
  date: string;
  title: string;
  reference: string;
};

export type Plan = {
  days: PlannedDay[];
  /** Dates passed over because they already had a reading, in order. */
  skipped: string[];
  /** The last date written to, or null when the plan is empty. */
  endsOn: string | null;
};

const DAY = 24 * 60 * 60 * 1000;

export function chaptersIn(book: string) {
  return bibleBooks().find((item) => item.name === book)?.chapters ?? 0;
}

/** A segment covering a whole book, which is what picking one should give you. */
export function wholeBook(book: string): PlanSegment {
  return { book, from: 1, to: Math.max(1, chaptersIn(book)) };
}

/** Clamps a segment to chapters the book actually has, and orders the range. */
export function tidySegment(segment: PlanSegment): PlanSegment {
  const chapters = chaptersIn(segment.book);
  if (!chapters) return { ...segment, from: 1, to: 1 };
  const a = Math.min(Math.max(1, Math.round(segment.from) || 1), chapters);
  const b = Math.min(Math.max(1, Math.round(segment.to) || 1), chapters);
  return { book: segment.book, from: Math.min(a, b), to: Math.max(a, b) };
}

/** How many days a segment takes: one per chapter. */
export function segmentLength(segment: PlanSegment) {
  const tidy = tidySegment(segment);
  return chaptersIn(tidy.book) ? tidy.to - tidy.from + 1 : 0;
}

export function planLength(segments: PlanSegment[]) {
  return segments.reduce((total, segment) => total + segmentLength(segment), 0);
}

/** Dates are handled as YYYY-MM-DD strings, so no timezone can shift a day. */
export function addDays(date: string, days: number) {
  const parsed = Date.parse(`${date}T00:00:00Z`);
  if (Number.isNaN(parsed)) return date;
  return new Date(parsed + days * DAY).toISOString().slice(0, 10);
}

export function isDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && !Number.isNaN(Date.parse(`${value}T00:00:00Z`));
}

/**
 * Builds the plan.
 *
 * `taken` is the dates that already hold a reading. A date in it is stepped
 * over, so a run of 24 chapters across 3 occupied days finishes 3 days later
 * rather than 3 chapters shorter.
 */
export function buildPlan(start: string, segments: PlanSegment[], taken: Set<string>): Plan {
  if (!isDate(start)) return { days: [], skipped: [], endsOn: null };

  const chapters: { book: string; chapter: number }[] = [];
  for (const segment of segments) {
    const tidy = tidySegment(segment);
    if (!chaptersIn(tidy.book)) continue;
    for (let chapter = tidy.from; chapter <= tidy.to; chapter += 1) {
      chapters.push({ book: tidy.book, chapter });
    }
  }

  const days: PlannedDay[] = [];
  const skipped: string[] = [];
  let cursor = start;

  for (const { book, chapter } of chapters) {
    // Step over anything already scheduled, and anything this run has used.
    while (taken.has(cursor) || days.some((day) => day.date === cursor)) {
      if (taken.has(cursor)) skipped.push(cursor);
      cursor = addDays(cursor, 1);
    }
    const reference = referenceFromPassage({ book, chapter, verseStart: null, verseEnd: null });
    days.push({ date: cursor, title: reference, reference });
    cursor = addDays(cursor, 1);
  }

  return { days, skipped, endsOn: days.length ? days[days.length - 1]!.date : null };
}

/** The one-line summary the panel shows before anything is written. */
export function describePlan(plan: Plan) {
  if (!plan.days.length) return "Nothing to schedule yet.";
  const days = `${plan.days.length} ${plan.days.length === 1 ? "reading" : "readings"}`;
  const range =
    plan.days.length === 1
      ? `on ${plan.days[0]!.date}`
      : `from ${plan.days[0]!.date} to ${plan.endsOn}`;
  if (!plan.skipped.length) return `${days} ${range}.`;
  const skipped = `${plan.skipped.length} ${plan.skipped.length === 1 ? "day" : "days"}`;
  return `${days} ${range}, stepping over ${skipped} that already had a reading.`;
}
