// =============================================================================
// CORROSION OPS // Interactive Sunlit Classroom & Perspective-Rolling AV Cart
// - True one-point perspective back-to-front aisle roll-in (no abrupt jump!)
// - Zero self-describing meta labels; authentic diegetic classroom atmosphere
// - Clickable interactive classroom props (pixel-locked to artwork cover-box!):
//     * Spinning World Globe (inertia physics + global corrosion hotspots)
//     * Periodic Table Poster (interactive oxidation states, E°, passive oxides)
//     * Galvanic & EMF Series Chart (live 2-metal anode/cathode couple calculator)
//     * Teacher's Desk Apple (organic acid & food-grade 316L/tinplate electrochem)
//     * U.S. Flag (1986 Statue of Liberty Cu/Fe galvanic restoration case study)
// - Real Manim MP4 explainers (paced Anthony Qwen3-TTS narration) + Live Lab!
// =============================================================================

window.CorrVHSTV = (function () {
  const isSubdir = /\/mission\d+[^/]*\//i.test(window.location.pathname);
  const BASE = isSubdir ? ".." : ".";

  let mounted = false;
  let open = false;
  let mode = "video";       // "video" | "lab"
  let tape = "area";        // "area" | "hyst"
  let zoomed = false;
  let cartParked = false;
  let rafId = null;
  let dustMotes = [];

  // True 1-point perspective aisle depth: 0.0 (back near chalkboard) -> 1.0 (front center)
  let depthZ = 0.0;
  let depthFrom = 0.0;
  let depthTarget = 1.0;
  let rollStartMs = 0;
  let rollDurMs = 2100;
  let lastFrameMs = 0;
  let wheelAngle = 0;
  let staticTimer = 0;
  let insertTimer = null;

  // Spinning Globe physics state
  let globeAngle = 0;
  let globeVel = 0;
  let hotspotIdx = -1;

  // Interactive Lab state
  const L = { areaRatio: 10, hystMode: "pos" };

  // Interactive Galvanic Couple state
  let galvA = "Carbon Steel";
  let galvB = "Al-Bronze";

  const TAPES = {
    area: {
      code: "TAPE 01",
      label: "Area Ratio & Logarithm Shift",
      sub: "log I = log i + log A",
      mp4: `${BASE}/assets/vhs_tape01_area_ratio.mp4`
    },
    hyst: {
      code: "TAPE 02",
      label: "CPP Hysteresis (+ vs −)",
      sub: "E_pit vs E_rp Self-Healing",
      mp4: `${BASE}/assets/vhs_tape02_hysteresis.mp4`
    }
  };

  const HOTSPOTS = [
    { name: "Golden Gate Bridge, USA", chem: "Marine Salt Fog + Steel", note: "Constant Pacific chloride mist demands a 3-coat inorganic zinc-rich primer + acrylic topcoat (International Orange) and continuous touch-up crews." },
    { name: "RMS Titanic, North Atlantic (3,800 m)", chem: "MIC · Halomonas titanicae", note: "Iron-oxidizing & sulfate-reducing microbes build porous 'rusticles' that consume hundreds of pounds of wrought-iron hull plate every day." },
    { name: "Trans-Alaska Pipeline, USA", chem: "Impressed-Current + Sacrificial Zn CP", note: "800 miles of carbon steel protected across permafrost using zinc ribbon sacrificial anodes and continuous potential monitoring." },
    { name: "Statue of Liberty, New York Harbor", chem: "Galvanic Cu Skin / Iron Armature", note: "Shellac-soaked asbestos insulation degraded over 100 years, coupling noble copper to active iron ribs; restored in 1986 with 316L stainless & Ferralium 255." },
    { name: "Europa & Enceladus Subsurface Oceans", chem: "Radiolytic O₂ vs. pH 10.5 Carbonate", note: "Planetary ocean worlds flip corrosion regimes completely: acidic H₂S hydrothermal vents on Europa vs. amphoteric Al-dissolving alkaline brines on Enceladus!" }
  ];

  // Key corrosion elements for interactive Periodic Table Explorer
  const ELEMENTS = [
    { sym: "Mg", z: 12, name: "Magnesium", ox: "0, +2", e0: "-2.37 V", role: "Ultra-Active Sacrificial Anode", cat: "anode",
      note: "Very negative E° makes Mg ideal for freshwater & high-resistivity soil sacrificial anodes protecting buried steel pipelines and hot water heaters." },
    { sym: "Al", z: 13, name: "Aluminum", ox: "0, +3 (Al³⁺ / AlO₂⁻)", e0: "-1.66 V", role: "Amphoteric Passive Metal", cat: "passive",
      note: "Protected by thin Al₂O₃ between pH ~4 and ~8.5. Dissolves rapidly in BOTH acid (Al³⁺) and alkali (AlO₂⁻ aluminate) — watch the Pourbaix diagram!" },
    { sym: "Ti", z: 22, name: "Titanium", ox: "0, +2, +3, +4 (TiO₂)", e0: "-1.63 V", role: "Tenacious Self-Healing Passive Oxide", cat: "passive",
      note: "Despite an active thermodynamic E°, Ti forms an ultra-stable TiO₂ film that resists seawater chlorides, H₂S, and alkaline brines." },
    { sym: "Cr", z: 24, name: "Chromium", ox: "0, +2, +3 (Cr₂O₃), +6 (CrO₄²⁻)", e0: "-0.74 V", role: "Backbone of Stainless Steel", cat: "passive",
      note: "≥10.5 wt% Cr forms a self-healing 2–3 nm Cr₂O₃ passive barrier. Over-polarizing too noble oxidizes Cr(III) to soluble Cr(VI) (transpassive dissolution)." },
    { sym: "Zn", z: 30, name: "Zinc", ox: "0, +2", e0: "-0.76 V", role: "Galvanizing & Marine Sacrificial Anode", cat: "anode",
      note: "Galvanized steel uses Zn as both barrier and sacrificial anode: even if scratched, Zn oxidizes preferentially to protect exposed Fe." },
    { sym: "Fe", z: 26, name: "Iron", ox: "0, +2 (Fe²⁺), +3 (Fe³⁺ / Fe₂O₃)", e0: "-0.44 V", role: "Structural Steel Baseline", cat: "struct",
      note: "Rust (hydrated Fe₂O₃·nH₂O) is porous and non-protective in neutral chloride water, unlike dense Cr₂O₃. Passivates cleanly above pH ~9 in alkaline concrete." },
    { sym: "Ni", z: 28, name: "Nickel", ox: "0, +2", e0: "-0.25 V", role: "Austenite Stabilizer & Acid Resistance", cat: "noble",
      note: "Stabilizes tough FCC austenite in 304/316 stainless and slows active dissolution in reducing acids; base of Alloy 625 & C-276 superalloys." },
    { sym: "Mo", z: 42, name: "Molybdenum", ox: "0, +4, +6 (MoO₄²⁻)", e0: "-0.20 V", role: "Pitting & Crevice Terminator (PREN)", cat: "passive",
      note: "3.3× more potent than Cr in PREN = %Cr + 3.3%Mo + 16%N! Molybdate species in the pit suppress acidic Cl⁻ breakdown and flip CPP hysteresis negative." },
    { sym: "Sn", z: 50, name: "Tin", ox: "0, +2, +4", e0: "-0.14 V", role: "Tinplate Food Cans (Polarity Reversal)", cat: "struct",
      note: "Nobler than Fe in open air, but inside sealed anaerobic fruit cans organic acid complexes invert Sn's potential so thin Sn sacrificially protects steel!" },
    { sym: "H", z: 1, name: "Hydrogen", ox: "-1, 0 (H₂), +1 (H⁺)", e0: "0.00 V (SHE)", role: "Reference Electrode & Embrittler", cat: "env",
      note: "Defines 0.000 V on the Standard Hydrogen Electrode scale. Over-protection or H₂S drives atomic H into high-strength steel, slashing fracture toughness K_IH!" },
    { sym: "Cu", z: 29, name: "Copper", ox: "0, +1 (Cu₂O), +2 (Cu²⁺)", e0: "+0.34 V", role: "Noble Marine & Antifouling Metal", cat: "noble",
      note: "Thermodynamically noble to H⁺ reduction; resists seawater via Cu₂O film until flow exceeds critical shear velocity (erosion-corrosion)." },
    { sym: "Ag", z: 47, name: "Silver", ox: "0, +1", e0: "+0.80 V", role: "Ag/AgCl Reference Electrode", cat: "noble",
      note: "Forms the workhorse Ag/AgCl reference electrode (+0.197 V vs. SHE in saturated KCl) used in nearly every field & lab potentiostat." },
    { sym: "Pt", z: 78, name: "Platinum", ox: "0, +2, +4", e0: "+1.18 V", role: "Inert Counter Electrode / High i₀", cat: "noble",
      note: "Virtually immune to corrosion and boasts huge exchange current density i₀ for H₂/O₂ kinetics — which is why coupling Pt to steel accelerates steel attack!" },
    { sym: "O", z: 8, name: "Oxygen", ox: "-2 (H₂O / OH⁻), 0 (O₂)", e0: "+1.23 V (pH 0)", role: "Primary Cathodic Driver & Oxide Builder", cat: "env",
      note: "Dual personality: drives O₂ + 2H₂O + 4e⁻ → 4OH⁻ cathodic corrosion (often diffusion-limited at i_L), yet also heals protective passive oxide films!" },
    { sym: "Cl", z: 17, name: "Chloride", ox: "-1 (Cl⁻), 0 (Cl₂)", e0: "+1.36 V", role: "Aggressive Passive-Film Breaker", cat: "env",
      note: "Small, mobile Cl⁻ ions migrate into pits and crevices to balance Fe²⁺/Cr³⁺ charge, hydrolyzing water to pH < 2 and causing autocatalytic pitting." },
    { sym: "Au", z: 79, name: "Gold", ox: "0, +1, +3", e0: "+1.50 V", role: "Thermodynamically Immune", cat: "noble",
      note: "Sits above the O₂/H₂O stability line across the entire water window — thermodynamically immune to aqueous oxidation without strong complexing ligands." }
  ];

  // Seawater Galvanic & Standard EMF Series (ordered Active -> Noble)
  const GALVANIC_SERIES = [
    { name: "Magnesium",        swV: -1.60, emfV: -2.37, note: "Most active (strongest sacrificial anode)" },
    { name: "Zinc",             swV: -1.03, emfV: -0.76, note: "Marine hull anodes & galvanizing" },
    { name: "Al 7075-T6",       swV: -0.84, emfV: -1.66, note: "Active in Cl⁻; SCC-sensitive when peak-aged" },
    { name: "Carbon Steel",     swV: -0.65, emfV: -0.44, note: "Structural baseline; rusts in aerated seawater" },
    { name: "304L (Active)",    swV: -0.53, emfV: -0.44, note: "Depassivated stainless inside tight Cl⁻ crevices" },
    { name: "Admiralty Brass",  swV: -0.32, emfV: +0.34, note: "Heat exchanger tubes; watch critical velocity" },
    { name: "Al-Bronze",        swV: -0.30, emfV: +0.34, note: "Marine valves & propellers; strong cathode vs steel" },
    { name: "90-10 Cu-Ni",      swV: -0.26, emfV: +0.34, note: "Higher erosion-corrosion critical velocity" },
    { name: "316L (Passive)",   swV: -0.05, emfV: -0.44, note: "Mo-stabilized passive stainless film" },
    { name: "Alloy 625 / C-276",swV: +0.02, emfV: -0.25, note: "Ni-Cr-Mo superalloy; negative CPP hysteresis" },
    { name: "Titanium Gr-12",   swV: +0.06, emfV: -1.63, note: "Passive TiO₂ shifts seawater rank far noble!" },
    { name: "Graphite / Pt",    swV: +0.25, emfV: +1.18, note: "Ultra-noble cathode — severe galvanic risk!" }
  ];

  for (let i = 0; i < 36; i++) {
    dustMotes.push({
      x: Math.random() * 100, y: Math.random() * 100,
      r: 1 + Math.random() * 2.2, vx: 0.35 + Math.random() * 0.6, vy: 0.16 + Math.random() * 0.32,
      a: 0.16 + Math.random() * 0.42
    });
  }

  function injectStyles() {
    if (document.getElementById("vhs-classroom-css")) return;
    const st = document.createElement("style");
    st.id = "vhs-classroom-css";
    st.textContent = `
      .vhs-stage {
        position: fixed; inset: 0; z-index: 9200;
        background: #120d08;
        opacity: 0; pointer-events: none;
        transition: opacity 0.36s ease;
        overflow: hidden;
        font-family: "Avenir Next", -apple-system, sans-serif;
      }
      .vhs-stage.show { opacity: 1; pointer-events: auto; }

      .vhs-camera {
        position: absolute; inset: 0;
        transform-origin: 50% 24%;
        transition: transform 0.68s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .vhs-camera.zoomed {
        transform: scale(2.15) translateY(5.5%);
      }

      .classroom-bg {
        position: absolute; inset: 0;
        width: 100%; height: 100%; object-fit: cover;
        filter: saturate(1.05) contrast(1.01);
        user-select: none;
      }
      #dust-cv {
        position: absolute; inset: 0; width: 100%; height: 100%;
        pointer-events: none; z-index: 2;
      }

      /* PIXEL-LOCKED INTERACTIVE CLASSROOM PROP LAYER (matches rendered 16:9 image rect!) */
      .prop-layer {
        position: absolute; z-index: 4; pointer-events: none;
      }
      .c-hotspot {
        position: absolute; pointer-events: auto; cursor: pointer;
        border-radius: 10px;
        border: 2px solid rgba(255, 214, 102, 0.0);
        background: rgba(255, 214, 102, 0.0);
        transition: border-color 0.2s, background 0.2s, box-shadow 0.2s, transform 0.16s;
      }
      .c-hotspot:hover {
        border-color: rgba(255, 214, 102, 0.88);
        background: rgba(255, 214, 102, 0.14);
        box-shadow: 0 0 22px rgba(255, 209, 102, 0.55);
      }
      .c-hotspot .c-tip {
        position: absolute; left: 50%; bottom: calc(100% + 6px);
        transform: translateX(-50%) translateY(4px);
        background: rgba(12, 18, 34, 0.94); color: #ffd166;
        border: 1.5px solid #ffaa33; border-radius: 99px;
        padding: 3px 10px; font-family: "SF Mono", monospace;
        font-size: 10px; font-weight: 900; white-space: nowrap;
        opacity: 0; pointer-events: none; transition: opacity 0.16s, transform 0.16s;
        box-shadow: 0 6px 18px rgba(0,0,0,0.6);
      }
      .c-hotspot:hover .c-tip { opacity: 1; transform: translateX(-50%) translateY(0); }

      /* Subtle breathing pulse dot on interactive props so users discover them naturally! */
      .prop-ping {
        position: absolute; top: 8%; right: 8%; width: 9px; height: 9px;
        border-radius: 50%; background: #ffd166;
        box-shadow: 0 0 0 0 rgba(255, 209, 102, 0.8);
        animation: propPulse 2.4s infinite;
        pointer-events: none;
      }
      @keyframes propPulse {
        0%   { box-shadow: 0 0 0 0 rgba(255, 209, 102, 0.75); }
        70%  { box-shadow: 0 0 0 9px rgba(255, 209, 102, 0); }
        100% { box-shadow: 0 0 0 0 rgba(255, 209, 102, 0); }
      }

      /* SPINNING GLOBE OVERLAY CANVAS RIGHT ON TOP OF THE PAINTED GLOBE */
      #globe-spin-cv {
        position: absolute; inset: 4% 12% 20% 12%;
        width: 76%; height: 76%; border-radius: 50%;
        pointer-events: none; opacity: 0.72;
      }

      /* PERSPECTIVE-ROLLING AV CART CONTAINER (rolls BACK -> FRONT down center aisle!) */
      .rolling-cart {
        position: absolute;
        bottom: 9.7%; left: 50%;
        height: min(76vh, 660px);
        aspect-ratio: 532 / 864;
        z-index: 6;
        will-change: transform, bottom;
        transform-origin: 50% 96%;
      }
      .cart-floor-shadow {
        position: absolute;
        bottom: -2.2%; left: 4%; width: 92%; height: 5.5%;
        background: radial-gradient(ellipse at 50% 50%, rgba(28, 18, 8, 0.62) 0%, rgba(28, 18, 8, 0) 74%);
        z-index: 0; pointer-events: none;
      }

      .crt-window {
        position: absolute;
        left: 20.6%; top: 3.0%; width: 58.8%; height: 27.8%;
        background: #070d19;
        border-radius: 9% / 14%;
        overflow: hidden;
        z-index: 2;
      }
      #vhs-video {
        width: 100%; height: 100%; object-fit: contain; display: block;
        background: #070d19;
      }
      #vhs-lab-cv {
        position: absolute; inset: 0; width: 100%; height: 100%;
        display: none; background: #070d19;
      }
      #vhs-static-cv {
        position: absolute; inset: 0; width: 100%; height: 100%;
        pointer-events: none; z-index: 4; opacity: 0; transition: opacity 0.15s;
      }
      .crt-glass-fx {
        position: absolute; inset: 0; pointer-events: none; z-index: 5;
        background:
          radial-gradient(ellipse at 28% 22%, rgba(255,255,255,0.12), transparent 52%),
          repeating-linear-gradient(0deg, rgba(0,0,0,0.09) 0px, rgba(0,0,0,0.09) 1px, transparent 1px, transparent 3px);
        box-shadow: inset 0 0 18px rgba(0,0,0,0.72);
      }
      .crt-osd {
        position: absolute; top: 6%; left: 6%; z-index: 6;
        font-family: "SF Mono", "Courier New", monospace;
        font-size: clamp(8px, 1.1vh, 11.5px); font-weight: 900;
        color: #4ade80; text-shadow: 0 0 6px rgba(74,222,128,0.85);
        pointer-events: none;
      }

      .cart-art {
        position: relative; width: 100%; height: 100%;
        display: block; z-index: 6; pointer-events: none;
        filter: drop-shadow(0 14px 22px rgba(20, 12, 5, 0.42));
      }

      .wheel-hub {
        position: absolute; bottom: 1.5%; width: 7.4%; aspect-ratio: 1;
        border-radius: 50%; z-index: 7; pointer-events: none;
        border: 2.5px dashed rgba(226, 232, 240, 0.72);
        box-shadow: inset 0 0 0 2px rgba(15, 23, 42, 0.55);
      }
      .wheel-hub::after {
        content: ""; position: absolute; left: 50%; top: 14%; bottom: 14%;
        width: 2px; margin-left: -1px; background: rgba(226, 232, 240, 0.7);
      }
      .wheel-hub.left  { left: 6.4%; }
      .wheel-hub.right { right: 6.4%; }

      .vhs-cassette {
        position: absolute;
        left: 33%; top: 72%; width: 34%; height: 7.2%;
        background: linear-gradient(180deg, #27272a 0%, #09090b 100%);
        border: 2px solid #52525b; border-radius: 5px;
        z-index: 9; pointer-events: none; opacity: 0;
        display: flex; align-items: center; justify-content: center; gap: 8px;
        box-shadow: 0 10px 24px rgba(0,0,0,0.7);
      }
      .vhs-cassette-label {
        background: #fef3c7; color: #18181b;
        font-family: "SF Mono", monospace; font-size: 9px; font-weight: 900;
        padding: 2px 8px; border-radius: 2px; border-left: 5px solid #ee7733;
      }
      @keyframes vhsInsertAnim {
        0%   { opacity: 0; transform: translate(55%, 80%) scale(1.16) rotate(7deg); }
        24%  { opacity: 1; transform: translate(0, 10%) scale(1.08) rotate(0deg); }
        62%  { opacity: 1; transform: translate(0, -238%) scale(0.90); }
        90%  { opacity: 0.95; transform: translate(0, -252%) scale(0.70, 0.42); }
        100% { opacity: 0; transform: translate(0, -256%) scale(0.50, 0.14); }
      }
      .vhs-cassette.inserting {
        animation: vhsInsertAnim 1.1s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }

      /* FLOATING TOP & BOTTOM CONTROLS */
      .vhs-hud-top {
        position: fixed; top: 14px; left: 16px; right: 16px; z-index: 20;
        display: flex; justify-content: space-between; align-items: center; gap: 10px;
        pointer-events: none;
      }
      .vhs-hud-top > * { pointer-events: auto; }
      .vhs-badge {
        background: rgba(18, 22, 34, 0.86);
        border: 2px solid #ffaa33; border-left: 7px solid #ee7733;
        border-radius: 14px; padding: 7px 14px; color: #fff;
        backdrop-filter: blur(8px); box-shadow: 0 10px 26px rgba(0,0,0,0.48);
      }
      .vhs-badge strong { display: block; font-size: 13.5px; color: #ffd166; letter-spacing: 0.03em; }
      .vhs-badge span { font-family: "SF Mono", monospace; font-size: 10px; color: #cbd5e1; }

      .vhs-dock {
        position: fixed; bottom: 10px; left: 50%; transform: translateX(-50%);
        z-index: 20;
        background: rgba(14, 20, 38, 0.92);
        border: 2px solid rgba(255, 170, 51, 0.72);
        border-radius: 18px; padding: 7px 14px;
        display: flex; flex-direction: column; gap: 7px;
        width: min(980px, 96vw);
        backdrop-filter: blur(10px);
        box-shadow: 0 18px 46px rgba(0,0,0,0.72);
      }
      .vhs-dock-row {
        display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
      }
      .v-btn {
        border: 1.5px solid rgba(148,163,184,0.45);
        background: linear-gradient(180deg, #273558, #17213a);
        color: #f1f5f9; border-radius: 99px;
        padding: 6px 12px; font-family: "SF Mono", monospace;
        font-size: 10.5px; font-weight: 900; cursor: pointer; transition: all 0.14s;
      }
      .v-btn:hover { border-color: #38d6ff; transform: translateY(-1px); }
      .v-btn.active {
        background: linear-gradient(135deg, #ffd166, #ee7733);
        border-color: #fff0c2; color: #160902;
        box-shadow: 0 0 14px rgba(255,170,51,0.5);
      }
      .v-btn.cyan { background: linear-gradient(135deg, #7be6ff, #0099ee); border-color: #c2f4ff; color: #031524; }
      .v-btn.teal { background: linear-gradient(135deg, #6ef7c7, #0f9e6e); border-color: #b5ffe4; color: #032217; }
      .v-btn.red  { background: linear-gradient(135deg, #ff7058, #b91c1c); border-color: #fecaca; color: #fff; }
      .vhs-lab-bar {
        display: none; align-items: center; justify-content: space-between; gap: 12px;
        padding-top: 6px; border-top: 1px solid rgba(148,163,184,0.28);
        font-family: "SF Mono", monospace; font-size: 10.5px; color: #e2e8f0;
      }
      .vhs-lab-bar.show { display: flex; }

      /* INTERACTIVE CLASSROOM PROP POPOVER MODAL (Periodic Table / Galvanic / Globe / Apple / Flag) */
      .prop-modal-bg {
        position: fixed; inset: 0; z-index: 30;
        background: rgba(6, 10, 22, 0.72); backdrop-filter: blur(6px);
        display: none; align-items: center; justify-content: center;
      }
      .prop-modal-bg.show { display: flex; }
      .prop-modal {
        width: min(740px, 93vw); max-height: 84vh; overflow-y: auto;
        background: linear-gradient(165deg, #162447 0%, #0b132b 100%);
        border: 2.5px solid #ffd166; border-left: 9px solid #38d6ff;
        border-radius: 20px 12px 20px 12px; padding: 18px 22px;
        color: #f1f5f9; box-shadow: 0 28px 72px rgba(0,0,0,0.85);
      }
      .prop-modal-hdr {
        display: flex; justify-content: space-between; align-items: center;
        border-bottom: 1px solid rgba(148,163,184,0.28); padding-bottom: 10px; margin-bottom: 12px;
      }
      .prop-modal-hdr h3 { margin: 0; font-size: 18px; color: #ffd166; }
      .pt-grid {
        display: grid; grid-template-columns: repeat(auto-fill, minmax(76px, 1fr)); gap: 7px;
        margin-bottom: 12px;
      }
      .pt-cell {
        border-radius: 10px; padding: 7px 6px; text-align: center; cursor: pointer;
        border: 1.5px solid rgba(255,255,255,0.22); transition: transform 0.12s, border-color 0.12s;
      }
      .pt-cell:hover, .pt-cell.sel { transform: translateY(-2px); border-color: #ffd166; box-shadow: 0 0 14px rgba(255,209,102,0.45); }
      .pt-cell.anode   { background: linear-gradient(160deg, #6b2514, #3b1209); }
      .pt-cell.passive { background: linear-gradient(160deg, #0d4b5e, #072936); }
      .pt-cell.struct  { background: linear-gradient(160deg, #4b3818, #2a1e0c); }
      .pt-cell.noble   { background: linear-gradient(160deg, #3c225c, #201036); }
      .pt-cell.env     { background: linear-gradient(160deg, #1b4d38, #0c2b1e); }
      .pt-z   { font-size: 9px; font-family: "SF Mono", monospace; color: #94a3b8; }
      .pt-sym { font-size: 20px; font-weight: 900; color: #fff; line-height: 1.1; }
      .pt-e0  { font-size: 9px; font-family: "SF Mono", monospace; color: #ffd166; }
      .pt-detail {
        background: rgba(7, 13, 25, 0.85); border: 1.5px solid rgba(56,214,255,0.45);
        border-radius: 12px; padding: 12px 14px; font-size: 13px; line-height: 1.5;
      }
      .galv-row {
        display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-bottom: 12px;
      }
      .galv-sel {
        background: #0b132b; color: #fff; border: 1.5px solid #38d6ff;
        border-radius: 10px; padding: 8px 10px; font-size: 13px; width: 100%;
      }
      .galv-bar {
        display: flex; flex-direction: column; gap: 4px; max-height: 220px; overflow-y: auto;
        font-family: "SF Mono", monospace; font-size: 11px;
      }
      .galv-item {
        display: flex; justify-content: space-between; padding: 5px 10px; border-radius: 8px;
        background: rgba(15, 23, 42, 0.72); border-left: 4px solid #475569;
      }
      .galv-item.is-anode   { background: rgba(238,119,51,0.22); border-left-color: #ee7733; color: #ffd6b5; font-weight: 800; }
      .galv-item.is-cathode { background: rgba(56,214,255,0.18); border-left-color: #38d6ff; color: #c2f4ff; font-weight: 800; }
    `;
    document.head.appendChild(st);
  }

  // Sync interactive prop-layer to exact rendered object-fit:cover rect of the 16:9 classroom image!
  function syncPropLayerRect() {
    const layer = document.getElementById("prop-layer");
    const cam = document.getElementById("vhs-camera");
    if (!layer || !cam) return;
    const vw = cam.clientWidth || window.innerWidth;
    const vh = cam.clientHeight || window.innerHeight;
    const imgRatio = 16 / 9;
    const viewRatio = vw / vh;
    let rw, rh, left, top;
    if (viewRatio > imgRatio) {
      rw = vw; rh = vw / imgRatio; left = 0; top = (vh - rh) / 2;
    } else {
      rh = vh; rw = vh * imgRatio; top = 0; left = (vw - rw) / 2;
    }
    layer.style.left = `${left}px`;
    layer.style.top = `${top}px`;
    layer.style.width = `${rw}px`;
    layer.style.height = `${rh}px`;
  }

  function mount() {
    if (mounted) return;
    mounted = true;
    injectStyles();
    const el = document.createElement("div");
    el.id = "vhs-stage";
    el.className = "vhs-stage";
    el.innerHTML = `
      <div class="vhs-camera" id="vhs-camera">
        <img class="classroom-bg" src="${BASE}/assets/classroom_90s_bg.jpg" alt="Sunlit Science Classroom" />
        <canvas id="dust-cv" width="1280" height="720"></canvas>

        <!-- PIXEL-LOCKED INTERACTIVE CLASSROOM PROPS -->
        <div class="prop-layer" id="prop-layer">
          <div class="c-hotspot" style="left:20.4%;top:40.2%;width:5.8%;height:12.2%;border-radius:50%;" onclick="CorrVHSTV._clickGlobe()">
            <canvas id="globe-spin-cv" width="120" height="120"></canvas>
            <span class="prop-ping"></span>
            <span class="c-tip">🌍 SPIN WORLD GLOBE</span>
          </div>
          <div class="c-hotspot" style="left:26.0%;top:48.2%;width:2.8%;height:5.0%;border-radius:50%;" onclick="CorrVHSTV._openProp('apple')">
            <span class="c-tip">🍎 ORGANIC ACID CORROSION</span>
          </div>
          <div class="c-hotspot" style="left:20.0%;top:11.5%;width:10.5%;height:28.5%;" onclick="CorrVHSTV._openProp('flag')">
            <span class="c-tip">🇺🇸 STATUE OF LIBERTY CASE STUDY</span>
          </div>
          <div class="c-hotspot" style="left:67.2%;top:24.8%;width:15.6%;height:20.8%;" onclick="CorrVHSTV._openProp('periodic')">
            <span class="prop-ping"></span>
            <span class="c-tip">⚛️ INTERACTIVE PERIODIC TABLE</span>
          </div>
          <div class="c-hotspot" style="left:83.8%;top:23.8%;width:5.2%;height:21.6%;" onclick="CorrVHSTV._openProp('galvanic')">
            <span class="prop-ping"></span>
            <span class="c-tip">⚡ GALVANIC & EMF SERIES</span>
          </div>
        </div>

        <!-- PERSPECTIVE-ROLLING AV CART (BACK -> FRONT DOWN CENTER AISLE!) -->
        <div class="rolling-cart" id="rolling-cart">
          <div class="cart-floor-shadow" id="cart-shadow"></div>
          <div class="crt-window">
            <video id="vhs-video" playsinline controls></video>
            <canvas id="vhs-lab-cv" width="760" height="440"></canvas>
            <canvas id="vhs-static-cv" width="320" height="180"></canvas>
            <div class="crt-osd" id="crt-osd">▶ PLAY  SP  TAPE 01</div>
            <div class="crt-glass-fx"></div>
          </div>
          <img class="cart-art" src="${BASE}/assets/av_cart_crt.png" alt="Rolling Classroom AV Cart and CRT TV" />
          <div class="wheel-hub left" id="wh-left"></div>
          <div class="wheel-hub right" id="wh-right"></div>
          <div class="vhs-cassette" id="vhs-cassette">
            <span class="vhs-cassette-label" id="vhs-cass-lbl">MSE 5951 · TAPE 01</span>
          </div>
        </div>
      </div>

      <!-- FLOATING TOP BAR (CLEAN DIEGETIC LABEL — ZERO META "1998 STYLE" TEXT!) -->
      <div class="vhs-hud-top">
        <div class="vhs-badge">
          <strong>📺 MSE 5951 · PROF. LOCKE'S CLASSROOM</strong>
          <span id="vhs-now-playing">Click the Globe, Periodic Table, Galvanic Chart, Apple, or Flag to explore!</span>
        </div>
        <div style="display:flex;gap:7px;flex-wrap:wrap;justify-content:flex-end;">
          <button class="v-btn" id="btn-vhs-park" onclick="CorrVHSTV.togglePark()">↕ PARK CART BACK</button>
          <button class="v-btn cyan" id="btn-vhs-zoom" onclick="CorrVHSTV.toggleZoom()">⤢ ZOOM INTO TV</button>
          <button class="v-btn red" onclick="CorrVHSTV.close()">✕ LEAVE CLASSROOM</button>
        </div>
      </div>

      <!-- FLOATING BOTTOM VHS REMOTE & INTERACTIVE LAB BAR -->
      <div class="vhs-dock">
        <div class="vhs-dock-row">
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="v-btn active" id="vt-area" onclick="CorrVHSTV.insertTape('area')">📼 TAPE 1: AREA RATIO</button>
            <button class="v-btn" id="vt-hyst" onclick="CorrVHSTV.insertTape('hyst')">📼 TAPE 2: HYSTERESIS</button>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="v-btn teal" id="vm-video" onclick="CorrVHSTV.setMode('video')">▶ MANIM VIDEO</button>
            <button class="v-btn" id="vm-lab" onclick="CorrVHSTV.setMode('lab')">🧪 TRY IT LIVE</button>
            <button class="v-btn" onclick="CorrVHSTV._openProp('periodic')">⚛️ PERIODIC TABLE</button>
            <button class="v-btn" onclick="CorrVHSTV._openProp('galvanic')">⚡ GALVANIC SERIES</button>
          </div>
        </div>
        <div class="vhs-lab-bar" id="vhs-lab-bar"></div>
      </div>

      <!-- INTERACTIVE CLASSROOM PROP MODAL -->
      <div class="prop-modal-bg" id="prop-modal-bg" onclick="if(event.target===this) CorrVHSTV._closeProp()">
        <div class="prop-modal">
          <div class="prop-modal-hdr">
            <h3 id="prop-modal-title">Classroom Reference</h3>
            <button class="v-btn red" onclick="CorrVHSTV._closeProp()">✕ CLOSE</button>
          </div>
          <div id="prop-modal-body"></div>
        </div>
      </div>
    `;
    document.body.appendChild(el);
    window.addEventListener("resize", syncPropLayerRect);
    syncPropLayerRect();
  }

  function renderPeriodicModal(selectedSym = "Fe") {
    const elObj = ELEMENTS.find(x => x.sym === selectedSym) || ELEMENTS[5];
    document.getElementById("prop-modal-title").textContent = "⚛️ MSE 5951 Corrosion Periodic Table — Oxidation States & E°";
    document.getElementById("prop-modal-body").innerHTML = `
      <div style="font-size:12px;color:#cbd5e1;margin-bottom:10px;">
        Click any key corrosion engineering element to inspect its <b>oxidation states</b>, <b>standard reduction potential (E° vs. SHE)</b>, and <b>passive/galvanic behavior</b>:
      </div>
      <div class="pt-grid">
        ${ELEMENTS.map(e => `
          <div class="pt-cell ${e.cat} ${e.sym === elObj.sym ? 'sel' : ''}" onclick="CorrVHSTV._selectEl('${e.sym}')">
            <div class="pt-z">${e.z}</div>
            <div class="pt-sym">${e.sym}</div>
            <div class="pt-e0">${e.e0.split(" ")[0]}</div>
          </div>
        `).join("")}
      </div>
      <div class="pt-detail">
        <div style="display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:8px;margin-bottom:6px;">
          <strong style="font-size:17px;color:#ffd166;">${elObj.name} (${elObj.sym}, Z=${elObj.z})</strong>
          <span style="font-family:'SF Mono',monospace;font-size:12px;color:#38d6ff;">E° = ${elObj.e0}</span>
        </div>
        <div style="font-family:'SF Mono',monospace;font-size:11.5px;color:#6ef7c7;margin-bottom:6px;">
          Oxidation States: <b>${elObj.ox}</b>  ·  Role: <b>${elObj.role}</b>
        </div>
        <div style="color:#e2e8f0;">${elObj.note}</div>
      </div>
    `;
  }

  function renderGalvanicModal() {
    const a = GALVANIC_SERIES.find(m => m.name === galvA) || GALVANIC_SERIES[3];
    const b = GALVANIC_SERIES.find(m => m.name === galvB) || GALVANIC_SERIES[6];
    const same = a.name === b.name;
    const anode = a.swV <= b.swV ? a : b;
    const cathode = a.swV <= b.swV ? b : a;
    const dV = Math.abs(cathode.swV - anode.swV);
    document.getElementById("prop-modal-title").textContent = "⚡ Seawater Galvanic Series & Standard EMF Series";
    document.getElementById("prop-modal-body").innerHTML = `
      <div class="galv-row">
        <div>
          <label style="font-size:11px;font-family:'SF Mono',monospace;color:#94a3b8;">METAL 1</label>
          <select class="galv-sel" onchange="CorrVHSTV._setGalv('a', this.value)">
            ${GALVANIC_SERIES.map(m => `<option value="${m.name}" ${m.name===galvA?'selected':''}>${m.name} (${m.swV>=0?'+':''}${m.swV.toFixed(2)} V SCE)</option>`).join("")}
          </select>
        </div>
        <div>
          <label style="font-size:11px;font-family:'SF Mono',monospace;color:#94a3b8;">METAL 2</label>
          <select class="galv-sel" onchange="CorrVHSTV._setGalv('b', this.value)">
            ${GALVANIC_SERIES.map(m => `<option value="${m.name}" ${m.name===galvB?'selected':''}>${m.name} (${m.swV>=0?'+':''}${m.swV.toFixed(2)} V SCE)</option>`).join("")}
          </select>
        </div>
      </div>
      <div class="pt-detail" style="margin-bottom:12px;">
        ${same
          ? `<b style="color:#6ef7c7;">Same alloy selected (ΔE = 0.00 V)</b> — no galvanic couple! Pick two different metals to test their seawater galvanic driving force.`
          : `<div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;">
               <span style="color:#ff944d;"><b>ANODE (Corrodes):</b> ${anode.name} (${anode.swV>=0?'+':''}${anode.swV.toFixed(2)} V)</span>
               <span style="color:#38d6ff;"><b>CATHODE (Protected):</b> ${cathode.name} (${cathode.swV>=0?'+':''}${cathode.swV.toFixed(2)} V)</span>
             </div>
             <div style="margin-top:6px;font-family:'SF Mono',monospace;font-size:12px;color:#ffd166;">
               Galvanic Driving ΔE = ${dV.toFixed(2)} V · ${dV >= 0.25 ? "⚠ HIGH RISK — isolate flange or coat the CATHODE!" : dV >= 0.12 ? "Moderate couple — monitor cathode-to-anode area ratio!" : "Low galvanic driving force in aerated seawater."}
             </div>`
        }
      </div>
      <div style="font-family:'SF Mono',monospace;font-size:10px;color:#94a3b8;margin-bottom:4px;">ACTIVE (ANODIC ↑) TO NOBLE (CATHODIC ↓) — SEAWATER V vs. SCE  |  EMF E° vs. SHE</div>
      <div class="galv-bar">
        ${GALVANIC_SERIES.map(m => {
          const cls = !same && m.name === anode.name ? "is-anode" : !same && m.name === cathode.name ? "is-cathode" : "";
          return `<div class="galv-item ${cls}">
            <span>${m.name} — <em style="opacity:0.8;font-style:normal;">${m.note}</em></span>
            <span>SW: ${m.swV>=0?'+':''}${m.swV.toFixed(2)}V | E°: ${m.emfV>=0?'+':''}${m.emfV.toFixed(2)}V</span>
          </div>`;
        }).join("")}
      </div>
    `;
  }

  function openProp(kind) {
    const bg = document.getElementById("prop-modal-bg");
    if (!bg) return;
    if (window.CorrAudio) CorrAudio.sfxOpenPanel();
    const vid = document.getElementById("vhs-video");
    if (vid && !vid.paused) vid.pause();

    if (kind === "periodic") {
      renderPeriodicModal("Fe");
    } else if (kind === "galvanic") {
      renderGalvanicModal();
    } else if (kind === "apple") {
      document.getElementById("prop-modal-title").textContent = "🍎 Organic Acids, Food-Grade 316L & Tinplate Polarity Reversal";
      document.getElementById("prop-modal-body").innerHTML = `
        <div class="pt-detail">
          <p style="margin-top:0;">An apple's juice sits around <b>pH 3.3–3.8</b> (malic & citric acids) — acidic enough to rapidly rust plain carbon steel!</p>
          <p><b>Two real corrosion tricks from food engineering:</b></p>
          <ul style="margin:6px 0;padding-left:18px;line-height:1.55;">
            <li><b>Food-Grade 316L Stainless:</b> Adding 2–3 wt% <b>Mo</b> stabilizes Cr₂O₃ against organic acids + salt brines so juice vats don't pit.</li>
            <li><b>Tinplate Cans (Polarity Reversal!):</b> In open air, tin (Sn) is nobler than steel — but inside a sealed, oxygen-free fruit can, organic acids complex Sn²⁺ ions and shift Sn's potential <em>more active</em> than Fe, so the microscopic tin layer sacrificially protects the steel can!</li>
          </ul>
        </div>`;
    } else if (kind === "flag") {
      document.getElementById("prop-modal-title").textContent = "🇺🇸 1986 Statue of Liberty Restoration — Classic Galvanic Failure";
      document.getElementById("prop-modal-body").innerHTML = `
        <div class="pt-detail">
          <p style="margin-top:0;">Gustave Eiffel's interior iron armature was originally insulated from the outer copper skin using shellac-impregnated asbestos.</p>
          <p>Over a century in salty New York Harbor air, moisture broke down that insulation, forming a massive <b>large-cathode (Cu) / small-anode (Fe) galvanic couple</b>. Expanding iron rust jacked rivets straight through the copper plates!</p>
          <p style="margin-bottom:0;color:#6ef7c7;"><b>Engineering Fix:</b> The 1986 centennial restoration replaced all 1,800 iron bars with passive <b>316L stainless steel</b> and duplex <b>Ferralium 255</b> isolated by PTFE (Teflon) pads.</p>
        </div>`;
    } else if (kind === "globe") {
      const h = HOTSPOTS[hotspotIdx % HOTSPOTS.length];
      document.getElementById("prop-modal-title").textContent = `🌍 Global Corrosion Hotspot (${(hotspotIdx % HOTSPOTS.length) + 1}/${HOTSPOTS.length})`;
      document.getElementById("prop-modal-body").innerHTML = `
        <div class="pt-detail">
          <div style="font-size:17px;font-weight:900;color:#ffd166;margin-bottom:4px;">${h.name}</div>
          <div style="font-family:'SF Mono',monospace;font-size:11.5px;color:#38d6ff;margin-bottom:8px;">Mechanism: ${h.chem}</div>
          <p style="margin:0 0 12px 0;">${h.note}</p>
          <button class="v-btn cyan" onclick="CorrVHSTV._clickGlobe()">🌍 SPIN GLOBE TO NEXT HOTSPOT</button>
        </div>`;
    }
    bg.classList.add("show");
  }

  function renderLabControls() {
    const bar = document.getElementById("vhs-lab-bar");
    if (!bar) return;
    bar.classList.toggle("show", mode === "lab");
    if (mode !== "lab") return;

    if (tape === "area") {
      bar.innerHTML = `
        <div style="flex:1;">
          <span>Drag Cathode/Anode Area Ratio (<b>A_c / A_a</b>): <strong style="color:#ffd166;">${L.areaRatio}:1 (+${Math.log10(L.areaRatio).toFixed(2)} decades!)</strong></span>
          <input type="range" min="1" max="100" step="1" value="${L.areaRatio}" style="width:100%;accent-color:#ffaa33;"
                 oninput="CorrVHSTV._labSet('areaRatio', +this.value)" />
        </div>
        <div style="max-width:255px;color:#7be6ff;font-size:10px;">
          log(I_c) = log(i_c) + log(${L.areaRatio}) → curve slides right by <b>+${Math.log10(L.areaRatio).toFixed(2)}</b> decades!
        </div>
      `;
    } else {
      bar.innerHTML = `
        <div style="display:flex;gap:7px;align-items:center;flex-wrap:wrap;">
          <span>Test Loop:</span>
          <button class="v-btn ${L.hystMode==='pos'?'active':''}" onclick="CorrVHSTV._labSet('hystMode','pos')">304L (Positive — Pits Grow!)</button>
          <button class="v-btn ${L.hystMode==='neg'?'active':''}" onclick="CorrVHSTV._labSet('hystMode','neg')">Alloy 625 (Negative — Self-Heals!)</button>
          <span style="color:#6ef7c7;font-size:10px;">${L.hystMode==='pos' ? 'Reverse scan RIGHT of forward → E_rp < E_corr!' : 'Reverse scan LEFT of forward → E_rp >> E_corr!'}</span>
        </div>
      `;
    }
  }

  function triggerTapeInsertAnimation(tapeId) {
    const cass = document.getElementById("vhs-cassette");
    const lbl = document.getElementById("vhs-cass-lbl");
    const info = TAPES[tapeId] || TAPES.area;
    if (lbl) lbl.textContent = `MSE 5951 · ${info.code}`;
    if (cass) {
      cass.classList.remove("inserting");
      void cass.offsetWidth;
      cass.classList.add("inserting");
    }
    if (window.CorrAudio) CorrAudio.sfxInstall();

    setTimeout(() => {
      if (!open) return;
      staticTimer = 0.55;
      if (window.CorrAudio) CorrAudio.sfxScan();
      const vid = document.getElementById("vhs-video");
      if (vid) {
        vid.src = info.mp4;
        vid.currentTime = 0;
        if (mode === "video") vid.play().catch(() => {});
      }
      const osd = document.getElementById("crt-osd");
      if (osd) osd.textContent = `▶ PLAY  SP  ${info.code}`;
      const np = document.getElementById("vhs-now-playing");
      if (np) np.textContent = `Playing ${info.code}: ${info.label} (${info.sub}) — or click classroom props to explore!`;
    }, 760);
  }

  function drawInteractiveLab() {
    const cv = document.getElementById("vhs-lab-cv");
    if (!cv || mode !== "lab") return;
    const ctx = cv.getContext("2d");
    const W = cv.width, H = cv.height;
    ctx.fillStyle = "#070d19"; ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = "rgba(56,214,255,0.08)";
    for (let x = 0; x < W; x += 38) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 38) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    if (tape === "area") {
      const shift = Math.log10(Math.max(1, L.areaRatio));
      ctx.fillStyle = "#ffd166"; ctx.font = "bold 20px Avenir Next, sans-serif"; ctx.textAlign = "left";
      ctx.fillText(`INTERACTIVE LAB: A_c / A_a = ${L.areaRatio}:1  (Δ log I = +${shift.toFixed(2)} dec)`, 24, 44);

      ctx.fillStyle = "#ee7733"; ctx.fillRect(34, 150, 44, 145);
      const cw = 44 + shift * 105;
      ctx.fillStyle = "#0077bb"; ctx.fillRect(104, 150, cw, 145);
      ctx.fillStyle = "#fff"; ctx.font = "bold 13px SF Mono, monospace"; ctx.textAlign = "center";
      ctx.fillText("Fe (1)", 56, 138);
      ctx.fillText(`Bronze (${L.areaRatio}×)`, 104 + cw / 2, 138);

      ctx.textAlign = "left"; ctx.fillStyle = "#2ee8a5"; ctx.font = "bold 16px SF Mono, monospace";
      ctx.fillText(`log(I_c) = log(i_c) + ${shift.toFixed(2)}`, 28, 345);
      ctx.fillStyle = "#ff7058";
      ctx.fillText(`Bolt Rate Boost: ~${Math.pow(10, shift * 0.533).toFixed(1)}×`, 28, 378);

      const gx = 395, gy = 78, gw = 335, gh = 285;
      ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx, gy + gh); ctx.lineTo(gx + gw, gy + gh); ctx.stroke();
      const ix = d => gx + ((d + 6) / 5) * gw;
      const ey = e => gy + ((0.4 - e) / 1.2) * gh;
      const anodicFn = x => -0.60 + 0.14 * (x + 5.5);
      const cathodicFn = (x, s) => -0.10 - 0.16 * ((x - s) + 5.5);

      ctx.fillStyle = "#cbd5e1"; ctx.font = "bold 12px SF Mono, monospace";
      ctx.textAlign = "right"; ctx.fillText("E (V)", gx - 6, gy + 10);
      ctx.textAlign = "center"; ctx.fillText("log₁₀(I [A])", gx + gw / 2, gy + gh + 26);

      ctx.strokeStyle = "#ee7733"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(ix(-5.7), ey(anodicFn(-5.7))); ctx.lineTo(ix(-1.2), ey(anodicFn(-1.2))); ctx.stroke();

      ctx.strokeStyle = "rgba(56,214,255,0.4)"; ctx.setLineDash([6, 6]); ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(ix(-5.7), ey(cathodicFn(-5.7, 0))); ctx.lineTo(ix(-2.7), ey(cathodicFn(-2.7, 0))); ctx.stroke();
      ctx.setLineDash([]);

      const xLo = Math.max(-5.7, -5.7 + shift), xHi = Math.min(-1.15, -2.7 + shift);
      ctx.strokeStyle = "#38d6ff"; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.moveTo(ix(xLo), ey(cathodicFn(xLo, shift))); ctx.lineTo(ix(xHi), ey(cathodicFn(xHi, shift))); ctx.stroke();

      const xc = -5.5 + (0.50 + 0.16 * shift) / 0.30;
      const yc = anodicFn(xc);
      ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(ix(xc), ey(yc), 9, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = "#ffd166"; ctx.font = "bold 13px SF Mono, monospace"; ctx.textAlign = "center";
      ctx.fillText(`E_couple = ${yc >= 0 ? "+" : ""}${yc.toFixed(2)}V`, ix(xc), ey(yc) + 24);
    } else {
      const pos = L.hystMode === "pos";
      ctx.fillStyle = pos ? "#ff4769" : "#2ee8a5";
      ctx.font = "bold 22px Avenir Next, sans-serif"; ctx.textAlign = "left";
      ctx.fillText(pos ? "POSITIVE HYSTERESIS: PITS KEEP GROWING!" : "NEGATIVE HYSTERESIS: SELF-HEALING PASSIVE FILM!", 26, 46);

      const gx = 78, gy = 78, gw = 615, gh = 290;
      ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx, gy + gh); ctx.lineTo(gx + gw, gy + gh); ctx.stroke();

      ctx.fillStyle = "#cbd5e1"; ctx.font = "bold 13px SF Mono, monospace";
      ctx.textAlign = "right"; ctx.fillText("E (V)", gx - 8, gy + 12);
      ctx.textAlign = "center"; ctx.fillText("log₁₀(i [A/cm²])", gx + gw / 2, gy + gh + 28);

      ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2.2; ctx.setLineDash([6, 5]);
      ctx.beginPath(); ctx.moveTo(gx, gy + 195); ctx.lineTo(gx + gw, gy + 195); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#ffd166"; ctx.font = "bold 15px SF Mono, monospace"; ctx.textAlign = "left";
      ctx.fillText("E_corr", gx + gw - 74, gy + 186);

      ctx.strokeStyle = "#38d6ff"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(gx + 130, gy + 195); ctx.lineTo(gx + 130, gy + 110); ctx.lineTo(gx + 465, gy + 45); ctx.stroke();

      ctx.strokeStyle = pos ? "#ff4769" : "#2ee8a5"; ctx.lineWidth = 5; ctx.setLineDash([10, 7]);
      ctx.beginPath();
      if (pos) { ctx.moveTo(gx + 465, gy + 45); ctx.quadraticCurveTo(gx + 430, gy + 220, gx + 130, gy + 245); }
      else     { ctx.moveTo(gx + 465, gy + 45); ctx.quadraticCurveTo(gx + 220, gy + 66, gx + 130, gy + 126); }
      ctx.stroke(); ctx.setLineDash([]);

      ctx.fillStyle = "#ee7733"; ctx.beginPath(); ctx.arc(gx + 130, gy + 110, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ee7733"; ctx.font = "bold 15px SF Mono, monospace"; ctx.textAlign = "right";
      ctx.fillText("E_pit", gx + 116, gy + 106);

      const erpY = pos ? gy + 245 : gy + 126;
      ctx.fillStyle = pos ? "#ff4769" : "#2ee8a5";
      ctx.beginPath(); ctx.arc(gx + 130, erpY, 9, 0, Math.PI * 2); ctx.fill();
      ctx.textAlign = "left";
      ctx.fillText(pos ? "E_rp < E_corr (PITS GROW!)" : "E_rp >> E_corr (SELF-HEALS!)", gx + 148, erpY + 5);
    }
  }

  function drawGlobeSpin() {
    const gcv = document.getElementById("globe-spin-cv");
    if (!gcv) return;
    const ctx = gcv.getContext("2d");
    const w = gcv.width, h = gcv.height, cx = w / 2, cy = h / 2, r = w * 0.46;
    ctx.clearRect(0, 0, w, h);
    if (Math.abs(globeVel) < 0.002) return;
    globeAngle += globeVel;
    globeVel *= 0.965;

    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
    ctx.strokeStyle = "rgba(255, 224, 130, 0.72)";
    ctx.lineWidth = 2;
    // Rotating latitude/longitude meridians!
    for (let i = 0; i < 6; i++) {
      const ph = (globeAngle + (i * Math.PI) / 3) % Math.PI;
      const rx = Math.abs(Math.cos(ph)) * r;
      ctx.beginPath(); ctx.ellipse(cx, cy, Math.max(2, rx), r, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy); ctx.stroke();
    ctx.restore();
  }

  function startRollTo(targetZ, delayMs = 0, durationMs = 2100) {
    depthFrom = depthZ;
    depthTarget = targetZ;
    rollStartMs = performance.now() + delayMs;
    rollDurMs = Math.max(200, durationMs);
  }

  function loop(nowMs) {
    if (!open) return;
    const now = typeof nowMs === "number" ? nowMs : performance.now();
    const dt = lastFrameMs ? Math.min(0.05, Math.max(0.004, (now - lastFrameMs) / 1000)) : 0.016;
    lastFrameMs = now;

    // 1. FRAME-RATE-INDEPENDENT ONE-POINT PERSPECTIVE BACK-TO-FRONT AISLE ROLL!
    const prevZ = depthZ;
    if (now >= rollStartMs) {
      const t = Math.min(1, (now - rollStartMs) / rollDurMs);
      // Smooth cubic ease-in-out so the heavy CRT cart accelerates gently & settles naturally!
      const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      depthZ = depthFrom + (depthTarget - depthFrom) * eased;
    }
    const dz = depthZ - prevZ;
    wheelAngle += dz * 980; // spinning caster wheels locked to true floor travel!

    const scale = 0.35 + 0.65 * depthZ;
    const bottomPct = 35.5 - 25.8 * depthZ;     // rolls down perspective floor tiles (back -> front!)
    const xVw = 4.2 * (1 - depthZ);             // aligns smoothly into dead-center aisle
    const speedMag = Math.abs(dz) / Math.max(0.008, dt);
    const tileBumpPx = speedMag > 0.04 ? Math.sin(depthZ * 42) * Math.min(2.4, speedMag * 3.0) : 0;
    const swayDeg = speedMag > 0.04 ? Math.sin(depthZ * 21) * Math.min(1.5, speedMag * 1.9) : 0;

    const cartEl = document.getElementById("rolling-cart");
    if (cartEl) {
      cartEl.style.bottom = `${bottomPct.toFixed(2)}%`;
      cartEl.style.transform = `translateX(calc(-50% + ${xVw.toFixed(2)}vw)) translateY(${tileBumpPx.toFixed(1)}px) scale(${scale.toFixed(3)}) rotate(${swayDeg.toFixed(2)}deg)`;
    }
    const wl = document.getElementById("wh-left"), wr = document.getElementById("wh-right");
    if (wl) wl.style.transform = `rotate(${wheelAngle.toFixed(1)}deg)`;
    if (wr) wr.style.transform = `rotate(${wheelAngle.toFixed(1)}deg)`;

    // 2. Floating golden afternoon dust motes
    const dcv = document.getElementById("dust-cv");
    if (dcv) {
      const dctx = dcv.getContext("2d");
      dctx.clearRect(0, 0, dcv.width, dcv.height);
      dustMotes.forEach(m => {
        m.x = (m.x + m.vx * dt * 3.1) % 100;
        m.y = (m.y + m.vy * dt * 2.2) % 100;
        dctx.fillStyle = `rgba(255, 240, 195, ${m.a})`;
        dctx.beginPath();
        dctx.arc(m.x / 100 * dcv.width, m.y / 100 * dcv.height, m.r, 0, Math.PI * 2);
        dctx.fill();
      });
    }

    // 3. Spinning world globe inertia overlay
    drawGlobeSpin();

    // 4. CRT Snow Static flicker on VHS tape insert
    const scv = document.getElementById("vhs-static-cv");
    if (scv) {
      if (staticTimer > 0) {
        staticTimer -= dt;
        scv.style.opacity = Math.min(1, staticTimer * 2.2).toFixed(2);
        const sctx = scv.getContext("2d");
        const img = sctx.createImageData(scv.width, scv.height);
        for (let i = 0; i < img.data.length; i += 4) {
          const v = Math.random() * 255;
          img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v; img.data[i + 3] = 235;
        }
        sctx.putImageData(img, 0, 0);
      } else {
        scv.style.opacity = "0";
      }
    }

    drawInteractiveLab();
    rafId = requestAnimationFrame(loop);
  }

  function openTV(initialTape = "area") {
    mount();
    syncPropLayerRect();
    tape = TAPES[initialTape] ? initialTape : "area";
    mode = "video";
    zoomed = false;
    cartParked = false;
    open = true;
    window.__CORR_MODAL_OPEN__ = true;

    // Start far back down the sunlit center aisle: 0.75s calm classroom reveal, THEN 2.1s perspective roll forward!
    depthZ = 0.0;
    lastFrameMs = performance.now();
    startRollTo(1.0, 750, 2100);

    document.getElementById("vhs-camera").classList.remove("zoomed");
    document.getElementById("btn-vhs-zoom").textContent = "⤢ ZOOM INTO TV";
    document.getElementById("btn-vhs-park").textContent = "↕ PARK CART BACK";
    document.getElementById("vhs-stage").classList.add("show");
    if (window.CorrAudio) CorrAudio.stopVoice();

    const vid = document.getElementById("vhs-video");
    if (vid) { vid.pause(); vid.removeAttribute("src"); vid.load(); }

    updateModeUI();
    updateTapeButtons();

    // Unhurried timing: 0.75s room reveal + 2.1s perspective aisle roll -> slide VHS tape in at 2.95s!
    if (insertTimer) clearTimeout(insertTimer);
    insertTimer = setTimeout(() => { if (open && !cartParked) triggerTapeInsertAnimation(tape); }, 2950);

    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function updateTapeButtons() {
    ["area", "hyst"].forEach(k => {
      const b = document.getElementById("vt-" + k);
      if (b) b.classList.toggle("active", k === tape);
    });
  }

  function updateModeUI() {
    const vid = document.getElementById("vhs-video");
    const lab = document.getElementById("vhs-lab-cv");
    const osd = document.getElementById("crt-osd");
    if (vid && lab) {
      vid.style.display = mode === "video" ? "block" : "none";
      lab.style.display = mode === "lab" ? "block" : "none";
      if (mode === "lab") vid.pause();
      else if (vid.src) vid.play().catch(() => {});
    }
    if (osd) osd.textContent = mode === "video" ? `▶ PLAY  SP  ${TAPES[tape].code}` : `🧪 LIVE LAB  ${TAPES[tape].code}`;
    document.getElementById("vm-video").className = `v-btn ${mode === "video" ? "teal" : ""}`;
    document.getElementById("vm-lab").className = `v-btn ${mode === "lab" ? "active" : ""}`;
    renderLabControls();
  }

  function close() {
    if (insertTimer) clearTimeout(insertTimer);
    const vid = document.getElementById("vhs-video");
    if (vid) vid.pause();
    zoomed = false;
    document.getElementById("vhs-camera").classList.remove("zoomed");
    document.getElementById("prop-modal-bg").classList.remove("show");
    // Roll cart smoothly back down the aisle before fading out
    startRollTo(0.0, 0, 580);
    if (window.CorrAudio) CorrAudio.sfxClosePanel();
    setTimeout(() => {
      open = false;
      window.__CORR_MODAL_OPEN__ = false;
      if (rafId) cancelAnimationFrame(rafId);
      const st = document.getElementById("vhs-stage");
      if (st) st.classList.remove("show");
    }, 620);
  }

  window.addEventListener("DOMContentLoaded", () => {
    const q = new URLSearchParams(window.location.search).get("vhs");
    if (q && TAPES[q]) setTimeout(() => openTV(q), 120);
  });

  return {
    open: openTV,
    close,
    insertTape(t) {
      tape = TAPES[t] ? t : "area";
      if (cartParked) { cartParked = false; startRollTo(1.0, 0, 1200); document.getElementById("btn-vhs-park").textContent = "↕ PARK CART BACK"; }
      updateTapeButtons();
      renderLabControls();
      triggerTapeInsertAnimation(tape);
    },
    setMode(m) {
      mode = m;
      if (window.CorrAudio) CorrAudio.sfxView();
      updateModeUI();
    },
    toggleZoom() {
      if (cartParked) { cartParked = false; startRollTo(1.0, 0, 1100); document.getElementById("btn-vhs-park").textContent = "↕ PARK CART BACK"; }
      zoomed = !zoomed;
      document.getElementById("vhs-camera").classList.toggle("zoomed", zoomed);
      document.getElementById("btn-vhs-zoom").textContent = zoomed ? "⤡ CLASSROOM VIEW" : "⤢ ZOOM INTO TV";
      if (window.CorrAudio) CorrAudio.sfxView();
    },
    togglePark() {
      cartParked = !cartParked;
      if (zoomed) { zoomed = false; document.getElementById("vhs-camera").classList.remove("zoomed"); document.getElementById("btn-vhs-zoom").textContent = "⤢ ZOOM INTO TV"; }
      startRollTo(cartParked ? 0.0 : 1.0, 0, 1400);
      document.getElementById("btn-vhs-park").textContent = cartParked ? "▶ ROLL CART FORWARD" : "↕ PARK CART BACK";
      if (window.CorrAudio) CorrAudio.sfxView();
    },
    _clickGlobe() {
      globeVel = 0.42; // vigorous physical spin!
      hotspotIdx++;
      if (window.CorrAudio) CorrAudio.sfxPick(hotspotIdx % 4);
      setTimeout(() => openProp("globe"), 480);
    },
    _openProp: openProp,
    _closeProp() {
      const bg = document.getElementById("prop-modal-bg");
      if (bg) bg.classList.remove("show");
      if (window.CorrAudio) CorrAudio.sfxClosePanel();
    },
    _selectEl(sym) {
      if (window.CorrAudio) CorrAudio.sfxPick(2);
      renderPeriodicModal(sym);
    },
    _setGalv(which, val) {
      if (which === "a") galvA = val; else galvB = val;
      if (window.CorrAudio) CorrAudio.sfxPick(1);
      renderGalvanicModal();
    },
    _labSet(k, v) {
      L[k] = v;
      renderLabControls();
    }
  };
})();
