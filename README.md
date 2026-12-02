# Sensasians Hand Synth

A webcam hand-tracking synth themed to the WashU Sensasians. Fingerspell notes in ASL to play.
It has two screens: the song picker, and the synth with the ASL key, modifiers and chord tabs.

## Run it

You need [Node.js](https://nodejs.org) 18 or newer.

```bash
npm install
```

```bash
npm run dev
```

Open the `Local:` address it prints (usually http://localhost:5173) in Chrome, then click **Turn on camera**.
Browsers only allow the camera on `localhost` or `https`.

## Using the picker

- **Hand:** pinch your thumb and index finger together and drag to flip through the songs. A quick pinch on a song, a title in the list, or "(or, start from scratch)" works like a click.
- **Mouse and keyboard:** drag, scroll, or use the arrow keys. Press Enter or click to pick.
- **Stacks / List** (bottom right) switches between the two gallery styles. You can also open `?gallery=list` or `?gallery=stacks`.

The camera image never leaves your computer. Hand and face tracking run in the browser with MediaPipe, and the models are in `public/models`.

## Where things are

| Path | What |
|---|---|
| `src/songs.ts` | The song list. Credits, tempo and bar counts come from `public/scores/`. |
| `src/screens/Picker.tsx` | The picker screen and its hand, mouse and keyboard input. |
| `src/components/StackGallery.tsx` | The isometric sheet stacks. |
| `src/components/ListGallery.tsx` | The Spotify-style list. |
| `src/screens/Synth.tsx` | The synth screen: reads both hands, plays chords, play-along. |
| `src/components/KeyPanels.tsx`, `HandGlyph.tsx` | The ASL key and modifier panels and their hand drawings. |
| `src/components/TabsPanel.tsx`, `src/data/chords.json` | The chord tabs. Regenerate the chords with `python3 scripts/derive_chords.py`. |
| `src/vision/signs.ts` | Handshape recognition (letters, finger counts, tilt). |
| `src/audio.ts` | The synth sound. |
| `src/components/Overlay.tsx` | Panda ears and nose, fingertip dots, pinch cursor. |
| `src/vision/` | Camera tracking and pinch detection. |
| `public/scores/` | The group's MuseScore files for the 2026–27 songs. |
| `PRODUCT.md`, `DESIGN.md`, `.impeccable/` | Product and design records used by the impeccable skill. |
