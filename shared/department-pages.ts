/**
 * The five serving departments, and the photograph each one shows.
 *
 * Shared because Content Studio seeds its Departments slots from this list:
 * one slot per department, keyed on slug, so an editor can change the
 * Evangelism photograph without touching Music's.
 *
 * There were two surfaces until /departments/<slug> went: the cards here and
 * a hero on a per-department page that nothing had linked to since 19
 * November. The cards are the whole of it now.
 *
 * Adding a department is adding an entry here. The Studio slot appears with
 * it, carrying whatever photograph is set below as its default.
 */
export const DEPARTMENT_PAGES = [
  {
    slug: "evangelism",
    title: "Evangelism",
    image:
      "https://images.kharis.org/site-images/main/d717c95a5811ee19/about-mission-outreach-3200.jpg",
    body: "Share the good news, welcome conversations, and help people discover a home in the church.",
  },
  {
    slug: "music",
    title: "Music",
    image: "https://images.kharis.org/site-images/main/be6de89889053ab8/department-music.jpg",
    body: "Use your musical gifts to lead the church in worship and praise.",
  },
  {
    slug: "live-visuals",
    title: "Live Visuals",
    image: "https://images.kharis.org/site-images/main/0745f8eb88f5a0e9/department-easyworship.jpg",
    body: "Prepare lyrics and visuals that help everyone follow and engage in worship.",
  },
  {
    slug: "sound",
    title: "Sound",
    image: "https://images.kharis.org/site-images/main/a838d2faa54e936a/department-sound.jpg",
    body: "Mix and manage live sound so every voice and instrument can be heard clearly.",
  },
  {
    slug: "welcome-team",
    title: "Welcome Team",
    image: "https://images.kharis.org/site-images/main/f71bb0c6a3168006/department-welcome.jpg",
    body: "Help people feel seen and at home from the moment they arrive.",
  },
] as const;
