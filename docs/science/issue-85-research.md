# Issue 85: which science models Linaw should use (optical FU/turbidity and species HSI)

Researched 2026-12-06 for the Linaw React Native app (offline, on-device). Deadline 2026-12-08.

> **Errata (2026-12-06, after the PR #101 review).** Where this report and [../SCIENCE_MODEL.md](../SCIENCE_MODEL.md) disagree, the decision record wins. Corrections:
>
> 1. **Illumination order (section 2.2, step 6).** The open question is resolved: Novoa 2015 (p. 704) states that E_ill "served as Ws (Eqs. 6, 7)". There is one Bradford adaptation from E_ill to E and no separate D65 step.
> 2. **Capture angle (section 2.1).** WACODI photographs were taken 0–40° from **nadir**, not 30–40° below the horizon.
> 3. **Carp curves (sections 3.3–3.4).** The USFWS V7 and V11 graphs describe maximum midsummer temperature and maximum salinity, not a single reading. The decision record uses the numbers in the USFWS text instead (temperature 5 / 20–28 / 34.5 °C; salinity 0–2 / 6 ppt).
> 4. **Synthetic test (section 2.5).** `fu_roundtrip.py` has been replaced by [`wacodi_reference.py`](wacodi_reference.py) and its asserted tests [`test_wacodi_reference.py`](test_wacodi_reference.py). Section 2.5 describes the earlier script and is kept for the record.

How to read this report:

- Every number has a source. In tables the source is given as a DOI or URL in the same row. The full list is at the end (section 5).
- Read means I opened the primary text in this session (PDF, full-text XML or rendered page). Secondary means the number came from a paper or review that cites the original, and I name the original.
- Derived means I worked the number out myself, for example by reading a value off a published graph or by running my own test script. Derived numbers are always labelled.
- This is not legal advice. The licence notes describe what the LICENSE files and publisher pages say.

---

## 0. Short answer

| Part | Recommendation | Why |
|---|---|---|
| A. Optical | Write our own TypeScript implementation of the WACODI pipeline (Novoa et al. 2015). Map hue angle to FU with the Novoa et al. 2013 Table 6 transition angles. Do not port any GPL code. | WACODI is the peer-reviewed algorithm behind EyeOnWater and has been validated against radiometers. All of its steps are published equations, so we can implement it ourselves. The FU angle table is public and appears in both a GPL Java codebase (SNAP) and an OGL-v3 Python codebase (FUME). |
| A. Turbidity | Without a grey card, no published method gives turbidity (or even a relative index) from a single phone photo. Options: drop turbidity from the HSI, or offer an optional calibrated mode with an 18% grey card that follows HydroColor (Leeuw & Boss 2018). The turbidity equation is in a CC BY paper, so we can implement it ourselves. | HydroColor's turbidity method needs three images (grey card, sky, water) plus exposure and ISO data. Any colour-only index from the same photo is mostly redundant with FU. A brightness-only index means nothing under auto-exposure. |
| B. Temperature and salinity | Build the curves from the cited literature in section 3.3, not from the seed values. Use the USFWS common carp HSI curves for carp. | Several seed values are wrong (see the flags). |
| B. FU and turbidity | No published source gives FU-based suitability for any of the five species. Only common carp has a species-specific turbidity curve, and it is in JTU. Exclude both factors from the HSI by default and compute the geometric mean over the factors that have evidence (renormalised exponent). Do not set them to SI = 1. Show FU and water appearance as information only. | Setting SI = 1 inside a four-factor geometric mean makes the HSI higher. FU and turbidity taken from the same photo are correlated, so they would double-count. |

---

## 1. Part A: optical model comparison

### 1.1 Candidate comparison

| Option | Reliability | Availability and licence | Code or equations? | Fit for Linaw |
|---|---|---|---|---|
| WACODI (Novoa, Wernand & van der Woerd 2015, L&O Methods 13:697-711, [doi:10.1002/lom3.10059](https://doi.org/10.1002/lom3.10059)) | Peer-reviewed. Tested on 43 stations: r² = 0.93 with station-specific illumination correction, r² = 0.80 (slope 1.06) with the generic sunny/overcast correction (Read: paper text). This is the algorithm the EyeOnWater server runs ([Malthus et al. 2020](https://doi.org/10.3390/rs12101578)). | The article PDF states **CC BY-NC** ("Creative Commons Attribution-NonCommercial License"). The paper says a MATLAB routine is in its Supporting Information; I could not check that file's licence. The CSIRO Python port at [bitbucket.csiro.au/projects/ASC/repos/wacodi](https://bitbucket.csiro.au/projects/ASC/repos/wacodi/browse) needs a login (it redirected to the login page). | **Equations only.** We implement them ourselves. Algorithms and equations are not covered by the CC licence on the article text. | **Best fit.** It takes a single sRGB JPEG with no grey card, matching our UX. |
| EyeOnWater app (MARIS / NIOZ / Citclops) | The user-picked FU is validated against radiometers: only 3% of images differ by more than 2 FU between observer and image, and observers read about 0.5 FU higher ([Malthus 2020](https://doi.org/10.3390/rs12101578), Read). | **No public source code found** for the mobile apps (GitHub search for "eyeonwater"; the only MARIS repos are web viewers with no licence). The FU-from-image step runs on the EyeOnWater **server** using WACODI (Malthus 2020). [ai4os-hub/eyeonwater-yolo](https://github.com/ai4os-hub/eyeonwater-yolo/blob/main/LICENSE) is MIT, but it is a YOLOv8 photo classifier (for example "water_good"), not the FU algorithm. The EyeOnWater "behind the science" pages now return 404. | Neither | Use WACODI directly. |
| EyeOnWater Raspberry Pi (Rüssmeier, Stahl & Becker 2025, JSSS 14:203, [doi:10.5194/jsss-14-203-2025](https://doi.org/10.5194/jsss-14-203-2025), CC BY 4.0) | Peer-reviewed DIY sensor. Uses DNG RAW plus a reference grey card and WACODI. Most images land within ±2 FU of reference colour charts, with a systematic offset at FU 6-14 (Read). | Code is on Zenodo ([doi:10.5281/zenodo.13828687](https://doi.org/10.5281/zenodo.13828687)). Zenodo returned **403** to me, so the **licence is unverified**. | Python (per the paper) | Useful as a second reference implementation of WACODI, once we can read its licence. |
| HydroColor (Leeuw & Boss 2018, Sensors 18:256, [doi:10.3390/s18010256](https://doi.org/10.3390/s18010256), CC BY 4.0) | Peer-reviewed. Rrs within 26% of a radiometer, turbidity within 24% of a Hach 2100Q turbidimeter, validated only up to 80 NTU (Read). | **Source code is public under GPL-3.0**: [github.com/Thomas-Leeuw/HydroColor](https://github.com/Thomas-Leeuw/HydroColor), [LICENSE](https://github.com/Thomas-Leeuw/HydroColor/blob/main/LICENSE). C# / .NET MAUI. All optics are in `HydroColor/Services/OpticalPropertiesCalculator.cs`. | Code is copyleft. The **equations are in the CC BY paper**, so we can implement them ourselves without the GPL. | Turbidity only, and **it needs an 18% grey card, a sky photo, a water photo, locked white balance, and EXIF exposure time and ISO**. It does not produce FU. |
| Hue-angle and FU lookup tables (Novoa et al. 2013, JEOS:RP 8:13057, [doi:10.2971/jeos.2013.13057](https://doi.org/10.2971/jeos.2013.13057)) | Peer-reviewed lab spectrophotometry of the re-made FU solutions. Used by SNAP, FUME, Burggraaff 2022 and Pitarch 2019. | The article is open access, but I could not verify its licence (the JEOS site returned 403). The table is factual data. | Data table (21 angles) | **Use this table** (section 2.3). |
| van der Woerd & Wernand 2015 (Sensors 15:25663, [doi:10.3390/s151025663](https://doi.org/10.3390/s151025663), CC BY 4.0) and 2018 (Remote Sens. 10:180, [doi:10.3390/rs10020180](https://doi.org/10.3390/rs10020180), CC BY 4.0) | Peer-reviewed. Defines the hue-angle convention and sensor-specific polynomial corrections. | Open access, CC BY 4.0 (Read). | Equations | Use the hue-angle convention. **Do not use their 5th-order polynomial Δ**: it corrects for satellite band settings, was fitted on 37-230°, and does not apply to phone RGB. Neither paper contains the FU boundary table; that table is in Novoa 2013. |
| ESA SNAP optical-toolbox FU operator (`FuAlgo.java`) | Widely used ESA toolbox. Implements vdW&W 2015/2018 plus the Novoa 2013 table. | **GPL-3.0**: [repo](https://github.com/senbox-org/optical-toolbox), [LICENSE.html](https://github.com/senbox-org/optical-toolbox/blob/master/LICENSE.html) | Java (satellite only) | Only useful for cross-checking the angle table. Do not copy it. |
| Cefas FUME (Python) | Government lab code that reproduces vdW&W 2015. | **Open Government Licence v3.0** ([license.md](https://github.com/CefasRepRes/FUME/blob/master/license.md)). OGL v3 is permissive with attribution; GitHub shows "NOASSERTION" only because it does not recognise OGL. | Python plus CSV data (`data/hue_angle_limits_NWW2013.csv`) | Its CSV matches Novoa 2013 Table 6 exactly. It is a permissively licensed copy of the table we can cite. **Do not use** its `hue_angle_limits_WW2010.csv`, which is the older 2010 scale with different numbers. |
| Burggraaff et al. 2022 smartphone RAW (Front. Remote Sens., [doi:10.3389/frsen.2022.940096](https://doi.org/10.3389/frsen.2022.940096)) | Peer-reviewed. RAW plus calibration gives about 10% Rrs accuracy and 2% band-ratio accuracy. JPEG is much worse (Read). | **GPL-3.0**: [github.com/burggraaff/smartphone-water-colour](https://github.com/burggraaff/smartphone-water-colour/blob/master/LICENSE) | Python. Needs RAW and a grey card. | Not feasible by the deadline. Its JPEG results are our best estimate of realistic accuracy (section 2.6). |
| Other GitHub "forel ule" repos (jobel-openscience/FUME, zhuzhu94854693/Forel-Ule-Index, CefasRepRes/forel_ule, Sen2-Lake-Watch QGIS) | Not peer-reviewed. All satellite-focused. | Most have **no licence**, so treat them as all rights reserved. | n/a | Do not use. |

**About GPL-3.0:** porting any GPL-3.0 code (HydroColor, SNAP, burggraaff) would make the whole app GPL-3.0. There is also a known, unresolved conflict between the GPL and App Store distribution terms. Implementing the published equations ourselves avoids both problems.

### 1.2 Recommendation for Part A

Implement WACODI in TypeScript from the paper's equations, with the Novoa 2013 FU table. Reasons:

- It is the only peer-reviewed, validated pipeline that works from one ordinary JPEG with no reference card.
- It is the method EyeOnWater uses, so our results stay comparable with a large citizen-science dataset.
- The licence risk is low because we write the code ourselves.

Cite Novoa et al. 2015 and Novoa et al. 2013 in the app's "About the science" screen.

---

## 2. Part A: exact pipeline

### 2.1 Capture conditions (published)

These come from WACODI's acquisition protocol (Read: [doi:10.1002/lom3.10059](https://doi.org/10.1002/lom3.10059)) and HydroColor's viewing geometry (Read: [doi:10.3390/s18010256](https://doi.org/10.3390/s18010256)).

- Point the camera at about **135° azimuth from the sun**. WACODI accepts a nadir angle of **0-40°**; HydroColor uses **40° from nadir**. The aim is to avoid sun glint.
- Use calm water. WACODI analysed only calm-sea stations. HydroColor says its ρ value is accurate below about 5 m/s wind and should not be used on choppy water.
- No shadows or objects in the water area. A WACODI station shaded by boats and a jetty came out bluer than the reference.
- Clear sky or uniform overcast. Scattered cloud gave the largest errors in both WACODI and HydroColor, and WACODI recommends clear skies.
- No flash. Take the photo close to the water so auto white balance works on the water scene.

### 2.2 Processing steps

Equation numbers below refer to Novoa et al. 2015.

1. **Decode** the 8-bit sRGB values S ∈ [0, 255].
   - **Implementation risk (not from the papers):** many phones (for example iOS since Display P3 capture) save HEIC/JPEG in **Display P3**, not sRGB. If the image decoder ignores the embedded ICC profile, P3 values will be treated as sRGB and every hue will shift. Convert to sRGB first, or apply the matching P3 matrix. I did not test this on devices.
2. **Exclude clipped pixels.** Drop any pixel with a channel at 0 or 255. This is my own recommendation, based on the derived test in section 2.5: FU 1-3 and FU 20-21 sit at the edge of the sRGB gamut and saturate.
3. **Linearise (gamma expansion).**
   - **WACODI Eq. 4:** L = ((S/255 + 0.055)/1.055)^γ for S/255 > 0.04045. Below 0.04045 WACODI leaves the value unchanged. WACODI used **γ ≈ 2.2**: its lab test measured γ near 2.2 (Samsung EK-GC100) and 2.0 (Nikon), and it adopted 2.2 for all images.
   - **Standard sRGB (IEC 61966-2-1, general knowledge):** C ≤ 0.04045 → C/12.92, otherwise ((C+0.055)/1.055)^2.4.
   - **Recommendation:** use the IEC curve by default and keep WACODI's γ = 2.2 as a switchable option.
   - Evidence for the choice: Burggraaff 2022 found that sRGB linearisation of JPEGs "had very little effect" on hue angle and FU (median hue difference 7.1° without, 7.0° with) (Read: [doi:10.3389/frsen.2022.940096](https://doi.org/10.3389/frsen.2022.940096)). My derived round-trip test (section 2.5) shows the IEC curve reproduces the exact FU class on ideal sRGB data, while γ = 2.2 shifts FU 20-21 by one class.
4. **Convert sRGB to XYZ (D65)** with X′ = M·L (Eq. 5, matrix taken from Pascale 2003):
   ```
   M = [[0.4124, 0.3576, 0.1805],
        [0.2126, 0.7152, 0.0722],
        [0.0193, 0.1192, 0.9505]]
   ```
5. **Chromatic adaptation** (Bradford, Eqs. 6-8):
   ```
   B = [[ 0.8951,  0.2664, -0.1614],
        [-0.7502,  1.7135,  0.0367],
        [ 0.0389, -0.0685,  1.0296]]
   ICM = B⁻¹ · diag(B·Wd / B·Ws) · B
   ```
   - The source white is D65, Ws = [0.95047, 1.0000, 1.08883]. The destination white is the equal-energy illuminant **E**, Wd = [1, 1, 1].
   - Then X = ICM·X′.
6. **Water illumination correction.** This is WACODI's sky-reflection handling.
   - WACODI models the camera signal as Lsfc = Es·Rrs + ρ·Lsky (Eq. 9) and defines an effective illuminant Eill = Lsfc·Es / (Lsfc − ρ·Lsky) (Eq. 11), with **ρ = 0.029**.
   - Without field spectra, it uses one of two **generic Eill XYZ vectors** as the source white in the Bradford step: **sunny [0.96, 1.00, 0.99]**, **overcast [0.98, 1.00, 1.05]**. Scattered cloud (cloud cover below 4/8) gets the sunny vector.
   - **Open question:** the paper does not say clearly whether Eill replaces D65 as Ws or is applied after the D65→E step. The Raspberry Pi implementation got its best results with "linear scaling" and the sunny vector ([JSSS 2025](https://doi.org/10.5194/jsss-14-203-2025)).
   - **Action:** check against the WACODI MATLAB Supporting Information before coding. Make it a constant we can unit-test.
   - The UX needs a "sunny / overcast" toggle. A defensible default is sunny, because WACODI's sunny-sky illumination coordinates were less dispersed.
7. **Chromaticity** (Eq. 12): x = X/(X+Y+Z), y = Y/(X+Y+Z).
8. **Hue angle** (Eq. 13; also vdW&W 2015 and Novoa 2013 Eq. 4):
   - α = atan2(y − y_w, x − x_w) mod 2π, then convert to degrees.
   - The white point is **x_w = y_w = 1/3** (illuminant E, after the adaptation to E). SNAP uses 0.333333.
   - The angle is measured **counter-clockwise from the +x axis**. Blue water has a large angle (about 230°) and brown water a small one (about 20°).
   - Do **not** add the vdW&W satellite polynomial Δ.
9. **Sub-image selection.** These are WACODI's actual glare and sky-reflection rules (Read).
   - Tile the image into a grid of **8 × 6 sub-images of 41 × 41 px** each (the original images were 4608 × 2592 px). For each tile, compute percentiles P(z) of α over all 1681 pixels.
   - Keep a tile only if all of these hold:
     1. **P(5) > 21° and P(95) < 230°.** The tile is dominated by natural-water hues.
     2. **P(90) − P(10) < 4°.** The surface is flat, has no whitecaps, and the viewing geometry is stable.
     3. **P(90) − P(10) > 0.8°.** This excludes artificial objects.
     4. **Median saturation** (distance of (x, y) from the white point) **> 0.02**. This rejects near-white or grey pixels, where illumination errors dominate.
   - Among the tiles that pass, pick the **minimum P(50)** as α_w. The reasoning: tiles further away have a larger ρ and so more blue sky reflection, which raises α.
   - Malthus 2020 notes that the EyeOnWater server uses this "most stable, lowest hue" rule, and that using 36 instead of 16 sub-sections had little effect.
   - **Our adaptation (not published):** scale tile size and grid with image resolution (keep about 41 px tiles relative to a 4608 px wide frame), and report "no valid water area" if no tile passes.
   - **How this differs from a simple brightness/saturation filter.** WACODI does not threshold brightness. It removes sky glint in two ways: physically, through the ρ-based illumination vector, and statistically, through hue-homogeneity and minimum-P50 selection. A saturation floor (0.02) is only one of its four rules.
10. **Map hue angle to FU** using Novoa 2013 Table 6 (section 2.3). Loop i = 1…20: the first i with α > T_i gives FU = i. If none matches, FU = 21. SNAP additionally treats α > 232° as invalid (FU 0).

### 2.3 FU hue-angle transition table

Sources:

- Novoa, Wernand & van der Woerd 2013, Table 6, [doi:10.2971/jeos.2013.13057](https://doi.org/10.2971/jeos.2013.13057) (Read from the [VLIZ PDF](https://www.vliz.be/imisdocs/publications/77/259477.pdf)).
- The same values appear in [FUME `hue_angle_limits_NWW2013.csv`](https://github.com/CefasRepRes/FUME/blob/master/data/hue_angle_limits_NWW2013.csv) (OGL v3) and in SNAP [`FuAlgo.java`](https://github.com/senbox-org/optical-toolbox/blob/master/opttbx-fu-operator/src/main/java/eu/esa/opt/fu/FuAlgo.java) (GPL-3.0). All Read.

| FU | Assign FU if α > T (°) | FU | Assign FU if α > T (°) |
|---|---|---|---|
| 1 | 227.168 | 12 | 62.186 |
| 2 | 220.977 | 13 | 56.435 |
| 3 | 209.994 | 14 | 50.665 |
| 4 | 190.779 | 15 | 45.129 |
| 5 | 163.084 | 16 | 39.769 |
| 6 | 132.999 | 17 | 34.906 |
| 7 | 109.054 | 18 | 30.439 |
| 8 | 94.037 | 19 | 26.337 |
| 9 | 83.346 | 20 | 22.741 |
| 10 | 74.572 | 21 | α ≤ 22.741 (SNAP floor 19.0) |
| 11 | 67.957 | invalid | α > 232.0 (SNAP only) |

- For FU swatch colours in the UI, use the CIE XYZ (illuminant E) values of each FU solution in Novoa 2013 **Table 4**, converted to sRGB. I used them in section 2.5.
- WACODI notes that FU 20 and 21 are only about **4°** apart, against an average of about 10° between classes (Read). The brown end is therefore the least reliable.

### 2.4 Relative turbidity without a grey card

**Honest finding: I found no published, validated method that gives a turbidity index, absolute or relative, from a single uncalibrated phone photo.**

- **HydroColor's method** is the published reference.
  - Leeuw & Boss 2018: turbidity = 22.57·Rrs(R) / (0.044 − Rrs(R)), capped at 80 NTU (Read: [doi:10.3390/s18010256](https://doi.org/10.3390/s18010256); the same formula is in the [GPL source](https://github.com/Thomas-Leeuw/HydroColor/blob/main/HydroColor/Services/OpticalPropertiesCalculator.cs)).
  - It needs Rrs = (Lt − ρ·Ls) / (π·Lc/0.18), with ρ = 0.028. That means three images (18% grey card, sky at 130° from nadir, water at 40° from nadir), locked white balance, and relative radiance (DN − black level) / (exposure time × ISO).
  - Without the grey card there is no Ed, so there is no Rrs.
- **Why the shortcuts fail.**
  - A **brightness-only index** (for example mean red DN) is undone by auto-exposure. HydroColor has to divide by exposure time and ISO, and even then it needs the grey card ratio.
  - A **colour-only index** (R/G ratio, hue, saturation) is a function of the same chromaticity that gives FU, so it adds little independent information.
  - Malthus 2020 found **no significant relationship** between EyeOnWater FU and Secchi depth, SPM or chlorophyll across 13 Australian inland waters. The authors say the app "should not be used as a surrogate for other water quality variables" (Read: [doi:10.3390/rs12101578](https://doi.org/10.3390/rs12101578)).
  - Global FU-to-Secchi products (Pitarch et al. 2021, ESSD 13:481) compute Secchi depth from IOPs (Lee et al. 2015), not from FU directly (Read: [essd-13-481-2021](https://essd.copernicus.org/articles/13/481/2021/)).
- **Least-unsupported options**, in order:
  1. **Do not compute turbidity in no-card mode.** Show "water appearance: FU n" only.
  2. **Optional calibrated mode.** Implement HydroColor's published equations ourselves (from the CC BY paper, not the GPL code), with the user's 18% grey card.
     - Risks: React Native camera libraries may not expose locked white balance or reliable EXIF ExposureTime/ISO on every device.
     - Burggraaff 2022 reports that HydroColor Rrs from different phones "regularly differ by as much as 50%" (Read).
  3. If a number is required anyway, label it a **qualitative "appearance" class** (for example "clear / greenish / brownish-turbid-looking") derived from FU. **Do not** treat it as a second HSI factor.

### 2.5 Derived round-trip test (my own script, not published)

**Method.** I took the Novoa 2013 Table 4 XYZ(E) of FU 1-21 and adapted them E→D65 (Bradford). I encoded them as 8-bit sRGB with the IEC curve at two luminances (Y = 0.5 and 0.15), then ran them back through the pipeline above. Script: `fu_roundtrip.py` (since replaced; see the errata at the top).

**Results.**

- **IEC decoding:**
  - At Y = 0.15 it returned the correct FU class for every class checked (1-3 and 18-21 shown).
  - At Y = 0.5, FU 1 and FU 2 came back as FU 3, and FU 20-21 as 19-20. The cause is channel clipping (R = 0 or B/R = 255); FU 1-3 are at or beyond the sRGB gamut edge.
- **WACODI γ = 2.2 decoding** shifted brown hues up by about 1.5-2° (for example FU 21: 21.0° → 22.8°). That misclassified FU 20 → 19 and FU 21 → 20 even at Y = 0.15.

**What it means for the app.**

- Reject clipped pixels.
- Expect weak discrimination at FU 1-3 and FU 19-21.
- These cases should be unit tests.

### 2.6 Expected real-world accuracy (published)

- **WACODI:** r² = 0.93 between image α and radiometer α with station-specific illumination; r² = 0.80 with the generic sunny/overcast vectors. 68 of 71 simulations were within 5° (Read).
- **EyeOnWater observer vs WACODI image FU:** only 3% differ by more than 2 FU; observers read about 0.5 FU higher (Malthus 2020, Read).
- **JPEG vs a WISP-3 radiometer** (Burggraaff 2022, Read):
  - median hue difference **7.1°**
  - median FU difference **1**
  - **26%** exact FU matches and **59%** partial matches
  - RAW replicate variability: **0.19-0.62 FU**, **2.1-6.8°** of hue
- **Conclusion:** report FU as an integer with roughly ±1 FU uncertainty.

### 2.7 Reference dataset protocol (for our own validation)

**Ground truth per site:**

- A trained observer reads FU with a **physical FU scale** (the original liquid scale, or the Novoa et al. 2014 "modern FU" filter scale, [doi:10.2971/jeos.2014.14025](https://doi.org/10.2971/jeos.2014.14025), not read in full).
- The reading is taken **above a white Secchi disc lowered to about half the Secchi depth, in the shade** (Wernand & van der Woerd 2010, Fig. 4, Read: [doi:10.2971/jeos.2010.10014s](https://doi.org/10.2971/jeos.2010.10014s)).
- Record Secchi depth (cm).
- If possible, measure turbidity with a portable nephelometer (NTU), as HydroColor did with a Hach 2100Q, or take TSS samples.

**Printed or on-screen FU swatches:** I found no validation of them as ground truth. Use them only for UX, not for validation.

**Metadata to record:**

- time, GPS, sun azimuth and elevation
- phone model, OS, file format and colour space (sRGB / P3)
- EXIF exposure and ISO
- viewing nadir and azimuth angles
- sky state (clear / overcast / scattered)
- wind and surface state
- shadows and objects in frame

**Design:**

- At least 3 photos per site, at least 2 independent observers (Malthus 2020 used only 2 users and flagged that as a limitation), and at least 2 phone brands.
- Choose sites that cover the green-to-brown FU range of Philippine ponds and lakes.

**Metrics:**

- exact and ±1 FU agreement
- hue-angle median absolute difference
- confusion matrix
- results broken down by phone and by sky state

**Synthetic tests:** use the section 2.5 FU 1-21 sRGB vectors as automated unit tests.

---

## 3. Part B: species suitability (HSI) model

### 3.1 Source comparison

| Source | Species covered | Parameters with numbers | Reliability | Licence / availability |
|---|---|---|---|---|
| **USFWS HSI blue-book: Common carp** (Edwards & Twomey 1982, FWS/OBS-82/10.12, [govinfo PDF](https://www.govinfo.gov/content/pkg/GOVPUB-I49-PURL-LPS101804/pdf/GOVPUB-I49-PURL-LPS101804.pdf); [USGS record](https://pubs.usgs.gov/publication/fwsobs82_10_12)) | Carp only. I found no USFWS HSI model for tilapia, milkfish, African catfish or snakehead in this session's searches. The series covers North American species, so one is unlikely to exist, but I did not check the full series index. | SI curves for turbidity (JTU), adult temperature, embryo temperature, juvenile/fry temperature, salinity, DO, and others. | Literature-based expert model, US waters, 1982. Not validated for tropical ponds. | US federal government work, generally public domain (17 U.S.C. §105). Free PDF (Read, curves digitised by eye). |
| USFWS HSI standards (103 ESM, 1981) | None (methodology only) | none | Methodology | Not retrieved. Not needed for numbers. |
| **FishBase** species summaries ([fishbase.se](https://www.fishbase.se/)) | All 5 | Temperature range only. No salinity numbers in the summaries. | Compilation. The range is often an aquarium or habitat range (for example snakehead 23-27 °C). | FishBase states **CC BY-NC 4.0** on its citation page (via search result; I did not read the footer directly). Citing numbers is fine. Bulk redistribution is NC-restricted. |
| **AquaMaps** (marine) | **Milkfish only.** Catfish and snakehead return "not a marine species". Tilapia and carp have no marine map. Freshwater AquaMaps (`main/home_fw.php`) returned 404. | Envelope: min / preferred 10th / preferred 90th / max for depth, temperature, salinity, and others. | Statistical envelope from ocean half-degree cells (milkfish n = 358). **It does not represent ponds or brackish/fresh culture.** | **CC BY-NC 3.0** (stated in the [aquamapsdata R package README](https://rdrr.io/github/raquamaps/aquamapsdata/f/README.md); the aquamaps.org T&C page was not read). |
| **FAO CASIP** fact sheets ([fao.org/fishery/en/culturedspecies/…](https://www.fao.org/fishery/en/culturedspecies/oreochromis_niloticus/en)) | Tilapia, milkfish, catfish, carp. **There is no sheet for *Channa striata*** (404). | A few temperature numbers. Almost no salinity tolerance numbers. | Expert-written; 2005-2007 updates. | © FAO, cite as instructed on the page. Rendered with JavaScript; Read in the browser. |
| **SEAFDEC/AQD** manuals (AEM 36 tilapia 2004, [repository](https://repository.seafdec.org.ph/handle/10862/2401); [milkfish page](https://www.seafdec.org.ph/?p=135269); Garcia in FAO [AC282E](https://www.fao.org/4/ac282e/AC282E04.htm)) | Tilapia, milkfish | Temperature and salinity ranges. Green-water practice, qualitative only. | Philippine-relevant extension material. | AEM 36 is "© 2004 … All rights reserved". Cite numbers; do not copy text. |
| **BFAR** | n/a | No numeric BFAR tilapia or milkfish water-quality table found online. | n/a | Could not access. |
| **Peer-reviewed tolerance studies** (sections 3.3-3.5) | All 5 | Temperature and salinity | Mostly short lab trials on juveniles or fry. | Mixed: many are CC BY or CC BY-SA. Numbers can be cited. |

**Recommendation for Part B:**

- Build the temperature and salinity trapezoids from the peer-reviewed and agency numbers in section 3.3, noting the life stage.
- For carp, use the USFWS curves as given. They are piecewise-linear with intermediate breakpoints, so a plain trapezoid is a simplification.
- Do **not** use the AquaMaps milkfish salinity envelope (26-39 psu). It is an ocean-grid artefact and would wrongly mark brackish and freshwater ponds unsuitable.
- Keep FU and turbidity out of the HSI score (section 3.6).

### 3.2 AquaMaps envelope actually retrieved (milkfish, *Chanos chanos*, SpecID Fis-22748)

Source: [aquamaps.org ShowMapParam, Fis-22748](https://www.aquamaps.org/preMap.php?cache=1&SpecID=Fis-22748), AquaMaps 2019-10, n = 358 cells (Read).

| Variable | Min | Pref min (10th) | Pref max (90th) | Max |
|---|---|---|---|---|
| Water temp (surface, °C) | 13.27 | 21.09 | 29.0 | 33.2 |
| Salinity (surface, psu) | 25.97 | 32.22 | 35.73 | 38.86 |

AquaMaps envelopes for tilapia, African catfish, snakehead and carp are **not available**: not marine species, and the freshwater portal returned 404.

### 3.3 Temperature, cited values and seed check

| Species | Optimum / preferred | Tolerance / lethal | Source (DOI/URL) | Seed (opt; tol) | Flag |
|---|---|---|---|---|---|
| Nile tilapia | 29-31 °C optimal growth (Nehemia et al. 2012, cited in a review) | lethal min 10-11 °C; stress and disease at 37-38 °C | Abd El-Hack et al. 2022, Int J Biometeorol 66, [doi:10.1007/s00484-022-02347-6](https://doi.org/10.1007/s00484-022-02347-6) (Secondary) | 25-32; 14-38 | Optimum is acceptable but could narrow to about 27-32 (see the FAO row) |
| | preferred 31-36 °C | lower lethal 11-12 °C, upper lethal 42 °C | FAO CASIP *O. niloticus* (Rakocy, updated 2006), [fao.org](https://www.fao.org/fishery/en/culturedspecies/oreochromis_niloticus/en) (Read) | | Tolerance 14-38 is conservative against lethal limits of 11-12 and 42. Acceptable if intended. |
| | "normal tolerance" 17-35 °C | tolerates 8-42 °C | SEAFDEC AEM 36 (Eguia & Romana-Eguia 2004), [repository](https://repository.seafdec.org.ph/handle/10862/2401) (Read) | | |
| | — | 14-33 °C (habitat range) | FishBase *O. niloticus* summary, [fishbase.se](https://www.fishbase.se/summary/Oreochromis-niloticus.html), Ref. 3 (Read) | | |
| | growth highest at 32 °C (tested 24, 28, 32) | — | Likongwe et al. 1996, Aquaculture 146:37, [doi:10.1016/S0044-8486(96)01360-9](https://doi.org/10.1016/S0044-8486(96)01360-9) (abstract) | | |
| Milkfish | 26-32 °C (cage grow-out) | — | SEAFDEC/AQD "Farming milkfish", [seafdec.org.ph/?p=135269](https://www.seafdec.org.ph/?p=135269) (Read) | 26-32; 15-40 | OK |
| | below 23 °C reduces survival, feeding and growth (fry and juveniles) | juvenile lethal limits 8.5 °C and 42.7 °C (Lin 1969) | Garcia (SEAFDEC) in FAO AC282E, [fao.org/4/ac282e/AC282E04.htm](https://www.fao.org/4/ac282e/AC282E04.htm) (Secondary) | | Lower tolerance 15 is conservative |
| | — | 15-43 °C | FishBase *C. chanos*, Ref. 43081 (Read) | | |
| | AquaMaps (ocean) preferred 21.09-29.0 | AquaMaps range 13.27-33.2 | AquaMaps Fis-22748 (Read) | | Do not use (ocean grid) |
| African catfish | 26-32 °C satisfactory for fingerling growth | — | Kasihmuddin et al. 2021, Animals 11:3497, [doi:10.3390/ani11123497](https://doi.org/10.3390/ani11123497) (Read) | 25-30; 10-35 | **Optimum upper bound too low.** The evidence supports about 26-32. |
| | higher growth 25-33 °C, highest at 33 (Britz & Hecht 1987, Aquaculture 63:205) | — | as cited in Huong et al. 2021, [doi:10.22144/ctu.jen.2021.012](https://doi.org/10.22144/ctu.jen.2021.012) (Secondary) | | **Tolerance upper bound of 35 conflicts** with best growth at 33. No CTmax found. |
| | — | 8-35 °C | FishBase *C. gariepinus*, Ref. 6465 (Read) | | |
| Striped snakehead | optimum 30 °C; growth better at 27-33 °C than at 24 or 36 °C (fry, 90 days) | 50% mortality at 10 °C and 40 °C; first deaths at 13 °C (cooling) and 37 °C (warming) | Huong et al. 2021, Can Tho Univ. J. Sci. 13:10, [doi:10.22144/ctu.jen.2021.012](https://doi.org/10.22144/ctu.jen.2021.012) (Read) | 25-32; 15-38 | Optimum OK (could be 27-33). Tolerance 15-38 matches the onset of mortality; LT50 is 10-40. |
| | fingerlings: highest growth at 31 °C, falling at 34 °C (Chinh 2014, MSc thesis) | — | as cited in Huong et al. 2021 (Secondary) | | |
| | — | 23-27 °C | FishBase *C. striata*, Ref. 1672 (Read). Likely an aquarium range. | | Do not use |
| Common carp | 20-28 °C optimum growth, lab (Huet 1970) | upper lethal adult about 34.5 °C; feeding stops at 5 °C; growth falls below 13 °C and at 30 °C or above | USFWS HSI carp (Edwards & Twomey 1982), [govinfo PDF](https://www.govinfo.gov/content/pkg/GOVPUB-I49-PURL-LPS101804/pdf/GOVPUB-I49-PURL-LPS101804.pdf) (Read) | 20-28; 4-35 | OK. Upper tolerance 35 vs lethal 34.5. |
| | **USFWS SI curve V7** (adult, maximum midsummer temperature), digitised by eye: SI 0 at about 5 °C, 0.2 at about 12, 1.0 from about 20 to 26, 0.2 at about 30, 0 at about 35 °C | | same, p. 11 (Derived from the graph) | | Use these breakpoints for carp |
| | V9 (juvenile/fry): SI 0 at about 6, 1.0 from about 22 to 30, 0 at about 38 °C | | same, p. 11 (Derived from the graph) | | |
| | — | 3-35 °C | FishBase *C. carpio*, Ref. 12741 (Read) | | |

### 3.4 Salinity, cited values and seed check

| Species | Optimum / good growth | Tolerance / limits | Source (DOI/URL) | Seed (opt; tol) | Flag |
|---|---|---|---|---|---|
| Nile tilapia | growth comparable at 0 and 8 g/L; higher salinity generally reduced growth; lesions at 16 g/L and 32 °C (tested 0, 8, 12, 16) | — | Likongwe et al. 1996, [doi:10.1016/S0044-8486(96)01360-9](https://doi.org/10.1016/S0044-8486(96)01360-9) (abstract via PSU) | 0-15; 0-25 | **Optimum 0-15 is too wide.** The evidence supports about 0-8 (or up to about 10). |
| | hybrids beat *O. niloticus* above 10 ppt (Kamal & Mair 2005) | survives direct transfer to 18 ppt; mortality differences above 21.6 ppt on direct transfer (Al-Amoudi 1987); growth 60% slower in seawater (Fang & Chiou 1989) | Cnaani & Hulata 2011, Isr. J. Aquacult.-Bamidgeh 63:533, [PDF](https://ija.scholasticahq.com/article/20590.pdf) (Secondary) | | Tolerance 25 is plausible for abrupt exposure. Acclimated fish survive seawater. |
| | — | farmed tilapias (genus-level) "<20-35 ppt" (Balarin & Haller 1982) | SEAFDEC AEM 36 (Secondary) | | Genus-level. Do not use for *O. niloticus* alone. |
| Milkfish | 20-32 ppt (cage grow-out); fry stored at 10-25‰ | — | SEAFDEC/AQD, [?p=135269](https://www.seafdec.org.ph/?p=135269) (Read); FAO CASIP *C. chanos* (Read) | 10-35; 0-60 | Optimum OK |
| | — | juveniles 7.8-108.6 ppt (Lin 1969); 21-day fry 0-70 ppt; 7-day larvae only 16-20 ppt (Duenas & Young 1983); adults found at 158 ppt (Crear 1980) | Garcia in FAO AC282E (Secondary) | | **Lower tolerance needs fixing.** With opt-min 10 and tol-min 0 the trapezoid gives SI = 0 at 0 ppt, yet FAO describes freshwater ponds and lake pens. Set SI(0) > 0. Lin 1969 also reports a juvenile lower limit of 7.8 ppt, so the sources conflict. |
| African catfish | growth and survival higher at 0, 4 and 8 ppt than at 12 ppt; cortisol raised at 8 and 12 ppt | 12 ppt "hampered" growth and health (adults about 180 g, 4 weeks) | Dawood et al. 2022, Environ Sci Pollut Res, [doi:10.1007/s11356-022-19702-0](https://doi.org/10.1007/s11356-022-19702-0) (Read) | 0-5; 0-10 | Optimum about 0-4 is defensible. **Tolerance 10 may be low.** Survival at 12 ppt was reduced, not zero, and no lethal limit was found. |
| Striped snakehead | 2-10 ppt: no significant differences in growth or survival (juveniles, 30 days); 100% survival at 8 ppt | upper lethal not found | Herlina et al. 2024, J. Perikanan UGM 26(1), [doi:10.22146/jfs.90616](https://doi.org/10.22146/jfs.90616), CC BY-SA 4.0 (abstract page Read) | 0-3; 0-8 | **Both bounds look too restrictive.** 10 ppt was tolerated. Tolerance is unknown above 10. |
| Common carp | pond culture 0.1-5.0 ppt (Israel); yields fall at 2.0-3.0 ppt | 7.2 ppt lethal after 36 days (lab); juveniles: above 6 ppt lethal; larvae die above 4 ppt | USFWS HSI carp 1982 (Read) | 0-5; 0-12 | **Seed is wrong.** The optimum should be about 0-2 and the tolerance about 6-7, not 12. |
| | **USFWS SI curve V11** (maximum salinity), digitised: SI 1.0 to about 2.2 ppt, curving down to 0 at 6 ppt | | same, p. 12 (Derived from the graph) | | Use for carp |

### 3.5 FU and turbidity: what the literature does and does not support

| Species | FU (water colour) | Turbidity / Secchi / TSS | Supportable numeric source? |
|---|---|---|---|
| Nile tilapia | None. SEAFDEC AEM 36 says ponds are ready to stock "when the color of the water becomes green" (qualitative) and that plankton-rich water is "brownish, bluish green, or grass green". | Secchi 15-40 cm for tilapia culture attributed to Boyd (1982), seen only in a search snippet (**unverified**). Generic pond guidance: see the next table. | **No** species-specific FU source. Turbidity: unverified. |
| Milkfish | None. "Lab-lab" (benthic algal mat) culture is qualitative (FAO CASIP). | None found | **No** |
| African catfish | None. FishBase notes colour morphs that correlate with turbidity (Ref. 81644), which is not suitability. | None found | **No** |
| Striped snakehead | None. FishBase: "preferring stagnant and muddy water". | None found | **No** |
| Common carp | None | **USFWS V6:** SI 1.0 up to about 75 JTU, falling linearly to 0.2 at 300 JTU (Derived from the graph, p. 10). Text: carp are "extremely tolerant of turbidity"; more than 200 JTU and Secchi under 8 cm are common at spawning sites (Jester 1974) (Read). | Yes, but only in **JTU**, which we cannot measure without a calibrated method. |

Generic, not species-specific, guidance:

| Metric | Numbers | Source |
|---|---|---|
| Secchi visibility, fertilised ponds (Auburn) | under 20 cm: too turbid; 20-30: becoming excessive; **30-45: good if the turbidity is phytoplankton**; 45-60: phytoplankton scarce; over 60: too clear. Assumes a background (non-plankton) visibility of 100-120 cm. | Boyd 2004, Global Aquaculture Advocate, [globalseafood.org](https://www.globalseafood.org/advocate/secchi-disk-visibility-correct-measurement-interpretation/) (Read) |
| Suspended solids, inert, freshwater fisheries | under 25 ppm: no evidence of harm; 25-80: good to moderate fisheries; 80-400: unlikely good; over 400: poor | EIFAC Tech. Paper 1 (1964), [fao.org/docrep/013/al950e/al950e00.pdf](https://www.fao.org/docrep/013/al950e/al950e00.pdf) (Read) |

**Combinations with no supportable numeric source:**

- **FU × all 5 species.** The seed FU ranges (for example "milkfish FU 5-15") have no published basis.
- **Turbidity × tilapia, milkfish, catfish and snakehead.**
- Carp turbidity has a source, but only in JTU, which the app cannot produce.

**Documented fallbacks** (pick one and record it in the issue):

1. **Exclude the factor and renormalise. Recommended.** Compute HSI = (∏ SI_i)^(1/n) over the n factors that have evidence: temperature and salinity for all 5. Show FU as "water appearance" information with the Boyd/SEAFDEC qualitative notes.
   - Trade-off: the score ignores water colour, but nothing in it is invented.
2. **Set SI = 1 for the factor. Not recommended.** It is **not** neutral inside a geometric mean, because it inflates the HSI.
   - Example: temperature SI = 0.1 and salinity SI = 1 give **0.32 (Marginal)** with 2 factors but **0.56 (Moderate)** with 4 factors if FU = turbidity = 1.
   - Example: temperature 0.3 and salinity 0.5 give 0.39 (Marginal) with 2 factors and 0.62 (Moderate) with 4.
   - Both are my own arithmetic.
3. **Coarse literature band applied to all species, clearly labelled "expert assumption".** Use one combined "water appearance" factor, for example SI = 1 for green FU (about 9-13), 0.75 for brown FU (14-21) or blue (1-8), never 0.
   - It must be documented as an assumption, not a citation.
   - The only partial support is that green water is the target state for fertilised tilapia and milkfish ponds (SEAFDEC, FAO), and Malthus 2020 found FU did not predict SDD, SPM or chlorophyll.
   - Trade-off: it gives the impression of precision.

### 3.6 The four-factor geometric mean with photo-derived FU and turbidity

- **The two optical factors are not independent.** FU and any no-card "relative turbidity" index come from the same pixels and the same chromaticity. Their errors from illumination, glare and white balance are correlated.
- **They would carry half the weight.** In a four-factor geometric mean, ln HSI = ¼ Σ ln SI_i. The photo would contribute **50%** of the log-weight, while the two user-measured factors (temperature, salinity), which have the best evidence, would get only 50% between them.
- **One bad photo would be penalised twice.** For example, if glare makes the water look bluish and both optical SIs drop, the HSI is pushed down twice.
- **The temporal scale also differs.** USFWS carp temperature is the "maximum midsummer" temperature (V7), while the user types an instantaneous reading. The app should say that the score reflects current conditions only.
- **Recommendation:**
  - Use at most **one** optical factor.
  - Keep it out of the score until we have local validation (section 2.7).
  - If it is included later, give it lower weight, for example a weighted geometric mean with w_opt ≤ 1/3.
  - Keep SI = 0 meaning "lethal" for temperature and salinity only.

---

## 4. Licence summary (with LICENSE links)

| Item | Licence | Link | Can we port the code? |
|---|---|---|---|
| WACODI paper (text) | CC BY-NC (stated in the PDF) | [doi:10.1002/lom3.10059](https://doi.org/10.1002/lom3.10059) | Implement the equations ourselves. Do not copy the paper's text or figures into a commercial product. |
| WACODI MATLAB (Supporting Information) | **Unverified** | Wiley SI | No (unknown) |
| CSIRO WACODI Python | **Unverified (login wall)** | [bitbucket.csiro.au/…/wacodi](https://bitbucket.csiro.au/projects/ASC/repos/wacodi/browse) | No |
| SNAP optical-toolbox (FuAlgo.java) | GPL-3.0 (copyleft) | [LICENSE.html](https://github.com/senbox-org/optical-toolbox/blob/master/LICENSE.html) | No (it would make the app GPL) |
| HydroColor | GPL-3.0 (copyleft) | [LICENSE](https://github.com/Thomas-Leeuw/HydroColor/blob/main/LICENSE) | No. Implement the CC BY paper's equations instead. |
| burggraaff/smartphone-water-colour | GPL-3.0 | [LICENSE](https://github.com/burggraaff/smartphone-water-colour/blob/master/LICENSE) | No |
| Cefas FUME (Python and CSV tables) | Open Government Licence v3 (permissive, attribution) | [license.md](https://github.com/CefasRepRes/FUME/blob/master/license.md) | Yes, with attribution. Data tables only are useful to us. |
| eyeonwater-yolo | MIT | [LICENSE](https://github.com/ai4os-hub/eyeonwater-yolo/blob/main/LICENSE) | Not relevant (not the FU algorithm). It is built on YOLOv8, whose own licence is AGPL-3.0 (general knowledge, not checked). |
| EyeOnWater mobile app | No public source found | n/a | n/a |
| EyeOnWater RPi (Zenodo) | **Unverified (403)** | [doi:10.5281/zenodo.13828687](https://doi.org/10.5281/zenodo.13828687) | Unknown |
| vdW&W 2015, vdW&W 2018, Leeuw & Boss 2018, Malthus 2020, JSSS 2025 | CC BY 4.0 (stated in each article) | DOIs in section 5 | n/a (papers) |
| Novoa 2013 / 2014 (JEOS:RP) | Open access; **licence unverified** | [doi:10.2971/jeos.2013.13057](https://doi.org/10.2971/jeos.2013.13057) | Table values are facts. Cite them. |
| FishBase | CC BY-NC 4.0 (per FishBase citation page, via search) | [fishbase.se/summary/citation.php](https://fishbase.de/summary/citation.php) | Cite individual numbers. Do not bundle a FishBase extract in a commercial app. |
| AquaMaps | CC BY-NC 3.0 (per the aquamapsdata README) | [README](https://rdrr.io/github/raquamaps/aquamapsdata/f/README.md) | Same as FishBase |
| USFWS HSI carp | US government work, generally public domain | [govinfo](https://www.govinfo.gov/content/pkg/GOVPUB-I49-PURL-LPS101804/pdf/GOVPUB-I49-PURL-LPS101804.pdf) | Yes |
| SEAFDEC AEM 36 | "© 2004 … All rights reserved" | [repository](https://repository.seafdec.org.ph/handle/10862/2401) | Cite numbers only |

---

## 5. References (all URLs/DOIs used)

Additional sources reviewed for the #88 profile decisions:

- Nile tilapia temperature. A systematic review reports a 27–32 °C optimal range, with the best performance toward the upper end. [Systematic review](https://doi.org/10.1111/raq.12331)
- Milkfish salinity. A 90-day fry trial included freshwater and reported the highest growth at 25 ppt. A WorldFish trial reported growth at 0, 20 and 35 ppt and found no statistically significant difference, with limited replication. [Fry trial](https://doi.org/10.1111/j.1439-0426.2006.00698.x) · [WorldFish report, p. 32](https://digitalarchive.worldfishcenter.org/server/api/core/bitstreams/13983fef-7a56-4b77-9528-a2b10ddde071/content#page=32)
- Striped snakehead salinity. Huong and Trinh (2013) included 15 ppt in their three-month growth and survival trial and reported increasing plasma osmolality and ion concentrations across 15–24 ppt in a separate trial. A temperature–salinity experiment reported adaptation at 6 ppt without reduced growth under its test conditions. In a fry trial, growth was higher at 0 and 3 ppt than in the higher-salinity treatments. [Huong and Trinh (2013)](https://ctujsvn.ctu.edu.vn/index.php/ctujsvn/article/view/49) · [Temperature and salinity experiment](https://doi.org/10.22144/ctu.jvn.2019.051) · [Fry trial](https://ctujsvn.ctu.edu.vn/index.php/ctujsvn/article/view/3636)

1. Novoa S, Wernand MR, van der Woerd HJ (2015) WACODI. L&O Methods 13:697-711. https://doi.org/10.1002/lom3.10059 ([PDF read](https://www.vliz.be/imisdocs/publications/96/282796.pdf))
2. Novoa S, Wernand MR, van der Woerd HJ (2013) The Forel-Ule scale revisited spectrally. JEOS:RP 8:13057. https://doi.org/10.2971/jeos.2013.13057 ([PDF read](https://www.vliz.be/imisdocs/publications/77/259477.pdf))
3. van der Woerd HJ, Wernand MR (2015) True colour classification of natural waters… Sensors 15:25663. https://doi.org/10.3390/s151025663
4. van der Woerd HJ, Wernand MR (2018) Hue-angle product for low to medium spatial resolution optical satellite sensors. Remote Sens 10:180. https://doi.org/10.3390/rs10020180
5. Wernand MR, van der Woerd HJ (2010) Spectral analysis of the Forel-Ule ocean colour comparator scale. JEOS:RP 5:10014s. https://doi.org/10.2971/jeos.2010.10014s
6. Novoa S et al. (2014) The modern Forel-Ule scale: a DIY colour comparator. JEOS:RP 9:14025. https://doi.org/10.2971/jeos.2014.14025 (not read in full)
7. Leeuw T, Boss E (2018) The HydroColor app. Sensors 18:256. https://doi.org/10.3390/s18010256
8. Malthus TJ, Ohmsen R, van der Woerd HJ (2020) An evaluation of citizen science smartphone apps for inland water quality assessment. Remote Sens 12:1578. https://doi.org/10.3390/rs12101578
9. Burggraaff O et al. (2022) Accuracy and reproducibility of above-water radiometry with calibrated smartphone cameras using RAW data. Front Remote Sens. https://doi.org/10.3389/frsen.2022.940096
10. Rüssmeier N, Stahl F, Becker F (2025) EyeOnWater Raspberry Pi. JSSS 14:203. https://doi.org/10.5194/jsss-14-203-2025
11. Pitarch J et al. (2021) Global maps of Forel-Ule index, hue angle and Secchi disk depth… ESSD 13:481. https://essd.copernicus.org/articles/13/481/2021/
12. SNAP optical-toolbox FuAlgo.java. https://github.com/senbox-org/optical-toolbox/blob/master/opttbx-fu-operator/src/main/java/eu/esa/opt/fu/FuAlgo.java
13. Cefas FUME. https://github.com/CefasRepRes/FUME
14. HydroColor source. https://github.com/Thomas-Leeuw/HydroColor
15. Edwards EA, Twomey KA (1982) HSI models: Common carp. FWS/OBS-82/10.12. https://www.govinfo.gov/content/pkg/GOVPUB-I49-PURL-LPS101804/pdf/GOVPUB-I49-PURL-LPS101804.pdf
16. FAO CASIP fact sheets: *O. niloticus* (Rakocy), *C. chanos* (Nelson & Marygrace), *C. gariepinus* (Pouomogne), *C. carpio* (Peteri). https://www.fao.org/fishery/en/culturedspecies/{species}/en
17. Garcia LMB, Fisheries biology of milkfish, in FAO AC282E. https://www.fao.org/4/ac282e/AC282E04.htm
18. SEAFDEC/AQD, Farming milkfish. https://www.seafdec.org.ph/?p=135269
19. Eguia RV, Romana-Eguia MRR (2004) Tilapia farming in cages and ponds (AEM 36). https://repository.seafdec.org.ph/handle/10862/2401
20. Abd El-Hack et al. (2022) Effect of environmental factors on growth performance of Nile tilapia. Int J Biometeorol 66. https://doi.org/10.1007/s00484-022-02347-6
21. Likongwe JS et al. (1996) Combined effects of water temperature and salinity… Aquaculture 146:37-46. https://doi.org/10.1016/S0044-8486(96)01360-9
22. Cnaani A, Hulata G (2011) Improving salinity tolerance in tilapias. IJA-Bamidgeh 63:533. https://ija.scholasticahq.com/article/20590.pdf
23. Kasihmuddin, Ghaffar, Das et al. (2021) Rising temperature effects on growth… *Clarias gariepinus*. Animals 11:3497. https://doi.org/10.3390/ani11123497
24. Dawood MAO et al. (2022) … African catfish exposed to high salinity and high-temperature stress. ESPR. https://doi.org/10.1007/s11356-022-19702-0
25. Huong DTT et al. (2021) Effects of temperature on … striped snakehead at fry stage. CTU J Sci 13:10-20. https://doi.org/10.22144/ctu.jen.2021.012
26. Herlina S et al. (2024) Effect of salinity on growth and albumin of *Channa striata*. J Perikanan UGM 26(1). https://doi.org/10.22146/jfs.90616
27. Boyd CE (2004) Secchi disk visibility: correct measurement and interpretation. Global Aquaculture Advocate. https://www.globalseafood.org/advocate/secchi-disk-visibility-correct-measurement-interpretation/
28. EIFAC (1964) Water quality criteria for European freshwater fish: finely divided solids. EIFAC Tech Pap 1. https://www.fao.org/docrep/013/al950e/al950e00.pdf
29. FishBase species summaries: https://www.fishbase.se/summary/{Genus-species}.html
30. AquaMaps *Chanos chanos* Fis-22748: https://www.aquamaps.org/preMap.php?cache=1&SpecID=Fis-22748

---

## 6. Unverified, or could not access

- **WACODI MATLAB Supporting Information:** not downloaded, so its licence and exact Eill application order are unknown. **This is the main open question in the pipeline (step 6).**
- **CSIRO WACODI Python** (bitbucket.csiro.au): login required.
- **EyeOnWater RPi Zenodo record:** HTTP 403, licence unknown.
- **EyeOnWater "behind the science" pages:** 404 (site restructured).
- **JEOS:RP licence** for Novoa 2013/2014: the publisher site returned 403. The Novoa 2014 full text was not read.
- **MDPI article pages:** returned 403. I read vdW&W 2015 via Europe PMC XML, vdW&W 2018 and Malthus 2020 via mdpi-res PDFs, and Leeuw & Boss via Europe PMC.
- **FishBase licence version** (CC BY-NC 4.0 vs 3.0): taken from a search summary; I did not read the footer directly.
- **AquaMaps T&C page:** not read (licence taken from the R package README). Freshwater AquaMaps returned 404, so there are no envelopes for 4 of the 5 species.
- **FAO CASIP *Channa striata*:** no fact sheet exists (404).
- **BFAR numeric water-quality standards:** none found online.
- **USFWS 103 ESM (1981) standards document:** not retrieved.
- **USFWS curve breakpoints** (carp V6, V7, V9, V11): digitised by eye from scanned graphs, about ±1 unit. Re-digitise with a tool before coding.
- **Secondary-only numbers** (original not read): Lin 1969, Duenas & Young 1983, Crear 1980, Villaluz & Unggui 1983 (via Garcia/FAO); Britz & Hecht 1987 and Chinh 2014 (via Huong 2021); Nehemia 2012 (via Abd El-Hack 2022); Al-Amoudi 1987, Kamal & Mair 2005, Fang & Chiou 1989 (via Cnaani & Hulata 2011).
- **Seen only in search snippets, not used in the tables:**
  - "Secchi 15-40 cm for tilapia (Boyd 1982)"
  - *C. gariepinus* fry 0.4 ppt optimum (Ogunsheye & Sogbesan 2005)
  - *C. striata* best at 3 ppt in acid-sulfate water (AACL Bioflux 2019)
  - milkfish "0-145 ppt" (Vikaspedia)
- **Likongwe 1996:** abstract only (via the PSU Pure page), full text not read.
- **Display P3 capture on phones:** general knowledge, not checked against platform documentation.
- **App Store / GPL incompatibility and YOLOv8 AGPL:** general knowledge, not legal advice.
