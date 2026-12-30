#!/usr/bin/env python3
"""Render & mux Classroom Mini VHS Tapes 03-09 at 1080p/30fps + build 6-frame contact sheets."""
import concurrent.futures, subprocess, time
from pathlib import Path

t0 = time.time()
ROOT = Path("/Users/anthonydimascio/Projects/corrosion-game")
SCRIPT = ROOT / "scripts/manim_vhs_tapes_3_to_9.py"
MEDIA = Path("/tmp/manim_vhs")
SHEETS = MEDIA / "contact_sheets"
SHEETS.mkdir(parents=True, exist_ok=True)

SCENES = [
    ("Tape03Pourbaix",     "tape03_pourbaix"),
    ("Tape04TafelLPR",     "tape04_tafel_lpr"),
    ("Tape05Faraday",      "tape05_faraday"),
    ("Tape06Passivity",    "tape06_passivity"),
    ("Tape07CPIR",         "tape07_cp_ir"),
    ("Tape08SCCHE",        "tape08_scc_he"),
    ("Tape09PBROxidation", "tape09_pbr_oxidation"),
]


def build_one(scene_cls: str, key: str) -> str:
    ts = time.time()
    scene_media = MEDIA / f"build_{key}"
    scene_media.mkdir(parents=True, exist_ok=True)
    # Render 1080p30 video via Manim in an isolated media_dir (prevents parallel SVG cache races)
    cmd = [
        "/Users/anthonydimascio/miniforge3/bin/manim",
        "-qh", "--fps", "30",
        "--media_dir", str(scene_media),
        "--disable_caching",
        str(SCRIPT), scene_cls,
    ]
    res = subprocess.run(cmd, capture_output=True, text=True)
    if res.returncode != 0:
        raise RuntimeError(f"Manim failed for {scene_cls}:\n{res.stderr[-1500:]}")

    raw_mp4 = scene_media / "videos/manim_vhs_tapes_3_to_9/1080p30" / f"{scene_cls}.mp4"
    wav = MEDIA / f"vhs_{key}.wav"
    out_mp4 = ROOT / "assets" / f"vhs_{key}.mp4"

    # Mux with H.264 yuv420p + AAC + faststart
    mux = [
        "/opt/homebrew/bin/ffmpeg", "-y",
        "-i", str(raw_mp4),
        "-i", str(wav),
        "-map", "0:v:0", "-map", "1:a:0",
        "-c:v", "libx264", "-preset", "medium", "-crf", "21", "-pix_fmt", "yuv420p",
        "-c:a", "aac", "-b:a", "160k",
        "-movflags", "+faststart",
        "-shortest",
        str(out_mp4),
    ]
    res2 = subprocess.run(mux, capture_output=True, text=True)
    if res2.returncode != 0:
        raise RuntimeError(f"FFmpeg mux failed for {key}:\n{res2.stderr[-1000:]}")

    # Extract 6-frame contact sheet (3x2 grid) covering the full video duration
    probe = subprocess.run(
        ["/opt/homebrew/bin/ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "default=noprint_wrappers=1:nokey=1", str(out_mp4)],
        capture_output=True, text=True, check=True,
    )
    dur = float(probe.stdout.strip())
    # Sample 6 evenly spaced frames including during quiet holds!
    sheet_png = SHEETS / f"sheet_{key}.png"
    fps_val = 6.0 / max(dur, 1.0)
    subprocess.run([
        "/opt/homebrew/bin/ffmpeg", "-y", "-i", str(out_mp4),
        "-vf", f"fps={fps_val:.5f},scale=640:-1,tile=3x2",
        "-frames:v", "1", str(sheet_png),
    ], capture_output=True, text=True, check=True)

    return f"OK {key}: {dur:.2f}s ({out_mp4.stat().st_size // 1024} KB) in {time.time()-ts:.1f}s"


with concurrent.futures.ThreadPoolExecutor(max_workers=3) as pool:
    futs = [pool.submit(build_one, cls, key) for cls, key in SCENES]
    for fut in concurrent.futures.as_completed(futs):
        print(fut.result(), flush=True)

print(f"[{time.time()-t0:.1f}s] ALL 7 VHS MP4s RENDERED, MUXED & CONTACT-SHEETED!", flush=True)
