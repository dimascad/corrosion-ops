#!/usr/bin/env python3
"""Extract 8 pixel-exact native seated + zero-distortion head-only hover-glance WebP patch PAIRS
from the verified Left & Right in-place classroom plates.
- Each scientist's body, shoulders, arms, chair, desk, and legs are 100% FROZEN between seated & glance
  so hovering turns ONLY their head with zero shoulder/desk/neighbor twitch or distortion!
- Also exports exact tight silhouette hit polygons (in 0..100% patch space) so empty transparent corners
  never steal clicks from classroom props (Globe, Apple, Periodic Table, Galvanic Series, Sharpener)!"""
import json
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path("/Users/anthonydimascio/Projects/corrosion-game/assets")
SEAT_DIR = ROOT / "classroom_seats"
SEAT_DIR.mkdir(parents=True, exist_ok=True)

bg = Image.open(ROOT / "classroom_90s_bg.jpg").convert("RGB")
W, H = bg.size  # 1344 x 756

BRAIN = Path("/Users/anthonydimascio/.gemini/antigravity-cli/brain/1bbae64d-17a9-47bb-801c-612a1968b34d")
left_back   = Image.open(BRAIN / "exp_left_populated_v3_1798680200476.jpg").convert("RGB").resize((768, 576), Image.LANCZOS)
right_back  = Image.open(BRAIN / "classroom_four_scientists_v3_1798680590504.jpg").convert("RGB").resize((768, 576), Image.LANCZOS)
left_gl     = Image.open(BRAIN / "exp_left_populated_glance_final_v2_1798757702378.jpg").convert("RGB").resize((768, 576), Image.LANCZOS)
right_gl    = Image.open(BRAIN / "classroom_four_scientists_glance_v1_1798757645207.jpg").convert("RGB").resize((768, 576), Image.LANCZOS)

def place(plate, x0):
    c = bg.copy()
    c.paste(plate, (x0, 180))
    return c

full = {
    ("left",  "back"):   place(left_back, 0),
    ("left",  "glance"): place(left_gl,   0),
    ("right", "back"):   place(right_back, 576),
    ("right", "glance"): place(right_gl,   576),
}
bg_arr = np.asarray(bg, dtype=np.float32)
diffs = {k: np.max(np.abs(np.asarray(im, dtype=np.float32) - bg_arr), axis=2) for k, im in full.items()}

# 1. Visual extraction polygons (100% mutually exclusive — zero neighbor bleed!)
SEAT_POLYS = {
    "easley":   ("left",  9, [(165, 318), (242, 318), (242, 408), (195, 420), (165, 420)]),
    "pourbaix": ("left",  4, [(315, 326), (434, 326), (434, 650), (355, 650), (355, 476), (315, 396)]),
    "anthony":  ("left",  6, [(243, 338), (314, 338), (314, 396), (354, 476), (354, 706), (235, 706), (235, 488), (196, 472), (196, 422), (243, 408)]),
    "franklin": ("left",  8, [(0, 362),   (174, 362), (195, 474), (233, 494), (233, 756), (0, 756)]),
    "blodgett": ("right", 9, [(1099, 314), (1175, 314), (1175, 434), (1124, 434), (1099, 412)]),
    "sato":     ("right", 4, [(908, 324),  (1011, 324), (1011, 402), (1026, 424), (984, 466), (984, 652), (908, 652)]),
    "fontana":  ("right", 6, [(1012, 336), (1098, 336), (1098, 412), (1124, 438), (1124, 468), (1106, 478), (1106, 712), (986, 712), (986, 466), (1026, 424), (1012, 402)]),
    "hawkins":  ("right", 8, [(1176, 344), (1344, 344), (1344, 756), (1108, 756), (1108, 478), (1126, 468), (1126, 436), (1176, 436)]),
}

# 2. Strict HEAD + NECK replacement polygons (100% freezes shoulders/arms/desks/chairs/neighbors!)
HEAD_POLYS = {
    "easley":   [(178, 328), (236, 328), (236, 386), (222, 398), (188, 398), (178, 382)],
    "pourbaix": [(318, 330), (376, 330), (376, 376), (366, 384), (364, 402), (324, 398), (318, 378)],
    "anthony":  [(243, 340), (308, 340), (308, 406), (294, 418), (254, 414), (243, 396)],
    "franklin": [(70, 366),  (166, 366), (166, 456), (138, 466), (90, 458),  (70, 434)],
    "blodgett": [(1098, 322), (1156, 322), (1156, 384), (1142, 394), (1108, 392), (1098, 374)],
    "sato":     [(942, 330),  (1012, 330), (1012, 392), (996, 404),  (952, 402),  (942, 382)],
    "fontana":  [(1012, 336), (1098, 336), (1098, 408), (1064, 416), (1022, 412), (1012, 392)],
    "hawkins":  [(1174, 350), (1256, 350), (1256, 444), (1234, 456), (1186, 452), (1174, 424)],
}

# 3. Tight silhouette HIT polygons for mouse click/hover (NEVER covers empty wall, Globe, Apple, or Charts!)
HIT_POLYS = {
    "easley":   [(180, 330), (234, 330), (238, 406), (174, 414), (174, 384)],
    "pourbaix": [(322, 334), (370, 334), (366, 384), (402, 424), (416, 476), (418, 636), (360, 636), (356, 476), (318, 412)],
    "anthony":  [(244, 344), (308, 344), (312, 410), (348, 476), (346, 694), (240, 694), (236, 488), (200, 468), (202, 426), (244, 410)],
    "franklin": [(74, 368),  (164, 368), (176, 456), (218, 514), (216, 750), (30, 750),  (32, 520),  (48, 458)],
    "blodgett": [(1100, 326), (1154, 326), (1168, 418), (1094, 412), (1094, 384)],
    "sato":     [(944, 334),  (998, 334),  (1018, 418), (984, 466),  (980, 640), (924, 640), (922, 434)],
    "fontana":  [(1016, 340), (1074, 340), (1088, 416), (1120, 454), (1102, 704), (992, 704), (992, 466), (1026, 422)],
    "hawkins":  [(1176, 352), (1256, 352), (1308, 468), (1326, 750), (1120, 750), (1116, 512), (1168, 444)],
}

def make_alpha(diff, pm_arr, thresh=13.5, slope=16.0):
    raw_a = np.clip((diff - thresh) / slope, 0.0, 1.0)
    a_img = Image.fromarray((raw_a * 255).astype(np.uint8), mode="L")
    a_img = a_img.filter(ImageFilter.MaxFilter(5))
    a_img = a_img.filter(ImageFilter.MinFilter(3))
    a_img = a_img.filter(ImageFilter.GaussianBlur(radius=1.1))
    final_a = np.clip((np.asarray(a_img, dtype=np.float32) / 255.0) * pm_arr * 255.0, 0, 255).astype(np.uint8)
    return Image.fromarray(final_a, mode="L")

meta = {}
tot_back, tot_gl = 0.0, 0.0

for sid, (side, z, poly) in SEAT_POLYS.items():
    pm = Image.new("L", (W, H), 0)
    ImageDraw.Draw(pm).polygon(poly, fill=255)
    pm = pm.filter(ImageFilter.GaussianBlur(radius=1.8))
    pm_arr = np.asarray(pm, dtype=np.float32) / 255.0

    # Clean head-only mask (1 inside head/neck, 0 everywhere else)
    hm = Image.new("L", (W, H), 0)
    ImageDraw.Draw(hm).polygon(HEAD_POLYS[sid], fill=255)
    hm = hm.filter(ImageFilter.GaussianBlur(radius=2.0))
    hm_arr = np.asarray(hm, dtype=np.float32) / 255.0

    # 1. Back pose RGBA
    a_back = make_alpha(diffs[(side, "back")], pm_arr)
    back_rgba = full[(side, "back")].convert("RGBA")
    back_rgba.putalpha(a_back)
    back_arr = np.asarray(back_rgba, dtype=np.float32)

    # 2. Glance pose head-only RGBA
    a_gl_raw = make_alpha(diffs[(side, "glance")], pm_arr, thresh=13.0, slope=15.0)
    a_gl_arr = np.asarray(a_gl_raw, dtype=np.float32)

    # Clean tiny stray diff sliver left of Fontana's chin
    if sid == "fontana":
        yy, xx = np.mgrid[0:H, 0:W]
        stray2 = (xx <= 1018) & (yy >= 390) & (yy <= 425)
        a_gl_arr[stray2] = 0.0

    gl_rgb = np.asarray(full[(side, "glance")], dtype=np.float32)
    gl_full = np.concatenate([gl_rgb, a_gl_arr[:, :, None]], axis=2)

    # Blend ONLY inside hm_arr so body/arms/chair/desk/legs are 100.000% FROZEN!
    m3 = hm_arr[:, :, None]
    blended = back_arr * (1.0 - m3) + gl_full * m3
    glance_rgba = Image.fromarray(np.clip(blended, 0, 255).astype(np.uint8), mode="RGBA")

    # Shared bounding box = union of back & glance alpha
    b1 = back_rgba.getchannel("A").getbbox()
    b2 = glance_rgba.getchannel("A").getbbox()
    x0, y0 = min(b1[0], b2[0]), min(b1[1], b2[1])
    x1, y1 = max(b1[2], b2[2]), max(b1[3], b2[3])
    bbox = (x0, y0, x1, y1)

    for suffix, im in [("seated", back_rgba), ("glance", glance_rgba)]:
        cropped = im.crop(bbox)
        out = SEAT_DIR / f"{sid}_{suffix}.webp"
        cropped.save(out, "WEBP", quality=90, method=4)
        kb = out.stat().st_size / 1024.0
        if suffix == "seated": tot_back += kb
        else: tot_gl += kb

    # Convert tight silhouette HIT_POLYS into 0..100 local SVG coordinates inside bbox
    bw, bh = max(1, x1 - x0), max(1, y1 - y0)
    hit_pts = " ".join(
        f"{max(0, min(100, round(100.0 * (px - x0) / bw, 1)))},{max(0, min(100, round(100.0 * (py - y0) / bh, 1)))}"
        for px, py in HIT_POLYS[sid]
    )

    meta[sid] = {
        "z": z,
        "file": f"{sid}_seated.webp",
        "glance": f"{sid}_glance.webp",
        "left": round(100.0 * x0 / W, 3),
        "top": round(100.0 * y0 / H, 3),
        "width": round(100.0 * (x1 - x0) / W, 3),
        "height": round(100.0 * (y1 - y0) / H, 3),
        "hitPoly": hit_pts,
    }
    print(f"  {sid:10s} (z={z}): left:{meta[sid]['left']}, top:{meta[sid]['top']}, width:{meta[sid]['width']}, height:{meta[sid]['height']}")

print(f"TOTAL 8 SEATED: {tot_back:.1f} KB | TOTAL 8 GLANCE: {tot_gl:.1f} KB")
(SEAT_DIR / "seat_boxes.json").write_text(json.dumps(meta, indent=2))
