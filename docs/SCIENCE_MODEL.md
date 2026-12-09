# Linaw science model: optical analysis and habitat suitability

| | |
| --- | --- |
| Issue | #85, Decide the optical and HSI science model (replaces #11–#14) |
| Resolves | PRD decisions D-01 (SI curves) and D-02 (optical algorithm) |
| Status | **Proposed, 2026-12-06; revised the same day after the PR #101 review.** Needs sign-off from Cuasay (optics) and Busque (HSI) before #91 and the HSI engine are accepted |
| Model version | `optics-wacodi-1` and `hsi-ts-1` |
| Evidence | [science/issue-85-research.md](science/issue-85-research.md): full comparison, every number with its DOI or URL, licence links and an unverified list. [science/wacodi_reference.py](science/wacodi_reference.py) is the executable reference for section 1, and [science/test_wacodi_reference.py](science/test_wacodi_reference.py) holds its asserted fixtures (`python -m unittest discover -s docs/science`). |

We chose each model on two tests:

- **Reliability:** peer-reviewed, validated against instruments, widely used.
- **Availability:** usable today, on-device, under a licence that lets us publish the app.

## Summary

1. **Optical: we write our own TypeScript version of WACODI** (Novoa, Wernand & van der Woerd 2015, [doi:10.1002/lom3.10059](https://doi.org/10.1002/lom3.10059)) and map hue angle to FU with the Novoa et al. 2013 Table 6 angles ([doi:10.2971/jeos.2013.13057](https://doi.org/10.2971/jeos.2013.13057)).
   - WACODI is the peer-reviewed algorithm the EyeOnWater citizen-science server runs, and the only validated method that works from one ordinary photo with no reference card.
   - We do not fork any code. Every usable implementation (HydroColor, ESA SNAP, Burggraaff et al.) is GPL-3.0, and the EyeOnWater app code is not public.
2. **Turbidity: v1 does not report it.** No published method gets turbidity, even as a relative index, from a single phone photo without a grey card. A calibrated grey-card mode based on HydroColor (Leeuw & Boss 2018) is a candidate for after v1.
3. **HSI: we score temperature and salinity only**, with cited piecewise-linear SI curves, so HSI = √(SI_temp × SI_sal). We show FU as information about the water, but it does not change the score.
   - No published source links FU to suitability for any of the five species.
   - FU and a photo-derived turbidity value would double-count the same pixels.

Each of these changes the PRD. The list of changes is in [PRD changes this decision requires](#prd-changes-this-decision-requires).

---

## 1. Optical algorithm and pixel conventions (was #11)

### 1.1 Options compared

| Option | Reliability | Availability | Decision |
| --- | --- | --- | --- |
| **WACODI** (Novoa 2015) | Peer-reviewed. Image hue vs radiometer hue gave r² = 0.93, or 0.80 with the generic sunny/overcast correction. It is what the EyeOnWater server uses. | The equations are published. We implement them ourselves, so no code licence applies. The paper's MATLAB supplement and CSIRO's Python port are not usable: the supplement's licence is unknown and the port is behind a login. | **Chosen** |
| EyeOnWater app | Large validated citizen-science dataset | No public source code | We use WACODI, the algorithm behind it |
| HydroColor (Leeuw & Boss 2018) | Peer-reviewed. Turbidity within 24% of a turbidimeter, up to 80 NTU. | Code is GPL-3.0 (verified). Needs an 18% grey card and three photos. Does not produce FU. | Not used for FU. The paper's equations are a candidate for an optional turbidity mode after v1. |
| ESA SNAP FU operator | Widely used | GPL-3.0, satellite only | Used only to cross-check the FU table |
| Burggraaff 2022 smartphone RAW | Peer-reviewed | GPL-3.0 (verified). Needs RAW photos and a calibration step. | Too much to build by the deadline |
| Cefas FUME | Government code | Open Government Licence v3 (verified) | Permissive source for the FU angle table |

### 1.2 Pipeline (`optics-wacodi-1`)

Equation numbers refer to Novoa 2015.

1. **Decode the photo to 8-bit sRGB.** Many phones save photos in Display P3. The decoder must honour the embedded colour profile and convert to sRGB; never read P3 values as if they were sRGB. Correct the orientation before mapping the on-screen reticle to the ROI.
2. **Exclude clipped pixels.** Drop any pixel with a channel at 0 or 255.
3. **Linearise with the standard sRGB curve** (IEC 61966-2-1): `C ≤ 0.04045 → C/12.92`, otherwise `((C+0.055)/1.055)^2.4`.
   - WACODI used γ = 2.2. In an earlier synthetic check that shifted the brown end (FU 20 → 19, 21 → 20), while the standard curve kept the exact class.
4. **Convert to XYZ** with the sRGB matrix (Eq. 5): `[[0.4124,0.3576,0.1805],[0.2126,0.7152,0.0722],[0.0193,0.1192,0.9505]]`.
5. **Illumination correction: one Bradford adaptation from E_ill to E** (Eqs. 6–8). The source white W_s is WACODI's generic illumination vector E_ill and the destination W_d is the equal-energy white `[1, 1, 1]`:
   - **sunny** `[0.96, 1.00, 0.99]`, the default, also used for scattered cloud (cover below 4/8);
   - **overcast** `[0.98, 1.00, 1.05]`.

   The capture flow asks "Sunny or overcast?".
   - **There is no separate D65 → E step.** The paper names D65 as W_s only when introducing the method; for the images it states that E_ill "served as Ws (Eqs. 6, 7)" (Novoa 2015, p. 704), and gives the two generic vectors on p. 706. The first draft of this record applied D65 → E and then E_ill; on the reference pixel (90, 130, 80) that gives 79.51° (FU 10) instead of 92.75° (FU 9). Both values are pinned in the tests.
   - The vectors already include the sky reflection (ρ = 0.029, Eqs. 9–11), so ρ is not used at run time.
7. **Chromaticity:** `x = X/(X+Y+Z)`, `y = Y/(X+Y+Z)`.
8. **Hue angle:** `α = atan2(y − 1/3, x − 1/3)`, converted to degrees in [0, 360), counter-clockwise from the +x axis.
   - Blue water is about 230° and brown water about 20°.
   - Do not apply the van der Woerd & Wernand satellite polynomial correction; it was fitted to satellite bands, not phone cameras.
9. **Select the water area (WACODI's glare and sky-reflection rules).** Split the ROI into square tiles of `max(16, round(41 × imageWidth / 4608))` px. The 41 px tile on a 4608 px-wide frame is WACODI's; the 16 px minimum is our engineering choice. Keep a tile only if:
   - the 5th and 95th percentiles of α satisfy P5 > 21° and P95 < 230°;
   - the spread satisfies 0.8° < P90 − P10 < 4°;
   - the median saturation, the distance of (x, y) from (1/3, 1/3), is above 0.02.

   Among the tiles that pass, take the **lowest median hue** as the water hue α_w. Tiles further from the camera pick up more sky reflection, which makes the hue bluer, so the lowest hue is the least affected.

   Engineering details, fixed in the reference implementation: clipped pixels are left out of a tile's statistics; a tile needs at least half its pixels valid; percentiles use linear interpolation.

   **Known limits of the published rules**, shown by the synthetic tests and to be checked on the field dataset (**O-5**):
   - P5 > 21° rejects the very brownest water: FU 21's own hue is 21.0°.
   - P95 < 230° rejects FU 1 (229.5°).
   - Blue-green hues (FU 5–6) are so sensitive that ±1 DN of 8-bit noise at a dark exposure already spreads them past 4°, so their tiles fail the spread rule.

   **The rules only partly reject surfaces that aren't water.** Nothing in the pipeline checks that the region is water; the tile rules reject non-water only by its colour and texture. Synthetic probes (`NonWaterSurfaces` in `test_wacodi_reference.py`) show:
   - A smooth or lightly textured green surface (sRGB 86, 125, 70) is accepted as FU 9, and a straw-coloured one (170, 160, 100) as FU 14. Green-water FU 8 is (68, 119, 70), so colour alone cannot separate them.
   - The same surfaces with strong texture (±25 % shading) fail the 4° spread rule and are rejected. Soil, mud, concrete, asphalt, sand, dark leaves, a blue tarp and a green wall were rejected at every texture level tried.
   - Soil (120, 90, 60) is rejected at ±2 DN noise and above, but with only ±1 DN of noise it is accepted as brown water, in both the reference and the app (`liveFraming.test.ts`). Brown water and smooth brown ground overlap in colour just as green ones do.

   So a lawn seen from a distance, smooth bare ground, a painted wall or a floating algae mat can get an FU reading. The FU is informational and does not change the HSI (section 4), which limits the harm. The probe colours are typical values, not measurements: the real false-accept rate comes from non-water photos in the reference dataset (section 2, **O-6**). If it is high, add a texture or tilt check before considering an on-device classifier, which the PRD lists as a v1 non-goal.

   **Live framing hint.** While the user aims, the Capture screen runs the same glare, dark and tile rules on preview frames (`ISDA/src/services/liveFraming.ts`, sharing `acceptedTileHue` with the photo analysis). It reads up to 64 tiles of 16 × 16 full-resolution preview pixels, spread over the framing square, about six times a second, and assumes sunny light because the sky is chosen later. A problem must last 0.6 s before the hint shows, and water 0.4 s before it clears. The hint is advisory only: it never blocks the shutter, and the photo analysis has the last word. It has the same known limit as the photo analysis, and preview frames are smaller and processed differently from the photo, so the two can disagree near the limits.

   We keep the rules as published rather than retune them without field data. Philippine ponds are mostly FU 9–21, so FU 5–6 matters less than FU 21.
10. **Map hue to FU** with Novoa 2013 Table 6 (the same values as FUME's `hue_angle_limits_NWW2013.csv`, verified): FU = the first i in 1…20 with α_w > T_i, otherwise FU = 21. SNAP's extra "> 232° is not water" check is not needed, because every accepted tile has P95 < 230°.

| FU | T (°) | FU | T (°) | FU | T (°) | FU | T (°) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | 227.168 | 6 | 132.999 | 11 | 67.957 | 16 | 39.769 |
| 2 | 220.977 | 7 | 109.054 | 12 | 62.186 | 17 | 34.906 |
| 3 | 209.994 | 8 | 94.037 | 13 | 56.435 | 18 | 30.439 |
| 4 | 190.779 | 9 | 83.346 | 14 | 50.665 | 19 | 26.337 |
| 5 | 163.084 | 10 | 74.572 | 15 | 45.129 | 20 | 22.741 |

**Capture-quality rejections.** Each case shows a "retake" message and never a reading:

| Case | Rule |
| --- | --- |
| Glare | `glare_ratio` = share of ROI pixels with any channel at 255. Reject if > 0.40. This keeps the PRD threshold; exactly 0.40 passes. |
| Too dark | `dark_ratio` = share of ROI pixels with any channel at 0. Reject if > 0.40. |
| No usable water | No tile passes step 9. This covers sky-only or grey ROIs and non-water colours. |

A channel at 0 or 255 distorts hue, so pixels are excluded even when the scene is genuinely that colour. In the synthetic tests, FU 1–3 and 19–21 rendered at mid exposure have a channel at 255 in every pixel and are rejected as glare; the same colours at a darker exposure are not clipped. This is intended: we report no reading rather than a distorted one.

The 0.40 dark limit, the 16 px tile minimum and the half-valid tile rule are engineering parameters. Tune them on the reference dataset (section 2), then freeze them in `optics-wacodi-1`. They are not scientific coefficients.

**Outputs:** `fu_index` (1–21), `hue_angle` (degrees, two decimals), `glare_ratio`, `illumination` (sunny or overcast), `model_version`.

**Validation target:** at least 80% of eligible guided captures should produce a Forel-Ule class within ±1 of the physical reference. Linaw's field accuracy is pending validation.

- This is a target, not a measured result. Until the field results in section 2 exist, neither this document nor the app may describe ±1 FU as Linaw's accuracy.
- Why the target is plausible: in another study, phone JPEGs differed from a radiometer by a median of 1 FU, with exact agreement in 26% of cases (Burggraaff 2022). That describes their setup, not Linaw.
- The synthetic tests (section 2) show only that the code matches this specification.
- Expected weak spots: FU 1–3 and 20–21 sit at the edge of what sRGB can represent, and FU 20 and 21 are only 4° apart.

### 1.3 Turbidity

- **v1 does not compute a turbidity index.** The PRD's 0–100 "relative turbidity from ROI brightness and FU" has no published basis:
  - auto-exposure undoes any brightness measure;
  - a colour-based index is only a re-expression of FU;
  - Malthus et al. 2020 found that EyeOnWater FU did not predict Secchi depth, suspended matter or chlorophyll.
- **Candidate for later:** a calibrated mode following Leeuw & Boss 2018 (CC BY), `turbidity = 22.57·Rrs(red) / (0.044 − Rrs(red))`, capped at 80 NTU. This matches HydroColor's current source. It needs:
  - an 18% grey card, a sky photo and a water photo;
  - locked white balance;
  - EXIF exposure time and ISO, which may not be available in React Native on every device.

---

## 2. Optical reference dataset and protocol (was #12)

Freeze this protocol, the dataset and `optics-wacodi-1` **before** any accuracy measurement. Report every capture, including the failed ones.

**Ground truth**

- A trained observer reads FU against a physical FU scale: the original liquid scale or the Novoa et al. 2014 DIY filter scale, [doi:10.2971/jeos.2014.14025](https://doi.org/10.2971/jeos.2014.14025).
- The reading is taken over a white Secchi disc at half the Secchi depth, in shade (Wernand & van der Woerd 2010).
- Record the Secchi depth as well.

Printed FU swatches (the report's printed plates FU 3, 9, 15 and 19) have not been validated as ground truth. Use them only for regression and UX tests, not for the NFR-03 accuracy figure.

**Capture guidance**

These rules come from the WACODI and HydroColor capture protocols:

- Daylight only.
- Stand with the sun behind you to one side, about 135° from the sun's direction.
- Point the camera down at the water, at most 40° from straight down (nadir); aim for about 40° from nadir, which is about 50° below the horizon (WACODI accepts 0–40° from nadir; HydroColor uses 40°).
- Use calm water, without shadows, boats or other objects in the reticle.
- Clear sky or uniform overcast; avoid patchy cloud.
- No flash.

**Dataset size**

- At least 10 sites covering green to brown water (Philippine ponds and lakes).
- 3 photos per site on each of at least 2 phone brands (Android and iPhone), giving **≥ 60 captures**.
- At least 2 independent observers for each ground-truth reading.

**Record for each capture**

- time and GPS;
- sun elevation;
- phone model, OS, file format and colour space;
- EXIF exposure and ISO;
- camera angle from nadir (degrees), read from the phone's motion sensor if available;
- sky state, wind and surface state;
- observer FU and Secchi depth.

**Inclusion rule:** a capture is **eligible** if it was taken under the capture guidance at a declared site with a ground-truth reading. Eligibility is decided when the photo is taken, before the app's result is seen, and a capture is never excluded afterwards.

**Rejection test set (kept separate).** The deliberately invalid photos below are not eligible guided captures. They are scored only on whether the app rejects them, and reported separately from guided-capture accuracy. Expected result: rejected, with no survey saved:

- sun glint (glare above 0.40);
- dark or night images;
- a sky or land-only ROI;
- shadow over the ROI;
- a rotated photo (expected result here: the orientation-correct ROI, not a rejection).

**Metrics**

- **Primary (NFR-03):** the share of **all eligible guided captures** whose FU is within ±1 of the physical reference. Target: ≥ 80%.
  - The denominator is every eligible guided capture.
  - A capture that the app rejects (glare, dark or no usable water) counts as a **miss**.
- **Guided-capture rejection rate:** the share of eligible guided captures that the app rejected, reported separately, with a count by rejection reason.
- **Rejection test set:** the share of deliberately invalid photos correctly rejected, reported separately and never mixed into the primary metric.
- **Secondary, on accepted guided captures only:** exact FU agreement, median absolute hue difference, and a confusion matrix.
- Break the primary metric and rejection rate down by phone and by sky state.

**Synthetic fixtures** ([test_wacodi_reference.py](science/test_wacodi_reference.py)) render the FU 1–21 solutions of Novoa 2013 Table 4 as the sRGB a camera would record under each illumination, at a dark (Y = 0.15) and a mid (Y = 0.5) exposure. They test that code matches this specification; they are **not** accuracy evidence. There are two kinds:

- **Conversion only** (one pixel, no gates). Every unclipped colour maps to its own FU at both exposures and both illuminations. FU 1–3 and 19–21 clip at mid exposure; nothing clips at the dark exposure.
- **Full pipeline** (gates and tile selection on a 64 × 64 ROI with ±1 DN noise).
  - Dark exposure: all classes are exact except FU 1, 5, 6 and 21, which are rejected as "no usable water" (the limits in step 9).
  - Mid exposure: FU 4–18 are exact; FU 1–3 and 19–21 are rejected as glare.
  - Further cases: the glare and dark boundaries (0.40 passes, 0.41 is rejected), a grey sky ROI, a purple ROI, a half-and-half ROI where the lowest-median-hue tile wins, and an overcast run.

The TypeScript implementation must pass the same expectations.

---

## 3. Temperature and salinity SI curves (was #13)

### 3.1 Curve form and endpoint rules (`hsi-ts-1`)

- **Curve form.** Each SI curve is a **piecewise-linear list of breakpoints** `(x, SI)`, with x strictly increasing.
  - The PRD's trapezoid is the four-point case: `(tolMin,0), (optMin,1), (optMax,1), (tolMax,0)`.
  - Extra breakpoints let a future curve follow a source more closely without a model-format change.
- **Evaluation.**
  - Between breakpoints, interpolate linearly.
  - Below the first or above the last breakpoint, use that end breakpoint's SI.
  - Optimum endpoints give SI = 1 and tolerance endpoints give SI = 0, both inclusive. This falls out of the interpolation.
- **Degenerate ranges.** A freshwater optimum that starts at 0 ppt is written as a first point `(0, 1)`. Salinity 0 therefore scores 1. This removes the "optimum minimum = tolerance minimum = 0" problem.
- **Input range.**
  - Inputs stay at the PRD validation ranges: temperature 0–45 °C, salinity 0–40 ppt.
  - Curves may extend beyond those ranges (milkfish salinity runs to 70 ppt). The app never asks for values there; the curve just records the source.
- **Life stage and time.** Curves target grow-out juveniles and adults and draw on laboratory and culture studies, including some fry trials. The assessment uses the temperature and salinity entered for that survey (**A-3**). Results display “Based on conditions entered for this assessment.” Each input retains its measured or assumed label.

### 3.2 Approved curves

Each source is listed in full, with its link, in [the research report §3.3–3.4](science/issue-85-research.md). Items marked **A-n** are team assumptions, not citations, and are listed in section 5.

**Temperature (°C)**

| Species | Breakpoints `(°C, SI)` | Basis | Change from Appendix E (25–32 / 14–38 style) |
| --- | --- | --- | --- |
| Nile tilapia | (14,0) (27,1) (32,1) (38,0) | Optimum: 29–31 best growth (Abd El-Hack 2022) and best of the tested 24/28/32 at 32 (Likongwe 1996). Lower 14: FishBase range. Upper 38: stress and disease at 37–38 (Abd El-Hack 2022). | Optimum 25–32 → 27–32 |
| Milkfish | (15,0) (26,1) (32,1) (40,0) | Optimum 26–32 (SEAFDEC/AQD). Tolerance 15–40 sits inside FishBase 15–43 and the juvenile lethal limits 8.5/42.7 (Lin 1969, via Garcia/FAO). | None |
| African catfish | (8,0) (26,1) (33,1) (35,0) | Optimum 26–32 (Kasihmuddin 2021), extended to 33 for best growth (Britz & Hecht 1987, via Huong 2021). Tolerance 8–35 (FishBase). | Optimum 25–30 → 26–33; lower tolerance 10 → 8 |
| Striped snakehead | (13,0) (27,1) (33,1) (37,0) | Optimum 27–33 (Huong 2021). First deaths at 13 °C on cooling and 37 °C on warming (Huong 2021). | Optimum 25–32 → 27–33; tolerance 15–38 → 13–37 |
| Common carp | (5,0) (20,1) (28,1) (34.5,0) | From the text of the USFWS carp model (Edwards & Twomey 1982, printed p. 3), not its V7 graph: 20–28 °C optimum for growth in the laboratory (Huet 1970); feeding stops at 5 °C (Huet 1970); upper lethal temperature for adults about 34.5 °C (Meuwis & Huets 1957; McCrimmon 1968). | Lower tolerance 4 → 5; upper 35 → 34.5 |

**Salinity (ppt)**

| Species | Breakpoints `(ppt, SI)` | Basis | Change from Appendix E |
| --- | --- | --- | --- |
| Nile tilapia | (0,1) (8,1) (21.6,0) | Growth equal at 0 and 8, lower above that (Likongwe 1996). Mortality differences above 21.6 ppt on direct transfer (Al-Amoudi 1987, via Cnaani & Hulata 2011). | Optimum 0–15 → 0–8; tolerance 25 → 21.6 |
| Milkfish | (0,0.5) (10,1) (32,1) (70,0) | Optimum 10–32: fry held at 10–25 and cage grow-out at 20–32 (SEAFDEC/AQD, FAO). Upper 70: fry tolerate 0–70 (Duenas & Young 1983, via FAO). A 90-day fry trial included freshwater and found its highest growth at 25 ppt. A WorldFish trial found no significant growth difference across 0, 20 and 35 ppt with limited replication. SI 0.5 at 0 ppt is the provisional model choice (**A-1**). | Freshwater scores 0.5 and the upper endpoint moves from 60 to 70 ppt. |
| African catfish | (0,1) (4,1) (12,0) | Growth and survival equal at 0–8 but cortisol (a stress hormone) rose from 8 ppt, and 12 ppt impaired growth and health (Dawood 2022). We treat 12 as the limit of suitability, not of survival. | Optimum 0–5 → 0–4; tolerance 10 → 12 |
| Striped snakehead | (0,1) (6,1) (15,0) | A Can Tho trial reported adaptation at 6 ppt without reduced growth under its test conditions. Another trial included 15 ppt and reported rising plasma osmolality and ions across 15–24 ppt. Herlina et al. found no significant weight-gain or survival difference across 2–10 ppt. The curve gives full credit through 6 ppt and tapers to the 15 ppt screening cutoff (**A-2**). | Full-score range moves from 0–3 to 0–6 ppt. The zero-score endpoint moves from 8 to 15 ppt. |
| Common carp | (0,1) (2,1) (6,0) | From the text of the USFWS carp model (printed pp. 3–4), not its V11 graph: pond yields fall from 2.0–3.0 ppt (Soller et al. 1965; Mark 1966); salinities above 6 ppt are lethal to juveniles (Askerov 1975); 7.2 ppt is lethal to adults after 36 days. | Optimum 0–5 → 0–2; tolerance 12 → 6 |

---

## 4. FU, turbidity and the HSI formula (was #14)

- **FU is not scored.** No published source gives FU suitability for any of the five species. The Appendix E FU ranges (for example "milkfish FU 5–15") have no source.
  - The app shows FU as "water appearance", with qualitative notes such as SEAFDEC's "ponds are ready to stock when the water turns green".
  - Setting FU's SI to 1 is **not** neutral: inside a four-factor geometric mean it raises every score. For example, temperature SI 0.1 gives HSI 0.32 (Marginal) with two factors but 0.56 (Moderate) with four.
- **Turbidity is not scored** (section 1.3). The only species curve, USFWS carp V6, is in JTU, which the app cannot measure.
- **Formula:** `HSI = (SI_temp × SI_sal)^(1/2)`.
  - Any zero SI gives HSI = 0.
  - Classes are unchanged: ≥ 0.75 Highly, ≥ 0.50 Moderately, ≥ 0.25 Marginally, otherwise Unsuitable.
  - Classes are taken from the unrounded score; displayed scores are rounded to 2 decimals.
- **Correlated inputs.** The four-factor form would give the photo 50% of the weight through two correlated factors from the same pixels. If a validated optical factor is added later, it comes in as **one** factor with weight ≤ 1/3 in a weighted geometric mean, and the model version changes.
- **Ties.** In benign fresh water, several species legitimately score 1.0. At the 28 °C / 0 ppt default, tilapia, catfish, snakehead and carp tie at 1.00 and milkfish scores 0.71.
  - Ranks stay unique (1–5), with ties broken by stable species ID as the PRD proposes.
  - Each result stores `tied: true`, and the UI shows "equally suitable" instead of implying that rank 1 is better.
- **No suitable species.** If every HSI is 0, all five show as Unsuitable with the "no suitable species" message (PRD F-04).
- **Limits shown to the user.** The HSI covers temperature and salinity only. It does not consider dissolved oxygen, ammonia, pH, contaminants or disease, and it does not guarantee survival.

**Sanity check (brackish water, 28 °C / 15 ppt):**

| Rank | Species | HSI | Class |
| --- | --- | --- | --- |
| 1 | Milkfish | 1.00 | Highly |
| 2 | Tilapia | 0.70 | Moderately |
| 3–5 | Catfish, snakehead, carp | 0 | Unsuitable |

This matches what the sources would predict.

---

## 5. Open items and assumptions

| ID | Item | Owner | Blocks |
| --- | --- | --- | --- |
| O-1 | ~~Illumination-correction order~~ **Resolved:** E_ill is the source white of one adaptation to E (Novoa 2015, p. 704); pinned in the tests | — | — |
| O-2 | ~~Re-digitise USFWS carp curves~~ **Resolved:** carp curves now come from the model's text, not its seasonal V7/V11 graphs | — | — |
| O-3 | Confirm that the photo decoder honours Display P3 on iOS and Android | Cuasay + San Gil | #91 |
| O-4 | Get a physical FU scale (or build the Novoa 2014 DIY scale) for ground truth | Team | NFR-03 measurement |
| O-5 | Check the published tile rules' limits (FU 1 and 21 rejected; FU 5–6 sensitive to noise) on real photos, and only then decide whether to retune them under a new model version | Cuasay | Accuracy report |
| O-6 | Measure how often water-coloured non-water surfaces (grass, soil, tarps, walls, algae mats) get an FU reading, using field photos added to the deliberately bad set, and decide whether a texture or tilt check is needed | Team | Accuracy report |
| A-1 | **Decided for #88.** Milkfish SI = 0.5 at 0 ppt. Freshwater supports growth. The exact score is a provisional model choice. | Busque | — |
| A-2 | **Decided for #88.** Snakehead salinity SI = 1 through 6 ppt, then falls linearly to 0 at 15 ppt. The zero score marks Linaw’s screening cutoff. | Busque | — |
| A-3 | **Decided for #88.** Score the conditions entered for the assessment and show input provenance. A single observation describes the assessment conditions and does not capture daily or seasonal variation. | Busque | — |

Several numbers come from reviews that cite the original study (Lin 1969, Britz & Hecht 1987, Al-Amoudi 1987, Duenas & Young 1983). Each is marked "via" above. Replace each with the original when someone can read it.

## 6. Licences and attribution

- **We implement WACODI, the FU angle table and the hue-angle convention ourselves from published equations.** No GPL code is copied, so the app keeps its own licence.
- **Credit FUME.** Its FU table is under the Open Government Licence v3; attribute Cefas when citing it.
- **Cite only individual numbers from FishBase and AquaMaps** (both CC BY-NC). Do not bundle an extract.
- **The USFWS carp model is US government work**, generally in the public domain. We use numbers from its text, not its graphs.
- **"About the science" screen** says that FU is an estimate whose accuracy on Linaw is still being validated, with ±1 FU as the target. It must not state ±1 FU as achieved accuracy before field results exist. It cites:
  - Novoa 2013 and Novoa 2015;
  - Edwards & Twomey 1982;
  - the per-species sources above.

## PRD changes this decision requires

These are applied in PRD v0.4 as a proposal and become final with team sign-off on #85:

- **F-03:**
  - Replace "relative turbidity index 0–100" with "no turbidity in v1".
  - Replace the brightness/low-saturation glare filter with the clipped-pixel ratio plus WACODI tile selection described here.
  - Add the sunny/overcast choice to the capture flow.
- **F-04:**
  - Formula becomes `HSI = (SI_temp × SI_sal)^(1/2)`.
  - SI curves become piecewise-linear.
  - Add the `tied` flag.
  - Show FU as information only.
- **§7 data and validation:**
  - Relative turbidity becomes null or absent in v1.
  - Add `hue_angle`, `illumination` and `model_version`.
  - Profiles store breakpoint lists instead of four numbers.
- **F-07 export:** drop relative turbidity and add the model and profile versions.
- **§15:** record A-1 to A-3 as decided for D-01. O-3 to O-5 remain open for D-02.
- **Scaffold:** rename the suitability classes `Excellent/Good/Fair/Poor` to the F-04 classes.
