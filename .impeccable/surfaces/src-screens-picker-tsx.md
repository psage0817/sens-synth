---
version: 1
slug: "src-screens-picker-tsx"
primary_target: "src/screens/Picker.tsx"
related_targets: []
---

# Song picker

Scope: the first screen after the camera turns on. Mode: Experience (the visitor is inside the instrument; the picker is its lobby).

Job: choose a Sensasians arrangement to learn, or start from scratch in free play. Input is the visitor's hand on webcam (pinch = press, pinch-drag = scroll), with mouse, wheel and keyboard as equals.

Content: the four Fall 2026 concert songs (Sensasians & Reverb Fall Concert), facts pulled from the group's MuseScore files. Gravity Falls Theme exists in the 2026-27 folder but is not on the creator's mockup.

Unresolved: the synth screen design (creator will supply); chord extraction for song mode.

## Direction contract

THESIS: The visitor's own camera image is the stage and the songs are physical stacks of score pages passing through their hand. Refuses the category default of a grid of album cards over a dark app chrome.

OWN-WORLD: Live mirrored webcam full-bleed; logo lilac #B19ED6 and sheet lilac #E4D3FB as the only colour; panda black #141118 and white for type and marks. Sheets are thin lilac planes with hairline violet edges and faint staff ruling, seen in orthographic isometric. Helvetica Neue throughout. Panda ears and nose drawn on the visitor's face in solid panda black.

STORY: Visitor turns on the camera, sees themself become a Sensasians panda, flicks through the concert set by pinching and dragging, and pinches a song (or "start from scratch") to enter the instrument.

FIRST VIEWPORT: Concert label chip top-left; "Pick a Sensasians song!" centred top with "(or, start from scratch)" beneath; song titles stacked down the left edge, active one on a lilac chip; two isometric sheet stacks bottom-left and right with the active song's title sheet floating between them, slightly right of centre; gesture hint bottom centre; gallery switch (Stacks / List) bottom-right.

FORM: Brief-pinned by the creator's mockup (MacBook Pro 16" - 2.pdf) and the every:second stack reference; second form is the creator's Spotify scroll list. seed: none (pinned) — "this is the first screen."; "the first screen should be a song picker. the user can physically scroll through the gallery of songs"; "instead of the cards it could be this spotify scrolling effect... i would like to see both and be able to choose."

Signature interaction: pinch-drag moves sheets 1:1 along the stack axis; release flings with momentum and springs to the nearest title sheet. Motion grammar: tracking is direct, release is a velocity-seeded spring, the pick expands the title sheet's lilac to fill the screen.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
