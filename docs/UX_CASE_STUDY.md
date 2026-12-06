# Project Linaw — UI/UX Research Case Study

| Field | Value |
| --- | --- |
| Product | Project Linaw — Image-based Water Assessment and Fish Habitat Suitability Mapping System |
| Document | UI/UX research case study: users, analogous apps, onboarding, core user flow, design recommendations |
| Version | 0.1 — research draft for team review |
| Date | December 6, 2026 |
| Prepared for | CS 413 team (Busque, Cuasay, San Gil); UI/UX owner: San Gil |
| Inputs | [PRD.md](../PRD.md) v0.2, [tasks/plan.md](../tasks/plan.md), uncommitted `ISDA/` scaffold, four desk-research workstreams (Dec 2026) |
| Status | Desk research only. No interviews or usability tests have been conducted; every persona, flow and copy proposal below is a hypothesis to validate (§12). |

**How to read the evidence labels**

- A linked claim comes from the cited source.
- **(inferred)** marks the research team's reasoning, which no source states directly.
- **[Proposed]** marks a design proposal that changes or extends the PRD and needs a team decision (§11).
- Quotes attributed to personas are *illustrative*; they are not interview data.

---

## Contents

1. [Executive summary](#1-executive-summary)
2. [Design challenge](#2-design-challenge)
3. [Research approach](#3-research-approach)
4. [Users and context](#4-users-and-context)
5. [Analogous and competitive apps](#5-analogous-and-competitive-apps)
6. [Onboarding and first run](#6-onboarding-and-first-run)
7. [Core assessment flow](#7-core-assessment-flow)
8. [Secondary flows: history, map, export, backup, species, settings](#8-secondary-flows)
9. [Field usability and accessibility](#9-field-usability-and-accessibility)
10. [Heuristic audit of the current scaffold](#10-heuristic-audit-of-the-current-scaffold)
11. [Conflicts with the PRD and proposed decisions](#11-conflicts-with-the-prd-and-proposed-decisions)
12. [Validation plan and metrics](#12-validation-plan-and-metrics)
13. [Risks and ethical considerations](#13-risks-and-ethical-considerations)
14. [Mapping to the implementation backlog](#14-mapping-to-the-implementation-backlog)
15. [Appendix A — Microcopy library](#appendix-a--microcopy-library)
16. [Appendix B — Screen component checklists](#appendix-b--screen-component-checklists)
17. [Appendix C — References](#appendix-c--references)

---

## 1. Executive summary

Linaw asks people to do something unfamiliar: assess a pond with a phone photo. They do it outdoors, in harsh light, on a low-end Android, often without signal, and the output can influence an expensive stocking decision. The research produced ten conclusions. Each is backed by sources in the sections that follow.

1. **The audience is older, mixed-literacy and reached through intermediaries.**
   - Nearly three-fifths of Philippine farmers and fisherfolk are 50 or older, and over a third have primary schooling or less ([PIDS DP 2023-29](https://pidswebs.pids.gov.ph/CDN/document/pidsdps2329.pdf)).
   - Extension workers often run agri-apps *for* farmers. Apps that were English-only and data-heavy (AgriDoc) were dropped, while simple Filipino advisories (Rice Crop Manager) were adopted (same source).
   - Design for large type, minimal typing, plain words, and a technician-assisted mode.
2. **Accurate GPS needs both precise-location permission and visible progress.**
   - The ≤ 20 m rule is impossible when a user grants Android 12+ "approximate" location or turns off iOS "Precise Location" ([Android](https://developer.android.com/develop/sensors-and-location/location/permissions/runtime), [WWDC20-10660](https://developer.apple.com/videos/play/wwdc2020/10660)).
   - The app must detect approximate-only grants and ask for precise location specifically.
   - ODK Collect redesigned its GPS dialog after untrained users accepted ~3,000 m fixes ([ODK forum](https://forum.getodk.org/t/collect-improve-geopoint-dialog-so-it-better-highlights-acceptable-accuracy/34246)). Reuse its progress bar and plain-language accuracy states.
3. **Coach capture before the shot, and treat rejection as coaching.**
   - EyeOnWater, HydroColor and Plantix all guide capture: sun behind you, phone angle, water only in frame, no shade ([CSIRO](https://www.csiro.au/en/news/All/Articles/2024/August/AquaWatch-EyeOnWater-app), [HydroColor](https://misclab.umeoce.maine.edu/research/HydroColor.php), [Harvard D3](https://d3.harvard.edu/platform-digit/submission/plantix-bringing-crop-science-machine-learning-to-millions/)).
   - A rejected photo must say *what to physically do*, not just "error".
4. **Ask for permissions in context, never on mount.**
   - The scaffold requests camera and location as soon as the Capture tab mounts, with no explanation. Android and Apple guidance and published priming data all advise against this ([Android](https://developer.android.com/training/permissions/requesting), [Apple HIG](https://developer.apple.com/design/human-interface-guidelines/privacy), [TechCrunch/Cluster](https://techcrunch.com/2014/04/04/the-right-way-to-ask-users-for-ios-permissions/)).
5. **Make the first assessment the tutorial.**
   - Swipe-through tutorials gave no measurable benefit in NN/g's 70-user study ([NN/g](https://www.nngroup.com/articles/mobile-tutorials/)).
   - Use a short value/limits screen, sign-up, consent, then an empty state that starts a *coached first real assessment*. Keep the capture guide reachable afterwards.
6. **Calibrate trust; do not maximize it.**
   - Lead results with the class label and the limiting factor. Show the 0–1 score as a secondary bar. Show limitations inline next to the scores, not in a footer.
   - Sources: Google PAIR ([Explainability + Trust](https://pair.withgoogle.com/chapter/explainability-trust/)), NN/g ([Explainable AI](https://www.nngroup.com/articles/explainable-ai/)), and iNaturalist's debate over raw percentages ([forum](https://forum.inaturalist.org/t/computer-vision-should-tell-us-how-sure-it-is-of-its-suggestions/1230)).
7. **Defaults are the biggest hidden data-quality risk.**
   - Users keep defaults ([NN/g](https://www.nngroup.com/videos/the-danger-of-defaults/)), so the 28 °C / 0 ppt defaults will silently mis-score brackish bangus ponds.
   - Require an explicit *Measured* or *Use assumed* choice per field, and record which was chosen. This operationalizes PRD D-07.
8. **"Saved on this phone" and "Backed up" are separate facts.**
   - Offline is a normal state, not an error ([Open Health Stack offline guideline](https://developers.google.com/open-health-stack/design/offline-sync-guideline)).
   - The scaffold's "It will sync when online" is wrong for an opt-in backup.
9. **Outdoor legibility needs more than WCAG AA.**
   - Phone contrast in sunlight drops to roughly 1.2–3.3:1 ([GSMArena Labs](https://www.gsmarena.com/gsmarena_labs_announces_sunlit_legibility_display_test-news-4105.php)).
   - Target 7:1 (AAA) for key values, ≥ 18 sp body text, and 56–64 dp primary targets **(inferred)**.
   - 87.6% of rural adults over 40 in one Philippine study had uncorrected near-vision problems ([PMC3908502](https://pmc.ncbi.nlm.nih.gov/articles/PMC3908502)).
10. **The biggest safety risk is over-trust in a photo that cannot see dissolved oxygen.**
    - Taal Lake fish kills are driven by low DO, recorded as low as 0.20 mg/L ([Inquirer](https://newsinfo.inquirer.net/1189558/fish-kill-warning-up-in-taal-lake)).
    - Every result must say what was *not* measured and point to BFAR/LGU advisories.

The audit of the current `ISDA/` scaffold (§10) found **6 blocking and 11 major issues**. The most important is that the save path skips analysis, parameter confirmation and recommendations entirely. §11 lists **nine design decisions** the team needs to make where the research and the PRD diverge.

---

## 2. Design challenge

### 2.1 Problem

Fishpond operators and municipal fisheries staff need an inexpensive way to record water-body observations, compare candidate species and share geotagged records, despite unreliable connectivity ([PRD §2](../PRD.md)). Linaw turns a water-surface photo plus two manual inputs into five ranked suitability estimates. The app's results depend on users doing three things correctly:

- capturing the photo properly,
- confirming parameters truthfully, and
- interpreting an estimate as an estimate.

The UX carries much of the product's scientific validity.

### 2.2 How might we…

1. …get a novice to capture a **usable** water photo with a **≤ 20 m** fix on the first or second try, in tropical sun?
2. …require a one-time online sign-up without losing users at the email-confirmation step?
3. …make users **consciously confirm** temperature and salinity instead of accepting defaults?
4. …present a ranked recommendation that is **useful but not over-trusted**, including the "nothing is suitable" case?
5. …make offline, saved, backed-up and restored-without-photo states legible at a glance?
6. …serve a 56-year-old operator, an LGU technician and a fisheries student with one interface?

### 2.3 Fixed constraints from the PRD

- **Sign-in:** online sign-in is required once, and the full workflow then works offline (F-01, NFR-01).
- **Location:** ≤ 20 m accuracy, 30 s timeout; nothing is saved on a rejected assessment (F-02, §5.3).
- **Glare:** a glare ratio > 0.40 is rejected (F-03).
- **Turbidity:** labelled "relative index", never NTU (F-03).
- **Results:** five ranked species with fixed class thresholds, and an all-unsuitable state that does not promote #1 (F-04).
- **Saving:** an atomic save, with no duplicates on repeated taps (F-05, NFR-04).
- **Backup:** opt-in, excludes photos; restored records show "photo unavailable" (F-09, §5.5).
- **Navigation:** main tabs are Capture, Map, History, Species, Settings (PRD §8).
- **Out of scope for v1 (PRD non-goals):** Filipino localization, on-device ML, more than five species.

---

## 3. Research approach

Four desk-research workstreams ran in parallel. Each workstream produced a cited report, and this document synthesizes them.

| Workstream | Questions | Main sources |
| --- | --- | --- |
| A. Users and context | Who are the users, what is their environment, how do they assess water today? | PSA, BFAR, PIDS, DataReportal, StatCounter, IDC, ACIAR/Finthropology, NFRDI, news reports on Taal Lake fish kills |
| B. Analogous apps | What do apps solving adjacent problems do well or badly? | EyeOnWater, HydroColor, Secchi, Water Rangers, iNaturalist/Seek, Merlin, Pl@ntNet, Plantix (incl. CGIAR pilot), PictureThis, JALA, eFishery, Aquaconnect, IRRI Rice Doctor, AquaBiz, ODK/Kobo, Survey123, Field Maps, QField, Gaia GPS |
| C. Onboarding | How should a tool app with a required one-time login onboard users and request permissions? | Apple HIG, Android permission docs, NN/g, Baymard, GOV.UK Design System, Supabase docs, NPC Circular 2023-04 and Advisory 2023-01, GSMA AgriTech UX Guidebook (2025), Google Next Billion Users |
| D. Core flow and field UX | What is best practice for capture, GPS, data entry, scored results, offline sync, offline maps, export, outdoor use and accessibility? | Material ML patterns, ID/KYC and document-scanner capture guidance, ODK/QField/Survey123 GPS handling, NN/g forms/wizards/confirmation, Google PAIR, WCAG 2.2, React Native accessibility docs |

A fifth, internal workstream was a **heuristic audit** of the uncommitted `ISDA/` React Native scaffold. It checked the scaffold against Nielsen's heuristics, the PRD and the findings above.

**Limitations**

- There was no primary research. The personas are proto-personas.
- Some sources could not be fetched directly and were used through abstracts, snippets or secondary summaries:
  - the MDPI HydroColor paper,
  - an Onfido article,
  - the primary NPC Circular 2023-04 text, and
  - a GSMA Plantix blog post.
- App-store review text was largely unavailable.
- No rigorous study comparing Filipino, Taglish and English interfaces was found.
- Statistics from 2019–2022 should be rechecked before the final report.
- eFishery figures are excluded as evidence because of the company's accounting-fraud collapse ([Jakarta Post](https://www.thejakartapost.com/business/2025/01/22/efishery-reportedly-inflated-revenue-by-millions-of-dollars.html)).

---

## 4. Users and context

### 4.1 Landscape in numbers

| Topic | Finding | Source |
| --- | --- | --- |
| Aquaculture scale | 2.35 M MT in 2022 (54% of fisheries volume); ~253k ha fishponds, ~239k ha of them brackish | BFAR 2022 profile via [Wikipedia](https://en.wikipedia.org/wiki/Aquaculture_in_the_Philippines); [SEAFDEC](https://www.seafdec.org/fisheries-country-profile-philippines/) |
| Species | Tilapia ≈ 96% of freshwater fishpond output; brackish production ≈ 93% bangus (2020). Dalag culture still relies on wild fingerlings | Same; [NFRDI](https://nfrdi.da.gov.ph/2026/03/02/feature-unlocking-aquaculture-potential-of-mudfish-in-muslim-region/) |
| Producer demographics | ~0.9 M fisherfolk, 78% male; ~3/5 aged 50+; >1/3 primary schooling or less | DA RSBSA 2021 via [PIDS DP 2023-29](https://pidswebs.pids.gov.ph/CDN/document/pidsdps2329.pdf) |
| Poverty | Fisherfolk had the highest sectoral poverty rate in 2021 (30.6%) | [Inquirer/PSA](https://newsinfo.inquirer.net/1748408/fisherfolk-farmers-rural-communities-poorest-in-2021-psa-data) |
| Information sources | ~Half of farmers/fisherfolk had *no* information source; among those with one, the internet was < 5% (2019) | PIDS DP 2023-29 |
| Batangas | Largest share (36.9%) of CALABARZON agriculture, forestry and fisheries output in 2023 | [PSA RSSO IV-A](https://rsso04a.psa.gov.ph/node/1684057893) |
| Taal Lake fish kills | 2019: ~600 MT lost (DO and overstocking); Nov 2019 DO 0.20 mg/L; Aug 2022 ~30 t; Jul 2023 ~343 MT | [DA](https://da.gov.ph/?p=17992), [Inquirer](https://newsinfo.inquirer.net/1189558/fish-kill-warning-up-in-taal-lake), [Manila Bulletin](https://mb.com.ph/2022/08/09/30-tons-of-tilapia-lost-to-fish-kill-in-taal-lake-in-agoncillo-town), [Inquirer](https://newsinfo.inquirer.net/1803117/fish-kill-hits-taal-lake-anew-343-tons-of-tilapia-bangus-turn-belly-up) |
| Devices | Android ≈ 85–88% of PH mobile OS share; Transsion brands (Infinix, TECNO, itel) led 2025 shipments at 36.6% | [StatCounter](https://gs.statcounter.com/os-market-share/mobile/philippines), [Gizguide/IDC](https://www.gizguide.com/2026/03/smartphone-market-share-2025-idc-southeast-asia.html) |
| Connectivity | 83.8% internet users; Messenger reaches 56% of the population; rural 4G time-on-network as low as 50% in some regions (2019) | [DataReportal 2026](https://datareportal.com/reports/digital-2026-philippines), [Opensignal](https://insights.opensignal.com/2019/10/29/in-the-philippines-the-urban-rural-4g-availability-divide-varies-by-region) |
| Language | Taglish code-switching is everyday norm; English-only displays were cited as an adoption barrier | [USURJ](https://usurj.journals.usask.ca/article/download/763/469), PIDS DP 2023-29 |
| LGU GIS | QGIS is the de facto LGU tool through DILG/NAMRIA/ATI training, but capacity remains limited | [DILG R3](https://region3.dilg.gov.ph/index.php/news-events/803-dilg-r3-facilitates-basic-training-on-quantum-geographic-information-system-qgis-for-disaster-preparedness), [ISPRS 2025](https://isprs-archives.copernicus.org/articles/XLVIII-5-W4-2025/95/2026/isprs-archives-XLVIII-5-W4-2025-95-2026.pdf) |
| Vision | 87.6% of rural adults over 40 had uncorrected near vision worse than 20/50 (Nueva Vizcaya pilot) | [PMC3908502](https://pmc.ncbi.nlm.nih.gov/articles/PMC3908502) |

**The most important domain insight.** Cloudiness from plankton ("green water") signals *productive* water. Cloudiness from suspended sediment is true turbidity ([WorldFish](https://digitalarchive.worldfishcenter.org/bitstream/handle/20.500.12348/5471/97996e83be62f70ef25ae7af4e00f572.pdf)). Inducing green water is established Philippine practice. A "relative turbidity" figure shown alone could therefore steer users wrongly. **UX implication (inferred):** always present turbidity *together with* the FU hue, and explain the difference in the Species/Help content.

**Source disagreement.** BFAR and DOST-PCAARRD differ on milkfish DO and salinity guidance ([BAFS comparative analysis](https://bafs.da.gov.ph/bafs_admin/admin_page/executive_summary/Comparative%20Analysis%20of%20Current%20Farming%20Practices%20of%20Milkfish%20and%20Tilapia.docx.pdf)). The Species screen must therefore cite its threshold sources. This aligns with PRD D-01.

### 4.2 Proto-personas

These are composites built from the evidence above. They are **not validated**. Validate them in §12 round 1.

#### Persona 1 — Mang Ramon, small-scale cage and pond operator (Agoncillo, Batangas)

| | |
| --- | --- |
| Profile | 56; high-school graduate; 4 tilapia cages in Taal Lake; helps a relative's brackish bangus pond; 20+ years of experience; FishR-registered |
| Tech | Entry-level Android (Transsion-class), prepaid data sachets, Facebook/Messenger daily, rarely installs apps; needs reading glasses; a younger relative helps with new apps |
| Goals | Avoid losing a crop; decide what and when to restock after a harvest or fish kill; keep costs low |
| Today | Judges water by colour, smell and fish behaviour; hears advisories via MAO, radio, neighbours and Facebook groups |
| Pain points | No DO meter; lake-wide advisories that arrive late; English-only apps; wary of who sees cage locations (cage caps, demolitions) **(inferred)** |
| Illustrative quote | "Kapag kulay-kape na ang tubig at lumulutang na ang isda, huli na." ("Once the water is coffee-coloured and the fish are floating, it's too late.") |
| Linaw must | Use local species names first; use large text and icons; capture in two taps; work offline; state plainly what it cannot judge (DO); explain *why* in local terms; keep location private unless shared; offer a shareable result card; point to MAO/BFAR for confirmation |

#### Persona 2 — Liza, LGU Municipal Agriculture Office fisheries technician

| | |
| --- | --- |
| Profile | 34; BS Fisheries; possibly on a job-order contract; covers many barangays; supports the municipal FARMC and sanctuary monitoring |
| Tech | Mid-range Android; comfortable with English and Taglish; uses Google Forms/Sheets and Messenger group chats; has had or heard of QGIS training |
| Goals | Quick, *consistent* checks across many sites; geotagged records for reports; advising operators on stocking; evidence during fish-kill events |
| Pain points | Re-encoding paper into Excel **(inferred)**; no shared map of site history; readings that differ between observers; dead zones offshore; same-day reporting |
| Illustrative quote | "Kailangan ko ng file na mabubuksan ng provincial GIS namin." ("I need a file our provincial GIS can open.") |
| Linaw must | Use a consistent capture protocol; batch many surveys quickly; give QGIS-ready export; allow notes for site/operator; support surveying *on behalf of* an operator (extension workers often run tools for farmers per PIDS) |

#### Persona 3 — Paolo, BS Fisheries student (practicum/thesis)

| | |
| --- | --- |
| Profile | 20; tech-fluent; field data for a thesis or LGU practicum; an informal helper for older operators |
| Goals | Clean, citable data; understanding how colour relates to water quality; maps for a thesis |
| Pain points | "Black-box" outputs that can't be defended; inconsistent photo conditions; losing data |
| Illustrative quote | "Ano'ng formula sa likod ng ranking? Kailangan ko 'yan sa methodology." ("What formula is behind the ranking? I need it for my methodology.") |
| Linaw must | Offer an expandable details view (FU, hue angle, per-factor SI, model/profile version, capture metadata); cite thresholds; give GeoJSON with provenance |

**Design stance.** Persona 1 is the **primary** design target for legibility, copy and the capture flow. Persona 2 is the primary target for throughput and export. Persona 3 is served through *progressive disclosure*, with details one tap deep, so that experts are not designed against **(inferred)**.

### 4.3 Current-state journey: choosing what to stock

| Stage | Today | Pain | Linaw opportunity |
| --- | --- | --- | --- |
| 1. Trigger | Harvest ends, a fish kill happens or a new pond is planned; advisories come by radio, Facebook or word of mouth | Generic, late warnings | Pre-stocking survey with a site history |
| 2. Assess water | By eye: colour, smell, fish gasping. Technicians may use a Secchi disk (tilapia ponds 23–35 cm per BAFS) or a DO meter | No instruments; green water confused with mud; observer variance | Standardized guided photo → FU + relative turbidity; consistent protocol |
| 3. Seek advice | Neighbours, feed and fingerling suppliers **(inferred)**, MAO technician, Filipino Facebook groups ([SEAFDEC](https://thefishsite.com/articles/novel-initiative-helps-filipino-fish-farmers)) | Too few extension workers; English material; inconsistent advice | A shareable, explainable result to discuss with a technician |
| 4. Choose and stock | Default to tilapia (fresh) or bangus (brackish); fingerling availability limits dalag/hito | Salinity mismatch; overstocking | Ranked list with the limiting factor; explicit salinity confirmation |
| 5. Monitor | Daily visual checks; emergency harvest when DO crashes | No records; DO invisible | Repeat surveys on the map/history; explicit "DO not measured" caution |
| 6. Report (LGU) | Technician compiles reports (medium unverified) → provincial QGIS | Re-encoding, missing geotags | Offline geotagged records → GeoJSON for QGIS |

### 4.4 Design constraints derived from the research

| # | Constraint | Evidence |
| --- | --- | --- |
| C1 | Body text ≥ 18 sp, respect system font scale to 200%, icons always paired with words | Age and near-vision data (§4.1); [WCAG 1.4.4](https://www.w3.org/WAI/WCAG22/Understanding/resize-text) |
| C2 | Key values ≥ 7:1 contrast; no light-grey secondary text | Sunlight contrast collapse ([GSMArena](https://www.gsmarena.com/gsmarena_labs_announces_sunlit_legibility_display_test-news-4105.php)) |
| C3 | Primary targets 56–64 dp; no swipe-only, long-press-only or double-tap actions; keep destructive controls away from primary ones | Wet screens cause false touches ([RainCheck](https://mynkgoel.github.io/pdfs/raincheck.pdf)); Android 48 dp, Apple 44 pt minimums |
| C4 | Primary actions bottom-centre (thumb zone) | [Hoober](https://www.uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php) |
| C5 | Plain language; local species names first ("Bangus (Milkfish)"); jargon always paired with a plain gloss | GSMA AgriTech UX Guidebook; [Plantix CGIAR pilot](https://cgspace.cgiar.org/server/api/core/bitstreams/94ce0440-677e-4f88-9059-5dcb53d3c8bd/content) |
| C6 | Never download large data silently over mobile data; show sizes; offer "Wi-Fi only" | [Google NBU](https://design.google/library/connectivity-culture-and-credit) |
| C7 | Must run acceptably on entry-level Android; test on one | Device market (§4.1); [Building for Billions](https://android-developers.googleblog.com/2016/06/building-for-billions.html) |
| C8 | Results must be understandable when relayed second-hand (screenshot or shared card) | Extension-worker mediation (PIDS) |
| C9 | Location is sensitive; exports and sharing must warn explicitly | Cage caps and enforcement context **(inferred)**; RA 10173 |
| C10 | Never colour alone for suitability, GPS or sync state | [WCAG 1.4.1](https://www.w3.org/WAI/WCAG22/Understanding/use-of-color.html); FU matching worse with colour-blindness ([Leiden](https://scholarlypublications.universiteitleiden.nl/access/item%3A3454686/view)) |

---

## 5. Analogous and competitive apps

### 5.1 Comparison matrix

| App | Category | Onboarding | Capture/input | Results and uncertainty | Offline/sync | Key lesson for Linaw |
| --- | --- | --- | --- | --- | --- | --- |
| **EyeOnWater** | Forel-Ule citizen science (closest analogue) | CSIRO variant: short quiz, then use without login | "Sun behind you", hold level, bottom not visible, no puddles; app *suggests* an FU value the user confirms; asks about rain and bottom visibility | No numeric confidence; method accuracy ≈ 1–2 FU ([Burggraaff 2022](https://frontiersin.org/articles/10.3389/frsen.2022.940096/full)) | Offline start was a bug fixed in v2.6.2; location editable before submit | Reuse its capture rules; consider QA chips; show an FU swatch beside the photo; plot accuracy circles on the map |
| **HydroColor** | Turbidity from photos | — | Compass + inclinometer; "capture button turns green once aligned" (40° from nadir, 135° from sun) | Publishes ±36% turbidity uncertainty | Local files; upload a "future goal" | A "ready" shutter state; a tilt guide; honest published uncertainty |
| **Secchi** | Manual water clarity entry | — | Depth + GPS | — | Queues offline and uploads on reconnect; location "not linked to your identity" | Silent offline queue with an explicit privacy promise |
| **Water Rangers** | Water-quality logging | — | Forms | — | Manual "Offline → Upload Forms" in a menu | Anti-pattern: hidden manual sync |
| **iNaturalist / Seek** | Camera → identification | Seek: no registration; on-device ID; location obscured | Live predictions in viewfinder | Backs off to genus or family when unsure; hedged copy ("We're pretty sure…"); debate over raw % misleading novices | On-device | Use words over percentages; freeze the estimate at capture (live values "flip") |
| **Merlin** | Bird ID | — | Photo, then confirms *where and when* | Ranked candidates | Offline "bird packs" recommended per location; core ID works without packs | Confirm context before computing; offer optional downloads recommended for your area |
| **Pl@ntNet** | Plant ID | — | Tag the organ photographed; multiple photos improve results | Ranked list with 0–1 score gauge | Offline ID on iOS | Ranked list + gauge works; replicate photos reduce error |
| **Plantix** | Crop doctor for smallholders (closest audience analogue) | 18 languages, incl. 10 Indian languages | Quality network rejects bad photos and tells the farmer how to retake | Diagnosis + treatment; community for inconclusive cases | Needed connectivity in the CGIAR Vietnam pilot (no farmer had a data plan) | Actionable rejections; local names; publish the accuracy basis; trust spreads via peers and extension workers (only 1 of 15 pilot farmers acted on advice) |
| **JALA** | Shrimp pond management (Indonesia) | — | Per-pond tabs; "Smart Input" free text → parsed preview with Edit → Save | Charts; predictions after 4 days | — | Show derived values in an editable preview before saving; ponds as a first-class entity (future) |
| **Aquaconnect Pond Diary** | Aquaculture diary (India) | — | Chat-like multimedia diary | Alerts | — | A Messenger-like history may feel familiar **(inferred)** |
| **IRRI Rice Doctor** | Offline diagnostic, Filipino version | Co-localized with farmers, extension workers, PhilRice, UPLB | Interactive questionnaire | Diagnosis | Fully offline | The best local precedent: offline + Filipino + extension-worker co-design |
| **AquaBiz (Santeh)** | PH aquaculture info | Registration before any feature | — | — | — | Anti-pattern: registration wall; Linaw must explain its one-time login |
| **ODK / KoboCollect** | Field data collection | — | GPS dialog: 5-step bar, "Unacceptable / Poor / Improving accuracy", auto-accept at threshold, not colour-only | Accuracy stored | Drafts / Ready to send | Reuse its GPS UI and copy almost directly |
| **Survey123** | Field forms | — | Location threshold warns, does not block | — | Drafts / Outbox / Sent counts; known bugs (edit sent all; uninstall loses unsent) | Per-record sync badges; warn before logout with pending data |
| **ArcGIS Field Maps** | Field GIS | — | High-accuracy metadata per feature | — | Pending-edit counts; auto-sync every 15 min; cellular toggle; masked offline-area picker with level-of-detail | Offline-area picker, Wi-Fi-only toggle and pending badge |
| **Gaia GPS** | Offline maps | — | Rectangle + max zoom; size grows with detail; skips already-downloaded tiles | — | Premium-gated; freeze complaints | Size estimate before download; resume; regional presets |

**Market gap.** No BFAR or DA camera-based pond water-quality app was found. Existing PH tools cover registration (FishR), enforcement (FishSHIELDS), sensors needing internet (DOST i-POND) or information (AquaBiz) **(inferred from search results)**. The closest *design* precedents combine EyeOnWater's capture protocol, ODK's GPS handling and Rice Doctor's localization model.

### 5.2 Pattern library

| Pattern | Seen in | Adopt in Linaw as |
| --- | --- | --- |
| GPS progress bar + plain states + auto-accept at threshold | ODK Collect | Capture GPS chip: "Finding location… ±34 m · need ±20 m" with a bar; auto-accept at ≤ 20 m |
| Capture readiness hint | HydroColor | One live hint line (glare, darkness, tilt) above the shutter; optional tilt indicator |
| Short capture rules, reachable again | EyeOnWater, CSIRO | 4-tip coach sheet auto-shown on the first two runs, then behind a "?" button |
| Actionable retake reason | Plantix, ID-capture SDKs | Rejection screens with the photo, the cause and a physical fix; **Retake** primary |
| Derived values previewed and confirmed before compute or save | Merlin, JALA, EyeOnWater | "Confirm conditions" screen with FU swatch, turbidity and explicit Measured/Assumed choices |
| Words before numbers; coarser answer when unsure | iNaturalist/Seek | Class label first, score bar second; limiting factor named |
| Ranked list with gauge | Pl@ntNet | Five species cards, each with label + icon shape + bar with tier ticks |
| Published uncertainty | HydroColor, EyeOnWater literature | "Colour estimate may differ by 1–2 classes; turbidity is relative, not NTU" inline on results |
| Warnings first | Seek reviews | An all-unsuitable headline above the list; no "best match" badge |
| Per-record sync badges + pending counts | Survey123, Field Maps | History row badges and a Settings/History pending count |
| Masked area picker with size estimate | Field Maps, Gaia, Google Maps | Offline maps screen with live size, cap, Wi-Fi-only toggle, progress + cancel |
| Local names, co-localization with extension workers | Rice Doctor, Plantix | Local names as primary labels; test copy with LGU staff |

### 5.3 Anti-patterns observed

1. Raw confidence percentages without context: novices read "75%" as good odds ([iNat](https://forum.inaturalist.org/t/computer-vision-should-tell-us-how-sure-it-is-of-its-suggestions/1230)).
2. Accepting bad GPS without understanding it (ODK ~3,000 m fixes), or the opposite: waiting forever with no timeout.
3. Live predictions that keep changing ([Seek forum](https://forum.inaturalist.org/t/real-time-computer-vision-predictions-in-seek-by-inaturalist-2-0/1855)).
4. Bare "image rejected" messages.
5. Manual upload hidden in a menu (Water Rangers), or surprise batch sends (Survey123).
6. Needing a network for the core result (Plantix pilot).
7. Foreign imagery and names; recommendations that ignore local regulation (CGIAR pilot).
8. A registration wall with no stated reason (AquaBiz).
9. Hidden defaults.
10. Upsells or commercial steering inside results (PictureThis, the Plantix marketplace concern).
11. Lab-grade claims from phone JPEGs ([Burggraaff 2022](https://frontiersin.org/articles/10.3389/frsen.2022.940096/full)).
12. Colour-only status.

---

## 6. Onboarding and first run

### 6.1 Principles

| Principle | Evidence | Implication for Linaw |
| --- | --- | --- |
| Onboarding should be fast and optional, and teach through doing | [Apple HIG Onboarding](https://developer.apple.com/design/human-interface-guidelines/onboarding): "Teach through interactivity"; prefer context-specific tips; postpone nonessential setup | The first real assessment *is* the tutorial |
| Deck-of-cards tutorials don't help | [NN/g](https://www.nngroup.com/articles/mobile-tutorials/): 91% vs 94% task success (n.s.); readers rated tasks harder | One value/limits screen, not a carousel |
| Onboarding is justified for unfamiliar features, but must not patch poor design | [NN/g](https://www.nngroup.com/articles/mobile-app-onboarding/) | Photographing water for analysis is unfamiliar, so guided capture is justified |
| Pull help beats push help; pushed help must be findable later | [NN/g](https://www.nngroup.com/articles/help-and-documentation/) | A "?" on Capture opens the capture guide at any time |
| Empty states should lead to the first task | [NN/g](https://www.nngroup.com/articles/empty-state-interface-design/) | History, Map and Home empty states each have "Start an assessment" |
| Coach marks are usually skipped | [Livefront case study](https://medium.com/livefront/put-me-in-coach-marks-8146c61ca875) (single case) | No coach marks over the viewfinder; use a bottom sheet |
| Delay sign-in; if required, say why on the sign-in view | [Apple HIG Managing accounts](https://developer.apple.com/design/human-interface-guidelines/managing-accounts) | "You need internet once to create your account. After that, Linaw works offline." |
| Show password rules up front | [Baymard](https://baymard.com/blog/password-requirements-and-password-reset) | Live checklist under the password field (8+ chars, letters and numbers, per F-01) |
| Email confirmation must not dead-end | [GOV.UK pattern](https://design-system.service.gov.uk/patterns/confirm-an-email-address/) | Show the address, resend with countdown, change email, handle expired links, deep link back into the app ([Supabase](https://supabase.com/docs/guides/auth/native-mobile-deep-linking.md)) |
| Consent must be specific, informed, an active choice, and as easy to withdraw as to give; no deceptive patterns | NPC Circular 2023-04 ([summary](https://chambers.com/articles/navigating-the-privacy-landscape-a-closer-look-at-consent-guidelines-in-the-philippines-6)); NPC Advisory 2023-01 ([summary](https://insightplus.bakermckenzie.com/bm/data-technology/philippines-national-privacy-commission-issues-guidelines-on-deceptive-design-patterns)) | A layered short notice; backup toggle **off by default**; one-tap withdrawal in Settings. Legal review still required (PRD §10) |
| Visual, minimal-text, local-language onboarding; assisted onboarding works but the app must also stand alone | [GSMA AgriTech UX Guidebook 2025](https://www.gsma.com/solutions-and-impact/connectivity-for-good/mobile-for-development/wp-content/uploads/2025/10/AgriTech-UX-Design-Guidebook.pdf) | Illustrations of correct capture; flows that an LGU technician can demonstrate |

### 6.2 Recommended first-run flow

This flow fits the PRD: online sign-in is required once (PRD §5.1).

```mermaid
flowchart TD
  A[Launch, first time] --> B["1. What Linaw does / can't do<br/>(one screen)"]
  B -->|Get started| C["2. Sign up<br/>why-an-account note + live password rules"]
  B -->|I have an account| L[Log in / Forgot password]
  C --> D["3. Check your email<br/>address shown · Open email app · Resend 0:45 · Change email"]
  D -->|deep link / code| E["4. Privacy & choices<br/>short layered notice · Backup OFF by default"]
  L --> E2{First login on this device?}
  E2 -->|yes| E
  E2 -->|no| H
  E --> F["5. Prepare for offline (optional)<br/>map area · size · Wi-Fi only · Later"]
  F --> H["6. Home / Capture empty state<br/>Start first assessment · How to take a good photo"]
  H --> G["7. Coached first assessment<br/>camera rationale → viewfinder + tips → location rationale → result → save"]
  G --> I[Saved on this phone ✓ + where the guide lives]
```

| Step | Content | Rationale | Deferred |
| --- | --- | --- | --- |
| 1. What Linaw does | Illustration of a phone over a pond. "Photograph your pond water. Linaw estimates its colour and cloudiness, then ranks which of 5 fish suit it." A **"What Linaw can't measure"** strip: dissolved oxygen, chemicals and contaminants; turbidity is relative, not lab NTU; a guide, not a lab test. Buttons: Get started / I already have an account | Sets calibrated expectations before any investment; meets PRD §5.1 step 1 | — |
| 2. Sign up | "You need internet once to create your account. After that, Linaw works offline." Email field (email keyboard, labelled, not placeholder-only); password with show/hide and a live rule checklist; inline links to Terms and Privacy | Apple accounts guidance; Baymard | Role, municipality, profile fields |
| 3. Check email | "We sent a link to **name@…**. Open it on this phone." Open email app (primary) · Resend (countdown) · Change email · Check spam hint. A deep link signs the user in directly; an expired link explains and resends | GOV.UK; Supabase native deep linking. A code alternative via `verifyOtp` is optional (§11 D-15) | — |
| 4. Privacy and choices | Short notice: what is stored (email, photos, GPS, times, notes), where (on this phone; cloud only if opted in, **without photos**), purposes, controller contact, rights. Toggle: "Back up my survey records (not photos)" **off**. "Change anytime in Settings → Privacy" | PRD F-09/§10; NPC consent guidance | Analytics (none planned in v1) |
| 5. Offline maps (optional) | "Download a map of your area so the map works without signal. About N MB. Wi-Fi recommended." Pick an area or municipality · Download · Later. Continue while it downloads | PRD §5.1 step 5; Apple "don't let large downloads hinder onboarding"; Google NBU data control. Avoid requesting location here unless the user taps "Use my area" | More regions |
| 6. Empty-state home | "No assessments yet. Your first takes about 2 minutes." **Start first assessment** · How to take a good photo · (optional) See a sample result, clearly labelled SAMPLE **[Proposed]** | NN/g empty states | — |
| 7. Coached first assessment | Camera rationale → viewfinder with a 4-tip sheet → location rationale at first GPS need → the normal flow (§7) → "Saved on this phone ✓. Need a refresher? Tap ? on the camera." | Interactive onboarding; permissions in context | Coaching shrinks to "?" after two runs |

**Returning user offline.** A previously authenticated user launches straight into the main tabs, even in airplane mode. An expired access token must **never** lock someone out of local work. Refresh the token on reconnect; cloud actions alone require re-authentication (PRD §5.4).

### 6.3 Permission requests

| Situation | Behaviour | Copy (EN) |
| --- | --- | --- |
| Before the camera request | Explanation screen after the user taps **Start assessment**. iOS: single **Continue** button (Apple: no "Allow" label, no Cancel on priming screens). Android: **Continue** + **Not now** (Android: always allow cancel) | "To check your water, Linaw needs the camera. Only the photo you take is used, and it stays on this phone." |
| Camera denied, can ask again | Inline card where the viewfinder would be; History, Map and Species stay usable | "Camera is off, so Linaw can't check water. [Try again]" |
| Camera permanently denied (`never_ask_again` / iOS denied) | Inline card + **Open Settings** (`Linking.openSettings()`); re-check automatically on return to the foreground | "Camera access is turned off in your phone settings. Open Settings → Permissions → Camera → Allow." |
| Before the location request | Shown once the viewfinder is open, before first capture | "Linaw saves where each photo was taken so results match the right pond. Keep **Precise** location on." |
| Android approximate-only | Request FINE + COARSE together; if only coarse is granted, show a banner (not a block) and re-request to trigger "Change to precise location" ([Android](https://developer.android.com/develop/sensors-and-location/location/permissions/runtime)) | "Location is approximate and could be kilometres off. Surveys need precise location. [Use precise location]" |
| iOS reduced accuracy | `requestTemporaryFullAccuracyAuthorization` with a purpose key at capture time ([WWDC20-10660](https://developer.apple.com/videos/play/wwdc2020/10660)) | Purpose string: "Precise location tags the exact pond. Approximate location can place it kilometres away." |
| Location services off | Distinct from a permission denial | "Location is turned off on this phone. [Turn on location]" |

**Info.plist purpose strings (draft)**

- `NSCameraUsageDescription`: "Linaw uses the camera to photograph water and estimate its colour and cloudiness. Photos stay on your phone."
- `NSLocationWhenInUseUsageDescription`: "Linaw records where each water photo was taken so you can see it on the map and compare the same pond over time."

**Forward-looking note.** The onboarding workstream reported that Android developer documentation describes a system *location button* for session-based location that Play policy may require at future target SDKs ([Android](https://developer.android.com/guide/topics/permissions/private-alternatives/location-button)). Verify this before raising `targetSdk`. It is not a v1 dependency.

---

## 7. Core assessment flow

### 7.1 Step-by-step principles

| Step | Principle | Evidence | Decision for Linaw |
| --- | --- | --- | --- |
| Framing | Coach before and during capture; rejection after capture is the backstop | Adobe Scan, ML Kit, ID-capture SDKs ([Incode](https://developer.incode.com/docs/id-capture-design)); [Material ML](https://m2.material.io/design/machine-learning/object-detection-live-camera.html) | Translucent reticle, one live hint line, top and bottom bars only |
| Framing | Water-specific rules | [CSIRO](https://research.csiro.au/eyeonwater/), [Oldenburg](https://uol.de/en/icbm/tdm2021/forschungsschiff/meeresforschung-zum-mitmachen-die-farbe-des-ozeans/anwendung-der-app), [SERC](https://serc.si.edu/chesapeake-water-watch/tips-data-collection), HydroColor | Four tips: **sun behind you · tilt phone down (about 40°) · only water inside the frame, no sky, shore or shadow · stand back from the edge** |
| Shutter | Manual shutter; no auto-capture on the first "good" frame | Check-deposit teams dropped auto-capture over focus misfires; low-end devices **(inferred)** | Shutter always tappable except while busy (prevents double capture) |
| GPS | Start acquisition when the Capture tab gains focus, so the wait overlaps framing **(inferred)** | ODK, QField GNSS badge ([QField](https://docs.qfield.org/how-to/gnss/)) | GPS chip with ±m, a state label and a progress bar toward 20 m |
| GPS gate | Block saving above 20 m (PRD), but **keep** the photo and analysis while retrying | NN/g error guidelines: preserve user input ([NN/g](https://www.nngroup.com/articles/error-message-guidelines/)) | After 30 s, a timeout sheet: Keep trying (primary) · Tips · Cancel survey |
| Rejection | Show the photo, name the failed check, give the physical fix; Retake primary | Onfido, NN/g | Glare and darkness messages in Appendix A |
| Confirm inputs | Short linear flow, not a long wizard; all parameters on one screen | [NN/g wizards](https://www.nngroup.com/articles/wizards/) | Capture → Confirm conditions → Results |
| Defaults | Users keep defaults; no default on choices that need thought | [NN/g](https://www.nngroup.com/videos/the-danger-of-defaults/) | Water-body type has **no default**. Temperature and salinity each need **Enter measured** or **Use assumed 28 °C / 0 ppt**; store `source: measured | assumed` (PRD D-07) |
| Numeric entry | Stepper + editable field for outdoor entry; units outside the field; range helper | [NN/g steppers](https://www.nngroup.com/articles/input-steppers/), [Apple](https://developer.apple.com/design/human-interface-guidelines/steppers) | `[–] 28.0 [+] °C`, decimal keypad on tap, "0–45 °C" helper |
| Validation | On blur, not while typing; clear on fix; non-blocking plausibility warnings | [Baymard](https://baymard.com/blog/inline-form-validation) | "Coastal water is usually 10–35 ppt. Is 0 correct?" |
| Results | Class label first; partial "why"; counterfactual where useful; data-source disclosure (measured vs assumed) | [Google PAIR](https://pair.withgoogle.com/chapter/explainability-trust/) | Species cards with limiting factor; "assumed values used" chip |
| Limitations | Plain language, near the output, with an action | [NN/g Explainable AI](https://www.nngroup.com/articles/explainable-ai/) | Inline note under the list, not a footer link |
| Uncertainty | Communicating uncertainty causes only a small trust drop | [van der Bles et al.](https://pmc.ncbi.nlm.nih.gov/articles/PMC6549952/) | State "relative, not NTU" and "based on assumed temperature" plainly |
| Save | Single-fire, idempotent; visible busy state; "saved" is distinct from "unsaved result" | PRD F-05/NFR-04; PRD §8 | Results show a "Not saved yet" banner until saved |

### 7.2 State model

This expands PRD §5.3 into UI states. Every rejected, failed or cancelled branch returns to Idle with the camera warm, or stays on the same screen with the user's input kept.

```mermaid
stateDiagram-v2
  [*] --> Idle
  Idle --> PermissionNeeded: camera/location missing
  PermissionNeeded --> Idle: granted
  Idle --> Acquiring: shutter tapped (GPS already running)
  Acquiring --> Analyzing: photo captured
  Analyzing --> RejectedGlare: glare ratio > 0.40
  Analyzing --> RejectedDark: dark / unreadable ROI
  Analyzing --> FailedAnalysis: exception
  RejectedGlare --> Idle: Retake
  RejectedDark --> Idle: Retake
  FailedAnalysis --> Idle: Retake / Cancel
  Analyzing --> AwaitingParameters: FU + turbidity ok
  AwaitingParameters --> Scoring: all fields confirmed
  AwaitingParameters --> Idle: Discard (confirmed)
  Scoring --> ResultsUnsaved
  Scoring --> FailedScoring: profiles missing / invalid
  FailedScoring --> AwaitingParameters: Back
  ResultsUnsaved --> AwaitingParameters: Edit conditions
  ResultsUnsaved --> WaitingForGPS: Save tapped, fix > 20 m
  WaitingForGPS --> Saving: fix ≤ 20 m
  WaitingForGPS --> GPSTimeout: 30 s elapsed
  GPSTimeout --> WaitingForGPS: Keep trying
  GPSTimeout --> Idle: Cancel survey (temp photo cleaned up)
  ResultsUnsaved --> Saving: Save tapped, fix ≤ 20 m
  Saving --> Saved: single transaction commits
  Saving --> FailedSave: write error (rolled back)
  FailedSave --> ResultsUnsaved: Try again
  Saved --> Idle: New survey
```

**Design notes**

- **GPS runs in parallel.** The user can frame, capture and fill in parameters while accuracy improves. Saving is the only blocked action, which follows the PRD rule that nothing is saved without a ≤ 20 m fix.
  - The alternative is a shutter disabled until the fix arrives, as in HydroColor and the current scaffold. Its benefit is that GPS time and capture time match exactly. Its cost is that it forces idle waiting.
  - The team must choose which accuracy is recorded: the fix at capture or the best fix before save. This choice belongs in D-14 (§11) because it affects data meaning.
- **Temporary photo lifecycle (PRD F-02 [Proposed]).** Rejected or cancelled photos are deleted when the user leaves the flow. Orphans are swept on next launch.
- **Duplicate taps.** Generate the survey UUID when the assessment starts. Pressing Save twice re-uses the same UUID, so the second write is a no-op (PRD F-05).
- **Backgrounding.** Keep the draft in memory and resume the same state if the user returns in the same session **(inferred)**. Durable draft persistence is not required by the PRD.

### 7.3 Confirm-conditions screen (wireframe)

```
┌──────────────────────────────────────┐
│ ← Retake                 Step 2 of 3 │
│ ┌──────┐  Water colour               │
│ │photo │  ■ FU 9 · greenish-brown    │
│ │thumb │  Cloudiness (relative) 62/100│
│ └──────┘  ⓘ relative index, not NTU  │
│──────────────────────────────────────│
│ Water body *                          │
│ [ Pond ][ River ][ Lake ][ Coastal ]  │  ← no default
│                                      │
│ Water temperature                    │
│ (Measured)  (Use assumed 28 °C)      │  ← must pick one
│ [ – ]   [  28.0  ] °C   [ + ]        │
│ 0–45 °C                              │
│                                      │
│ Salinity                             │
│ (Measured)  (Use assumed 0 ppt)      │
│ [ – ]   [   0.0  ] ppt  [ + ]        │
│ 0–40 ppt · 0 = fresh water           │
│──────────────────────────────────────│
│ 📍 Location ±14 m ✓                  │
│        [   See suitability   ]       │  ← sticky, 56 dp
└──────────────────────────────────────┘
```

### 7.4 Results screen (wireframe)

```
┌──────────────────────────────────────┐
│ ⚠ Not saved yet                      │
│ Suitability for this water           │
│ Based on: FU 9 · cloudiness 62 ·     │
│ 29 °C (measured) · 0 ppt (ASSUMED) ▸ │
│──────────────────────────────────────│
│ 1 ✔ Tilapia (Nile Tilapia)           │
│   Highly suitable                    │
│   ███████████████░░░  0.82           │
│   Best match. No factor limiting.  ▾ │
│ 2 ◐ Hito (African Catfish)           │
│   Moderately suitable    0.61        │
│   Limited by: cloudiness           ▾ │
│ 3 ▲ Dalag … Marginally suitable 0.33 │
│ 4 ✖ Karpa … Unsuitable 0.12          │
│ 5 ✖ Bangus … Unsuitable 0.00         │
│   Limited by: salinity (needs ≥ …)   │
│──────────────────────────────────────│
│ ⓘ Screening estimate from a photo and│
│ your inputs, not a lab test. Oxygen, │
│ pH and chemicals were not measured.  │
│ Ask your MAO/BFAR officer before     │
│ stocking.                            │
│ [ Edit conditions ]  [ Save survey ] │
└──────────────────────────────────────┘
```

**Rules**

- **Encoding.** Each class uses an icon shape (✔ ◐ ▲ ✖), a label and a colour from a colour-blind-safe palette such as Okabe-Ito ([ref](https://search.r-project.org/CRAN/refmans/see/html/palette_okabeito.html)).
- **Score bar.** Show tick marks at 0.25 / 0.50 / 0.75, matching the F-04 thresholds.
- **Expansion.** Expanding a card shows four per-factor mini bars (temperature, salinity, colour, cloudiness) from the stored component SIs (PRD F-04 provenance [Proposed]).
- **"Best match" badge.** Show it only when the top class is Highly or Moderately suitable **(inferred)**.
- **All-unsuitable state.** No rank emphasis or badge. The headline reads "None of the 5 species suit these conditions." List the main limiting factors, then the next actions: measure the real temperature or salinity, or retake the photo. This satisfies PRD F-04 and F-06.
- **Focus.** Move screen-reader focus to the headline when results load.

---

## 8. Secondary flows

| Flow | Key recommendations | Evidence |
| --- | --- | --- |
| **History** | Rows show date and time, place or coordinates, top class (label + icon), FU swatch, and a backup badge (On this phone / Backed up / Backup failed). The empty state starts an assessment. No swipe-to-delete (wet screens) | Survey123/Field Maps badges; RainCheck |
| **Survey detail** | Photo, or the "Photo not available" placeholder for restored records. Readings tagged Measured/Assumed; location ±m; species cards reused from Results. Notes with a live "123/500" counter. Delete at the bottom, away from primary actions | PRD F-05, §5.5 |
| **Delete** | A confirmation dialog only for this irreversible action. Restate the object; buttons "Delete survey" / "Keep"; state the cloud effect accurately | [NN/g confirmation dialogs](https://www.nngroup.com/articles/confirmation-dialog/) |
| **Map** | Markers use colour **and** glyph per class; the legend is always reachable; tapping a marker opens a preview card → detail. Optional GPS-accuracy circle (EyeOnWater). "Basemap unavailable offline" state that still lists survey markers. Attribution always visible | PRD F-06; EyeOnWater; [OSM copyright](https://www.openstreetmap.org/copyright) |
| **Offline maps** | Rectangle or municipality picker; live size estimate with a cap; Wi-Fi-only toggle; percentage progress + Cancel; region list (name, size, date, Remove); total storage | [Google Maps offline](https://support.google.com/maps/answer/6291838), [Gaia](https://help.gaiagps.com/hc/en-us/articles/360000915488), [NN/g progress](https://www.nngroup.com/articles/progress-indicators/). **The OSMF tile policy forbids offline/bulk download from tile.openstreetmap.org** ([policy](https://operations.osmfoundation.org/policies/tiles/)), so D-04 must choose a provider that permits caching |
| **Export (GeoJSON)** | Multi-select in History → Export. A specific privacy warning *before* the share sheet: "You're about to share 24 surveys with exact locations and your notes…". The file name includes the date and count. Clear messages for an empty selection or a write failure | PRD F-07; [Android photo-picker EXIF stripping](https://www.androidauthority.com/android-photo-picker-location-3683074/) shows how sensitive location is |
| **Backup (opt-in)** | Settings → Backup: switch, Wi-Fi-only toggle **[Proposed]**, last successful backup, "Back up now", per-state messages. Offline is neutral grey ("Will back up when connected"), not an error. Failed state names the count and reassures ("They're safe on this phone") | [Open Health Stack](https://developers.google.com/open-health-stack/design/offline-sync-guideline); [Field Maps sync](https://doc.esri.com/en/arcgis-field-maps/latest/use-maps/sync.html) |
| **Logout with pending backups** | Warn when records are not backed up and explain that they stay private on this phone for the next login (PRD F-01 [Proposed]) | Survey123 uninstall-data-loss reports |
| **Restore** | Explicit action, a progress bar, a summary ("12 surveys restored · photos aren't included in backups"), no silent overwrite | PRD §5.5 |
| **Species** | Five profiles with local names first; plain-language preferred ranges with units; citations and profile version; an explainer for the suitability classes and what each implies; the green-water vs muddy-water explainer | PRD F-08; PAIR general-system explanations; WorldFish |
| **Settings** | Account; Privacy (backup consent, delete cloud backups, account-deletion route); Offline maps; Storage (photos, map cache); About and limitations; map attribution; capture guide; haptics toggle | PRD §10; Apple App Review 5.1.1(v) requires in-app account deletion when accounts exist ([guidelines](https://developer.apple.com/app-store/review/guidelines/)) |

### 8.1 Information architecture

The PRD tabs are kept. Labels are chosen for clarity.

```
Bottom tabs (≥ 56 dp, icon + label always visible)
├─ Capture   → Viewfinder → Confirm conditions → Results → (Saved)
├─ Map       → Marker card → Survey detail
│             └─ Offline maps
├─ History   → Survey detail (notes, delete) · Select → Export
├─ Species   → Species profile · How suitability works
└─ Settings  → Account · Backup & restore · Privacy · Offline maps · Storage · Capture guide · About & limits
Auth stack (before tabs): Welcome/limits → Sign up | Log in → Check email → Privacy choices → Offline maps (optional)
```

---

## 9. Field usability and accessibility

| Area | Requirement | Source |
| --- | --- | --- |
| Contrast | Key values and result labels ≥ 7:1; all other text ≥ 4.5:1; graphical status ≥ 3:1; an optional high-contrast "outdoor" theme **[Proposed]** | [WCAG 1.4.6](https://www.w3.org/WAI/WCAG22/Understanding/contrast-enhanced), [1.4.11](https://www.w3.org/WAI/WCAG22/Understanding/non-text-contrast) |
| Text | Base 18 sp; `allowFontScaling` on; `maxFontSizeMultiplier` only on layout-critical labels; test result cards at 200% | [RN Text](https://reactnative.dev/docs/text) |
| Targets | ≥ 48 dp everywhere; shutter and primary CTAs 56–64 dp; destructive controls spaced away | [Android](https://support.google.com/accessibility/android/answer/7101858), [WCAG 2.5.5/2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum) |
| Camera overlays | Hint text as white bold on a dark pill, never thin text directly on the camera feed **(inferred)** | Material ML |
| Haptics | Confirm on capture accepted and survey saved; reject on photo rejected; use sparingly | [Android haptics](https://developer.android.com/develop/ui/views/haptics/haptics-principles) |
| Screen readers | Shutter labelled "Take photo"; `accessibilityRole` (button, header, progressbar, adjustable for steppers, alert); `accessibilityLiveRegion="polite"` (Android) and `announceForAccessibility` (iOS) for GPS and analysis status, throttled to changes and ≤ 1 every 3 s **(inferred)**; focus moved to the result headline or error | [RN accessibility](https://reactnative.dev/docs/accessibility), [AccessibilityInfo](https://reactnative.dev/docs/accessibilityinfo) |
| Motion | Respect reduce-motion; no decorative animation on low-end devices | RN `AccessibilityInfo.isReduceMotionEnabled` |
| Battery | Stop the camera and GPS when the Capture tab loses focus; sample preview frames for hints at ~2–4 fps on a downscaled frame **(inferred)** | — |
| Language | v1 English (PRD non-goal), but plain words, local species names first, and all strings externalized for later Filipino/Taglish (§11 D-13) | PIDS (AgriDoc vs RCM); IRRI Rice Doctor |

---

## 10. Heuristic audit of the current scaffold

**Scope**

- Files audited:
  - [`ISDA/App.tsx`](../ISDA/App.tsx)
  - [`ISDA/src/app/navigation/MainNavigator.tsx`](../ISDA/src/app/navigation/MainNavigator.tsx)
  - [`ISDA/src/screens/AuthScreen/AuthScreen.tsx`](../ISDA/src/screens/AuthScreen/AuthScreen.tsx)
  - [`ISDA/src/screens/CaptureScreen/CaptureScreen.tsx`](../ISDA/src/screens/CaptureScreen/CaptureScreen.tsx)
  - [`ISDA/src/types/database.ts`](../ISDA/src/types/database.ts)
- The scaffold is uncommitted and unreviewed (PRD §1), so these findings are inputs to that review. They are not defects against a baseline.
- Severity scale: **Blocker** = breaks the PRD journey or a build; **Major** = significant usability, trust or data-quality harm; **Minor** = polish.

| # | Severity | Location | Finding | Heuristic / requirement | Recommendation |
| --- | --- | --- | --- | --- | --- |
| A1 | Blocker | `App.tsx:31` | Still renders the RN template `NewAppScreen`; neither navigator is mounted | — | Mount the auth/main navigators behind a session gate |
| A2 | Blocker | `MainNavigator.tsx:10-13` | Imports `SurveyListScreen`, `MapScreen` and `SettingsScreen`, which don't exist, and `@expo/vector-icons`, which isn't in `package.json` (bare RN) | — | Use a bare-RN icon set; add stub screens |
| A3 | Major | `MainNavigator.tsx:77` | Tabs are Capture / Surveys / Map / Settings: **Species is missing** and "Surveys" ≠ PRD "History" | Consistency; PRD §8 | Five tabs per §8.1 |
| A4 | Major | `MainNavigator.tsx:72` | Inactive tint `'gray'` (#808080) on white ≈ 3.9:1 contrast, below 4.5:1 and far below outdoor needs | Visibility; WCAG 1.4.3 | Use a darker inactive colour and always show labels |
| A5 | Blocker | `CaptureScreen.tsx:206-248` | Save path writes a survey straight from the photo preview with `fu_index`, `turbidity_index`, temperature and salinity all `null` and **no recommendations**. It skips F-03, the confirmation step, F-04 and the atomic five-row save | PRD §5.2, F-05 | Implement the §7.2 state model; save only from Results |
| A6 | Blocker | `CaptureScreen.tsx:64-80` | Requests camera and location on mount with no rationale; **iOS location authorization is never requested** (Android-only branch) | User control; Android/Apple permission guidance | Request in context per §6.3, on both platforms |
| A7 | Major | `CaptureScreen.tsx:275-276` | The "Grant Permission" button re-requests but never updates state, so the screen stays stuck. No Settings path after permanent denial. Apple discourages an "Allow/Grant" label on custom screens | Error recovery | Re-check status; `Linking.openSettings()`; re-check on app foreground |
| A8 | Major | `CaptureScreen.tsx:117-118` | GPS timeout 15 s vs the PRD's 30 s; `maximumAge: 10000` accepts a cached fix up to 10 s old; no approximate-location detection | PRD F-02 | 30 s timeout with a timeout sheet; fresh fixes; precise-location checks |
| A9 | Major | `CaptureScreen.tsx:193` | Water-body type silently defaults to `'pond'`, and there is no UI to change it | Hidden defaults (NN/g) | No default; a required segmented control |
| A10 | Major | `CaptureScreen.tsx:248` | Success copy "It will sync when online" is false: backup is opt-in and off by default | Match with reality; PRD F-09 | "Saved on this phone." plus a backup badge reflecting actual state |
| A11 | Major | `CaptureScreen.tsx:350` | Reticle copy "Center water body in frame" teaches the wrong thing: the ROI must contain *only* water (no shore, sky or shadow) | Recognition, not recall; F-03 | Use the four tips in §7.1 |
| A12 | Major | `CaptureScreen.tsx` (various `Alert.alert`) | Blocking system alerts for GPS, capture and save states; on save failure there is no state detail (e.g., storage full) | Visibility; NN/g error messages | Inline banners and sheets with recovery actions |
| A13 | Minor | `CaptureScreen.tsx:81,198,253` | `console.error` with raw errors | PRD NFR-09 redaction | Structured error codes; no PII in logs |
| A14 | Major | `AuthScreen.tsx:84` | Tagline "Inland Suitability Decision App" contradicts the product name and its coastal scope | Consistency | Use the official name or a plain benefit line |
| A15 | Major | `AuthScreen.tsx:57` | Shows raw Supabase error messages | Error messages in plain language; PRD §8 "no internal messages" | Map known error codes to friendly copy (Appendix A) |
| A16 | Major | `AuthScreen.tsx` (whole) | No forgot-password, no email-confirmation state, no About or privacy entry; Terms/Privacy text has no links (`:173`) | PRD F-01, §3 Visitor permissions | Add the §6.2 screens |
| A17 | Minor | `AuthScreen.tsx:33` | Validation checks length only; the PRD rule also requires letters and numbers; rules appear only after a failed submit | Baymard; PRD F-01 | Live rule checklist |
| A18 | Minor | `AuthScreen.tsx:128` | On sign-up, "next" on the password field does nothing (`() => {}`), so focus never moves to Confirm | Efficiency | Focus the confirm field via ref |
| A19 | Minor | `AuthScreen.tsx` inputs | Placeholder-only labels disappear while typing; no `accessibilityLabel`s | Accessibility | Persistent visible labels |
| A20 | Blocker | `types/database.ts:50` | Suitability classes `Excellent/Good/Fair/Poor` conflict with F-04 (Highly / Moderately / Marginally Suitable / Unsuitable); every results and map label depends on this | PRD F-04 | Align the type with the PRD |
| A21 | Blocker | `types/database.ts` | No fields for measured/assumed provenance, component SIs or model/profile version | PRD D-07, D-10, F-04 provenance | Extend the schema before building Results |

**What already works well**

- The GPS status bar combines a coloured dot **with** text and a ±m value, which avoids colour-only status.
- The shutter shows a busy spinner and ignores taps while capturing.
- Flash is off.
- `KeyboardAvoidingView` and `textContentType` hints are used on Auth.
- The preview has an explicit Retake.

These are good foundations for §7.

---

## 11. Conflicts with the PRD and proposed decisions

The research surfaced proposals that contradict or extend the PRD. None of them should be implemented until the team decides. Numbering continues from PRD §15.

| ID | Tension | Research says | PRD says | Recommendation |
| --- | --- | --- | --- | --- |
| D-13 | Language | English-only displays hurt adoption; Filipino advisories helped (PIDS; Rice Doctor; Plantix) | Filipino localization is a v1 **non-goal** | Keep v1 English, but **externalize every string now**, use local species names as primary labels, and run usability rounds with Taglish copy variants. Plan Filipino as the first post-v1 feature |
| D-14 | When GPS is gated | Some apps block the shutter until ready (HydroColor); others capture and gate at save (ODK flow + NN/g input preservation) | ≤ 20 m within 30 s; nothing saved otherwise | Capture freely, run GPS in parallel, block **save**. Decide which accuracy and time are recorded (fix at capture vs best fix before save) |
| D-15 | Low-accuracy fallback | Onboarding and competitive research suggest "drop a pin" or "save flagged" fallbacks (ODK; Apple App Review 5.1.1(iv) suggests manual alternatives) | No survey without a ≤ 20 m fix | **Keep the PRD rule for v1.** Revisit a manually placed, clearly flagged location only after field testing shows how often the timeout occurs |
| D-16 | User FU override | EyeOnWater lets users adjust the suggested FU | F-03 computes FU on-device; no override | Do not allow override in v1 (it would affect HSI reproducibility). Optionally record a "photo looks wrong" flag |
| D-17 | Capture QA chips (sky condition, bottom visible) | EyeOnWater asks these; useful QA metadata | Not in the PRD | Low-cost **[Proposed]** optional chips stored as metadata, not used in scoring |
| D-18 | Replicate photos | Malthus et al. and Pl@ntNet suggest multiple images reduce error | Single capture | Defer; consider after the optical accuracy study (QA-02) |
| D-19 | Required login vs. App Store 5.1.1(v) | Apple: apps without significant account-based features should allow use without login | Login required once (F-01) | Keep it, but document the justification (account-scoped records, backup, restore, profile updates), ship **in-app account deletion**, and add the reason to the sign-up screen |
| D-20 | Email confirmation method | Link + typed-code fallback avoids the "opened on another device" dead end | Email confirmation via Supabase | Ship deep-link confirmation; evaluate an OTP code fallback (`verifyOtp`) on the team's Supabase version |
| D-21 | Assisted / on-behalf-of mode | Extension workers run tools for farmers (PIDS) | Not in the PRD | v1: a free-text "operator / site" in notes. Post-v1: structured fields. No change to ownership rules |

Also note:

- The onboarding research's draft backup toggle mentioned photos; **that is incorrect for Linaw**, since backups exclude photos (F-09). The copy in Appendix A is corrected.
- The research suggested analytics opt-in. The PRD defines no analytics, so onboarding metrics in §12 come from moderated tests and local debug logs only.

---

## 12. Validation plan and metrics

### 12.1 Usability study design

| Item | Plan |
| --- | --- |
| Method | Moderated, think-aloud, task-based; three rounds of ~5 participants, fixing issues between rounds ([NN/g](https://www.nngroup.com/articles/why-you-only-need-to-test-with-5-users/)) |
| Participants | Across rounds, ≥ 3 per persona group; weight toward pond operators aged 45+; deliberately recruit women (underrepresented in registries) |
| Setting | **Outdoors beside real water in daylight**, including midday sun; a low-end Android (and one iPhone); fresh install; one session in airplane mode |
| Round 1 | Also validate the personas and journey (§4) with 15-minute contextual interviews before the tasks |
| Ethics | Informed consent (RA 10173); no real cage locations retained; test accounts |

**Tasks**

1. Install, sign up and confirm email using a real inbox.
2. Explain back what backup does and does not include.
3. Complete a first assessment unaided.
4. *Scripted*: deny location, then recover.
5. Find the capture guide again.
6. Complete an assessment in airplane mode after relaunch.
7. Explain back what Linaw cannot measure.
8. Interpret an all-unsuitable result.
9. Delete one survey.
10. *(LGU participants)* Export three surveys and open them in QGIS.

**Measures:** task success, time, errors, the Single Ease Question (1–7), comprehension answers, and quotes.

### 12.2 Metrics and targets

All targets are **(inferred)** starting points until a baseline exists.

| Metric | Definition | Initial target |
| --- | --- | --- |
| Activation | Share of new accounts that save a quality-passed assessment within the test session | ≥ 80% unaided by round 3 |
| Time to first result | Email confirmed → first saved assessment | ≤ 5 min median |
| Capture retries | Rejections before the first accepted photo | ≤ 2 median |
| GPS timeouts | Share of assessments hitting the 30 s timeout | Monitor; informs D-15 |
| Assumed-value rate | Share of saved surveys with an assumed temperature or salinity | Monitor; a high rate means the results page must stress assumptions |
| Limits comprehension | Correctly states "doesn't measure oxygen / not a lab test" after onboarding | ≥ 90% |
| All-unsuitable comprehension | Correctly says no species is recommended | 100% |
| Permission recovery | Recovers from a denied location permission without help | ≥ 80% |
| SEQ | Ease of the first assessment task | ≥ 5.5 / 7 |
| Accessibility | Main journey with TalkBack/VoiceOver; 200% font scale with no hidden actions | Pass (PRD §8 baseline) |

These complement, and do not replace, PRD TC-001–TC-016 and AT-01–AT-10.

---

## 13. Risks and ethical considerations

| Risk | Why it matters | Mitigation in the UX |
| --- | --- | --- |
| **Over-trust / the DO blind spot** | Low DO drives Taal Lake kills; a photo can't see it | Limits on onboarding *and* inline on every result; never "safe water" language; point to MAO/BFAR advisories |
| **Plankton vs mud** | Turbidity alone can mislabel productive green water | Always show turbidity with the FU hue; Species explainer |
| **Hidden assumptions** | 28 °C / 0 ppt defaults mis-score brackish ponds | Mandatory Measured/Assumed choice; "ASSUMED" tag on results, detail and export |
| **Under-trust** | Farmers may require AI to clearly beat human advisors ([AgEcon](https://ageconsearch.umn.edu/record/356629/)) | Transparency (limiting factor, citations), local validation, extension-worker endorsement |
| **Invasive species and regulation** | Tilapia, African catfish and carp are introduced; Clarias displaced native catfish in Laguna de Bay ([DA](https://www.da.gov.ph/?p=41158)); Taal has cage caps | Species copy notes regulatory and ecological cautions; do not frame results as stocking approval for natural lakes or sanctuaries **[Proposed]** |
| **Location privacy** | Cage and pond locations are sensitive | Local-only by default; explicit export and backup warnings; GPS EXIF decision (PRD D-12) leaning toward *not* embedding |
| **Equity** | Early adopters skew young, male and educated (PhilRice pattern, PIDS) | Design for Persona 1; shareable results for relayed use; recruit older users and women in testing |
| **Authority** | Users may read results as an official advisory | "Decision support, not an official BFAR/LGU advisory" in About and on results |
| **Measurement claims** | Phone FU estimates err by ~1–2 classes ([Burggraaff](https://frontiersin.org/articles/10.3389/frsen.2022.940096/full)) | No accuracy claims in UI until QA-02 evidence exists (PRD NFR-03) |

---

## 14. Mapping to the implementation backlog

| Backlog task ([tasks/plan.md](../tasks/plan.md)) | Case-study inputs |
| --- | --- |
| DEC-01 Platform feasibility | §6.3 precise-location APIs on both platforms; §9 low-end device testing |
| DEC-04 Offline identity, defaults, privacy | §6.2 steps 2–4; D-07 Measured/Assumed UI (§7.1); D-19, D-20 |
| DEC-05 Offline-map provider | §8 OSMF tile-policy finding; offline-maps screen spec |
| APP-01 Scaffold | Audit A1–A4, A20–A21; §8.1 IA |
| AUTH-01/02 | §6.2, audit A14–A19, Appendix A auth copy |
| CAP-01/02 | §6.3, §7.1, §7.2, audit A5–A13 |
| OPT-01/02 | Rejection UX (§7.1); "relative, not NTU" labelling |
| HSI-01 / FLOW-01 | §7.3–7.4 wireframes; all-unsuitable state; provenance display |
| REC-01/02 | §8 History, Detail, Delete |
| MAP-01/02 | §8 Map and Offline maps |
| EXP-01 | §8 Export privacy warning |
| SYNC-01/02/03, PRIV-01 | §8 Backup, Restore, Logout-with-pending; Settings → Privacy |
| QA-01/02/03 | §12 usability study; accessibility checks in §9 |

---

## Appendix A — Microcopy library

The English copy is a draft. The Filipino/Taglish lines are **illustrative only**: they must be reviewed by a native speaker and are not in v1 scope (D-13).

| Context | English | Filipino/Taglish (illustrative) |
| --- | --- | --- |
| Welcome value | "Photograph your pond water. Linaw estimates its colour and cloudiness, then ranks which of 5 fish suit it." | "Kunan ng litrato ang tubig ng palaisdaan. Tatantiyahin ng Linaw ang kulay at labo nito at kung aling isda ang pinakaangkop." |
| Welcome limits | "Linaw doesn't measure oxygen, pH or chemicals. Cloudiness is a relative index, not a lab reading. Use it as a guide." | "Hindi sinusukat ng Linaw ang oxygen, pH o kemikal sa tubig. Gabay lang ito, hindi pamalit sa lab test." |
| Why an account | "You need internet once to create your account. After that, Linaw works offline." | — |
| Check email | "We sent a confirmation link to **{email}**. Open it on this phone. Can't find it? Check Spam." | "May pinadala kaming link sa **{email}**. Buksan ito sa phone na ito." |
| Wrong credentials | "Email or password is incorrect. Try again or reset your password." | — |
| Unconfirmed email | "Please confirm your email first. [Resend link]" | — |
| Backup consent | "Back up my survey records to the cloud. Photos are not backed up. You can turn this off anytime." | — |
| Camera rationale | "To check your water, Linaw needs the camera. Only the photo you take is used, and it stays on this phone." | "Para masuri ang tubig, kailangan ng Linaw ang camera." |
| Location rationale | "Linaw saves where each photo was taken so results match the right pond. Keep Precise location on." | — |
| Approximate location | "Location is approximate and could be kilometres off. Surveys need precise location. [Use precise location]" | — |
| Capture tips | "Sun behind you · Tilt phone down · Only water in the frame · Stand back from the edge" | "Nakatalikod sa araw · Ibaba nang kaunti ang phone · Tubig lang sa frame · Huwag lumapit sa gilid" |
| GPS improving | "Location ±34 m · needs ±20 m · improving… Stand away from trees and roofs." | — |
| GPS timeout | "Can't get an accurate location yet (best ±34 m, needs ±20 m). Your photo and readings are kept. Move to open sky and hold still. [Keep trying] [Cancel survey]" | — |
| Glare rejected | "Too much sun glare on the water, so the colour can't be read. Turn so the sun is behind you, tilt the phone down a little, and try again. [Retake photo]" | "Masyadong may silaw. Tumalikod sa araw o ibaba nang kaunti ang phone, saka kumuha ulit." |
| Too dark | "This photo is too dark to read the water colour. Move out of shade or wait for brighter light. [Retake photo]" | — |
| Default confirmation | "Didn't measure temperature? Use the assumed 28 °C. Results will be marked *assumed*." | — |
| Coastal plausibility | "Coastal water is usually salty (10–35 ppt). Is 0 ppt correct?" | — |
| All unsuitable | "None of the 5 species suit these conditions. Main limits: salinity (0 ppt) and cloudiness (78/100). If you used assumed values, measuring them may change this result." | — |
| Inline limits | "Screening estimate from a photo and your inputs, not a lab test. Oxygen, pH and chemicals were not measured. Ask your MAO/BFAR officer before stocking." | — |
| Saved | "Saved on this phone." (badge: "Not backed up" / "Waiting to back up") | "Naka-save sa phone na ito." |
| Backup failed | "Backup didn't finish: 3 surveys are only on this phone. They're safe here. [Back up now]" | — |
| Offline (neutral) | "Offline. Everything still works; backup resumes when connected." | — |
| Photo unavailable | "Photo not available. Restored surveys include readings and location, but not photos." | — |
| Delete confirm | Title: "Delete survey from {date}?" Body: "Its photo, readings and notes will be removed from this phone. This can't be undone." + accurate cloud note. Buttons: [Delete survey] [Keep] | — |
| Export warning | "You're about to share {n} surveys with exact locations and your notes. Anyone with this file can see where these sites are. [Share file] [Cancel]" | — |
| Logout with pending | "{n} surveys aren't backed up. They'll stay private on this phone and reappear when you log in again." | — |

## Appendix B — Screen component checklists

**Capture**

- [ ] Full-bleed viewfinder; translucent reticle; top and bottom bars only
- [ ] GPS chip: ±m, state label, progress toward 20 m, `progressbar` role, throttled announcements
- [ ] One live hint line (dark pill, bold white text)
- [ ] Shutter: bottom-centre, ≥ 64 dp, labelled "Take photo", busy-disabled only
- [ ] "?" opens the 4-tip capture guide (auto-shown on the first two runs)
- [ ] Inline permission and location-services states with a single recovery button
- [ ] Camera and GPS stop when the tab loses focus

**Confirm conditions**

- [ ] Photo thumbnail + FU swatch, class and name; relative turbidity bar labelled "relative, not NTU"
- [ ] Water-body segmented control with no default
- [ ] Temperature and salinity: Measured/Assumed choice, stepper + decimal field, units, range helper
- [ ] On-blur errors; non-blocking plausibility warnings
- [ ] Location status; sticky "See suitability" CTA; Discard with confirmation

**Results**

- [ ] "Not saved yet" banner
- [ ] Five species cards: local + common name, class label, icon shape, colour, score bar with ticks, limiting factor, expandable per-factor bars
- [ ] "Best match" badge only if ≥ Moderately suitable; distinct all-unsuitable state
- [ ] "Assumed values used" chip → Edit conditions
- [ ] Inline limitations note
- [ ] Save: single-fire, "Saving…" state, success snackbar + haptic; focus moves to the headline on load

**History and Detail**

- [ ] Rows with date, place, top class (label + icon), FU swatch and backup badge; empty state with CTA
- [ ] Multi-select → Export
- [ ] Detail: photo or "Photo not available"; Measured/Assumed tags; ±m; species cards; notes with 500-char counter; delete placed away from primary actions

**Map**

- [ ] Colour + glyph markers; legend; marker card → detail; my-location button
- [ ] Basemap-unavailable state; attribution always visible
- [ ] Offline maps: picker, size estimate and cap, Wi-Fi only, progress + cancel, region list, storage total

**Species**

- [ ] Five profiles with local names first; plain-language ranges, units, citations, version
- [ ] "How suitability works" (classes and what each implies); green-water vs mud explainer

**Settings**

- [ ] Account; Backup (switch, Wi-Fi only, last backup, Back up now); Restore (photos-not-included note)
- [ ] Privacy (consent, delete cloud backups, account deletion route)
- [ ] Offline maps; Storage; Capture guide; About & limitations; attribution; haptics toggle
- [ ] Every row ≥ 48 dp; respects font scale

## Appendix C — References

**Users and context**

- PIDS DP 2023-29, digital agriculture in the Philippines — https://pidswebs.pids.gov.ph/CDN/document/pidsdps2329.pdf
- ACIAR/Finthropology (2023), Digital change in Southeast Asian agriculture — https://static1.squarespace.com/static/6048ee5e9cc6162c532bb2c3/t/6528fd75e08aa25715011496/1697185145073/Digital+Change+in+Southeast+Asian+Agriculture_+How+Much+Do+We+Know_+2023+FInthropology+and+ACIAR.pdf
- Aquaculture in the Philippines (BFAR 2022 data) — https://en.wikipedia.org/wiki/Aquaculture_in_the_Philippines
- SEAFDEC country profile — https://www.seafdec.org/fisheries-country-profile-philippines/
- PSA fisheries situation report Q1 2024 — https://psa.gov.ph/sites/default/files/fsd/Fisheries%20Situation%20Report%20for%20Major%20Species%2C%20January%20to%20March%202024.pdf
- Taal Lake fish kills — https://da.gov.ph/?p=17992 · https://newsinfo.inquirer.net/1189558/fish-kill-warning-up-in-taal-lake · https://mb.com.ph/2022/08/09/30-tons-of-tilapia-lost-to-fish-kill-in-taal-lake-in-agoncillo-town · https://newsinfo.inquirer.net/1803117/fish-kill-hits-taal-lake-anew-343-tons-of-tilapia-bangus-turn-belly-up
- WorldFish pond management — https://digitalarchive.worldfishcenter.org/bitstream/handle/20.500.12348/5471/97996e83be62f70ef25ae7af4e00f572.pdf
- BAFS comparative analysis, milkfish and tilapia practices — https://bafs.da.gov.ph/bafs_admin/admin_page/executive_summary/Comparative%20Analysis%20of%20Current%20Farming%20Practices%20of%20Milkfish%20and%20Tilapia.docx.pdf
- DataReportal Digital 2026 Philippines — https://datareportal.com/reports/digital-2026-philippines
- StatCounter PH mobile OS — https://gs.statcounter.com/os-market-share/mobile/philippines
- Near-vision pilot, Nueva Vizcaya — https://pmc.ncbi.nlm.nih.gov/articles/PMC3908502
- QGIS/LGU capacity — https://isprs-archives.copernicus.org/articles/XLVIII-5-W4-2025/95/2026/isprs-archives-XLVIII-5-W4-2025-95-2026.pdf

**Analogous apps**

- EyeOnWater — https://apps.apple.com/us/app/eyeonwater-colour/id1021542366 · https://www.csiro.au/en/news/All/Articles/2024/August/AquaWatch-EyeOnWater-app · https://research.csiro.au/eyeonwater/user-guide · https://jsss.copernicus.org/articles/14/203/2025/
- Burggraaff et al. 2022 (smartphone FU accuracy) — https://frontiersin.org/articles/10.3389/frsen.2022.940096/full
- Malthus et al. 2020 (evaluation of citizen-science water apps) — https://research.vu.nl/en/publications/an-evaluation-of-citizen-science-smartphone-apps-for-inland-water/
- HydroColor — https://misclab.umeoce.maine.edu/research/HydroColor.php
- iNaturalist/Seek — https://static.inaturalist.org/wiki_page_attachments/SeekUserGuide2020.pdf · https://forum.inaturalist.org/t/computer-vision-should-tell-us-how-sure-it-is-of-its-suggestions/1230
- Merlin offline packs — https://support.ebird.org/support/solutions/articles/48000966223
- Plantix — https://d3.harvard.edu/platform-digit/submission/plantix-bringing-crop-science-machine-learning-to-millions/ · CGIAR pilot https://cgspace.cgiar.org/server/api/core/bitstreams/94ce0440-677e-4f88-9059-5dcb53d3c8bd/content
- JALA Smart Input — https://jala.tech/blog/product-updates/smart-input-feature
- IRRI Rice Doctor (Filipino) — https://news.irri.org/2017/05/mobile-app-rice-doctor-now-available-in.html?m=1
- ODK GPS dialog redesign — https://forum.getodk.org/t/collect-improve-geopoint-dialog-so-it-better-highlights-acceptable-accuracy/34246
- Survey123 — https://doc.arcgis.com/en/survey123/capture/field-app/quickreferencegetanswers.htm
- ArcGIS Field Maps sync — https://doc.esri.com/en/arcgis-field-maps/latest/use-maps/sync.html

**Onboarding, permissions, privacy**

- Apple HIG: Onboarding, Privacy, Managing accounts — https://developer.apple.com/design/human-interface-guidelines/onboarding · https://developer.apple.com/design/human-interface-guidelines/privacy · https://developer.apple.com/design/human-interface-guidelines/managing-accounts
- App Store Review Guidelines — https://developer.apple.com/app-store/review/guidelines/
- Android runtime permissions and location — https://developer.android.com/training/permissions/requesting · https://developer.android.com/develop/sensors-and-location/location/permissions/runtime
- WWDC20 "What's new in location" — https://developer.apple.com/videos/play/wwdc2020/10660
- NN/g: mobile tutorials, onboarding, help, empty states — https://www.nngroup.com/articles/mobile-tutorials/ · https://www.nngroup.com/articles/mobile-app-onboarding/ · https://www.nngroup.com/articles/help-and-documentation/ · https://www.nngroup.com/articles/empty-state-interface-design/
- Baymard password requirements — https://baymard.com/blog/password-requirements-and-password-reset
- GOV.UK confirm-an-email pattern — https://design-system.service.gov.uk/patterns/confirm-an-email-address/
- Supabase native deep linking — https://supabase.com/docs/guides/auth/native-mobile-deep-linking.md
- NPC Circular 2023-04 summary — https://chambers.com/articles/navigating-the-privacy-landscape-a-closer-look-at-consent-guidelines-in-the-philippines-6 · compendium https://privacy.gov.ph/wp-content/uploads/2024/05/2023-compendium-2.pdf
- NPC Advisory 2023-01 summary — https://insightplus.bakermckenzie.com/bm/data-technology/philippines-national-privacy-commission-issues-guidelines-on-deceptive-design-patterns
- GSMA AgriTech UX Design Guidebook (2025) — https://www.gsma.com/solutions-and-impact/connectivity-for-good/mobile-for-development/wp-content/uploads/2025/10/AgriTech-UX-Design-Guidebook.pdf
- Google Next Billion Users — https://design.google/library/connectivity-culture-and-credit
- Permission priming data (Cluster) — https://techcrunch.com/2014/04/04/the-right-way-to-ask-users-for-ios-permissions/

**Flow, results, offline, accessibility**

- Google PAIR Explainability + Trust — https://pair.withgoogle.com/chapter/explainability-trust/
- NN/g: explainable AI, defaults, wizards, steppers, error messages, confirmation dialogs, progress indicators — https://www.nngroup.com/articles/explainable-ai/ · https://www.nngroup.com/videos/the-danger-of-defaults/ · https://www.nngroup.com/articles/wizards/ · https://www.nngroup.com/articles/input-steppers/ · https://www.nngroup.com/articles/error-message-guidelines/ · https://www.nngroup.com/articles/confirmation-dialog/ · https://www.nngroup.com/articles/progress-indicators/
- Baymard inline validation — https://baymard.com/blog/inline-form-validation
- van der Bles et al., communicating uncertainty — https://pmc.ncbi.nlm.nih.gov/articles/PMC6549952/
- Open Health Stack offline/sync guideline — https://developers.google.com/open-health-stack/design/offline-sync-guideline
- OSMF tile usage policy — https://operations.osmfoundation.org/policies/tiles/
- Material ML camera patterns — https://m2.material.io/design/machine-learning/object-detection-live-camera.html
- WCAG 2.2 (1.4.1, 1.4.6, 1.4.11, 2.5.5, 2.5.8) — https://www.w3.org/WAI/WCAG22/Understanding/
- GSMArena sunlight legibility — https://www.gsmarena.com/gsmarena_labs_announces_sunlit_legibility_display_test-news-4105.php
- RainCheck (wet touchscreens) — https://mynkgoel.github.io/pdfs/raincheck.pdf
- Hoober, how users hold phones — https://www.uxmatters.com/mt/archives/2013/02/how-do-users-really-hold-mobile-devices.php
- React Native accessibility — https://reactnative.dev/docs/accessibility · https://reactnative.dev/docs/accessibilityinfo

---

*Change log*

| Version | Date | Change |
| --- | --- | --- |
| 0.1 | December 6, 2026 | Initial case study from four desk-research workstreams and a heuristic audit of the uncommitted scaffold |
