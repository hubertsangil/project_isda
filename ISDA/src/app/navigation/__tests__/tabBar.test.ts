import { nav } from '../../../theme';
import {
  BUTTON_NAV_MIN_INSET,
  floatingBarBottom,
  floatingBarSpace,
} from '../tabBar';

describe('floatingBarBottom', () => {
  it('sits on the gesture handle line, or nav.lift without one', () => {
    expect(floatingBarBottom(0)).toBe(nav.lift);
    expect(floatingBarBottom(24)).toBe(Math.max(24, nav.lift));
  });

  it('keeps nav.lift clear of the 3-button bar', () => {
    expect(floatingBarBottom(48)).toBe(48 + nav.lift);
    expect(floatingBarBottom(BUTTON_NAV_MIN_INSET)).toBe(
      BUTTON_NAV_MIN_INSET + nav.lift,
    );
  });

  it('reserves the bar height on top of that', () => {
    expect(floatingBarSpace(48)).toBe(48 + nav.lift + nav.height);
  });
});
