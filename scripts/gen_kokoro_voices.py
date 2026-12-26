#!/usr/bin/env python3
"""Generate CORR-COMP computer voice clips using local Kokoro ONNX (af_alloy)."""
from pathlib import Path
import soundfile as sf
from kokoro_onnx import Kokoro

OUT_DIR = Path(__file__).resolve().parent.parent / "voices"
OUT_DIR.mkdir(parents=True, exist_ok=True)

MODEL_PATH = Path.home() / ".local/share/piper-voices/kokoro-v1.0.onnx"
VOICES_PATH = Path.home() / ".local/share/piper-voices/voices-v1.0.bin"

COMPUTER_CLIPS = {
    "hq_welcome": "Welcome to Professor Locke's Corrosion Engineering Laboratory. Select a mission sector on the planetary map, or open Instructor Mode for curriculum telemetry.",
    "m04_01_intro": "Mission zero four initialized. Research vessel Nernst awaits corrosion clearance. Inspect the Port Intake and identify the active anodic and cathodic half reactions.",
    "m04_02_unlocked": "Half reactions confirmed. Carbon steel oxidation coupled to oxygen reduction on the bronze flange. Engineering protection toolkit unlocked.",
    "m04_05_port_ok": "Port Intake stabilized. Corrosion rate is within safety margin. Proceed to the Bough Weld and Stern Tank.",
    "m04_06_bow_ok": "Bough Weld protected. Pitting potential now exceeds corrosion potential. Run a cyclic poh-ten-sho-dynamic polarization scan to verify hysteresis.",
    "m04_08_dive_start": "Dive stress test initiated. Descending to four hundred twenty meters. Monitor pitting potential as chloride concentration and temperature rise.",
    "m01_intro": "Mission zero one initialized. Coastal Suspension Bridge sector. Identify the active half reactions driving submerged piling loss, then balance corrosion rate and pour-bay stability.",
    "m01_unlocked": "Electrochemical diagnosis confirmed. Protection console unlocked. Monitor the pour-bay diagram as you tune P H and cathodic potential.",
    "m02_intro": "Mission zero two initialized. Chemical heat exchanger online. Raise cooling duty above eighty five percent while watching oxygen limiting diffusion current on the Toffel scope.",
    "m06_intro": "Mission zero six initialized. Maritime patrol wing spar in coastal salt mist. Inspect the grain boundary microscope and break the stress corrosion cracking triad before flight.",
    "m08_intro": "Capstone mission zero eight initialized. Europa Cryobot deployed beneath the ice ceiling. Survive the transition from radiolytic oxygen meltwater down into acidic hydrogen sulfide hydrothermal vents.",
    "m09_intro": "Bonus mission zero nine initialized. Reverse corrosion escape lab. Maximize Faraday dissolution rate to sever a twelve millimeter steel jail bar in under eight hours.",
    "m10_intro": "Mission ten initialized. Naval carrier flight line forensics. Urea and chloride splash at a plating scratch is driving atomic hydrogen into ultra high strength landing gear steel.",
}

def main():
    kokoro = Kokoro(str(MODEL_PATH), str(VOICES_PATH))
    for clip_id, text in COMPUTER_CLIPS.items():
        out = OUT_DIR / f"{clip_id}.wav"
        if out.exists() and out.stat().st_size > 8000:
            print(f"[Skip existing] {out.name}")
            continue
        samples, sr = kokoro.create(text, voice="af_alloy", speed=1.04, lang="en-us")
        sf.write(out, samples, sr)
        print(f"[Kokoro af_alloy] {out.name} ({len(samples)/sr:.2f}s)")

if __name__ == "__main__":
    main()
