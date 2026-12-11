# Linaw: CS 413 final project video script

| | |
| --- | --- |
| Course | CS 413 Advanced Software Engineering, Final Project, Part II (Presentation) |
| Target length | 7 min 20 s (limits: 3 to 10 min) |
| Style | Phone screen recordings and diagrams with voiceover. Each member gives a short face-cam clip at the start of their part. |
| Speakers | **San Gil** (front-end, UI/UX), **Busque** (full-stack), **Cuasay** (back-end). Each member speaks about the modules they built. |
| Language | ASD-STE100 Simplified Technical English (see [the notes at the end](#ste-notes)) |
| Narration | About 1,000 words, at about 140 words a minute |

## Guideline map

Each guideline item in the CS 413 Final Project brief (section IV) has a scene:

| Guideline | Scene |
| --- | --- |
| 1. Purpose, objectives, major functions | 1, 2 |
| 2. Architecture, patterns, components, SE concepts | 3, 6 |
| 3. Reused and custom components, integration, rationale | 4 |
| 4. Demonstration of the actual software | 5 |
| 5. Decisions, challenges, limitations, improvements | 7 |
| 6. All members take part | Every member has a face-cam clip, a demo part and a part of scene 7 |
| 7. 3 to 10 minutes, visual aids, diagrams, screen recordings | Visual column in each scene |

---

## Scene 1. Opening (0:00 – 0:30)

**Speaker:** San Gil, then all three members
**Visual:** All three members on camera. Title card: "Linaw: Image-based Water Assessment and Fish Habitat Suitability Mapping System". Under it: "formerly Project ISDA". Lower third for each name and role.

> **ALL:** Good day.
>
> **SAN GIL:** We are Busque, Cuasay, and San Gil, from CS 413. This is our final project, Linaw.
>
> Linaw is a mobile app for Android and iOS. It examines a photo of a water surface. Then it tells you which fish species can live in that water.
>
> Our documentation uses the old name, Project ISDA. We changed the name because the app does not identify fish from photos. "Linaw" means clarity in Filipino.

---

## Scene 2. Problem, objectives, and scope (0:30 – 1:20)

**Speaker:** San Gil (voiceover)
**Visual:** B-roll of a fishpond. Then three objective cards, one at a time. Then a split card: "Linaw does" and "Linaw does not".

> If a fishpond operator stocks the wrong fish species, the fish can grow slowly or die. Each species can live only in a specific range of temperature and salinity. Most small growers cannot buy water test equipment.
>
> Linaw has three objectives. First, it calculates the water color on the 21-step Forel-Ule scale from one photo. Second, it calculates a Habitat Suitability Index, or HSI, for five Philippine fish species. Third, it shows each survey on a map, and it exports the surveys as GeoJSON for QGIS and ArcGIS.
>
> The users are fishpond operators, LGU fisheries officers, and fisheries students.
>
> All analysis occurs on the phone, without a network connection. Linaw does not measure dissolved oxygen, pH, or chemical contaminants.

---

## Scene 3. System architecture (1:20 – 2:30)

**Speaker:** Busque (face-cam, then voiceover)
**Visual:** Face-cam for the first two sentences. Then the architecture diagram (Figure 1 of the documentation, version 1.1). Highlight each layer as the narration names it. Then animate the assessment flow.

> **BUSQUE:** I am Eon Busque, the full-stack developer. I wrote the HSI engine, the local database, and the GeoJSON export.
>
> Linaw uses a layered Model-View-Controller architecture with an offline-first repository pattern.
>
> The View layer is the React Native screens. The Controller layer is a set of TypeScript services, for example the assessment flow service. The Model layer is an SQLite database on the phone. Only the repository functions access it, with parameterized SQL.
>
> Supabase is the cloud part. We use it only for sign-in, species profile updates, and optional backup.
>
> In one assessment, the camera and location services give the photo and the GPS position. The optical service calculates the water color. The HSI engine scores the five species. Then one SQLite transaction saves the survey and its five recommendations. If one write fails, the app saves nothing.
>
> We selected this design because many fishponds have a weak mobile signal. All necessary data is on the phone. Because of this, the app operates offline.

---

## Scene 4. Reused and custom components (2:30 – 3:15)

**Speaker:** Busque (voiceover)
**Visual:** Two-column component table. Left: "Reused", with each library logo and license. Right: "Custom-built". Highlight each row as the narration names it.

> We reused five main components. React Native gives us one code base for Android and iOS. op-sqlite is a fast database that operates offline. MapLibre, with OpenFreeMap tiles, shows the map and keeps areas for offline use, at no cost.
>
> The Supabase client controls sign-in, because secure authentication is a high risk to write ourselves. Vision Camera and Skia take the photo and read its pixels.
>
> We wrote the optical analysis, the HSI engine, the GeoJSON serializer, the assessment flow, and the capture screen. No library does these tasks for Philippine fish.
>
> Each reused library is behind a thin service. Because of this, we can test or replace each library alone.

---

## Scene 5. Demonstration (3:15 – 5:45)

Record on a physical phone. Show the phone screen full size, with a small face-cam of the member who speaks.

### 5a. Sign-in and offline session (3:15 – 3:35)

**Speaker:** Cuasay
**Visual:** Face-cam for the first sentence. Then the sign-in screen. Turn on airplane mode in the control center. Close and open the app.

> **CUASAY:** I am Genesis Cuasay, the back-end developer. I wrote the authentication, the optical analysis, the species profiles, and the backup.
>
> The app keeps the Supabase session in the Keychain or the Keystore. Now I turn on airplane mode, and I open the app again. The user stays signed in.

### 5b. Geotagged photo capture (3:35 – 4:00)

**Speaker:** San Gil
**Visual:** Face-cam for the first sentence. Then the Capture screen. Point the camera at the ground to show the live hint, then at the water. Show the GPS chip until it has a fix. Tap Sunny.

> **SAN GIL:** I am Hubert San Gil, the front-end and UI/UX developer. I wrote the capture screen and the map.
>
> The user puts the water in the frame. If the frame does not show water, a hint shows immediately. The app waits for a GPS fix of 20 meters or better. Then the user selects "Sunny" or "Overcast" for the light correction.

### 5c. Optical analysis (4:00 – 4:25)

**Speaker:** Cuasay
**Visual:** The analysis scene, then the Forel-Ule result. Then a second capture that has strong sun glare, and the rejection message.

> **CUASAY:** The optical service reads only the area inside the frame, and it removes the glare pixels. The WACODI method gives the hue angle. The hue angle gives a Forel-Ule class from 1 to 21.
>
> This photo has too much glare. The app stops, asks for a new photo, and saves no data.

### 5d. Conditions and HSI results (4:25 – 4:55)

**Speaker:** Busque
**Visual:** The conditions step: enter 29 °C and 0 ppt, with "Measured" selected. Then the results step with the five ranked species and their suitability classes. Pause on the Forel-Ule note.

> **BUSQUE:** The user enters the temperature and salinity. The app records if each value is measured or assumed.
>
> The HSI is the square root of the temperature index times the salinity index. The engine puts each species in one of four classes, from highly suitable to unsuitable. Equal scores show as equal.
>
> The Forel-Ule class does not change the score. No published source connects water color to these five species.

### 5e. Survey history and GeoJSON export (4:55 – 5:12)

**Speaker:** Busque
**Visual:** The History tab. Open the new survey, add a note. Select three surveys and export. Cut to QGIS on a laptop with the three points on a basemap.

> The survey is now in History. The user can add notes to it or delete it. I export three surveys as GeoJSON, and I open the file in QGIS. The points show at the correct locations.

### 5f. GIS habitat map (5:12 – 5:30)

**Speaker:** San Gil
**Visual:** The Map tab with pins. Tap a pin to show the top species and the photo. Open Saved areas. Turn on airplane mode and move the map.

> **SAN GIL:** The Map shows each survey as a pin, with the top species and the photo. The user downloads a map area before field work. In airplane mode, the map still shows.

### 5g. Species library and backup (5:30 – 5:45)

**Speaker:** Cuasay
**Visual:** The Fish tab, then one fish detail screen with its tolerance curves. Then Settings, with the backup switch off.

> **CUASAY:** The Fish tab shows the curves that the HSI engine uses. Administrators update them in Supabase. Backup is off until the user turns it on, and the photos stay on the phone.

---

## Scene 6. Quality assurance and security (5:45 – 6:20)

**Speaker:** Cuasay (voiceover)
**Visual:** A terminal with `npm test` passing. The GitHub Actions run, all green. The test case table from the documentation. The RLS policy SQL. The traceability matrix.

> We test the logic with Jest: 556 tests in 51 test files. We also compare our optical code with a Python reference version of WACODI. GitHub Actions runs the type check, the lint, and all tests on each pull request.
>
> We tested the app with 200 surveys. If the disk becomes full during a save, the whole transaction rolls back.
>
> On the server, Row Level Security allows each user to read only their own backups. Our traceability matrix connects each requirement to its test cases.

---

## Scene 7. Decisions, challenges, limitations, and improvements (6:20 – 7:10)

Each member speaks one part, on face-cam.

### 7a. Technical decisions

**Speaker:** Cuasay
**Visual:** Face-cam, with a card: "Fork → own WACODI code" and "Turbidity → not in v1".

> **CUASAY:** Our documentation planned to fork a Forel-Ule module. All usable code was under the GPL-3.0 license. Because of this, we wrote our own code from the published equations.
>
> We also removed turbidity. No published method calculates it from one phone photo without a grey card.

### 7b. Challenges

**Speaker:** San Gil
**Visual:** Face-cam, with a card that lists the challenges.

> **SAN GIL:** On Android, the GPS search sometimes did not stop. On iOS, the Retake button closed the app. We repaired both problems.
>
> The OpenStreetMap tile server does not allow offline downloads. Because of this, we changed to OpenFreeMap.

### 7c. Limitations and improvements

**Speaker:** Busque
**Visual:** Face-cam, with two cards: "Limitations" and "Next steps".

> **BUSQUE:** The HSI uses only two values. Because of this, many species can have equal scores in fresh water. Some smooth green or brown surfaces can look like water.
>
> Next, we will do field tests at real fishponds. We will also add a grey-card turbidity mode and more species.

---

## Scene 8. Closing (7:10 – 7:20)

**Speaker:** San Gil, then all three members
**Visual:** All three members on camera. End card with the app name, the team names, and the repository URL.

> **SAN GIL:** Linaw gives fishpond operators a low-cost tool that operates offline. It also gives LGUs a map record for their plans.
>
> **ALL:** Thank you.

---

## Before you record

### The documentation and the video agree

Guideline 8 says the video must agree with the submitted Software Technical Documentation and with the software. Submit version 1.1 of the documentation (`Busque_Cuasay_San Gil_CS413_FinalProject_v1.1.docx` / `.pdf`, December 11, 2026). It matches this script and the app: the name Linaw, our own WACODI code, no turbidity, HSI from temperature and salinity only, MapLibre with OpenFreeMap, the real versions, the service layer, and the recorded test results. Version 1.0 does not match.

Two points to keep in mind:

- **Backup:** the app has the backup switch and "clear cloud backups". The upload of surveys and Restore are not finished, so the video must not show or say that surveys upload. Scene 5g only says that backup is off until the user turns it on.
- **Test numbers:** scene 6 says 556 tests in 51 test files. This was the count on December 11, 2026. Run `npm test` again before you record, and change the number if it changed.

### Check these claims on the device

- [ ] Sign-in with airplane mode works on the phone that you record (5a).
- [ ] The live "no water" hint and the glare rejection show on cue (5b, 5c).
- [ ] The GeoJSON file opens in QGIS with the points at the correct locations (5e).
- [ ] The saved map area shows in airplane mode (5f).
- [ ] The test count is still 556 tests in 51 files, and the CI run is green (6).
- [ ] The backup switch and the profile download work with your Supabase project (5g).

### Production checklist (guidelines 7, 9, 10)

- Record each voice part with a separate microphone in a quiet room. Speak at about 140 words a minute. Read one practice run with a timer before you record.
- Record the phone screen at full resolution. Turn on Do Not Disturb, and hide notifications.
- Use text of at least 24 pt in the diagrams. Show each diagram for at least 5 seconds.
- Use short cross-fades between scenes.
- Keep the final cut between 6:30 and 8:00.
- Export as 1080p MP4. Open the shared link in a private browser window before the deadline.

---

## STE notes

The narration follows the main ASD-STE100 writing rules:

- One topic in each sentence. Sentences are short: 20 words or fewer for instructions, 25 words or fewer for descriptions.
- Active voice and simple tenses.
- Words with one meaning only, from the STE approved list where possible. For example: "select", not "choose"; "necessary", not "needed"; "calculate", not "compute"; "make sure", not "ensure".
- Technical names (React Native, Supabase, Forel-Ule, GeoJSON) and technical verbs (export, download, sign in) are permitted by STE rule 1.5.
- Not more than six sentences in a paragraph.
- Some spoken parts ("Good day", "Thank you") are greetings, not technical text.

If your course or adviser checks STE strictly, run the narration through an STE checker (for example, the free trial of an STE dictionary tool), because a small number of words may still be outside the approved list.
