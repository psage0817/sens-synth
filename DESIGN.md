---
name: Sensasians Hand Synth
description: A webcam hand-tracking instrument in the WashU Sensasians' lilac and panda black.
colors:
  logo-lilac: "#b19ed6"
  sheet-lilac: "#e4d3fb"
  sheet-lilac-high: "#efe3ff"
  sheet-edge: "rgba(78, 52, 132, 0.42)"
  staff-ink: "rgba(78, 52, 132, 0.2)"
  panda-black: "#141118"
  panda-black-hover: "#2a2331"
  ink-soft: "#3b3346"
  white: "#ffffff"
  veil: "rgba(20, 17, 24, 0.42)"
  veil-strong: "rgba(20, 17, 24, 0.6)"
typography:
  display:
    fontFamily: "Helvetica Neue, Helvetica, Arial, PingFang SC, Hiragino Sans, Noto Sans CJK SC, sans-serif"
    fontSize: "clamp(36px, 5.4vw, 64px)"
    fontWeight: 800
    lineHeight: 1.02
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Helvetica Neue, Helvetica, Arial, PingFang SC, Hiragino Sans, Noto Sans CJK SC, sans-serif"
    fontSize: "clamp(26px, 3.3vw, 44px)"
    fontWeight: 750
    lineHeight: 1.05
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Helvetica Neue, Helvetica, Arial, PingFang SC, Hiragino Sans, Noto Sans CJK SC, sans-serif"
    fontSize: "21px"
    fontWeight: 700
    lineHeight: 1.12
    letterSpacing: "-0.01em"
  nav:
    fontFamily: "Helvetica Neue, Helvetica, Arial, PingFang SC, Hiragino Sans, Noto Sans CJK SC, sans-serif"
    fontSize: "19px"
    fontWeight: 650
    lineHeight: 1.18
  body:
    fontFamily: "Helvetica Neue, Helvetica, Arial, PingFang SC, Hiragino Sans, Noto Sans CJK SC, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.4
  label:
    fontFamily: "Helvetica Neue, Helvetica, Arial, PingFang SC, Hiragino Sans, Noto Sans CJK SC, sans-serif"
    fontSize: "15px"
    fontWeight: 550
    lineHeight: 1.4
  score-credit:
    fontFamily: "Helvetica Neue, Helvetica, Arial, PingFang SC, Hiragino Sans, Noto Sans CJK SC, sans-serif"
    fontSize: "11.5px"
    fontWeight: 400
    lineHeight: 1.25
rounded:
  cover: "4px"
  control: "8px"
  row: "10px"
  panel: "14px"
  pill: "999px"
spacing:
  edge: "clamp(16px, 2.6vw, 40px)"
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "28px"
  xl: "48px"
components:
  button-primary:
    backgroundColor: "{colors.panda-black}"
    textColor: "{colors.sheet-lilac}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 26px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.panda-black-hover}"
    textColor: "{colors.sheet-lilac}"
  button-quiet:
    textColor: "{colors.panda-black}"
    rounded: "{rounded.control}"
    padding: "0 12px"
    height: "44px"
  song-nav-item:
    typography: "{typography.nav}"
    rounded: "{rounded.row}"
    padding: "8px 12px"
    height: "52px"
  song-nav-item-current:
    backgroundColor: "{colors.sheet-lilac}"
    textColor: "{colors.panda-black}"
  concert-chip:
    backgroundColor: "{colors.veil}"
    textColor: "{colors.white}"
    rounded: "{rounded.panel}"
    padding: "12px 18px 13px"
  hint-pill:
    backgroundColor: "{colors.veil-strong}"
    textColor: "{colors.white}"
    rounded: "{rounded.pill}"
    padding: "9px 16px"
  segmented-switch:
    backgroundColor: "{colors.veil-strong}"
    textColor: "{colors.white}"
    rounded: "{rounded.pill}"
    padding: "4px"
  segmented-switch-on:
    backgroundColor: "{colors.sheet-lilac}"
    textColor: "{colors.panda-black}"
  title-sheet:
    backgroundColor: "{colors.sheet-lilac-high}"
    textColor: "{colors.panda-black}"
    padding: "20px 18px 14px"
    width: "250px"
    height: "300px"
  score-cover:
    backgroundColor: "{colors.sheet-lilac-high}"
    textColor: "{colors.panda-black}"
    rounded: "{rounded.cover}"
    size: "72px"
---

# Design System: Sensasians Hand Synth

## Overview

**Creative North Star: "The Panda's Music Stand"**

The visitor's own mirrored camera image is the stage. Everything the system adds sits on top of that live picture: score pages in the lilac of the group's logo, type and marks in the panda's black and white, and panda ears and nose drawn onto the visitor's face. The songs are not cards; they are physical stacks of score paper, ruled with faint staff lines, that pass through the visitor's hand. When the camera is off, the logo's lilac ground takes the camera's place and the same chrome sits on it unchanged in shape.

The world is two colours deep. Logo lilac and sheet lilac are the only hues; panda black and white do all the talking. Chrome is sparse and pinned to the edges (the concert chip top-left, the song list down the left, the hint bottom-centre, the gallery switch bottom-right) so the centre of the frame belongs to the visitor and the sheets. Type is Helvetica Neue throughout (the creator's choice), set in medium weights with slight negative tracking for anything large.

Motion follows the hand. Tracking is direct and 1:1; release is a velocity-seeded spring that settles on the nearest title sheet; a pick floods the screen with the title sheet's lilac.

**Key Characteristics:**
- Live mirrored webcam, full-bleed, as the ground; logo lilac as the fallback ground.
- Two lilacs plus panda black and white; no other hue anywhere.
- Score paper as the material: thin lilac planes, hairline violet edges, five-line staff ruling.
- Orthographic isometric stacks for the gallery; a flat scrolling list as the alternate form.
- Helvetica Neue only (system font; Helvetica, then Arial off Apple devices), medium weights (500 to 700) with slight negative tracking for anything large.
- Chrome on dark translucent veils over camera, solid panda black or lilac without it.

## Colors

A two-lilac, panda-black palette lifted directly from the Sensasians logo, with white reserved for type over live video.

### Primary
- **Logo Lilac** (`logo-lilac`): the logo's own ground. The page background whenever the camera is off (gate, browse-without-camera picker). Never used as a fill on top of the camera.
- **Sheet Lilac** (`sheet-lilac`): the paper of every score sheet and the "you are here" colour: the current song chip, the pressed segment of the gallery switch, the pinched hand cursor, the hover chip on "start from scratch", the next screen's ground.
- **Sheet Lilac High** (`sheet-lilac-high`): the lighter face of the title sheet and the list's score covers, and the pick wash that expands to fill the screen.

### Neutral
- **Panda Black** (`panda-black`): primary text on lilac, the primary button, the panda ears and nose on the visitor's face, the concert chip without camera, the `theme-color`.
- **Panda Black Hover** (`panda-black-hover`): hover fill of the primary button only.
- **Soft Ink** (`ink-soft`): secondary text on lilac (ledes, score credits, bar counts).
- **White** (`white`): all type over the camera, the hand cursor ring, focus outlines over camera.
- **Veil** (`veil`) and **Strong Veil** (`veil-strong`): translucent panda-black panels behind chrome over camera. Veil carries a 10px backdrop blur (concert chip, list reading line); Strong Veil sits behind the hint and gallery switch.
- **Sheet Edge** (`sheet-edge`) and **Staff Ink** (`staff-ink`): violet hairlines. Sheet Edge outlines every sheet and cover; Staff Ink rules the five-line staff (raised to 0.3 to 0.34 alpha on title sheets and covers).

### Named Rules
**The Two Lilacs Rule.** The only hues are the two lilacs from the logo. Any new state, accent or highlight is expressed with sheet lilac, panda black or white, never a new colour.

**The Lilac Means Here Rule.** Sheet lilac as a fill on chrome marks the current or pressed thing (current song, pressed segment, pinched cursor, hovered scratch link). Do not use it as decoration.

**The Camera Flip Rule.** Over camera, foreground is white on veils; without camera, foreground is panda black on lilac. Components swap through `--fg` / `--fg-soft`, not by duplicating styles.

## Typography

**Display Font:** Helvetica Neue (system font, pinned by the creator; not bundled), falling back to Helvetica, Arial, then PingFang SC, Hiragino Sans, Noto Sans CJK SC for the group's CJK song credits, then system-ui.

**Character:** One friendly geometric sans, pushed heavy and tight at large sizes so it reads from a step back from a laptop, and left at regular weight for the short explanatory lines.

### Hierarchy
- **Display** (800, clamp(36px, 5.4vw, 64px), 1.02, -0.03em): the gate title and the next screen's song title (which grows to 80px). Balanced wrap, 14 to 16ch.
- **Headline** (750, clamp(26px, 3.3vw, 44px), 1.05, -0.02em): the picker's "Pick a Sensasians song!".
- **Title** (700, 21px, 1.12, -0.01em): song titles in the list; the title sheet uses 23px / 750 centred like a score's first page; the concert term uses 24px / 650.
- **Nav** (650, 19px, 1.18): the song list down the left edge (15px under 760px).
- **Body** (400, 18px, 1.4): ledes on the gate and next screen, 36ch max, in Soft Ink.
- **Label** (550 to 650, 14 to 17px): buttons (17px / 650), hint pill (15px / 550), switch segments (14px / 650), list subtitles (14px).
- **Score credit** (400, 11.5px, 1.25): composer/arranger credits right-aligned on title sheets, tempo (13px / 650) and bar counts with tabular numerals, as on the group's own scores.

### Named Rules
**The Score Page Rule.** Text on a title sheet is laid out like the first page of the group's own MuseScore files: centred title, right-aligned credits, tempo marking, ruled staff, bar count at the foot. Facts come from the score files, never invented.

**The Arm's Length Rule.** Anything read over the camera is 650 weight or heavier at 17px and up, or sits on a veil.

## Layout

Full-viewport, no scroll (`body` overflow hidden). One side gutter token, `edge` (clamp 16px to 40px), positions all edge-pinned chrome. Chrome is absolutely placed at the four edges of the frame; the centre is left to the visitor's face and the sheets:

- Concert chip top-left at the edge gutter; headline centred at the top (min(640px, 70vw)).
- Song list down the left edge from 34% height, min(250px, 24vw) wide, 4px gap between rows.
- Gallery stage: isometric stacks anchored at 60% / 71%, scaled 0.84; or the list at 46% height, min(440px, 46vw) wide, 92px rows with a fixed reading line the active row always lands on.
- Hint pill bottom-centre, gallery switch bottom-right, both clamp(18px, 3.4vh, 32px) from the bottom.

Under 760px: the concert chip folds into a small line under the headline, the song list gets its own veil panel at 150px from the top, stacks shrink to 0.56 scale, the list goes full-width at 52%, and the hint moves to the left edge with its short copy.

## Elevation & Depth

Depth comes from the camera and from the 3D stacks, not from shadow tokens. Chrome is flat; it separates from the video with translucent panda-black veils and backdrop blur, and type over video carries a soft legibility shadow. The one lifted object is the active title sheet, which drops a soft long shadow under itself when it floats out of the stacks.

A left-and-top scrim darkens the camera where type sits; it deepens when the list gallery covers more of the frame.

### Shadow Vocabulary
- **Lift** (`box-shadow`/`text-shadow: 0 1px 14px rgba(0, 0, 0, 0.38)`): legibility halo on type over camera only. Removed on anything sitting on a lilac chip.
- **Floating sheet** (`0 24px 40px -18px rgba(20, 17, 24, 0.45)`): the active title sheet only.
- **Cursor halo** (`0 1px 8px rgba(0, 0, 0, 0.35)`): the hand cursor ring.
- **Ring** (`0 0 0 3px` sheet lilac or white): active / hovered score cover in the list.

### Named Rules
**The Veil Not Card Rule.** Chrome over camera sits on a translucent panda-black veil (0.42 or 0.6) with optional 10px blur, never on an opaque card.

## Shapes

Sheets are square-cornered paper planes with a 1px violet hairline edge; their only rounding is none. Score covers in the list round just 4px. Interactive chrome rounds by scale: 8px for the inline scratch link, 10px for song rows and the error note, 14px for veil panels, and full pills for buttons, the hint and the gallery switch. The hand cursor is a 30px white ring that shrinks to 0.72 and fills sheet lilac on pinch. The panda ears and nose are solid panda-black shapes tracked to the face.

## Components

### Buttons
Rounded and confident, panda black on lilac.
- **Shape:** full pill (999px), 48px tall.
- **Primary:** panda black fill, sheet-lilac text, 17px / 650, 0 26px padding. Hover (fine pointers only) lightens to Panda Black Hover; press scales to 0.97 over 160ms on the out-expo curve; disabled drops to 0.6 opacity with a progress cursor.
- **Quiet:** text-only, 1px underline at 4px offset, 550 weight, 44px tall; hover thickens the underline to 2px.
- **Focus:** 2px panda-black outline at 3px offset (white over camera).

### Song List (navigation)
- Left-edge ordered list of song titles, 52px rows, 19px / 650.
- **Hover:** 28% sheet-lilac wash. **Current:** solid sheet-lilac chip with panda-black text and no text shadow.

### Concert Chip
Top-left veil panel (14px radius, 10px blur) with the concert term at 24px / 650 and concert name at 16px in 86% white. Without camera it becomes solid panda black.

### Hint Pill and Gallery Switch
Strong-veil pills pinned to the bottom. The hint is live-region text describing the current input method. The switch is a two-segment pill (Stacks / List): the pressed segment fills sheet lilac with panda-black text; hover on the other segment is 16% white.

### Title Sheet (signature)
A 250 by 300px plane of Sheet Lilac High, 1px Sheet Edge border, laid out per the Score Page Rule, set in orthographic isometric (rotateX -30deg, rotateY -50deg) between two stacks of plain ruled sheets 6.5px apart. Plain sheets carry the staff ruling as a repeating five-line gradient. Hover turns the face white; the active sheet floats with the Floating sheet shadow. Drag moves sheets 1:1 along the stack axis; release springs to the nearest title sheet.

### Score Cover List Row (alternate gallery)
92px rows: a 72px score-paper cover (4px radius, hairline edge, mini title and staff) beside a 21px title and 14px credit line. The active row rings its cover in sheet lilac and lands on a fixed veil reading line; hover rings it white.

### Panda Overlay and Hand Cursor
Panda ears and nose drawn on the visitor's face in solid panda black; hand landmarks in sheet lilac; a white ring cursor that fills lilac on pinch.

### Pick Wash
Picking a song expands a Sheet Lilac High polygon from the title sheet's corners to the full screen (560ms clip-path), then fades out (360ms) onto the sheet-lilac next screen.

## Do's and Don'ts

### Do:
- **Do** keep the live mirrored camera full-bleed as the ground, and fall back to logo lilac when there is no camera.
- **Do** express every current, pressed or pinched state in sheet lilac with panda-black text.
- **Do** put chrome over camera on veils (rgba(20, 17, 24, 0.42 / 0.6)) with white type and the Lift shadow.
- **Do** draw songs as score paper: lilac planes, hairline violet edges, five-line staff ruling, credits from the real score files.
- **Do** use Helvetica Neue at 500 to 700 with slight negative tracking for anything read over the camera.
- **Do** track the hand 1:1 and resolve releases with a velocity-seeded spring; honour reduced motion by dropping transitions and the wash expansion.
- **Do** gate hover styles behind `(hover: hover) and (pointer: fine)` and keep hit targets at 44px or more.

### Don't:
- **Don't** introduce any hue beyond the two lilacs; no accent colour for states.
- **Don't** present songs as a grid of album cards on dark app chrome.
- **Don't** set chrome on opaque cards over the camera or cover the centre of the frame where the visitor's face sits.
- **Don't** round the score sheets; paper is square-cornered.
- **Don't** invent arrangement content, chords, credits or tempos that the group's scores don't carry.
