"""Derive a playable chord chart per song from the group's MuseScore files.

Output: src/data/chords.json  (chords only; lyrics are read at runtime from the
user's own score files and never copied into the repo).
Playable qualities match the hand key: maj, m, 7, maj7, m7, sus4.
"""
import json, sys, xml.etree.ElementTree as ET
from fractions import Fraction as F
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SONGS = {sid: f"{sid}.mscx" for sid in [
    # 2026–27
    "put-your-records-on", "ano-yume-wo-nazotte", "the-cure", "one-of-these-nights",
    # 2025–26
    "cruel-angels-thesis", "drag-path-x-let-down", "everytime", "for-good", "free",
    "is-this-what-love-is", "ishas-song", "leave-the-door-open", "lover-girl",
    "michi-teyu-ku", "nightingale-lane", "perfect-man", "vodka-cranberry", "your-idol",
]}
DUR = {"whole": F(1), "half": F(1, 2), "quarter": F(1, 4), "eighth": F(1, 8), "16th": F(1, 16),
       "32nd": F(1, 32), "64th": F(1, 64), "breve": F(2)}
SHARP = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
FLAT = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"]
# no sharps or flats in the key: spell black keys the way they're usually written
NEUTRAL = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"]
QUAL = {"maj": (0, 4, 7), "m": (0, 3, 7), "7": (0, 4, 7, 10), "maj7": (0, 4, 7, 11), "m7": (0, 3, 7, 10), "sus4": (0, 5, 7)}
# MuseScore tonal pitch class -> name
TPC = {i: n for i, n in zip(range(6, 27), ["Fb","Cb","Gb","Db","Ab","Eb","Bb","F","C","G","D","A","E","B","F#","C#","G#","D#","A#","E#","B#"])}

def dur_of(el, tuplet):
    d = DUR.get(el.findtext("durationType"), F(0))
    if el.findtext("durationType") == "measure":
        return None
    dots = int(el.findtext("dots") or 0)
    total, add = d, d
    for _ in range(dots):
        add /= 2; total += add
    return total * tuplet

def measure_events(measure):
    """yield (onset, duration, [pitches]) for every voice in a measure"""
    voices = measure.findall("voice") or [measure]
    for v in voices:
        t = F(0); tuplet = F(1)
        for el in v:
            if el.tag == "Tuplet":
                n = int(el.findtext("normalNotes") or 1); a = int(el.findtext("actualNotes") or 1)
                tuplet = F(n, a)
            elif el.tag == "endTuplet":
                tuplet = F(1)
            elif el.tag in ("Chord", "Rest"):
                d = dur_of(el, tuplet)
                if d is None:  # full-measure rest
                    continue
                if el.tag == "Chord" and el.find("grace4") is None and el.find("acciaccatura") is None and el.find("appoggiatura") is None:
                    yield t, d, [int(n.findtext("pitch")) for n in el.findall("Note")]
                t += d
            elif el.tag == "location":
                fr = el.findtext("fractions")
                if fr: t += F(fr)

def best_chord(hist, bass):
    total = sum(hist) or 1
    best = None
    for r in range(12):
        for q, iv in QUAL.items():
            # m7 has the same notes as the major 6th chord a third up (Bbm7 = Db6),
            # and singers add 6ths all the time: only call it m7 with its root in the bass
            if q == "m7" and bass != r:
                continue
            tones = {(r + i) % 12 for i in iv}
            inn = sum(hist[p] for p in tones); out = total - inn
            score = inn - 0.6 * out
            if bass is not None and bass == r: score += 0.25 * total
            if q in ("7", "maj7", "m7"):  # the 7th must really be there
                sev = hist[(r + iv[3]) % 12]
                if sev < 0.1 * total: score -= 0.5 * total
                score -= 0.05 * total
            if q == "sus4" and hist[(r + 4) % 12] > 0.05 * total: score -= total
            if best is None or score > best[0]: best = (score, r, q)
    return best[1], best[2]

def derive(path):
    sc = ET.parse(path).getroot().find("Score")
    parts = sc.findall("Part")
    skip_staff = set()
    for p in parts:
        name = (p.findtext("trackName") or "").lower()
        drum = p.find("Instrument/useDrumset") is not None and (p.findtext("Instrument/useDrumset") or "0") != "0"
        if "clap" in name or drum:
            for s in p.findall("Staff"): skip_staff.add(s.get("id"))
    staves = [s for s in sc.findall("Staff") if s.get("id") not in skip_staff]
    keysig = None
    for k in sc.iter("KeySig"):
        keysig = int(k.findtext("concertKey") or k.findtext("accidental") or 0); break
    names = FLAT if (keysig or 0) < 0 else SHARP if (keysig or 0) > 0 else NEUTRAL
    # time signature + tempo
    ts = next(sc.iter("TimeSig"), None)
    num, den = (int(ts.findtext("sigN")), int(ts.findtext("sigD"))) if ts is not None else (4, 4)
    tempo = next(sc.iter("Tempo"), None)
    bpm = round(float(tempo.findtext("tempo")) * 60) if tempo is not None else 100
    nmeas = max(len(s.findall("Measure")) for s in staves)
    measure_len = F(num, den)

    # written chord symbols?
    harm = {}
    for s in staves:
        for mi, m in enumerate(s.findall("Measure")):
            for v in (m.findall("voice") or [m]):
                t = F(0)
                for el in v:
                    rt = el.findtext("harmonyInfo/root") or el.findtext("root") if el.tag == "Harmony" else None
                    if rt:
                        root = TPC.get(int(rt), "C")
                        nm = (el.findtext("harmonyInfo/name") or el.findtext("name") or "").lower()
                        minor = nm.startswith("dim") or (nm.startswith("m") and not nm.startswith("maj")) or "min" in nm or nm.startswith("-")
                        q = ("maj7" if ("maj7" in nm or "ma7" in nm or "^" in nm) else
                             "m7" if minor and ("7" in nm or "9" in nm or "11" in nm) and not nm.startswith("dim") else
                             "m" if minor else
                             "7" if "7" in nm or "9" in nm else "sus4" if "sus" in nm else "maj")
                        harm.setdefault(mi, []).append({"beat": float(t / F(1, den)), "root": root, "q": q})
                    elif el.tag in ("Chord", "Rest"):
                        d = dur_of(el, F(1)); t += d or 0
    measures = []
    if sum(len(v) for v in harm.values()) >= 12:
        # Written symbols: a measure with none simply holds the last chord.
        for mi in range(nmeas):
            measures.append(harm.get(mi, []))
        source = "written"
    else:
        halves = 2 if num % 2 == 0 else 1
        hl = measure_len / halves
        for mi in range(nmeas):
            segs = []
            for h in range(halves):
                hist = [0.0] * 12; low = None
                for s in staves:
                    ms = s.findall("Measure")
                    if mi >= len(ms): continue
                    for on, d, ps in measure_events(ms[mi]):
                        a, b = max(on, h * hl), min(on + d, (h + 1) * hl)
                        if b <= a: continue
                        w = float(b - a)
                        for p in ps:
                            hist[p % 12] += w
                            if low is None or p < low[0] or (p == low[0]): low = (p, w) if low is None or p < low[0] else (p, low[1] + w)
                if sum(hist) < 1e-6:
                    segs.append(None); continue
                r, q = best_chord(hist, low[0] % 12 if low else None)
                segs.append({"beat": float(h * hl / F(1, den)), "root": names[r], "q": q})
            # merge identical halves; drop empty
            out = []
            for sgm in segs:
                if not sgm:
                    continue
                if out and out[-1]["root"] == sgm["root"] and {out[-1]["q"], sgm["q"]} == {"m", "m7"}:
                    out[-1]["q"] = "m7"  # Dm then Dm7 in one bar: just play Dm7
                elif not out or (out[-1]["root"], out[-1]["q"]) != (sgm["root"], sgm["q"]):
                    out.append(sgm)
            measures.append(out)
        source = "derived"
    return {"source": source, "bpm": bpm, "beats": num, "unit": den, "measures": measures}

def main():
    out = {}
    for sid, fn in SONGS.items():
        out[sid] = derive(ROOT / "public" / "scores" / fn)
    dst = ROOT / "src" / "data" / "chords.json"
    dst.parent.mkdir(parents=True, exist_ok=True)
    dst.write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")))
    for sid, d in out.items():
        seq = []
        for m in d["measures"][:16]:
            seq.append(" ".join(c["root"] + ("" if c["q"] == "maj" else c["q"]) for c in m) or "–")
        print(sid, d["source"], d["bpm"], f'{d["beats"]}/{d["unit"]}', len(d["measures"]), "|", " | ".join(seq))

main()
