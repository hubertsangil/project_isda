# PR #101 follow-up — Forel-Ule accuracy claim

Reviewed revision `f6a7975`. All four original review findings were addressed, and all 17 Python reference tests passed.

## [P2] Present ±1 FU as a validation target

The science model calls “about ±1 FU” an accuracy claim for Linaw. The cited median error describes another study, and the passing synthetic tests cover the Python reference implementation. Linaw’s field accuracy still needs to be measured. [Science model](https://github.com/hubertsangil/project_isda/blob/f6a7975dd3cbe07a8706e2df347e1b58a2cf4c20/docs/SCIENCE_MODEL.md#L102)

Replace the claim with this wording:

> **Validation target:** At least 80% of eligible guided captures should produce a Forel-Ule class within ±1 of the physical reference. Linaw’s field accuracy is pending validation.

For the overall metric, count an eligible guided capture that the app rejects as a miss. Report the rejection rate separately. Keep deliberately invalid photos in the rejection test set and report their results separately from guided-capture accuracy.

## Acceptance

- [ ] The science model and planned in-app wording describe ±1 FU as a target until field results are available.
- [ ] The field protocol defines the denominator and how it counts rejected guided captures.

The model assumptions A-1 through A-3 still require team sign-off before scoring profiles are frozen. Device decoding and field validation remain feature acceptance work.
