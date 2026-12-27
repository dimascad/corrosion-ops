#!/usr/bin/env python3
"""Generate expressive Lead Engineer / Mentor voice clips using Anthony's Oct 18 Qwen3-TTS clone.
Uses Anthony's own lively approved take (m04_09_win.wav) as expressive style conditioning so mentor
reactions carry genuine warmth and energy instead of a flat lecture monotone, with ZERO all-caps
words that TTS might spell out as acronyms."""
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

# Use Anthony's lively approved mentor take ("Yes, nice work!...") for expressive game reactions!
LIVELY_WAV = OUT_DIR / "m04_09_win.wav"
LIVELY_TXT = "Yes, nice work! You held every single zone inside its passive window all the way down to four hundred twenty meters. Now that is real corrosion engineering!"

BASE_WAV = shim / "ref.wav" if (shim / "ref.wav").exists() else Path.home() / "Documents/VoiceLab/references/take-20261018.wav"
BASE_TXT = (shim / "ref.txt" if (shim / "ref.txt").exists() else Path.home() / "Documents/VoiceLab/references/take-20261018.txt").read_text().strip()
MODEL_ID = str(Path.home() / ".cache/huggingface/hub/models--mlx-community--Qwen3-TTS-12Hz-1.7B-Base-bf16/snapshots/a6eb4f68e4b056f1215157bb696209bc82a6db48")

# Clean natural punctuation, zero ALL-CAPS acronym traps, crisp energetic cadence!
MENTOR_CLIPS = {
    "m04_03_mismatch": ("Hold on! Check that galvanic series again! Carbon steel is more active, so it oxidizes at the anode, while aerated seawater drives oxygen reduction right on the bronze cathode!", 1.05),
    "m04_04_pinhole": ("Whoa, classic coating pinhole trap! Painting only the steel bolts crams all that ca-thaw-dic current from the bare bronze right into one tiny scratch! Coat the cathode instead, or break the galvanic couple!", 1.06),
    "m04_07_overbudget": ("Hey, we blew right past the budget! Let's get clever and mix smarter, lower-cost fixes instead of gold-plating every single zone!", 1.05),
    "m04_09_win": ("Yes, nice work! You held every single zone inside its passive window all the way down to four hundred twenty meters. Now that is real corrosion engineering!", 1.05),
    "m04_10_fail": ("Whoa, hull breach! Good thing this is just a simulation so zero crew were harmed while practicing. Check the polarization curve to see which wall gave out: either pitting potential dropped below your setpoint, or you drifted right into the active nose!", 1.05),
    "m01_amphoteric_trap": ("Whoa, watch that pour-bay chart! Raising the P H passivates the carbon steel, sure, but aluminum is amphoteric! Go too alkaline, and its oxide film dissolves right into aluminate ions!", 1.05),
    "m01_h2_trap": ("Easy on that rectifier! Driving the potential that negative pumps out hydrogen gas, blistering coatings and embrittling your high-strength bolts!", 1.05),
    "m01_win": ("Awesome job stabilizing the bridge! You nailed the half reactions, checked Faraday mass loss, and kept both steel and aluminum safely inside their pour-bay windows!", 1.06),
    "m02_lpr_done": ("There is your baseline. That steep vertical wall on the Toffel plot is oxygen diffusion limiting current, i sub L. Faster flow cools the reactor better, but it also thins the boundary layer so more oxygen reaches the tube wall. Push past critical velocity, and fluid shear tears the copper oxide film right off.", 1.00),
    "m02_erosion_trap": ("Look at the zoomed tube wall on the right! You just pushed past critical velocity. Turbulent shear is physically tearing the protective copper oxide layer off the metal, exposing bare alloy underneath. Upgrade the tube alloy, add flow vanes, or dial back velocity.", 1.04),
    "m02_win": ("Solid engineering! You held reactor cooling above eighty five percent through both the heat spike and the oxygen surge, stayed under budget, and kept the copper oxide film intact.", 1.04),
    "m06_scc_trap": ("Watch that microscope! In seventy seventy five T six, continuous precipitates along the grain boundaries let chloride cracks race right through! Over-age to T seventy three and add shot peening!", 1.05),
    "m06_win": ("Fantastic work! You broke the stress corrosion cracking triad, arrested that grain boundary crack, and cleared the wing spar through a three point two G salt storm!", 1.05),
    "m08_h2s_trap": ("Alert — Stress Corrosion Cracking! S C C hits when tensile stress, a susceptible alloy, and corrosive fluid combine. Hot hydrogen sulfide from this vent is pumping atomic hydrogen into the hull and dropping the cracking threshold, K one S C C, right below your crack-tip stress intensity, K one! Switch to titanium grade twelve with a ceramic barrier, or pull out of the plume!", 1.04),
    "m08_win": ("Incredible! Europa hydrothermal bio-sample secured! Surviving radiolytic oxygen under the ice and acidic hydrogen sulfide at the seafloor, that is master-level corrosion engineering!", 1.06),
    "m09_backwards_trap": ("Hold everything, you wired the battery backwards! Making the steel jail bar the cathode protects it forever! Flip the leads so the bar is the anode!", 1.06),
    "m09_win": ("Haha, yes! Freedom by Faraday's Law! High conductivity, close spacing, and a razor-thin two millimeter kerf sliced right through that steel bar before dawn!", 1.06),
    "m10_he_trap": ("Snap! Brittle hydrogen embrittlement on carrier touchdown! Between skipped bake-out and urea chloride charging at the scratch, K eye H dropped right below thirty four! Switch to low-hydrogen zinc-nickel and bake it out!", 1.05),
    "m10_win": ("Nailed it! All five carrier trap landings survived! Low-hydrogen zinc-nickel plating, proper bake-out, and washdown kept diffusible hydrogen way down. Professor Locke would be proud of that one!", 1.06),
}

def load_ref(path, target_sr):
    ref_np, ref_sr = sf.read(str(path), dtype="float32")
    if ref_np.ndim > 1:
        ref_np = ref_np.mean(axis=1)
    if ref_sr != target_sr:
        g = gcd(ref_sr, target_sr)
        ref_np = resample_poly(ref_np, target_sr // g, ref_sr // g).astype(np.float32)
    return mx.array(ref_np)

def main():
    force_regen = set(sys.argv[1:])
    print(f"Loading {MODEL_ID} locally...", flush=True)
    model = load_model(MODEL_ID)
    use_lively = LIVELY_WAV.exists() and LIVELY_WAV.stat().st_size > 16000
    ref_mx = load_ref(LIVELY_WAV if use_lively else BASE_WAV, model.sample_rate)
    ref_txt = LIVELY_TXT if use_lively else BASE_TXT
    print(f"Reference style: {'LIVELY (m04_09_win.wav)' if use_lively else 'BASE (take-20261018.wav)'}", flush=True)

    for clip_id, (text, temp) in MENTOR_CLIPS.items():
        out = OUT_DIR / f"{clip_id}.wav"
        if out.exists() and out.stat().st_size > 8000 and clip_id not in force_regen:
            print(f"[Skip existing] {out.name}", flush=True)
            continue
        chunks = []
        sr = model.sample_rate
        for res in model.generate(text=text, ref_audio=ref_mx, ref_text=ref_txt, lang_code="English", temperature=temp):
            chunks.append(np.asarray(res.audio))
            sr = res.sample_rate
        audio = np.concatenate(chunks)
        sf.write(out, audio, sr)
        print(f"[Anthony Qwen3-TTS T={temp}] {out.name} ({len(audio)/sr:.2f}s)", flush=True)

if __name__ == "__main__":
    main()
