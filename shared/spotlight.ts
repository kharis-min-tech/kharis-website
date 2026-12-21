export const SPOTLIGHT_THEMES = ["christmas", "nye", "announcement", "custom"] as const;
export type SpotlightTheme = (typeof SPOTLIGHT_THEMES)[number];

export const SPOTLIGHT_MEDIA_TYPES = ["poster", "video"] as const;
export type SpotlightMediaType = (typeof SPOTLIGHT_MEDIA_TYPES)[number];

export const MAX_SPOTLIGHT_MEDIA = 4;

export interface SpotlightMediaItem {
  kind: SpotlightMediaType;
  url: string;
  label?: string;
}

export interface SpotlightDetail {
  label: string;
  value: string;
}

export interface SpotlightHighlight {
  time: string;
  title: string;
  detail: string;
}

export interface SpotlightCampaign {
  id: string;
  isEnabled: boolean;
  theme: SpotlightTheme;
  mediaType: SpotlightMediaType;
  mediaUrl: string;
  media?: SpotlightMediaItem[];
  pillLabel: string;
  dateBadge: string;
  title: string;
  subtitle: string;
  ctaText: string;
  redirectUrl: string;
  startDate: string;
  endDate: string;
  eyebrow?: string;
  bodyHeading?: string;
  body?: string;
  details?: SpotlightDetail[];
  highlights?: SpotlightHighlight[];
  closingHeading?: string;
  closingNote?: string;
  closingCtaText?: string;
  closingRedirectUrl?: string;
}

export const SPOTLIGHT_PRESETS: Record<"christmas" | "nye" | "announcement", SpotlightCampaign> = {
  christmas: {
    id: "christmas-carol-service-2026",
    isEnabled: true,
    theme: "christmas",
    mediaType: "poster",
    mediaUrl: "",
    eyebrow: "Kharis Church Spotlight · Christmas Edition",
    pillLabel: "Carol Service",
    dateBadge: "Sunday 20 Dec · 6:00 PM",
    title: "Christmas Carol Service",
    subtitle:
      "Gather with family and friends for candlelit carols, live choir worship, and a message of hope across our Kharis branches.",
    bodyHeading: "From the Kharis Family",
    body: "Christmas at Kharis is one of our favourite nights of the year. Whether this is your very first time stepping through our doors or you have worshipped with us for years, come expectant for an evening filled with timeless carols, joyful fellowship, warm hospitality, and the wonder of Christ's birth.",
    details: [
      { label: "Date", value: "Sunday, 20 December 2026" },
      { label: "Doors Open", value: "5:15 PM · Service starts 6:00 PM" },
      { label: "Locations", value: "All Kharis Church Branches" },
      { label: "Admission", value: "Free · Families & Guests Welcome" },
    ],
    highlights: [
      {
        time: "5:15 PM",
        title: "Festive Welcome & Hot Drinks",
        detail:
          "Arrive early for warm mulled spice, hot chocolate, and seasonal treats in the foyer.",
      },
      {
        time: "6:00 PM",
        title: "Candlelit Carols & Live Choir",
        detail:
          "Sing classic carols and fresh arrangements led by the Kharis worship team and choir.",
      },
      {
        time: "6:50 PM",
        title: "The Christmas Message",
        detail: "A clear, hopeful word on the light of Jesus shining in every season of life.",
      },
      {
        time: "7:30 PM",
        title: "Family Photos & Fellowship",
        detail: "Stay back afterwards for photos, kids' gifts, and catching up with friends.",
      },
    ],
    closingHeading: "Join Us This Season",
    closingNote:
      '"The light shines in the darkness, and the darkness has not overcome it." — John 1:5. Invite a friend, neighbour, or colleague to share the evening with you.',
    closingCtaText: "Find a Branch",
    closingRedirectUrl: "/locations",
    ctaText: "Watch a Special Christmas Service",
    redirectUrl: "https://www.youtube.com/live/71yzF9EfC3g?si=ElST_n-hPDnaKQZk",
    startDate: "2026-12-01",
    endDate: "2026-12-26",
  },
  nye: {
    id: "nye-crossover-night-2026",
    isEnabled: false,
    theme: "nye",
    mediaType: "poster",
    mediaUrl: "",
    eyebrow: "Kharis Church Spotlight · Crossover Edition",
    pillLabel: "Crossover Night",
    dateBadge: "Thursday 31 Dec · 9:30 PM – Late",
    title: "New Year's Eve Crossover Night",
    subtitle:
      "Step into 2027 together in worship, prayer, and prophetic thanksgiving as we cross over into a new year of grace.",
    bodyHeading: "From the Kharis Family",
    body: "Every year we gather as one church family to thank God for His faithfulness across the year behind us and to consecrate the year ahead. Bring your notebooks, your prayers, and your praise as we count down to midnight in the presence of God.",
    details: [
      { label: "Date", value: "Thursday, 31 December 2026" },
      { label: "Time", value: "9:30 PM – 12:45 AM" },
      { label: "Locations", value: "All Kharis Church Branches" },
      { label: "Stream", value: "In-Person Across Branches" },
    ],
    highlights: [
      {
        time: "9:30 PM",
        title: "Thanksgiving Praise & Testimonies",
        detail: "Celebrating answered prayers and stories of God's grace throughout 2026.",
      },
      {
        time: "10:30 PM",
        title: "Word for the Year Ahead",
        detail: "Vision, scripture, and spiritual direction as we prepare for 2027.",
      },
      {
        time: "11:45 PM",
        title: "Midnight Prayer & Crossover Countdown",
        detail: "Crossing into 2027 together in united prayer, declaration, and joyful praise.",
      },
      {
        time: "12:15 AM",
        title: "New Year Fellowship",
        detail: "Celebrate the opening moments of the new year with the Kharis family.",
      },
    ],
    closingHeading: "Join Us This Season",
    closingNote:
      '"Behold, I am doing a new thing; now it springs forth, do you not perceive it?" — Isaiah 43:19. Come ready to step boldly into 2027.',
    closingCtaText: "Find a Branch",
    closingRedirectUrl: "/locations",
    ctaText: "Enter 2026 with Kharis Church",
    redirectUrl: "https://www.youtube.com/live/XQhQ6Jhln4A?si=UH6sB4fr16sQlHBl",
    startDate: "2026-12-27",
    endDate: "2027-01-02",
  },
  announcement: {
    id: "grace-convention-2026",
    isEnabled: false,
    theme: "announcement",
    mediaType: "poster",
    mediaUrl: "",
    eyebrow: "Kharis Church Spotlight · Special Edition",
    pillLabel: "Church Convention",
    dateBadge: "All Branches · Save the Date",
    title: "Grace & Glory Convention",
    subtitle:
      "Three nights of the Word, worship, and encounter for the whole Kharis Church family.",
    bodyHeading: "From the Kharis Family",
    body: "Join believers from every Kharis branch for three unforgettable evenings centred on scripture, passionate worship, and building community together.",
    details: [
      { label: "Format", value: "3 Evening Sessions" },
      { label: "Time", value: "7:00 PM Nightly" },
      { label: "Locations", value: "Central & Regional Branches" },
      { label: "Entry", value: "Free · Open to Everyone" },
    ],
    highlights: [
      {
        time: "Night 1",
        title: "Opening Night of Worship",
        detail: "United praise and an opening word for the church family.",
      },
      {
        time: "Night 2",
        title: "Equipping & Ministry Night",
        detail: "Teaching, prayer ministry, and fellowship across generations.",
      },
      {
        time: "Night 3",
        title: "Commissioning & Celebration",
        detail: "Closing celebration service with testimonies and communion.",
      },
    ],
    closingHeading: "Join Us This Season",
    closingNote: "Invite your friends and check your local branch page for full schedule details.",
    closingCtaText: "Find a Branch",
    closingRedirectUrl: "/locations",
    ctaText: "Explore Church Life",
    redirectUrl: "/life",
    startDate: "2026-01-01",
    endDate: "2027-12-31",
  },
};

export const KP2_SPOTLIGHT_PRESETS: Record<
  "christmas" | "nye" | "announcement",
  SpotlightCampaign
> = {
  christmas: {
    id: "kp2-christmas-carol-night-2026",
    isEnabled: true,
    theme: "christmas",
    mediaType: "poster",
    mediaUrl: "",
    eyebrow: "KP2 Spotlight · Christmas Edition",
    pillLabel: "KP2 Christmas",
    dateBadge: "Fri 18 Dec · 7:00 PM",
    title: "KP2 Christmas Carols & Winter Jam",
    subtitle:
      "Live band carols, candlelit worship, winter street treats, and real community across our UK fellowships.",
    bodyHeading: "The Word for This Season",
    body: "Pull up with your uni crew, housemates, and friends for the biggest festive night on the KP2 calendar. Think unplugged acoustics, high-energy carols, a real message on hope, and late-night hot chocolate hangs after the service.",
    details: [
      { label: "Date", value: "Friday, 18 December 2026" },
      { label: "Doors", value: "6:30 PM · Live at 7:00 PM" },
      { label: "Fellowships", value: "All KP2 UK Locations" },
      { label: "Vibe", value: "Free Entry · Bring Friends" },
    ],
    highlights: [
      {
        time: "6:30 PM",
        title: "Winter Lounge & Hot Chocolate Bar",
        detail: "Doors open with seasonal drinks, music, and photo booths before we kick off.",
      },
      {
        time: "7:00 PM",
        title: "Live Carols & Worship Set",
        detail: "Classic carols flipped with the KP2 band and choir.",
      },
      {
        time: "7:45 PM",
        title: "The Hope of Christmas",
        detail: "A fresh, honest word on why Jesus still changes everything today.",
      },
      {
        time: "8:30 PM",
        title: "After-Party & Winter Hangout",
        detail: "Mince pies, games, and meeting new people across your city.",
      },
    ],
    closingNote: "Find your nearest branch and celebrate Christmas with KP2.",
    closingCtaText: "Find a Branch",
    closingRedirectUrl: "/branches",
    ctaText: "Watch a Special Christmas Service",
    redirectUrl: "https://www.youtube.com/live/71yzF9EfC3g?si=ElST_n-hPDnaKQZk",
    startDate: "2026-12-01",
    endDate: "2026-12-26",
  },
  nye: {
    id: "kp2-crossover-2027",
    isEnabled: false,
    theme: "nye",
    mediaType: "poster",
    mediaUrl: "",
    eyebrow: "KP2 Spotlight · Crossover '27",
    pillLabel: "Crossover '27",
    dateBadge: "31 Dec · 9:30 PM – Late",
    title: "KP2 Crossover Night 2027",
    subtitle:
      "Leave 2026 with gratitude and launch into 2027 in live worship, prayer, and midnight celebration.",
    bodyHeading: "The Word for This Season",
    body: "Don't spend New Year's Eve scrolling. Step into 2027 surrounded by faith, loud praise, prophetic prayer, and people actually cheering for your next chapter.",
    details: [
      { label: "Date", value: "Thursday, 31 December 2026" },
      { label: "Time", value: "9:30 PM – 1:00 AM" },
      { label: "Locations", value: "KP2 Fellowships Nationwide" },
      { label: "Entry", value: "Free · Register Your Crew" },
    ],
    highlights: [
      {
        time: "9:30 PM",
        title: "2026 Highlights & Praise",
        detail: "Stories, testimonies, and loud gratitude for everything God did this year.",
      },
      {
        time: "10:45 PM",
        title: "Word & Vision for 2027",
        detail: "Fresh faith and direction for your studies, work, and calling.",
      },
      {
        time: "11:50 PM",
        title: "Midnight Countdown & Fireworks Praise",
        detail: "Praying in the new year together as the clock strikes 12.",
      },
      {
        time: "12:15 AM",
        title: "New Year Mix & Refreshments",
        detail: "First moments of 2027 with friends, photos, and celebration.",
      },
    ],
    closingNote: "New year, deeper faith, unstoppable grace. See you before midnight.",
    closingCtaText: "Find a Branch",
    closingRedirectUrl: "/branches",
    ctaText: "Enter 2026 with Kharis Church",
    redirectUrl: "https://www.youtube.com/live/XQhQ6Jhln4A?si=UH6sB4fr16sQlHBl",
    startDate: "2026-12-27",
    endDate: "2027-01-02",
  },
  announcement: {
    id: "kp2-summer-encounter-2027",
    isEnabled: false,
    theme: "announcement",
    mediaType: "poster",
    mediaUrl: "",
    eyebrow: "KP2 Spotlight · Campus & Youth Edition",
    pillLabel: "KP2 Spotlight",
    dateBadge: "Save the Date · All Fellowships",
    title: "KP2 Encounter Weekend",
    subtitle: "Worship nights, real conversations, and fellowship across every KP2 city.",
    bodyHeading: "The Word for This Season",
    body: "A weekend built for students and young adults to pause, hear God clearly, and build friendships that last well beyond the semester.",
    details: [
      { label: "Format", value: "Friday Night – Sunday" },
      { label: "Who", value: "Students & Young Adults" },
      { label: "Locations", value: "UK Fellowships" },
      { label: "Entry", value: "Free Registration" },
    ],
    highlights: [
      {
        time: "Friday",
        title: "Launch Night",
        detail: "Live worship and opening session.",
      },
      {
        time: "Saturday",
        title: "Workshops & Hangouts",
        detail: "Practical faith sessions, lunch, and evening encounter.",
      },
    ],
    closingNote: "Check your local KP2 fellowship page for times and travel info.",
    closingCtaText: "Find a Branch",
    closingRedirectUrl: "/branches",
    ctaText: "Explore KP2 Life",
    redirectUrl: "/life",
    startDate: "2026-01-01",
    endDate: "2027-12-31",
  },
};

function readString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function readDetails(value: unknown): SpotlightDetail[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const items = value
    .map((entry) => {
      const row = entry && typeof entry === "object" ? (entry as Record<string, unknown>) : {};
      const label = readString(row.label);
      const val = readString(row.value);
      return label || val ? { label, value: val } : null;
    })
    .filter((item): item is SpotlightDetail => Boolean(item));
  return items.length ? items : undefined;
}

function readHighlights(value: unknown): SpotlightHighlight[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const items = value
    .map((entry) => {
      const row = entry && typeof entry === "object" ? (entry as Record<string, unknown>) : {};
      const time = readString(row.time);
      const title = readString(row.title);
      const detail = readString(row.detail);
      return title || time || detail ? { time, title, detail } : null;
    })
    .filter((item): item is SpotlightHighlight => Boolean(item));
  return items.length ? items : undefined;
}

function readMediaItems(value: unknown): SpotlightMediaItem[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const items = value
    .map((entry): SpotlightMediaItem | null => {
      const row = entry && typeof entry === "object" ? (entry as Record<string, unknown>) : {};
      const url = readString(row.url);
      if (!url) return null;
      const kind: SpotlightMediaType = isSpotlightMediaType(row.kind) ? row.kind : "poster";
      const label = readString(row.label);
      return label ? { kind, url, label } : { kind, url };
    })
    .filter((item): item is SpotlightMediaItem => Boolean(item))
    .slice(0, MAX_SPOTLIGHT_MEDIA);
  return items;
}

/** Resolve ordered media items (up to 4), falling back to the legacy single mediaType/mediaUrl pair. */
export function resolveSpotlightMedia(
  campaign: Pick<SpotlightCampaign, "media" | "mediaType" | "mediaUrl">,
): SpotlightMediaItem[] {
  const fromList = (campaign.media ?? [])
    .map((item): SpotlightMediaItem | null => {
      const url = item.url.trim();
      if (!url) return null;
      const label = item.label?.trim() ?? "";
      return label ? { kind: item.kind, url, label } : { kind: item.kind, url };
    })
    .filter((item): item is SpotlightMediaItem => Boolean(item))
    .slice(0, MAX_SPOTLIGHT_MEDIA);
  if (fromList.length) return fromList;
  const legacyUrl = campaign.mediaUrl.trim();
  if (!legacyUrl) return [];
  return [{ kind: campaign.mediaType, url: legacyUrl }];
}

function isSpotlightTheme(value: unknown): value is SpotlightTheme {
  return typeof value === "string" && SPOTLIGHT_THEMES.includes(value as SpotlightTheme);
}

function isSpotlightMediaType(value: unknown): value is SpotlightMediaType {
  return typeof value === "string" && SPOTLIGHT_MEDIA_TYPES.includes(value as SpotlightMediaType);
}

export function slugifyCampaignId(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Trim fields and normalize a campaign ID slug if blank. */
export function cleanSpotlightCampaign(campaign: SpotlightCampaign): SpotlightCampaign {
  const title = campaign.title.trim();
  const id = slugifyCampaignId(campaign.id) || slugifyCampaignId(title) || "spotlight-campaign";
  const eyebrow = campaign.eyebrow?.trim() ?? "";
  const hasBodyHeading = campaign.bodyHeading !== undefined;
  const bodyHeading = campaign.bodyHeading?.trim() ?? "";
  const body = campaign.body?.trim() ?? "";
  const hasClosingHeading = campaign.closingHeading !== undefined;
  const closingHeading = campaign.closingHeading?.trim() ?? "";
  const closingNote = campaign.closingNote?.trim() ?? "";
  const closingCtaText = campaign.closingCtaText?.trim() ?? "";
  const closingRedirectUrl = campaign.closingRedirectUrl?.trim() ?? "";
  const details = readDetails(campaign.details) ?? [];
  const highlights = readHighlights(campaign.highlights) ?? [];
  const hasMediaList = Array.isArray(campaign.media);
  const cleanedMedia = hasMediaList ? (readMediaItems(campaign.media) ?? []) : undefined;
  const fallbackMediaType: SpotlightMediaType = isSpotlightMediaType(campaign.mediaType)
    ? campaign.mediaType
    : "poster";
  const fallbackMediaUrl = campaign.mediaUrl.trim();
  const primaryMedia = cleanedMedia?.[0];
  const mediaType = primaryMedia ? primaryMedia.kind : fallbackMediaType;
  const mediaUrl = cleanedMedia !== undefined ? (primaryMedia?.url ?? "") : fallbackMediaUrl;

  return {
    id,
    isEnabled: Boolean(campaign.isEnabled),
    theme: isSpotlightTheme(campaign.theme) ? campaign.theme : "announcement",
    mediaType,
    mediaUrl,
    ...(cleanedMedia !== undefined ? { media: cleanedMedia } : {}),
    pillLabel: campaign.pillLabel.trim(),
    dateBadge: campaign.dateBadge.trim(),
    title,
    subtitle: campaign.subtitle.trim(),
    ctaText: campaign.ctaText.trim(),
    redirectUrl: campaign.redirectUrl.trim(),
    startDate: parseDateKey(campaign.startDate) ?? campaign.startDate.trim(),
    endDate: parseDateKey(campaign.endDate) ?? campaign.endDate.trim(),
    ...(eyebrow ? { eyebrow } : {}),
    ...(hasBodyHeading ? { bodyHeading } : {}),
    body,
    details,
    highlights,
    ...(hasClosingHeading ? { closingHeading } : {}),
    closingNote,
    ...(closingCtaText ? { closingCtaText } : {}),
    ...(closingRedirectUrl ? { closingRedirectUrl } : {}),
  };
}

/** Safely parse unknown JSON (e.g. from app_config) into a SpotlightCampaign. */
export function parseSpotlightCampaign(value: unknown): SpotlightCampaign | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const row = value as Record<string, unknown>;
  const id = readString(row.id);
  const title = readString(row.title);
  if (!id && !title) return null;

  const media = readMediaItems(row.media);

  return cleanSpotlightCampaign({
    id,
    isEnabled: Boolean(row.isEnabled),
    theme: isSpotlightTheme(row.theme) ? row.theme : "announcement",
    mediaType: isSpotlightMediaType(row.mediaType) ? row.mediaType : "poster",
    mediaUrl: readString(row.mediaUrl),
    ...(media !== undefined ? { media } : {}),
    pillLabel: readString(row.pillLabel),
    dateBadge: readString(row.dateBadge),
    title,
    subtitle: readString(row.subtitle),
    ctaText: readString(row.ctaText),
    redirectUrl: readString(row.redirectUrl),
    startDate: readString(row.startDate),
    endDate: readString(row.endDate),
    eyebrow: readString(row.eyebrow),
    ...(typeof row.bodyHeading === "string" ? { bodyHeading: readString(row.bodyHeading) } : {}),
    body: readString(row.body),
    details: readDetails(row.details),
    highlights: readHighlights(row.highlights),
    ...(typeof row.closingHeading === "string"
      ? { closingHeading: readString(row.closingHeading) }
      : {}),
    closingNote: readString(row.closingNote),
    closingCtaText: readString(row.closingCtaText),
    closingRedirectUrl: readString(row.closingRedirectUrl),
  });
}

/** Format a local calendar Date as YYYY-MM-DD. */
export function formatLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/** Extract and validate a YYYY-MM-DD calendar date key (supports ISO prefixes). */
export function parseDateKey(value: string): string | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:$|T)/.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() !== month - 1 ||
    probe.getUTCDate() !== day
  ) {
    return null;
  }
  return `${match[1]}-${match[2]}-${match[3]}`;
}

/** Inclusive local-date range check for startDate <= today <= endDate. */
export function isSpotlightDateActive(
  campaign: Pick<SpotlightCampaign, "startDate" | "endDate">,
  now: Date = new Date(),
): boolean {
  if (Number.isNaN(now.getTime())) return false;
  const startKey = parseDateKey(campaign.startDate);
  const endKey = parseDateKey(campaign.endDate);
  if (!startKey || !endKey || endKey < startKey) return false;
  const todayKey = formatLocalDateKey(now);
  return startKey <= todayKey && todayKey <= endKey;
}

/** Whether a campaign should render on the public site right now. */
export function isSpotlightActive(
  campaign: SpotlightCampaign | null | undefined,
  now: Date = new Date(),
): boolean {
  if (!campaign || !campaign.isEnabled) return false;
  if (!campaign.id.trim() || !campaign.title.trim()) return false;
  return isSpotlightDateActive(campaign, now);
}

/** Session storage key scoped per campaign ID/slug. */
export function spotlightDismissKey(campaignId: string): string {
  return `kharis:spotlight:dismissed:${campaignId.trim()}`;
}

export type RedirectTarget =
  | { kind: "internal"; href: string }
  | { kind: "external"; href: string }
  | { kind: "none"; href: "" };

/** Classify a redirect URL safely, blocking unsafe schemes like javascript: or protocol-relative // and /\. */
export function classifyRedirectUrl(rawUrl: string): RedirectTarget {
  const trimmed = rawUrl.trim();
  if (!trimmed) return { kind: "none", href: "" };

  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.startsWith("/\\")) {
    return { kind: "internal", href: trimmed };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return { kind: "external", href: parsed.toString() };
    }
  } catch {
    return { kind: "none", href: "" };
  }

  return { kind: "none", href: "" };
}

export type VideoSource =
  | { kind: "direct"; src: string }
  | { kind: "youtube"; src: string; embedUrl: string }
  | { kind: "vimeo"; src: string; embedUrl: string }
  | { kind: "none"; src: "" };

function extractYouTubeId(url: URL): string | null {
  const host = url.hostname.replace(/^www\./, "").toLowerCase();
  if (host === "youtu.be") {
    const id = url.pathname.split("/").filter(Boolean)[0];
    return id && /^[A-Za-z0-9_-]{6,}$/.test(id) ? id : null;
  }
  if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
    if (url.pathname === "/watch") {
      const id = url.searchParams.get("v");
      return id && /^[A-Za-z0-9_-]{6,}$/.test(id) ? id : null;
    }
    const parts = url.pathname.split("/").filter(Boolean);
    if ((parts[0] === "embed" || parts[0] === "shorts" || parts[0] === "live") && parts[1]) {
      return /^[A-Za-z0-9_-]{6,}$/.test(parts[1]) ? parts[1] : null;
    }
  }
  return null;
}

function extractVimeoId(url: URL): string | null {
  const host = url.hostname.replace(/^www\./, "").toLowerCase();
  if (host !== "vimeo.com" && host !== "player.vimeo.com") return null;
  const parts = url.pathname.split("/").filter(Boolean);
  const candidate = parts.find((part) => /^\d+$/.test(part));
  return candidate ?? null;
}

/** Detect whether mediaUrl is a YouTube embed, Vimeo embed, or direct video asset. */
export function detectVideoSource(rawUrl: string): VideoSource {
  const trimmed = rawUrl.trim();
  if (!trimmed) return { kind: "none", src: "" };

  if (trimmed.startsWith("/") && !trimmed.startsWith("//") && !trimmed.startsWith("/\\")) {
    return { kind: "direct", src: trimmed };
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return { kind: "none", src: "" };
    }

    const ytId = extractYouTubeId(parsed);
    if (ytId) {
      return {
        kind: "youtube",
        src: trimmed,
        embedUrl: `https://www.youtube-nocookie.com/embed/${ytId}?rel=0&modestbranding=1`,
      };
    }

    const vimeoId = extractVimeoId(parsed);
    if (vimeoId) {
      return {
        kind: "vimeo",
        src: trimmed,
        embedUrl: `https://player.vimeo.com/video/${vimeoId}?dnt=1`,
      };
    }

    return { kind: "direct", src: parsed.toString() };
  } catch {
    return { kind: "none", src: "" };
  }
}

export const SPOTLIGHT_PRESET_KEYS = ["christmas", "nye", "announcement"] as const;
export type SpotlightPresetKey = (typeof SPOTLIGHT_PRESET_KEYS)[number];

export const SPOTLIGHT_PRESETS_CONFIG_KEY = "spotlight_saved_presets";

/** Minimal reusable snapshot saved automatically per theme (shared across Kharis & KP2). */
export interface SpotlightSavedPreset {
  theme: SpotlightPresetKey;
  title: string;
  media: SpotlightMediaItem[];
  bodyHeading: string;
  body: string;
  closingHeading: string;
  closingNote: string;
  mascotChristmasHat?: boolean;
  savedAt: string;
}

export type SpotlightSavedPresets = Partial<Record<SpotlightPresetKey, SpotlightSavedPreset>>;

export function isSpotlightPresetKey(value: unknown): value is SpotlightPresetKey {
  return typeof value === "string" && (SPOTLIGHT_PRESET_KEYS as readonly string[]).includes(value);
}

/** Extract the reusable fields from a campaign to remember as its theme's latest saved version. */
export function extractSpotlightPreset(
  campaign: SpotlightCampaign,
  savedAt = new Date().toISOString(),
  mascotChristmasHat?: boolean,
): SpotlightSavedPreset | null {
  if (!isSpotlightPresetKey(campaign.theme)) return null;
  const cleaned = cleanSpotlightCampaign(campaign);
  return {
    theme: cleaned.theme as SpotlightPresetKey,
    title: cleaned.title,
    media: resolveSpotlightMedia(cleaned),
    bodyHeading: cleaned.bodyHeading ?? "",
    body: cleaned.body ?? "",
    closingHeading: cleaned.closingHeading ?? "",
    closingNote: cleaned.closingNote ?? "",
    ...(typeof mascotChristmasHat === "boolean" ? { mascotChristmasHat } : {}),
    savedAt,
  };
}

function parseSavedPresetEntry(
  key: SpotlightPresetKey,
  value: unknown,
): SpotlightSavedPreset | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const media = readMediaItems(row.media) ?? [];
  return {
    theme: key,
    title: typeof row.title === "string" ? row.title.trim() : "",
    media,
    bodyHeading: typeof row.bodyHeading === "string" ? row.bodyHeading.trim() : "",
    body: typeof row.body === "string" ? row.body.trim() : "",
    closingHeading: typeof row.closingHeading === "string" ? row.closingHeading.trim() : "",
    closingNote: typeof row.closingNote === "string" ? row.closingNote.trim() : "",
    ...(typeof row.mascotChristmasHat === "boolean"
      ? { mascotChristmasHat: row.mascotChristmasHat }
      : {}),
    savedAt: typeof row.savedAt === "string" ? row.savedAt : "",
  };
}

/** Safely parse the shared `spotlight_saved_presets` app_config value. */
export function parseSpotlightSavedPresets(value: unknown): SpotlightSavedPresets {
  if (!value || typeof value !== "object") return {};
  const root = value as Record<string, unknown>;
  const result: SpotlightSavedPresets = {};
  for (const key of SPOTLIGHT_PRESET_KEYS) {
    const parsed = parseSavedPresetEntry(key, root[key]);
    if (parsed) result[key] = parsed;
  }
  return result;
}

/**
 * Apply a saved theme snapshot onto the current draft without touching dates,
 * the active/enabled toggle, button links, or extra detail/highlight blocks.
 */
export function applySpotlightPreset(
  current: SpotlightCampaign,
  preset: SpotlightSavedPreset,
): SpotlightCampaign {
  const media = preset.media.slice(0, MAX_SPOTLIGHT_MEDIA);
  const first = media.find((item) => item.url.trim()) ?? media[0];
  const nextId =
    current.theme !== preset.theme ? slugifyCampaignId(preset.title) || preset.theme : current.id;
  return {
    ...current,
    id: nextId,
    theme: preset.theme,
    title: preset.title || current.title,
    media,
    mediaType: first ? first.kind : "poster",
    mediaUrl: first ? first.url : "",
    bodyHeading: preset.bodyHeading,
    body: preset.body,
    closingHeading: preset.closingHeading,
    closingNote: preset.closingNote,
  };
}

/**
 * Reset the current draft to the clean, minimal built-in default for a theme.
 * Clears media and extra detail/highlight blocks while keeping dates, toggle,
 * and button links untouched.
 */
export function applyDefaultSpotlightPreset(
  current: SpotlightCampaign,
  defaultPreset: SpotlightCampaign,
): SpotlightCampaign {
  return {
    ...current,
    id: defaultPreset.id,
    theme: defaultPreset.theme,
    title: defaultPreset.title,
    media: [],
    mediaType: "poster",
    mediaUrl: "",
    bodyHeading: defaultPreset.bodyHeading ?? "",
    body: defaultPreset.body ?? "",
    closingHeading: defaultPreset.closingHeading ?? "",
    closingNote: defaultPreset.closingNote ?? "",
    details: [],
    highlights: [],
  };
}
