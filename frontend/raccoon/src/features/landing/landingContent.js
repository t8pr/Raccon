export const SECTION_IDS = {
  top: "top",
  inAction: "in-action",
  how: "how",
  modes: "modes",
  forWho: "for-who",
  packs: "packs",
  story: "story",
  team: "team",
  faq: "faq",
};

export const NAV_LINKS = [
  { id: SECTION_IDS.how, key: "how" },
  { id: SECTION_IDS.forWho, key: "forWho" },
  { id: SECTION_IDS.packs, key: "packs" },
  { id: SECTION_IDS.team, key: "team" },
  { id: SECTION_IDS.faq, key: "faq" },
];

export const SHOW_CHARACTERS = true;

export const LINKS = {
  site: "https://raccon.app",
  repo: "https://github.com/t8pr/Raccon",
  demo: "",
  contact: "mailto:info@raccon.app",
  terms: "",
  shipping: "",
};

export const SOCIALS = [
  { key: "linkedin", label: "LinkedIn", url: "https://www.linkedin.com/company/racconhq" },
  { key: "x", label: "X", url: "https://x.com/racconhq" },
  { key: "tiktok", label: "TikTok", url: "https://www.tiktok.com/@racconhq" },
];

export const TEAM = [
  { key: "osama", character: "sakhr", avatarId: 4, linkedin: "https://www.linkedin.com/in/osama-alhamdan/", github: "https://github.com/t8pr" },
  { key: "abdulrahman", character: "dehem", avatarId: 1, linkedin: "https://www.linkedin.com/in/abdulrhman-alsalhi-05a863237/", github: "https://github.com/ARAlsalhi" },
  { key: "eman", character: "mento", avatarId: 3, linkedin: "https://www.linkedin.com/in/eman-hamdan", github: "https://github.com/iEmanHamdan" },
  { key: "ghaida", character: "ghamda", avatarId: 2, linkedin: "https://www.linkedin.com/in/ghaida-alsabti-8283b9279/", github: "https://github.com/Ghaaidda" },
];

export const DEMO_LEADERBOARD = [
  { rank: 1, avatarId: 3, nameKey: "mento", points: 11 },
  { rank: 2, avatarId: 1, nameKey: "dehem", points: 10, isYou: true },
  { rank: 3, avatarId: 4, nameKey: "sakhr", points: 9 },
  { rank: 4, avatarId: 2, nameKey: "ghamda", points: 7 },
];
