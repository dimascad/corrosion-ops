#!/usr/bin/env python3
"""Generate CORR-COMP computer voice clips using local Kokoro ONNX (af_bella — warm & expressive) with verified IPA overrides."""
import sys
from pathlib import Path
import soundfile as sf
from kokoro_onnx import Kokoro

OUT_DIR = Path(__file__).resolve().parent.parent / "voices"
OUT_DIR.mkdir(parents=True, exist_ok=True)

MODEL_PATH = Path.home() / ".local/share/piper-voices/kokoro-v1.0.onnx"
VOICES_PATH = Path.home() / ".local/share/piper-voices/voices-v1.0.bin"

# Exact IPA overrides so electrochemistry terms flow naturally with single primary stress!
IPA_OVERRIDES = [
    ("pətˌɛntɪˌɑːdaɪnˈæmɪk", "pətˌɛnʃioʊdaɪnˈæmɪk"),  # potentiodynamic
    ("pˈɔːɹbˈeɪ", "pˈɔːɹbeɪ"),                          # Pourbaix (single clean stress)
    ("pˈʊɹbɛks", "pˈɔːɹbeɪ"),                           # Pourbaix fallback
    ("tˈæfəl", "tˈɑːfəl"),                              # Tafel
    ("tˈeɪfəl", "tˈɑːfəl"),                             # Tafel (Kokoro default -> TAH-fel)
]

COMPUTER_CLIPS = {
    "hq_welcome": "Welcome to Columbus, Ohio — home of Professor Locke's Corrosion Dispatch! Apex Cut-Corners Engineering just broke a bridge, a pipeline, and somehow a submarine. Pick any glowing beacon across Earth or the Solar System to earn your Buckeye Mastery Stickers!",
    "m04_01_intro": "Mission four initialized. Research vessel Nernst awaits corrosion clearance. Inspect the Port Intake and identify the active anodic and cathodic half reactions.",
    "m04_02_unlocked": "Half reactions confirmed. Carbon steel oxidation coupled to oxygen reduction on the bronze flange. Engineering protection toolkit unlocked.",
    "m04_05_port_ok": "Port Intake stabilized. Corrosion rate is within safety margin. Proceed to the Bough Weld and Stern Tank.",
    "m04_06_bow_ok": "Bough Weld protected. Pitting potential now exceeds corrosion potential. Run a cyclic potentiodynamic polarization scan to verify hysteresis.",
    "m04_08_dive_start": "Dive stress test initiated. Descending to four hundred twenty meters. Monitor pitting potential as chloride concentration and temperature rise.",
    "m01_intro": "Mission one initialized. Coastal Suspension Bridge sector. Identify the active half reactions driving submerged piling loss, then balance corrosion rate and pour-bay stability.",
    "m01_unlocked": "Electrochemical diagnosis confirmed. Protection console unlocked. Monitor the pour-bay diagram as you tune P H and cathodic potential.",
    "m02_intro": "Welcome to the reactor cooling loop. Hot reactor fluid flows across the outside of these copper-alloy tubes, while oxygenated seawater cools them from inside. Start by dragging the polarization sweep from minus twenty to plus twenty millivolts to measure the tube corrosion rate.",
    "m06_intro": "Mission six initialized. Maritime patrol wing spar in coastal salt mist. Inspect the grain boundary microscope and break the stress corrosion cracking triad before flight.",
    "m08_intro": "Capstone mission eight initialized. Europa Cryobot deployed beneath the ice ceiling. Watch your three scopes as you descend from oxygen-rich meltwater into hot hydrogen sulfide vents: pour-bay stability, passive potential, and Stress Corrosion Cracking — where crack-tip stress intensity, called K one, must stay below the alloy's cracking threshold, K one S C C.",
    "m09_intro": "Bonus mission nine initialized. Reverse corrosion escape lab. Maximize Faraday dissolution rate to sever a twelve millimeter steel jail bar in under eight hours.",
    "m10_intro": "Mission ten initialized. Naval carrier flight line forensics. Urea and chloride splash at a plating scratch is driving atomic hydrogen into ultra high strength landing gear steel.",
    "m13_intro": "Saturn orbit confirmed — welcome to Enceladus! Unlike Europa's acidic vents, these tiger-stripe geysers pump hot alkaline sodium carbonate brine at P H eleven. Drop your chemistry probe first to verify the brine, and watch the pour-bay diagram before trusting aluminum!",
}

def main():
    force = set(sys.argv[1:])
    kokoro = Kokoro(str(MODEL_PATH), str(VOICES_PATH))
    for clip_id, text in COMPUTER_CLIPS.items():
        out = OUT_DIR / f"{clip_id}.wav"
        if out.exists() and out.stat().st_size > 8000 and clip_id not in force:
            print(f"[Skip existing] {out.name}")
            continue
        ph = kokoro.tokenizer.phonemize(text, lang="en-us")
        for old, new in IPA_OVERRIDES:
            ph = ph.replace(old, new)
        samples, sr = kokoro.create(ph, voice="af_bella", speed=1.01, is_phonemes=True)
        sf.write(out, samples, sr)
        print(f"[Kokoro af_bella IPA] {out.name} ({len(samples)/sr:.2f}s)")

if __name__ == "__main__":
    main()
