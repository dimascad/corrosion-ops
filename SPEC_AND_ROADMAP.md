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
