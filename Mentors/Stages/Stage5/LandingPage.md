# Portfolio Project: Landing Page

## Links

| Deliverable | Link |
|---|---|
| Landing page | https://raccon.app |
| Deployed application | https://raccon.app/login (accounts, store, customization and scanning) |
| YouTube demo video | https://youtu.be/jX8ua591uK8 |
| GitHub repository | https://github.com/t8pr/Raccon |
| Landing page source code | [`frontend/raccoon/src/features/landing`](https://github.com/t8pr/Raccon/tree/Dev/frontend/raccoon/src/features/landing) |

The landing page is the home page of Raccon. Visitors can learn about the project without signing up, logging in or using the app. It is available in Arabic and English (globe button in the header) and works on laptop and phone.

**Screenshots:** [TO FILL: add laptop and phone screenshots to `screenshots/` and list them here]

---

## Table of contents
- [0. Intro section](#0-intro-section)
- [1. Feature section](#1-feature-section)
- [2. About section](#2-about-section)
- [3. Other sections](#3-other-sections)
- [4. Technical details](#4-technical-details)
- [5. Authors](#5-authors)

---

## 0. Intro section

| Requirement | On our landing page |
|---|---|
| A large cover image | Full-width hero with the Raccon logo, the Raccon characters and NFC pieces |
| The name of the project | **Raccon** (logo in the header and hero) |
| A one-line phrase or description | **"Turn any place into a real adventure"**, with the description: *"Raccon lets you transform any physical space into a customized interactive experience; place smart NFC tags anywhere so visitors can tap their phones to explore, solve challenges, and track progress in real time."* |
| Navigation to each section (at least 2) | Header links to 5 sections: **Your journey with Raccon**, **Features**, **Packs**, **Team** and **FAQ**. On phones they are in a side menu. |
| A labeled button to the deployed app | **"Log in"** in the header opens the app (or **"My account"** when already signed in). **"Order your pack"** in the hero and header jumps to the Packs section. |

---

## 1. Feature section

The **Features** section ("Everything that makes the game fun") highlights 3 key features. Each one has an interactive visual, a name and a description.

| Feature | Visual | Description |
|---|---|---|
| **Traps** | An animated phone screen showing the real scan result for each trap, with tabs to switch between them | Freeze, Boom and Choose: surprises that shake up the ranking in open hunts. Freeze stops a player for a few seconds, Boom takes a point, and Choose lets a player plant a trap for someone else. |
| **Raccon characters** | The four characters (Mantu, Dehem, Sakhr and Ghamda), which visitors can pick | Every player picks a character that shows next to them on the leaderboard. |
| **Live leaderboard** | A demo leaderboard where visitors can try a "+1 scan" and watch the ranking change | Points and ranks update with every scan. |

The page also shows the product in action:
- **"Scan the piece… and start the adventure":** what happens when a player taps an NFC piece (no app needed, live points and ranking).
- **"From the box to the leaderboard":** the five steps Buy, Claim, Customize, Play and Compete.
- **Sequential and Open Hunt:** the two ways to play.

---

## 2. About section

The **Story** and **Team** sections make up the About part of the page.

| Requirement | On our landing page |
|---|---|
| What inspired the project (personal story) | **"From a Sketch on a Whiteboard to a Complete Platform":** *"Before Raccon became an idea, four students were brought together by passion and the desire to build something different. It all started with brainstorming and sharing ideas. Over three months of planning, designing, and coding, we turned our initial sketches on a whiteboard into a fully developed platform. Today, we're excited to share the first version of Raccon, our graduation project at Tuwaiq Academy's Holberton School Bootcamp."* |
| Timeline and Holberton School mention | Three months, from idea to platform; graduation project at Tuwaiq Academy's Holberton School Bootcamp |
| Each team member's LinkedIn, GitHub and Twitter | The **"Meet the Raccon team"** section shows each member with their role, character, LinkedIn and GitHub. [TO FILL: personal Twitter/X links, or note that the team uses the Raccon X account: https://x.com/racconhq] |
| A link to the GitHub repository | **"GitHub repo"** button in the Story section: https://github.com/t8pr/Raccon |
| Link to the app and the demo | **"Try Raccon: raccon.app"** and **"Watch the project demo"** buttons in the Story section [TO FILL: add the demo video link to `LINKS.demo` in `landingContent.js`] |

**Team**

| Member | Role | LinkedIn | GitHub |
|---|---|---|---|
| Osama Alhamdan | Tech lead, Full-stack | [osama-alhamdan](https://www.linkedin.com/in/osama-alhamdan/) | [t8pr](https://github.com/t8pr) |
| Abdulrahman Alsalhi | Frontend lead, Solution Architect | [abdulrhman-alsalhi](https://www.linkedin.com/in/abdulrhman-alsalhi-05a863237/) | [ARAlsalhi](https://github.com/ARAlsalhi) |
| Eman Hamdan | UX & business, Frontend | [eman-hamdan](https://www.linkedin.com/in/eman-hamdan) | [iEmanHamdan](https://github.com/iEmanHamdan) |
| Ghaida Alsabti | QA, Backend | [ghaida-alsabti](https://www.linkedin.com/in/ghaida-alsabti-8283b9279/) | [Ghaaidda](https://github.com/Ghaaidda) |

---

## 3. Other sections

| Section | Content |
|---|---|
| Packs | The NFC packs for sale (6 to 21 pieces) with buy buttons that check out through Ramz, plus a contact link for bulk orders |
| For every gathering | Use cases: company events, get-togethers, cafés, universities and parties |
| FAQ | Common questions about packs, playing and setup |
| Final call to action | "Ready to create your first experience?" with "Order your pack" and "Contact us" |
| Footer | Links, contact email and Raccon social accounts (LinkedIn, X and TikTok) |

---

## 4. Technical details

| | |
|---|---|
| Built with | React (part of the Raccon frontend), plain CSS per component |
| Hosting | Cloudflare Pages, same deployment as the app (https://raccon.app) |
| Languages | Arabic (right to left) and English, switched from the header |
| Responsive | Laptop (1440 px) and phone (390 px) layouts, with a side menu on phones |
| Accessibility | Section navigation, labelled buttons and links, reduced-motion support |
| Tests | `features/landing/__tests__/LandingPage.int.test.jsx` |

---

## 5. Authors

* **Eman Hamdan** - [iEmanHamdan](https://github.com/iEmanHamdan)
* **Ghaida Alsabti** - [Ghaaidda](https://github.com/Ghaaidda)
* **Abdulrahman Alsalhi** - [ARAlsalhi](https://github.com/ARAlsalhi)
* **Osama Alhamdan** - [t8pr](https://github.com/t8pr)
