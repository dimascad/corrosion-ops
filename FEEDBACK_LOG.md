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
- **Action Taken:**
  1. Pinned full specification & mission board in `SPEC_AND_ROADMAP.md`.
  2. Replaced M02's static AI-art backdrop (`assets/heat_exchanger_bg.jpg`) with a hand-crafted animated 2D **Shell-and-Tube Cutaway + Inline Vacuum Deaerator + 200× Tube-Wall Microscope Inset** showing boundary-layer thickness δ, maroon $\text{Cu}_2\text{O}$ film, $\text{FeOOH}$ topcoat, and shear-stripped flying flakes.
  3. Rebuilt M02 into a 3-stage interactive gameplay loop: hands-on $\pm 20\text{ mV}$ Stern-Geary LPR sweep + mechanism diagnosis (`O₂ diffusion i_L`), `$240k` capital-budget engineering stabilization, and a 30s live reactor heat + $\text{O}_2$ scrubber surge.
  4. Rewrote & re-recorded explanatory voices (`m02_intro` in `af_bella`; `m02_lpr_done`, `m02_erosion_trap`, `m02_win` in Anthony's lively `Qwen3-TTS`).
- **Status:** `FIXED & PUSHED LIVE`

### FB-005 · `SJ7YsI1qXKdGYfQJ5Mt2` (2026-12-27 00:16 UTC)
- **Page / Part:** HQ — Prof. Locke Lab & World Map · Gameplay & Controls (4/5)
- **From:** Anthony (via live `widget`)
- **Critique:** *"I see Enceladus (Jupiter) but I do not see Europa (Saturn) in the planetary thing on the main screen with the missions. It's still nice artwork, but it's not really complete."*
- **Action Taken:** Painted a 2D ink-and-gouache Solar System HQ backdrop (`assets/hq_world_map_bg.jpg`) depicting **Earth**, **Venus (M14)**, **Jupiter + Europa (M08)**, and **Saturn + Enceladus (M13)** together; aligned all 14 mission beacons with zero label overlaps and replaced remaining literal `_` underscores in `shared/curriculum.js` with HTML `<sub>` tags.
- **Status:** `FIXED & PUSHED LIVE`

### FB-006 · Core Design Direction Critique (2026-12-26 19:20 EST)
- **Page / Part:** Global Gameplay, Fun Factor & Art Direction
- **From:** Anthony (in-chat)
- **Critique:**
  - *"In general, none of these games are fun. They're mildly intriguing, so far. But nothing is exciting and fun, yet."*
  - *"Europa or Enceladus missions are boring and simple and there's not much gameplay or even learning. It's the right direction, but it's not yet the right development."*
  - *"AI-art is ok in some cases, but it shouldn't ALL be like that. It should at least be enhanced and animated. It needs to be fun and interactive and dynamic and responsive."*
  - *"Stop glazing/over-praising rough prototypes — evaluate honestly against real design standards."*
- **Action Taken / Next:**
  - Stop building wide shallow mission shells; work directly with Anthony's design guidance to nail **one truly fun, responsive, deeply educational gameplay loop** first.
  - Set daily Cloud Firestore feedback watcher (`0 18 * * *`, daemon).
- **Status:** `LOGGED — AWAITING DESIGN GUIDANCE WITH ANTHONY`

### FB-007 · Classroom, Typography, Foley Audio & AI-Slop Audit (2026-12-26 19:30 EST)
- **Page / Part:** Classroom (`shared/vhs_tv.js`), Manim VHS Tapes, Global Subscript Typography
- **From:** Anthony (in-chat)
- **Critique:**
  1. Remove AI-slop wording (e.g., `"cleanly"` in VHS narration) everywhere.
  2. AV cart appeared to climb onto the wall instead of staying glued to the linoleum floor tiles as it rolls back/forward.
  3. World globe didn't visibly spin/animate.
  4. Interactive classroom modals/text were too small and hard to read.
  5. VHS opening cadence (*"Ever wonder why..."*) still sounded too flat and fast.
  6. Star Trek beeping doesn't belong in the classroom — needs authentic VHS cassette / VCR / classroom sounds.
  7. Button shouldn't say `VHS TV` / `VHS` — rename to **`🏫 CLASSROOM`**.
  8. Literal underscores (`E_rp`, `E_pit`, `E_corr`, `A_c`, `E_couple`, `K_ISCC`) appear everywhere instead of real subscripts (`E<sub>rp</sub>`, etc.).
- **Status:** `FIXED & PUSHED LIVE`

### FB-008 · `lVFEID1SqfwzIrs6YELZ` (2026-12-27 00:53 UTC)
- **Page / Part:** HQ — Prof. Locke Lab & World Map · Voices & Audio (4/5)
- **From:** Paul (via live `widget`)
- **Critique:** *"You need more personality!"*
- **Action Queued:** Inject genuine warmth, humor, and character into the HQ welcome/briefing voices and gameplay interactions. *(Note per Anthony 2026-12-26: hold off on cartoon character likenesses until Anthony provides his own photo and asks Prof. Locke's permission first.)*
- **Status:** `LOGGED & QUEUED`

### FB-009 · Chat Critique (2026-12-26 19:59 EST)
- **Page / Part:** Classroom VHS Manim Narrations + Europa Mission (`M08`)
- **From:** Anthony (in-chat)
- **Critique:**
  1. VHS classroom narration is still not paced slowly enough on equations — needs true 3Blue1Brown-style spacing, pausing, and explicit spoken definitions of every variable (clearly saying `capital I` for total current vs. `lowercase i` for current density, `capital A` for surface area, and defining `E_corr`, `E_pit`, `E_rp`).
  2. Europa mission drops `K_I` and `SCC` without specifying what `K_I` (Mode-I crack-tip stress intensity factor, MPa√m) and `SCC` (Stress Corrosion Cracking) actually mean.
- **Action Taken:**
  1. Re-recorded both classroom Manim VHS narrations (`scripts/gen_vhs_narration_paced.py`) with 3Blue1Brown-style pacing (`Tape 1: 80.2s`, `Tape 2: 84.8s`), atomic clauses, generous 1.5–2.8 s pauses, and explicit spoken definitions (`capital I` = total current in amps, `lowercase i` = current density in A/cm², `capital A` = surface area; `E_corr`, `E_pit`, `E_rp`).
  2. Added an animated color-coded Variable Key to `scripts/manim_area_ratio.py` and wired both Manim scenes to sync directly to `/tmp/manim_vhs/vhs_timings.json`.
  3. Updated Europa (`mission08_europa/index.html`, `mission08_europa/engine.js`, `shared/echem_plots.js`, `voices/m08_intro.mp3`, `voices/m08_h2s_trap.mp3`) to explicitly define **K<sub>I</sub>** (Mode-I crack-tip stress intensity factor, MPa√m), **SCC** (Stress Corrosion Cracking), and **K<sub>ISCC</sub>** (cracking threshold), fixed literal `_` underscores in live HUD readouts, moved `K_I / K_ISCC` clear of the feedback pill, and fixed `Pourbaix` pronunciation in `m08_intro.mp3`.
- **Status:** `FIXED & PUSHED LIVE`


### FB-010 · Chat Critique (2026-12-26 20:23 EST)
- **Page / Part:** Classroom VHS Tape 01 & 02 + Classroom Wall Clock
- **From:** Anthony (in-chat)
- **Critique:**
  1. Tape 01 opening ran together (`"...making a bronze flange larger shift..."` had no pause after `larger`) — fix intra-sentence pacing across both tapes.
  2. Missing real-world context on Tape 01: `"a bronze flange"` with what, doing what? Explain the steel-bolt + bronze-flange seawater galvanic couple up front.
  3. Explicitly name the **Product Rule of Logarithms** ($\log(a \cdot b) = \log(a) + \log(b)$) in both narration and on-screen derivation.
  4. The classroom wall clock showed a frozen painted time instead of the user's real local time (e.g., Eastern Time).
- **Action Taken:**
  1. Added concrete real-world setup to both Manim videos (`Steel Bolt in a Bronze Seawater Flange` in Tape 1; `Stainless Steel Pitting in Seawater` in Tape 2) and split long sentences into atomic phrases with clean intra-sentence breaths (including an explicit pause after *"larger"* and separate vertical/horizontal axis beats on Tape 2).
  2. Explicitly named and animated the **Product Rule of Logarithms** ($\log_{10}(a \cdot b) = \log_{10}(a) + \log_{10}(b)$) in Tape 1 (`109.2s`) and Tape 2 (`97.4s`), verified by listening and frame inspection.
  3. Built a live real-time analog Wall Clock canvas (`#wall-clock-cv`) pixel-locked directly over the classroom wall clock in `shared/vhs_tv.js` driven by `new Date()` (user's exact local timezone, e.g. Eastern Time, with live hour, minute, and ticking red second hand + click readout).
- **Status:** `FIXED & PUSHED LIVE`


### FB-011 · Chat Critique (2026-12-26 21:43 EST)
- **Page / Part:** Global Mobile/Chrome UX, M09 Jailbreak, Classroom, Manim VHS Tapes, HQ Map, Stickers, Hybrid Art Direction
- **From:** Anthony (in-chat)
- **Critique:**
  1. **M09 Jailbreak:** Liked the rendered jail cell artwork — new dark procedural canvas made it hard to tell it's a jail cell with jail bars. Combine the illustrated jail cell art with the live interactive animations.
  2. **Mobile & Chrome Browser Support:** Unusable on mobile browsers; in Desktop Chrome it starts zoomed out and arrow keys scroll the window (DuckDuckGo stayed fixed). Fix desktop Chrome viewport sizing, block arrow-key/space scrolling during play, and build responsive mobile layout + touch drag controls.
  3. **Classroom Sharpener & Flags:** Pencil sharpener poorly placed behind teacher's desk — move to **right side wall**. Remove Ohio flag (doesn't match room art style like USA flag). Add a cohesive **International Flags + Pride Flag banner**.
  4. **Manim Videos (Pictures + Attention Wobble + Tape 02):** Show real illustrated **pictures** of physical hardware (not rough Manim sketches) — Tape 02 had no physical illustration at all! Add subtle **wobble/wiggle attention motion** on referenced items (like Anthony's MSE 4321 Mod Sim Design slides). Plan more tapes.
  5. **HQ Solar System Map:** **Enceladus** near Saturn was off-screen — reframe so Saturn + glowing Enceladus plumes are clearly visible inside the map.
  6. **Buckeye Stickers:** Currently look boring and resemble a marijuana leaf — brainstorm stronger badge/emblem designs with Anthony.
  7. **Hybrid Art Pipeline:** Combine rich illustrated/AI artwork with live interactive animations across all missions.
- **Status:** `ADDRESSED & PUSHED LIVE (Stickers brainstorm & additional active gameplay/hybrid art passes ongoing)`


### FB-012 · Core Game-Design & Pedagogy Breakthrough (2026-12-26 22:01 EST)
- **Page / Part:** Whole Campaign Architecture, Pedagogy, Failure Mechanics & Mission Depth (`M07` reference)
- **From:** Anthony (in-chat)
- **Critique & Vision:**
  1. **Let Players Fail Spectacularly & Learn From Failure:** Stop pre-spoiling answers or blocking Launch when a build will fail! Every bad engineering choice should run, animate its true physical failure mechanism dramatically, and teach through a visual Forensic Autopsy connecting the broken hardware to the electrochemistry/equation.
  2. **Connected "Road Off Earth" Hardware-Assembly Campaign:** Missions should feel like qualifying real engineering components you actually need later to leave Earth and survive outer-solar-system worlds (Ohio lab → Launch/Airframe → Orbital Thermal Shield → Venus/Europa/Enceladus Cryobot). Also replaces the weak "leaf stickers" with real **Qualified Flight Hardware / Spacecraft Assembly Modules**!
  3. **Break the Monotonic "Click 4 Buttons Below" Template:** Too many missions share identical 4-button consoles with too few meaningful choices and shallow pedagogy. Deepen missions with genuine engineering trade-offs (mass, cost, strength, thermal/chemical envelope), distinct gameplay mechanics per mission, and real Predict → Test → Fail/Diagnose → Redesign learning loops.
- **Status:** `DESIGN ARCHITECTURE PROPOSED`


### FB-013 · `7Ip2dy7phgThiTKjtonf` (2026-12-27 UTC)
- **Page / Part:** M08/M13 — Europa & Enceladus Cryobot · Gameplay & Controls (4/5)
- **From:** Anthony (the author, via live `widget`)
- **Critique:** *"The pronunciation is wrong of many words. Cadence is bad too. There are certain words and phrases that sound bad. Also there’s no emotion or inflection in the voice."*
- **Status:** `FIXED & PUSHED LIVE (M08 intro 'cry-oh-bot'/Pourbaix + urgent H₂S trap re-recorded & verified)`

### FB-014 · `g2Sh2EpmRnYE072x6DSp` (2026-12-29 02:29 UTC)
- **Page / Part:** `mission15_flint` (Flint, MI Lead Water Crisis) · Gameplay & Controls (4/5)
- **Critique:** *"Sherlock Holmes here disappeared too quickly. Also it would have been nice if there was some kind of british voice that could be like sherlock which played here and read whatever was in that text box (it disappeared too quickly)."*
- **Status:** `LOGGED & QUEUED (Hold autopsy open until user dismisses + audition British male Sherlock Holmes voice!)`

### FB-015 · `8Dje3g262df5MikSVaAF` (2026-12-29 02:33 UTC)
- **Page / Part:** `mission15_flint` (Flint, MI Lead Water Crisis) · Gameplay & Controls (4/5)
- **Critique:** *"Some of this stuff in the bottom right panel is difficult to read/see. We need to make this better to see and to interpret. More intuitive. More clear about what's going on. More tools of an electrochemist, as well. We need to make sure the buttons work. We need to make sure that this is the best interface to control and play with this? Seems that it's just buttons and sliders. We need to make sure you're learning something here. What're we learning? How does it apply to this corrosion class?"*
- **Status:** `LOGGED & QUEUED`

### FB-016 · `6L8wEBaTyKytFRdOGkjx` (2026-12-29 02:34 UTC)
- **Page / Part:** `mission15_flint` (Flint, MI Lead Water Crisis) · Gameplay & Controls (4/5)
- **Critique:** *"why does adjusting the pH to within this certain range reduce the lead levels? How does that work?"*
- **Status:** `LOGGED & QUEUED (Show live Pb Pourbaix E–pH stability zone + orthophosphate pyromorphite Pb₅(PO₄)₃OH precipitation visually!)`

### FB-017 · `OLsGw5ht47p87SCqOqFs` (2026-12-29 02:38 UTC)
- **Page / Part:** `mission14_venus` (Venus Atmospheric Cloud-Skimmer) · Gameplay & Controls (4/5)
- **Critique:** *"This is fine, but the gameplay is boring. It's just buttons and I'm not exactly learning anything. This will need work to become something more interesting and worthwhile. We'll need to workshop this. There needs to be a challenge. There needs to be a story. There needs to be some learning objective/outcome."*
- **Status:** `LOGGED & QUEUED`

### FB-018 · `e3vMWcSbHDWXM5gKoZTJ` (2026-12-29 02:41 UTC)
- **Page / Part:** `fontana_labs` — **Lab 5 (ASTM G61 Cyclic Pitting)** · Gameplay & Controls (4/5)
- **Critique:** *"Are you sure these CPP loops are accurate? They don't look right. I'm talking about Lab 5. This is important. This seems like low effort, if this is supposed to replicate the lab somehow or teach the same thing. This is boring, plain, and I don't think it's presented very well. It's a decent start, but not a great one."*
- **Status:** `LOGGED & QUEUED (Audit real ASTM G61 forward/reverse CPP physics, hysteresis loop geometry, E_pit vs E_rp crossover, and visual presentation!)`

### FB-019 · `JTmRC9IJ8Bws8VCazFHF` (2026-12-29 02:42 UTC)
- **Page / Part:** `fontana_labs` — **Lab 4 (Galvanic Area-Ratio ZRA)** · Gameplay & Controls (4/5)
- **Critique:** *"Lab 4 as well needs to have a better/clearer interface, especially this stuff at the bottom. It's too out of the way and not super clear and easy to see. Good concept though. We need to be able to make sure the learning outcome is good."*
- **Status:** `LOGGED & QUEUED`

### FB-020 · `8KcNoQTfct78J8VJHZFx` (2026-12-29 02:43 UTC)
- **Page / Part:** `fontana_labs` — **Lab 3 (Potentiodynamic / H-Cell)** · Gameplay & Controls (4/5)
- **Critique:** *"See the rest of the feedback, because the same applies here. This is boring and I'm not really learning that much. Nice bubbling animation though! Not a terrible start, but not great. Not perfect. But it's on the way at least in that direction."*
- **Status:** `LOGGED & QUEUED`

### FB-021 · `5cAqz8u4MpiGRNllhLOW` (2026-12-29 02:44 UTC)
- **Page / Part:** `fontana_labs` (Wires & Font Overlap — plus general game-wide audit!) · Gameplay & Controls (4/5)
- **Critique:** *"It's also just too jumbled, with the wires and with some font. This is NOT the only place across this game where such an issue happens. We need to inspect more generally for that and fix it where it appears."*
- **Status:** `LOGGED & QUEUED`

### FB-022 · `Sx8Is7ulgD7W92yNSrdJ` (2026-12-29 02:44 UTC)
- **Page / Part:** `fontana_labs` (Lab 2 / IGC) · Gameplay & Controls (4/5)
- **Critique:** *"Very boring. Just a couple of buttons."*
- **Status:** `LOGGED & QUEUED`

### FB-023 · `I6XDj0UChdCpF3TxcSw3` (2026-12-29 02:45 UTC)
- **Page / Part:** `fontana_labs` (Lab 1 / OCP) · Gameplay & Controls (4/5)
- **Critique:** *"Also boring. Easy to just click through, and not understand anything."*
- **Status:** `LOGGED & QUEUED`

### FB-024 · `UyZTqZYpVRdcDRtt4pFH` (2026-12-29 02:45 UTC)
- **Page / Part:** `mission05_pipeline` (Trans-Alaska / Buried Pipeline CP) · Gameplay & Controls (4/5)
- **Critique:** *"This looks boring. This could look better. Better artwork."*
- **Status:** `LOGGED & QUEUED`

### FB-025 · `1GOqaoaxbcQoeRBDSMG3` (2026-12-29 02:46 UTC)
- **Page / Part:** `mission05_pipeline` (Buried Pipeline CP) · Gameplay & Controls (4/5)
- **Critique:** *"This suffers from the same issue that a lot of the other missions suffer from. The best other mission is the prison escape. That's more like what these should be like."*
- **Status:** `LOGGED & QUEUED (Redesign around M09 Electrochemical Escape tactile hands-on wiring/probe/placement gameplay!)`

### FB-026 · `Z8TDPuelw4CnkHx8BNbl` (2026-12-29 02:49 UTC)
- **Page / Part:** `mission09_jailbreak` (Electrochemical Escape) · Gameplay & Controls (4/5)
- **Critique:** *"When this mission is finished, the voice cadence isn't really that good. It needs work. It needs better pacing and improvement."*
- **Status:** `RESOLVED (07de919 — re-recorded & A/B ear-audited m09_win.mp3)`

### FB-027 · `fWGDdl9tTET377ZEoRuw` (2026-12-31)
- **Page / Part:** `mission04_submersible` (RV Nernst Submersible) · Gameplay & Controls (4/5)
- **Critique:** *"Also watch some of the cadence here (and in general) of the speech. Make sure it's smooth and conversational and matches a proper rate of speech with proper pauses and everything logically give the content"*
- **Status:** `LOGGED & QUEUED`

### FB-028 · `v0KqOxmgVdWcQhyIc9vo` (2026-12-31)
- **Page / Part:** `mission04_submersible` (RV Nernst Submersible) · Gameplay & Controls (4/5)
- **Critique:** *"it says run a cyclic potentiodynamic polarization scan to verify hysteresis? Why? How do you even do that?"*
- **Status:** `LOGGED & QUEUED (Add clear onboarding & visual prompt explaining WHY/HOW to trigger CPP hysteresis scan!)`

### FB-029 · `FlvsTGpPZnBfkVVlYWYJ` (2026-12-31)
- **Page / Part:** `mission15_flint` (Flint Water Pipes) · Gameplay & Controls (4/5)
- **Critique:** *"Needs more audio feedback, as well. Look at electrochemical escape and make sure that you have AT LEAST that level of feedback here to explain what's happening."*
- **Status:** `LOGGED & QUEUED (Add rich M09-level spoken/audio feedback explaining each action & chemistry change in real time!)`

### FB-030 · `EKcHXpr563UrQUr9pZnF` (2026-12-31)
- **Page / Part:** `mission05_pipeline` (Buried Pipeline CP) · Gameplay & Controls (4/5)
- **Critique:** *"Needs more interactive feedback, especially in terms of what we're doing, what's happening, why is it happening? What even is this scenario? The prison situation was explained, but why isn't this?"*
- **Status:** `LOGGED & QUEUED (Clear opening scenario brief + human stakes + M09-level live interactive explanation!)`

### FB-031 · `QiK19aT6BvpQYiqsJg05` (2026-12-31)
- **Page / Part:** `mission01_bridge` (Coastal Suspension Bridge) · Gameplay & Controls (4/5)
- **Critique:** *"What exactly is happening here? It doesn't explain the scenario. It's not clear what's happening. It's not clear what we're doing. It's also not that much fun besides sliding these sliders. It should be more interactive in the top part, more like the electrochemical escape."*
- **Status:** `LOGGED & QUEUED (Clear scenario brief + direct hands-on canvas interaction in top scene, M09-inspired!)`
