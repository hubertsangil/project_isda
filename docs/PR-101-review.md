# Review: PR #101 — Proposed optical and HSI science model

| Field | Value |
| --- | --- |
| Pull request | https://github.com/hubertsangil/project_isda/pull/101 |
| Reviewed commit | `833b7279b86017bb703ec89d4dd7f39faf7651b1` |
| Review date | December 6, 2026 |
| Recommendation | Request changes before merging |
| Scope | Changed documents and synthetic script; key cited primary sources checked |

## Findings

### 1. [P1] Resolve the illumination-correction order

[SCIENCE_MODEL.md:53](https://github.com/hubertsangil/project_isda/blob/833b7279b86017bb703ec89d4dd7f39faf7651b1/docs/SCIENCE_MODEL.md#L53) lists D65-to-E adaptation followed by sky correction, then leaves the order unresolved. The paper describes the illumination vectors as source whites for the adaptation matrix.

Applying both corrections can materially change classifications: a numerical check changed one sample from FU 11 to FU 13. Specify one exact transformation and add a reference test.

Source: [WACODI paper, pp. 701–702](https://www.vliz.be/imisdocs/publications/96/282796.pdf).

### 2. [P1] Do not treat the carp seasonal-temperature curve as a validated instantaneous-reading curve

[SCIENCE_MODEL.md:189](https://github.com/hubertsangil/project_isda/blob/833b7279b86017bb703ec89d4dd7f39faf7651b1/docs/SCIENCE_MODEL.md#L189) says the user supplies a current reading, but the selected carp V7 curve represents maximum midsummer water temperature. These are different inputs.

A cool morning reading can therefore produce a high score despite unsuitable seasonal maxima. Use a curve supporting instantaneous assessment, or explicitly identify and approve this substitution as an unvalidated modeling assumption.

Source: [USFWS source, printed p. 11](https://www.govinfo.gov/content/pkg/GOVPUB-I49-PURL-LPS101804/pdf/GOVPUB-I49-PURL-LPS101804.pdf).

### 3. [P2] Correct the capture-angle reference

[SCIENCE_MODEL.md:128](https://github.com/hubertsangil/project_isda/blob/833b7279b86017bb703ec89d4dd7f39faf7651b1/docs/SCIENCE_MODEL.md#L128) instructs 30–40° below horizontal. That equals 50–60° from nadir, whereas WACODI describes photographs taken 0–40° from nadir.

Correct the wording and use the same convention in capture guidance and recorded metadata. Otherwise the validation dataset follows a different geometry from the cited protocol.

Source: [WACODI acquisition method, printed p. 699](https://www.vliz.be/imisdocs/publications/96/282796.pdf).

### 4. [P2] Make the synthetic evidence reproducible and distinguish it from pipeline validation

[fu_roundtrip.py:35](https://github.com/hubertsangil/project_isda/blob/833b7279b86017bb703ec89d4dd7f39faf7651b1/docs/science/fu_roundtrip.py#L35) runs only luminance 0.5, although the research reports results at 0.15 too. It prints results without assertions and skips illumination selection, quality rejection and tile selection.

Its generated FU4 `[0,205,240]` and FU19 `[255,169,47]` would be rejected by the proposed dark/glare gates despite their successful lookup results. Add both luminances, asserted expectations, and separate conversion-only versus full-pipeline tests.

## Overall assessment

The proposal's direction is sensible: removing unsupported turbidity estimates and explicitly documenting assumptions improves the baseline. However, A-1/A-2 and the unresolved carp digitization remain approval gates, not validated biological thresholds.

## Verification and limitations

- Read all four changed files at the reviewed commit.
- Ran the inspected pure-math synthetic script.
- Reproduced the classification difference between using the sunny illumination vector as source white and applying it after a separate D65-to-E correction.
- Compared the proposed capture geometry and illumination procedure with the WACODI paper.
- Checked the USFWS definition of the carp temperature variable.
- No reported PR status checks were present at review time.
- No mobile build or field-validation campaign was run.
- This review has not been posted to the pull request, and the pull request was not modified.
