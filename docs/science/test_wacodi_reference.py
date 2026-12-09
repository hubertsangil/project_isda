"""Asserted fixtures for the optics-wacodi-1 reference implementation.

Run from the repository root:  python -m unittest discover -s docs/science -v

Two kinds of test, kept apart on purpose:

* ConversionOnly: colour maths only (decode -> XYZ -> adapt -> hue -> FU),
  one pixel at a time, with no quality gates or tile selection.
* FullPipeline: analyse_roi on synthetic ROIs, including the glare/dark gates
  and WACODI tile selection.

Neither is field validation. Synthetic colours are the FU solutions of
Novoa et al. (2013) Table 4 rendered as the 8-bit sRGB a camera would record;
they test that the code matches the specification, not that the
specification matches real water. Field accuracy is measured separately on
the reference dataset (docs/SCIENCE_MODEL.md section 2).

The TypeScript implementation (#91) must pass the same expectations.
"""

import random
import unittest

from wacodi_reference import (
    D65, E, FU_HUE_LIMITS, ILLUMINATION, M_SRGB_TO_XYZ, _mv, analyse_roi,
    bradford, decode_srgb, fu_from_hue, hue_angle, pixel_chromaticity,
    reference_hue, synthetic_fu_rgb, synthetic_roi,
)

LUMINANCES = (0.15, 0.5)   # dark and mid exposure (relative Y)
ALL_FU = range(1, 22)


class ConversionOnly(unittest.TestCase):

    def test_fu_table_is_novoa_2013_table_6(self):
        self.assertEqual(len(FU_HUE_LIMITS), 20)
        self.assertEqual(FU_HUE_LIMITS[0], 227.168)
        self.assertEqual(FU_HUE_LIMITS[-1], 22.741)
        self.assertTrue(all(a > b for a, b in zip(FU_HUE_LIMITS, FU_HUE_LIMITS[1:])))

    def test_fu_boundaries_are_strict(self):
        self.assertEqual(fu_from_hue(227.169), 1)
        self.assertEqual(fu_from_hue(227.168), 2)   # alpha must exceed T
        self.assertEqual(fu_from_hue(22.741), 21)
        self.assertEqual(fu_from_hue(0.0), 21)

    def test_reference_solutions_map_to_their_own_class(self):
        for fu in ALL_FU:
            self.assertEqual(fu_from_hue(reference_hue(fu)), fu, fu)

    def test_srgb_decoding_breakpoint(self):
        self.assertAlmostEqual(decode_srgb(10), 10 / 255 / 12.92)
        self.assertAlmostEqual(decode_srgb(255), 1.0)

    def test_unclipped_synthetic_colours_map_exactly(self):
        """Every FU colour that fits in 8-bit sRGB without clipping maps back
        to its own class, at both luminances and both illuminations."""
        for illumination in ILLUMINATION:
            for y in LUMINANCES:
                for fu in ALL_FU:
                    rgb, clipped = synthetic_fu_rgb(fu, y, illumination)
                    if clipped:
                        continue
                    alpha = hue_angle(*pixel_chromaticity(rgb, illumination))
                    with self.subTest(illumination=illumination, y=y, fu=fu, rgb=rgb):
                        self.assertEqual(fu_from_hue(alpha), fu)

    def test_which_colours_clip(self):
        """FU 1-3 and 19-21 lie at the edge of the sRGB gamut and clip at mid
        exposure; nothing clips at the darker exposure."""
        for illumination in ILLUMINATION:
            for y, expected in ((0.15, set()), (0.5, {1, 2, 3, 19, 20, 21})):
                clipped = {fu for fu in ALL_FU if synthetic_fu_rgb(fu, y, illumination)[1]}
                with self.subTest(illumination=illumination, y=y):
                    self.assertEqual(clipped, expected)

    def test_reference_hue_values(self):
        """Pinned values for the TypeScript port: E_ill is the source white of
        a single Bradford adaptation to E (Novoa 2015, p. 704)."""
        rgb = (90, 130, 80)
        self.assertAlmostEqual(hue_angle(*pixel_chromaticity(rgb, "sunny")), 92.75, places=2)
        self.assertAlmostEqual(hue_angle(*pixel_chromaticity(rgb, "overcast")), 92.64, places=2)
        self.assertEqual(fu_from_hue(92.75), 9)

    def test_no_separate_d65_step(self):
        """Adapting D65 -> E and then E_ill -> E (the order in the first draft)
        moves the same pixel from FU 9 to FU 10 and is not the model."""
        rgb = (90, 130, 80)
        lin = tuple(decode_srgb(c) for c in rgb)
        xyz = _mv(bradford(ILLUMINATION["sunny"], E), _mv(bradford(D65, E), _mv(M_SRGB_TO_XYZ, lin)))
        s = sum(xyz)
        two_step = hue_angle(xyz[0] / s, xyz[1] / s)
        self.assertAlmostEqual(two_step, 79.51, places=2)
        self.assertEqual(fu_from_hue(two_step), 10)


class FullPipeline(unittest.TestCase):

    def run_fu(self, fu, y, illumination="sunny"):
        rgb, _ = synthetic_fu_rgb(fu, y, illumination)
        return analyse_roi(synthetic_roi(rgb, jitter=1), illumination)

    def test_expected_results_dark_exposure(self):
        """Y = 0.15. Rejections are known limits of the published tile rules:
        FU 1 fails P95 < 230 deg, FU 21 fails P5 > 21 deg (its own hue is
        21.0 deg), and FU 5-6 fail the < 4 deg spread rule because +/-1 DN of
        8-bit noise already spreads blue-green hues by more than 4 deg."""
        expected = {fu: fu for fu in ALL_FU}
        expected.update({1: "no_valid_water", 5: "no_valid_water",
                         6: "no_valid_water", 21: "no_valid_water"})
        for fu in ALL_FU:
            r = self.run_fu(fu, 0.15)
            with self.subTest(fu=fu):
                self.assertEqual(r.fu_index if r.ok else r.reason, expected[fu])

    def test_expected_results_mid_exposure(self):
        """Y = 0.5. FU 1-3 and 19-21 have a channel clipped at 255 in every
        pixel, so the glare gate rejects them. Clipped channels distort hue,
        so rejecting them is correct, not a false alarm."""
        expected = {fu: fu for fu in ALL_FU}
        expected.update({fu: "glare" for fu in (1, 2, 3, 19, 20, 21)})
        for fu in ALL_FU:
            r = self.run_fu(fu, 0.5)
            with self.subTest(fu=fu):
                self.assertEqual(r.fu_index if r.ok else r.reason, expected[fu])

    def test_glare_threshold_boundary(self):
        water, _ = synthetic_fu_rgb(12, 0.15)
        for share, rejected in ((0.40, False), (0.41, True)):
            roi = synthetic_roi(water, size=100, jitter=1)
            n_white = round(share * 100 * 100)
            for i in range(n_white):
                roi[i // 100][i % 100] = (255, 255, 255)
            r = analyse_roi(roi)
            with self.subTest(share=share):
                self.assertAlmostEqual(r.glare_ratio, share)
                self.assertEqual(r.reason == "glare", rejected)

    def test_dark_threshold_boundary(self):
        water, _ = synthetic_fu_rgb(12, 0.15)
        for share, rejected in ((0.40, False), (0.41, True)):
            roi = synthetic_roi(water, size=100, jitter=1)
            for i in range(round(share * 100 * 100)):
                roi[i // 100][i % 100] = (0, 0, 0)
            r = analyse_roi(roi)
            with self.subTest(share=share):
                self.assertEqual(r.reason == "dark", rejected)

    def test_grey_sky_reflection_is_not_water(self):
        r = analyse_roi(synthetic_roi((170, 172, 175), jitter=1))
        self.assertFalse(r.ok)
        self.assertEqual(r.reason, "no_valid_water")

    def test_non_water_hue_is_rejected(self):
        r = analyse_roi(synthetic_roi((150, 60, 170), jitter=1))   # purple
        self.assertFalse(r.ok)
        self.assertEqual(r.reason, "no_valid_water")

    def test_lowest_median_hue_tile_wins(self):
        """Left half FU 12 water, right half bluer FU 8 (as if more sky were
        reflected): WACODI keeps the lowest median hue, so FU 12."""
        left = synthetic_roi(synthetic_fu_rgb(12, 0.15)[0], size=64, jitter=1)
        right = synthetic_roi(synthetic_fu_rgb(8, 0.15)[0], size=64, jitter=1, seed=7)
        roi = [l[:32] + r[32:] for l, r in zip(left, right)]
        r = analyse_roi(roi)
        self.assertTrue(r.ok)
        self.assertEqual(r.fu_index, 12)
        self.assertEqual(r.tiles_passed, r.tiles_total)

    def test_overcast_setting_is_used(self):
        r = self.run_fu(12, 0.15, "overcast")
        self.assertTrue(r.ok)
        self.assertEqual((r.fu_index, r.illumination), (12, "overcast"))

    def test_unknown_illumination_is_an_error(self):
        with self.assertRaises(ValueError):
            analyse_roi(synthetic_roi((90, 130, 80)), "cloudy")


def textured_roi(rgb, amp, size=64, seed=1):
    """A size x size ROI of one colour with +/- amp % shading per pixel plus
    small per-channel noise: a rough stand-in for grass or gravel texture."""
    rng = random.Random(seed)
    rows = []
    for _ in range(size):
        row = []
        for _ in range(size):
            s = rng.uniform(1 - amp / 100, 1 + amp / 100)
            row.append(tuple(
                min(254, max(1, round(c * s + rng.randint(-(amp // 4), amp // 4))))
                for c in rgb))
        rows.append(row)
    return rows


class NonWaterSurfaces(unittest.TestCase):
    """Pins a known limit (SCIENCE_MODEL.md section 1.2, O-6): the tile rules
    reject non-water only by colour and texture, so smooth green or straw
    surfaces are accepted. The colours are typical values, not measurements.
    A change to these results is a change to the model's behaviour."""

    GREEN = (86, 125, 70)
    STRAW = (170, 160, 100)
    REJECTED = {
        "soil": (120, 90, 60), "mud": (95, 80, 60), "concrete": (150, 150, 145),
        "asphalt": (70, 70, 72), "blue tarp": (40, 90, 170),
        "green wall": (90, 140, 110), "sand": (200, 180, 140),
        "dark leaves": (40, 70, 35),
    }

    def test_smooth_green_and_straw_surfaces_are_accepted(self):
        for rgb, fu in ((self.GREEN, 9), (self.STRAW, 14)):
            for roi in (synthetic_roi(rgb, jitter=2), textured_roi(rgb, 10)):
                r = analyse_roi(roi)
                self.assertTrue(r.ok, rgb)
                self.assertEqual(r.fu_index, fu)

    def test_strong_texture_fails_the_spread_rule(self):
        for rgb in (self.GREEN, self.STRAW):
            r = analyse_roi(textured_roi(rgb, 25))
            self.assertEqual(r.reason, "no_valid_water", rgb)

    def test_other_surfaces_are_rejected(self):
        for name, rgb in self.REJECTED.items():
            for roi in (synthetic_roi(rgb, jitter=2), textured_roi(rgb, 10),
                        textured_roi(rgb, 25)):
                self.assertEqual(analyse_roi(roi).reason, "no_valid_water", name)


if __name__ == "__main__":
    unittest.main()
