#!/usr/bin/env python3
"""Generate 3Blue1Brown-paced Anthony Qwen3-TTS narration for classroom Manim videos.
Defines every variable explicitly (capital I = total current, lowercase i = current density,
capital A = surface area; E_corr, E_pit, E_rp) with generous pauses so equations and graphs breathe."""
import json
import os
from math import gcd
os.environ["HF_HUB_DISABLE_TELEMETRY"] = "1"
os.environ["HF_HUB_OFFLINE"] = "1"
import sys
from pathlib import Path
shim = Path("/tmp/mlx_audio_shim")
sys.path.append(str(shim if shim.exists() else Path.home() / "Documents/VoiceLab/.venv/lib/python3.12/site-packages"))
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

# 3Blue1Brown-style pacing: atomic clauses, explicit symbol definitions, real visual breathing room!
TAPES = {
    "vhs_tape01_paced.wav": [
        # (beat_key, spoken_text, trailing_pause_sec)
        ("hook",      "Why does making a bronze flange larger shift the Evans curve to the right?", 1.85),
        ("def_I",     "First, let's be clear about the symbols. Capital I is total current, measured in amps.", 1.50),
        ("def_i",     "Lowercase i is current density. That is the current per unit area, in amps per square centimeter.", 1.60),
        ("def_A",     "And capital A is the exposed surface area of the metal.", 1.50),
        ("eq1",       "So total cathodic current, capital I, equals lowercase i multiplied by capital A.", 2.40),
        ("log_intro", "Now, the horizontal axis on an Evans diagram is logarithmic. Taking the base-ten logarithm of both sides turns multiplication into addition.", 1.45),
        ("eq2",       "Log of capital I... equals log of lowercase i... plus log of capital A.", 2.80),
        ("morph_10",  "Watch what happens as the bronze cathode grows ten times wider than the steel bolt.", 1.35),
        ("log_10",    "Because the base-ten log of ten is plus one, that entire cathodic line shifts one full decade to the right.", 2.60),
        ("morph_100", "At one hundred times the area, log of one hundred is plus two — two full decades to the right.", 1.65),
        ("takeaway",  "That pulls the steel bolt to a higher coupled potential, and drives it to dissolve about twelve times faster.", 2.80),
    ],
    "vhs_tape02_paced.wav": [
        ("hook",      "How can you tell from a cyclic polarization scan whether a corrosion pit will keep growing, or heal itself?", 1.85),
        ("axes",      "On the vertical axis is electrical potential, capital E. On the horizontal axis is the log of lowercase i, the current density.", 1.75),
        ("ecorr",     "And this dashed gold line is E corr — the open-circuit corrosion potential of the alloy.", 1.75),
        ("fwd_scan",  "During the forward scan upward, the passive oxide film keeps current density tiny... until chloride ions break through at the pitting potential, E pit.", 2.60),
        ("rev_intro", "Now we reverse the voltage scan back downward.", 1.45),
        ("pos_hyst",  "If the dashed return curve swings to the right — meaning higher current density than on the forward scan — that is positive hysteresis.", 2.30),
        ("pos_erp",   "Acidic chloride trapped inside the pit blocks the oxide from healing. So the repassivation potential, E r p, drops below E corr... and active pits keep growing.", 2.80),
        ("neg_intro", "Now switch to a molybdenum-bearing alloy, like Alloy six twenty five.", 1.50),
        ("neg_hyst",  "The reverse scan drops to the left instead — lower current density — which is negative hysteresis.", 2.10),
        ("neg_erp",   "Here, the repassivation potential E r p stays well above E corr, so any small surface scratch heals itself right back over.", 2.80),
    ]
}

def main():
    model = load_model(MODEL_ID)
    ref_np, ref_sr = sf.read(str(LIVELY_WAV), dtype="float32")
    if ref_np.ndim > 1:
        ref_np = ref_np.mean(axis=1)
    if ref_sr != model.sample_rate:
        g = gcd(ref_sr, model.sample_rate)
        ref_np = resample_poly(ref_np, model.sample_rate // g, ref_sr // g).astype(np.float32)
    ref_mx = mx.array(ref_np)

    timings = {}
    for fname, beats in TAPES.items():
        parts = []
        sr = model.sample_rate
        t_cur = 0.0
        beat_meta = []
        print(f"--- Generating {fname} ---", flush=True)
        for idx, (key, text, pause_s) in enumerate(beats):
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
            beat_meta.append({"key": key, "start": round(t_cur, 3), "speech_end": round(t_cur + dur, 3), "end": round(t_cur + dur + pause_s, 3), "dur": round(dur, 3), "pause": pause_s})
            t_cur += dur + pause_s
            parts.append(seg)
            parts.append(np.zeros(int(sr * pause_s), dtype=np.float32))
            print(f"  [{key}] {dur:.2f}s + {pause_s:.2f}s pause -> ends at {t_cur:.2f}s", flush=True)
        full = np.concatenate(parts)
        out = OUT_DIR / fname
        sf.write(out, full, sr)
        timings[fname] = {"total": round(len(full) / sr, 3), "beats": beat_meta}
        print(f"Wrote {out} ({len(full)/sr:.2f}s total)", flush=True)

    (OUT_DIR / "vhs_timings.json").write_text(json.dumps(timings, indent=2))
    print("Wrote /tmp/manim_vhs/vhs_timings.json", flush=True)

if __name__ == "__main__":
    main()
