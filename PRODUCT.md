# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Delegated: Vite + React + TypeScript, deployed as a static site. Hand tracking runs in the browser with MediaPipe, and audio is a Web Audio synth (likely through Tone.js). No backend.

## Users

Primarily the creator: a personal passion project. Sensasians members and friends may play with it.

## Product Purpose

A webcam hand-tracking instrument, themed to the WashU Sensasians a cappella group. Players fingerspell ASL letters to play notes. Success means it's fun to play, and a player can follow along with one of the group's arrangements.

## Positioning

The key is based on American Sign Language instead of an arbitrary gesture map: the ASL letters A–G play the notes A–G. Song mode follows the Sensasians' own arrangements of songs they have performed.

## Operating Context

- Desktop or laptop browser with a webcam. The camera feed stays on the device.
- **Free play:** fingerspell notes and play freely.
- **Learn a song:** pick a song the group has sung. An on-screen chord chart follows the group's arrangement for the player to play along with.

## Capabilities and Constraints

- Sound is a synthesizer. No vocal samples or recordings.
- Still ASL handshapes are reliable. J and Z involve motion, and some letters look alike to a camera (M/N/S/T, U/V).
- **Open:** how chord quality (major, minor, 7th), sharps and flats, and octave are signed.
- Song list: the four Fall 2026 concert songs (Put Your Records On x Libai, Ano Yume wo Nazotte, The Cure, One of These Nights). Chord charts are in `src/data/chords.json`, made by `scripts/derive_chords.py`: Ano Yume wo Nazotte uses the arranger's (hidden) chord symbols; the other three are worked out from the voice parts per half-bar and simplified to the five playable qualities. Lyrics are read from the score files at runtime and are not copied into the code.

## Brand Commitments

- WashU Sensasians theme. The logo and Instagram (@washusensasians) are references the creator will provide.

## Evidence on Hand

- Logo: `public/brand/panda.jpg` (supplied by the creator).
- Scores: `public/scores/*.mscx`, from the group's Drive (2026-2027 folder); credits, tempo and bar counts in `src/songs.ts` come from these.
- The creator's first-screen mockup (MacBook Pro 16" - 2.pdf), shared in session.
- No chord charts yet. Do not invent arrangement content or chords.

## Product Principles

1. **The sign is the note.** Mappings follow ASL letters wherever possible, so the key never needs memorizing.
2. **Play within seconds.** No sign-up and no tutorial wall: allow the camera, see your hand, make a sound.
3. **The group's music, not generic songs.** Song mode reflects how the Sensasians actually arranged each piece.
4. **Respect ASL.** Handshapes are shown accurately and the language is treated as a language, not a gimmick.
