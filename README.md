<p align="center">
  <img src="docs/readme/banner.png" alt="Linaw logo on a blue backdrop with the five fish species" width="100%">
</p>

<p align="center">
  <b>Image-based Water Assessment and Fish Habitat Suitability Mapping System</b><br>
  An offline-first mobile application for Android and iOS.
</p>

<p align="center">
  <a href="https://github.com/hubertsangil/project_isda/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/hubertsangil/project_isda?label=release"></a>
  <a href="https://github.com/hubertsangil/project_isda/actions/workflows/ci.yml"><img alt="CI status" src="https://github.com/hubertsangil/project_isda/actions/workflows/ci.yml/badge.svg"></a>
  <img alt="Platforms" src="https://img.shields.io/badge/platform-Android%20%7C%20iOS-0072B2">
  <img alt="React Native" src="https://img.shields.io/badge/React%20Native-0.88.1-005A9C">
</p>

---

## Contents

1. [Overview](#1-overview)
2. [Screenshots](#2-screenshots)
3. [Features](#3-features)
4. [How an assessment works](#4-how-an-assessment-works)
5. [Science model](#5-science-model)
6. [Architecture](#6-architecture)
7. [Data model](#7-data-model)
8. [Offline use and cloud backup](#8-offline-use-and-cloud-backup)
9. [Repository layout](#9-repository-layout)
10. [Install the APK](#10-install-the-apk)
11. [Build from the source code](#11-build-from-the-source-code)
12. [Tests and continuous integration](#12-tests-and-continuous-integration)
13. [Limits of the application](#13-limits-of-the-application)
14. [Documents](#14-documents)
15. [Team](#15-team)

---

## 1. Overview

*Linaw* is the Filipino word for "clarity", as in clear water.

Linaw helps fishpond operators, fisheries staff and students to assess a body of water. The user takes a photograph of the water surface. The application then does these steps:

1. It records the GPS position of the photograph.
2. It calculates the colour of the water on the phone. The scale is the Forel-Ule (FU) scale, from class 1 (blue) to class 21 (brown).
3. It asks for the water temperature and the salinity.
4. It calculates a Habitat Suitability Index (HSI) for five fish species.
5. It shows the five species in a ranked list, from the most suitable to the least suitable.
6. It saves the survey on the phone and shows it on a map.

All these steps operate without an internet connection. You must sign in online one time before you can use the application offline.

**The five species**

| Local name | Common name | Scientific name |
| --- | --- | --- |
| Tilapia | Nile Tilapia | *Oreochromis niloticus* |
| Bangus | Milkfish | *Chanos chanos* |
| Hito | African Catfish | *Clarias gariepinus* |
| Dalag | Striped Snakehead | *Channa striata* |
| Carpa | Common Carp | *Cyprinus carpio* |

---

## 2. Screenshots

The screenshots show the application screens. The data in the screenshots is sample data.

### 2.1 Start and capture

| Sign in | Home | Photo tips | Photo review |
| :---: | :---: | :---: | :---: |
| <img src="docs/readme/auth.png" width="200" alt="Sign-in screen"> | <img src="docs/readme/home.png" width="200" alt="Home screen"> | <img src="docs/readme/photoTips.png" width="200" alt="Photo tips screen"> | <img src="docs/readme/review.png" width="200" alt="Photo review screen"> |

### 2.2 Assessment

| Water conditions | Ranked results | Rejected photo | Survey detail |
| :---: | :---: | :---: | :---: |
| <img src="docs/readme/conditions.png" width="200" alt="Water conditions screen"> | <img src="docs/readme/results.png" width="200" alt="Assessment results screen"> | <img src="docs/readme/glare.png" width="200" alt="Rejected photo screen"> | <img src="docs/readme/detail.png" width="200" alt="Survey detail screen"> |

### 2.3 Records, map and species

| History | Habitat map | Saved offline areas | Fish list |
| :---: | :---: | :---: | :---: |
| <img src="docs/readme/history.png" width="200" alt="History screen"> | <img src="docs/readme/map.png" width="200" alt="Map screen"> | <img src="docs/readme/areas.png" width="200" alt="Saved areas screen"> | <img src="docs/readme/fishTab.png" width="200" alt="Fish list screen"> |

| Fish detail | Settings |
| :---: | :---: |
| <img src="docs/readme/fishTilapia.png" width="200" alt="Fish detail screen"> | <img src="docs/readme/settingsOn.png" width="200" alt="Settings screen"> |

---

## 3. Features

| ID | Feature | What it does |
| --- | --- | --- |
| F-01 | Authentication and offline session | Sign-up, email confirmation, sign-in, sign-out and password reset through Supabase Auth. The session token is kept in the Keychain (iOS) or the Keystore (Android). After the first sign-in, the application operates offline. |
| F-02 | Geotagged photo capture | The rear camera shows a framing guide. A live hint tells the user when the frame does not show water. The GPS fix must have an accuracy of 20 m or better. The GPS search stops after 30 seconds. |
| F-03 | Optical water analysis | The phone calculates the hue angle and the FU class of the water. The photo does not go to a server. The application rejects photos with too much glare or too little light. |
| F-04 | HSI species recommendation | The application calculates a suitability index for temperature and for salinity. Then it calculates the HSI and ranks the five species. |
| F-05 | Survey records | The application saves each survey and its five results in one database transaction. The user can read, add notes to and delete surveys. |
| F-06 | Habitat map | The map shows each survey as a marker. The marker colour and symbol show the suitability. The user can save map areas for offline use. |
| F-07 | GeoJSON export | The user can export selected surveys as an RFC 7946 GeoJSON file. Desktop GIS applications, for example QGIS, can open this file. |
| F-08 | Species profile library | The application contains five species profiles with their sources. When the phone is online, it can download newer profiles. It checks each new profile before it uses it. |
| F-09 | Cloud backup and restore | Backup is optional and is off by default. It sends survey records only. It never sends photos. |

Other functions:

- Privacy information, an account deletion request and controls for the data on the phone.
- Light mode, dark mode and a mode that follows the phone setting.
- Support for screen readers and large text. Each suitability class has a word and a symbol, not only a colour.
- Haptic feedback on important events.

---

## 4. How an assessment works

### 4.1 User journey

```mermaid
flowchart LR
    A([Open Capture]) --> B[Aim at the water<br/>live framing hint]
    B --> C[Take the photo<br/>and get a GPS fix]
    C --> D{Photo usable?}
    D -->|"No: glare, dark or no water"| R[Show the problem<br/>and delete the photo]
    R --> B
    D -->|Yes| E[Select sunny<br/>or overcast sky]
    E --> F[Calculate the FU class<br/>on the phone]
    F --> G[Confirm the water body,<br/>temperature and salinity]
    G --> H[Calculate the HSI<br/>for five species]
    H --> I[(Save the survey and<br/>five results in one transaction)]
    I --> J([Show the ranked results])
    J --> K[History and Map]
```

### 4.2 Workflow states

The assessment flow is a state machine. A rejected, cancelled or failed assessment saves no rows in the database.

```mermaid
stateDiagram-v2
    [*] --> Idle
    Idle --> Acquiring: shutter
    Acquiring --> Analyzing: photo and GPS fix
    Analyzing --> AwaitingParameters: FU class accepted
    AwaitingParameters --> Scoring: values confirmed
    Scoring --> Saving
    Saving --> Saved: transaction committed
    Saved --> [*]

    Acquiring --> Rejected: no fix or accuracy over 20 m
    Analyzing --> Rejected: glare, dark or no water
    Acquiring --> Cancelled
    AwaitingParameters --> Cancelled: retake
    Saving --> Failed: rollback
    Rejected --> Idle: retake
    Cancelled --> Idle
    Failed --> AwaitingParameters: retry
```

### 4.3 Input rules

| Input | Rule |
| --- | --- |
| Temperature | 0 to 45 °C. The default is 28 °C. The application marks a default value as "Assumed". |
| Salinity | 0 to 40 ppt. The default is 0 ppt (fresh water). The application marks a default value as "Assumed". |
| Water body | Pond, river, lake or coastal. |
| Sky | Sunny or overcast. This selects the illumination correction. |
| GPS accuracy | 20 m or better. The search stops after 30 seconds. |
| Notes | 500 characters maximum. |

---

## 5. Science model

The full model is in [docs/SCIENCE_MODEL.md](docs/SCIENCE_MODEL.md). This section gives a summary.

### 5.1 Optical analysis (`optics-wacodi-1`)

The application uses its own implementation of the WACODI method (Novoa et al., 2015). The FU table comes from Novoa et al. (2013).

```mermaid
flowchart TD
    P[Photo region inside the framing guide] --> S1[Decode to 8-bit sRGB<br/>and correct the orientation]
    S1 --> S2[Remove clipped pixels<br/>channel at 0 or 255]
    S2 --> Q{Glare ratio over 0.40<br/>or dark ratio over 0.40?}
    Q -- Yes --> X[Reject: retake the photo]
    Q -- No --> S3[Linearise with the sRGB curve]
    S3 --> S4[Convert to CIE XYZ]
    S4 --> S5[Bradford correction<br/>sunny or overcast]
    S5 --> S6[Chromaticity x, y<br/>and hue angle]
    S6 --> S7[Split into tiles and keep<br/>the tiles that pass the water rules]
    S7 --> T{Any tile passes?}
    T -- No --> X
    T -- Yes --> S8[Lowest median hue<br/>of the accepted tiles]
    S8 --> FU[FU class 1 to 21]
```

The FU class shows the water appearance only. It does not change the HSI, because no published source connects FU to the suitability of these species.

The executable reference is [docs/science/wacodi_reference.py](docs/science/wacodi_reference.py). The TypeScript code must pass the same test values.

### 5.2 Habitat Suitability Index (`hsi-ts-1`)

Each species has one suitability curve for temperature and one for salinity. Each curve is a piecewise-linear line through cited points. A suitability index (SI) is a value from 0 to 1.

<p align="center">
  <img src="docs/readme/si-temperature.svg" alt="Temperature suitability curves for the five species" width="720">
</p>

<p align="center">
  <img src="docs/readme/si-salinity.svg" alt="Salinity suitability curves for the five species" width="720">
</p>

The HSI is the geometric mean of the two indices:

```
HSI = (SI_temperature x SI_salinity) ^ (1/2)
```

If one index is zero, the HSI is zero. The application assigns a class from the HSI before it rounds the value:

| HSI | Class | Symbol in the application |
| --- | --- | --- |
| 0.75 or more | Highly suitable | Green check mark |
| 0.50 to less than 0.75 | Moderately suitable | Blue half circle |
| 0.25 to less than 0.50 | Marginally suitable | Orange triangle |
| Less than 0.25 | Unsuitable | Red cross |

Species with equal scores keep a fixed order, and the application shows them as equally suitable. If all scores are zero, the application shows a "no suitable species" message.

Each saved result keeps the model version, the profile version and the two indices. The application never calculates a saved result again.

---

## 6. Architecture

### 6.1 System context

```mermaid
flowchart LR
    U((Field user)) --> APP

    subgraph Phone
        APP[Linaw app<br/>React Native]
        CAM[Camera]
        GPS[GPS]
        DB[(SQLite<br/>op-sqlite)]
        FS[(Photo files)]
        KS[(Keychain or<br/>Keystore)]
        TC[(Offline map tiles)]
        APP --- CAM
        APP --- GPS
        APP --- DB
        APP --- FS
        APP --- KS
        APP --- TC
    end

    subgraph Cloud services
        AUTH[Supabase Auth]
        PG[(Supabase Postgres<br/>profiles and backups)]
        OFM[OpenFreeMap<br/>vector tiles]
    end

    APP -- sign-in, token refresh --> AUTH
    APP -- optional backup, restore,<br/>profile updates --> PG
    APP -- map tiles when online --> OFM
    APP -- GeoJSON file --> GIS[Desktop GIS<br/>for example QGIS]
```

### 6.2 Modules

The arrows show the direction of each dependency. A provider module does not call the workflow or the screens.

```mermaid
flowchart TD
    UI[Screens and components<br/>src/screens, src/components]
    WF[assessment-workflow<br/>services/assessment]
    ID[identity<br/>app/auth, services/auth]
    CAP[capture<br/>services/capture]
    OPT[optical-analysis<br/>opticalAnalysis, liveFraming]
    REC[recommendations<br/>hsiEngine, scoreAssessmentV2]
    SP[species-profiles<br/>seed, download, update]
    LD[local-data<br/>schema v2, save, read, delete]
    MAP[habitat-map<br/>services/map]
    EXP[geojson-export<br/>services/export]
    BK[cloud-backup<br/>services/backup]

    UI --> WF
    UI --> MAP
    UI --> EXP
    UI --> BK
    UI --> SP
    WF --> ID
    WF --> CAP
    WF --> OPT
    WF --> REC
    WF --> LD
    REC --> SP
    SP --> LD
    MAP --> LD
    EXP --> LD
    BK --> ID
    BK --> LD
    BK --> SP
```

### 6.3 Technology

| Area | Technology |
| --- | --- |
| Framework | React Native 0.88.1, React 19.3, TypeScript, New Architecture, Hermes |
| Navigation | React Navigation 7 (native stack and bottom tabs) |
| Camera | react-native-vision-camera 5 with frame worklets |
| Image decoding | react-native-nitro-image |
| Location | @react-native-community/geolocation |
| Local database | @op-engineering/op-sqlite |
| Secure storage | react-native-keychain |
| Map | MapLibre Native through @maplibre/maplibre-react-native, OpenFreeMap tiles |
| Graphics and motion | @shopify/react-native-skia, react-native-reanimated 4, Lottie pictures drawn by Skia (Skottie) |
| Cloud | Supabase (Auth and Postgres with row-level security) |
| Share and files | react-native-share, react-native-fs |
| Tests | Jest, react-test-renderer, Python reference tests, SQL policy tests |

### 6.4 Navigation

```mermaid
flowchart TD
    Root[Root navigator] --> Auth[Auth stack<br/>sign in, sign up, reset]
    Root --> Main[Main navigator]
    Main --> Tabs[Tab bar]
    Tabs --> Home
    Tabs --> Map
    Tabs --> Capture[Capture button]
    Tabs --> History
    Tabs --> Fish
    Capture --> Flow[Assessment flow<br/>camera, review, conditions, results]
    History --> Detail[Survey detail]
    Fish --> FishDetail[Fish detail]
    Map --> Areas[Saved offline areas]
    Home --> Settings
    Settings --> Privacy
    Settings --> CantMeasure[What Linaw cannot measure]
    Home --> Tips[Photo tips]
```

---

## 7. Data model

The local database uses schema version 2. Each survey has exactly five recommendation rows.

```mermaid
erDiagram
    SPECIES_PROFILE ||--o{ RECOMMENDATION : "scores"
    SURVEY ||--|{ RECOMMENDATION : "has five"
    SURVEY ||--o| PHOTO : "references"
    SURVEY ||--o| SYNC_STATE : "tracks"

    SURVEY {
        uuid id PK
        string owner_uid
        datetime captured_at_utc
        float latitude
        float longitude
        float gps_accuracy_m
        float hue_angle
        int fu_class
        string illumination
        float temperature_c
        float salinity_ppt
        string water_body
        string notes
    }
    RECOMMENDATION {
        uuid survey_id FK
        string species_id FK
        float hsi
        string class
        int rank
        float si_temperature
        float si_salinity
        string model_version
        int profile_version
    }
    SPECIES_PROFILE {
        string id PK
        string common_name
        string local_name
        string scientific_name
        json temperature_curve
        json salinity_curve
        int version
    }
    PHOTO {
        string local_path
        bool available
    }
    SYNC_STATE {
        string state
        int revision
        datetime last_sync_at
    }
```

The diagram shows the logical records. The physical schema is in `ISDA/src/services/createSchemaV2.ts`.

The cloud schema is in [supabase/migrations](supabase/migrations). It contains these tables:

| Table | Purpose |
| --- | --- |
| `species_profiles` | Versioned master profiles. Only an administrator can publish a new version. Nobody can edit a published version. |
| `survey_backups` | Survey records and results of each user. Row-level security permits access to the owner only. |
| `backup_accounts` | The backup state of each account. |
| `account_deletion_requests` | Requests to delete an account. |

---

## 8. Offline use and cloud backup

### 8.1 Offline use

After the first sign-in, these functions operate in airplane mode:

- Capture, analysis, scoring and save.
- History, notes and delete.
- The map markers. The base map shows only the areas that you saved before.
- GeoJSON export.

A new installation cannot do the first sign-in offline.

### 8.2 Backup and restore

The rules are in [docs/DATA_POLICY.md](docs/DATA_POLICY.md).

```mermaid
sequenceDiagram
    autonumber
    actor User
    participant App as Linaw app
    participant DB as SQLite on the phone
    participant Auth as Supabase Auth
    participant API as Supabase backup functions

    User->>App: Turn on "Back up survey records"
    App->>DB: Read pending changes of this account
    App->>Auth: Refresh the session if necessary
    Auth-->>App: Valid token
    loop Batches of 50 records
        App->>API: backup_* call with record and revision
        API-->>App: Acknowledged revision
        App->>DB: Mark this revision as synced
    end
    Note over App,API: Photos and photo paths are never sent.
    Note over App,API: A failed backup does not change the local survey.
    App->>API: Retry after 5 s, 30 s and 2 min if a transient error occurs
```

Important rules:

- An upload with the same survey ID does not make a second record.
- A deletion is stronger than an edit. A deleted survey does not come back on restore.
- A restore downloads only the records of the signed-in user. It does not replace newer local data.
- A restored survey has no photo. The application shows that the photo is not available.

---

## 9. Repository layout

```
project_isda/
├── ISDA/                    React Native application
│   ├── App.tsx
│   ├── android/             Android project
│   ├── ios/                 iOS project
│   ├── scripts/             postinstall patches
│   ├── __tests__/
│   └── src/
│       ├── app/             navigation, auth and backup state
│       ├── assets/lottie/   animated pictures
│       ├── components/      shared UI components
│       ├── config/          runtime configuration checks
│       ├── screens/         one folder for each screen
│       ├── services/        capture, optics, HSI, database, map, export, backup
│       ├── theme/           colours, type, motion, haptics, accessibility
│       └── types/
├── supabase/                cloud migrations and SQL policy tests
├── docs/                    product, science, data and design documents
│   ├── science/             WACODI reference implementation and tests
│   ├── brand/               logo, icon, fonts and pictures
│   └── readme/              pictures for this README
├── PRD.md                   product requirements document
└── .github/workflows/       continuous integration
```

---

## 10. Install the APK

1. Go to the [latest release](https://github.com/hubertsangil/project_isda/releases/latest).
2. Download the file `Linaw-v1.0.0.apk` to your Android phone.
3. Open the file.
4. If Android shows a warning about unknown applications, permit your browser or file manager to install it.
5. Open Linaw and sign in.

**Requirements**

- Android 7.0 (API level 24) or later.
- An ARM processor (`arm64-v8a` or `armeabi-v7a`). Most phones have this processor.
- A rear camera and GPS.
- An internet connection for the first sign-in.

> **Note:** The release APK has a development signing key. Android can show a warning. Do not use this APK for a store release.

---

## 11. Build from the source code

### 11.1 Requirements

| Tool | Version |
| --- | --- |
| Node.js | 22.11.0 or later |
| JDK | 17 or later |
| Android SDK | compileSdk 37, targetSdk 36, minSdk 24, build tools 37.0.0 |
| Android NDK | 27.1.12297006 |
| Xcode and CocoaPods | For iOS builds only (macOS) |

### 11.2 Install and configure

1. Get the source code:

   ```sh
   git clone https://github.com/hubertsangil/project_isda.git
   cd project_isda/ISDA
   ```

2. Install the packages:

   ```sh
   npm ci
   ```

3. Copy the configuration file:

   ```sh
   cp .env.example .env
   ```

4. Write your `SUPABASE_URL` and `SUPABASE_ANON_KEY` in `.env`.

> **Warning:** Use the public anon key only. Do not put a `service_role` key in the application or in `.env`.

5. Apply the cloud migrations. Refer to [supabase/README.md](supabase/README.md).

### 11.3 Run the development build

1. Start Metro:

   ```sh
   npm start -- --reset-cache
   ```

2. In a second terminal, connect an Android device or start an emulator.
3. Install and start the application:

   ```sh
   npm run android
   ```

For iOS, run `bundle exec pod install` in `ISDA/ios`, then run `npm run ios`.

### 11.4 Build a release APK

1. Go to the Android folder:

   ```sh
   cd android
   ```

2. Build the APK:

   ```sh
   ./gradlew assembleRelease -PreactNativeArchitectures=armeabi-v7a,arm64-v8a
   ```

3. Get the APK from `ISDA/android/app/build/outputs/apk/release/app-release.apk`.

For a store release, make your own signing key first. Refer to the React Native guide "Publishing to Google Play Store".

More build information is in [ISDA/README.md](ISDA/README.md) and [docs/feasibility.md](docs/feasibility.md).

---

## 12. Tests and continuous integration

Run these commands in the `ISDA` folder:

```sh
npm run typecheck
npm run lint
npm test -- --watchAll=false
```

The tests include:

- Unit tests for the optical analysis, the HSI engine, the database, capture, map, export and backup services.
- Screen and component tests.
- Python reference tests for WACODI: `python -m pytest docs/science/test_wacodi_reference.py`.
- SQL tests for the row-level security of the backup tables: `supabase/tests/run-db-tests.sh`.

GitHub Actions runs the typecheck, the lint and the unit tests for each pull request and each push to `main`. Refer to [.github/workflows/ci.yml](.github/workflows/ci.yml).

The iOS device test report is in [docs/QA_VERIFICATION_IOS.md](docs/QA_VERIFICATION_IOS.md).

---

## 13. Limits of the application

Linaw gives an estimate. It is not a laboratory test.

- The application does not measure dissolved oxygen, pH, ammonia, pesticides, heavy metals or other dissolved contaminants.
- The application does not measure turbidity in NTU.
- Temperature and salinity come from the user, not from the camera.
- The application does not identify fish in a photo. The photo shows the water surface.
- A high HSI does not guarantee that the fish will live or grow.
- Some surfaces that are not water, for example smooth grass or bare ground, can get an FU reading. The FU class does not change the HSI.
- The target accuracy is FU within ±1 class for 80% of guided photos. The team has not yet measured this accuracy on a field dataset.

---

## 14. Documents

| Document | Contents |
| --- | --- |
| [PRD.md](PRD.md) | Product requirements, features F-01 to F-09, acceptance criteria |
| [docs/SCIENCE_MODEL.md](docs/SCIENCE_MODEL.md) | Optical algorithm, SI curves, HSI formula, sources |
| [docs/DATA_POLICY.md](docs/DATA_POLICY.md) | Offline session, sync, conflicts, privacy |
| [docs/MAP_PROVIDER.md](docs/MAP_PROVIDER.md) | Map provider decision and offline tile rules |
| [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md) | Colours, type, spacing, components, motion |
| [docs/UX_CASE_STUDY.md](docs/UX_CASE_STUDY.md) | User experience research and design decisions |
| [docs/feasibility.md](docs/feasibility.md) | Toolchain and dependency matrix |
| [docs/QA_VERIFICATION_IOS.md](docs/QA_VERIFICATION_IOS.md) | iOS physical-device test report |
| [supabase/README.md](supabase/README.md) | Cloud schema, permissions and API |
| [ISDA/README.md](ISDA/README.md) | Application build and run details |

---

## 15. Team

CS 413, Advanced Software Engineering.

| Name |
| --- |
| Busque, Eon Maxell P. |
| Cuasay, Genesis Jim C. |
| San Gil, Hubert Ross O. |

**Data sources and attribution:** Map data from OpenStreetMap contributors, through OpenFreeMap and OpenMapTiles. Species data from the sources in [docs/SCIENCE_MODEL.md](docs/SCIENCE_MODEL.md) and FishBase.
