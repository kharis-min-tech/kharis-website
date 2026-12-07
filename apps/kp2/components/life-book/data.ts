/**
 * Life at KP2, told as a comic book.
 *
 * Everything the book prints lives here: the chapters, the events in the Events book, the extra
 * "issues" on the ring. Pages render whatever is in these lists, in order,
 * so adding an event is one entry in EVENT_CHAPTERS.
 *
 * MEDIA
 * Every picture and clip is an images.kharis.org URL from the R2 bucket. Entries marked
 * `placeholder: true` borrow a photo from another Kharis event until real ones exist (Camp has no
 * photographs yet). Speech bubbles talk to the reader; they are never quotes from real people.
 */

import { LIFE_ACTIVITIES } from "../../../../shared/life-activities";
import { KP2_PHOTOS } from "@/lib/photography";
import { publicAsset } from "@/lib/public-asset";

export type BookPhoto = { src: string; alt: string; position?: string };
export type BookVideo = { src: string; poster: string };

export type EventChapter = {
  id: string;
  /** Short name for the contents list, the page counter and the chapter tabs. */
  short: string;
  title: string;
  /** The big comic sound effect on the splash page. */
  sfx: string;
  tagline: string;
  story: string;
  /** Spoken to the reader from the story page. */
  bubble: string;
  facts: { label: string; value: string }[];
  accent: "gold" | "purple" | "red" | "cyan";
  splash: BookPhoto;
  /** Loops muted on the splash page while its spread is open. */
  video?: BookVideo;
  /** Two small panels on the story page. */
  panels: [BookPhoto, BookPhoto];
  panelBubbles?: [{ quote: string; reference: string }, { quote: string; reference: string }];
  gallery: BookPhoto[];
  placeholder?: boolean;
};

export type ExtraIssue = {
  id: string;
  title: string;
  line: string;
  cover: BookPhoto;
  gallery: BookPhoto[];
};

const KP2 = "https://images.kharis.org/site-images/kp2";
const MAIN = "https://images.kharis.org/site-images/main";
const PICKS = `${MAIN}`;

const p = (src: string, alt: string, position?: string): BookPhoto => ({ src, alt, position });

export const COVER_ART: BookPhoto = p(
  `${KP2}/f565b4d37758eee2/bass-sunday.jpg`,
  "A KP2 member in a Bring A Soul Sunday T-shirt celebrating in a packed hall",
  "50% 30%",
);

export const FIRST_PAGE_ART: BookPhoto = p(
  publicAsset("/assets/life/kp2-book-welcome.jpg"),
  "Pastor David and the KP2 family celebrating Bring A Soul Sunday",
  "40% center",
);

const bassPhoto = (name: string, alt: string): BookPhoto =>
  p(publicAsset(`/assets/life/bass/${name}.jpg`), alt);

const BASS_PHOTOS = [
  bassPhoto("13-601A0510", "A member celebrating Bring A Soul Sunday"),
  bassPhoto("15-601A0503", "Two members wearing yellow sunglasses at Bring A Soul Sunday"),
  bassPhoto("27-601A0297", "Friends together at Bring A Soul Sunday"),
  bassPhoto("35-601A0244", "The church family celebrating together"),
  bassPhoto("78-601A9919", "Pastor David speaking to the congregation"),
  bassPhoto("110-0I1A9640", "Friends taking a selfie in yellow sunglasses"),
  FIRST_PAGE_ART,
  bassPhoto("180-601A8840", "A young man speaking at a microphone"),
  bassPhoto("194-601A8720", "A member smiling and embracing a friend"),
];

const sportsPhoto = (name: string, alt: string, position?: string): BookPhoto =>
  p(publicAsset(`/assets/life/sports/${name}.jpg`), alt, position);

const SPORTS_PHOTOS = [
  sportsPhoto("18-601A3552", "A player takes a shot at goal on Sports Day"),
  sportsPhoto("25-601A3444", "Members playing football in front of London Stadium"),
  sportsPhoto("35-0I1A2672", "A member dances as her team cheers her on"),
  sportsPhoto("40-601A3186", "The yellow team cheering with pom-poms"),
  sportsPhoto("66-601A2511", "Members sprinting down the track", "48% 65%"),
  sportsPhoto("102-601A2070", "A saxophonist performing for the yellow team"),
  sportsPhoto("118-601A1909", "The pink team cheering together", "50% 65%"),
  sportsPhoto("169-0I1A0498", "A pink team supporter celebrating with pink smoke", "50% 55%"),
];

const campaignPhoto = (name: string, alt: string): BookPhoto =>
  p(publicAsset(`/assets/life/jesus-campaign/${name}.jpg`), alt);

const CAMPAIGN_PHOTOS = [
  campaignPhoto("22-601A3966", "The Jesus Campaign team together on the street"),
  campaignPhoto("117-601A3337", "A member holding a Know Jesus, Know Life sign"),
  campaignPhoto("1-601A4065", "The Jesus Campaign team sharing the good news"),
  campaignPhoto("10-601A4012", "Members taking part in the Jesus Campaign"),
  campaignPhoto("16-601A3972", "The Jesus Campaign team together"),
  campaignPhoto("21-601A3967", "Members of the Jesus Campaign team"),
  campaignPhoto("27-601A3961", "The Jesus Campaign team on the street"),
  campaignPhoto("50-601A3800", "Members sharing the good news outdoors"),
  campaignPhoto("53-601A3791", "The Jesus Campaign in the community"),
  campaignPhoto("63-601A3702", "Members taking part in street outreach"),
  campaignPhoto("81-601A3620", "The Jesus Campaign team meeting people"),
  campaignPhoto("94-601A3500", "A moment from the Jesus Campaign"),
  campaignPhoto("100-601A3450", "Members sharing their faith at the Jesus Campaign"),
  campaignPhoto("123-601A3272", "A member speaking into a microphone outside Stratford station"),
  campaignPhoto("134-601A3185", "Members holding a good news sign outside Stratford station"),
  campaignPhoto("140-601A3157", "Members talking to someone during street outreach"),
  campaignPhoto("141-601A3130", "A member smiling during the Jesus Campaign"),
  campaignPhoto("145-601A3096", "A member talking with people during the Jesus Campaign"),
];

const campusPhoto = (name: string, alt: string): BookPhoto =>
  p(publicAsset(`/assets/life/campus/${name}.jpg`), alt);
const CAMPUS_PHOTOS = [
  campusPhoto("601A6840", "Kharis on Campus members together"),
  campusPhoto("601A6783", "Students reading the Bible together"),
  campusPhoto("601A6803", "Kharis on Campus members smiling together"),
  campusPhoto("601A6804", "The Kharis on Campus team"),
  campusPhoto("601A6905", "Members together at Kharis on Campus"),
  campusPhoto("601A6908", "Friends at Kharis on Campus"),
];
const summerPhoto = (name: string, alt: string): BookPhoto =>
  p(publicAsset(`/assets/life/summer-fellowships/${name}.jpg`), alt);
const SUMMER_PHOTOS = [
  summerPhoto("601A0333", "Members serving food at summer fellowship"),
  summerPhoto("0I1A7346", "Friends sharing a moment on stage"),
  summerPhoto("0I1A6341", "Friends celebrating together"),
  summerPhoto("0I1A7253", "Members singing together"),
  summerPhoto("601A0201", "Teaching at summer fellowship"),
  summerPhoto("601A0282", "The church family worshipping together"),
  summerPhoto("601A0304", "Food served at summer fellowship"),
  summerPhoto("601A0358", "Friends smiling together"),
  summerPhoto("601A0395", "Friends sharing food together"),
];
const BALL_PHOTOS =
  LIFE_ACTIVITIES.find((activity) => activity.slug === "singles-seminar")?.gallery ?? [];

const SAVED_EVENT_CHAPTERS: EventChapter[] = [
  {
    id: "bass",
    short: "BASS",
    title: "Bring A Soul Sunday",
    sfx: "Bring one!",
    tagline: "One invite can change a whole story.",
    story:
      "The Sunday we fill the hall with friends, family and colleagues who have never been to church, or haven't been for a while. Drama, spoken word, dance and the Gospel, all in one service.",
    bubble: "So… who are you bringing?",
    facts: [
      { label: "Bring", value: "A friend (or five)" },
      { label: "Expect", value: "Drama · Dance · Spoken word" },
      { label: "Wear", value: "The T-shirt" },
    ],
    accent: "cyan",
    splash: BASS_PHOTOS[0]!,
    video: {
      src: publicAsset("/assets/life/bass/bass-video-new.mp4"),
      poster: BASS_PHOTOS[0]!.src,
    },
    panels: [BASS_PHOTOS[1]!, BASS_PHOTOS[2]!],
    gallery: [BASS_PHOTOS[0]!, ...BASS_PHOTOS.slice(3)],
  },
  {
    id: "praise-night",
    short: "Praise Night",
    title: "Praise Night",
    sfx: "Hallelujah!",
    tagline: "A whole night given to praise.",
    story:
      "We don’t wait for the victory to praise. We praise because God has already won. Like David, we dance with all our might, and we shout, because praise is our weapon.",
    bubble: "Sing it like you mean it!",
    facts: [
      { label: "Expect", value: "Choir · Instrumentalists · Worship" },
      { label: "Bring", value: "Your loudest voice" },
      { label: "Shoes", value: "Ones you can dance in" },
    ],
    accent: "purple",
    splash: p(
      `${KP2}/0a07dd570dc2424c/praise-singer-on-stage.jpg`,
      "A singer leading praise on stage with his hand raised",
      "50% 30%",
    ),
    video: {
      src: publicAsset("/assets/life/praise-night/praise-night.mp4"),
      poster: `${MAIN}/c92b67201f985207/events/praise-night-stage.jpg`,
    },
    panels: [
      p(`${MAIN}/30f91e40757f6bf2/events/praise-night/0I1A0489.jpg`, "Worship at Praise Night"),
      p(`${MAIN}/4564419103182d34/events/praise-night/DSC08221.jpg`, "The choir at Praise Night"),
    ],
    panelBubbles: [
      { quote: "God is gone up with a shout.", reference: "Psalm 47:5" },
      { quote: "Enter into his courts with praise.", reference: "Psalm 100:4" },
    ],
    gallery: [
      p(`${KP2}/0a07dd570dc2424c/praise-singer-on-stage.jpg`, "A singer leading praise on stage"),
      p(
        `${MAIN}/c92b67201f985207/events/praise-night-stage.jpg`,
        "Singers on stage leading a packed hall",
      ),
      p(`${MAIN}/30f91e40757f6bf2/events/praise-night/0I1A0489.jpg`, "Worship at Praise Night"),
      p(`${MAIN}/4564419103182d34/events/praise-night/DSC08221.jpg`, "The choir at Praise Night"),
      p(
        `${MAIN}/74b9d2246e4fa66c/events/praise-night/DSC08530.jpg`,
        "The congregation at Praise Night",
      ),
      p(`${MAIN}/eaa93b789c189217/events/praise-night/0I1A0873.jpg`, "Praise at Praise Night"),
    ],
  },
  {
    id: "camp",
    short: "Camp",
    title: "Camp",
    sfx: "Road trip!",
    tagline: "Find a way to get closer.",
    story:
      "Days away together for long sessions of teaching and extended time in prayer, built to strengthen your faith and draw you closer to God and to one another.",
    bubble: "I’m ready for the Word!",
    facts: [
      { label: "Expect", value: "Teaching · Prayer · Worship" },
      { label: "Pack", value: "Your Bible and notebook" },
      { label: "Leave", value: "Your worries at home" },
    ],
    accent: "gold",
    placeholder: true,
    splash: p(
      `${PICKS}/67587be47ceeb3bd/life-picks/k-group/02-living-room.jpg`,
      "A circle of members studying the Bible together",
      "50% 45%",
    ),
    panels: [
      p(
        `${PICKS}/423f80133efadcb6/life-picks/fasting/14-group-praying-together.jpg`,
        "A group praying together",
      ),
      p(
        `${PICKS}/12674f47125bccf9/life-picks/innovation-project/01-group.jpg`,
        "A group of young adults together",
      ),
    ],
    gallery: [
      p(
        `${PICKS}/67587be47ceeb3bd/life-picks/k-group/02-living-room.jpg`,
        "A circle of members studying the Bible together",
      ),
      p(
        `${PICKS}/423f80133efadcb6/life-picks/fasting/14-group-praying-together.jpg`,
        "A group praying together",
      ),
      p(
        `${PICKS}/12674f47125bccf9/life-picks/innovation-project/01-group.jpg`,
        "A group of young adults together",
      ),
    ],
  },
  {
    id: "sports-day",
    short: "Sports Day",
    title: "Sports Day",
    sfx: "On your marks!",
    tagline: "Faith in trainers.",
    story:
      "Races, relays and a lot of friendly trash talk. Sports Day brings every department onto one field to compete, cheer each other on and laugh until it hurts.",
    bubble: "Last one to the line buys lunch!",
    facts: [
      { label: "Expect", value: "Relays · Tug of war · Sack race" },
      { label: "Bring", value: "Trainers" },
      { label: "Teams", value: "Mixed and very loud" },
    ],
    accent: "red",
    splash: SPORTS_PHOTOS[7]!,
    video: {
      src: publicAsset("/assets/life/sports/sports-day.mp4"),
      poster: SPORTS_PHOTOS[7]!.src,
    },
    panels: [SPORTS_PHOTOS[4]!, SPORTS_PHOTOS[6]!],
    gallery: SPORTS_PHOTOS,
  },
  {
    id: "football",
    short: "Football",
    title: "Football Tournament",
    sfx: "Goal!!!",
    tagline: "Only one branch will win!",
    story:
      "Teams battle it out for the trophy with a packed sideline, live commentary and an MC who never stops talking. Win or lose, everyone ends up in the team photo.",
    bubble: "Pass it! PASS IT!",
    facts: [
      { label: "Expect", value: "Matches · Penalties · A trophy" },
      { label: "Bring", value: "Boots, or a loud voice" },
      { label: "Prize", value: "Bragging rights" },
    ],
    accent: "gold",
    splash: p(
      `${PICKS}/1c6c077e5f63fe91/life-picks/football-tournament/01-duel.jpg`,
      "Two players battling for the ball in front of a crowd",
      "55% 60%",
    ),
    video: {
      src: `${MAIN}/b32d4e26393125e1/FOOTBALL%202%20-%20Trim-960w.mp4`,
      poster: `${PICKS}/4bee94a5aa2e8d42/life-picks/football-tournament/00-main-trophy.jpg`,
    },
    panels: [
      p(
        `${PICKS}/3921fff2a571ecd9/life-picks/football-tournament/06-shot.jpg`,
        "A player taking a shot",
      ),
      p(
        `${PICKS}/4bee94a5aa2e8d42/life-picks/football-tournament/00-main-trophy.jpg`,
        "The winning team lifting the trophy",
        "50% 30%",
      ),
    ],
    gallery: [
      p(
        `${PICKS}/1c6c077e5f63fe91/life-picks/football-tournament/01-duel.jpg`,
        "Two players battling for the ball",
      ),
      p(
        `${PICKS}/3921fff2a571ecd9/life-picks/football-tournament/06-shot.jpg`,
        "A player taking a shot",
      ),
      p(
        `${PICKS}/66963036c51759b8/life-picks/football-tournament/12-save.jpg`,
        "The goalkeeper making a save",
      ),
      p(
        `${PICKS}/7e5a9c8911b046dd/life-picks/football-tournament/10-celebration-run.jpg`,
        "A goal celebration run",
      ),
      p(
        `${PICKS}/0cd65e1304601281/life-picks/football-tournament/03-crowd.jpg`,
        "The crowd on the sideline",
      ),
      p(
        `${PICKS}/4bee94a5aa2e8d42/life-picks/football-tournament/00-main-trophy.jpg`,
        "The winners lifting the trophy",
      ),
    ],
  },
  {
    id: "fun-day",
    short: "Fun Day",
    title: "Family Fun Day",
    sfx: "Wheee!",
    tagline: "Candy floss and community.",
    story:
      "Bouncy castle, face paint, sack races and the longest conga line you have ever seen. A day for every age to simply enjoy being family.",
    bubble: "Again! AGAIN!",
    facts: [
      { label: "Expect", value: "Games · Food · Face paint" },
      { label: "Bring", value: "Everyone. Kids to grandparents" },
      { label: "Don't miss", value: "The conga line" },
    ],
    accent: "cyan",
    splash: p(
      `${PICKS}/1098ac377fcf2301/life-picks/family-fun-day/08-bouncy-castle.jpg`,
      "Children on a bouncy castle",
      "50% 50%",
    ),
    panels: [
      p(
        `${PICKS}/32153f95b200ccb3/life-picks/family-fun-day/06-face-painting.jpg`,
        "A child having their face painted",
      ),
      p(
        `${PICKS}/43146f4dec017465/life-picks/family-fun-day/13-conga.jpg`,
        "A conga line across the court",
      ),
    ],
    gallery: [
      p(
        `${PICKS}/1098ac377fcf2301/life-picks/family-fun-day/08-bouncy-castle.jpg`,
        "Children on a bouncy castle",
      ),
      p(
        `${PICKS}/32153f95b200ccb3/life-picks/family-fun-day/06-face-painting.jpg`,
        "Face painting",
      ),
      p(`${PICKS}/43146f4dec017465/life-picks/family-fun-day/13-conga.jpg`, "A conga line"),
      p(`${PICKS}/1dfd0822005cbd0e/life-picks/family-fun-day/07-candy-floss.jpg`, "Candy floss"),
      p(
        `${PICKS}/026b9cce00162df0/life-picks/family-fun-day/09-sack-race-kids.jpg`,
        "Children in a sack race",
      ),
      p(
        `${PICKS}/033df5e35b726e10/life-picks/family-fun-day/21-trophy.jpg`,
        "A trophy at Family Fun Day",
      ),
    ],
  },
];

// Keep the earlier Family Fun Day pages available for a future update.
const NEW_EVENT_CHAPTERS: EventChapter[] = [
  {
    id: "jesus-campaign",
    short: "Jesus Campaign",
    title: "Jesus Campaign",
    sfx: "Jesus saves!",
    tagline: "Sharing Jesus wherever we go.",
    story:
      "We take the good news of Jesus onto the streets, meeting people, sharing our faith and praying with them.",
    bubble: "Jesus died for you",
    facts: [
      { label: "Share", value: "The good news of Jesus" },
      { label: "Meet", value: "People in our communities" },
      { label: "Together", value: "Sharing and praying" },
    ],
    accent: "gold",
    splash: KP2_PHOTOS.outreachSharing,
    panels: [CAMPAIGN_PHOTOS[0]!, CAMPAIGN_PHOTOS[1]!],
    gallery: [
      ...CAMPAIGN_PHOTOS.slice(2),
      KP2_PHOTOS.outreachSharing,
      KP2_PHOTOS.outreachTeam,
      KP2_PHOTOS.outreachStreet,
      KP2_PHOTOS.outreachMessage,
    ],
  },
  {
    id: "singles-seminar",
    short: "Singles Ball",
    title: "Singles Ball",
    sfx: "Let's talk!",
    tagline: "Fine dining with Kharis.",
    story:
      "A time for singles to dress up, enjoy a fancy dinner and make friends as family, while sharing real experiences.",
    bubble: "Smile for the picture!",
    facts: [
      { label: "Come for", value: "Teaching, dining and conversations" },
      { label: "Bring", value: "Your questions" },
      { label: "Meet", value: "Others in the church family" },
    ],
    accent: "purple",
    splash: p(
      `${PICKS}/46081a409e0e1fd1/life-picks/singles-seminar/00-main-portrait.jpg`,
      "Guests at a singles event",
    ),
    video: {
      src: publicAsset("/assets/life/singles-ball/singles-ball.mp4"),
      poster: `${PICKS}/46081a409e0e1fd1/life-picks/singles-seminar/00-main-portrait.jpg`,
    },
    panels: [
      p(
        `${PICKS}/7cd6b6b166e6be55/life-picks/singles-seminar/07-selfie-table.jpg`,
        "Guests together at a table",
      ),
      p(
        `${PICKS}/83ee08602a84fb40/life-picks/singles-seminar/14-table-setting.jpg`,
        "A table set for a singles event",
      ),
    ],
    gallery: [
      p(
        `${PICKS}/46081a409e0e1fd1/life-picks/singles-seminar/00-main-portrait.jpg`,
        "Guests at the Singles Ball",
      ),
      ...BALL_PHOTOS,
    ],
  },
  {
    id: "campus",
    short: "KOC",
    title: "Kharis on Campus",
    sfx: "KOC!",
    tagline: "Revival on Campus.",
    story:
      "Kharis on Campus is a fellowship for believers in university. We gather to hear the Word of God, enjoy games and fellowship, and take the gospel to our campuses.",
    bubble: "See you at 6:30pm!",
    facts: [
      { label: "For", value: "Students" },
      { label: "Together", value: "The Word, games and fellowship" },
      { label: "Find", value: "A community on campus" },
    ],
    accent: "cyan",
    splash: CAMPUS_PHOTOS[0]!,
    panels: [CAMPUS_PHOTOS[1]!, CAMPUS_PHOTOS[2]!],
    gallery: CAMPUS_PHOTOS,
  },
  {
    id: "summer-fellowships",
    short: "Summer Fellowship",
    title: "KP2 Summer Fellowships",
    sfx: "Summer together!",
    tagline: "Stay connected through summer.",
    story:
      "Summer fellowships are a chance to spend time together, grow in faith and enjoy the season as a church family.",
    bubble: "See you this summer!",
    facts: [
      { label: "Together", value: "Faith, food and fellowship" },
      { label: "Bring", value: "A friend" },
      { label: "Season", value: "Summer" },
    ],
    accent: "red",
    splash: SUMMER_PHOTOS[2]!,
    video: {
      src: publicAsset("/assets/life/summer-fellowships/summer.mp4"),
      poster: SUMMER_PHOTOS[2]!.src,
    },
    panels: [SUMMER_PHOTOS[0]!, SUMMER_PHOTOS[1]!],
    gallery: SUMMER_PHOTOS.slice(2),
  },
];

const EVENT_ORDER = [
  "bass",
  "praise-night",
  "sports-day",
  "jesus-campaign",
  "singles-seminar",
  "camp",
  "football",
  "campus",
  "summer-fellowships",
];

export const EVENT_CHAPTERS: EventChapter[] = EVENT_ORDER.map((id) => {
  const event = [...SAVED_EVENT_CHAPTERS, ...NEW_EVENT_CHAPTERS].find((item) => item.id === id);
  if (!event) throw new Error(`Missing event chapter: ${id}`);
  return event;
});

const ALL_EXTRA_ISSUES: ExtraIssue[] = [
  {
    id: "singles-ball",
    title: "Singles Seminar",
    line: "Teaching and conversations together.",
    cover: p(
      `${PICKS}/46081a409e0e1fd1/life-picks/singles-seminar/00-main-portrait.jpg`,
      "Guests at the Singles' Ball",
    ),
    gallery: [
      p(
        `${PICKS}/46081a409e0e1fd1/life-picks/singles-seminar/00-main-portrait.jpg`,
        "Guests at the Singles' Ball",
      ),
      p(
        `${PICKS}/2f8106a9bc9a96f1/life-picks/singles-seminar/02-dance.jpg`,
        "Dancing at the Singles' Ball",
      ),
      p(
        `${PICKS}/7cd6b6b166e6be55/life-picks/singles-seminar/07-selfie-table.jpg`,
        "A table selfie",
      ),
      p(
        `${PICKS}/83ee08602a84fb40/life-picks/singles-seminar/14-table-setting.jpg`,
        "The table setting",
      ),
    ],
  },
  {
    id: "bible-speak",
    title: "Let the Bible Speak",
    line: "A conference that opens the Book.",
    cover: p(
      `${PICKS}/0ba04c272f02e78b/life-picks/let-the-bible-speak-conference/05-raised-bibles-reaching.jpg`,
      "Bibles raised high at the conference",
    ),
    gallery: [
      p(
        `${PICKS}/0ba04c272f02e78b/life-picks/let-the-bible-speak-conference/05-raised-bibles-reaching.jpg`,
        "Bibles raised high",
      ),
      p(
        `${PICKS}/48c13b558056fe3d/life-picks/let-the-bible-speak-conference/01-packed-hall.jpg`,
        "A packed hall",
      ),
      p(
        `${PICKS}/013a7f8eb198cb46/life-picks/let-the-bible-speak-conference/03-preaching-open-bible.jpg`,
        "Preaching from an open Bible",
      ),
      p(
        `${PICKS}/0c8c7e0fc5cbd9ef/life-picks/let-the-bible-speak-conference/11-full-stage-worship.jpg`,
        "Worship on the main stage",
      ),
    ],
  },
  {
    id: "outreach",
    title: "Jesus Campaign",
    line: "The Gospel on our streets.",
    cover: p(
      `${PICKS}/af6114c87c7ccc08/life-picks/jesus-campaign/00-main-passionate-outreach.jpg`,
      "Sharing the Gospel on the street",
    ),
    gallery: [
      p(
        `${PICKS}/af6114c87c7ccc08/life-picks/jesus-campaign/00-main-passionate-outreach.jpg`,
        "Sharing the Gospel on the street",
      ),
      p(
        `${PICKS}/1ecc159356293775/life-picks/jesus-campaign/04-bench-conversation.jpg`,
        "A conversation on a bench",
      ),
      p(`${PICKS}/38698af4162d2e1e/life-picks/jesus-campaign/15-fist-bump.jpg`, "A fist bump"),
      p(
        `${PICKS}/913afa5a001db19d/life-picks/jesus-campaign/11-prayer-huddle.jpg`,
        "A prayer huddle",
      ),
    ],
  },
  {
    id: "baptism",
    title: "Baptism",
    line: "Buried with Him, raised to new life.",
    cover: KP2_PHOTOS.baptismJoy,
    gallery: [
      KP2_PHOTOS.baptismJoy,
      KP2_PHOTOS.baptismCelebration,
      KP2_PHOTOS.baptismCeremony,
      KP2_PHOTOS.baptismFamily,
    ],
  },
  {
    id: "fasting",
    title: "Fasting & Prayer",
    line: "Seasons of seeking God together.",
    cover: p(
      `${PICKS}/414d2eed19e87141/life-picks/fasting/06-joyful-worship-raised-hands.jpg`,
      "Joyful worship with raised hands",
    ),
    gallery: [
      p(
        `${PICKS}/414d2eed19e87141/life-picks/fasting/06-joyful-worship-raised-hands.jpg`,
        "Joyful worship",
      ),
      p(
        `${PICKS}/147b57347de9dd9c/life-picks/fasting/03-prayer-fest-crowd.jpg`,
        "A crowd at prayer",
      ),
      p(
        `${PICKS}/423f80133efadcb6/life-picks/fasting/14-group-praying-together.jpg`,
        "A group praying together",
      ),
    ],
  },
  {
    id: "innovation",
    title: "Innovation Project",
    line: "Big ideas, real mentors.",
    cover: p(
      `${PICKS}/618d492c54b5ca18/life-picks/innovation-project/00-main-pitch.jpg`,
      "A team pitching their idea",
    ),
    gallery: [
      p(
        `${PICKS}/618d492c54b5ca18/life-picks/innovation-project/00-main-pitch.jpg`,
        "A team pitching their idea",
      ),
      p(
        `${PICKS}/0e8f625d864e8e5a/life-picks/innovation-project/02-mentoring-chat.jpg`,
        "A mentoring chat",
      ),
      p(
        `${PICKS}/15b6069f2c123a2d/life-picks/innovation-project/04-card-tower.jpg`,
        "Building a card tower",
      ),
    ],
  },
  {
    id: "serve",
    title: "Departments",
    line: "There's a place on the team for you.",
    cover: KP2_PHOTOS.serviceSaxophone,
    gallery: [
      KP2_PHOTOS.serviceSaxophone,
      KP2_PHOTOS.serviceCamera,
      KP2_PHOTOS.serviceSound,
      KP2_PHOTOS.serviceChoir,
    ],
  },
  {
    id: "outreach-kp2",
    title: "Street Outreach",
    line: "KP2 taking the Good News outside.",
    cover: KP2_PHOTOS.outreachTeam,
    gallery: [
      KP2_PHOTOS.outreachTeam,
      KP2_PHOTOS.outreachConversation,
      KP2_PHOTOS.outreachSharing,
      KP2_PHOTOS.outreachStreet,
    ],
  },
];

export const EXTRA_ISSUES: ExtraIssue[] = [
  ...ALL_EXTRA_ISSUES.filter((issue) => issue.id !== "serve" && issue.id !== "bible-speak"),
  {
    id: "kp2-productions",
    title: "KP2 Productions",
    line: "Stories brought to life on stage.",
    cover: KP2_PHOTOS.bassDrama,
    gallery: [
      p(publicAsset("/assets/life/productions/15.50.47.png"), "A performer speaking on stage"),
      p(publicAsset("/assets/life/productions/15.51.01.png"), "A performer in a drama"),
      p(publicAsset("/assets/life/productions/15.51.15.png"), "A performer in a staged scene"),
      p(publicAsset("/assets/life/productions/15.51.22.png"), "Singers performing on stage"),
      p(publicAsset("/assets/life/productions/15.51.37.png"), "Performers in a drama"),
      p(publicAsset("/assets/life/productions/15.51.46.png"), "A staged barber scene"),
      p(
        publicAsset("/assets/life/productions/15.51.53.png"),
        "A performer speaking into a microphone",
      ),
    ],
  },
];

/** The contents page, the inside cover and the page counter all read from this. */
export type Chapter = { id: string; label: string; page: string };

export const CHAPTERS: Chapter[] = [
  { id: "lb-origin", label: "The origin story", page: "02" },
  { id: "lb-events", label: "Our Moments", page: "04" },
  {
    id: "lb-more",
    label: "More of what we do",
    page: String(6 + EVENT_CHAPTERS.length * 2).padStart(2, "0"),
  },
  {
    id: "lb-you",
    label: "Your chapter",
    page: String(10 + EVENT_CHAPTERS.length * 2).padStart(2, "0"),
  },
];
