export interface FastingStepSubSection {
  heading: string;
  paragraphs?: readonly string[];
  bullets?: readonly string[];
  closingParagraph?: string;
}

export interface FastingGuideStep {
  number: number;
  label: string;
  title: string;
  paragraphs?: readonly string[];
  bullets?: readonly string[];
  subsections?: readonly FastingStepSubSection[];
}

export interface FastingGuideData {
  readonly badge: string;
  readonly title: string;
  readonly introHeading: string;
  readonly introBody: string;
  readonly scheduleCtaLabel: string;
  readonly steps: readonly FastingGuideStep[];
}

export const FASTING_SCHEDULE = {
  badge: "1st - 21st June 2026",
  title: "Fasting Schedule",
  toolbarLabel: "Fasting Booklet · 1st - 21st June 2026",
  coverBrandKharis: "KHARIS CHURCH",
  coverBrandKp2: "KP2 · KHARIS PHASE 2",
  viewBookletLabel: "View Booklet",
  downloadLabel: "Download Booklet (PDF)",
  guideCtaLabel: "Fasting Guide",
} as const;

export type FastingCoverMediaType = "image" | "video";

export interface FastingSettings {
  /** Controls whether the Fasting dropdown is shown in site navigation. */
  isEnabled: boolean;
  /** Date badge shown in the hero, toolbar, and fallback cover card. */
  dateBadge: string;
  /** Main schedule title. */
  title: string;
  /** Optional picture or video URL that replaces the default purple schedule cover box. */
  coverImageUrl: string;
  /** Whether the optional schedule cover is an image or video (auto-detected for .mp4/.mov/.webm). */
  coverMediaType?: FastingCoverMediaType;
  /** Alt text / accessible label for the optional schedule cover media. */
  coverImageAlt: string;
  /** PDF file URL (uploaded in Content Studio or pasted directly) for booklet download. */
  pdfUrl: string;
  /** Download CTA button label. */
  downloadLabel: string;
}

export interface SeasonalFeatures {
  /** Controls whether Grace's Mochi mascot wears the seasonal Christmas hat. */
  mascotChristmasHat: boolean;
}

export const DEFAULT_FASTING_SETTINGS: FastingSettings = {
  isEnabled: false,
  dateBadge: FASTING_SCHEDULE.badge,
  title: FASTING_SCHEDULE.title,
  coverImageUrl: "",
  coverImageAlt: FASTING_SCHEDULE.title,
  pdfUrl: "",
  downloadLabel: FASTING_SCHEDULE.downloadLabel,
};

export const DEFAULT_SEASONAL_FEATURES: SeasonalFeatures = {
  mascotChristmasHat: false,
};

function readTrimmed(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

const FASTING_VIDEO_URL_PATTERN = /\.(mp4|mov|m4v|webm|ogv)(\?|#|$)/i;

export function isFastingVideoUrl(url: string | null | undefined): boolean {
  const trimmed = readTrimmed(url);
  return Boolean(trimmed) && FASTING_VIDEO_URL_PATTERN.test(trimmed);
}

export function resolveFastingCoverMediaType(
  settings: Pick<FastingSettings, "coverImageUrl" | "coverMediaType">,
): FastingCoverMediaType {
  if (settings.coverMediaType === "video") return "video";
  if (settings.coverMediaType === "image") {
    return isFastingVideoUrl(settings.coverImageUrl) ? "video" : "image";
  }
  return isFastingVideoUrl(settings.coverImageUrl) ? "video" : "image";
}

export function cleanFastingSettings(input: Partial<FastingSettings>): FastingSettings {
  const title = readTrimmed(input.title) || DEFAULT_FASTING_SETTINGS.title;
  const coverImageUrl = readTrimmed(input.coverImageUrl);
  const isVideo =
    Boolean(coverImageUrl) &&
    (input.coverMediaType === "video" || isFastingVideoUrl(coverImageUrl));
  return {
    isEnabled:
      typeof input.isEnabled === "boolean" ? input.isEnabled : DEFAULT_FASTING_SETTINGS.isEnabled,
    dateBadge: readTrimmed(input.dateBadge) || DEFAULT_FASTING_SETTINGS.dateBadge,
    title,
    coverImageUrl,
    ...(isVideo ? { coverMediaType: "video" as const } : {}),
    coverImageAlt: readTrimmed(input.coverImageAlt) || title,
    pdfUrl: readTrimmed(input.pdfUrl),
    downloadLabel: readTrimmed(input.downloadLabel) || DEFAULT_FASTING_SETTINGS.downloadLabel,
  };
}

export function parseFastingSettings(value: unknown): FastingSettings | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  const rawType = row.coverMediaType;
  const coverMediaType: FastingCoverMediaType | undefined =
    rawType === "video" || rawType === "image" ? rawType : undefined;
  return cleanFastingSettings({
    isEnabled: typeof row.isEnabled === "boolean" ? row.isEnabled : undefined,
    dateBadge: readTrimmed(row.dateBadge),
    title: readTrimmed(row.title),
    coverImageUrl: readTrimmed(row.coverImageUrl),
    coverMediaType,
    coverImageAlt: readTrimmed(row.coverImageAlt),
    pdfUrl: readTrimmed(row.pdfUrl),
    downloadLabel: readTrimmed(row.downloadLabel),
  });
}

export function cleanSeasonalFeatures(input: Partial<SeasonalFeatures>): SeasonalFeatures {
  return {
    mascotChristmasHat:
      typeof input.mascotChristmasHat === "boolean"
        ? input.mascotChristmasHat
        : DEFAULT_SEASONAL_FEATURES.mascotChristmasHat,
  };
}

export function parseSeasonalFeatures(value: unknown): SeasonalFeatures | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  return cleanSeasonalFeatures({
    mascotChristmasHat:
      typeof row.mascotChristmasHat === "boolean" ? row.mascotChristmasHat : undefined,
  });
}

export function fastingToolbarLabel(dateBadge: string): string {
  const trimmed = dateBadge.trim();
  return trimmed ? `Fasting Booklet · ${trimmed}` : "Fasting Booklet";
}

/** Returns the 1-based page numbers visible for a given active page in single or two-page spread mode. */
export function getVisibleBookletPages(
  currentPage: number,
  numPages: number,
  spreadMode: boolean,
): number[] {
  if (numPages <= 0) return [];
  const clamped = Math.max(1, Math.min(numPages, Math.floor(currentPage)));
  if (!spreadMode || numPages === 1) return [clamped];
  // Page 1 is the front cover shown solo.
  if (clamped === 1) return [1];
  // Interior pages pair as [2, 3], [4, 5], ...
  const left = clamped % 2 === 0 ? clamped : clamped - 1;
  const right = left + 1;
  return right <= numPages ? [left, right] : [left];
}

/** Returns the next active page when turning forward in the booklet viewer. */
export function nextBookletPage(
  currentPage: number,
  numPages: number,
  spreadMode: boolean,
): number {
  if (numPages <= 0) return 1;
  const visible = getVisibleBookletPages(currentPage, numPages, spreadMode);
  const lastVisible = visible[visible.length - 1] ?? currentPage;
  return Math.min(numPages, lastVisible + 1);
}

/** Returns the previous active page when turning backward in the booklet viewer. */
export function prevBookletPage(
  currentPage: number,
  numPages: number,
  spreadMode: boolean,
): number {
  if (numPages <= 0) return 1;
  const visible = getVisibleBookletPages(currentPage, numPages, spreadMode);
  const firstVisible = visible[0] ?? currentPage;
  if (firstVisible <= 1) return 1;
  if (!spreadMode) return firstVisible - 1;
  if (firstVisible === 2) return 1;
  return Math.max(1, firstVisible - 2);
}

/**
 * Resolves effective Fasting settings:
 * - When configured in Content Studio (`remote !== null`), uses the stored toggle & fields.
 * - When connected to the API (`apiConfigured === true`) with no saved row yet, defaults to OFF
 *   (`isEnabled: false`) so Fasting stays hidden on production until enabled in Content Studio.
 * - When offline (`apiConfigured === false`), enables local preview (`isEnabled: true`).
 */
export function resolveFastingSettings(
  remote: FastingSettings | null | undefined,
  apiConfigured: boolean,
): FastingSettings {
  if (remote) return remote;
  return {
    ...DEFAULT_FASTING_SETTINGS,
    isEnabled: !apiConfigured,
  };
}

export const FASTING_GUIDE: FastingGuideData = {
  badge: "Ways to fast effectively",
  title: "Fasting Guide",
  introHeading: "SIX STEP GUIDE TO YOUR FAST",
  introBody:
    "How you begin and conduct your fast will largely determine your success. For some people, this might be the first time ever to follow a fast or having done one without having a proper understanding or meaning. We are hoping that following the six basic steps to fasting will make your time with the Lord more meaningful and spiritually rewarding.",
  scheduleCtaLabel: "View Fasting Schedule",
  steps: [
    {
      number: 1,
      label: "STEP 1",
      title: "Set Your Objective",
      paragraphs: [
        "Ask the Holy Spirit to clarify His leading and objectives for your prayer fast. This will enable you to pray more specifically and strategically.",
      ],
    },
    {
      number: 2,
      label: "STEP 2",
      title: "Prepare Yourself Spiritually",
      paragraphs: [
        "The very foundation of fasting and prayer is repentance. Unconfessed sin will hinder your prayers. There are several things you can do to prepare your heart:",
      ],
      bullets: [
        "Ask God to help you make a comprehensive list of your sins.",
        "Confess every sin that the Holy Spirit calls to your remembrance and accept God’s forgiveness (1 John 1:9).",
        "Seek forgiveness from all whom you have offended, and forgive all who have hurt you (Mark 11:25).",
        "Make restitution as the Holy Spirit leads you.",
        "Begin your time of fasting and prayer with an expectant heart (Hebrews 11:6).",
      ],
    },
    {
      number: 3,
      label: "STEP 3",
      title: "Prepare Yourself Physically",
      paragraphs: [
        "Physical preparation makes the drastic change in your eating routine a little easier so that you can turn your full attention to the Lord in prayer.",
      ],
      bullets: [
        "Do not rush into your fast.",
        "Prepare your body. Eat smaller meals before starting a fast. Avoid high-fat and sugary foods.",
        "Eat raw fruit and vegetables for two days before starting a fast.",
      ],
      subsections: [
        {
          heading: "While You Fast",
          paragraphs: [
            "Your time of fasting and prayer has come. You are abstaining from all solid foods and have begun to seek the Lord. Here are some helpful suggestions to consider:",
          ],
          bullets: [
            "You may drink water during your fast. If necessary; for health reasons you may consume beverages such as tea or coffee.",
            "You may find it useful to take mints during the fast to freshen your breath.",
            "Prepare yourself for temporary mental discomforts such as impatience, crankiness, and anxiety.",
            "Expect some physical discomforts, especially on the second day.",
            "You may have fleeting hunger pains or dizziness.",
            "Withdrawal from caffeine and sugar may cause headaches.",
            "Physical annoyances may also include weakness, tiredness, or sleeplessness.",
          ],
          closingParagraph:
            "The first two or three days are usually the hardest. As you continue to fast, you will likely experience a sense of well-being both physically and spiritually. However, should you feel hunger pains, increase your liquid intake.",
        },
      ],
    },
    {
      number: 4,
      label: "STEP 4",
      title: "Put Yourself on a Schedule",
      paragraphs: [
        "For maximum spiritual benefit, set aside time to be alone with the Lord. Listen for His leading. The more time you spend with Him, the more meaningful your fast will be.",
      ],
      subsections: [
        {
          heading: "Morning",
          bullets: [
            "Begin your day in praise and worship.",
            "Read and meditate on God’s Word.",
            "Invite the Holy Spirit to work in you.",
            "Invite God to use you.",
            "Pray for His vision for your life and empowerment to do His will.",
          ],
        },
        {
          heading: "Afternoon",
          bullets: ["Return to prayer and God’s Word.", "Take a short prayer walk."],
        },
        {
          heading: "Evening",
          paragraphs: [
            "When possible, begin and end each day on your knees for a brief time of praise and thanksgiving to God.",
          ],
        },
      ],
    },
    {
      number: 5,
      label: "STEP 5",
      title: "End Your Fast Gradually",
      subsections: [
        {
          heading: "Break Your Fast",
          paragraphs: [
            "First of all drink water; if possible warm water or beverage to help the digestive track to relax. After that, you should start off with something light to eat such as fruit; namely bananas or apples. Do not break your fast with fruits such as oranges due to their high acidic content. The fast for each day will end at 6pm.",
          ],
        },
      ],
    },
    {
      number: 6,
      label: "STEP 6",
      title: "Expect Results",
      paragraphs: [
        "If you sincerely humble yourself before the Lord, repent, pray, and seek God’s face; if you consistently meditate on His Word, you will experience a heightened awareness of His presence (John 14:21). The Lord will give you fresh, new spiritual insights. Your confidence and faith in God will be strengthened. You will feel mentally, spiritually and physically refreshed.",
      ],
    },
  ],
};
