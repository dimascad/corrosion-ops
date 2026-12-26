# Corrosion Ops — Interactive Electrochemical Engineering Game

Interactive corrosion engineering game and quantitative lab toolkit built around **McCafferty (*Introduction to Corrosion Science*)** and **Denny Jones (*Principles and Prevention of Corrosion*)** for **MSE 5951 (Prof. Jenifer Locke)**.

## Entry Point
Open **`hq.html`** in a browser to launch **Prof. Locke's Corrosion Lab HQ & Earth-to-Europa Mission Map**.

## Active Playable Missions
- **M01 — Coastal Suspension Bridge (`mission01_bridge/index.html`)** *(McCafferty Ch. 1–3 · Jones Ch. 1–2)*
  - Anodic/cathodic half-reaction diagnosis & Faraday mass-loss / penetration rate solver (`mm/yr`, `mpy`, `kg/yr`).
  - Live coupled **Iron (Fe) + Amphoteric Aluminum (Al) Pourbaix ($E$–pH) Diagram** with alkaline $\text{AlO}_2^-$ dissolution and cathodic $\text{H}_2$ overprotection limits.
  - 30-second Tidal Storm Surge test.
- **M04 — RV Nernst Deep-Sea Submersible (`mission04_submersible/index.html`)** *(McCafferty Ch. 7–8 · Jones Ch. 4, 7)*
  - Multi-zone hull inspection: Galvanic Port Intake (10:1 bronze/steel area ratio + anode-coating pinhole trap), Bow Weld (304L / 316L / Alloy 625 CPP hysteresis), and Stern Tank active-passive potentiostat tightrope.
  - Live Evans ($E$ vs $\log i$), Cyclic Potentiodynamic Polarization (CPP), and Stern-Geary LPR scopes with SCE/SHE toggle.
  - 420m Hydrothermal Brine Trench stress test.

## Instructor Mode (Prof. Locke Console)
Click **INSTRUCTOR MODE** in the HQ header to:
- Toggle week-by-week chapter unlocks.
- Inspect real-time student misconception heatmaps (coating pinhole trap, amphoteric Al dissolution, $\text{H}_2$ overprotection, anode/cathode reversal, active-nose drift).
- Export participation and mastery scores as a **Carmen / Canvas CSV**.

## Audio & Voice Architecture
- **UI & Telemetry SFX (`audition_trek/`):** Authentic Star Trek LCARS & alert clips mapped by operational context.
- **Dual Local Voice Bank (`voices/`):**
  - **CORR-COMP (Ship / Lab Computer):** Local Kokoro ONNX (`af_alloy`) — regenerate via `scripts/gen_kokoro_voices.py`.
  - **Lead Engineer / Mentor Hints:** Local MLX Qwen3-TTS voice clone — regenerate via `scripts/gen_anthony_voices.py`.
