# Shotlist: Linaw CS 413 video board · 440 s · 120 BPM · 880 beats · 16x9

STATUS: APPROVED by the user (2026-12-11).

Scope you chose: the board (one rendered keyframe per sentence) plus nine new Lottie transition clips. No full-length render. Sound: transition SFX only, no music. The team records the narration, so there is no voiceover track; the exact narration line is the "VO" column.

Grid: 120 BPM, so 1 s = 2 beats. Without music there are no bar lines to cut on, so every cover, hit and new element lands on a half-beat (0.25 s). Rule check: something new every 2 to 4 s (each sentence brings a new element; the 22 sentences longer than 4.5 s get a second event at their midpoint); the end card holds under 2 s and keeps moving.

Design: Linaw design system v1.0 (Lagoon #00548F on paper #F4F3EE, ink #0F1E1C, Linaw Rounded). Lime #CBEA5B only on capture, progress and the forward button. No crossfades; every scene change is a Lottie cover or a hard cut on the beat.

## Lottie transitions (new, drawn with the docs/brand/lottie generator, 1920x1080, 30 fps JSON)
| Id | Name | Motion |
|---|---|---|
| L1 | School swim-by | Five species cross left to right with a foam wake; a Lagoon water body follows as the cover. |
| L2 | Wave wash | Three water bands rise past the frame with a sun-glint on the crest, then drain upward. |
| L3 | Dive-in | The camera dives into the phone screen: a Lagoon iris grows from its centre with bubbles and a leaping fish. |
| L4 | Forel-Ule sweep | 21 colour bars stagger across, fold flat as the cover, then peel off in reverse. |
| L5 | Lime ripple | Lime rings spread from the shutter point and an ink pill fills the frame. Capture moments only. |
| L6 | Pin-drop pan | A map pin drops, squashes and bounces; its ripple becomes a map-blue wipe. |
| L7 | Card hop | A milkfish hops across carrying the edge of a paper card, tinted in the next speaker colour. |
| L8 | Lens roll | The launch mark's wave rolls through the lens and swells into the end card. |
| L9 | Bubble stamp | Title bubbles rise and pop around the sub-part name. |

## Where each transition falls (15 scene boundaries)
Cover time = the beat when the screen is 100 percent covered; the scene swaps there. A clip is rendered from 1.0 s before the cover to 1.0 s after.

| # | Script time | Cover (beat) | Id | From to | Why here |
|---|---|---|---|---|---|
| 1 | 0:30.0 | 60 | L2 Wave wash | 1 to 2 | The title scene hands over to water: the pond rises. |
| 2 | 1:20.0 | 160 | L3 Dive-in | 2 to 3 | "All analysis occurs on the phone" leads into the architecture inside it. |
| 3 | 2:30.0 | 300 | L1 School swim-by | 3 to 4 | The custom tiles in scene 4 have fish under them; they swim in first. |
| 4 | 3:15.0 | 390 | L9 Bubble stamp | 4 to 5a | The demo starts: "Demonstration" stamps in bubbles. |
| 5 | 3:35.0 | 430 | L5 Lime ripple | 5a to 5b | Capture starts: the lime shutter ripple (lime stays on capture). |
| 6 | 4:00.0 | 480 | L4 Forel-Ule sweep | 5b to 5c | Optical analysis reads colour: the 21 Forel-Ule bars sweep. |
| 7 | 4:25.0 | 530 | L9 Bubble stamp | 5c to 5d | A new sub-part: "Conditions and results" bubbles. |
| 8 | 4:55.0 | 590 | L3 Dive-in | 5d to 5e | The result is saved: dive from the results into History. |
| 9 | 5:12.0 | 624 | L6 Pin-drop pan | 5e to 5f | GeoJSON points become the Map tab: the pin drops. |
| 10 | 5:30.0 | 660 | L1 School swim-by | 5f to 5g | The Fish tab: the species swim in. |
| 11 | 5:45.0 | 690 | L2 Wave wash | 5g to 6 | The phone leaves; a wave washes in the terminal and test results. |
| 12 | 6:20.0 | 760 | L7 Card hop | 6 to 7a | The face-cam parts start: Cuasay (olive #566A26 card edge). |
| 13 | 6:37.5 | 795 | L7 Card hop | 7a to 7b | San Gil takes over: the hop runs the other way (Lagoon #00548F card edge). |
| 14 | 6:51.5 | 823 | L7 Card hop | 7b to 7c | Busque takes over: the hop runs back (forest #2E5650 card edge). |
| 15 | 7:10.0 | 860 | L8 Lens roll | 7c to 8 | The mark rolls into the closing end card. |

## 1. Opening (0:00.0 to 0:30.0, beats 0 to 60)

- Ground: Lagoon brand surface #005A9C, bubbles rising
- Pictures: Face-cam trio, title card, logo build, ISDA to Linaw swap
- Lotties inside the scene: Lens-roll mark (L8 motif) builds the logo; tilapia swim loop

| # | Time | Beat | Speaker | VO (exact line) | On-screen text | Motion | Face-cam | SFX |
|---|---|---|---|---|---|---|---|---|
| 1.1 | 0:00.5 | 1 | All three | Good day. | Good day. | Three face-cam cards pop in on a bubble-lit Lagoon ground | Busque card, Cuasay card, San Gil card |  |
| 1.2 | 0:01.8 | 3.5 | San Gil | We are Busque, Cuasay, and San Gil, from CS 413. | Busque · Cuasay · San Gil, CS 413 | Lower thirds rise through masks, one per name, on the beat | Busque card, Cuasay card, San Gil card |  |
| 1.3 | 0:05.5 | 11 | San Gil | This is our final project, Linaw. | Linaw | The logo builds: wave runs through the lens, fish bobs | San Gil card |  |
| 1.4 | 0:08.0 | 16 | San Gil | Linaw is a mobile app for Android and iOS. | Android · iOS | A phone flies in from below, camera opens | off |  |
| 1.5 | 0:11.5 | 23 | San Gil | It examines a photo of a water surface. | - | The camera frames a water surface; a frame mask draws round it | off |  |
| 1.6 | 0:14.8 | 29.5 | San Gil | Then it tells you which fish species can live in that water. | 5 species | Five ranked fish fly out of the phone and settle in a row | off |  |
| 1.7 | 0:19.3 | 38.5 | San Gil | Our documentation uses the old name, Project ISDA. | Project ISDA | The old ISDA cover tilts in beside the logo | off |  |
| 1.8 | 0:22.5 | 45 | San Gil | We changed the name because the app does not identify fish from photos. | Does not identify fish | A fish photo takes a red cross; the cover slides off | off |  |
| 1.9 | 0:27.3 | 54.5 | San Gil | "Linaw" means clarity in Filipino. | Linaw = clarity | The word "Linaw" fills a Forel-Ule bar; San Gil face-cam bubble holds | San Gil bubble |  |

## 2. Problem, objectives, and scope (0:30.0 to 1:20.0, beats 60 to 160)

- Ground: Ink #0F1E1C for the pond, then paper
- Pictures: Fishpond b-roll, three objective cards, Does / Does not split
- Lotties inside the scene: Tilapia swim loop; it greys and sinks as the salinity marker leaves the green band
- Enters through: L2 Wave wash (cover at beat 60)

| # | Time | Beat | Speaker | VO (exact line) | On-screen text | Motion | Face-cam | SFX |
|---|---|---|---|---|---|---|---|---|
| 2.1 | 0:30.5 | 61 | San Gil | If a fishpond operator stocks the wrong fish species, the fish can grow slowly or die. | Wrong species | On ink: a tilapia swims, greys and sinks as its salinity marker leaves the green band | off |  |
| 2.2 | 0:37.0 | 74 | San Gil | Each species can live only in a specific range of temperature and salinity. | Temperature · salinity | Two tolerance ranges draw as bars; the fish marker sits outside them | off |  |
| 2.3 | 0:42.3 | 84.5 | San Gil | Most small growers cannot buy water test equipment. | No test kit | A water-test kit icon rises and is crossed out | off |  |
| 2.4 | 0:45.8 | 91.5 | San Gil | Linaw has three objectives. | 3 objectives | A paper circle opens from the sunk fish; the number 3 rises | off |  |
| 2.5 | 0:47.8 | 95.5 | San Gil | First, it calculates the water color on the 21-step Forel-Ule scale from one photo. | 1. Forel-Ule, 21 steps | Objective card 1 pops in; the 21-step bar sweeps in underneath | off |  |
| 2.6 | 0:53.3 | 106.5 | San Gil | Second, it calculates a Habitat Suitability Index, or HSI, for five Philippine fish species. | 2. HSI · 5 species | Card 2 pops in; five species tiles line up | off |  |
| 2.7 | 0:59.0 | 118 | San Gil | Third, it shows each survey on a map, and it exports the surveys as GeoJSON for QGIS and ArcGIS. | 3. Map · GeoJSON | Card 3 pops in; a pin drops, QGIS and ArcGIS chips follow | off |  |
| 2.8 | 1:06.5 | 133 | San Gil | The users are fishpond operators, LGU fisheries officers, and fisheries students. | Operators · LGU officers · Students | Three user cards stagger in | off |  |
| 2.9 | 1:11.0 | 142 | San Gil | All analysis occurs on the phone, without a network connection. | Works offline | A phone with the airplane glyph; the network bars fall away | off |  |
| 2.10 | 1:15.3 | 150.5 | San Gil | Linaw does not measure dissolved oxygen, pH, or chemical contaminants. | Does not measure: oxygen · pH · chemicals | Split card: "Linaw does" and "Linaw does not" slide together | off |  |

## 3. System architecture (1:20.0 to 2:30.0, beats 160 to 300)

- Ground: Paper
- Pictures: Architecture diagram (Figure 1 v1.1) with layer highlights, assessment flow tokens, SQLite transaction rows
- Lotties inside the scene: Phone Lottie frames the diagram; water Lottie under Supabase
- Enters through: L3 Dive-in (cover at beat 160)

| # | Time | Beat | Speaker | VO (exact line) | On-screen text | Motion | Face-cam | SFX |
|---|---|---|---|---|---|---|---|---|
| 3.1 | 1:20.5 | 161 | Busque | I am Eon Busque, the full-stack developer. | Eon Busque · Full-stack | Busque face-cam card; role lower third rises | Busque card |  |
| 3.2 | 1:23.8 | 167.5 | Busque | I wrote the HSI engine, the local database, and the GeoJSON export. | HSI engine · Database · GeoJSON | Three module tiles slide in beside the intro card | Busque card |  |
| 3.3 | 1:28.8 | 177.5 | Busque | Linaw uses a layered Model-View-Controller architecture with an offline-first repository pattern. | Model-View-Controller · Offline-first | The device frame draws; the three layer bands outline | off |  |
| 3.4 | 1:33.3 | 186.5 | Busque | The View layer is the React Native screens. | View: React Native screens | View band lights; screen thumbnails pop in | off |  |
| 3.5 | 1:36.8 | 193.5 | Busque | The Controller layer is a set of TypeScript services, for example the assessment flow service. | Controller: TypeScript services | Controller band lights; service chips (assessment flow) pop in | off |  |
| 3.6 | 1:42.8 | 205.5 | Busque | The Model layer is an SQLite database on the phone. | Model: SQLite on the phone | Model band lights; a database cylinder rises | off |  |
| 3.7 | 1:47.0 | 214 | Busque | Only the repository functions access it, with parameterized SQL. | Repository only · parameterized SQL | A single gate icon closes round the database; query chip slides through | off |  |
| 3.8 | 1:50.8 | 221.5 | Busque | Supabase is the cloud part. | Supabase | A cloud lifts out above the device, dashed link | off |  |
| 3.9 | 1:53.0 | 226 | Busque | We use it only for sign-in, species profile updates, and optional backup. | Sign-in · profiles · optional backup | Three labels hang off the cloud, one per item | off |  |
| 3.10 | 1:58.0 | 236 | Busque | In one assessment, the camera and location services give the photo and the GPS position. | Camera · GPS → photo + position | Token one: camera and location tiles feed a photo token | off |  |
| 3.11 | 2:04.0 | 248 | Busque | The optical service calculates the water color. | Optical → water colour | Token two moves into the optical service; FU swatch appears | off |  |
| 3.12 | 2:07.3 | 254.5 | Busque | The HSI engine scores the five species. | HSI engine → 5 scores | Token three; five score bars grow | off |  |
| 3.13 | 2:10.3 | 260.5 | Busque | Then one SQLite transaction saves the survey and its five recommendations. | One transaction: survey + 5 results | Six rows drop into SQLite one by one | off |  |
| 3.14 | 2:14.8 | 269.5 | Busque | If one write fails, the app saves nothing. | Write fails → nothing saved | One row turns red, all rows bounce back; "Saved: nothing" | Busque bubble |  |
| 3.15 | 2:18.3 | 276.5 | Busque | We selected this design because many fishponds have a weak mobile signal. | Weak signal at fishponds | Signal bars fall; the cloud dims | off |  |
| 3.16 | 2:23.3 | 286.5 | Busque | All necessary data is on the phone. | All data on the phone | The frame turns lime-edged (progress colour), data stays inside | off |  |
| 3.17 | 2:26.3 | 292.5 | Busque | Because of this, the app operates offline. | Offline | The camera dives toward the device for the next scene | Busque bubble |  |

## 4. Reused and custom components (2:30.0 to 3:15.0, beats 300 to 390)

- Ground: Paper
- Pictures: Reused vs custom-built component table, thin service sleeves
- Lotties inside the scene: Five fish swim under the custom-built tiles
- Enters through: L1 School swim-by (cover at beat 300)

| # | Time | Beat | Speaker | VO (exact line) | On-screen text | Motion | Face-cam | SFX |
|---|---|---|---|---|---|---|---|---|
| 4.1 | 2:30.5 | 301 | Busque | We reused five main components. | 5 reused components | Reused column header rises; tiles queue up | off |  |
| 4.2 | 2:32.8 | 305.5 | Busque | React Native gives us one code base for Android and iOS. | React Native | Tile flips down with a lime pulse; Android and iOS glyphs | off |  |
| 4.3 | 2:37.3 | 314.5 | Busque | op-sqlite is a fast database that operates offline. | op-sqlite | Tile flips down; offline badge | off |  |
| 4.4 | 2:40.5 | 321 | Busque | MapLibre, with OpenFreeMap tiles, shows the map and keeps areas for offline use, at no cost. | MapLibre · OpenFreeMap · no cost | Tile flips down; map thumbnail and a zero-cost chip | off |  |
| 4.5 | 2:46.5 | 333 | Busque | The Supabase client controls sign-in, because secure authentication is a high risk to write ourselves. | Supabase client · sign-in | Tile flips down; lock glyph | off |  |
| 4.6 | 2:52.3 | 344.5 | Busque | Vision Camera and Skia take the photo and read its pixels. | Vision Camera · Skia | Tile flips down twice; camera and pixel-grid glyphs | off |  |
| 4.7 | 2:56.8 | 353.5 | Busque | We wrote the optical analysis, the HSI engine, the GeoJSON serializer, the assessment flow, and the capture screen. | 5 custom-built | Custom column slides in: optical, HSI engine, GeoJSON, flow, capture screen | off |  |
| 4.8 | 3:03.5 | 367 | Busque | No library does these tasks for Philippine fish. | No library does this | Five fish swim under the custom tiles | Busque bubble |  |
| 4.9 | 3:06.8 | 373.5 | Busque | Each reused library is behind a thin service. | Thin service layer | Blue "service" sleeves snap round each reused tile | off |  |
| 4.10 | 3:10.0 | 380 | Busque | Because of this, we can test or replace each library alone. | Test or replace alone | The MapLibre tile slides out, a stand-in slides in, then the real one returns | off |  |

## 5a. Sign-in and offline session (3:15.0 to 3:35.0, beats 390 to 430)

- Ground: Paper, phone at 1.1x
- Pictures: Sign-in screen, Keychain vault, airplane mode, app reopens signed in
- Lotties inside the scene: -
- Enters through: L9 Bubble stamp (cover at beat 390)

| # | Time | Beat | Speaker | VO (exact line) | On-screen text | Motion | Face-cam | SFX |
|---|---|---|---|---|---|---|---|---|
| 5a.1 | 3:15.5 | 391 | Cuasay | I am Genesis Cuasay, the back-end developer. | Genesis Cuasay · Back-end | Cuasay face-cam card; role lower third | Cuasay card |  |
| 5a.2 | 3:18.5 | 397 | Cuasay | I wrote the authentication, the optical analysis, the species profiles, and the backup. | Auth · Optical · Species · Backup | Four module tiles stagger in beside the card | Cuasay card | pop (key into vault) |
| 5a.3 | 3:23.3 | 406.5 | Cuasay | The app keeps the Supabase session in the Keychain or the Keystore. | Keychain / Keystore | Sign in is tapped; a key flies into the vault | off |  |
| 5a.4 | 3:27.8 | 415.5 | Cuasay | Now I turn on airplane mode, and I open the app again. | Airplane mode | Quick settings drop; the airplane tile turns on; app closes to the launcher and reopens | off |  |
| 5a.5 | 3:32.3 | 424.5 | Cuasay | The user stays signed in. | Still signed in | Home appears with the greeting; a check badge pops | Cuasay bubble |  |

## 5b. Geotagged photo capture (3:35.0 to 4:00.0, beats 430 to 480)

- Ground: Paper, phone
- Pictures: Capture screen, live no-water hint, GPS chip, Sunny / Overcast
- Lotties inside the scene: Lime shutter (only lime use on a screen)
- Enters through: L5 Lime ripple (cover at beat 430)

| # | Time | Beat | Speaker | VO (exact line) | On-screen text | Motion | Face-cam | SFX |
|---|---|---|---|---|---|---|---|---|
| 5b.1 | 3:35.5 | 431 | San Gil | I am Hubert San Gil, the front-end and UI/UX developer. | Hubert San Gil · Front-end, UI/UX | San Gil face-cam card; role lower third | San Gil card |  |
| 5b.2 | 3:39.5 | 439 | San Gil | I wrote the capture screen and the map. | Capture screen · Map | Two screen thumbnails flank the phone | San Gil card |  |
| 5b.3 | 3:42.8 | 445.5 | San Gil | The user puts the water in the frame. | Put the water in the frame | Real capture screen; the bank drifts into frame, frame guide settles | off |  |
| 5b.4 | 3:46.0 | 452 | San Gil | If the frame does not show water, a hint shows immediately. | No water in frame | Live hint lifts out at 2x, then clears when the water enters | off |  |
| 5b.5 | 3:50.5 | 461 | San Gil | The app waits for a GPS fix of 20 meters or better. | GPS ±20 m or better | GPS rings tighten; "Location ready ±9 m" lifts out | off |  |
| 5b.6 | 3:55.0 | 470 | San Gil | Then the user selects "Sunny" or "Overcast" for the light correction. | Sunny · Overcast | Shutter flash (lime); the light control lifts out and toggles | off | shutter |

## 5c. Optical analysis (4:00.0 to 4:25.0, beats 480 to 530)

- Ground: Paper, phone
- Pictures: Frame mask, glare pixels, hue-angle needle over 21 FU colours, glare rejection
- Lotties inside the scene: -
- Enters through: L4 Forel-Ule sweep (cover at beat 480)

| # | Time | Beat | Speaker | VO (exact line) | On-screen text | Motion | Face-cam | SFX |
|---|---|---|---|---|---|---|---|---|
| 5c.1 | 4:00.5 | 481 | Cuasay | The optical service reads only the area inside the frame, and it removes the glare pixels. | Frame area only · glare removed | Only the framed circle stays lit; glare specks pulse and pop away | off |  |
| 5c.2 | 4:07.8 | 495.5 | Cuasay | The WACODI method gives the hue angle. | WACODI → hue angle | The hue needle swings over the 21 Forel-Ule colours | off |  |
| 5c.3 | 4:11.0 | 502 | Cuasay | The hue angle gives a Forel-Ule class from 1 to 21. | Forel-Ule class 1-21 | The marker slides to FU 9 and the class number rises | off |  |
| 5c.4 | 4:16.0 | 512 | Cuasay | This photo has too much glare. | Too much glare | A glare photo takes a red frame | off |  |
| 5c.5 | 4:19.0 | 518 | Cuasay | The app stops, asks for a new photo, and saves no data. | Retake · nothing saved | The app's own error lifts out, Retake is tapped | off |  |

## 5d. Conditions and HSI results (4:25.0 to 4:55.0, beats 530 to 590)

- Ground: Paper, phone
- Pictures: Conditions stepper (29 C, 0 ppt, Measured), HSI formula, ranked species list
- Lotties inside the scene: Species illustrations on tinted tiles
- Enters through: L9 Bubble stamp (cover at beat 530)

| # | Time | Beat | Speaker | VO (exact line) | On-screen text | Motion | Face-cam | SFX |
|---|---|---|---|---|---|---|---|---|
| 5d.1 | 4:25.5 | 531 | Busque | The user enters the temperature and salinity. | 29 °C · 0 ppt | Pond tapped; temperature stepper counts to 29.0 | off |  |
| 5d.2 | 4:28.8 | 537.5 | Busque | The app records if each value is measured or assumed. | Measured · Assumed | Measured tapped; the ASSUMED caps label sits beside the other value | off |  |
| 5d.3 | 4:32.8 | 545.5 | Busque | The HSI is the square root of the temperature index times the salinity index. | HSI = √(T × S) | The formula assembles with the Bangus example | off |  |
| 5d.4 | 4:38.5 | 557 | Busque | The engine puts each species in one of four classes, from highly suitable to unsuitable. | 4 classes | Save and score turns into the ranked list; the four classes stack in with glyphs | off |  |
| 5d.5 | 4:44.5 | 569 | Busque | Equal scores show as equal. | Equal scores show as equal | The tie banner lifts out; three equal fish line up | off |  |
| 5d.6 | 4:46.8 | 573.5 | Busque | The Forel-Ule class does not change the score. | FU class does not change the score | Provenance row slides up; pause on the Forel-Ule note | Busque bubble |  |
| 5d.7 | 4:50.3 | 580.5 | Busque | No published source connects water color to these five species. | No published source | The note card holds; a micro push in | Busque bubble |  |

## 5e. Survey history and GeoJSON export (4:55.0 to 5:12.0, beats 590 to 624)

- Ground: Paper, then laptop
- Pictures: History, notes, three selected surveys, export, QGIS points on a basemap
- Lotties inside the scene: -
- Enters through: L3 Dive-in (cover at beat 590)

| # | Time | Beat | Speaker | VO (exact line) | On-screen text | Motion | Face-cam | SFX |
|---|---|---|---|---|---|---|---|---|
| 5e.1 | 4:55.5 | 591 | Busque | The survey is now in History. | History | History list; the new survey pulses | off |  |
| 5e.2 | 4:58.5 | 597 | Busque | The user can add notes to it or delete it. | Notes · Delete | Detail slides in, a note types itself, Delete pulses | off | tick (typing) |
| 5e.3 | 5:02.8 | 605.5 | Busque | I export three surveys as GeoJSON, and I open the file in QGIS. | Export 3 → GeoJSON | Select, three ticks, Export; the file flies to a laptop and QGIS opens | off |  |
| 5e.4 | 5:08.3 | 616.5 | Busque | The points show at the correct locations. | Points at correct locations | Three points drop onto a basemap | off |  |

## 5f. GIS habitat map (5:12.0 to 5:30.0, beats 624 to 660)

- Ground: Map-blue to paper
- Pictures: Map tab with pins, survey photo sheet, Saved areas, airplane-mode offline chip
- Lotties inside the scene: -
- Enters through: L6 Pin-drop pan (cover at beat 624)

| # | Time | Beat | Speaker | VO (exact line) | On-screen text | Motion | Face-cam | SFX |
|---|---|---|---|---|---|---|---|---|
| 5f.1 | 5:12.5 | 625 | San Gil | The Map shows each survey as a pin, with the top species and the photo. | Pins · top species · photo | Pin-drop pan: five big pins bounce onto the map; a pin lifts out at 4x with its photo | off |  |
| 5f.2 | 5:20.5 | 641 | San Gil | The user downloads a map area before field work. | Saved areas | The area downloads to 100 percent | off |  |
| 5f.3 | 5:25.5 | 651 | San Gil | In airplane mode, the map still shows. | Works in airplane mode | Airplane on; the offline chip lifts out while the map pans | San Gil bubble |  |

## 5g. Species library and backup (5:30.0 to 5:45.0, beats 660 to 690)

- Ground: Paper
- Pictures: Fish tab, Bangus tolerance curves, Supabase profile update, Settings backup switch off
- Lotties inside the scene: Milkfish page Lottie
- Enters through: L1 School swim-by (cover at beat 660)

| # | Time | Beat | Speaker | VO (exact line) | On-screen text | Motion | Face-cam | SFX |
|---|---|---|---|---|---|---|---|---|
| 5g.1 | 5:30.5 | 661 | Cuasay | The Fish tab shows the curves that the HSI engine uses. | Fish tab · tolerance curves | Fish tab to Bangus; both curves draw on beside the phone | off |  |
| 5g.2 | 5:35.3 | 670.5 | Cuasay | Administrators update them in Supabase. | Administrators update in Supabase | A profile update flies from Supabase into the phone | off |  |
| 5g.3 | 5:37.8 | 675.5 | Cuasay | Backup is off until the user turns it on, and the photos stay on the phone. | Backup off by default · photos stay | Settings slides in; the backup row lifts out, switched off | off |  |

## 6. Quality assurance and security (5:45.0 to 6:20.0, beats 690 to 760)

- Ground: Dark #0A1312
- Pictures: Terminal npm test, CI checks, 200 survey cards, RLS SQL, traceability grid
- Lotties inside the scene: -
- Enters through: L2 Wave wash (cover at beat 690)

| # | Time | Beat | Speaker | VO (exact line) | On-screen text | Motion | Face-cam | SFX |
|---|---|---|---|---|---|---|---|---|
| 6.1 | 5:45.5 | 691 | Cuasay | We test the logic with Jest: 556 tests in 51 test files. | 556 tests · 51 files | Terminal prints test files; counters run to 51 and 556 | off |  |
| 6.2 | 5:50.5 | 701 | Cuasay | We also compare our optical code with a Python reference version of WACODI. | Python reference of WACODI | Python rings and TypeScript dots land on the same points | off |  |
| 6.3 | 5:55.5 | 711 | Cuasay | GitHub Actions runs the type check, the lint, and all tests on each pull request. | Type check · lint · tests | Three CI checks spin and turn green | off | pop x3 (checks) |
| 6.4 | 6:01.5 | 723 | Cuasay | We tested the app with 200 surveys. | 200 surveys | 200 survey cards fan out | off |  |
| 6.5 | 6:04.3 | 728.5 | Cuasay | If the disk becomes full during a save, the whole transaction rolls back. | Disk full → rollback | The disk bar fills red; rows bounce back | off |  |
| 6.6 | 6:09.5 | 739 | Cuasay | On the server, Row Level Security allows each user to read only their own backups. | Row Level Security | User A's rows light, B's rows lock; RLS SQL types in | Cuasay bubble |  |
| 6.7 | 6:15.3 | 750.5 | Cuasay | Our traceability matrix connects each requirement to its test cases. | Traceability matrix | The requirement-to-test grid ticks fill | off |  |

## 7a. Technical decisions (6:20.0 to 6:37.3, beats 760 to 794.5)

- Ground: Paper, face-cam left
- Pictures: Plan card, GPL-3.0 stamp, own-code card, Turbidity card
- Lotties inside the scene: -
- Enters through: L7 Card hop (cover at beat 760)

| # | Time | Beat | Speaker | VO (exact line) | On-screen text | Motion | Face-cam | SFX |
|---|---|---|---|---|---|---|---|---|
| 7a.1 | 6:20.5 | 761 | Cuasay | Our documentation planned to fork a Forel-Ule module. | Plan: fork a Forel-Ule module | Cuasay face-cam left; the plan card slides in | Cuasay card |  |
| 7a.2 | 6:23.5 | 767 | Cuasay | All usable code was under the GPL-3.0 license. | GPL-3.0 only | The GPL stamp slams on the card | Cuasay card | slam (stamp) |
| 7a.3 | 6:26.5 | 773 | Cuasay | Because of this, we wrote our own code from the published equations. | Fork → own WACODI code | The own-code card replaces it; equations line draws | Cuasay card |  |
| 7a.4 | 6:30.5 | 781 | Cuasay | We also removed turbidity. | Turbidity → not in v1 | Turbidity card slides in | Cuasay card |  |
| 7a.5 | 6:32.3 | 784.5 | Cuasay | No published method calculates it from one phone photo without a grey card. | Needs a grey card | A grey card icon appears and is crossed out | Cuasay card |  |

## 7b. Challenges (6:37.3 to 6:51.5, beats 794.5 to 823)

- Ground: Paper, face-cam right
- Pictures: Challenge cards (Android GPS, iOS Retake, tile server) with Repaired and OpenFreeMap badges
- Lotties inside the scene: -
- Enters through: L7 Card hop (cover at beat 795)

| # | Time | Beat | Speaker | VO (exact line) | On-screen text | Motion | Face-cam | SFX |
|---|---|---|---|---|---|---|---|---|
| 7b.1 | 6:38.0 | 796 | San Gil | On Android, the GPS search sometimes did not stop. | Android: GPS did not stop | San Gil face-cam right; challenge card 1 slides in from the left | San Gil card |  |
| 7b.2 | 6:41.0 | 802 | San Gil | On iOS, the Retake button closed the app. | iOS: Retake closed the app | Challenge card 2 slides in | San Gil card |  |
| 7b.3 | 6:43.8 | 807.5 | San Gil | We repaired both problems. | Repaired | A "Repaired" badge pops on both cards | San Gil card |  |
| 7b.4 | 6:45.3 | 810.5 | San Gil | The OpenStreetMap tile server does not allow offline downloads. | OSM: no offline tiles | Challenge card 3 slides in | San Gil card |  |
| 7b.5 | 6:48.5 | 817 | San Gil | Because of this, we changed to OpenFreeMap. | OpenFreeMap | The OpenFreeMap badge pops on the card | San Gil card |  |

## 7c. Limitations and improvements (6:51.5 to 7:10.0, beats 823 to 860)

- Ground: Paper, face-cam left
- Pictures: Limitations and Next steps cards filling line by line
- Lotties inside the scene: -
- Enters through: L7 Card hop (cover at beat 823)

| # | Time | Beat | Speaker | VO (exact line) | On-screen text | Motion | Face-cam | SFX |
|---|---|---|---|---|---|---|---|---|
| 7c.1 | 6:52.0 | 824 | Busque | The HSI uses only two values. | Limitations | Busque face-cam left; Limitations card fills line one | Busque card |  |
| 7c.2 | 6:54.5 | 829 | Busque | Because of this, many species can have equal scores in fresh water. | Equal scores in fresh water | Line two fills | Busque card |  |
| 7c.3 | 6:58.8 | 837.5 | Busque | Some smooth green or brown surfaces can look like water. | Smooth green or brown looks like water | Line three fills | Busque card |  |
| 7c.4 | 7:02.3 | 844.5 | Busque | Next, we will do field tests at real fishponds. | Next steps | Next steps card slides in; line one: field tests | Busque card |  |
| 7c.5 | 7:05.5 | 851 | Busque | We will also add a grey-card turbidity mode and more species. | Grey-card turbidity · more species | Lines two and three fill | Busque card |  |

## 8. Closing (7:10.0 to 7:20.0, beats 860 to 880)

- Ground: Brand surface #005A9C
- Pictures: Logo lockup, three face-cams, team names, repository line
- Lotties inside the scene: Mark wave rolls once, then holds moving (micro push)
- Enters through: L8 Lens roll (cover at beat 860)

| # | Time | Beat | Speaker | VO (exact line) | On-screen text | Motion | Face-cam | SFX |
|---|---|---|---|---|---|---|---|---|
| 8.1 | 7:10.5 | 861 | San Gil | Linaw gives fishpond operators a low-cost tool that operates offline. | Linaw | Lens roll lands the logo lockup on brand blue; three face-cams pop in below | Busque card, Cuasay card, San Gil card |  |
| 8.2 | 7:14.5 | 869 | San Gil | It also gives LGUs a map record for their plans. | Busque · Cuasay · San Gil | Names rise one by one; the repository line follows | Busque card, Cuasay card, San Gil card |  |
| 8.3 | 7:18.3 | 876.5 | All three | Thank you. | Thank you. | End card holds under 2 s with a micro push; mark keeps moving | Busque card, Cuasay card, San Gil card |  |

## Sound
Synthesized in code (sfx.mjs), declared in timeline.json: a soft whoosh on every cover entry (peak on the cover beat), bubble pops on L3 and L9, a lime shutter click on L5 and 5b.6, ticks while the note types, a stamp slam on the GPL card. Mix at -14 LUFS, true peak at most -1 dBTP, for the transition clips only. The narration needs headroom: SFX sit 12 dB under speech level and are deliberately small.

## Decisions for you
1. L7 (Card hop) runs three times in a row at 6:20, 6:37.5 and 6:51.5. I kept it because the three face-cam parts are one run, and each hop changes direction and card colour. Say if you want three different covers instead.
2. 397.3 s is snapped to 397.5 s (beat 795) so the cover lands on a beat. The storyboard times shift by 0.2 s there.
3. Scene 1 uses a Lagoon brand-surface ground (as in the old board). Scene 2 starts on ink for the fishpond, not paper, so the first Lottie (L2) has a clear colour change to cover.
4. Face-cams are dashed placeholders until the real clips exist.

## Open questions
- None blocking. Reply "approved" and I will author the nine Lotties, build the film, run the critique rounds and rebuild docs/STORYBOARD_7MIN.html.
