# CS 413 – Laboratory Activity 2: Agent Handoff Brief

> Give this file, `ASE LA2.docx` and `Busque_Cuasay_San Gil_CS413_FinalProject.docx` (the source of truth) to your agent.
> Only work on **your own section** below. San Gil compiles everything into the final `ASE LA2.docx`.

## Shared context

- **Project:** Project Linaw, a cross-platform React Native (0.79, TypeScript) mobile app for Android and iOS. The user photographs a water body. The app geotags the photo, estimates its Forel-Ule (FU) color and turbidity on the device, computes habitat suitability (HSI) and recommends fish species. Data is stored offline in op-sqlite. Supabase (Auth and PostgreSQL) is used optionally when the device is online.
- **Architecture:** layered MVC, offline-first. The View (RN screens) calls the Controller (Species Recommendation & GIS Controller). The Controller calls the Optical Classifier & HSI Matcher and the Repositories, and the Repositories read and write op-sqlite. Supabase sits behind a service interface and is called only when online. Most calls are **in-process function calls**. The only network calls are to Supabase (HTTPS) and to map tiles. **Do not describe the app as a distributed system.**
- **Selected feature (team decision, do not change):** *Assess water body and get species recommendations.* It spans F-02 Photo Capture → F-03 Optical Analysis → F-04 HSI Recommendation → F-05 Survey Records.
- **Normal scenario:** a valid photo with a GPS fix (accuracy ≤ 20 m) → FU class and turbidity → ranked species → survey saved.
- **Error scenario (used by everyone):** glare detected **or** no GPS fix → analysis is rejected with a clear error, and nothing is saved.
- **Naming rule:** use the component names exactly as written in Final Project §3.3–3.4, such as `CaptureScreen`, `AnalysisResultScreen`, `SpeciesRecommendationController`, `OpticalClassifier`, `HSIMatcher`, `SurveyRepository` and `SyncService`. If a name is different in the doc, use the doc's name and tell San Gil.
- **Validation rules from the doc:** temperature 0–45 °C, salinity 0–40 ppt, GPS accuracy ≤ 20 m, glare check before analysis, email and password format.
- **Output:** plain Markdown tables that match the worksheet columns in `ASE LA2.docx`, so San Gil can paste them in. Keep claims consistent with the Final Project doc and don't invent features.
- **Grading:** 50 pts in 5 criteria (architecture, components, interfaces, integration design, documentation). The "Exemplary" level requires precise, consistent and justified content.

---

## Brief 1: Busque, Eon Maxell P.
**Basis:** owns F-04 HSI Recommendation Engine and F-05 Survey Records (op-sqlite data layer).
**Deliver as:** `LA2_Busque.md`

1. **Worksheet A, all rows:**
   - Feature ID and Name
   - User goal / Expected Result
   - Existing status and change made, including one proposed design improvement
   - Architecture and Rationale
   - Justification, covering scope, maintainability, communication, deployment and risk
   - Trade-off / Architectural Risk
2. **Worksheet B rows** for `SpeciesRecommendationController`, `HSIMatcher` and `SurveyRepository` / op-sqlite. For each, give the responsibility, what it **does not** own, whether it is Reused, Adapted or Custom, and its interface or dependency.
3. **Worksheet C interface specs:** `recommendSpecies()` and `saveSurvey()`. For each, give the mechanism, inputs and outputs (with types), validation rules and the error contract, such as rejecting out-of-range temperature or returning `DB_WRITE_FAILED`.
4. **Worksheet D:** the "Architectural trade-off / future change" row, with the component, impact and mitigation.
5. **Guide Q1:** why the architecture fits the project's scope, requirements and expected scale. One solid paragraph.

---

## Brief 2: Cuasay, Genesis Jim C.
**Basis:** owns F-01 Authentication & Offline Session, F-03 Optical Water Analysis (Forel-Ule fork) and F-09 Cloud Backup.
**Deliver as:** `LA2_Cuasay.md`

1. **Worksheet B, the full matrix (you assemble it):**
   - Write the rows for `OpticalClassifier` (Forel-Ule fork, *Adapted*), Supabase Auth (*Reused*), `SyncService`, and the camera and GPS bridges (react-native-vision-camera, @react-native-community/geolocation, *Reused*).
   - Merge in Busque's rows and San Gil's UI rows (`CaptureScreen`, `AnalysisResultScreen`, `MapScreen`) once you receive them.
2. **Worksheet C interface specs:**
   - `classifyWaterColor()`: input is the photo plus metadata; output is the FU class and turbidity level; the error contract covers `GLARE_DETECTED` and an invalid image.
   - `syncSurveys()`: HTTPS to Supabase; covers offline, auth-expired and conflict errors.
3. **Worksheet D:** the "Integration dependency / compatibility" row. Cover the risks from library versions (vision-camera, Supabase JS, react-native-maps) and the mitigation, such as pinning versions or using an adapter interface.
4. **Guide Q3:** the integration dependency with the greatest design risk and how to reduce it before implementation. One solid paragraph.

---

## What San Gil handles (for reference, don't duplicate)
- The component diagram, the integration sequence (normal and error scenarios) and the Worksheet C step table
- The "Key design trade-off" table in Worksheet D, plus Guide Q2
- The consistency review and compiling the final document

## Handoff checklist
- [ ] Component names match Final Project §3.3–3.4
- [ ] Every interface has a mechanism, inputs, outputs, validation rules and an error contract
- [ ] Nothing describes the app as "distributed", and in-process and network calls are labeled correctly
- [ ] The file has been sent to San Gil
