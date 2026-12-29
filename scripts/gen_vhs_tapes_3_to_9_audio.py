#!/usr/bin/env python3
"""Single-load Qwen3-TTS generator for Classroom VHS Tapes 03 through 09.
Uses Anthony's lively approved reference (m04_09_win.wav), clean pronunciation
spellings ('pour-bay', 'Toffel', 'cathoddic'), and 3Blue1Brown teaching pauses."""
import json, os, sys, time
from math import gcd
from pathlib import Path

t0 = time.time()
os.environ["HF_HUB_DISABLE_TELEMETRY"] = "1"
os.environ["HF_HUB_OFFLINE"] = "1"
os.environ["TRANSFORMERS_OFFLINE"] = "1"
sys.path.append("/tmp/mlx_audio_shim")
import numpy as np
import soundfile as sf
import mlx.core as mx
from scipy.signal import resample_poly
from mlx_audio.tts.utils import load_model

OUT_DIR = Path("/tmp/manim_vhs")
OUT_DIR.mkdir(parents=True, exist_ok=True)
LIVELY_WAV = Path("/Users/anthonydimascio/Projects/corrosion-game/voices/m04_09_win.wav")
LIVELY_TXT = "Yes, nice work! You held every single zone inside its passive window all the way down to four hundred twenty meters. Now that is real corrosion engineering!"
MODEL_ID = str(Path.home() / ".cache/huggingface/hub/models--mlx-community--Qwen3-TTS-12Hz-1.7B-Base-bf16/snapshots/a6eb4f68e4b056f1215157bb696209bc82a6db48")

TAPES = {
    "tape03_pourbaix": [
        ("b1", "A pour-bay diagram is a thermodynamic stability map — electrical potential, capital E, on the vertical axis, and P H on the horizontal.", 1.4),
        ("b2", "Between the two dashed water lines — hydrogen evolution below, and oxygen reduction above — liquid water is stable, sloping down at fifty-nine millivolts per P H.", 1.5),
        ("b3", "For iron, low potential gives immunity, acidic water drives corrosion, and mildly alkaline water builds a protective oxide film.", 1.5),
        ("b4", "Now watch the amphoteric trap with aluminum! Raising P H passivates carbon steel, sure, but above P H eight point five, aluminum oxide dissolves straight into aluminate ions!", 2.0),
    ],
    "tape04_tafel_lpr": [
        ("b1", "How do you measure a corrosion rate in two minutes without waiting months for a pipe to rust? Meet mixed-potential theory and the Toffel plot!", 1.3),
        ("b2", "Where the anodic metal oxidation line meets the cathoddic reduction line, total anodic current equals total cathoddic current — giving you E corr and i corr!", 1.5),
        ("b3", "Near E corr, within plus or minus twenty millivolts, current versus potential is almost a straight line whose slope gives polarization resistance, R p.", 1.5),
        ("b4", "By the Stern-Geary equation, i corr equals the Toffel constant B divided by R p — so a higher R p means a much slower corrosion rate!", 2.0),
    ],
    "tape05_faraday": [
        ("b1", "Once you measure corrosion current density, lowercase i corr, how fast is the steel wall actually thinning in millimeters per year?", 1.3),
        ("b2", "Michael Faraday solved this in eighteen thirty-three: mass lost equals total current I times time t times atomic weight M, divided by electrons n times Faraday's constant F.", 1.6),
        ("b3", "Divide by density and area, and you get the engineering penetration rate: zero point zero zero three two seven times i corr times equivalent weight, divided by density.", 1.6),
        ("b4", "For carbon steel, just one hundred microamps per square centimeter dissolves more than a full millimeter of solid steel every single year!", 2.0),
    ],
    "tape06_passivity": [
        ("b1", "Why doesn't stainless steel or titanium rust away instantly in seawater, even though thermodynamics says they should?", 1.3),
        ("b2", "Follow the active-passive polarization curve upward! Current rises through the active nose — until suddenly, at the Flade potential E p p, a nanometer-thin oxide film snaps shut!", 1.6),
        ("b3", "Inside the passive window, corrosion current drops a thousand times! That is why alloys like three sixteen L and titanium survive.", 1.5),
        ("b4", "Just watch out for heat and chloride ions — they push the pitting potential E pit downward, shrinking your safe passive window until localized attack breaks through!", 2.0),
    ],
    "tape07_cp_ir": [
        ("b1", "Cathoddic protection flips the entire metal structure into a cathode by pumping electrons onto it — either from sacrificial zinc anodes, or an impressed-current rectifier.", 1.4),
        ("b2", "Polarizing carbon steel down to minus zero point eight five volts versus a copper sulfate electrode drops anodic iron dissolution virtually to zero!", 1.5),
        ("b3", "Along a hundred-twenty-kilometer subsea pipeline, electrolyte resistance creates I R drop — so potential weakens the farther you get from the rectifier bed.", 1.5),
        ("b4", "Don't crank the voltage too far negative though! Below minus one point two volts, hydrogen bubbles erupt under the coating, causing disbondment and embrittlement!", 2.0),
    ],
    "tape08_scc_he": [
        ("b1", "Why can a gleaming aircraft wing spar or naval landing gear strut snap in half with almost zero visible rust? Stress Corrosion Cracking and Hydrogen Embrittlement!", 1.4),
        ("b2", "S C C requires all three legs of a deadly triad: tensile stress, a susceptible alloy microstructure, and a specific corrosive ion like chloride or hydrogen sulfide.", 1.5),
        ("b3", "On a fracture mechanics plot, whenever crack-tip stress intensity, K one, rises above the alloy's environmental threshold, K one S C C, cracks race right through grain boundaries!", 1.6),
        ("b4", "Break just one leg of the triad — over-age seventy seventy five to T seventy three, add compressive shot peening, or bake out atomic hydrogen at one ninety degrees Celsius!", 2.0),
    ],
    "tape09_pbr_oxidation": [
        ("b1", "In space re-entry or jet turbines above eight hundred degrees Celsius, there is no liquid water — dry hot oxygen attacks metal directly!", 1.3),
        ("b2", "The Pilling-Bedworth Ratio compares the volume of oxide formed to the volume of metal consumed. Below one, like magnesium oxide, the film cracks open porous so oxidation runs linearly!", 1.6),
        ("b3", "Above two, like niobium pentoxide, the oxide swells so violently it buckles and spalls glowing flakes right off the shroud!", 1.5),
        ("b4", "In the golden zone between one and two — like dense alpha-alumina at one point two eight — oxygen diffusion slows down parabolically, x squared equals k p times t, shielding the spacecraft!", 2.0),
    ],
}

model = load_model(MODEL_ID)
ref_np, ref_sr = sf.read(str(LIVELY_WAV), dtype="float32")
if ref_np.ndim > 1: ref_np = ref_np.mean(axis=1)
if ref_sr != model.sample_rate:
    g = gcd(ref_sr, model.sample_rate)
    ref_np = resample_poly(ref_np, model.sample_rate // g, ref_sr // g).astype(np.float32)
ref_mx = mx.array(ref_np)

all_timings = {}
for name, beats in TAPES.items():
    parts, meta = [], []
    t_cur = 0.0
    sr = model.sample_rate
    for key, text, pause_s in beats:
        chunks = []
        for res in model.generate(text=text, ref_audio=ref_mx, ref_text=LIVELY_TXT, lang_code="English", temperature=0.94):
            chunks.append(np.asarray(res.audio))
            sr = res.sample_rate
        seg = np.concatenate(chunks)
        f = min(int(sr * 0.015), len(seg) // 4)
        if f > 0:
            seg[:f] *= np.linspace(0, 1, f)
            seg[-f:] *= np.linspace(1, 0, f)
        dur = len(seg) / sr
        meta.append({"key": key, "start": round(t_cur, 3), "speech_end": round(t_cur + dur, 3), "end": round(t_cur + dur + pause_s, 3)})
        t_cur += dur + pause_s
        parts.append(seg)
        parts.append(np.zeros(int(sr * pause_s), dtype=np.float32))
    full = np.concatenate(parts)
    sf.write(OUT_DIR / f"vhs_{name}.wav", full, sr)
    all_timings[name] = {"total": round(len(full) / sr, 3), "beats": meta}
    print(f"[{time.time()-t0:.1f}s] Wrote vhs_{name}.wav ({len(full)/sr:.2f}s)", flush=True)

(OUT_DIR / "vhs_tapes_3_to_9_timings.json").write_text(json.dumps(all_timings, indent=2))
print(f"[{time.time()-t0:.1f}s] ALL 7 VHS TAPE NARRATIONS DONE!", flush=True)
