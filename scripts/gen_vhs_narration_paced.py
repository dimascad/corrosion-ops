#!/usr/bin/env python3
"""Generate plain, natural, unhurried Anthony Qwen3-TTS narration for classroom Manim videos.
No AI-slop filler words; short conversational clauses with real breathing pauses."""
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

# Natural, conversational clauses — no rushing, no AI-slop ("cleanly", "straight to", etc.)
TAPES = {
    "vhs_tape01_paced.wav": [
        ("So why does making a bronze cathode larger shift the Evans curve to the right?", 1.55),
        ("Start with total current. Capital I equals current density little i, multiplied by surface area A.", 1.55),
        ("When you take the base-ten logarithm, multiplication becomes addition: log I equals log i, plus log A.", 1.70),
        ("Watch what happens as the bronze flange grows ten times wider. Since log of ten is plus one, the whole cathodic curve shifts one full decade right.", 1.75),
        ("At one hundred times the bolt area, it shifts two full decades right, pushing the steel bolt to corrode about twelve times faster.", 2.40),
    ],
    "vhs_tape02_paced.wav": [
        ("Let's walk through how to read a cyclic polarization loop.", 1.45),
        ("During the forward scan, passive current stays very small, until chloride breaks through the oxide film at the pitting potential, E pit.", 1.65),
        ("Now reverse the scan. If the dashed return curve swings to the right with higher current, that's positive hysteresis.", 1.70),
        ("Acidic chloride trapped inside the pit prevents repassivation, so the loop closes below E corr, and pits keep growing.", 1.75),
        ("With a molybdenum-bearing alloy, the reverse scan drops to the left instead: negative hysteresis. E repassivation stays well above E corr, so small scratches self-heal.", 2.40),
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

    for fname, beats in TAPES.items():
        parts = []
        sr = model.sample_rate
        print(f"--- Generating {fname} ---", flush=True)
        for idx, (text, pause_s) in enumerate(beats):
            chunks = []
            for res in model.generate(text=text, ref_audio=ref_mx, ref_text=LIVELY_TXT, lang_code="English", temperature=0.96):
                chunks.append(np.asarray(res.audio))
                sr = res.sample_rate
            seg = np.concatenate(chunks)
            f = min(int(sr * 0.015), len(seg) // 4)
            if f > 0:
                seg[:f] *= np.linspace(0, 1, f)
                seg[-f:] *= np.linspace(1, 0, f)
            parts.append(seg)
            parts.append(np.zeros(int(sr * pause_s), dtype=np.float32))
            print(f"  Beat {idx+1}: {len(seg)/sr:.2f}s + {pause_s:.2f}s pause", flush=True)
        full = np.concatenate(parts)
        out = OUT_DIR / fname
        sf.write(out, full, sr)
        print(f"Wrote {out} ({len(full)/sr:.2f}s total)", flush=True)

if __name__ == "__main__":
    main()
