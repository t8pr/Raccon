# Stage 5: Project Closure

## Table of contents
- [1. Project overview](#1-project-overview)
- [2. Results summary](#2-results-summary)
  - [2.1 MVP delivered](#21-mvp-delivered)
  - [2.2 Results against the Project Charter](#22-results-against-the-project-charter)
  - [2.3 Pilot event results](#23-pilot-event-results)
  - [2.4 Delivery metrics](#24-delivery-metrics)
  - [2.5 Work after the MVP](#25-work-after-the-mvp)
- [3. Lessons learned](#3-lessons-learned)
  - [3.1 What went well](#31-what-went-well)
  - [3.2 Challenges and how we handled them](#32-challenges-and-how-we-handled-them)
  - [3.3 What we will do differently](#33-what-we-will-do-differently)
- [4. Team retrospective highlights](#4-team-retrospective-highlights)
- [5. Presentation](#5-presentation)
- [6. Future recommendations](#6-future-recommendations)
- [7. Deliverables](#7-deliverables)
- [8. Authors](#8-authors)

---

## 1. Project overview

**Raccon** is a web platform for interactive NFC experiences. Owners buy a pack of NFC tags, claim it to their account and customize what each tag shows (hints, images and traps). Players scan the tags with their phones, with no app to install, and play in one of two modes:

- **Sequential:** tags must be scanned in a set order.
- **Open Hunt:** tags can be found in any order, with clues, traps (Freeze, Boom and Choose) and a live leaderboard.

**Team EAGO**

| Member | Role |
|---|---|
| Eman Hamdan | User Experience and Business Lead, Frontend |
| Abdulrahman Alsalhi | Frontend Lead, Solution Architect |
| Ghaida Alsabti | Quality Assurance Lead, Backend |
| Osama Alhamdan | Technical Lead, Full-stack |

**Project lifecycle**

| Stage | Dates | Outcome |
|---|---|---|
| 1. Team formation and idea | 13 Sep to 19 Sep 2026 | Team formed; NFC experience platform chosen |
| 2. Project Charter | 20 Sep to 26 Sep 2026 | Objectives, scope (MoSCoW), risks and roadmap |
| 3. Technical documentation | 27 Sep to 10 Oct 2026 | User stories, architecture, database, API and diagrams |
| 4. MVP development | 3 Oct to 21 Nov 2026 | One setup sprint and four development sprints; MVP deployed at https://raccon.app |
| 5. Project closure | 22 Nov to 5 Dec 2026 | This report, the presentation and the live demo |

---

## 2. Results summary

### 2.1 MVP delivered

The MVP is live at **https://raccon.app** (frontend on Cloudflare Pages, backend API on Render).

| Area | What works in the MVP |
|---|---|
| Accounts | Register, log in and log out, Google sign-in, forgot and reset password, profile editing and account deletion |
| Store and claim | Store with pack details, checkout through Ramz, claim link that adds a bought pack to the owner's account |
| Customization | Sequential and Open Hunt setup, hint text and images per tag, Freeze, Boom and Choose traps, up to three edits per pack after setup |
| Playing | Scanning hashed NFC tags from the phone browser, scan results for both modes, trap screens |
| Leaderboard | Real-time leaderboard for Open Hunt (server-sent events) |
| AI | Generate clues in Arabic or English based on the event theme, audience, difficulty and optional hiding spots. |
| Admin | Pack generation, pack preparation, claim-link export, rebuild codes and user management |
| Quality | Backend and frontend test suites, CI on every pull request, Discord merge notifications |

### 2.2 Results against the Project Charter

| Charter item | Target | Result | Status |
|---|---|---|---|
| Must-have features | Authentication, packs, dashboard, both experience modes, password reset, smart links, profile, tag and pack deactivation | All delivered | Met |
| Should-have features | Leaderboard, hashed links, editing after setup | All delivered, plus Google sign-in | Met |
| Could-have features | Animations, congratulation screen, history and notifications | Animations and loading states delivered; history and notifications moved to after the MVP | Partly met |
| Beta launch | Both modes live by 20 Nov 2026 | MVP complete and deployed on 21 Nov 2026 | Met (one day after target) |
| Pilot event | 25+ participants, 70%+ Sequential completion, 3+ Open Hunt teams, 4/5 satisfaction | 40 participants, 30% completion; Open Hunt and satisfaction not measured (see [2.3](#23-pilot-event-results)) | Partly met |
| Customer adoption | 25 paying customers and 125 players by 31 Jan 2027 | So far 59 registered users and 48 player participations; paying customers: 0 | In progress |

### 2.3 Pilot event results

The pilot experience **"Beta Raccon"** ran in **Sequential mode with 4 tags**, starting on 24 Nov 2026. Most players took part on **25 Nov (20 players)**, with smaller groups up to 4 Dec. Data comes from the Raccon admin analytics page.

| Metric | Charter target | Result | Status |
|---|---|---|---|
| Participants | 25+ | **40** | Met |
| Sequential completion rate | 70%+ | **30%** (12 of 40 reached the last tag) | Not met |
| Average progress per player | | 59.4% | |
| Tags scanned | | 95 (2.38 per player on average) | |
| Tags configured | 10+ per mode | 4 (Sequential only) | Not met |
| Open Hunt teams | 3+ | Not run in the pilot | Not measured |
| Satisfaction score | 4/5+ | No survey was collected | Not measured |

**Where players stopped**

| Tag | Players who reached it | Lost since the previous tag |
|---|---|---|
| 01 | 40 | |
| 02 | 25 | 15 (37.5%, the biggest drop) |
| 03 | 18 | 7 |
| 04 | 12 | 6 |

**What this tells us:** reaching players worked: 40 people joined, above the 25 target. Keeping them was harder: more than a third stopped right after the first tag. The most likely reasons are that the first hint was hard to follow, or players did not know they had to look for the next tag. Improving the first step (clearer first hint and a "find the next tag" message) is the main fix for the next event.

**Platform totals (all experiences, since launch)**

| Metric | Result |
|---|---|
| Registered users | 59 |
| Experiences created | 17 (2 active, 6 paused, 9 drafts) |
| Total participations | 48 |
| Overall completion rate | 27.1% |
| Experience edits used | 11 |
| Edit top-ups | 2 |

### 2.4 Delivery metrics

From the Stage 4 tracking, at the end of development (21 Nov 2026):

| Metric | Result |
|---|---|
| User stories merged | 20 (3 in Sprint 2, 7 in Sprint 3, 10 in Sprint 4) |
| Checklist tasks completed | 129 of 152 (85%) |
| Pull requests merged into `Dev` | 45 |
| Releases to `main` | 3 |
| Bugs fixed | 14 of 17 (82%); the 3 open bugs are minor and do not block the user journey |
| Backend tests | 23 passing (unit and route tests) |
| Frontend tests | 595 tests in 57 files (591 passing, 4 expected failures that track known bugs) |

### 2.5 Work after the MVP

After 21 Nov 2026 the team kept improving the product:

- **New landing page** with the product story, how it works, packs, team and FAQ, responsive on laptop and phone.
- **Redesigned authentication** with an email-first flow: an existing email goes to the password step and a new email goes straight to sign-up, with Google sign-in and a step for Google users to add their phone number.
- **Customization updates**, including a scan preview dialog for owners.
- **Text and language review** across the Arabic interface.
- **AI clue generation** in Arabic or English based on the hunt theme, audience, difficulty and optional hiding spots. Owners can follow generation progress, review and edit the clues in the tag editor, and rate the generated set.
- **Expanded CI checks** that run both frontend and backend tests on every pull request. CI also reminds developers to review and update the relevant tests when a pull request changes application code without changing any tests.
---

## 3. Lessons learned

### 3.1 What went well

- **A clear MVP scope.** MoSCoW prioritization in Stage 2 kept the team focused: every Must and Should feature was delivered.
- **A stable data model early.** Designing the pack, tag and event tables in Sprint 1 gave every later story a solid base.
- **The N-tier backend refactor** (router, service, repository) made new features faster to add and easier to test.
- **Automated testing and CI.** Test suites on both sides and CI on every pull request caught problems before they reached `Dev`.
- **Daily stand-ups and Trello.** Short daily updates and a clear card workflow (backlog, in dev, code review, UAT, done, merged) kept everyone aware of progress and blockers.
- **Pair sessions** helped the team move faster on hard tasks such as package updates and the leaderboard.

### 3.2 Challenges and how we handled them

| Challenge | How we handled it |
|---|---|
| One early pull request combined six user stories and was hard to review | We moved to one branch per user story |
| A release to `main` was opened before `Dev` was ready | Releases now happen only after the team checks `Dev` together |
| Feature branches were merged into each other instead of `Dev` | Every branch now starts from the latest `Dev` and targets `Dev` |
| Designs changed while development had started | Designs are finalized and handed off in Figma before coding |
| Few pull requests had a reviewer assigned | Every pull request now gets a reviewer |
| New technologies for some members (FastAPI, NFC, SSE) | Knowledge-transfer sessions and pair programming |
| Reaching a decision when team members had different preferences | We discussed the options, held a team vote and went with the option supported by the majority |

### 3.3 What we will do differently

- **Plan the pilot earlier** and book the partner event before development ends, so there is time to act on feedback.
- **Run the full pilot plan:** include an Open Hunt session and collect a satisfaction survey, so every Charter metric can be measured.
- **Design the first step carefully:** 37.5% of pilot players stopped after the first tag, so the first hint and the "what to do next" message matter most.
- **Lock designs before each sprint** to avoid rework.
- **Keep pull requests small** and always assign a reviewer.
- **Add tests with each feature,** not at the end of the project.
- **Check the shared development environment early,** for example the Node version in Docker, so local and CI results match.

---

## 4. Team retrospective highlights

The team held a retrospective at the end of every sprint (details in [Stage 4, section 3.2](../Stage4/README.md#32-retrospectives)) and a final retrospective for the whole project.

| Sprint | What worked well | Main challenge | Change made |
|---|---|---|---|
| Sprint 1 | The data model was ready early | One pull request held six user stories | One branch per user story |
| Sprint 2 | First release reached `main`; N-tier refactor | A release was opened before `Dev` was ready | Release only after the team checks `Dev` |
| Sprint 3 | Busiest sprint (15 pull requests); CI on every pull request | Feature branches merged into each other | Branch from and target `Dev` |
| Sprint 4 | Test suites added; pair sessions | Missing reviewers, wrong base branch, CRLF diffs, changing designs | Reviewer on every PR, base branch check, LF, Figma hand-off |

**Final retrospective**

| | Highlights |
|---|---|
| Keep | Daily team stand-up meetings, which sustained alignment and visibility of progress. Team voting for decision-making, which promoted transparency and shared ownership. |
| Improve | Adherence to the GitHub branching strategy, to ensure a consistent and traceable version history. Code review practices, with greater frequency and rigor to improve code quality and knowledge sharing. |
| Start | Adopting more advanced project management tools, to enhance task tracking, forecasting, and accountability. |

---

## 5. Presentation

**Slide deck:**

Presentation structure:

1. **Introduction:** Team EAGO and the Raccon idea
2. **Project process:** highlights from ideation, the Project Charter, technical documentation and development
3. **Technical showcase:** architecture (React, FastAPI, PostgreSQL, Redis), main APIs and design decisions
4. **Live demo:** buy and claim a pack, customize it in Open Hunt mode, scan tags, trigger a trap and watch the leaderboard update
5. **Results:** delivered features, metrics and pilot results compared with the Charter goals
6. **Lessons learned:** what went well and what we would improve
7. **Conclusion:** next steps for Raccon


---

## 6. Future recommendations

- **Raise the completion rate** from 30% toward the 70% target: clearer first hints, a "find the next tag" message after each scan, and testing the hint flow with a few players before an event.
- **Run an Open Hunt pilot** with at least 3 teams, and add a short in-app feedback question at the end of each experience.
- **Turn drafts into live experiences:** 9 of the 17 experiences are still drafts, so guide owners to finish setup (reminders or a ready-made template).
- **Reach the adoption goal:** run the marketing plan and more events to reach 25 paying customers and 125 players.
- **Ready-to-play kits** sold with a pre-made experience that owners can still customize.
- **Loyalty program** built on the leaderboard (points and rankings across experiences).
- **Experience history, favorites and notifications** (Could-have items moved after the MVP).
- **Security hardening,** for example rate limiting on public authentication endpoints.
- **Close the open bugs** K-01 to K-03 from Stage 4.

---

## 7. Deliverables

| Deliverable | Link |
|---|---|
| Final report | This document |
| Presentation slide deck | https://www.figma.com/deck/Dm8xF5vsRmbGlIDKVRtWQl |
| Live product | https://raccon.app |
| Landing page | [Stage 5 landing page](LandingPage.md) |
| Source repository | https://github.com/t8pr/Raccon |
| Stage 4 (MVP development) | [Stage 4 README](../Stage4/README.md) |
| Task board | https://trello.com/b/DQxxyR2i/raccon |

---

## 8. Authors

* **Eman Hamdan** - [iEmanHamdan](https://github.com/iEmanHamdan)
* **Ghaida Alsabti** - [Ghaaidda](https://github.com/Ghaaidda)
* **Abdulrahman Alsalhi** - [ARAlsalhi](https://github.com/ARAlsalhi)
* **Osama Alhamdan** - [t8pr](https://github.com/t8pr)
