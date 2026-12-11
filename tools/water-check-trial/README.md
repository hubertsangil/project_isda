# Water check trial

Can a phone's built-in image labeler warn "this may not be water" without bothering people who photographed real water? This kit answers that on real photos **before** anything goes into Linaw. It is separate from the app, and it also gives numbers for open item O-6 in `docs/SCIENCE_MODEL.md`.

It compares three checks: Apple Vision (iOS), ML Kit (Android), and a check with no ML that warns when only a small share of the framing square looks like water.

**[RESULTS.md](RESULTS.md) has the first run**, on photos from Wikimedia Commons.

## 1. Collect photos

To rebuild the first run's photos, for example to run the iOS script on them:

```powershell
python download.py
```

It checks every photo, new or already there, against the SHA-256 in `sources.csv`, and refuses a file that someone has uploaded again on Commons. If a photo doesn't match, ask for the trial's copies instead.

That half-and-half split has been scored, so use those photos only to add Apple Vision with rules chosen on its tuning half. For anything else, use new photos. Photos from the phones that run Linaw are best:

Put original JPEGs in `photos/`. Git ignores them; share them privately.

| Folder | At least | What |
| --- | --- | --- |
| `water` | 40 | Green, brown, calm and rippled water. Some with banks, boats or people at the edge. |
| `objects` | 40 | Desk, hand, face, food, screen, floor, cloth, cardboard, in the centre of the photo |
| `lookalikes` | 30 | Grass, soil, tarp, painted wall, algae mat |

- Use the phone's rear camera at 4:3, aimed as you would in Linaw. On iPhone, choose Settings > Camera > Formats > Most Compatible.
- Don't use photos sent through chat apps: compression changes the colour rules' result.
- Name photos by scene, with `_` before the rest: `pond1_a.jpg`, `pond1_b.jpg`. One scene never lands in both halves.
- Keep every photo, including those that give a bad result.

## 2. Prepare

Needs Python 3.10+ and Pillow. Run everything from this folder. Everyone must use the same photos.

```powershell
python prepare.py
```

This also writes `work/manifest.csv`, the SHA-256 of every photo and of every copy made for the labelers. A photo named like one in `sources.csv` must match its SHA-256 there.

## 3. Label

Both labelers record the SHA-256 of each image they read. `score.py` refuses labels made from any other images, or by an older labeler that didn't record them.

**Android**, with an emulator or phone connected. The app contains the photos and has no internet permission.

```powershell
cd android; .\gradlew.bat :app:installDebug; cd ..
```

```powershell
adb shell am start -n com.linaw.watertrial/.MainActivity
```

When the screen says DONE:

```powershell
cmd /c "adb exec-out run-as com.linaw.watertrial cat files/android.csv > work\android.csv"
```

Then uninstall it, because it holds the photos: `adb uninstall com.linaw.watertrial`. If Gradle can't find the SDK, set `ANDROID_HOME`.

**iOS**, on a Mac with Xcode:

```sh
swift ios/label.swift work/prepared work/ios.csv
```

This uses the Mac's copy of Vision. Before relying on it, spot-check some photos on the iPhone 11. `work/ios_labels.txt` lists every label Vision knows.

## 4. Choose the rules, then score once

```powershell
python score.py tune
```

This shows only half of the photos. Edit `rules.json`: the labels, their minimum confidence, which view to use (`full` photo, framing `square`, or both) and the tile share limit. The Android list is the one scored in RESULTS.md; the iOS list is empty until someone fills it. Don't add labels that fit an honest pond photo, such as Plant, Soil, Sand, Boat or Sky.

When the rules are final:

```powershell
python score.py report
```

This scores the other half and saves the report, with the files it scored (`current_rules.csv`, `manifest.csv`, the labelers' CSVs and `rules.json`), in `results/<date>/`. Commit that folder: it lets anyone check the figures against the exact images. Changing the rules after seeing the report makes the result worthless, so `score.py` refuses to report on photos that a folder in `results/` already scored. Collect new photos instead.

## Reading the result

A labeler is worth building only if it:

- warns on at most 5% of water photos
- catches at least 70% of the objects that today's rules accept
- catches at least 50% of the lookalikes that today's rules accept, because those are what defeat the colour rules
- clearly beats the tile share check

The team still has to agree these limits; the lookalike one was added after the first run and is only proposed. Deciding needs at least 20 held-out water photos, 10 accepted objects and 10 accepted lookalikes. A pass is a screening result: confirm it on new phone photos from other scenes before anything ships.

If ML Kit passes, the team must also decide about privacy: its SDK sends usage metrics to Google, and Linaw's Privacy screen says the app sends no analytics.

**Limits of this trial:** the framing square is approximated as the centre 43% of the photo's short side, the sky is taken as sunny, and about 20 held-out water photos can only show that false warnings aren't common, not that they are rare.
