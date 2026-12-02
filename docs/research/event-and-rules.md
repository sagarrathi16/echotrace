# Event Intelligence & Official Rules: Kiroween 2026

> **Access Date:** `2026-11-25`
> **Verification Method:** Web search over official Devpost (`kiroween2026.devpost.com`, `kiroween2026.devpost.com/rules`, `kiroween.devpost.com`) and Kiro (`kiro.dev`) sources. *(Note: Direct HTTP fetches to `*.devpost.com` returned `HTTP 403 Forbidden` to automated clients, so exact clause details were retrieved via indexed search snippets of the official pages; any unverified sub-details are explicitly flagged in Section 6.)*
> **Evidence Labels:** Every non-trivial claim is tagged **`[FACT]`**, **`[INFERENCE]`**, or **`[ASSUMPTION]`**.

---

## 1. Executive Snapshot

| Attribute | Verified Value | Label & Source |
| :--- | :--- | :--- |
| **Official Event Name** | **Kiroween 2026** (annual Halloween-themed global online hackathon) | `[FACT]` ([kiroween2026.devpost.com](https://kiroween2026.devpost.com/), accessed `2026-11-25`) |
| **Edition / Year** | **2026** (2nd annual edition; inaugural edition was Kiroween 2025) | `[FACT]` ([kiroween2026.devpost.com](https://kiroween2026.devpost.com/), [kiro.dev/blog](https://kiro.dev/blog/), accessed `2026-11-25`) |
| **Sponsor** | **Amazon Web Services (AWS)**, 2121 7th Ave, Seattle, WA 98121, USA | `[FACT]` ([kiroween2026.devpost.com/rules](https://kiroween2026.devpost.com/rules), §2, accessed `2026-11-25`) |
| **Administrator** | **Devpost, Inc.** ("Devpost"), 250 Broadway, Floor 24, New York, NY 10007 | `[FACT]` ([kiroween2026.devpost.com/rules](https://kiroween2026.devpost.com/rules), §2, accessed `2026-11-25`) |
| **Format & Region** | Global online hackathon (subject to 15 territorial exclusions; **India is eligible**) | `[FACT]` ([kiroween2026.devpost.com/rules](https://kiroween2026.devpost.com/rules), §3, accessed `2026-11-25`) |
| **Submission Window** | **Oct 30, 2026 (9:00 AM PDT) – Dec 4, 2026 (2:00 PM PST)** | `[FACT]` ([kiroween2026.devpost.com](https://kiroween2026.devpost.com/), accessed `2026-11-25`) |
| **IST Submission Deadline** | **Saturday, Dec 5, 2026, at 3:30 AM IST** (strict; zero extensions) | `[INFERENCE]` (UTC-8 to UTC+5:30 conversion of Dec 4, 2:00 PM PST; accessed `2026-11-25`) |
| **Total Cash Prize Pool** | **$100,000 USD** (+ non-cash Kiro credits & Pro+/Pro Max subscriptions) | `[FACT]` ([kiroween2026.devpost.com](https://kiroween2026.devpost.com/), accessed `2026-11-25`) |
| **Team Size** | **1–3 participants** per Team, Individual, or registered Organization | `[FACT]` ([kiroween2026.devpost.com/rules](https://kiroween2026.devpost.com/rules), §3, accessed `2026-11-25`) |
| **Core Sponsor Requirement** | Built using **Kiro** tools with **`/.kiro` directory committed at repo root** (NOT in `.gitignore`), public repo + **OSI-approved license**, live working URL, and **<= 3 min demo video** | `[FACT]` ([kiroween2026.devpost.com](https://kiroween2026.devpost.com/), accessed `2026-11-25`) |
| **Remaining Runway** | **~9.7 days** from current date (`2026-11-25 10:00 IST`) to deadline (`2026-12-05 03:30 IST`) | `[INFERENCE]` (calendar delta from `2026-11-25`; accessed `2026-11-25`) |

---

## 2. Official Timeline (PT & IST)

> **Timezone Note:** US Daylight Saving Time ended on Sunday, Nov 1, 2026. Dates before Nov 1 are **PDT (`UTC-7`)**; dates from Nov 1 onward are **PST (`UTC-8`)**. IST is `UTC+5:30`.

| Milestone | Official Time (Pacific Time) | Equivalent Time (IST) | Status / Notes | Label & Source |
| :--- | :--- | :--- | :--- | :--- |
| **Registration Opens** | Oct 13, 2026, 8:30 AM PDT | Oct 13, 2026, 9:00 PM IST | Open through submission close | `[FACT]` ([kiroween2026.devpost.com](https://kiroween2026.devpost.com/), `2026-11-25`) |
| **Submission Period Opens** | Oct 30, 2026, 9:00 AM PDT | Oct 30, 2026, 9:30 PM IST | Earliest date new project work may begin | `[FACT]` ([kiroween2026.devpost.com](https://kiroween2026.devpost.com/), `2026-11-25`) |
| **Kiro Credit Request Deadline** | **Tue Dec 1, 2026, 12:00 PM PST** | **Wed Dec 2, 2026, 1:30 AM IST** | Cutoff for Credit Request Form (4,000 credits) | `[FACT]` ([kiroween2026.devpost.com/rules](https://kiroween2026.devpost.com/rules), `2026-11-25`) |
| **Registration & Submission Close** | **Fri Dec 4, 2026, 2:00 PM PST** | **Sat Dec 5, 2026, 3:30 AM IST** | **Hard cutoff; no extensions or late entries.** Unredeemed credit codes expire by Dec 4. | `[FACT]` ([kiroween2026.devpost.com](https://kiroween2026.devpost.com/), `2026-11-25`) |
| **Judging Period** | Dec 16, 2026 – Jan 29, 2027 | Dec 16, 2026 – Jan 29/30, 2027 | Live URL / test build must remain up free of charge through end of Judging Period | `[FACT]` ([kiroween2026.devpost.com](https://kiroween2026.devpost.com/), §4, `2026-11-25`) |
| **Redeemed Kiro Credits Expire** | Thu Dec 31, 2026, 11:59 PM PST | Fri Jan 1, 2027, 1:29 PM IST | Expiration of hackathon-issued Kiro credits | `[FACT]` ([kiroween2026.devpost.com/rules](https://kiroween2026.devpost.com/rules), `2026-11-25`) |
| **Winners Announced** | On or around Feb 3, 2027 | On or around Feb 3/4, 2027 | Exact announcement hour unpublished | `[FACT]` ([kiroween2026.devpost.com](https://kiroween2026.devpost.com/), `2026-11-25`) |

---

## 3. Track & Prize Matrix (`$100,000` Total Cash + Non-Cash Perks)

### 3.1 Overall & Main Category Tracks

> **Prize Stacking Rule `[FACT]`:** *"An eligible Project can win one (1) Overall Prize OR 1 Category Prize AND any number of Bonus Prizes."* ([kiroween2026.devpost.com/rules](https://kiroween2026.devpost.com/rules), §8, accessed `2026-11-25`)

| Tier / Track Name | Cash Prize | Winners | Official Track Description & Specific Requirements | Label & Source |
| :--- | :--- | :--- | :--- | :--- |
| **Overall 1st Place** | **$30,000** | 1 | Highest-scoring eligible submission across all categories | `[FACT]` ([kiroween2026.devpost.com](https://kiroween2026.devpost.com/), `2026-11-25`) |
| **Overall 2nd Place** | **$20,000** | 1 | Second-highest-scoring eligible submission across all categories | `[FACT]` ([kiroween2026.devpost.com](https://kiroween2026.devpost.com/), `2026-11-25`) |
| **Overall 3rd Place** | **$10,000** | 1 | Third-highest-scoring eligible submission across all categories | `[FACT]` ([kiroween2026.devpost.com](https://kiroween2026.devpost.com/), `2026-11-25`) |
| **Best Resurrection** | **$5,000** | 1 | Bring dead/obsolete technology back to life; reimagine obsolete tech with today's innovations or to solve tomorrow's problems | `[FACT]` ([kiroween2026.devpost.com](https://kiroween2026.devpost.com/), `2026-11-25`) |
| **Best Frankenstein** | **$5,000** | 1 | Stitch together a chimera of seemingly incompatible technologies into one unexpectedly powerful app | `[FACT]` ([kiroween2026.devpost.com](https://kiroween2026.devpost.com/), `2026-11-25`) |
| **Best Skeleton Crew** | **$5,000** | 1 | Build a lean, clear, flexible skeleton code template **and prove its versatility with two distinct applications built from that foundation** | `[FACT]` ([kiroween2026.devpost.com](https://kiroween2026.devpost.com/), `2026-11-25`) |
| **Best Costume Contest** | **$5,000** | 1 | Build any app featuring a haunting, polished, unforgettable UI with spooky design elements that enhance functionality | `[FACT]` ([kiroween2026.devpost.com](https://kiroween2026.devpost.com/), `2026-11-25`) |

### 3.2 Bonus & Special Prizes (Stackable)

| Bonus Prize | Reward | Winners | Eligibility & Evaluation Criteria | Label & Source |
| :--- | :--- | :--- | :--- | :--- |
| **Best Startup Project** | **$10,000** | 1 | Highest-scoring eligible submission with founder verification (LinkedIn profile + startup website required on Devpost form) | `[FACT]` ([kiroween2026.devpost.com](https://kiroween2026.devpost.com/), `2026-11-25`) |
| **Best Student Project** *(per category)* | **$1,500** + 1-yr Kiro Pro Max | 4 (1/cat) | Highest-scoring student team in each of the 4 categories. **All** team members must be enrolled students; submit LinkedIn, student email, year/degree, school name | `[FACT]` ([kiroween2026.devpost.com](https://kiroween2026.devpost.com/), `2026-11-25`) |
| **Best Ghost of Kiroween Past** | **$2,000** | 1 | Highest-scoring eligible submission verified by Devpost to have participated in **Kiroween 2025** *(project itself must still be brand new for 2026)* | `[FACT]` ([kiroween2026.devpost.com](https://kiroween2026.devpost.com/), `2026-11-25`) |
| **Best Kiro Crew App** | **$1,000** | 1 | Evaluated directly by the Kiro team from the **top 50** eligible submissions containing a public GitHub repo for a **Kiro Crew** app (`app.json`, `agents/*.json`, domain skills, or MCP); judged on value/usefulness & technical innovation | `[FACT]` ([kiroween2026.devpost.com](https://kiroween2026.devpost.com/), `2026-11-25`) |
| **Best Demo Bonus** | **$1,000** | 1 | Top-scoring submission on the **Presentation** criterion that also places in the **top 10%** of overall eligible scores | `[FACT]` ([kiroween2026.devpost.com](https://kiroween2026.devpost.com/), `2026-11-25`) |
| **Blog Post Bonus Prizes** | **2,000 Kiro credits** *(not cash/sub)* | 100 | Top 100 highest-scoring eligible submissions that publish a public blog post on a third-party platform during the submission window, explicitly mentioning **Kiroween Hackathon 2026**, and include the URL on Devpost | `[FACT]` ([kiroween2026.devpost.com](https://kiroween2026.devpost.com/), `2026-11-25`) |
| **Social Blitz Bonus Prizes** | **3-month Kiro Pro+ subscription** | 5 | Selected by Kiro team from public posts on X, LinkedIn, Instagram, or TikTok made during the submission window that **start with `#KiroweenHackathon26` as the very first text**, share favorite Kiro feature & impact, and include URL on Devpost | `[FACT]` ([kiroween2026.devpost.com](https://kiroween2026.devpost.com/), `2026-11-25`) |

> **Cash Pool Audit `[FACT]`:** `$30,000 + $20,000 + $10,000 + (4 × $5,000) + $10,000 + (4 × $1,500) + $2,000 + $1,000 + $1,000 = $100,000 USD` exact match across 15 cash prizes (plus 105 non-cash bonus awards = 120 total awards if distinct, though Bonus prizes may stack).

---

## 4. 2025 vs. 2026 Edition Conflicts & Official Resolution

Because `intake.yaml` listed `https://kiroween.devpost.com/` and many blog/community search results still surface the inaugural 2025 edition, the following discrepancies were explicitly checked and resolved using **`kiroween2026.devpost.com`** as the binding 2026 authority:

| Topic | Kiroween 2025 (`kiroween.devpost.com` / Oct 31, 2025 Blog) | Kiroween 2026 (`kiroween2026.devpost.com` / Official Rules) | Authoritative Resolution for 2026 |
| :--- | :--- | :--- | :--- |
| **Canonical Devpost URL** | `https://kiroween.devpost.com/` | `https://kiroween2026.devpost.com/` *(note: Rules §4 text still mentions `kiroween.devpost.com` in its generic registration sentence)* | `[FACT]` **Use `https://kiroween2026.devpost.com/`** as the active 2026 submission & rules portal; treat `kiroween.devpost.com` results dated Oct–Dec 2025 as historical archive. |
| **Submission Dates** | Oct 31, 2025 – Dec 5, 2025 | **Oct 30, 2026 (9:00 AM PDT) – Dec 4, 2026 (2:00 PM PST)** | `[FACT]` **Dec 4, 2026, 2:00 PM PST (`Dec 5, 3:30 AM IST`)** is binding. |
| **Kiro Free Credit Benefit** | Supplemental usage *"equivalent to the Kiro Pro+ tier"* via registration email | **One-time allotment of 4,000 Kiro credits** via Credit Request Form (requires Kiro user ID or AWS account ID); request by **Dec 1, 2026 12:00 PM PT**, redeem by **Dec 4, 2026**, expires **Dec 31, 2026 11:59 PM PT** | `[FACT]` **4,000-credit Credit Request Form** governs 2026. *(Context: Kiro Pro+ is 2,000 credits/mo, Pro Max is 5,000 credits/mo; so 4,000 credits is a substantial one-time hackathon grant.)* |
| **Bonus Cash Prizes** | 12 prizes / 66 winners; included **Bonus: Most Creative ($2,500)** | 15 cash prizes totaling $100k; replaced "Most Creative" with **Best Kiro Crew App ($1,000)**, **Best Ghost of Kiroween Past ($2,000)**, **Best Demo Bonus ($1,000)**, and per-category **Best Student Project ($1,500 × 4 + Pro Max)** | `[FACT]` **2026 bonus structure** applies. Do NOT target the retired $2,500 "Most Creative" prize; target **Best Kiro Crew App**, **Best Demo Bonus**, **Best Startup** (if eligible), **Blog**, and **Social Blitz**. |
| **Kiro Platform Capabilities** | Vibe coding, specs, agent hooks, steering, MCP | Adds **Kiro Crew** (`app.json`, `agents/*.json`, domain skills) alongside specs, steering, hooks, and MCP | `[FACT]` **Kiro Crew** is a first-class 2026 differentiator with its own dedicated $1,000 bonus prize. |

---

## 5. Hard Compliance & Disqualification Checklist

Every item below must pass before submission; failure on repository, originality, or eligibility rules can disqualify an entry:

### A. Eligibility & Team Rules
- [ ] **Age & Legal Entity:** Individual is at least the age of majority in jurisdiction of residence; Teams have **1 to 3 members**; Organizations must exist/be incorporated at entry time. Teams/Orgs must designate one authorized **Representative**. (`[FACT]`, §3)
- [ ] **Geographic Exclusions:** Entrants must **NOT** reside in: **Argentina, Belarus, Brazil, Crimea, Cuba, Donetsk People's Republic, Iran, Italy, North Korea (DPRK), Luhansk People's Republic, Philippines, Quebec, Russia, Syria, or United Arab Emirates**. *(India is eligible.)* (`[FACT]`, §3)
- [ ] **Multiple Teams / Submissions:** An individual may join more than one Team/Org, and an entrant may submit multiple entries **only if each submission is unique and substantially different**. (`[FACT]`, §3 & Multiple Submissions clause)
- [ ] **Sponsor Conflict Check:** Not an employee/affiliate of AWS or Devpost; project has not received prior commercial funding/contracts/investments from Sponsor/Administrator that conflict with rules. (`[FACT]`, §3)
- [ ] **AI Model Regional Compliance:** Entrant is responsible for complying with Kiro regional AI model availability terms on `kiro.dev`. (`[FACT]`, §2)

### B. Originality, Timeline & Post-Submission Freeze
- [ ] **Brand-New Project Only:** All project work must be created **during the Submission Period (`Oct 30, 2026 – Dec 4, 2026`)**. Pre-existing projects—including **Kiroween 2025 entries**—cannot be reused as the project base. (`[FACT]`, §3/§4)
- [ ] **Existing Workspace Flag (`necrocode/`):** Any code in `workspace/hackathons/kiroween/necrocode/` (file timestamps `2026-11-11`, inside the Oct 30–Dec 4 window `[FACT]`) is eligible *only* if 100% written after Oct 30, 2026 `[INFERENCE]`; any pre-existing code outside standard frameworks, libraries, or starter templates **must be explicitly disclosed** on Devpost. (`[FACT]`, §4/§7)
- [ ] **No Post-Deadline Edits:** After Dec 4, 2026 2:00 PM PST, modifications are prohibited unless explicitly authorized by Sponsor/Devpost solely to remediate third-party IP infringement, PII exposure, or inappropriate content while keeping the project substantively identical. (`[FACT]`, §5)

### C. Repository, `.kiro/` & Open-Source Licensing
- [ ] **Public Code Repository:** Submit a public GitHub (or public repo) URL accessible free of charge through Jan 29, 2027. (`[FACT]`, §4)
- [ ] **OSI-Approved Open Source License:** Repository must contain a recognized **OSI (Open Source Initiative)** license file (e.g., MIT, Apache-2.0) visible at the top level of the repo. (`[FACT]`)
- [ ] **`/.kiro` Directory at Repo Root:** Repository **MUST** include `/.kiro/` at the root proving genuine Kiro usage (specs, steering, hooks, and/or Kiro Crew `app.json` + `agents/*.json`). (`[FACT]`)
- [ ] **Do NOT `.gitignore` `/.kiro`:** Explicitly forbidden—putting `/.kiro` or its subfolders in `.gitignore` risks **disqualification**. (`[FACT]`)

### D. Working App, Video & Devpost Form Deliverables
- [ ] **Working App URL:** Public link to a live, functioning application (or test build). If authentication is required, supply test login credentials and testing steps in the **private testing field** on Devpost; keep live/free through **Jan 29, 2027**. (`[FACT]`, §4)
- [ ] **Demo Video (`<= 3:00`):** Public video on **YouTube, Vimeo, or Facebook Video** showing the software actually functioning on its target device. Judges are not required to watch past **3 minutes**. Zero unauthorized copyrighted music or third-party trademarks. (`[FACT]`, §4)
- [ ] **Project Write-Up & Category Selection:** Select 1 of the 4 main categories (`Resurrection`, `Frankenstein`, `Skeleton Crew`, or `Costume Contest`), plus applicable Bonus checkboxes. (`[FACT]`)
- [ ] **Skeleton Crew Dual-App Proof (if entering Skeleton Crew):** Must demonstrate versatility with **two distinct applications** built from the skeleton template. (`[FACT]`)
- [ ] **Bonus Deliverable Checks (Optional, High ROI):**
  - **Best Startup Project ($10k):** Provide founder LinkedIn profile + startup website (verify team eligibility before checking). (`[FACT]`)
  - **Best Kiro Crew App ($1k):** Public GitHub repo demonstrating Kiro Crew (`app.json`, `agents/*.json`, skills, or MCP). (`[FACT]`)
  - **Blog Post Bonus (2,000 credits, top 100):** Publish public third-party blog post during submission window explicitly mentioning **Kiroween Hackathon 2026**; paste URL in Devpost form. (`[FACT]`)
  - **Social Blitz (3-mo Kiro Pro+, 5 winners):** Post on X/LinkedIn/IG/TikTok during submission window **starting with `#KiroweenHackathon26` before any other text**; paste URL in Devpost form. (`[FACT]`)
- [ ] **IP & Publicity Grant:** Confirm original ownership, non-exclusive license to Sponsor for judging, and 3-year promotional rights for Sponsor/Devpost. (`[FACT]`, §7)

---

## 6. Unknowns, Conflicts & Verification Gaps

1. **Exact Judging Rubric Weights (`[UNKNOWN]`):** Official Rules §6 confirms judging uses **5 criteria**—*Usefulness, Technological Implementation, Design, Innovation/Idea, and Presentation*—with a tie-breaker re-scoring from scratch at expanded point scales (e.g., 20-point max per criterion instead of 10), and allows Sponsor/Administrator to combine expert panels, peer review, and **automated AI-driven analysis** (`[FACT]`, [kiroween2026.devpost.com/rules](https://kiroween2026.devpost.com/rules)). However, exact numeric percentage weights per criterion were not visible in indexed snippets due to `HTTP 403` on direct fetches—Stage 1 `rubric-winners` should verify exact weights or apply the calibrated Provisional Model.
2. **Kiro Credit Request Deadline Urgency (`[FACT]` / Operational Risk):** The Credit Request Form closes **Tue Dec 1, 2026 at 12:00 PM PST (`Wed Dec 2, 1:30 AM IST`)**, and codes must be redeemed by **Dec 4, 2026**. If the team needs the 4,000 free Kiro credits, the request must be filed immediately.
3. **`intake.yaml` Metadata Discrepancy (`[FACT]`):** `intake.yaml` lists `official_url: "https://kiroween.devpost.com/"`. All Devpost submissions for the 2026 cycle must be verified against **`https://kiroween2026.devpost.com/`** in a logged-in browser before final submission.
4. **Best Startup / Best Student / Ghost of Kiroween Past Eligibility (`[ASSUMPTION]`):** `intake.yaml` indicates `team_size_current: 1` with no mention of student enrollment, incorporated startup website, or 2025 participation. Stage 2 should assume the solo entrant is **ineligible** for Best Student Project and Best Ghost of Kiroween Past unless the user confirms otherwise, and verify whether a qualifying startup website/founder LinkedIn exists before targeting Best Startup Project ($10,000).

---

## 7. Top 5 Strategic Constraints for Idea Selection (Stage 2)

1. **Make `/.kiro/` & Kiro Crew Load-Bearing—Not Decorative (`[INFERENCE]`):** Because `/.kiro/` is mandatory at repo root (and cannot be `.gitignore`d) AND **Best Kiro Crew App ($1,000)** is judged directly by the Kiro team from the top 50 Kiro Crew repos, building a genuine Kiro-native workflow (Specs + Steering + Hooks + Kiro Crew `app.json` / `agents/*.json` / MCP) simultaneously satisfies compliance, boosts *Technological Implementation*, and unlocks a high-signal bonus prize.
2. **Pick Track Fit Deliberately—Beware Skeleton Crew's Dual-App Mandate (`[FACT]` + `[INFERENCE]`):** With only **~9.7 days** left until **Dec 5, 3:30 AM IST**, `Skeleton Crew` requires building **one flexible skeleton + two distinct working applications**—doubling demo surface area. Unless the core product *is* a genuine multi-app template/scaffold, **Resurrection** (reviving dead/legacy tech with modern AI/Kiro), **Frankenstein** (unexpected chimera of two disparate tech domains), or **Costume Contest** (spooky, functional, high-craft UI) gives far better scope-to-polish ratio in 9 days, and aligns directly with the **Best Demo Bonus ($1,000)** (top Presentation score in top 10% overall).
3. **Engineer for Zero-Friction Live Judging Through Jan 29, 2027 (`[FACT]` + `[INFERENCE]`):** Rules §4 require a live public URL (or test build) that remains **free of charge and operational until Jan 29, 2027** (~2 months post-submission) and specifically permit **automated AI-driven pre-screening/analysis** (§6). The app must boot reliably without paid API keys expiring, expose clean public landing/demo routes (or seeded private judge credentials), and present an unmistakable `README.md`, OSI license (`MIT` or `Apache-2.0`), and `/.kiro/` directory.
4. **Enforce Brand-New Scope + <= 3:00 Video Discipline Early (`[FACT]` + `[INFERENCE]`):** Any reuse of `workspace/hackathons/kiroween/necrocode/` must be audited to confirm zero pre-Oct-30 code; if pivoting, start cleanly in a fresh repo with an OSI license from commit 1. Design the core user journey to demonstrate live end-to-end execution cleanly inside **150–170 seconds** (strictly under the **3:00 cap** where judges stop watching).
5. **Capture Free Stackable Bonus ROI (`[FACT]` + `[INFERENCE]`):** An entry can win **1 Overall OR 1 Category prize PLUS unlimited Bonus prizes**. At minimal engineering cost, Stage 5/submission prep should plan: (a) a genuine third-party **Blog Post** mentioning *"Kiroween Hackathon 2026"* (2,000 Kiro credits, top 100), (b) a **Social Blitz** post starting literally with `#KiroweenHackathon26` (5 × 3-mo Kiro Pro+), (c) **Best Kiro Crew App** (`app.json` + `agents/*.json` + MCP), and (d) **Best Demo Bonus** ($1,000 for Presentation + top-10% overall).
