export type LifeTone = "gold" | "dark" | "purple" | "cream";

/**
 * The Life write-ups that have a page of their own.
 *
 * K-Group used to be one. It was already hidden from the Life landing grid,
 * and the only route into it was /life/k-group, which did not render
 * anything - it redirected to /life?open=k-group and opened a modal. The
 * gallery now sends anybody looking for a group straight to contact, which
 * is what finding a K-Group actually involves, so the page and its content
 * have gone with it.
 */
export type LifeSlug = "fasting" | "departments";

export type LifeSection = {
  title: string;
  body: string;
  items?: readonly string[];
};

export type LifeCategory = {
  slug: LifeSlug;
  title: string;
  shortTitle: string;
  badge: string;
  href: string;
  card: string;
  image: string;
  imageAlt: string;
  tone: LifeTone;
  layout: "photo" | "text" | "blend";
  icon: "users" | "droplets" | "flame" | "heart" | "sparkles" | "layout";
  intro: string;
  quote?: { text: string; source: string };
  sections: readonly LifeSection[];
  contact?: string;
  next?: LifeSlug;
  cta: { label: string; href: string };
};

export const LIFE_MEMBERSHIP_URL = "https://kharis.org/";
export const LIFE_DEPARTMENTS_URL = "/quiz";

/**
 * Actual baptism photograph used in the Life preview and detail hero.
 * Defined with the activity list it belongs to; re-exported here so the
 * long-standing import path keeps working.
 */
export { LIFE_BAPTISM_IMAGE } from "../../../../shared/life-activities";

export const LIFE_SERVE_IMAGE =
  "https://images.kharis.org/site-images/main/eaaa3446e38fc4e3/life-departments.jpg";

export const LIFE_HERO = {
  eyebrow: "Home of Grace",
  title: "Kharis Life",
  body: "The Christian life is not designed to be lived in isolation. The Church is a place for feeding on God’s Word, through teaching and preaching, fellowship and accountability. Grow as a believer and live out what the New Testament describes as the “One Another” life.",
  sticky: "Plan a visit. We’d love to meet you.",
  banner: "A one-another life. Belong here",
  quoteSource: "David Antwi",
  image: "https://images.kharis.org/site-images/main/074fce9dca42072a/branch-slide-4.jpg",
  imageAlt: "The Kharis congregation gathered in a full hall during Sunday service",
} as const;

/** Real Kharis departments from kharis.org/get-involved. */
export const LIFE_DEPARTMENTS = [
  "Worship",
  "Kids",
  "Media",
  "Prayer",
  "Youth",
  "Hospitality",
  "Ushers",
  "Evangelism",
  "Production",
  "Sound",
  "Welfare",
  "Host team",
] as const;

/** Card copy on the main Life page — adapted from kharis.org/k-life and category pages. */
export const LIFE_CATEGORIES: readonly LifeCategory[] = [
  {
    slug: "fasting",
    title: "Fasting",
    shortTitle: "Fasting",
    badge: "Fasting",
    href: "/life/fasting",
    card: "We abstain from food to signal dependence on God, fasting joined with prayer, as a church family seeking His purpose.",
    image: "https://images.kharis.org/site-images/main/ffbe5aca25d25b8c/pastor-stage.jpg",
    imageAlt: "Seeking God together in worship",
    tone: "gold",
    layout: "text",
    icon: "flame",
    intro:
      "When believers fast, they abstain from food to signal dependence on God. Instead of relying on food to sustain us, we turn our focus to God and rely on Him for strength and also to entreat Him for spiritual matters. It adds power to our prayers. Fasting is always joined with prayer. Otherwise it’s just starvation.",
    quote: {
      text: "Moreover when ye fast, be not, as the hypocrites, of a sad countenance… But thou, when thou fastest, anoint thine head, and wash thy face.",
      source: "Matthew 6:16-17",
    },
    sections: [
      {
        title: "Fasting teaches us spiritual discipline",
        body: "Many great people in the Bible fasted and saw God move in miraculous ways among them, from Daniel to Esther to Paul and even Jesus. As a church family we also set aside special times, such as our corporate fasting and prayer, to humble ourselves, renew our hearts, and align with His purpose.",
      },
      {
        title: "Fasting is part of our walk with God",
        body: "Jesus said to the disciples in Matthew 6:16: “When you fast…”. This implies that as believers, fasting is a part of our walk with God. If you sincerely humble yourself before God, repent, pray and meditate on His Word, you’ll experience a heightened awareness of His presence. You’ll feel mentally, spiritually and physically refreshed.",
      },
      {
        title: "Teachings from Pastor David",
        body: "To go deeper, listen to The Mystery of Fasting, Prayer and Obeying Divine Instructions During Fasting, and A Time for Fasting and Feasting, then join your local branch when we fast together.",
      },
    ],
    cta: { label: "Join us in prayer", href: "/locations" },
  },
  {
    slug: "departments",
    title: "Departments",
    shortTitle: "Departments",
    badge: "Serve",
    href: "/life/departments",
    card: "Serving is part of our worship. From ushers to music to hospitality, every believer has a role in God’s house.",
    image: LIFE_SERVE_IMAGE,
    imageAlt: "Serving together at Kharis",
    tone: "cream",
    layout: "photo",
    icon: "layout",
    intro:
      "There are many ways to serve in God’s House. Serving in church is part of our worship to God. From sanctuary keepers to ushers to children’s teachers, every believer has a role to play. Joining a department also helps you grow as a believer and live out what the New Testament describes as the “One Another” life.",
    sections: [
      {
        title: "A snapshot of Kharis departments",
        body: "Contact your local branch to find out how you can join. Here’s a taste of the teams that keep the house running:",
        items: [
          "Administration: office, records, and events including baptism, baby naming and dedication",
          "Children’s department: teaching ages 3–16 in a fun, creative way",
          "Music: instrumentalists, song selection, and sound liaison as an act of service to God",
          "Ushers & Host team: the Kharis welcome, from the door to the seat",
          "Hospitality & Welfare: care for visitors, members, and those in need",
          "Evangelism & Follow up: preaching Christ and establishing new people in the family",
          "Production, Sound & Social media: sharing the Word with the world",
          "Sanctuary keepers, Set-up, Design, Drama, First Aid, Uniform, New believers",
        ],
      },
      {
        title: "Why we serve",
        body: "The Kharis we see equips, enables, empowers and releases ordinary people to live extraordinary lives, helping them discover the gifts and talents God gave them. Get in touch with your local branch to join a department.",
      },
    ],
    cta: { label: "Discover your department", href: "/life/departments" },
  },
] as const;

/** Cards shown on the Life landing grid. */
export const LIFE_VISIBLE_SLUGS = new Set<LifeSlug>(["fasting", "departments"]);

export const LIFE_PHOTO_CARDS = LIFE_CATEGORIES.filter(
  (c) => c.layout === "photo" && LIFE_VISIBLE_SLUGS.has(c.slug),
);

export function lifeBySlug(slug: string): LifeCategory | undefined {
  return LIFE_CATEGORIES.find((c) => c.slug === slug);
}

export const LIFE_SLUGS = LIFE_CATEGORIES.map((c) => c.slug);
