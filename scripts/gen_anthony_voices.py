#!/usr/bin/env python3
"""Generate expressive Lead Engineer / Mentor voice clips using Anthony's Oct 18 Qwen3-TTS clone."""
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

OUT_DIR = Path(__file__).resolve().parent.parent / "voices"
OUT_DIR.mkdir(parents=True, exist_ok=True)

REF_WAV = shim / "ref.wav" if (shim / "ref.wav").exists() else Path.home() / "Documents/VoiceLab/references/take-20261018.wav"
REF_TXT = (shim / "ref.txt" if (shim / "ref.txt").exists() else Path.home() / "Documents/VoiceLab/references/take-20261018.txt").read_text().strip()
MODEL_ID = str(Path.home() / ".cache/huggingface/hub/models--mlx-community--Qwen3-TTS-12Hz-1.7B-Base-bf16/snapshots/a6eb4f68e4b056f1215157bb696209bc82a6db48")

# Expressive phrasing + slightly elevated temperature (1.03) for livelier inflection!
MENTOR_CLIPS = {
    "m04_03_mismatch": ("Hold on! Check the galvanic series again. The more active metal, carbon steel, oxidizes at the anode, while neutral aerated seawater drives oxygen reduction on the bronze cathode.", 0.96),
    "m04_04_pinhole": ("Whoa—classic coating pinhole trap! Painting only the anodic steel bolts forces all the cathodic current from the bare bronze right into one tiny scratch! Coat the cathode instead, or break the couple.", 1.02),
    "m04_07_overbudget": ("Hey, we are over budget! Try combining smarter, lower-cost engineering levers instead of overbuilding every single zone.", 0.98),
    "m04_09_win": ("Yes!! Nice work!! You held every single zone inside its passive window all the way down to four hundred twenty meters! Now THAT is real corrosion engineering!", 1.05),
    "m04_10_fail": ("Hull breach! Don't sweat it—check the polarization trace to see which limit failed. Either your pitting potential dropped below the operating potential, or you drifted into the active nose.", 0.98),
    "m01_amphoteric_trap": ("Whoa, watch out on that pour-bay diagram! Raising the P H passivates the carbon steel pilings, sure, but aluminum is amphoteric—too alkaline and its oxide film dissolves right into aluminate ions!", 1.02),
    "m01_h2_trap": ("Careful! You are overprotecting the pilings! Driving the potential that negative triggers hydrogen evolution, which can blister coatings and embrittle high-strength fasteners.", 1.00),
    "m01_win": ("Awesome job stabilizing the bridge!! You nailed the half reactions, checked Faraday mass loss, and kept both steel and aluminum right inside their safe pour-bay windows!", 1.05),
    "m02_erosion_trap": ("Whoa—erosion corrosion! You just blew past that alloy's critical velocity! High fluid shear is literally ripping the protective copper oxide film right off the tube walls!", 1.03),
    "m02_win": ("Boom!! Exchanger dialed in! You kept reactor cooling above eighty five percent, dropped oxygen diffusion on the Toffel plot, and stayed safely under critical velocity!", 1.06),
    "m06_scc_trap": ("Watch that microscope!! In seventy seventy five T six, continuous precipitates along the grain boundaries let chloride cracks race right through! Overage to T seventy three and add shot peening!", 1.03),
    "m06_win": ("Fantastic work!! You broke the stress corrosion cracking triad, arrested that grain boundary crack, and cleared the wing spar through a three point two G salt storm!", 1.05),
    "m08_h2s_trap": ("Alert—sulfide stress cracking! Hot hydrogen sulfide at the hydrothermal vent is pumping atomic hydrogen straight into the hull and slashing K eye S C C! Upgrade to titanium grade twelve and ceramic barrier!", 1.03),
    "m08_win": ("Incredible!! Europa hydrothermal bio-sample secured! Surviving radiolytic oxygen under the ice AND acidic hydrogen sulfide at the seafloor—that is master-level corrosion engineering!", 1.05),
    "m09_backwards_trap": ("Hold everything—you wired the battery backwards!! Making the steel jail bar the cathode protects it forever! Flip the leads so the bar is the ANODE!", 1.05),
    "m09_win": ("Haha, YES!! Freedom by Faraday's Law!! High conductivity, close spacing, and a razor-thin two millimeter kerf sliced right through that steel bar before dawn!", 1.06),
    "m10_he_trap": ("Snap!! Brittle hydrogen embrittlement on carrier touchdown! Between skipped bake-out and urea chloride charging at the scratch, K eye H dropped right below thirty four! Switch to low-hydrogen zinc-nickel and bake it out!", 1.03),
    "m10_win": ("Nailed it!! All five carrier trap landings survived! Low-hydrogen zinc-nickel plating, proper bake-out, and washdown kept diffusible hydrogen way down—Professor Locke would be proud of that one!", 1.06),
}

def main():
    force_regen = set(sys.argv[1:])
    print(f"Loading {MODEL_ID} locally...", flush=True)
    model = load_model(MODEL_ID)
    ref_np, ref_sr = sf.read(str(REF_WAV), dtype="float32")
    if ref_np.ndim > 1:
        ref_np = ref_np.mean(axis=1)
    if ref_sr != model.sample_rate:
        g = gcd(ref_sr, model.sample_rate)
        ref_np = resample_poly(ref_np, model.sample_rate // g, ref_sr // g).astype(np.float32)
    ref_mx = mx.array(ref_np)

    for clip_id, (text, temp) in MENTOR_CLIPS.items():
        out = OUT_DIR / f"{clip_id}.wav"
        if out.exists() and out.stat().st_size > 8000 and clip_id not in force_regen:
            print(f"[Skip existing] {out.name}", flush=True)
            continue
        chunks = []
        sr = model.sample_rate
        for res in model.generate(text=text, ref_audio=ref_mx, ref_text=REF_TXT, lang_code="English", temperature=temp):
            chunks.append(np.asarray(res.audio))
            sr = res.sample_rate
        audio = np.concatenate(chunks)
        sf.write(out, audio, sr)
        print(f"[Anthony Qwen3-TTS T={temp}] {out.name} ({len(audio)/sr:.2f}s)", flush=True)

if __name__ == "__main__":
    main()
