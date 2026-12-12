"use client";

import type { ChurchEvent } from "@/lib/events";
import { BookCover } from "./BookCover";
import { OriginPages } from "./OriginPages";
import { EventBook } from "./EventBook";
import { MoreIssues } from "./MoreIssues";
import { YourChapter } from "./YourChapter";
import { JourneyNav } from "./JourneyNav";
import type { lifeBookMedia } from "./studio-media";
import "./life-book.css";

/**
 * Life at Kharis Phase 2, as a comic book you read from cover to back cover:
 * cover → origin story → the Events book → more adventures → your chapter.
 */
export function LifeBook({
  events,
  media,
}: {
  events: ChurchEvent[];
  media: ReturnType<typeof lifeBookMedia>;
}) {
  return (
    <div className="lb">
      <BookCover cover={media.cover} welcome={media.welcome} />
      <OriginPages photos={media.origin} />
      <EventBook chapters={media.chapters} backdrop={media.eventsBackdrop} />
      <MoreIssues issues={media.issues} />
      <YourChapter events={events} />
      <JourneyNav chapters={media.chapters} />
    </div>
  );
}
