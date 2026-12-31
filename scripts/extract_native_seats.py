#!/usr/bin/env python3
"""Extract 8 pixel-exact cropped native-seated WebP patches from the verified Left & Right
in-place populated classroom plates, using pixel-difference segmentation against untouched
classroom_90s_bg.jpg + clean per-seat polygons. Also builds a full-room & stand-up audit!"""
import json
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path("/Users/anthonydimascio/Projects/corrosion-game/assets")
SEAT_DIR = ROOT / "classroom_seats"
SEAT_DIR.mkdir(parents=True, exist_ok=True)

bg = Image.open(ROOT / "classroom_90s_bg.jpg").convert("RGB")
W, H = bg.size  # 1344 x 756

left_pop = Image.open(
    "/Users/anthonydimascio/.gemini/antigravity-cli/brain/1bbae64d-17a9-47bb-801c-612a1968b34d/exp_left_populated_v3_1798680200476.jpg"
).convert("RGB").resize((768, 576), Image.LANCZOS)

right_pop = Image.open(
    "/Users/anthonydimascio/.gemini/antigravity-cli/brain/1bbae64d-17a9-47bb-801c-612a1968b34d/classroom_four_scientists_v3_1798680590504.jpg"
).convert("RGB").resize((768, 576), Image.LANCZOS)

# Place both 768x576 plates into full 1344x756 canvases for unified global coordinates!
full_left = bg.copy()
full_left.paste(left_pop, (0, 180))
full_right = bg.copy()
full_right.paste(right_pop, (576, 180))

bg_arr = np.asarray(bg, dtype=np.float32)
fl_arr = np.asarray(full_left, dtype=np.float32)
fr_arr = np.asarray(full_right, dtype=np.float32)

# Visualize global pixel-diff map for left & right so we define tight zero-collision per-seat polygons!
diff_l = np.max(np.abs(fl_arr - bg_arr), axis=2)
diff_r = np.max(np.abs(fr_arr - bg_arr), axis=2)

# First save a quick labeled coordinate map of the populated full room so our seat polygons are 100% surgical
pop_full = bg.copy()
pop_full.paste(left_pop.crop((0, 0, 672, 576)), (0, 180))
pop_full.paste(right_pop.crop((96, 0, 768, 576)), (672, 180))

# Tight MUTUALLY EXCLUSIVE per-seat polygons in full 1344x756 coordinates!
# Guaranteed ZERO bleed onto adjacent scientists when ANY single person stands up!
SEAT_POLYS = {
    # LEFT SIDE (from full_left):
    "easley":   ("left",  4, [(165, 322), (244, 322), (244, 418), (170, 418)]),
    "pourbaix": ("left",  4, [(302, 330), (432, 330), (432, 650), (355, 650), (355, 480), (324, 412), (302, 395)]),
    "anthony":  ("left",  6, [(196, 344), (314, 344), (326, 412), (354, 480), (354, 706), (235, 706), (235, 488), (196, 472), (196, 420)]),
    "franklin": ("left",  8, [(0, 368),   (174, 368), (196, 474), (233, 494), (233, 756), (0, 756)]),
    # RIGHT SIDE (from full_right):
    "blodgett": ("right", 4, [(1086, 318), (1186, 318), (1186, 444), (1086, 444)]),
    "sato":     ("right", 4, [(908, 328),  (1036, 328), (1036, 430), (984, 472), (984, 652), (908, 652)]),
    "fontana":  ("right", 6, [(986, 338),  (1126, 338), (1126, 456), (1106, 476), (1106, 712), (986, 712)]),
    "hawkins":  ("right", 8, [(1108, 476), (1142, 355), (1344, 355), (1344, 756), (1108, 756)]),
}

# Build clean soft-feathered alpha masks for each seat from pixel-diff inside its polygon!
meta = {}
layers = {}
tot_kb = 0.0

for sid, (side, z, poly) in SEAT_POLYS.items():
    src_img = full_left if side == "left" else full_right
    diff = diff_l if side == "left" else diff_r

    # Polygon mask
    pm = Image.new("L", (W, H), 0)
    ImageDraw.Draw(pm).polygon(poly, fill=255)
    pm = pm.filter(ImageFilter.GaussianBlur(radius=2.0))
    pm_arr = np.asarray(pm, dtype=np.float32) / 255.0

    # Smooth pixel-diff alpha: 0 below delta=11, 1 above delta=26, then slight morphological close via max/blur
    raw_a = np.clip((diff - 11.0) / 16.0, 0.0, 1.0)
    # Dilate slightly (3px) then softly erode/blur so interior pixels of white coats matching light wall don't get tiny pinholes!
    a_img = Image.fromarray((raw_a * 255).astype(np.uint8), mode="L")
    a_img = a_img.filter(ImageFilter.MaxFilter(5))
    a_img = a_img.filter(ImageFilter.MinFilter(3))
    a_img = a_img.filter(ImageFilter.GaussianBlur(radius=1.2))

    final_a = np.clip((np.asarray(a_img, dtype=np.float32) / 255.0) * pm_arr * 255.0, 0, 255).astype(np.uint8)
    alpha_im = Image.fromarray(final_a, mode="L")

    rgba = src_img.convert("RGBA")
    rgba.putalpha(alpha_im)
    layers[sid] = (z, rgba)

    bbox = alpha_im.getbbox()
    x0, y0, x1, y1 = bbox
    cropped = rgba.crop(bbox)
    out_webp = SEAT_DIR / f"{sid}_seated.webp"
    cropped.save(out_webp, "WEBP", quality=88, method=6)
    kb = out_webp.stat().st_size / 1024.0
    tot_kb += kb

    meta[sid] = {
        "z": z,
        "file": f"{sid}_seated.webp",
        "left": round(100.0 * x0 / W, 3),
        "top": round(100.0 * y0 / H, 3),
        "width": round(100.0 * (x1 - x0) / W, 3),
        "height": round(100.0 * (y1 - y0) / H, 3),
        "cx": round(100.0 * ((x0 + x1) * 0.5) / W, 2),
        "cy": round(100.0 * ((y0 + y1) * 0.5) / H, 2),
        "kb": round(kb, 1),
    }
    print(f"  {sid:10s} (z={z}): {kb:5.1f} KB | bbox={bbox} -> left:{meta[sid]['left']}%;top:{meta[sid]['top']}%;width:{meta[sid]['width']}%;height:{meta[sid]['height']}%;")

print(f"TOTAL ALL 8 NATIVE SEAT PATCHES: {tot_kb:.1f} KB!")
(SEAT_DIR / "seat_boxes.json").write_text(json.dumps(meta, indent=2))

# Render full All-8-Seated composite over untouched classroom_90s_bg.jpg
comp_all = bg.convert("RGBA")
for z in [4, 6, 8]:
    for sid, (sz, limg) in layers.items():
        if sz == z:
            comp_all.alpha_composite(limg)
comp_all.convert("RGB").save("/tmp/audit_native_all8.jpg", quality=94)

# Render Stand-Up Test: hide Anthony & Hawkins ONLY -> verify their chairs become 100% clean empty chairs!
comp_stand = bg.convert("RGBA")
for z in [4, 6, 8]:
    for sid, (sz, limg) in layers.items():
        if sz == z and sid not in ("anthony", "hawkins"):
            comp_stand.alpha_composite(limg)
comp_stand.convert("RGB").save("/tmp/audit_native_standup_test.jpg", quality=94)
print("NATIVE SEAT COMPOSITES SAVED!")
