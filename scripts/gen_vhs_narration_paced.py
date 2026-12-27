#!/usr/bin/env python3
"""Generate naturally paced, sentence-by-sentence Anthony Qwen3-TTS narration for VHS Manim tapes,
with authentic teaching pauses between concepts (per ~/AGENTS.md Manim teaching pauses standard)."""
import os, sys
from math import gcd
os.environ["HF_HUB_DISABLE_TELEMETRY"] = "1"
os.environ["HF_HUB_OFFLINE"] = "1"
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

# Each entry is a list of (sentence, pause_after_seconds) so cadence is calm, natural, and unhurried!
TAPES = {
    "vhs_tape01_paced.wav": [
        ("Ever wonder why making the bronze cathode bigger shifts the Evans curve straight to the right?", 1.35),
        ("Look at total current: capital I equals current density little i, times area A.", 1.40),
        ("Take the base-ten logarithm, and multiplication turns into addition: log I equals log i, plus log A.", 1.65),
        ("Now watch the bronze flange grow ten times wider. Log of ten is plus one, so the whole cathodic line slides one full decade to the right.", 1.70),
        ("Scale it up to one hundred times the bolt's area, and it shifts two full decades right, driving the steel bolt to dissolve more than twelve times faster.", 2.20),
    ],
    "vhs_tape02_paced.wav": [
        ("Here is how to read a cyclic polarization loop in five seconds flat.", 1.35),
        ("On the forward scan, passive current stays tiny, until chloride finally breaks the oxide film at the pitting potential, E pit.", 1.60),
        ("Now reverse the scan. If the dashed return curve swings to the right with higher current, that is positive hysteresis.", 1.65),
        ("Acidic chloride trapped inside the pit keeps it from healing, so the loop closes below E corr, and the pits keep growing.", 1.75),
        ("Switch to a molybdenum-rich alloy, and the reverse scan drops cleanly to the left: negative hysteresis. E repassivation stays well above E corr, so scratches self-heal.", 2.20),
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
            for res in model.generate(text=text, ref_audio=ref_mx, ref_text=LIVELY_TXT, lang_code="English", temperature=0.98):
                chunks.append(np.asarray(res.audio))
                sr = res.sample_rate
            seg = np.concatenate(chunks)
            # Gentle 15ms fade in/out to avoid clicks around pauses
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
