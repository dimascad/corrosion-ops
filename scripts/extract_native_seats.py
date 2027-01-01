#!/usr/bin/env python3
"""Extract 8 pixel-exact native seated + hover-glance WebP patch PAIRS from the verified Left & Right
in-place classroom plates. Each scientist's seated & glance WebPs share the EXACT SAME bounding box
so hovering smoothly turns only their head toward you with zero jump or clip!"""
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

# Tight 100% mutually exclusive per-seat polygons (verified zero neighbor head/sleeve bleed!)
SEAT_POLYS = {
    "easley":   ("left",  9, [(165, 318), (242, 318), (242, 408), (195, 420), (165, 420)]),
    "pourbaix": ("left",  4, [(315, 326), (434, 326), (434, 650), (355, 650), (355, 476), (315, 396)]),
    "anthony":  ("left",  6, [(243, 338), (314, 338), (314, 396), (354, 476), (354, 706), (235, 706), (235, 488), (196, 472), (196, 422), (243, 408)]),
    "franklin": ("left",  8, [(0, 362),   (174, 362), (195, 474), (233, 494), (233, 756), (0, 756)]),
    "blodgett": ("right", 9, [(1088, 314), (1175, 314), (1175, 434), (1124, 434), (1088, 412)]),
    "sato":     ("right", 4, [(908, 324),  (1011, 324), (1011, 402), (1026, 424), (984, 466), (984, 652), (908, 652)]),
    "fontana":  ("right", 6, [(1012, 336), (1087, 336), (1087, 412), (1124, 438), (1124, 468), (1106, 478), (1106, 712), (986, 712), (986, 466), (1026, 424), (1012, 402)]),
    "hawkins":  ("right", 8, [(1176, 344), (1344, 344), (1344, 756), (1108, 756), (1108, 478), (1126, 468), (1126, 436), (1176, 436)]),
}

def make_alpha(diff, pm_arr):
    raw_a = np.clip((diff - 11.0) / 16.0, 0.0, 1.0)
    a_img = Image.fromarray((raw_a * 255).astype(np.uint8), mode="L")
    a_img = a_img.filter(ImageFilter.MaxFilter(5))
    a_img = a_img.filter(ImageFilter.MinFilter(3))
    a_img = a_img.filter(ImageFilter.GaussianBlur(radius=1.2))
    final_a = np.clip((np.asarray(a_img, dtype=np.float32) / 255.0) * pm_arr * 255.0, 0, 255).astype(np.uint8)
    return Image.fromarray(final_a, mode="L")

meta = {}
tot_back, tot_gl = 0.0, 0.0

for sid, (side, z, poly) in SEAT_POLYS.items():
    pm = Image.new("L", (W, H), 0)
    ImageDraw.Draw(pm).polygon(poly, fill=255)
    pm = pm.filter(ImageFilter.GaussianBlur(radius=2.0))
    pm_arr = np.asarray(pm, dtype=np.float32) / 255.0

    a_back = make_alpha(diffs[(side, "back")], pm_arr)
    a_gl   = make_alpha(diffs[(side, "glance")], pm_arr)

    # Shared bounding box = union of back & glance so hover swap NEVER shifts by even 1px!
    b1, b2 = a_back.getbbox(), a_gl.getbbox()
    x0, y0 = min(b1[0], b2[0]), min(b1[1], b2[1])
    x1, y1 = max(b1[2], b2[2]), max(b1[3], b2[3])
    bbox = (x0, y0, x1, y1)

    for pose, a_im, suffix in [("back", a_back, "seated"), ("glance", a_gl, "glance")]:
        rgba = full[(side, pose)].convert("RGBA")
        rgba.putalpha(a_im)
        cropped = rgba.crop(bbox)
        out = SEAT_DIR / f"{sid}_{suffix}.webp"
        cropped.save(out, "WEBP", quality=88, method=6)
        kb = out.stat().st_size / 1024.0
        if pose == "back": tot_back += kb
        else: tot_gl += kb

    meta[sid] = {
        "z": z,
        "file": f"{sid}_seated.webp",
        "glance": f"{sid}_glance.webp",
        "left": round(100.0 * x0 / W, 3),
        "top": round(100.0 * y0 / H, 3),
        "width": round(100.0 * (x1 - x0) / W, 3),
        "height": round(100.0 * (y1 - y0) / H, 3),
    }
    print(f"  {sid:10s} (z={z}): left:{meta[sid]['left']}, top:{meta[sid]['top']}, width:{meta[sid]['width']}, height:{meta[sid]['height']}")

print(f"TOTAL 8 SEATED: {tot_back:.1f} KB | TOTAL 8 GLANCE: {tot_gl:.1f} KB")
(SEAT_DIR / "seat_boxes.json").write_text(json.dumps(meta, indent=2))
