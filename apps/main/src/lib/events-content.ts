import staticEvents from "../data/events.json";

/**
 * The shape of an event, and the committed fallback list.
 *
 * This file used to carry the Events page's whole formatting toolkit -
 * month grouping, card dates, Google Calendar links, sixteen exports in
 * all. That page has gone, and with it every caller but one: /api/events
 * reads EVENTS through lib/kharis-events.ts as its fallback when
 * kharis.org cannot be reached.
 *
 * So what is left is the type and the data. The formatters are in the
 * history if an events surface is ever built again, and rewriting them
 * against that surface's needs would be the better move anyway.
 */
export type ChurchEvent = {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  time: string;
  timezone: string;
  city: string;
  location: string;
  address: string;
  description: string;
  image: string;
  category: "service" | "special" | "outreach";
  featured?: boolean;
};

/** Committed fallback events - source of truth for types and offline dev. */
export const EVENTS: ChurchEvent[] = staticEvents.events as ChurchEvent[];
