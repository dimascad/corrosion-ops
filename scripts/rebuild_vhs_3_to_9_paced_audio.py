#!/usr/bin/env python3
"""Surgical pacing & quiet-hold upgrade for Classroom VHS Tapes 03-09.
Preserves all 25 ear-verified warm/expressive beats from orig_backup, trims the
trailing inhale on Tape 08 b4, re-records ONLY the 3 rushed formula beats
(Tape 05 b2, Tape 05 b3, Tape 09 b4) with crisp intra-sentence breaths, and
inserts 3.6-4.0 s quiet teaching holds after key derivations."""
import json, os, shutil, sys, time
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
BACKUP_DIR = OUT_DIR / "orig_backup"
BACKUP_DIR.mkdir(parents=True, exist_ok=True)

LIVELY_WAV = Path("/Users/anthonydimascio/Projects/corrosion-game/voices/m04_09_win.wav")
LIVELY_TXT = (
    "Yes, nice work! You held every single zone inside its passive window "
    "all the way down to four hundred twenty meters. Now that is real corrosion engineering!"
)
MODEL_ID = str(
    Path.home()
    / ".cache/huggingface/hub/models--mlx-community--Qwen3-TTS-12Hz-1.7B-Base-bf16/snapshots/a6eb4f68e4b056f1215157bb696209bc82a6db48"
)

TAPE_NAMES = [
    "tape03_pourbaix",
    "tape04_tafel_lpr",
    "tape05_faraday",
    "tape06_passivity",
    "tape07_cp_ir",
    "tape08_scc_he",
    "tape09_pbr_oxidation",
]

# Idempotent backup of untouched original audio + timings
orig_timings_path = BACKUP_DIR / "vhs_tapes_3_to_9_timings.json"
if not orig_timings_path.exists():
    shutil.copy2(OUT_DIR / "vhs_tapes_3_to_9_timings.json", orig_timings_path)
for name in TAPE_NAMES:
    dst = BACKUP_DIR / f"vhs_{name}.wav"
    if not dst.exists():
        shutil.copy2(OUT_DIR / f"vhs_{name}.wav", dst)

orig_timings = json.loads(orig_timings_path.read_text())

# Generous 3Blue1Brown / AGENTS.md quiet teaching holds (seconds after speech_end)
HOLD_MAP = {
    "tape03_pourbaix":      {"b1": 2.4, "b2": 3.6, "b3": 3.6, "b4": 3.8},
    "tape04_tafel_lpr":     {"b1": 2.4, "b2": 3.6, "b3": 3.6, "b4": 3.8},
    "tape05_faraday":       {"b1": 2.4, "b2": 4.0, "b3": 4.0, "b4": 3.8},
    "tape06_passivity":     {"b1": 2.4, "b2": 3.6, "b3": 3.6, "b4": 3.8},
    "tape07_cp_ir":         {"b1": 2.4, "b2": 3.6, "b3": 3.6, "b4": 3.8},
    "tape08_scc_he":        {"b1": 2.4, "b2": 3.6, "b3": 3.8, "b4": 3.8},
    "tape09_pbr_oxidation": {"b1": 2.4, "b2": 3.6, "b3": 3.6, "b4": 3.8},
}

# Only the 3 rushed formula beats get freshly re-recorded in crisp sub-phrases!
RERECORD_PHRASES = {
    ("tape05_faraday", "b2"): [
        ("Michael Faraday solved this in eighteen thirty-three.", 0.48),
        ("Mass lost, m, equals total current, capital I — times time, t — times atomic weight, M...", 0.45),
        ("divided by electrons transferred, n, times Faraday's constant, F.", 0.0),
    ],
    ("tape05_faraday", "b3"): [
        ("Divide by density and area, and you get the engineering wall-loss rate:", 0.48),
        ("zero point zero zero three two seven — times lowercase i corr — times equivalent weight, divided by density, rho.", 0.0),
    ],
    ("tape09_pbr_oxidation", "b4"): [
        ("In the golden zone between one and two — like dense alpha-alumina at one point two eight — oxygen diffusion slows down parabolically.", 0.48),
        ("x squared equals k sub p times t — shielding the spacecraft!", 0.0),
    ],
}


def fade_edges(seg: np.ndarray, sr: int, ms: float = 18.0) -> np.ndarray:
    seg = seg.astype(np.float32).copy()
    f = min(int(sr * ms / 1000.0), len(seg) // 4)
    if f > 0:
        seg[:f] *= np.linspace(0.0, 1.0, f, dtype=np.float32)
        seg[-f:] *= np.linspace(1.0, 0.0, f, dtype=np.float32)
    return seg


def trim_trailing_breath(seg: np.ndarray, sr: int, tail_window_s: float = 1.6) -> np.ndarray:
    """Trim low-amplitude trailing inhale artifact at the end of a segment (Tape 08 b4)."""
    # Compute 20 ms RMS envelope over the last tail_window_s
    win = int(sr * 0.02)
    n_frames = len(seg) // win
    rms = np.array([
        np.sqrt(np.mean(seg[i * win:(i + 1) * win] ** 2))
        for i in range(n_frames)
    ])
    peak_rms = np.percentile(rms, 90)
    # Find the last substantial syllable (> 22% of 90th-percentile RMS), ignoring isolated tail inhale
    start_scan = max(0, n_frames - int(tail_window_s / 0.02))
    # Print tail RMS profile for inspection
    tail_str = " ".join(f"{(i*0.02):.2f}:{rms[i]/max(peak_rms,1e-6):.2f}" for i in range(start_scan, n_frames, 3))
    print(f"  [Tape 08 b4 tail RMS/p90] {tail_str}", flush=True)
    # Find last frame where speech is clearly active (> 0.28 * peak_rms) before the final silence/breath gap
    # Walk backwards: skip any trailing low-level breath (< 0.20) or short (< 0.25s) faint puff after a gap
    thresh_speech = 0.25 * peak_rms
    last_good = n_frames - 1
    # Look for a quiet dip (< 0.06 * peak_rms) within the last 1.2s; if followed only by breath (< 0.22), cut at the dip!
    dip_scan = max(0, n_frames - int(1.2 / 0.02))
    cut_frame = n_frames
    for i in range(dip_scan, n_frames - 2):
        if rms[i] < 0.06 * peak_rms:
            after = rms[i + 1:]
            if len(after) > 0 and np.max(after) < 0.30 * peak_rms:
                cut_frame = i + 2  # keep ~40 ms natural decay
                break
    # Fallback: trim pure trailing silence below 0.03 * peak_rms
    while cut_frame > 10 and rms[cut_frame - 1] < 0.03 * peak_rms:
        cut_frame -= 1
    trimmed = seg[:min(len(seg), (cut_frame + 3) * win)]
    print(f"  [Tape 08 b4] Trimmed {len(seg)/sr:.2f}s -> {len(trimmed)/sr:.2f}s", flush=True)
    return fade_edges(trimmed, sr, ms=22.0)


def synth_phrases(model, ref_mx, phrases, target_sr, target_rms):
    sub_segs = []
    for txt, gap_s in phrases:
        chunks = []
        sr_out = model.sample_rate
        for res in model.generate(
            text=txt,
            ref_audio=ref_mx,
            ref_text=LIVELY_TXT,
            lang_code="English",
            temperature=0.88,
        ):
            chunks.append(np.asarray(res.audio, dtype=np.float32))
            sr_out = res.sample_rate
        s = np.concatenate(chunks)
        if sr_out != target_sr:
            g = gcd(sr_out, target_sr)
            s = resample_poly(s, target_sr // g, sr_out // g).astype(np.float32)
        # Trim leading/trailing dead air inside each sub-phrase
        nz = np.where(np.abs(s) > 0.004)[0]
        if len(nz) > 0:
            pad = int(target_sr * 0.04)
            s = s[max(0, nz[0] - pad):min(len(s), nz[-1] + pad)]
        s = fade_edges(s, target_sr, ms=16.0)
        sub_segs.append(s)
        if gap_s > 0:
            sub_segs.append(np.zeros(int(target_sr * gap_s), dtype=np.float32))
    out = np.concatenate(sub_segs)
    # Match active RMS to original tape so volume never jumps!
    active = out[np.abs(out) > 0.01]
    cur_rms = float(np.sqrt(np.mean(active ** 2))) if len(active) else target_rms
    if cur_rms > 1e-5:
        gain = np.clip(target_rms / cur_rms, 0.75, 1.35)
        out = np.clip(out * gain, -0.98, 0.98).astype(np.float32)
    return out


print(f"[{time.time()-t0:.1f}s] Loading Qwen3-TTS for the 3 rushed formula beats...", flush=True)
model = load_model(MODEL_ID)
ref_np, ref_sr = sf.read(str(LIVELY_WAV), dtype="float32")
if ref_np.ndim > 1:
    ref_np = ref_np.mean(axis=1)
if ref_sr != model.sample_rate:
    g = gcd(ref_sr, model.sample_rate)
    ref_np = resample_poly(ref_np, model.sample_rate // g, ref_sr // g).astype(np.float32)
ref_mx = mx.array(ref_np)

new_timings = {}
for name in TAPE_NAMES:
    orig_wav, sr = sf.read(str(BACKUP_DIR / f"vhs_{name}.wav"), dtype="float32")
    if orig_wav.ndim > 1:
        orig_wav = orig_wav.mean(axis=1)
    active_orig = orig_wav[np.abs(orig_wav) > 0.01]
    orig_rms = float(np.sqrt(np.mean(active_orig ** 2))) if len(active_orig) else 0.08

    parts, meta = [], []
    t_cur = 0.0
    for b in orig_timings[name]["beats"]:
        key = b["key"]
        hold_s = HOLD_MAP[name][key]
        if (name, key) in RERECORD_PHRASES:
            print(f"[{time.time()-t0:.1f}s] Re-recording {name} {key}...", flush=True)
            seg = synth_phrases(model, ref_mx, RERECORD_PHRASES[(name, key)], sr, orig_rms)
        else:
            i0 = int(round(b["start"] * sr))
            i1 = min(len(orig_wav), int(round(b["speech_end"] * sr)))
            seg = orig_wav[i0:i1].copy()
            if name == "tape08_scc_he" and key == "b4":
                seg = trim_trailing_breath(seg, sr)
            else:
                seg = fade_edges(seg, sr, ms=15.0)
        dur = len(seg) / sr
        meta.append({
            "key": key,
            "start": round(t_cur, 3),
            "speech_end": round(t_cur + dur, 3),
            "end": round(t_cur + dur + hold_s, 3),
        })
        t_cur += dur + hold_s
        parts.append(seg)
        parts.append(np.zeros(int(round(sr * hold_s)), dtype=np.float32))

    full = np.concatenate(parts)
    sf.write(OUT_DIR / f"vhs_{name}.wav", full, sr)
    new_timings[name] = {"total": round(len(full) / sr, 3), "beats": meta}
    print(f"[{time.time()-t0:.1f}s] Built vhs_{name}.wav ({len(full)/sr:.2f}s, was {orig_timings[name]['total']:.2f}s)", flush=True)

(OUT_DIR / "vhs_tapes_3_to_9_timings.json").write_text(json.dumps(new_timings, indent=2))
print(f"[{time.time()-t0:.1f}s] ALL 7 PACED VHS AUDIO TRACKS READY!", flush=True)
