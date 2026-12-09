# States and navigation (v1.0)

From DESIGN_SYSTEM.md §4 (status bar), §6 (navigation) and §8 (states). Copy follows Appendix A of `docs/UX_CASE_STUDY.md`.

## State cycle: every core-flow screen ships all of these

The assessment flow's copy here supersedes Appendix A of the case study.

| State | Where | Layout and copy | Actions |
| --- | --- | --- | --- |
| First run | Home | The "Your first check" card (three numbered steps) instead of Latest checks | The hero (Start assessment) |
| Empty | History | `EmptyState`: `title2` "No assessments yet" + `body` "Your first takes about 2 minutes." | **Start assessment** |
| Loading | Home, History, Fish, a fish's page | `SkeletonBlock`s shaped like the content, `surface`, no shimmer | — |
| Offline | Home | "Offline · checks still work" chip under the question | — |
| Permission needed | Assessment, before the camera | The camera primer: a Lagoon card with the phone scene, "Linaw needs the camera", then the camera and location rows | **Continue** · Not now (**Open Settings** once refused) |
| Location not ready | Photo review | A warning banner after 30 s: "Still finding your location" + "Move away from trees and roofs. Your photo is kept." The search never stops on its own, so it has no button. Also "No location yet" and "Turn on precise location to save" | **Keep trying** on "No location yet" (Allow location or Open Settings for precise location) |
| Analyzing | Assessment | `largeTitle` "Checking water photo", one slate line, then `ResultsSkeleton` (title bar, 4 chip blocks, 2 tall rows, 3 short rows) | Cancel |
| Rejected | Assessment | `largeTitle` "Photo could not be used" and an error banner with the reason and its fix, e.g. "Too much glare on the water" + "Put the sun behind you, tilt the phone down, and retake the photo." `opticalRejectionCopy()` has six reasons: glare, too dark, water area too small, water colour unreadable, photo unreadable, location not precise | **Retake photo** · Photo tips |
| Not saved yet | Conditions | A warning banner: "Not saved yet" + "Photo accepted · Water appearance FU {class} ({light})." | **Save and score** · Retake |
| Save failed | Conditions | An error banner: "Could not save survey" + "Could not save this assessment. Nothing was lost — try again." The inputs stay | **Save and score** |
| All unsuitable | Results | A warning banner: "No suitable species" + "All five species scored 0 under these temperature and salinity readings." No Best match | **Done** · New survey |
| Saved | Results | `largeTitle` "Assessment results", the record badge "Saved on this phone", the ranking (rows lead with their fish), the limitations note | **Done** · New survey |
| Restored, no photo | Survey detail | A `surface` placeholder: "Photo not available — backups don't include photos" | — |
| Profiles unreadable | Fish, a fish's page | Error banner "Approved profiles unavailable", then "Cannot show species benchmarks" | **Try again** |

Writing rules: use plain words and say what happened and what to do next. Never blame the user. When nothing was lost, say "Nothing was lost". Avoid jargon: "Location ready ±14 m", not "GPS fix acquired (HDOP…)".

## App structure

- **Signed out** (`AuthNavigator.tsx`): Welcome → Create account / Sign in → Forgot password. Welcome is the guide (`OnboardingScreen mode="welcome"`), so how Linaw works comes before the account. **Skip** jumps to the guide's last page, so no one starts without seeing what Linaw can't measure.
- **Signed in** (`MainNavigator.tsx`): tabs **Home · Map · [Capture] · History · Fish**. Settings opens from the person icon in Home's header. The guide opens again from Home (the help icon, or How Linaw works on the first-run card) and from Settings.

## The tab bar on each platform

| Platform | Bar | Capture |
| --- | --- | --- |
| iOS 27 and later | The system tab bar (Liquid Glass), Lagoon tint, SF Symbols filled when active | `tabBarRole: 'prominent'`: the system draws it apart from the bar |
| iOS 26 | The system tab bar (Liquid Glass) | A middle tab with `tabBarSelectionEnabled: false`; pressing it opens the assessment |
| iOS 15–25, Android | Linaw's `FloatingTabBar` (iOS 26 layout, solid) | The middle tab, as on iOS 26 |

How the code decides (`src/app/navigation/tabBar.tsx`): `USE_NATIVE_TABS` is iOS 26 or later, and `PROMINENT_CAPTURE` is iOS 27 or later. `MainNavigator` then mounts `NativeTabs` (`createNativeBottomTabNavigator` from `@react-navigation/bottom-tabs/unstable`) or `FloatingTabs` (`createBottomTabNavigator` with `tabBar={renderFloatingTabBar}`).

- **Capture is a tab whose screen never shows.** Its `tabPress` listener navigates the parent stack to `Assessment`. The floating bar calls `event.preventDefault()` so the tab doesn't switch; native tabs get the same result from `tabBarSelectionEnabled: false`.
- **Adding or changing a tab** touches both navigators: the `TAB_META` entry in `FloatingTabBar.tsx` (label and Skia icon) and the native tab's SF Symbols (outline, plus `.fill` when active). Five slots with Capture in the middle is the limit.
- Tabs are peers: they crossfade (`animation: 'fade'`, or `FocusFade` on native tabs) and never slide, loaded on first visit (`lazy`), and the tab under the assessment stays selected.

## Laying out a tab screen

- **Content scrolls under the bar.** Pad the main scroll view with `useTabScreenInsets()`, which returns `{ top, bottom, scroll }`. Put `top` and `bottom` on the content container and spread `scroll` onto the ScrollView (`{...insets.scroll}`). On the floating bar, `bottom` is the bar's space plus 24 and `top` is the status bar plus 8. On native tabs, UIKit insets the scroll view itself (`contentInsetAdjustmentBehavior: 'automatic'`).
- **Controls pinned to the bottom** of a full-bleed tab (the map's Save this area, History's export bar) go inside `<AboveTabBar>`. It keeps them 12 above the floating bar, or inside the native safe area on iOS 26 and later.
- **Status bar.** Screens draw edge to edge. A screen without a header that scrolls under the clock wraps its scroll view in a `View` and renders `<StatusBarScrim />` as the last child (Home, Fish, History, Settings). On a fish's page, pass `visible={scrim}` (an `Animated` value from the scroll position) so the tinted hero shows at rest and paper fades in as the sheet reaches the top. Full-bleed tops (the map, the camera, the guide) and screens with a system header don't use it.

## Routes

| Transition | Kind | Back |
| --- | --- | --- |
| Start an assessment (tab bar, Home hero, History's empty state) | `fullScreenModal` above the tabs | Cancel or Not now returns to the same tab |
| Settings | Push over the tabs | Back button, top left |
| A fish's page | Push over the tabs | Back pinned top left; system back and swipe |
| How Linaw works | `fullScreenModal` | Close (×) or Done |
| Photo tips · What Linaw can't measure · Your data and privacy · Map preview | Linaw `Sheet` in a `transparentModal` route: full width, to the bottom edge, fitted to content, grabber, radius 32 on top | Drag the grabber down, tap the backdrop, Back |
| Survey detail · Saved areas | Push with the system header | Back |
| Camera → photo review → checking → Conditions → Results | One screen inside the assessment modal. A state machine (`AssessmentFlowController`) swaps the phase; nothing is pushed | **Retake** returns to the camera. Leaving any other way (Android back, a dismissed modal) calls `abandon()`: the unsaved photo is deleted, and a save already in flight still finishes |
| Save and score → Results | The phase becomes `saved` | One-way: the saved result can't be saved twice (the UUID also guards this). **New survey** starts again at the camera |
| Saving in flight | **Save and score** shows a spinner and ignores taps; Retake is disabled | — |
| Delete survey | Native action sheet with the destructive role | — |
| Export | Privacy alert → system share sheet | Never rebuild a share route |

Use native-stack presentations for pushes and full-screen modals. Bottom sheets are the exception: use `components/Sheet` through `SheetRoute` in `MainNavigator.tsx`, with the shared `SHEET` options (`presentation: 'transparentModal'`, `animation: 'none'`, transparent `contentStyle`). iOS 26's system `formSheet` floats with a gap on each side at partial height and can't be made edge to edge, so Linaw draws its own: full width, running to the bottom edge behind the home indicator, sized to content up to just under the status bar. The sheet's content pads the bottom safe area itself. `SheetRoute` slides the sheet away before the route goes, whatever removed it; to go somewhere after a sheet, call its `close(then)`, never `goBack()` then `navigate()`. In dark mode the sheet is `card`, so it stands off the dimmed screen; in light mode it's `bg`.

## The guide (How Linaw works)

- One component, two modes: `welcome` (the signed-out Welcome route; it ends on **Create account**, with **I already have an account** on the first and last pages) and `guide` (a `fullScreenModal`; it ends on **Done**).
- Five pages on the brand surface, one idea each. A progress bar of five lime segments marks the page; it is one `progressbar` element, not five targets.
- **Not a carousel.** A page changes only on Next, Back or a deliberate 56 pt swipe, and only the current page is on screen and in the accessibility tree. After a change, focus moves to the new page's title (`titleRef`, then `AccessibilityInfo.sendAccessibilityEvent(node, 'focus')`).

## Reference implementations

- `src/screens/HomeScreen/HomeScreen.tsx`: `useTabScreenInsets`, `StatusBarScrim`, the first-run card vs Latest checks, the offline chip, and the capture hero as one button.
- `src/screens/SurveyHistoryScreen/HistoryScreen.tsx`: the empty state, a skeleton shaped like the cards, and select mode with the floating export bar in `AboveTabBar`.
- `src/screens/SpeciesScreen/FishDetailScreen.tsx`: a pinned Back button that screen readers reach first, and the scroll-driven `StatusBarScrim`.
- `src/screens/CaptureScreen/CaptureScreen.tsx`: the permission primer (a rationale first, then the request; Open Settings once refused), the camera with the GPS chip and capture tips, and photo review with the location banners. Once the location is ready, review hands the photo to the flow.
- `src/screens/AssessmentFlow/AssessmentFlowScreen.tsx`: the flow's phases (checking, rejected, Conditions, Results) on one screen, and `abandon()` when the modal goes away.
- `src/screens/AuthScreen/AuthScreen.tsx`: labelled fields, the password rule up front, inline validation, plain-language service errors, and one primary in the bottom `ActionBar`.
