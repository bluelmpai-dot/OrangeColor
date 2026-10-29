# Pigmo app (iOS + Android)

The Pigmo website in a native [Capacitor](https://capacitorjs.com) shell, plus a **Palette of the day** home-screen widget on both platforms.

- **The app** is the site itself. `npm run build` copies the pages and `assets/` from the repo root into `www/` and adds two app-only files (`web/native.js`, `web/native.css`). Keep editing the site as usual; the app picks the changes up on the next sync.
- **The widget** shows a new palette every day, the same one on every phone. Tapping it opens that palette in the app (`pigmo://palette/RRGGBB-...`).
  - iOS: small (bands), medium (columns with hex codes) and large (rows) sizes, light and dark.
  - Android: one resizable widget (default 4×2) that drops the labels and header when it gets small, light and dark.
- The daily palette is computed on the device from the date, so the widget works offline and never needs the app to be opened. `web/daily-palette.js` is the reference; `ios/PigmoWidget/DailyPalette.swift` and `android/.../widget/DailyPalette.java` are line-for-line ports. `npm test` pins the output and checks the Java port against it.

## Setup

```bash
cd app
npm install
npm run sync      # build www/ and copy it into both native projects
```

### Android

Needs Android Studio (or the Android SDK with API 36).

```bash
npm run android   # sync, then open in Android Studio
```

Run it, long-press the home screen › Widgets › Pigmo › **Palette of the day**.

### iOS

Needs a Mac with Xcode 16+.

```bash
npm run ios       # sync, then open in Xcode
```

The widget is a separate target, which Xcode has to create once:

1. **File › New › Target… › Widget Extension**. Name it `PigmoWidget`. Untick *Include Live Activity*, *Include Control* and *Include Configuration App Intent*. Activate the scheme when asked.
2. In the new `PigmoWidget` group, delete the Swift files Xcode generated (keep `Info.plist` and `Assets.xcassets`).
3. Drag `ios/PigmoWidget/DailyPalette.swift` and `ios/PigmoWidget/PigmoWidget.swift` into that group, with only the **PigmoWidget** target ticked.
4. Set the PigmoWidget target's **Minimum Deployments** to iOS 17.0 or later, and its signing team to yours.
5. Build and run the **App** scheme, then add the widget from the home screen (long-press › Edit › Add Widget › Pigmo).

Commit the resulting `project.pbxproj` changes.

## Changing things

- **Pages or styles**: edit the site in the repo root, then `npm run sync`.
- **The daily palette algorithm**: change `web/daily-palette.js`, `DailyPalette.swift` and `DailyPalette.java` together, regenerate the vectors in `scripts/daily-palette.test.mjs`, and run `npm test`.
- **Icons and splash screens**: `node scripts/render-icons.cjs` redraws `resources/` from `assets/logo/pigmo-mark.svg` (needs Playwright), then
  `npx @capacitor/assets generate --iconBackgroundColor '#F5F5F7' --iconBackgroundColorDark '#000000' --splashBackgroundColor '#F5F5F7' --splashBackgroundColorDark '#000000'`.

## Notes

- Fonts load from Google Fonts like on the site. Offline, the app falls back to system fonts.
- App ID is `app.pigmo.palettes` (in `capacitor.config.json`). Change it before the first store upload if you want a different one; it can't change afterwards.
