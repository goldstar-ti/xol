# WM Keyboard Studio for Android

XOL on the phone: change WM Keyboard's keys, themes, size and settings on the phone it runs on. Android 11 or newer, laid out for the Galaxy S26 Ultra. It asks for no permissions, so it has no internet access.

## Install

```
npm ci            # once, in the repository folder
cd android
make push         # build, install on the S26 Ultra, open
```

`make push` looks for the S26 Ultra among the devices `adb` lists and leaves any other tablet or phone alone. In WSL it also tries Windows' `adb.exe`. After the app opens it checks that it is still running, and prints the crash if it isn't.

- `SERIAL=...` picks a device by its name in `adb devices`.
- `APK=file.apk` installs a ready-made file, for a computer without the build tools.
- `FRESH=1` removes a copy signed with another key first. That clears what the app has stored, so send any changes to the keyboard before using it.

The build needs Node, a JDK, and an Android SDK with build tools and a platform, API 30 or newer. It looks in the usual home folders (`~/android-sdk`, `~/Android/Sdk`, `~/jdk/*`), `ANDROID_HOME` and `JAVA_HOME` win when set, and it names anything missing. There is no Gradle.

## Signing key

No key is in this repository. The first build makes one at `~/.config/wm-keyboard-studio/signing.keystore`, with its password beside it. Keep both private and back them up: only a build signed with the same key installs over the app on the phone. `STUDIO_KEYSTORE` names another place.

## Settings by touch

The Settings tab is a drawn keyboard. Tap a part of it for everything WM Keyboard can change about that part. Hold it or swipe it for what happens when you hold or swipe the real one. Panels, Tools and Behind hold the parts with no key: the emoji and clipboard panels, the built-in tools, and things like privacy and power saving. Plugins are left out.

- All 1,402 settings are there, on 1,367 rows, because WM Keyboard sometimes keeps one choice in two or three places. Each row has one home among 98 parts and also shows on any other part it affects.
- Inside a part, rows are in order of when they act: at rest, tap, hold, swipe, by itself, after, set up. Finer settings, ones that wait for a switch and ones for languages you don't use fold away.
- Search answers in parts of the keyboard: the keys with an answer light up, with how many. "Everything on a hold" and nine more are ready to tap.
- 1,081 rows are switches, choices and sliders you change here. The other 286 are lists, text and settings WM Keyboard asks you something about first, such as a permission. Open goes to that exact row in WM Keyboard.
- Until you open a backup or refresh, the values are WM Keyboard's own choices rather than yours, and the list says so.

Which setting belongs where is in `web/src/data/settings.json` (its fields are explained in `web/src/core/doc.ts`), sorted by hand from WM Keyboard's code at 8fec630. `parts.json` holds the parts and their icons, from Tabler Icons (MIT, © Paweł Kuna) plus four drawn for this.

## Action demos

Every action a key can have gets a short looping demo and one plain line: 193 of them, from WM Keyboard's own lists (its key actions, text-editing commands and tools), plus one each for holding and swiping. They are on a key's Does page, and in one list under See what keys can do. Tap a demo to pause it. With animations turned off on the phone, demos stand still and step with Next.

They are pictures drawn from what the keyboard's code does, not recordings, and names and results in them are made up. Seven actions need one more choice that only WM Keyboard's own layout editor offers (which layout, mode, plugin or keyboard, a braille dot, a signal's name, a list of commands), so they can be seen here but not set. `web/src/data/demos.tsx` holds them and `web/src/demo.tsx` plays them.

## How changes travel

**Out.** Send opens WM Keyboard's own import screen on a file made by the app, and you confirm there. Checked against goldstar-ti/wmkeyboard at 8fec630 (0.6.9rc1):

- A `wmkeyboard-settings` file is merged: only the keys in it change. `custom_layouts` is one of those keys, so layouts change in place and keep their ids, and WM Keyboard's own undo can take it back.
- The `themes` section of a `wmkeyboard-config` file replaces every custom theme, so it is written only when all themes were read from a backup.
- If the app has not read the keyboard's own layouts or themes, it never sends a whole list. Each changed one goes as a lone file, which WM Keyboard adds as new.

**In.** Open a full backup (layouts, themes, settings), or use the one-tap refresh, which asks WM Keyboard to export its settings to a folder you pick. The refresh needs "Let other apps control the keyboard", "Export data" and an export folder in WM Keyboard, and never includes themes.

The keyboard you edit is drawn at real size at the foot of the screen, where the real one opens. The real one covers it, so the tools above stay put.

## Folders

- `src/`, `res/`, `AndroidManifest.xml`: the Android shell, two Java files with no libraries.
- `web/`: the screens (React), built into one page inside the app. They use the repository's own packages. `web/src/core` began as copies of XOL's layout, geometry, colour and undo code; `doc.ts` there reads and writes WM Keyboard's files.
- `web/src/data/`: WM Keyboard's own built-in layouts, themes and settings list, MIT licensed, © 2026 Wasi Master.
- `test/`: `make test` runs `push.sh` and `sign.sh` against a stand-in for adb. `npm run e2e` in `web/` drives the screens in a browser. `CHROME` names one to use instead of Playwright's.

Nothing here is part of the hosted editor: `npm run build` at the top makes the same site with or without this folder. `npm run check` there lints this folder too.

## Not yet

Version 0.1.0 opened on an S26 Ultra on 24 December 2026; editing and sending are not yet proven there. Landscape, background photos and key effects, shift labels and other rare key fields, diagonal swipes and named versions are in XOL but not here. 0.3.0 has not run on a phone.
