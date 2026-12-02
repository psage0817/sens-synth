# Scores

Put the group's uncompressed MuseScore files (`.mscx`) here, named by song id
(see `src/songs.ts`). They're kept out of git because they hold the full
arrangements and song lyrics; the app reads lyrics from them at runtime when
they're present, and `scripts/derive_chords.py` reads them to make
`src/data/chords.json`.

To get an `.mscx` from a Drive `.mscz`: an `.mscz` is a zip; unzip it and
take the `.mscx` inside, renamed to `<song id>.mscx`.

| Song id | Drive source |
|---|---|
| put-your-records-on | 2026-2027 / Put Your Records On / Put Your Records On x 李白.mscz |
| ano-yume-wo-nazotte | 2026-2027 / ano yume wo nazotte / ano yume wo nazotte v2.mscz |
| the-cure | 2026-2027 / The Cure / thecure (2) (1) (1).mscz |
| one-of-these-nights | 2026-2027 / One Of These Nights / oneofthesenights.mscz |
| gravity-falls | 2026-2027 / gravity falls / gravityfalls-2.mscz (not in the app) |
| cruel-angels-thesis | 2025-2026 / Cruel Angel's Thesis / cruel angels thesis v1.mscz |
| drag-path-x-let-down | 2025-2026 / ICCA / drag path x let down / drag path x let down 1.2.mscz |
| everytime | 2025-2026 / Everytime / eXattynk.mscz |
| for-good | 2025-2026 / For Good (Senior Song) / ForGood.mscz |
| free | 2025-2026 / Free / Free.mscz |
| is-this-what-love-is | 2025-2026 / ICCA / Is This What Love Is? / itwli-tk.mscz |
| ishas-song | 2025-2026 / Isha's Song / isha.mscz |
| leave-the-door-open | 2025-2026 / Leave The Door Open / Leave the Door Open.mscz |
| lover-girl | 2025-2026 / Lover Girl / Lover Girl.mscz |
| michi-teyu-ku | 2025-2026 / Michi Teyu Ku / MichiTeyuKu.mscz |
| nightingale-lane | 2025-2026 / Nightingale Lane / Nightingale_Lane.mscz |
| perfect-man | 2025-2026 / perfect man / perfect man v2.mscz |
| vodka-cranberry | 2025-2026 / vodka cranberry / vodka cran 3.0.mscz |
| your-idol | 2025-2026 / Your Idol / Your Idol.mscz |
