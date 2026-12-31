# Corrosion Ops — Master Specification, Pinboard & Roadmap

> **Purpose:** Single source of truth pinned in the repository so **zero** user specifications, brainstorm ideas, curriculum requirements, or tester critiques are ever lost across sessions or context compactions.
> **Owner:** Anthony DiMascio (OSU MSE) — shared with Prof. Jenifer Locke (MSE 5951) and family testers.
> **Live URL:** `https://dimascad.github.io/corrosion-ops/`
> **Feedback Inbox:** Cloud Firestore `corrosion-ops-feedback` / `feedback-db` / `feedback` (read locally via `node scripts/read_feedback.mjs`).

---

## 1. Core Design Pillars (Non-Negotiable Specs)

| # | Specification | Current Status | Notes / Gaps |
|---|---|---|---|
| S1 | **Textbook Alignment (McCafferty + Denny Jones)** across all chapters | **ALL 15 / 15 LIVE!** | Every chapter + Candy/Teeth ceramic-vs-MIC bonus mission now playable on the Solar System HQ map |
| S2 | **NOT just clicking buttons — real interactive mechanics & mini-games inside every mission** | Partial (M08/M13 Cryobot piloting & plot-dragging live; M01/M02/M04/M06/M09/M10 still too button/slider-heavy) | Need tactile mini-games in every mission (draggable leads/tape, NDT probe scan, reaction balancer, coating thickness applicator, interactive passive-window control) |
| S3 | **Reaction & Equation Balancing Mini-Game** (fun + educational mass & electron charge balance) | **Built & Live (M01)** | Hands-on half-reaction + stoichiometric electron charge balancer (`4e⁻ = 4e⁻`) inside M01 |
| S4 | **Area-Ratio & Logarithm Properties Interactive + Manim Explainers** (`I = i·A` → `log I = log i + log A`, mixed potential theory, pitting vs. $E_{\text{corr}}$) | Built (Tape 1 Manim + Live Lab in CRT TV) | Need additional Manim tapes for mixed potential shifts, oxygen diffusion $i_L$, and Tafel slope log laws |
| S5 | **CPP Hysteresis (+ vs −) Identification & Why** | Built (Tape 2 Manim + Live Lab + M04 Bow Weld) | Add interactive "Hysteresis Detective" challenge quiz inside M04 & Classroom |
| S6 | **Time Dilation (`0.1×` slow-mo pause-and-think)** | Live across missions (`T` key / button) | Verified modal-safe (won't fire when typing feedback) |
| S7 | **Animated Failures / Destruction on EVERY mission** | Live on M01, M02, M04, M06, M08/M13, M09, M10 (`shared/fx_engine.js`) | Needs visual/theatrical polish pass & tailored failure animations for all upcoming missions |
| S8 | **1990s Sunlit Classroom Rolling AV Cart + Real Manim VHS + Interactive Props** | **Live & Enhanced** (`shared/vhs_tv.js`) | Floor-locked perspective AV cart, live local-timezone Eastern wall clock, waving **Ohio Burgee Flag**, cranking **Pencil Sharpener**, interactive **Chalkboard** (4 chalk colors + 3 quick-stamp corrosion diagrams + eraser), 3D spinning globe, Periodic Table, Galvanic/EMF calculator, paced 3Blue1Brown Tape 01 (with animated bronze flange & steel bolt opening) + Tape 02 |
| S9 | **Magic School Bus–Style 2D Cel-Shaded Cartoon Hosts (Anthony & Prof. Jen Locke)** | **ON HOLD (CONSENT/PHOTO)** | Waiting on a reference photo from Anthony for his cartoon avatar; must ask Prof. Locke's permission before creating any cartoon likeness of her. |
| S10 | **Coatings Thickness Mini-Game** (too thin → pinholes/holidays vs. too thick → curing stress & mud-cracking) | **Built & Live (M01)** | Direct spray-on pier applicator + 500× coating cross-section showing pinholes (<120 µm), spec barrier (150–320 µm), and mud-cracking (>380 µm) |
| S11 | **Bonus Mission: Candy / Chocolate & Teeth (Oral Bacteria Acid vs. Metallic MIC)** | **Built & Live (B01)** | Animated dual-molar crevice cutaway, draggable dental floss, 500× OH⁻→F⁻ fluorapatite lattice, live Stephan Curve (pH 5.5 → 4.5), explicitly contrasts ceramic hydroxyapatite dissolution vs. metallic MIC |
| S12 | **Natural, Expressive Voices & Accurate Electrochemistry Pronunciation** | Upgraded (Kokoro `af_bella` + lively `Qwen3-TTS` + paced VHS) | M02 Heat Exchanger needs richer explanatory narration describing *what* is happening physically; keep auditing every line |
| S13 | **Visual Style — Move Away from Generic "AI Art" Look** | **IN PROGRESS** | M02 Heat Exchanger and several mission backdrops look overtly AI-generated. Plan: shift toward crisp hand-crafted SVG/Canvas technical cutaways + cohesive studio-illustrated art direction + subtle physical animations |
| S14 | **Instructor Console & Learning Outcomes (Prof. Locke)** | Prototype live in `hq.html` | Week-by-week unlock toggles, misconception heatmap, CSV export — can later connect to Firestore class telemetry if Prof. Locke wants live student tracking |
| S15 | **Per-Part Cloud Feedback Portal + Live Watcher** | **LIVE** (`feedback-db` in Firestore) | Works with zero login; `local_sync` recovers offline notes; daily standing watcher active (`0 18 * * *`) |
| S16 | **Cohesive Storyline & Ohio / OSU Fontana Theme** | **Live** | 3-Act Ohio → Coast-to-Coast → NASA Glenn/Solar System arc, waving Ohio Burgee flag, collectible Buckeye Leaf Mastery Stickers (`0/15`), cheeky Apex Cut-Corners dispatches, short original non-copyrighted victory stinger (zero copyrighted OSU music) |

---

## 2. Mission-by-Mission Status Board (14 Planned + 1 Bonus)

| ID | Mission | Topic (McCafferty / Jones) | Status | Known Gaps / Next Upgrades |
|---|---|---|---|---|
| **M01** | Coastal Suspension Bridge | Half-reactions, Faraday mass loss, Fe + amphoteric Al Pourbaix | **Rebuilt & Live** | Animated 2D Ohio River pier + 500× coating inset, Electron Charge Balancer, Coatings Thickness Applicator (pinholes vs mud-cracking), Coupled Fe/Al Pourbaix storm |
| **M02** | Chemical Heat Exchanger | Tafel/Evans, O₂ diffusion $i_L$, Stern-Geary LPR, Erosion-Corrosion | **Rebuilt & Live** | Animated 2D shell-and-tube cutaway + 200× tube-wall inset, hands-on LPR sweep, `$240k` budget puzzle, 30s thermal/O₂ surge, explanatory voices |
| **M03** | Offshore Oil Rig & BOP | Crevice corrosion, cathodic protection anode sizing, splash zone | **Built & Live** | Subsea BOP cutaway, 100:1 anode-coating pinhole trap, PTFE dielectric sleeves, Zn anode sizing, draggable Ag/AgCl IR-drop seabed probe |
| **M04** | RV Nernst Deep-Sea Submersible | Galvanic area ratio (10:1), coating pinhole trap, CPP hysteresis, active-passive potentiostat | **Deepened & Live** | Added CPP Hysteresis Detective (Positive vs Negative loop diagnosis), live on-canvas Active-Passive Tightrope Corridor Gauge, tactile ±60 mV nudge buttons + Q/E/A/D keys, moved telemetry above scope |
| **M05** | Trans-Oceanic Subsea Pipeline | Impressed current CP, stray current, holiday detection, coatings | **Built & Live** | 120 km subsea trunkline, interactive Holiday Detector wand, ICCP attenuation curve (−0.85 to −1.20 V CSE), km 78 DC rail stray-current bond, CSE/Ag-AgCl/SHE converter |
| **M06** | Maritime Patrol Wing Spar | SCC triad, 7075-T6 vs T73 grain boundary microscope, shot peening, $da/dt$ vs $K_I$ | **Deepened & Live** | Replaced static AI backdrop with flexing 2D Wright-Patterson Wing-Box Cutaway + draggable Handheld Eddy-Current NDT Probe scan (Stage 1) + 500× SEM inset + real `K_I`/`K_ISCC` subscripts |
| **M07** | Orbital Thermal Shield | High-temp oxidation, Pilling-Bedworth ratio, Wagner parabolic kinetics | **Built & Live** | Act III NASA Glenn re-entry shroud + Mach plasma bow shock, 500× oxide microstructure (MgO porous vs Nb₂O₅ spalling vs Al₂O₃ parabolic), YSZ TBC + Yttrium pegging, 20s 1,160 °C re-entry |
| **M08** | Europa Subsurface Cryobot | Dual-world piloting, radiolytic O₂ → acidic H₂S hydrothermal vents, SSC | **Deepened & Live** | Blind Ocean Chemistry Discovery (`DROP PROBE [P]` sonar ring), explicit `K_I` / `K_ISCC` voice & glossary, real subscripts |
| **M09** | Electrochemical Jailbreak | Reverse Faraday dissolution, polarity trap, IR drop, 2mm kerf $i=I/A$ | **Rebuilt & Live** | Animated 2D fortress window workbench with draggable red/black alligator clips, sliding cathode mesh (IR drop), draggable tape kerf ($i=I/A$), clickable salt/vinegar/heat bottles, and live guard-patrol + poultice re-wetting escape sequence |
| **M10** | Naval Jet Landing Gear (Locke PhD!) | Urea/Cl⁻ hydrogen embrittlement, 300M vs AerMet 100, Cd vs LHE Zn-Ni, 190 °C bake-out | **Deepened & Live** | Replaced static AI backdrop with animated 2D Naval Carrier Flight Deck + flexing oleo strut, clickable urea/Cl⁻ washdown spray, animated 190 °C 24-hr bake-out oven ramp, 200× H-diffusion inset |
| **M11** | RMS Titanic Rusticles | MIC (*Halomonas titanicae* / SRB), iron-oxidizing biofilms | **Built & Live** | 3,800m abyssal ROV floodlight scene, organic Halomonas rusticles, draggable O₂ → H₂S biofilm micro-probe cutaway with wriggling microbes, low-S steel + biocide + −0.95 V CSE SRB CP, 100-year sim |
| **M12** | Coastal Roller Coaster Fatigue | Corrosion fatigue, S-N curves in salt spray vs air, crack initiation | **Built & Live** | Act I Lake Erie / Sandusky looping coaster, ultrasonic NDT weld probe, $140k budget (weep drains, Zn primer, shot peening), Paris-law da/dN & S–N scope, 1,000-cycle run |
| **M13** | Enceladus Plume Cryobot | Alkaline pH 10.5 carbonate ocean, amphoteric Al dissolution | **Deepened & Live** | Dedicated Enceladus `m13_intro.mp3` voice (proper `"pour-bay"` IPA), Blind Chemistry Probe, upward Tiger-Stripe Geyser plume thrust |
| **M14** | Venus H₂SO₄ Aerobot | Concentrated sulfuric acid passivity, exotic alloys / PTFE barriers | **Built & Live** | NASA Glenn GEER Venus aerobot in 48–56 km cloud deck, 300× H₂SO₄ droplet surface microscope, dilute-vs-concentrated 316L Isocorrosion cliff, Alloy 20 / Tantalum / PTFE / Anodic Protection, 20s flight |
| **B01** | **Bonus: Candy, Chocolate & Teeth** | Oral biofilm acid in crevices, flossing, fluoride → fluorapatite, **ceramic dissolution vs. metallic MIC** | **Built & Live** | Animated 2D dual-molar & interdental crevice cutaway, draggable dental floss scrubbing, 500× enamel OH⁻→F⁻ crystal lattice, live Stephan Curve (pH 5.5 vs 4.5), ceramic vs. metal MIC comparison, 3 sugar waves |

---

## 3. Art Direction Plan (Fixing the "AI Art Aesthetic")

Why some missions currently look overtly AI-generated:
- Early mission backgrounds (`heat_exchanger_bg.jpg`, `coastal_bridge_bg.jpg`, etc.) used generic glossy 3D/digital-painting prompts, which produce telltale AI lighting, plastic specular highlights, and busy pseudo-mechanical pipes.
- In contrast, the **Classroom** and **AV Cart** look cohesive because they use a **strict 2D ink-and-gouache cel/illustration language** with flat-shaded forms and clean silhouettes.

**How to upgrade the art going forward:**
1. **Unify on ONE signature art style**: Clean **2D technical-blueprint / crisp editorial ink-and-gouache illustration** (inspired by classic *Magic School Bus* + clean engineering cutaways + subtle live Canvas/SVG mechanical animations — flowing fluid, moving electrons, growing oxide layers, cracking grain boundaries).
2. **Replace busy AI-generated machinery cutouts** (starting with **M02 Heat Exchanger**) with crisp, readable **animated vector/Canvas engineering cross-sections** where every tube, baffle, copper-oxide film, and fluid streamline is real live geometry that responds directly to player controls!
3. Keep painterly 2D illustration strictly for atmospheric environments (ocean, sky, classroom, moons) where it shines, and use **clean vector/procedural geometry** for engineering hardware and cutaway diagrams.

---

## 4. Pinned Master Direction, Story Architecture, Classroom Blueprint & Overhaul Map (2026-12-30)

### 4.1 Opening Prologue vs. Found Cassette ("Try.")
- **Opening Prologue (Tight, Grounded, Curious — *Materialism* Podcast Tone, ~20–30 s):**
  - **Voice:** Dedicated audiogenic documentary/podcast narrator voice (NOT Anthony's clone for the intro — audition warm human voices first!).
  - **Writing Rule:** ZERO AI-slop adverbs (`"quietly"`, `"patiently"`, `"cleanly"`, etc.). Channel Taylor Sparks's *Materialism* podcast — grounded, vivid, curious: *"just below the surface..."*
  - **Peaceful Aerospace Rule (Permanent):** ZERO military weapons or missiles on aircraft (e.g., use commercial passenger aviation, NASA atmospheric research craft, coastal launchpads, and scientific space probes instead).
  - **Visual Direction — Purposeful Style Diversity Across Openers AND Playable Gameplay (Anthony-Approved):**
    - *Quality Bar:* Bring this exact bold, artful 60fps visual & interactive polish straight into **playable mission gameplay**, matching the style to whichever environment makes the most sense for each mission!
    - **Opening Prologue & Atomic Dives:** **Style 1 (*Firewatch × Kurzgesagt*)** — bold layered 60fps procedural vector parallax + true macro camera dives straight into glowing atomic lattices (zero AI bitmaps, zero X-ray circle!).
    - **Heavy Machinery Missions (M03 Oil Rig, M02 Heat Exchanger):** **Style 2 (*NOV Reel × 3D Metallic Studio Cutaway*)** — dark studio rim lighting, rotating metallic shafts/rotors, and animated steel cross-sections.
    - **High-Drama Aerospace & Escapes (M06, M09, M10, M12):** **Style 3 (*High-Contrast Graphic Novel Cel + Angled Blueprint Peel*)** — deep indigo shadows, crisp ink linework, vivid rim lighting, interactive diagonal blueprint peel.
    - **Real-World Infrastructure Casefiles (M01 Bridge, M05 Pipeline, M11 Titanic, M15 Flint):** **Style 4 (*Materialism × NOVA Editorial Documentary*)** — stark high-contrast realism with hardware-anchored callouts and live electrochemical traces.
    - **Classroom & Fontana Labs ("Happy Places"):** Warm late-90s ink-and-gouache storybook illustration.
  - **Opening Prologue Status (ON HOLD — Not Ready to Publish):**
    - Procedural *Kurzgesagt* flat vector shapes looked weak on the **kitchen water glass** and **airplane** scenes — hold off until upgraded.
    - **Pacing & Loading-Screen Masking Rule (Game-Designer Technique):** Keep the opening intro **brief (~12–18 s max, always skippable)** AND use the opening / smooth animated curtain + progressive asset preloading to **hide loading screens and lag** (especially on iOS Safari!).
  - **Classroom Performance & Perspective Audit Findings (2026-12-30 — Fix Plan Ready):**
    - **iOS Black/Gray Classroom Bug:** Classroom currently fires ~75 simultaneous requests (~26 MB on disk / ~125 MB GPU RAM: 6 uncropped 1.7 MB transparent masks = 10.03 MB + eager preload of all 64 sprite PNGs = 13.62 MB + three 1344×756 canvases). Fix: crop & compress masks (~100× smaller), lazy-load walk/action sprites, convert heavy sprites/BG cleanly, half-res mobile lighting canvases, and add a smooth `img.decode()` loading curtain so the TV never floats on black/gray!
    - **Perspective Scaling Bug:** Foreground Row 1 (Dr. Franklin & Dr. Hawkins at `seatB = -0.4%`) was sized at `seatH = 39.2%` — practically identical to Row 2 (`39.0%`) even though Row 1 chairs are `1.32×` wider (`~156 px` vs `118 px`). Fix: scale Row 1 up to true 1-point perspective (`~50–52%` height) and calibrate all 8 seats visually.
    - **Missing Hips/Legs in Rows 2 & 3:** All 8 seated sprites DO have full hips, legs, and shoes drawn — the bug is that Row 2 (`left_chair_fg`, `right_chair_fg`) and Row 3 (`row3_left_fg`, `row3_right_fg`) masks are **solid opaque blocks** instead of hollow wood-and-steel chair frames like Row 1! Fix: carve hollow chair-frame masks for Rows 2 & 3 so hips, pants/skirts, legs, and shoes sit visibly on every wooden seat pan and under every desk!
- **The Found Cassette Tape (Earned Emotional Payoff — Placed Inside the Classroom VCR/Tape Deck or Recovered Mid-Campaign):**
  - Inspired by how *Andor* delivers Nemik's recording as a **found object** rather than an Episode 1 narration — quiet, intimate, earnest cadence ending on ***"Try."***
  - **Thermodynamic Truth (Kept 100% Logically Straight!):** Unlike political tyranny (which is brittle/unnatural), **entropy (`ΔG < 0`) is patient, relentless, and spontaneous** — like gravity or the tide. What is precious and fragile is what humans build to protect each other. You never "defeat" the Second Law forever; you understand nature well enough to slow it, passivate it, and hold the line long enough for people to come home — and when a barrier breaks, you look closer and *try*.

### 4.2 Story & Mission Structure Pillars (Anthony-Approved)
- **[PIN-HUMAN] Humanize Every Single Mission — Show Who We Are Protecting!**
  - *Core Missing Ingredient:* Show real workers, families, crews, pilots, and passengers whose safety depends on your engineering right at the opening of each mission (e.g., rig roughnecks in a storm, Flint families filling tap water, naval pilots on deck, commuters on the bridge, submersible crew, coaster riders). Make the stakes unmistakably human before the numbers/plots appear!
  - **M09 ("Great Electrochemical Escape") Humanizing Without Political Friction:** Keep 100% of M09's beloved iron-bar / battery / wire-clipping / tape-kerf Faraday gameplay, but frame it cleanly as a **classic adventure/rescue escape** (e.g., freeing your captured companion/engineer from an old coastal stone fortress/lighthouse cell or storm-locked iron grate — *Count of Monte Cristo / Indiana Jones / MythBusters* energy) with **zero** commentary on the U.S. prison system so nobody is alienated.
- **Personal Stakes — Customizable Endeared Companion Captured/Cut Off by Entropy:**
  - At the start, the player selects/customizes someone or something they genuinely care about (e.g., a quirky lab pet/mascot, a field mentor/peer in the *Ms. Frizzle* spirit, or a custom lab partner/drone) who is captured or stranded across an escalating chain of crises driven by **Entropy** (or a compelling stand-in for relentless thermodynamic decay).
- **Environment-Specific Engineering (No Magical Carry-Over Alloy!):**
  - *Explicit MSE Principle:* Hardware/alloy choices do **NOT** blindly carry forward from one mission to the next, because corrosion resistance always depends on the **metal + environment system** (a material that wins on Earth can fail catastrophically on Enceladus or Venus). What carries forward is the **player's diagnostic skill, unlocked instruments, field journal, and story progress**.
- **The Winning Mission Formula (Depth Over Breadth — No Extra Standalone Missions):**
  1. **Open on a Living, Animated Machine** already in motion and in trouble (inspired by the NOV cutaway energy + M09's hands-on workbench).
  2. **Someone Is On the Line** (real human/companion stakes, not a dry quiz).
  3. **Tactile M09-Style Experimentation** (wiring, probing, sliding, spraying, operating machinery directly — seeing Faraday/Pourbaix/Evans physics respond in real time).
  4. **Mid-Mission Twist That Breaks First-Instinct / Naive Textbook Answers** (e.g., raising pH to save steel triggers the amphoteric Al trap; cranking CP higher triggers `H₂` blistering; sealing a pinhole on the anode accelerates galvanic attack 100×!).
  5. **The Classroom & Fontana Lab = The Warm "Happy Places"** (safe, joyful sanctuary with the pioneers, stowable AV cart, stowable overhead transparency projector, and interactive props between intense rescues).

### 4.3 Classroom Layout & Planetary Integration (Pinned)
- **Goal:** Bring the planets/solar system into the Classroom so Earth-to-Solar-System scope feels unified right inside the happy place — without crowding the room.
- **Two Pinned Options (Diagram & Blueprint Before Any Room Art Changes):**
  - *Option A (Zero Floor Crowding):* Hanging painted **Solar System Ceiling Mobile** suspended from the upper rafters above the aisle/chalkboard.
  - *Option B (Full Architectural Blueprint — Future):* **Wider-shot *Magic School Bus*–style classroom layout** with large windows along the **back wall** looking out at the expedition craft/bus parked outside, giving generous spatial breathing room while keeping the **stowable rolling AV Cart** and **stowable Overhead Transparency Projector**!

### 4.4 Pinned Real-World Corrosion Hooks (Candidates to Enhance, Fold Into, or Replace Weaker Missions)
- **[PIN-RW1] Smartphone Lightning Connector Pin 4 (`+5 V` VBUS) Corrosion:**
  - Exposed gold-over-nickel-over-copper pins; microscopic pocket sweat (`NaCl`) bridges `+5 V` Pin 4 (anode) to Pin 1 (`GND`, cathode) → miniature impressed-current electrolytic cell eating Pin 4 black/green through micro-pores in gold flash (why Apple upgraded C94 to rhodium-plated ruthenium).
  - *Candidate Home:* Fold into **M09 Jailbreak** (same electrolytic dissolution physics right in every player's pocket!), turn into an interactive Classroom micro-case, or replace/revamp a weaker mission.
- **[PIN-RW2] High-Performance Aircraft Acidic Corrosive Fog & High-Temp `SO₂/SO₃` Hot Corrosion:**
  - *Type I (`800–950 °C`) & Type II (`650–750 °C`) Turbine Hot Corrosion:* Fuel sulfur burns to `SO₂/SO₃`, reacts with ingested marine `NaCl` aerosol to condense molten `Na₂SO₄` (`+ HCl`) on Ni-superalloy blades, fluxing away `Cr₂O₃/Al₂O₃` scales (`Na₂SO₄–CoSO₄/NiSO₄` eutectics under high `p(SO₃)`).
  - *Carrier / Coastal Acidic Salt Fog:* Ship/jet exhaust `SO₂ + NOₓ` dissolving into marine fog creates pH 2–4 acidic chloride mist inside wing boxes, lap joints, and wheel wells (exfoliation, filiform, pitting, SCC) — plus wing-tank jet-fuel MIC (*Hormoconis resinae*).
  - *Candidate Home:* Elevate **M06 Wing Spar / M07 Thermal Shield / M10 Landing Gear**, or replace a weaker mission.
- **[PIN-RW3] Everyday Automobiles (Road Salt Everywhere):**
  - Road de-icer brines (`NaCl`/`MgCl₂`/`CaCl₂`), hem-flange crevices, Al-hood/steel-hinge galvanic couples, brake lines, stone-chip coating holidays, hot exhaust condensate.

### 4.5 Pinned Major Overhaul Target — M03 Offshore Oil Rig (`NOV` Reference Video)
- **Reference:** `~/Downloads/110f91a6-90dd-4209-aa88-1c029891162e.mp4` (NOV Rig Technologies sizzle reel).
- **Current Problem:** M03 is currently flat, boring, and not educational/interactive enough.
- **Target Transformation:** Rebuild M03 into a **multi-level living animated cutaway rig** (inspired by `NOV Rig Rush` at `00:53` + the reel's cutaway machinery):
  1. **Storm Splash Zone & Derrick/Crane** (heavy waves, `O₂`-rich salt spray)
  2. **Rig Floor:** Automated **Iron Roughneck** torquing drill pipe + **`Stick-Slip` torsional vibration** (cyclic corrosion fatigue) + vibrating **ALPHA Shale Shaker** separating hot brine mud
  3. **Subsea BOP Stack:** Animated **Hydraulic Shear Rams cutaway** (`00:48`) + **Yellow ROV Subsea Template** (`00:38`) with sacrificial Al-Zn-In anodes & `H₂S` Sulfide Stress Cracking (`NACE MR0175`)
  4. **Downhole Cutaway:** Animated **Moineau Helical Rotor-Stator Mud Motor** (`00:36`), **PDC Drill Bit** (`00:04`/`01:00`), and **Frac Sleeve with brass shear pins** (`00:10`/`00:28` — galvanic + crevice in hot sour brine) + surface **Amine/Glycol Acid-Gas Sweetening Tower** (`00:51`)!
  5. **Mid-Mission Twist:** Sour `H₂S` gas kick hits mid-drilling — player must keep the shear rams from embrittling, protect the splash zone & ROV template, and stop the downhole brass/CRA galvanic failure before blowout!
