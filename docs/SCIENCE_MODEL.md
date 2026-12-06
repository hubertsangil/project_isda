# Linaw science model: optical analysis and habitat suitability

| | |
| --- | --- |
| Issue | #85, Decide the optical and HSI science model (replaces #11–#14) |
| Resolves | PRD decisions D-01 (SI curves) and D-02 (optical algorithm) |
| Status | **Proposed, 2026-12-06.** Needs sign-off from Cuasay (optics) and Busque (HSI) before #91 and the HSI engine are accepted |
| Model version | `optics-wacodi-1` and `hsi-ts-1` |
| Evidence | [science/issue-85-research.md](science/issue-85-research.md): full comparison, every number with its DOI or URL, licence links and an unverified list. [science/fu_roundtrip.py](science/fu_roundtrip.py) is the synthetic FU test. |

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
   - WACODI used γ = 2.2. In our synthetic test that pushed FU 20 → 19 and 21 → 20, while the standard curve reproduced the exact FU on unclipped colours.
   - Keep γ = 2.2 as a constant we can switch to in tests.
4. **Convert to XYZ (D65)** with the sRGB matrix (Eq. 5): `[[0.4124,0.3576,0.1805],[0.2126,0.7152,0.0722],[0.0193,0.1192,0.9505]]`.
5. **Bradford chromatic adaptation to the equal-energy white E** (Eqs. 6–8). The source white is D65 `[0.95047, 1, 1.08883]` and the destination is `[1, 1, 1]`.
6. **Correct for sky illumination** (Eqs. 9–11). The surface-reflectance factor is ρ = 0.029. Use one of WACODI's two generic illuminant vectors:
   - **sunny** `[0.96, 1.00, 0.99]`, the default, also used for scattered cloud;
   - **overcast** `[0.98, 1.00, 1.05]`.

   The capture flow asks "Sunny or overcast?".
   - **Open item O-1:** the paper does not make clear whether this vector replaces D65 in step 5 or is applied after it. Settle it from the WACODI MATLAB supplement before freezing the model, and cover it with a unit test.
7. **Chromaticity:** `x = X/(X+Y+Z)`, `y = Y/(X+Y+Z)`.
8. **Hue angle:** `α = atan2(y − 1/3, x − 1/3)`, converted to degrees in [0, 360), counter-clockwise from the +x axis.
   - Blue water is about 230° and brown water about 20°.
   - Do not apply the van der Woerd & Wernand satellite polynomial correction; it was fitted to satellite bands, not phone cameras.
9. **Select the water area (WACODI's glare and sky-reflection rules).** Split the ROI into square tiles of `max(16, round(41 × imageWidth / 4608))` px. The 41 px tile on a 4608 px-wide frame is WACODI's; the 16 px minimum is our engineering choice. Keep a tile only if:
   - the 5th and 95th percentiles of α satisfy P5 > 21° and P95 < 230°;
   - the spread satisfies 0.8° < P90 − P10 < 4°;
   - the median saturation, the distance of (x, y) from (1/3, 1/3), is above 0.02.

   Among the tiles that pass, take the **lowest median hue** as the water hue α_w. Tiles further from the camera pick up more sky reflection, which makes the hue bluer, so the lowest hue is the least affected.
10. **Map hue to FU** with Novoa 2013 Table 6 (the same values as FUME's `hue_angle_limits_NWW2013.csv`, verified):
    - FU = the first i in 1…20 with α_w > T_i, otherwise FU = 21;
    - α_w > 232° is rejected as "not natural water colour".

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
| No usable water | No tile passes step 9. |
| Not water colour | α_w > 232°. |

The 0.40 dark limit and the 16 px tile minimum are engineering parameters. Tune them on the reference dataset (section 2), then freeze them in `optics-wacodi-1`. They are not scientific coefficients.

**Outputs:** `fu_index` (1–21), `hue_angle` (degrees, two decimals), `glare_ratio`, `illumination` (sunny or overcast), `model_version`.

**Accuracy to claim:** about ±1 FU. With JPEG photos against a radiometer, Burggraaff 2022 found a median difference of 1 FU and exact agreement in 26% of cases. FU 1–3 and 20–21 sit at the edge of what sRGB can represent and separate poorly; FU 20 and 21 are only 4° apart. The app should say this in its "About the science" screen.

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
- Tilt the phone 30–40° down from horizontal.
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
- tilt;
- sky state, wind and surface state;
- observer FU and Secchi depth.

**Inclusion rule:** a capture is in the dataset if it was taken under the guidance at a declared site. A capture is never excluded after its result is seen.

**Required negative cases** (expected result: rejected, with no survey saved):

- sun glint (glare above 0.40);
- dark or night images;
- a sky or land-only ROI;
- shadow over the ROI;
- a rotated photo (expected result here: the orientation-correct ROI, not a rejection).

**Metrics**

- exact and ±1 FU agreement (NFR-03 target: ≥ 80% within ±1);
- median absolute hue difference;
- a confusion matrix;
- results by phone and by sky state;
- the rejection count.

**Synthetic fixtures:** convert the FU 1–21 chromaticities from Novoa 2013 Table 4 to sRGB, as [fu_roundtrip.py](science/fu_roundtrip.py) does, and use them as unit tests. Expected results:

- FU 4–19 map exactly at mid brightness;
- FU 1–3 and 20–21 are documented as limits.

---

## 3. Temperature and salinity SI curves (was #13)

### 3.1 Curve form and endpoint rules (`hsi-ts-1`)

- **Curve form.** Each SI curve is a **piecewise-linear list of breakpoints** `(x, SI)`, with x strictly increasing.
  - The PRD's trapezoid is the four-point case: `(tolMin,0), (optMin,1), (optMax,1), (tolMax,0)`.
  - We need more points because the USFWS carp temperature curve has intermediate breakpoints.
- **Evaluation.**
  - Between breakpoints, interpolate linearly.
  - Below the first or above the last breakpoint, use that end breakpoint's SI.
  - Optimum endpoints give SI = 1 and tolerance endpoints give SI = 0, both inclusive. This falls out of the interpolation.
- **Degenerate ranges.** A freshwater optimum that starts at 0 ppt is written as a first point `(0, 1)`. Salinity 0 therefore scores 1. This removes the "optimum minimum = tolerance minimum = 0" problem.
- **Input range.**
  - Inputs stay at the PRD validation ranges: temperature 0–45 °C, salinity 0–40 ppt.
  - Curves may extend beyond those ranges (milkfish salinity runs to 70 ppt). The app never asks for values there; the curve just records the source.
- **Life stage and time.** Curves describe grow-out juveniles and adults. The user enters one reading at the time of the survey, so the result describes current conditions, not a season.

### 3.2 Approved curves

Each source is listed in full, with its link, in [the research report §3.3–3.4](science/issue-85-research.md). Items marked **A-n** are team assumptions, not citations, and are listed in section 5.

**Temperature (°C)**

| Species | Breakpoints `(°C, SI)` | Basis | Change from Appendix E (25–32 / 14–38 style) |
| --- | --- | --- | --- |
| Nile tilapia | (14,0) (27,1) (32,1) (38,0) | Optimum: 29–31 best growth (Abd El-Hack 2022) and best of the tested 24/28/32 at 32 (Likongwe 1996). Lower 14: FishBase range. Upper 38: stress and disease at 37–38 (Abd El-Hack 2022). | Optimum 25–32 → 27–32 |
| Milkfish | (15,0) (26,1) (32,1) (40,0) | Optimum 26–32 (SEAFDEC/AQD). Tolerance 15–40 sits inside FishBase 15–43 and the juvenile lethal limits 8.5/42.7 (Lin 1969, via Garcia/FAO). | None |
| African catfish | (8,0) (26,1) (33,1) (35,0) | Optimum 26–32 (Kasihmuddin 2021), extended to 33 for best growth (Britz & Hecht 1987, via Huong 2021). Tolerance 8–35 (FishBase). | Optimum 25–30 → 26–33; lower tolerance 10 → 8 |
| Striped snakehead | (13,0) (27,1) (33,1) (37,0) | Optimum 27–33 (Huong 2021). First deaths at 13 °C on cooling and 37 °C on warming (Huong 2021). | Optimum 25–32 → 27–33; tolerance 15–38 → 13–37 |
| Common carp | (5,0) (12,0.2) (20,1) (26,1) (30,0.2) (35,0) | USFWS HSI model for carp, curve V7 (adult) (Edwards & Twomey 1982). Breakpoints were read by eye from a scanned graph (**O-2**). | Was a trapezoid 20–28 / 4–35 |

**Salinity (ppt)**

| Species | Breakpoints `(ppt, SI)` | Basis | Change from Appendix E |
| --- | --- | --- | --- |
| Nile tilapia | (0,1) (8,1) (21.6,0) | Growth equal at 0 and 8, lower above that (Likongwe 1996). Mortality differences above 21.6 ppt on direct transfer (Al-Amoudi 1987, via Cnaani & Hulata 2011). | Optimum 0–15 → 0–8; tolerance 25 → 21.6 |
| Milkfish | (0,0.5) (10,1) (32,1) (70,0) | Optimum 10–32: fry held at 10–25 and cage grow-out at 20–32 (SEAFDEC/AQD, FAO). Upper 70: fry tolerate 0–70 (Duenas & Young 1983, via FAO). SI 0.5 at 0 ppt is **A-1**. | Freshwater no longer scores 0; tolerance 60 → 70 |
| African catfish | (0,1) (4,1) (12,0) | Growth and survival equal at 0–8 but cortisol (a stress hormone) rose from 8 ppt, and 12 ppt impaired growth and health (Dawood 2022). We treat 12 as the limit of suitability, not of survival. | Optimum 0–5 → 0–4; tolerance 10 → 12 |
| Striped snakehead | (0,1) (10,1) (15,0) | No growth or survival difference across 2–10 ppt (Herlina 2024). The 15 ppt limit is **A-2**. | Optimum 0–3 → 0–10; tolerance 8 → 15 |
| Common carp | (0,1) (2.2,1) (6,0) | USFWS HSI carp curve V11. Ponds yield less at 2–3 ppt; juveniles die above 6 ppt; lethal at 7.2 ppt after 36 days. Breakpoints are **O-2**. | Optimum 0–5 → 0–2.2; tolerance 12 → 6 |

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
- **Ties.** In benign fresh water, several species legitimately score 1.0. At the 28 °C / 0 ppt default, tilapia, catfish and snakehead tie at 1.00, carp scores 0.77 and milkfish 0.71.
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
| O-1 | Whether the WACODI illumination vector replaces D65 or is applied after it (check the MATLAB supplement) | Cuasay | Freezing `optics-wacodi-1` |
| O-2 | Re-digitise USFWS carp curves V7 and V11 with a digitising tool (currently read by eye, about ±1 unit) | Busque | Freezing `hsi-ts-1` |
| O-3 | Confirm that the photo decoder honours Display P3 on iOS and Android | Cuasay + San Gil | #91 |
| O-4 | Get a physical FU scale (or build the Novoa 2014 DIY scale) for ground truth | Team | NFR-03 measurement |
| A-1 | Milkfish SI = 0.5 at 0 ppt. Freshwater pond and lake-pen culture is documented (FAO), so the score must be above 0, but no source gives a number. | Busque + Cuasay to approve or source | `hsi-ts-1` |
| A-2 | Snakehead salinity SI = 0 at 15 ppt. The highest salinity tested and tolerated is 10 ppt; no upper limit was found. | Busque + Cuasay to approve or source | `hsi-ts-1` |

Several numbers come from reviews that cite the original study (Lin 1969, Britz & Hecht 1987, Al-Amoudi 1987, Duenas & Young 1983). Each is marked "via" above. Replace each with the original when someone can read it.

## 6. Licences and attribution

- **We implement WACODI, the FU angle table and the hue-angle convention ourselves from published equations.** No GPL code is copied, so the app keeps its own licence.
- **Credit FUME.** Its FU table is under the Open Government Licence v3; attribute Cefas when citing it.
- **Cite only individual numbers from FishBase and AquaMaps** (both CC BY-NC). Do not bundle an extract.
- **The USFWS carp model is US government work**, generally in the public domain.
- **"About the science" screen** cites:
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
- **§15:** mark D-01 and D-02 resolved, pending O-1, O-2, A-1 and A-2.
- **Scaffold:** rename the suitability classes `Excellent/Good/Fair/Poor` to the F-04 classes.
