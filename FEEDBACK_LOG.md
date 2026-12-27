# Corrosion Ops — Live Tester & Creator Feedback Log

> Synced from Cloud Firestore (`corrosion-ops-feedback` / `feedback-db` / `feedback`) via `node scripts/read_feedback.mjs`.
> Every single critique from Anthony, family testers, and Prof. Locke is tracked here from receipt → fix → live verification.

---

## Feedback Entries

### FB-001 · `vhalgBs7WUCmfMd9xkrP` (2026-12-27 00:04 UTC)
- **Page / Part:** HQ — Prof. Locke Lab & World Map · Gameplay & Controls (4/5)
- **From:** Anthony (via `local_sync`)
- **Critique:** *"The AI woman voice is too flat. Needs some inflection and emotion."*
- **Action Taken:** Audited Kokoro `af_heart`, `af_bella`, `af_nova`, `af_sky`; switched all 13 computer clips in `scripts/gen_kokoro_voices.py` from flat `af_alloy` to warm, expressive **`af_bella`** with direct IPA overrides (`potentiodynamic`, `pour-bay`, `Toffel`).
- **Status:** `FIXED & PUSHED LIVE`

### FB-002 · `LBppmfsRmPhyNGCV4Y2y` & `LGUVmM9PjdShqV7KKoZ3` (2026-12-27 00:04 UTC)
- **Page / Part:** M08/M13 — Europa & Enceladus Cryobot · Gameplay & Controls (4/5)
- **From:** Anthony (via `local_sync`)
- **Critique:** *"Anthony's voice is quite boring and it won't let me hit spacebar and it's making random beeping noises here"*
- **Root Cause Found:**
  1. `mission08_europa/engine.js` captured `Space` (`e.preventDefault()`) and `T` (Time Dilation beep!) globally on `window` even when typing inside the feedback `<textarea>`, plus `updatePhysicsAudio` kept firing alarms while the modal was open.
  2. `m08_h2s_trap` and other Dec 25 mentor clips were still on the older calm lecture reference instead of Anthony's lively `m04_09_win` reference.
- **Action Taken:**
  1. Blocked key propagation inside `.fb-backdrop`, guarded all `keydown`/`keyup` listeners in `m01`, `m02`, `m04`, `m06`, `m08`, paused `mission08` simulation & `updatePhysicsAudio` alarms while modals are open.
  2. Regenerating `m08_h2s_trap` (+ `m02`, `m06`, `m09`, `m10`) with lively `m04_09_win` conditioning.
- **Status:** `FIXED & PUSHED LIVE`

### FB-003 · `jMbrLB0YfPhxtZKvzdSR` (2026-12-27 00:04 UTC)
- **Page / Part:** HQ — Classroom / VHS AV Cart · Gameplay & Controls (4/5)
- **From:** Anthony (via `local_sync`)
- **Critique:** *"The voice in the VHS thing goes too fast and doesn't have pauses or a natural cadence at all. It might make more sense physically to roll the cart down the aisle from the back to front of the room, so you'll need to integrate proper perspective kind of things so that it gets smaller as it's further away. And again, you really need to inspect that scene and not jump so abruptly into things. Also, it does NOT need to say it's 1998 style. WTF is that? It should just be in that style. It shouldn't describe itself. You can also decorate the classroom. Put a periodic table. Put a US flag. Put an apple on the teacher's desk. Put a globe. Allow interaction with the things in the classroom like the world globe to spin when you click it. You can also add interactive elements to the periodic table, especially as they'd help someone in this corrosion class. Like maybe oxidation states of things? IDK what else. Maybe we can have a galvanic series or an EMF series or something too?"*
- **Action Taken:**
  1. Re-recorded BOTH VHS Manim narrations sentence-by-sentence (`scripts/gen_vhs_narration_paced.py`) with genuine 1.35–2.20s teaching pauses (`Tape 1: 39.74s`, `Tape 2: 43.59s`), verified by listening, and beat-synced both Manim scripts.
  2. Painted enriched classroom (`assets/classroom_90s_bg.jpg`) featuring **U.S. Flag, World Globe, Red Apple, Periodic Table of Elements, and Galvanic/EMF Chart** around an open one-point perspective aisle.
  3. Rebuilt `shared/vhs_tv.js`: removed all `"1998 style"` meta-labels; added `0.75s` calm room reveal + `2.1s` frame-rate-independent **back-to-front perspective aisle roll** (`scale 0.35 -> 1.0`) + `PARK CART BACK` button; wired pixel-locked clickable **Spinning World Globe** (inertia physics + 5 global corrosion hotspots), **Interactive Periodic Table** (16 corrosion elements with oxidation states, $E^\circ$, passive/amphoteric notes), **Live Galvanic & EMF Series Couple Calculator**, **Apple** (organic acid/316L/tinplate), and **U.S. Flag** (1986 Statue of Liberty Cu/Fe galvanic restoration).
- **Status:** `FIXED & PUSHED LIVE`

### FB-004 · Chat Critique (2026-12-26 19:14 EST)
- **Page / Part:** M02 — Chemical Heat Exchanger + Global Art Direction
- **From:** Anthony (in-chat)
- **Critique:**
  - *"Quite a bit of the missions have very AI looking artwork. Like the heat exchanger thing. I do like the animation there, though. It's subtle and minimal, but it's the right direction."*
  - *"The voice there is also still quite boring and flat. And it's not really explaining or describing very well what is going on, there."*
  - *"Quite a bit of undeveloped missions... keep pins in everything."*
- **Action Queued:**
  1. Pinned full specification & mission board in `SPEC_AND_ROADMAP.md`.
  2. Upgrading M02 voices right now (`af_bella` + lively `m02_erosion_trap`/`m02_win`); next sprint: rewrite M02 voice lines to actually **explain what is happening physically** (shell-and-tube flow shear stripping $\text{Cu}_2\text{O}$, oxygen diffusion limit $i_L$ on Tafel scope) AND replace M02's AI-looking backdrop with a crisp, animated 2D engineering cutaway!
- **Status:** `LOGGED & QUEUED FOR NEXT PASS`
