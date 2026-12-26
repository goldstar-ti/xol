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

## Home

The app opens on your keyboard, a search box and four doors: How it looks, Size and spacing, Keys, What it does. A line above the doors opens Ask. Under them are the last setting you changed, what has not been sent yet, and anything you pin. Home sits in the middle of the bar on every screen and never loses a change. The phone's Back goes up a level at a time and ends there.

## Fit more on a page

The two letters at the top of Home, and beside search in Settings, open a bar for the size of this app itself. Roomy, Normal, Compact and Dense set everything at once. Three sliders set text size, button padding and spacing on their own, and the line of help under each setting can be turned off. The bar counts how many settings are in view while you change it. In Compact and Dense a part opens on as many settings as fit, up from four. The drawn keyboard always keeps its real size. The app starts on Dense, and the choice is kept.

Hide, at the end of the bar above the drawn keyboard, folds the keyboard away and gives its room to the settings. On a screen of 500 by 1,002 that takes the Colours list from 9 settings in view to 20. Show, or any button on the bar, brings it back. In Compact and Dense the Keys page puts its twelve add buttons on one line, with the settings for keys and rows under them.

Sizes are CSS variables set by `paintFit` in `web/src/state.ts`, so new styles should use them.

## Ask

Type what you want, such as "How do I add a new row?". Each answer has two buttons. Do it for me makes the change as one step, which one Undo takes back. Show me how puts a ring round each real button in turn and moves on as you press it. Either way your keyboard stays as it is until you press Send.

- Common questions are answered inside the app, offline: rows, keys, holds, sizes, gaps, toolbar, themes, and any setting switched on or off. Anything else lists the settings that match your words.
- Ask Claude goes further, on your own Claude plan. In the app it copies the question, opens the Claude app (or the share list) with it, and you paste the reply back. The app itself still has no internet access. On a claude.ai page, Claude answers on the page.
- What goes to Claude: your question, the names of the keys on this layout, your theme names, and the settings that match with their values now. Your clipboard is read only when you press Paste the reply.
- Claude's answer is a short list of changes from a fixed set (`Move` in `web/src/plan.ts`). Each is checked against the settings and keys that exist, numbers are kept in range, and an answer with anything else in it is not offered.

`web/src/answers.ts` holds the built-in answers and the question to Claude, `guide.tsx` the steps. `test/ask.mjs` does every built-in answer both ways and fails if they end differently.

## Looks, live

Under How it looks, the keyboard at the foot of the screen is drawn at real size from your own settings, theme, layout and tools, and redraws on every step of a slider. What is changing is marked while it moves, then the mark goes so the look can be judged. Hold for before shows how it was.

- Of the 289 appearance settings changed here, 135 are drawn to WM Keyboard's own measurements, 121 are sketches that show what changes but not exact sizes, and 33 have no picture. The bar above the keyboard says which one you are looking at, and a setting without a picture says so when opened. Another 71 are only set in WM Keyboard.
- The measurements are from `KeyboardScreen.kt` and `KbTheme.kt` at 8fec630. Tool icons and letters are the app's own, so their shapes differ a little from the phone's.
- `web/src/live.tsx` holds the drawings. `npm run e2e` fails if a setting that says it has a picture doesn't change it.

## Settings by touch

What it does is a drawn keyboard. Tap any spot for every option that belongs to it: a key, a bar, the space between two keys, the end of a row, or the space under the keys. Options come in groups (Most used, Size, Looks, Tap, Hold, Swipe and more), and the names along the top jump between them. Tap one key and its own label, hold, swipes and width come first. Panels, Tools and Behind hold the parts with no key.

Hold a spot to work on it by hand. Let go for buttons such as Wider, Copy and Add beside. Drag instead and a key moves, a gap changes the spacing, a row's end moves the row or changes the keyboard's width, the space under the keys sets the padding, and a bar changes its height. Each is one Undo.

Live keyboard, on Home, types as usual. Edit on its toolbar turns the same keyboard into the editor, and Done turns it back.

- 1,401 settings are there, on 1,366 rows, because WM Keyboard sometimes keeps one choice in two or three places. One more is an internal note of WM Keyboard's and is left out.
- Tapping a setting's name opens the passage about it from WM Keyboard's guide, with the guide's picture where that passage has one (104 settings). It all works offline.
- Search answers in parts of the keyboard: the keys with an answer light up, with how many.
- 1,081 rows are switches, choices and sliders you change here. The other 285 are lists, text and settings WM Keyboard asks you something about first, such as a permission. Open goes to that exact row in WM Keyboard.
- Until you open a backup or refresh, the values are WM Keyboard's own choices rather than yours, and Home says so.

`test/touch.mjs` taps 2,565 points across the keyboard and fails if one opens no options. Android moves a tap to the nearest button, so the page asks what is really under the finger (`where` in `dock.tsx`).

## Packages

Settings and models chosen to go together: Best (online first, the phone takes over when the internet drops), Big fingers, Phone only and Light. Each line says what it changes and why, and can be left out. Use applies the settings as one Undo, and never lowers a number you have already set higher. Get opens the model's page in WM Keyboard, where the download is yours to start. Online services need your own account. `web/src/packs.ts` holds the lists; its figures come from WM Keyboard's source. Best also puts English to Sinhala on the toolbar through Google Translate, lines up Gemini's free tier for dictation, and turns the AI writing tools off. Your words, on Packages and on the Voice page, is a list of names and terms for dictation to listen for.

## Make a theme

Looks, then Make a theme. A theme is worked out from three colours: the backdrop, the keys and the accent. Keep one or two you like and a harmony fills in the rest, shown as six small keyboards and worn by the big one at the foot of the screen. Shuffle leaves kept colours alone.

- `core/mix.ts` does the colour sums in OKLCH: harmonies, shades, labels and picture colours. Labels are at least 7 to 1 on flat keys, and a picture is dimmed until its letters reach 4.5 to 1.
- `core/art.ts` draws ten flat backdrops as SVG in the theme's own colours. They are saved into the theme as a WebP picture.
- A picture is chosen with the phone's own picker, made smaller, and read on the phone. Nothing is uploaded.
- Find a photo shows drawings as stand-ins, since the stand-alone app has no internet access. A page inside the keyboard asks it instead (`photos` and `photo` in `bridge.ts`), and WM Keyboard's own search answers with your Unsplash key and each photographer's name.
- Keep can make the matching light or dark one too, and have the two take turns by day and night.

`test/make.mjs` measures 252 mixes for contrast.

## Everything, and Keyboards

Everything lists the add-ons in the three repositories WM Keyboard comes with, its vocabulary packs and its two English dictionaries, with sizes, and all 108 tools. Tools are settings (`disabled_tools`, `extensions_enabled`) and switch here. Add-ons are fetched by the keyboard, so their downloads and switches show only when the page is part of it (`addons`, `addonsStop` and `addonsSet` in `bridge.ts`). `data/addons.json` is made from the repositories' own manifests.

Keyboards puts the settings, layouts and themes you have away under a name and starts a plain set. The list is written down and read back before anything changes. Passwords and keys are never in it.

## Sideways

Turned sideways, the keyboard keeps its real width on the left and the options run in two columns beside it. `useSide` in `state.ts` decides, and the rules are the `.lying` ones in `style.css`.

Which setting belongs where is in `web/src/data/settings.json` (its fields are explained in `web/src/core/doc.ts`), sorted by hand from WM Keyboard's code at 8fec630. `parts.json` holds the parts and their icons, from Tabler Icons (MIT, © Paweł Kuna) plus a few drawn for this. `help.json` and `shots/` are passages and pictures from WM Keyboard's guide, shortened (MIT, © 2026 Wasi Master, `docs-licence.txt`).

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

Versions 0.1.0, 0.2.0 and 0.5.0 opened on an S26 Ultra on 24 December 2026; editing and sending are not yet proven there. Background photos and key effects, shift labels and other rare key fields, diagonal swipes and named versions are in XOL but not here. 0.5.0 is the newest version that has run on a phone. Handing a question to the Claude app is untested on one.
