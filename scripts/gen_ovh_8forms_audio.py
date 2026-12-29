#!/usr/bin/env python3
"""Generate naturally paced Anthony Qwen3-TTS narration for the Overhead Projector
Manim 'Fontana's 8 Forms of Corrosion' acetate animation + expressive FB-013 M08 retake."""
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
VOICES_DIR = Path("/Users/anthonydimascio/Projects/corrosion-game/voices")
LIVELY_WAV = VOICES_DIR / "m04_09_win.wav"
LIVELY_TXT = "Yes, nice work! You held every single zone inside its passive window all the way down to four hundred twenty meters. Now that is real corrosion engineering!"
MODEL_ID = str(Path.home() / ".cache/huggingface/hub/models--mlx-community--Qwen3-TTS-12Hz-1.7B-Base-bf16/snapshots/a6eb4f68e4b056f1215157bb696209bc82a6db48")

model = load_model(MODEL_ID)
ref_np, ref_sr = sf.read(str(LIVELY_WAV), dtype="float32")
if ref_np.ndim > 1: ref_np = ref_np.mean(axis=1)
if ref_sr != model.sample_rate:
    g = gcd(ref_sr, model.sample_rate)
    ref_np = resample_poly(ref_np, model.sample_rate // g, ref_sr // g).astype(np.float32)
ref_mx = mx.array(ref_np)

def gen(text, temp=0.94):
    chunks = []
    sr = model.sample_rate
    for res in model.generate(text=text, ref_audio=ref_mx, ref_text=LIVELY_TXT, lang_code="English", temperature=temp):
        chunks.append(np.asarray(res.audio))
        sr = res.sample_rate
    seg = np.concatenate(chunks)
    f = min(int(sr * 0.015), len(seg) // 4)
    if f > 0:
        seg[:f] *= np.linspace(0, 1, f)
        seg[-f:] *= np.linspace(1, 0, f)
    return seg, sr

# 1. Fix FB-013: M08 H2S Stress Corrosion Cracking trap with real urgency & clean diction!
m08_txt = "Whoa, watch out — Stress Corrosion Cracking! That happens when tensile stress, a susceptible alloy, and corrosive vent fluid all come together! Hot hydrogen sulfide is pumping atomic hydrogen straight into the outer pressure shell, dropping your cracking threshold, K one S C C, right below crack-tip stress intensity, K one! Switch to titanium grade twelve with a ceramic barrier, or pull out of that plume fast!"
seg, sr = gen(m08_txt, temp=1.06)
sf.write(VOICES_DIR / "m08_h2s_trap.wav", seg, sr)
print(f"[{time.time()-t0:.1f}s] Wrote m08_h2s_trap.wav ({len(seg)/sr:.2f}s)", flush=True)

# 2. Overhead Projector Manim Transparency: Fontana's 8 Forms of Corrosion!
BEATS = [
    ("intro",   "Pull down the screen and flip on the overhead projector! Here are Doctor Mars Fontana's classic Eight Forms of Corrosion — right from Ohio State.", 1.30),
    ("f1",      "Form one: Uniform Attack. Metal dissolves evenly across the whole surface, making it the easiest form to measure and predict with Faraday's Law.", 1.25),
    ("f2",      "Form two: Galvanic Corrosion. Couple two dissimilar metals in salt water, and the more active anode dissolves faster — especially when paired with a huge cathoddic area.", 1.25),
    ("f3",      "Form three: Crevice Corrosion. Under a tight gasket or washer, oxygen runs out, chloride rushes in, and trapped acid turns the gap into a self-feeding pit.", 1.25),
    ("f4",      "Form four: Pitting. Chloride punches through a thin passive oxide film above E pit, drilling deep pinholes even when total weight loss looks tiny.", 1.25),
    ("f5",      "Form five: Intergranular Corrosion. Carbides or precipitates starve the grain boundaries of protective alloy elements, letting corrosion race right between the metal grains.", 1.25),
    ("f6",      "Form six: Selective Leaching, or dealloying. One active element — like zinc in yellow brass — dissolves out, leaving behind a weak, porous copper sponge.", 1.25),
    ("f7",      "Form seven: Erosion Corrosion. High fluid velocity past critical speed physically tears away the protective oxide or monolayer film, exposing fresh bare metal.", 1.25),
    ("f8",      "And form eight: Stress Corrosion Cracking. Tensile stress, a susceptible alloy, and a specific corrosive ion team up to drive sudden brittle cracks.", 1.40),
    ("outro",   "Click any acetate sheet below to inspect each form up close — or grab a Vis-a-Vis pen and mark right on the projected screen!", 1.80),
]

parts, meta = [], []
t_cur = 0.0
for key, text, pause_s in BEATS:
    seg, sr = gen(text, temp=0.94)
    dur = len(seg) / sr
    meta.append({"key": key, "start": round(t_cur, 3), "speech_end": round(t_cur + dur, 3), "end": round(t_cur + dur + pause_s, 3), "dur": round(dur, 3), "pause": pause_s})
    t_cur += dur + pause_s
    parts.append(seg)
    parts.append(np.zeros(int(sr * pause_s), dtype=np.float32))
    print(f"[{time.time()-t0:.1f}s] OVH [{key}] {dur:.2f}s", flush=True)

full = np.concatenate(parts)
sf.write(OUT_DIR / "ovh_8forms_paced.wav", full, sr)
(OUT_DIR / "ovh_8forms_timings.json").write_text(json.dumps({"total": round(len(full)/sr, 3), "beats": meta}, indent=2))
print(f"[{time.time()-t0:.1f}s] ALL OVH + M08 AUDIO DONE! Total={len(full)/sr:.2f}s", flush=True)
