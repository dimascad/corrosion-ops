// =============================================================================
// CORROSION OPS // Interactive Classroom & Floor-Locked Perspective AV Cart
// - AV cart sits INSIDE the pixel-locked 16:9 classroom coordinate frame so its
//   caster wheels stay glued to the linoleum floor tiles at every screen size
// - Real 3D rotating canvas World Globe (non-blocking info card so you watch it spin!)
// - Authentic mechanical VHS, CRT, caster-roll, and classroom foley audio (no sci-fi beeps)
// - High-contrast readable UI & proper HTML/Canvas subscripts everywhere (zero "_" leaks)
// =============================================================================

window.CorrVHSTV = (function () {
  const isSubdir = /\/(mission|bonus|fontana)[a-z0-9_]*\//i.test(window.location.pathname);
  const BASE = isSubdir ? ".." : ".";

  let mounted = false;
  let open = false;
  let mode = "video";       // "video" | "lab"
  let tape = "area";        // "area" | "hyst"
  let zoomed = false;
  let cartParked = false;
  let rafId = null;
  let dustMotes = [];

  // Perspective aisle depth: 0.0 (back on floor in front of chalkboard) -> 1.0 (front center)
  let depthZ = 0.0;
  let depthFrom = 0.0;
  let depthTarget = 1.0;
  let rollStartMs = 0;
  let rollDurMs = 2100;
  let rollSoundPlayed = false;
  let lastFrameMs = 0;
  let wheelAngle = 0;
  let staticTimer = 0;
  let insertTimer = null;

  // Spinning 3D Globe physics state
  let globeAngle = 0.4;
  let globeVel = 0.0;
  let hotspotIdx = -1;

  // Interactive Lab state
  const L = { areaRatio: 10, hystMode: "pos" };

  // Interactive Galvanic Couple state
  let galvA = "Carbon Steel";
  let galvB = "Al-Bronze";
  let sharpSpin = 0;       // crank sharpener remaining animation (sec)
  let sharpAngle = 0;      // crank handle angle
  let sharpCount = 0;
  let sharpShavings = [];
  let chalkColor = "#f8fafc";
  let chalkDrawing = false;
  let chalkLast = null;

  // Overhead Transparency Projector + Pull-Down Screen + Fontana's 8 Forms of Corrosion!
  let ovhOpen = false;
  let ovhZoom = false;
  let ovhDepth = 0.0;        // 0.0 (stowed off-stage right) -> 1.0 (rolled into aisle)
  let ovhSubMode = "sheet";  // "sheet" (interactive acetate) | "manim" (projected Manim MP4!)
  let ovhSheetIdx = 0;       // 0..8 (8 Forms of Corrosion + Stackable Pourbaix!)
  let ovhMarkerCol = "#1d4ed8"; // Vis-a-Vis wet-erase blue/red/green/black
  let ovhDrawing = false;
  let ovhLast = null;
  const ovhPb = { water: true, fe: true, al: false };

  // ── PIXEL-EXACT NATIVE 3/4 SEATED + HEAD-ONLY ZERO-DISTORTION GLANCE PATCHES + TIGHT SILHOUETTE HIT POLYGONS ──
  const NATIVE_SEAT_BOXES = {
    easley:   { z: 9, file: "easley_seated.webp",   glance: "easley_glance.webp",   left: 11.979, top: 41.667, width: 6.473,  height: 14.55,  tipX: 15.2, tipY: 40.5, hitPoly: "21.8,13.6 83.9,13.6 88.5,82.7 14.9,90.0 14.9,62.7" },
    pourbaix: { z: 4, file: "pourbaix_seated.webp", glance: "pourbaix_glance.webp", left: 23.14,  top: 42.593, width: 9.524,  height: 44.048, tipX: 27.2, tipY: 41.5, hitPoly: "8.6,3.6 46.1,3.6 43.0,18.6 71.1,30.6 82.0,46.2 83.6,94.3 38.3,94.3 35.2,46.2 5.5,27.0" },
    anthony:  { z: 6, file: "anthony_seated.webp",  glance: "anthony_glance.webp",  left: 14.286, top: 44.18,  width: 12.426, height: 49.868, tipX: 20.6, tipY: 43.0, hitPoly: "31.1,2.7 69.5,2.7 71.9,20.2 93.4,37.7 92.2,95.5 28.7,95.5 26.3,40.8 4.8,35.5 6.0,24.4 31.1,20.2" },
    franklin: { z: 8, file: "franklin_seated.webp", glance: "franklin_glance.webp", left: 0.0,    top: 47.487, width: 17.708, height: 52.513, tipX: 9.2,  tipY: 46.5, hitPoly: "31.1,2.3 68.9,2.3 73.9,24.4 91.6,39.0 90.8,98.5 12.6,98.5 13.4,40.6 20.2,24.9" },
    blodgett: { z: 9, file: "blodgett_seated.webp", glance: "blodgett_glance.webp", left: 81.473, top: 41.005, width: 6.324,  height: 17.063, tipX: 84.4, tipY: 39.8, hitPoly: "5.9,12.4 69.4,12.4 85.9,83.7 0,79.1 0,57.4" },
    sato:     { z: 4, file: "sato_seated.webp",     glance: "sato_glance.webp",     left: 67.262, top: 42.328, width: 9.449,  height: 44.577, tipX: 72.2, tipY: 41.2, hitPoly: "31.5,4.2 74.0,4.2 89.8,29.1 63.0,43.3 59.8,95.0 15.7,95.0 14.2,33.8" },
    fontana:  { z: 6, file: "fontana_seated.webp",  glance: "fontana_glance.webp",  left: 72.991, top: 44.312, width: 11.086, height: 50.529, tipX: 78.5, tipY: 43.2, hitPoly: "23.5,1.3 62.4,1.3 71.8,21.2 93.3,31.2 81.2,96.6 7.4,96.6 7.4,34.3 30.2,22.8" },
    hawkins:  { z: 8, file: "hawkins_seated.webp",  glance: "hawkins_glance.webp",  left: 82.068, top: 44.974, width: 17.932, height: 55.026, tipX: 90.2, tipY: 43.8, hitPoly: "30.3,2.9 63.5,2.9 85.1,30.8 92.5,98.6 7.1,98.6 5.4,41.3 27.0,25.0" }
  };

  // ── FULL 8-PERSON 2.5D MULTI-ANGLE CLASSROOM CAST ──
  // 4-Tier Depth-Sorted Real Wooden Chair Occlusion (z=4/5, 6/7, 8/9) + Strict Open-Aisle Zero-Float Physics!
  // Roles:
  //   • AV Cart Mini VHS Host: Anthony DiMascio
  //   • Green Chalkboard Live Derivations: Dr. Marcel Pourbaix, Dr. Norio Sato, Dr. Ursula Franklin
  //   • 3M Overhead Projector Lessons: Dr. Mars G. Fontana, Dr. Annie Easley, Dr. Katharine B. Blodgett, Dr. Walter L. Hawkins
  const CLASS_ACTORS = [
    {
      id: "anthony", name: "Anthony DiMascio", meta: "OSU MSE · Classroom Host",
      side: "left", seatZ: 6, clearX: 26.8,
      seatX: 18.7, seatB: 6.3, seatH: 42.8,
      floorRowB: 11.8, exitX: 35.0, aisleX: 35.0,
      actionSpot: { x: 35.2, b: 11.8 },
      presentSpot: { x: 35.2, b: 11.8 },
      actionKind: "avcart",
      hoverTip: "👋 Click Anthony — Roll Out Mini VHS Lecture!",
      sprites: {
        seated_back: "anthony_seated_back.png", seated_glance: "anthony_seated_glance.png",
        walk_away_1: "anthony_walk_away_1.png", walk_away_2: "anthony_walk_away_2.png",
        walk_toward_1: "anthony_walk_toward_1.png", walk_toward_2: "anthony_walk_toward_2.png",
        action: "anthony_present.png", present: "anthony_present.png"
      }
    },
    {
      id: "fontana", name: "Dr. Mars G. Fontana", meta: "OSU Fontana Center (1910–1988)",
      side: "right", seatZ: 6, clearX: 73.2,
      seatX: 81.3, seatB: 6.3, seatH: 42.8,
      floorRowB: 12.0, exitX: 65.0, aisleX: 64.5,
      actionSpot: { x: 71.8, b: 18.6 },
      presentSpot: { x: 72.4, b: 19.8 },
      actionKind: "projector", sheetIdx: 0,
      hoverTip: "👋 Click Dr. Fontana — Overhead Form 1 (Uniform)",
      sprites: {
        seated_back: "fontana_seated_back.png", seated_glance: "fontana_seated_glance.png",
        walk_away_1: "fontana_walk_away_1.png", walk_away_2: "fontana_walk_away_2.png",
        walk_toward_1: "fontana_walk_toward_1.png", walk_toward_2: "fontana_walk_toward_2.png",
        action: "fontana_projector_action.png", present: "fontana_present.png"
      }
    },
    {
      id: "pourbaix", name: "Dr. Marcel Pourbaix", meta: "Brussels · E–pH Diagrams (1904–1998)",
      side: "left", seatZ: 4, clearX: 30.8,
      seatX: 25.5, seatB: 15.6, seatH: 36.2,
      floorRowB: 19.2, exitX: 37.5, aisleX: 43.5,
      actionSpot: { x: 48.2, b: 34.8 },   // 100% open floor tiles in front of chalkboard!
      presentSpot: { x: 43.8, b: 34.0 },  // 4% PAST Teacher's Desk edge (39.8%) -> ZERO floating!
      actionKind: "chalkboard", boardTopic: "pourbaix", flipAction: false,
      hoverTip: "🖍 Click Dr. Pourbaix — Chalkboard E–pH Derivation!",
      sprites: {
        seated_back: "pourbaix_seated_back.png", seated_glance: "pourbaix_seated_glance.png",
        walk_away_1: "pourbaix_walk_away_1.png", walk_away_2: "pourbaix_walk_away_2.png",
        walk_toward_1: "pourbaix_walk_toward_1.png", walk_toward_2: "pourbaix_walk_toward_2.png",
        action: "pourbaix_board_action.png", present: "pourbaix_present.png"
      }
    },
    {
      id: "sato", name: "Dr. Norio Sato", meta: "Hokkaido Univ. · Passive Films (1927–2023)",
      side: "right", seatZ: 4, clearX: 69.2,
      seatX: 74.5, seatB: 15.6, seatH: 36.2,
      floorRowB: 19.2, exitX: 62.5, aisleX: 57.5,
      actionSpot: { x: 52.5, b: 34.8 },   // 100% open floor tiles in front of chalkboard!
      presentSpot: { x: 58.0, b: 34.0 },  // 5.5% CLEAR of right back desks -> ZERO floating!
      actionKind: "chalkboard", boardTopic: "sato", flipAction: false,
      hoverTip: "🖍 Click Dr. Sato — Chalkboard Flade & Pitting Curve!",
      sprites: {
        seated_back: "sato_seated_back.png", seated_glance: "sato_seated_glance.png",
        walk_away_1: "sato_walk_away_1.png", walk_away_2: "sato_walk_away_2.png",
        walk_toward_1: "sato_walk_toward_1.png", walk_toward_2: "sato_walk_toward_2.png",
        action: "sato_board_action.png", present: "sato_present.png"
      }
    },
    {
      id: "franklin", name: "Dr. Ursula Franklin", meta: "Univ. of Toronto · Metallurgist (1921–2016)",
      side: "left", seatZ: 8, clearX: 13.8,
      seatX: 6.75, seatB: -8.4, seatH: 51.5,
      floorRowB: 3.5, exitX: 35.0, aisleX: 43.5,
      actionSpot: { x: 48.2, b: 34.8 },   // 100% open floor tiles in front of chalkboard!
      presentSpot: { x: 43.8, b: 34.0 },  // 4% PAST Teacher's Desk edge -> ZERO floating!
      actionKind: "chalkboard", boardTopic: "franklin", flipAction: false,
      hoverTip: "🖍 Click Dr. Franklin — Chalkboard Grain-Boundary IGC!",
      sprites: {
        seated_back: "franklin_seated_back.png", seated_glance: "franklin_seated_glance.png",
        walk_away_1: "franklin_walk_away_1.png", walk_away_2: "franklin_walk_away_2.png",
        walk_toward_1: "franklin_walk_toward_1.png", walk_toward_2: "franklin_walk_toward_2.png",
        action: "franklin_board_action.png", present: "franklin_present.png"
      }
    },
    {
      id: "easley", name: "Dr. Annie Easley", meta: "NASA Glenn, Cleveland OH (1933–2011)",
      side: "left", seatZ: 4, clearX: 30.8,
      seatX: 7.1, seatB: 15.6, seatH: 36.2,
      floorRowB: 19.2, exitX: 37.5, aisleX: 55.0,
      actionSpot: { x: 71.8, b: 18.6 },
      presentSpot: { x: 72.4, b: 19.8 },
      actionKind: "projector", sheetIdx: 2,
      hoverTip: "📽 Click Dr. Easley — Overhead Form 3 (Crevice)",
      sprites: {
        seated_back: "easley_seated_back.png", seated_glance: "easley_seated_glance.png",
        walk_away_1: "easley_walk_away_1.png", walk_away_2: "easley_walk_away_2.png",
        walk_toward_1: "easley_walk_toward_1.png", walk_toward_2: "easley_walk_toward_2.png",
        action: "easley_projector_action.png", present: "easley_present.png"
      }
    },
    {
      id: "blodgett", name: "Dr. Katharine Burr Blodgett", meta: "GE Research · Thin Films (1898–1979)",
      side: "right", seatZ: 4, clearX: 69.2,
      seatX: 92.9, seatB: 15.6, seatH: 36.2,
      floorRowB: 19.2, exitX: 62.5, aisleX: 63.5,
      actionSpot: { x: 71.8, b: 18.6 },
      presentSpot: { x: 72.4, b: 19.8 },
      actionKind: "projector", sheetIdx: 6,
      hoverTip: "📽 Click Dr. Blodgett — Overhead Form 7 (Erosion-Corr)",
      sprites: {
        seated_back: "blodgett_seated_back.png", seated_glance: "blodgett_seated_glance.png",
        walk_away_1: "blodgett_walk_away_1.png", walk_away_2: "blodgett_walk_away_2.png",
        walk_toward_1: "blodgett_walk_toward_1.png", walk_toward_2: "blodgett_walk_toward_2.png",
        action: "blodgett_projector_action.png", present: "blodgett_present.png"
      }
    },
    {
      id: "hawkins", name: "Dr. Walter Lincoln Hawkins", meta: "Bell Labs · Degradation Protection (1911–1992)",
      side: "right", seatZ: 8, clearX: 86.2,
      seatX: 93.25, seatB: -8.4, seatH: 51.5,
      floorRowB: 3.5, exitX: 65.0, aisleX: 64.5,
      actionSpot: { x: 71.8, b: 18.6 },
      presentSpot: { x: 72.4, b: 19.8 },
      actionKind: "projector", sheetIdx: 7,
      hoverTip: "📽 Click Dr. Hawkins — Overhead Form 8 (SCC Triad)",
      sprites: {
        seated_back: "hawkins_seated_back.png", seated_glance: "hawkins_seated_glance.png",
        walk_away_1: "hawkins_walk_away_1.png", walk_away_2: "hawkins_walk_away_2.png",
        walk_toward_1: "hawkins_walk_toward_1.png", walk_toward_2: "hawkins_walk_toward_2.png",
        action: "hawkins_projector_action.png", present: "hawkins_present.png"
      }
    }
  ];
  // Exact 1-point perspective standing height calibrated to painted desks in classroom_90s_bg.jpg!
  function perspectiveHeight(bPct) {
    return 32.2 + (35.8 - bPct) * 0.74;
  }
  let actorsMounted = false;
  let activeSpeakerId = null;
  const actorState = {};
  const preloadedActors = new Set();

  // Darkened Projector Room + Left-Window Pull-Down Roller Shades state!
  let roomLightsOff = false;
  let roomDim = 0.0;        // 0.0 (bright sunlit classroom) -> 1.0 (cozy darkened projector twilight)
  let shadeDrop = 0.0;      // 0.0 (window shades rolled up) -> 1.0 (shades pulled down over left windows)
  let beamMotes = [];

  // Active Chalkboard Live-Writing Derivation state (Pourbaix / Sato / Franklin!)
  let boardAnim = { active: false, t: 0, dur: 2.5, topic: "pourbaix", variant: "fe", done: false };

  // Active 3-Step Interactive Vis-a-Vis Overhead Lesson state (Fontana, Easley, Blodgett, Hawkins!)
  const ACTIVE_OVH_IDS = new Set(["uniform", "crevice", "erosion", "scc"]);
  const OVH_QUIZ_ANSWERS = { uniform: "A", crevice: "B", erosion: "A", scc: "C" };
  let ovhLesson = {
    step: 1,                // 1 = Live Marker + Paper Reveal | 2 = Interactive Slider + Green Fix Acetate | 3 = On-Screen Concept Check
    stepTime: 0,
    sheetDropT: 1.0,        // 0 -> 1 acetate drop-and-straighten animation!
    revealY: 0.56,          // paper reveal mask y-fraction (0.56 -> 0.765 -> 1.15 off-sheet)
    icorr: 45,              // uA/cm^2 (Fontana Form 1)
    gapMm: 0.15,            // mm crevice gap (Easley Form 3)
    velMs: 3.4,             // m/s fluid velocity (Blodgett Form 7)
    kApplied: 34,           // MPa*sqrt(m) stress intensity (Hawkins Form 8)
    inhibitorOn: false,     // Generic "Drop Green Fix Acetate" toggle for active overhead sheet!
    inhibDropT: 1.0,        // 0 -> 1 green fix acetate drop animation!
    quizChoice: null        // null | 'A' | 'B' | 'C'
  };

  const OVH_SHEETS = [
    {
      id: "uniform", num: "FORM 1", short: "1. Uniform", title: "1. Uniform (General) Attack",
      speaker: "fontana", name: "Dr. Mars G. Fontana", meta: "OSU Fontana Corrosion Center (1910–1988)",
      quote: "Uniform corrosion accounts for the greatest tonnage of metal lost worldwide — yet it's the most predictable! Measure i<sub>corr</sub>, apply Faraday's Law, and protect with coatings, inhibitors, or cathodic protection.",
      eq: "Rate (mm/yr) = 0.00327 · (i(corr) · EW) / ρ"
    },
    {
      id: "galvanic", num: "FORM 2", short: "2. Galvanic", title: "2. Galvanic (Two-Metal) Corrosion",
      speaker: "anthony", name: "Anthony DiMascio", meta: "OSU MSE Classroom Host",
      quote: "Connect two dissimilar metals in an electrolyte and the more active metal becomes the anode! Watch the area ratio — a huge bronze cathode bolted to a tiny steel bolt drives catastrophic pinhole attack!",
      eq: "log₁₀(I) = log₁₀(i) + log₁₀(A)   (Break couple or coat cathode!)"
    },
    {
      id: "crevice", num: "FORM 3", short: "3. Crevice", title: "3. Crevice Corrosion (Occluded Cell)",
      speaker: "easley", name: "Dr. Annie Easley", meta: "NASA Glenn Research Center, Cleveland OH (1933–2011)",
      quote: "Under gaskets, lap joints, or tight washers, dissolved O₂ runs out fast. Metal dissolution pulls Cl⁻ inward and hydrolyzes water into HCl — turning the tight gap into a self-accelerating acid trap!",
      eq: "M⁺ + H₂O → MOH + H⁺  (pH drops < 2 inside stagnant gap!)"
    },
    {
      id: "pitting", num: "FORM 4", short: "4. Pitting", title: "4. Pitting Corrosion (Passivity Breakdown)",
      speaker: "sato", name: "Dr. Norio Sato", meta: "Hokkaido Univ. · Passive Oxide Pioneer (1927–2023)",
      quote: "Stainless steel and titanium rely on a nanometer-thin passive oxide film. Above the pitting potential E<sub>pit</sub>, chloride ions punch microscopic holes that perforate hulls with almost zero weight loss! Add Mo (316L / Alloy 625) to raise E<sub>pit</sub> and E<sub>rp</sub>.",
      eq: "Safe Window: E(corr) < E(rp) < E(pit)   (PREN = %Cr + 3.3%Mo)"
    },
    {
      id: "igc", num: "FORM 5", short: "5. Intergranular", title: "5. Intergranular Corrosion (IGC)",
      speaker: "franklin", name: "Dr. Ursula Franklin", meta: "Univ. of Toronto · Metallurgist (1921–2016)",
      quote: "Heat-treat stainless steel near 650 °C and chromium carbides (Cr₂₃C₆) precipitate right along grain boundaries — starving the adjacent zone of Cr! Or in AA2024 aircraft skin, Cu-depleted boundaries corrode unless protected by Alclad or L-grade low-carbon alloys.",
      eq: "Sensitization: Cr₂₃C₆ depletes grain boundary below 11% Cr → Use 304L / 316L!"
    },
    {
      id: "dealloy", num: "FORM 6", short: "6. Dealloying", title: "6. Selective Leaching (Dealloying)",
      speaker: "franklin", name: "Dr. Ursula Franklin", meta: "Univ. of Toronto · Metallurgist (1921–2016)",
      quote: "In yellow brass (Cu-30%Zn), active zinc dissolves out leaving behind a weak, porous red copper sponge (dezincification)! Similarly, gray cast iron suffers graphitic corrosion — keeping its shape while losing all strength.",
      eq: "Cu-Zn (Yellow Brass) → Zn²⁺(aq) + porous Cu sponge  (Fix: Red Brass / As-inhibited)"
    },
    {
      id: "erosion", num: "FORM 7", short: "7. Erosion-Corr", title: "7. Erosion-Corrosion & Film Stripping",
      speaker: "blodgett", name: "Dr. Katharine Burr Blodgett", meta: "GE Research · Thin-Film Monolayer Pioneer (1898–1979)",
      quote: "Protective oxide scales and adsorbed inhibitor monolayers only shield metal while intact! Push fluid velocity past v<sub>crit</sub> and turbulent shear tears the surface film away, carving horseshoe-shaped pits downstream.",
      eq: "v > v(crit) → Shear strips Cu₂O / inhibitor film!  (Fix: 90-10 Cu-Ni)"
    },
    {
      id: "scc", num: "FORM 8", short: "8. SCC", title: "8. Stress Corrosion Cracking (SCC)",
      speaker: "hawkins", name: "Dr. Walter Lincoln Hawkins", meta: "Bell Labs · Degradation Protection Pioneer (1911–1992)",
      quote: "SCC requires all three legs of the triad: tensile stress, a susceptible alloy, and a specific corrosive ion (like Cl⁻ on 7075-T6 or H₂S on high-strength steel). Remove ANY one leg — shot peen, over-age to T73, or stabilize barriers — to arrest fracture!",
      eq: "Cracking when K(I) > K(ISCC)  (Break triad: Stress / Alloy / Environment!)"
    },
    {
      id: "pourbaix", num: "STACKABLE", short: "⊞ Pourbaix Sheets", title: "Stackable Pourbaix (E–pH) Acetates",
      speaker: "pourbaix", name: "Dr. Marcel Pourbaix", meta: "Brussels · Creator of E–pH Diagrams (1904–1998)",
      quote: "Stack clear acetate sheets right on the overhead glass! Start with Water lines (a) and (b), lay Iron (Fe) on top, then add Aluminum (Al) — you'll see immediately why high pH passivates steel while dissolving amphoteric aluminum!",
      eq: "ΔG = −nFE   |   Water lines slope: −59 mV / pH"
    }
  ];

  // Authentic classroom mechanical foley audio (NO Star Trek sci-fi beeps in the classroom!)
  const FOLEY = {
    vhsLoad:     `${BASE}/assets/sfx/vhs_load.mp3`,
    crtOn:       `${BASE}/assets/sfx/crt_on.mp3`,
    cartRoll:    `${BASE}/assets/sfx/cart_roll.mp3`,
    globeSpin:   `${BASE}/assets/sfx/globe_spin.mp3`,
    tap:         `${BASE}/assets/sfx/prop_tap.mp3`,
    sharpener:   `${BASE}/assets/sfx/pencil_sharpener.mp3`,
    chalkWipe:   `${BASE}/assets/sfx/chalk_wipe.mp3`,
    screenPull:  `${BASE}/assets/sfx/screen_pulldown.mp3`,
    projOn:      `${BASE}/assets/sfx/projector_on.mp3`,
    lightSwitch: `${BASE}/assets/sfx/light_switch.mp3`,
    windowShade: `${BASE}/assets/sfx/window_shade.mp3`
  };
  function playFoley(key, vol = 0.55) {
    if (window.CorrAudio && !CorrAudio.isEnabled()) return;
    const src = FOLEY[key];
    if (!src) return;
    try {
      const a = new Audio(src);
      a.volume = vol;
      a.play().catch(() => {});
    } catch (_) {}
  }

  // Canvas helper for real typeset subscripts (e.g., E_couple, E_pit, E_rp, E_corr)
  function drawSubText(ctx, base, sub, rest, x, y, sizePx = 14, color = "#ffd166", align = "left") {
    ctx.save();
    ctx.fillStyle = color;
    ctx.textBaseline = "alphabetic";
    ctx.font = `bold ${sizePx}px "SF Mono", Menlo, monospace`;
    const wBase = ctx.measureText(base).width;
    ctx.font = `bold ${Math.round(sizePx * 0.72)}px "SF Mono", Menlo, monospace`;
    const wSub = ctx.measureText(sub).width;
    ctx.font = `bold ${sizePx}px "SF Mono", Menlo, monospace`;
    const wRest = rest ? ctx.measureText(rest).width : 0;
    const total = wBase + wSub + wRest;
    let sx = x;
    if (align === "center") sx = x - total / 2;
    else if (align === "right") sx = x - total;

    ctx.textAlign = "left";
    ctx.font = `bold ${sizePx}px "SF Mono", Menlo, monospace`;
    ctx.fillText(base, sx, y);
    ctx.font = `bold ${Math.round(sizePx * 0.72)}px "SF Mono", Menlo, monospace`;
    ctx.fillText(sub, sx + wBase + 0.5, y + Math.round(sizePx * 0.28));
    if (rest) {
      ctx.font = `bold ${sizePx}px "SF Mono", Menlo, monospace`;
      ctx.fillText(rest, sx + wBase + wSub + 1, y);
    }
    ctx.restore();
  }

  const TAPES = {
    area: {
      code: "TAPE 01", short: "1: Area Ratio",
      label: "Area Ratio & Logarithm Shift",
      subHtml: "log I = log i + log A",
      mp4: `${BASE}/assets/vhs_tape01_area_ratio.mp4?v=7`
    },
    hyst: {
      code: "TAPE 02", short: "2: Hysteresis",
      label: "CPP Hysteresis (+ vs −)",
      subHtml: "E<sub>pit</sub> vs E<sub>rp</sub> Repassivation",
      mp4: `${BASE}/assets/vhs_tape02_hysteresis.mp4?v=5`
    },
    pourbaix: {
      code: "TAPE 03", short: "3: Pourbaix",
      label: "Pourbaix Diagrams (E–pH) & Amphoteric Al",
      subHtml: "ΔG = −nFE · Lines (a) &amp; (b)",
      mp4: `${BASE}/assets/vhs_tape03_pourbaix.mp4?v=20261229m`
    },
    tafel: {
      code: "TAPE 04", short: "4: Tafel & LPR",
      label: "Mixed-Potential, Tafel & Stern–Geary LPR",
      subHtml: "i<sub>corr</sub> = B / R<sub>p</sub>",
      mp4: `${BASE}/assets/vhs_tape04_tafel_lpr.mp4?v=20261229m`
    },
    faraday: {
      code: "TAPE 05", short: "5: Faraday",
      label: "Faraday's Law: Current to mm/yr",
      subHtml: "m = (I·t·M) / (n·F)",
      mp4: `${BASE}/assets/vhs_tape05_faraday.mp4?v=20261229m`
    },
    passivity: {
      code: "TAPE 06", short: "6: Passivity",
      label: "Active-Passive Flade Nose & Cl⁻ Breakdown",
      subHtml: "E<sub>pp</sub> &lt; E &lt; E<sub>pit</sub>",
      mp4: `${BASE}/assets/vhs_tape06_passivity.mp4?v=20261229m`
    },
    cp_ir: {
      code: "TAPE 07", short: "7: CP & IR Drop",
      label: "Cathodic Protection (SACP/ICCP) & IR Drop",
      subHtml: "−0.85 V to −1.20 V CSE",
      mp4: `${BASE}/assets/vhs_tape07_cp_ir.mp4?v=20261229m`
    },
    scc_he: {
      code: "TAPE 08", short: "8: SCC & H₂",
      label: "Stress Corrosion Cracking & Hydrogen",
      subHtml: "K<sub>I</sub> vs K<sub>ISCC</sub>",
      mp4: `${BASE}/assets/vhs_tape08_scc_he.mp4?v=20261229m`
    },
    pbr: {
      code: "TAPE 09", short: "9: High-T PBR",
      label: "High-Temp Oxidation & Pilling–Bedworth",
      subHtml: "1 &lt; PBR &lt; 2 · x² = k<sub>p</sub>t",
      mp4: `${BASE}/assets/vhs_tape09_pbr_oxidation.mp4?v=20261229m`
    }
  };

  const HOTSPOTS = [
    { name: "Golden Gate Bridge, USA", chem: "Marine Salt Fog + Carbon Steel", note: "Constant Pacific chloride mist requires a 3-coat inorganic zinc-rich primer and acrylic topcoat (International Orange), plus year-round maintenance painters." },
    { name: "RMS Titanic, North Atlantic (3,800 m)", chem: "MIC · Halomonas titanicae", note: "Iron-oxidizing and sulfate-reducing bacteria form porous rusticles that slowly consume the wrought-iron hull plates on the seafloor." },
    { name: "Trans-Alaska Pipeline, USA", chem: "Sacrificial Zn + Impressed-Current CP", note: "800 miles of carbon steel pipe protected across frozen ground using zinc ribbon sacrificial anodes and continuous potential monitoring." },
    { name: "Statue of Liberty, New York Harbor", chem: "Galvanic Cu Skin / Iron Armature", note: "After a century of salty air broke down the original shellac-asbestos insulation, copper skin coupled to iron ribs accelerated rusting; restored in 1986 with 316L stainless and Ferralium 255." },
    { name: "Europa & Enceladus Subsurface Oceans", chem: "Radiolytic O<sub>2</sub> vs. pH 10.5 Carbonate", note: "Planetary oceans flip corrosion regimes: acidic H<sub>2</sub>S vents on Europa vs. alkaline carbonate brines on Enceladus that dissolve amphoteric aluminum." }
  ];

  // Simplified world landmass polygons (lon in deg, lat in deg) for real 3D globe rotation!
  const LAND_BLOBS = [
    // North America
    [[-130,52],[-105,60],[-78,52],[-80,30],[-97,22],[-115,30],[-124,42]],
    // South America
    [[-78,8],[-60,4],[-38,-8],[-44,-24],[-64,-46],[-74,-38],[-79,-6]],
    // Europe
    [[-9,38],[10,56],[34,60],[38,46],[18,40],[4,42]],
    // Africa
    [[-16,16],[10,34],[34,30],[44,10],[32,-26],[18,-34],[10,-4],[-10,6]],
    // Asia
    [[42,58],[95,66],[138,54],[122,26],[98,14],[74,10],[58,24],[44,40]],
    // Australia
    [[114,-22],[136,-14],[152,-26],[144,-38],[122,-34]]
  ];

  const ELEMENTS = [
    { sym: "Mg", z: 12, name: "Magnesium", ox: "0, +2", e0: "-2.37 V", role: "Active Sacrificial Anode", cat: "anode",
      note: "A very negative standard potential makes Mg effective for sacrificial anodes protecting steel water heaters and buried pipelines in freshwater or soil." },
    { sym: "Al", z: 13, name: "Aluminum", ox: "0, +3 (Al<sup>3+</sup> / AlO<sub>2</sub><sup>−</sup>)", e0: "-1.66 V", role: "Amphoteric Passive Metal", cat: "passive",
      note: "Protected by a thin Al<sub>2</sub>O<sub>3</sub> film between pH ~4 and ~8.5. Dissolves rapidly in both acid (Al<sup>3+</sup>) and alkali (AlO<sub>2</sub><sup>−</sup> aluminate)." },
    { sym: "Ti", z: 22, name: "Titanium", ox: "0, +2, +3, +4 (TiO<sub>2</sub>)", e0: "-1.63 V", role: "Self-Healing Passive Oxide", cat: "passive",
      note: "Despite an active thermodynamic E°, Ti grows an adherent TiO<sub>2</sub> barrier that resists seawater chlorides, H<sub>2</sub>S, and alkaline brines." },
    { sym: "Cr", z: 24, name: "Chromium", ox: "0, +2, +3 (Cr<sub>2</sub>O<sub>3</sub>), +6 (CrO<sub>4</sub><sup>2−</sup>)", e0: "-0.74 V", role: "Stainless Steel Passivator", cat: "passive",
      note: "At least 10.5 wt% Cr forms a 2–3 nm self-healing Cr<sub>2</sub>O<sub>3</sub> film. Polarizing too noble oxidizes Cr(III) to soluble Cr(VI) (transpassive breakdown)." },
    { sym: "Zn", z: 30, name: "Zinc", ox: "0, +2", e0: "-0.76 V", role: "Galvanizing & Marine Anode", cat: "anode",
      note: "Galvanized steel uses Zn as both barrier and sacrificial anode: at a scratch, Zn oxidizes preferentially to protect exposed iron." },
    { sym: "Fe", z: 26, name: "Iron", ox: "0, +2 (Fe<sup>2+</sup>), +3 (Fe<sup>3+</sup>)", e0: "-0.44 V", role: "Structural Steel Baseline", cat: "struct",
      note: "Hydrated rust (Fe<sub>2</sub>O<sub>3</sub>·nH<sub>2</sub>O) is porous and non-protective in neutral salt water, unlike dense Cr<sub>2</sub>O<sub>3</sub>. Passivates above pH ~9 in alkaline concrete." },
    { sym: "Ni", z: 28, name: "Nickel", ox: "0, +2", e0: "-0.25 V", role: "Austenite Stabilizer", cat: "noble",
      note: "Stabilizes FCC austenite in 304 and 316 stainless steel and lowers active dissolution rates in reducing acids; base metal of Alloy 625 and C-276." },
    { sym: "Mo", z: 42, name: "Molybdenum", ox: "0, +4, +6 (MoO<sub>4</sub><sup>2−</sup>)", e0: "-0.20 V", role: "Pitting Resistance (PREN)", cat: "passive",
      note: "Weighted 3.3× in PREN = %Cr + 3.3%Mo + 16%N. Molybdate species inside nascent pits suppress acidic Cl<sup>−</sup> attack and help pits repassivate." },
    { sym: "Sn", z: 50, name: "Tin", ox: "0, +2, +4", e0: "-0.14 V", role: "Tinplate Polarity Reversal", cat: "struct",
      note: "Nobler than iron in open air, but inside sealed anaerobic fruit cans organic acid complexes shift Sn more active than Fe so thin tin sacrificially protects the steel." },
    { sym: "H", z: 1, name: "Hydrogen", ox: "-1, 0 (H<sub>2</sub>), +1 (H<sup>+</sup>)", e0: "0.00 V (SHE)", role: "Reference Scale & Embrittler", cat: "env",
      note: "Defines 0.000 V on the Standard Hydrogen Electrode scale. Over-protection or H<sub>2</sub>S drives atomic H into high-strength steel, dropping K<sub>IH</sub>." },
    { sym: "Cu", z: 29, name: "Copper", ox: "0, +1 (Cu<sub>2</sub>O), +2 (Cu<sup>2+</sup>)", e0: "+0.34 V", role: "Marine & Antifouling Metal", cat: "noble",
      note: "Thermodynamically noble to H<sup>+</sup> reduction; protected in seawater by Cu<sub>2</sub>O until fluid shear exceeds its critical velocity (erosion-corrosion)." },
    { sym: "Ag", z: 47, name: "Silver", ox: "0, +1", e0: "+0.80 V", role: "Ag/AgCl Reference Electrode", cat: "noble",
      note: "Forms the standard Ag/AgCl reference electrode (+0.197 V vs. SHE in saturated KCl) used in field and lab potentiostats." },
    { sym: "Pt", z: 78, name: "Platinum", ox: "0, +2, +4", e0: "+1.18 V", role: "Inert Counter Electrode", cat: "noble",
      note: "Practically immune to dissolution with a high exchange current density i<sub>0</sub> for H<sub>2</sub>/O<sub>2</sub> kinetics—coupling Pt to steel accelerates steel corrosion." },
    { sym: "O", z: 8, name: "Oxygen", ox: "-2 (H<sub>2</sub>O / OH<sup>−</sup>), 0 (O<sub>2</sub>)", e0: "+1.23 V (pH 0)", role: "Cathodic Driver & Oxide Builder", cat: "env",
      note: "Drives O<sub>2</sub> + 2H<sub>2</sub>O + 4e<sup>−</sup> → 4OH<sup>−</sup> cathodic corrosion (often limited by diffusion current i<sub>L</sub>), yet also repairs passive oxide films." },
    { sym: "Cl", z: 17, name: "Chloride", ox: "-1 (Cl<sup>−</sup>), 0 (Cl<sub>2</sub>)", e0: "+1.36 V", role: "Passive-Film Breaker", cat: "env",
      note: "Small mobile Cl<sup>−</sup> ions migrate into pits and crevices to balance Fe<sup>2+</sup>/Cr<sup>3+</sup> charge, hydrolyzing water to pH < 2 and sustaining autocatalytic pitting." },
    { sym: "Au", z: 79, name: "Gold", ox: "0, +1, +3", e0: "+1.50 V", role: "Thermodynamically Immune", cat: "noble",
      note: "Sits above the O<sub>2</sub>/H<sub>2</sub>O stability line across the full water window—immune to aqueous oxidation without strong complexing ligands." }
  ];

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
    { name: "Titanium Gr-12",   swV: +0.06, emfV: -1.63, note: "Passive TiO₂ shifts seawater rank far noble" },
    { name: "Graphite / Pt",    swV: +0.25, emfV: +1.18, note: "Very noble cathode — severe galvanic risk" }
  ];

  for (let i = 0; i < 34; i++) {
    dustMotes.push({
      x: Math.random() * 100, y: Math.random() * 100,
      r: 1 + Math.random() * 2.1, vx: 0.32 + Math.random() * 0.55, vy: 0.14 + Math.random() * 0.28,
      a: 0.16 + Math.random() * 0.38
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
        transition: opacity 0.34s ease;
        overflow: hidden;
        font-family: "Avenir Next", -apple-system, BlinkMacSystemFont, sans-serif;
      }
      .vhs-stage.show { opacity: 1; pointer-events: auto; }
      .vhs-stage sub, .vhs-stage sup { font-size: 0.72em; line-height: 0; }

      .vhs-camera {
        position: absolute; inset: 0;
        transform-origin: 50% 28%;
        transition: transform 0.68s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .vhs-camera.zoomed {
        transform: scale(2.15) translateY(6.5%);
      }
      .vhs-camera.zoomed-ovh {
        transform-origin: 50% 39.7%;
        transform: translateY(3.2%) scale(2.34);
      }
      /* FULL-SCREEN UNOBSTRUCTED PROJECTOR VIEW WHEN ZOOMED IN! */
      .vhs-stage.ovh-zoom-active .vhs-badge,
      .vhs-stage.ovh-zoom-active .inroom-speech,
      .vhs-stage.ovh-zoom-active #ovh-cart,
      .vhs-stage.ovh-zoom-active #class-cast-layer,
      .vhs-stage.ovh-zoom-active .ovh-beam-svg,
      .vhs-stage.ovh-zoom-active #btn-vhs-park,
      .vhs-stage.ovh-zoom-active #btn-room-lights,
      .vhs-stage.ovh-zoom-active .vhs-hud-top a {
        opacity: 0 !important;
        pointer-events: none !important;
      }
      .vhs-stage.ovh-zoom-active .vhs-dock {
        padding: 6px 12px;
        gap: 4px;
        bottom: 6px;
        width: min(860px, 94vw);
        background: rgba(10, 16, 30, 0.88);
      }
      .vhs-stage.ovh-zoom-active .vhs-dock > .vhs-dock-row {
        display: none !important;
      }
      .vhs-stage.ovh-zoom-active .vhs-ovh-bar {
        padding-top: 0;
        border-top: none;
        gap: 5px;
      }
      .vhs-stage.ovh-zoom-active .ovh-sheet-row.ovh-sheets-tabs {
        display: none;
      }

      /* ── SPRING-LOADED PULL-DOWN PROJECTION SCREEN (ON FRONT WALL — BEHIND AISLE CARTS!) ── */
      .ovh-screen-housing {
        position: absolute; left: 31.2%; top: 20.6%; width: 37.6%; height: 2.1%;
        background: linear-gradient(180deg, #d8d3c8 0%, #9b9589 55%, #6e695f 100%);
        border: 1.5px solid #3f3b34; border-radius: 5px;
        z-index: 4; pointer-events: auto; cursor: pointer;
        box-shadow: 0 3px 8px rgba(0,0,0,0.45);
      }
      .ovh-screen-drop {
        position: absolute; left: 32.0%; top: 22.3%; width: 36.0%; height: 0%;
        background:
          radial-gradient(ellipse at 50% 48%, #fffef8 0%, #f6f2e2 68%, #ded7c0 100%);
        border-left: 3px solid #2b2a27; border-right: 3px solid #2b2a27; border-bottom: 5px solid #444038;
        box-shadow: 0 12px 28px rgba(0,0,0,0.52), inset 0 0 28px rgba(255, 224, 150, 0.25);
        z-index: 4; overflow: hidden; pointer-events: none;
        transition: height 0.72s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .ovh-screen-drop.down { height: 34.8%; pointer-events: auto; }
      .ovh-screen-ring {
        position: absolute; left: 50%; bottom: -11px; transform: translateX(-50%);
        width: 14px; height: 14px; border-radius: 50%;
        border: 2.5px solid #d4af37; background: transparent; pointer-events: none;
      }
      .ovh-proj-frame {
        position: absolute; inset: 3.5% 3.2% 4.5% 3.2%;
        background: radial-gradient(circle at 50% 50%, rgba(255,254,244,0.98) 0%, rgba(248,243,224,0.96) 72%, rgba(226,217,188,0.94) 100%);
        box-shadow: inset 0 0 24px rgba(180, 145, 70, 0.28), 0 0 18px rgba(255, 245, 200, 0.75);
        border: 1px solid rgba(120, 105, 75, 0.25);
        overflow: hidden;
        opacity: 0; transition: opacity 0.45s ease 0.35s;
      }
      .ovh-screen-drop.down .ovh-proj-frame { opacity: 1; }
      #ovh-sheet-cv, #ovh-draw-cv {
        position: absolute; inset: 0; width: 100%; height: 100%;
      }
      #ovh-draw-cv { cursor: crosshair; touch-action: none; z-index: 3; }
      #ovh-manim-video {
        position: absolute; inset: 0; width: 100%; height: 100%;
        object-fit: contain; display: none; z-index: 2;
        background: #fbf8ee;
        mix-blend-mode: multiply;
      }
      .ovh-fresnel-vignette {
        position: absolute; inset: 0; pointer-events: none; z-index: 4;
        background:
          radial-gradient(circle at 50% 50%, rgba(255,255,235,0.08) 0%, transparent 56%, rgba(120,95,45,0.18) 100%);
      }

      /* ROLLING 3M OVERHEAD PROJECTOR CART + VOLUMETRIC HALOGEN LIGHT BEAM */
      .ovh-beam-svg {
        position: absolute; inset: 0; width: 100%; height: 100%;
        z-index: 8; pointer-events: none;
        opacity: 0; transition: opacity 0.45s ease 0.4s;
      }
      .ovh-beam-svg.on { opacity: 1; }
      .ovh-cart {
        position: absolute;
        left: 50%;
        bottom: 35.8%;
        height: 44%;
        aspect-ratio: 389 / 720;
        z-index: 11;
        pointer-events: none;
        transform-origin: 50% 100%;
        opacity: 0;
        cursor: pointer;
      }
      .ovh-cart img {
        position: relative; z-index: 2; width: 100%; height: 100%; object-fit: contain;
        filter: drop-shadow(0 8px 14px rgba(15, 10, 4, 0.45));
        user-select: none; pointer-events: none;
      }

      /* ── PIXEL-EXACT WOODEN CHAIR & DESK FOREGROUND OCCLUSION MASKS + WINDOW SHADES + ROOM LIGHTING ── */
      #window-shades-cv {
        position: absolute; inset: 0; width: 100%; height: 100%;
        z-index: 2; pointer-events: none;
      }
      .chair-fg-mask {
        position: absolute;
        z-index: 7; pointer-events: none; user-select: none;
      }
      /* Smooth Classroom Load-Hiding Curtain (prevents black/gray flash on iOS & desktop — never blocks clicks!) */
      .classroom-load-curtain {
        position: fixed; inset: 0; z-index: 95;
        display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 14px;
        background: radial-gradient(circle at 50% 42%, #1d352a 0%, #0b1614 78%);
        color: #f8fafc; pointer-events: none; padding: 24px; text-align: center;
        transition: opacity 0.30s cubic-bezier(.22,.61,.36,1), visibility 0.30s ease;
      }
      .classroom-load-curtain.ready { opacity: 0; visibility: hidden; pointer-events: none; }
      .clc-title { font-family: Georgia, serif; font-size: clamp(20px, 3vw, 28px); font-weight: 700; color: #fde68a; letter-spacing: 0.04em; }
      .clc-sub { font-size: 13px; color: #cbd5e1; letter-spacing: 0.06em; }
      .clc-bar { width: min(260px, 68vw); height: 6px; border-radius: 99px; background: rgba(255,255,255,0.14); overflow: hidden; }
      .clc-fill { height: 100%; width: 14%; border-radius: 99px; background: linear-gradient(90deg, #38d6ff, #ffd166, #2ee8a5); transition: width 0.22s ease; }
      #room-light-cv {
        position: absolute; inset: 0; width: 100%; height: 100%;
        z-index: 15; pointer-events: none;
      }

      /* ── NATIVE 3/4 SEATED + HEAD-ONLY GLANCE PATCHES (TIGHT SILHOUETTE SVG HIT-TARGETS, ZERO MUDDY HALO!) ── */
      .native-seat {
        position: absolute; pointer-events: none; user-select: none;
        transition: opacity 0.20s ease, filter 0.16s ease;
      }
      .native-seat img {
        position: absolute; inset: 0; display: block; width: 100%; height: 100%;
        pointer-events: none; transition: opacity 0.12s ease;
      }
      .native-seat img.seat-glance { opacity: 0; }
      .native-seat.glance-loaded.glancing img.seat-glance { opacity: 1; }
      .native-seat.glance-loaded.glancing img.seat-back { opacity: 0; }
      .native-seat.glancing {
        filter: brightness(1.06) contrast(1.03);
      }
      .native-seat .seat-hit-svg {
        position: absolute; inset: 0; width: 100%; height: 100%;
        pointer-events: none; overflow: visible; z-index: 3;
      }
      .native-seat .seat-hit-poly {
        fill: transparent; pointer-events: all; cursor: pointer;
      }
      .native-seat.vacated,
      .native-seat.vacated .seat-hit-poly {
        opacity: 0; pointer-events: none;
      }
      /* Dedicated top-level floating scientist name tooltip (NEVER clipped by any seat box!) */
      .classroom-seat-tooltip {
        position: absolute; z-index: 42; pointer-events: none;
        transform: translate(-50%, -100%);
        background: rgba(11, 18, 34, 0.96); color: #ffd166;
        border: 1.5px solid #ffaa33; border-radius: 99px;
        padding: 5px 13px; font-size: 11.5px; font-weight: 800; white-space: nowrap;
        box-shadow: 0 6px 20px rgba(0,0,0,0.65);
        opacity: 0; transition: opacity 0.14s ease;
      }
      .classroom-seat-tooltip.show { opacity: 1; }
      .classroom-seat-tooltip.align-left { transform: translate(0, -100%); }
      .classroom-seat-tooltip.align-right { transform: translate(-100%, -100%); }

      /* ── LIVING 2.5D MULTI-ANGLE CLASSROOM CHARACTERS (WALK -> ACTION -> PRESENT IN OPEN AISLE!) ── */
      .class-actor {
        position: absolute;
        transform-origin: 50% 100%;
        pointer-events: auto;
        cursor: pointer;
        user-select: none;
        will-change: left, bottom, transform;
        transition: filter 0.18s, opacity 0.20s ease;
      }
      .class-actor.is-seated { opacity: 0; pointer-events: none; }
      .class-actor:hover { filter: drop-shadow(0 0 11px rgba(255, 214, 102, 0.96)); }
      .class-actor img {
        display: block; height: 100%; width: auto;
        filter: drop-shadow(0 4px 7px rgba(20, 12, 5, 0.36));
        transition: transform 0.16s ease;
      }
      .class-actor .actor-shadow {
        position: absolute; left: 50%; bottom: -2px; transform: translateX(-50%);
        width: 78%; height: 13px; border-radius: 50%;
        background: radial-gradient(ellipse at center, rgba(18, 11, 4, 0.62) 0%, rgba(18, 11, 4, 0) 74%);
        pointer-events: none; transition: opacity 0.22s;
      }
      .class-actor.is-seated .actor-shadow { opacity: 0; }
      .class-actor .actor-tag {
        position: absolute; left: 50%; top: -22px; transform: translateX(-50%);
        background: rgba(11, 18, 34, 0.94); color: #ffd166;
        border: 1.5px solid #ffaa33; border-radius: 99px;
        padding: 3px 10px; font-size: 10.5px; font-weight: 800; white-space: nowrap;
        opacity: 0; pointer-events: none; transition: opacity 0.16s, transform 0.16s;
        box-shadow: 0 4px 14px rgba(0,0,0,0.6);
      }
      .class-actor:hover .actor-tag, .class-actor.is-presenting .actor-tag, .class-actor.is-acting .actor-tag { opacity: 1; }
      .class-actor.edge-left .actor-tag { left: 2px; transform: none; }
      .class-actor.edge-right .actor-tag { left: auto; right: 2px; transform: none; }
      .sp-actions {
        display: flex; gap: 5px; flex-wrap: wrap; margin-top: 7px; padding-top: 6px;
        border-top: 1px solid rgba(43, 36, 28, 0.18);
      }
      .sp-btn {
        background: #1e3a8a; color: #fff; border: 1.5px solid #172554;
        border-radius: 99px; padding: 3px 9px; font-size: 10px; font-weight: 800;
        cursor: pointer; transition: transform 0.12s, background 0.12s;
      }
      .sp-btn:hover { background: #2563eb; transform: translateY(-1px); }
      .sp-btn.gold { background: #d97706; border-color: #92400e; color: #fff; }
      .sp-btn.green { background: #15803d; border-color: #14532d; color: #fff; }
      .sp-btn.ghost { background: #f5edd6; color: #2b241c; border-color: #78716c; }

      /* IN-ROOM COMIC SPEECH BUBBLE FLOATING RIGHT OVER THE FRONT SPEAKER! */
      .inroom-speech {
        position: absolute; left: 8.5%; top: 14.5%; width: 24.5%;
        background: linear-gradient(180deg, #fffdf5 0%, #f5edd6 100%);
        border: 2.5px solid #2b241c; border-radius: 16px;
        padding: 9px 12px; color: #1c1917;
        box-shadow: 0 12px 28px rgba(15, 10, 4, 0.45);
        z-index: 18; pointer-events: none; visibility: hidden;
        opacity: 0; transform: translateY(8px) scale(0.95);
        transition: opacity 0.28s ease, transform 0.28s ease, visibility 0.28s ease;
      }
      .inroom-speech.show { opacity: 1; visibility: visible; pointer-events: auto; transform: translateY(0) scale(1); }
      .inroom-speech::after {
        content: ""; position: absolute; right: 12%; bottom: -13px;
        border-width: 13px 10px 0 10px; border-style: solid;
        border-color: #2b241c transparent transparent transparent;
      }
      .inroom-speech::before {
        content: ""; position: absolute; right: calc(12% + 2px); bottom: -9px; z-index: 1;
        border-width: 10px 8px 0 8px; border-style: solid;
        border-color: #f5edd6 transparent transparent transparent;
      }
      .sp-who { font-size: 11.5px; font-weight: 900; color: #1e3a8a; letter-spacing: 0.02em; }
      .sp-era { font-size: 9.5px; font-weight: 700; color: #9a3412; margin-bottom: 4px; }
      .sp-txt { font-size: 11.6px; line-height: 1.38; color: #1c1917; }
      .sp-txt b { color: #991b1b; }
      .sp-x { position: absolute; top: 5px; right: 8px; background: none; border: none; font-size: 14px; font-weight: 900; color: #78716c; cursor: pointer; }
      .sp-x:hover { color: #1c1917; }
      .vhs-ovh-bar {
        display: none; flex-direction: column; gap: 7px;
        padding-top: 8px; border-top: 1px solid rgba(255,209,102,0.35);
      }
      .vhs-ovh-bar.show { display: flex; }
      .ovh-sheet-row { display: flex; gap: 5px; flex-wrap: wrap; align-items: center; }
      .ovh-chip {
        background: #14233f; border: 1.5px solid rgba(56,214,255,0.4); color: #dbeafe;
        font-family: "Avenir Next", sans-serif; font-size: 11px; font-weight: 800;
        padding: 4px 9px; border-radius: 99px; cursor: pointer;
      }
      .ovh-chip.active { background: linear-gradient(135deg, #ffd166, #ff9f43); border-color: #fff3c4; color: #1a1004; }
      @media (max-width: 980px) {
        .inroom-speech { width: 46%; font-size: 10px; }
      }

      .classroom-bg {
        position: absolute; inset: 0;
        width: 100%; height: 100%; object-fit: cover;
        filter: saturate(1.04) contrast(1.01);
        user-select: none;
      }
      #dust-cv {
        position: absolute; inset: 0; width: 100%; height: 100%;
        pointer-events: none; z-index: 2;
      }

      /* PIXEL-LOCKED 16:9 CLASSROOM FRAME — BOTH PROPS & FLOOR-LOCKED CART LIVE HERE! */
      .prop-layer {
        position: absolute; z-index: 4; pointer-events: none;
      }
      .c-hotspot {
        position: absolute; pointer-events: auto; cursor: pointer;
        border-radius: 10px;
        border: 2px solid rgba(255, 214, 102, 0.0);
        background: rgba(255, 214, 102, 0.0);
        transition: border-color 0.2s, background 0.2s, box-shadow 0.2s;
      }
      .c-hotspot:hover {
        border-color: rgba(255, 214, 102, 0.92);
        background: rgba(255, 214, 102, 0.14);
        box-shadow: 0 0 22px rgba(255, 209, 102, 0.55);
      }
      .c-hotspot .c-tip {
        position: absolute; left: 50%; bottom: calc(100% + 7px);
        transform: translateX(-50%) translateY(4px);
        background: rgba(11, 18, 34, 0.96); color: #ffd166;
        border: 1.5px solid #ffaa33; border-radius: 99px;
        padding: 5px 12px; font-family: "Avenir Next", sans-serif;
        font-size: 12.5px; font-weight: 800; white-space: nowrap;
        opacity: 0; pointer-events: none; transition: opacity 0.16s, transform 0.16s;
        box-shadow: 0 8px 20px rgba(0,0,0,0.65);
      }
      .c-hotspot:hover .c-tip { opacity: 1; transform: translateX(-50%) translateY(0); }

      .prop-ping {
        position: absolute; top: 8%; right: 8%; width: 10px; height: 10px;
        border-radius: 50%; background: #ffd166;
        box-shadow: 0 0 0 0 rgba(255, 209, 102, 0.85);
        animation: propPulse 2.4s infinite;
        pointer-events: none;
      }
      @keyframes propPulse {
        0%   { box-shadow: 0 0 0 0 rgba(255, 209, 102, 0.8); }
        70%  { box-shadow: 0 0 0 10px rgba(255, 209, 102, 0); }
        100% { box-shadow: 0 0 0 0 rgba(255, 209, 102, 0); }
      }

      /* REAL 3D SPINNING GLOBE CANVAS SITTING RIGHT IN THE PAINTED BRASS CRADLE */
      #globe-spin-cv {
        position: absolute; left: 7%; top: 4%; width: 84%; height: 74%;
        border-radius: 50%; pointer-events: none;
        box-shadow: inset -4px -5px 10px rgba(15, 35, 45, 0.55), 0 0 6px rgba(0,0,0,0.3);
      }

      /* LIVE REAL-TIME SCHOOLHOUSE WALL CLOCK (EXACT USER LOCAL TIMEZONE!) */
      #wall-clock-cv {
        position: absolute; inset: 0; width: 100%; height: 100%;
        border-radius: 50%; pointer-events: none;
        box-shadow: 0 2px 6px rgba(0,0,0,0.38);
      }
      #intl-banner-cv, #sharpener-cv, #board-live-cv {
        position: absolute; inset: 0; width: 100%; height: 100%;
      }
      #intl-banner-cv, #sharpener-cv { pointer-events: none; }
      #board-live-cv { pointer-events: auto; cursor: crosshair; touch-action: none; }
      .vhs-chalk-bar {
        display: none; align-items: center; justify-content: space-between; gap: 10px; flex-wrap: wrap;
        padding-top: 8px; border-top: 1px solid rgba(255,209,102,0.35);
        font-size: 12px; color: #f8fafc;
      }
      .vhs-chalk-bar.show { display: flex; }
      .chalk-board-wrap {
        background: #234734;
        border: 8px solid #7c5230;
        border-radius: 10px;
        box-shadow: inset 0 0 36px rgba(0,0,0,0.45), 0 12px 30px rgba(0,0,0,0.6);
        overflow: hidden;
        position: relative;
      }
      #chalk-cv {
        width: 100%; height: 390px; display: block; cursor: crosshair; touch-action: none;
      }
      .chalk-swatch {
        width: 28px; height: 28px; border-radius: 50%; cursor: pointer;
        border: 2.5px solid rgba(255,255,255,0.4); transition: transform 0.12s;
      }
      .chalk-swatch.active { border-color: #ffd166; transform: scale(1.18); box-shadow: 0 0 10px #ffd166; }

      /* FLOOR-LOCKED PERSPECTIVE ROLLING CART INSIDE 16:9 PROP LAYER!
         transform-origin: 50% 100% anchors the bottom of the caster wheels directly to the floor! */
      .rolling-cart {
        position: absolute;
        left: 50%;
        bottom: 35.6%;
        height: 76%;
        aspect-ratio: 532 / 864;
        z-index: 12;
        pointer-events: none;
        will-change: transform, bottom, left, opacity;
        transform-origin: 50% 100%;
        transition: left 0.65s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.4s ease;
      }
      .cart-push-zone {
        position: absolute;
        left: 15%; top: 34%; width: 70%; height: 64%;
        z-index: 8; cursor: pointer; pointer-events: auto;
        border-radius: 10px;
      }
      .cart-push-zone .cart-push-tip {
        position: absolute; left: 50%; top: 14%; transform: translateX(-50%);
        background: rgba(11, 18, 34, 0.94); color: #ffd166;
        border: 1.5px solid #ffaa33; border-radius: 99px;
        padding: 4px 11px; font-size: 11px; font-weight: 800; white-space: nowrap;
        opacity: 0; pointer-events: none; transition: opacity 0.16s;
        box-shadow: 0 6px 16px rgba(0,0,0,0.6);
      }
      .cart-push-zone:hover .cart-push-tip { opacity: 1; }
      .rolling-cart.ovh-stowed {
        left: -18% !important;
        opacity: 0;
        pointer-events: none;
      }
      .cart-floor-shadow {
        position: absolute;
        bottom: -2.0%; left: 3%; width: 94%; height: 5.5%;
        background: radial-gradient(ellipse at 50% 50%, rgba(24, 15, 6, 0.65) 0%, rgba(24, 15, 6, 0) 74%);
        z-index: 0; pointer-events: none;
      }

      .crt-window {
        position: absolute;
        left: 20.6%; top: 3.0%; width: 58.8%; height: 27.8%;
        background: #070d19;
        border-radius: 9% / 14%;
        overflow: hidden;
        z-index: 2;
        pointer-events: auto;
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
          radial-gradient(ellipse at 28% 22%, rgba(255,255,255,0.11), transparent 52%),
          repeating-linear-gradient(0deg, rgba(0,0,0,0.08) 0px, rgba(0,0,0,0.08) 1px, transparent 1px, transparent 3px);
        box-shadow: inset 0 0 18px rgba(0,0,0,0.7);
      }
      .crt-osd {
        position: absolute; top: 6%; left: 6%; z-index: 6;
        font-family: "SF Mono", "Courier New", monospace;
        font-size: clamp(9px, 1.15vh, 12px); font-weight: 900;
        color: #4ade80; text-shadow: 0 0 6px rgba(74,222,128,0.85);
        pointer-events: none;
      }

      .cart-art {
        position: relative; width: 100%; height: 100%;
        display: block; z-index: 6; pointer-events: none;
        filter: drop-shadow(0 12px 18px rgba(20, 12, 5, 0.38));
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
        animation: vhsInsertAnim 1.15s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }

      /* FLOATING TOP & BOTTOM CONTROLS — READABLE & CLEAN */
      .vhs-hud-top {
        position: fixed; top: 14px; left: 16px; right: 16px; z-index: 20;
        display: flex; justify-content: space-between; align-items: flex-start; gap: 10px;
        flex-wrap: nowrap; box-sizing: border-box;
        pointer-events: none;
      }
      .vhs-hud-top > * { pointer-events: auto; box-sizing: border-box; }
      .vhs-badge {
        background: rgba(15, 22, 38, 0.92);
        border: 2px solid #ffaa33; border-left: 7px solid #ee7733;
        border-radius: 14px; padding: 9px 16px; color: #fff;
        max-width: 44%;
        backdrop-filter: blur(8px); box-shadow: 0 10px 26px rgba(0,0,0,0.52);
      }
      .vhs-badge strong { display: block; font-size: 15px; color: #ffd166; letter-spacing: 0.02em; }
      .vhs-badge span { font-size: 12.5px; color: #e2e8f0; }

      .vhs-dock {
        position: fixed; bottom: 10px; left: 50%; transform: translateX(-50%);
        z-index: 20; box-sizing: border-box;
        background: rgba(12, 19, 36, 0.95);
        border: 2px solid rgba(255, 170, 51, 0.78);
        border-radius: 18px; padding: 9px 15px;
        display: flex; flex-direction: column; gap: 8px;
        width: min(1020px, calc(100vw - 16px)); max-width: calc(100vw - 16px);
        backdrop-filter: blur(10px);
        box-shadow: 0 18px 46px rgba(0,0,0,0.72);
      }
      @media (max-width: 960px) {
        .vhs-hud-top { flex-wrap: wrap; top: 8px; left: 8px; right: 8px; gap: 6px; width: auto; }
        .vhs-badge { padding: 6px 10px; border-left-width: 5px; width: 100%; max-width: 100%; }
        .vhs-badge strong { font-size: 13px; }
        .vhs-badge span { font-size: 11px; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
        .vhs-hud-top > div:last-child { width: 100%; justify-content: flex-start !important; gap: 5px !important; }
        .vhs-hud-top .v-btn { font-size: 11px; padding: 5px 9px; }
        .vhs-dock { bottom: 6px; left: 8px; right: 8px; transform: none; width: auto; max-width: none; padding: 7px 9px; gap: 6px; border-radius: 14px; }
        .vhs-dock-row { justify-content: flex-start !important; gap: 4px !important; }
        .vhs-dock .v-btn { font-size: 10.5px; padding: 5px 7px; }
      }
      .vhs-dock-row {
        display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
      }
      .v-btn {
        border: 1.5px solid rgba(148,163,184,0.5);
        background: linear-gradient(180deg, #273558, #17213a);
        color: #f8fafc; border-radius: 99px;
        padding: 7px 14px; font-family: "Avenir Next", -apple-system, sans-serif;
        font-size: 12px; font-weight: 800; cursor: pointer; transition: all 0.14s;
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
        display: none; align-items: center; justify-content: space-between; gap: 14px;
        padding-top: 8px; border-top: 1px solid rgba(148,163,184,0.32);
        font-size: 13px; color: #f1f5f9;
      }
      .vhs-lab-bar.show { display: flex; }

      /* NON-BLOCKING FLOATING GLOBE CARD (LETS YOU WATCH THE GLOBE KEEP SPINNING!) */
      .globe-toast {
        position: fixed; left: 22px; top: 86px; z-index: 25;
        width: min(370px, 88vw);
        background: rgba(12, 20, 40, 0.96);
        border: 2px solid #ffd166; border-left: 7px solid #38d6ff;
        border-radius: 16px; padding: 14px 16px; color: #f8fafc;
        box-shadow: 0 18px 46px rgba(0,0,0,0.75);
        display: none;
      }
      .globe-toast.show { display: block; }

      /* READABLE, HIGH-CONTRAST INTERACTIVE CLASSROOM REFERENCE MODAL */
      .prop-modal-bg {
        position: fixed; inset: 0; z-index: 30;
        background: rgba(6, 10, 22, 0.76); backdrop-filter: blur(6px);
        display: none; align-items: center; justify-content: center;
      }
      .prop-modal-bg.show { display: flex; }
      .prop-modal {
        width: min(820px, 94vw); max-height: 86vh; overflow-y: auto;
        background: linear-gradient(165deg, #162447 0%, #0b132b 100%);
        border: 2.5px solid #ffd166; border-left: 9px solid #38d6ff;
        border-radius: 20px 12px 20px 12px; padding: 22px 26px;
        color: #f8fafc; box-shadow: 0 28px 72px rgba(0,0,0,0.88);
        font-size: 15px; line-height: 1.55;
      }
      .prop-modal-hdr {
        display: flex; justify-content: space-between; align-items: center; gap: 12px;
        border-bottom: 1px solid rgba(148,163,184,0.32); padding-bottom: 12px; margin-bottom: 14px;
      }
      .prop-modal-hdr h3 { margin: 0; font-size: 20px; color: #ffd166; }
      .pt-grid {
        display: grid; grid-template-columns: repeat(auto-fill, minmax(84px, 1fr)); gap: 8px;
        margin-bottom: 14px;
      }
      .pt-cell {
        border-radius: 10px; padding: 9px 6px; text-align: center; cursor: pointer;
        border: 1.5px solid rgba(255,255,255,0.25); transition: transform 0.12s, border-color 0.12s;
      }
      .pt-cell:hover, .pt-cell.sel { transform: translateY(-2px); border-color: #ffd166; box-shadow: 0 0 14px rgba(255,209,102,0.5); }
      .pt-cell.anode   { background: linear-gradient(160deg, #6b2514, #3b1209); }
      .pt-cell.passive { background: linear-gradient(160deg, #0d4b5e, #072936); }
      .pt-cell.struct  { background: linear-gradient(160deg, #4b3818, #2a1e0c); }
      .pt-cell.noble   { background: linear-gradient(160deg, #3c225c, #201036); }
      .pt-cell.env     { background: linear-gradient(160deg, #1b4d38, #0c2b1e); }
      .pt-z   { font-size: 11px; font-family: "SF Mono", monospace; color: #cbd5e1; }
      .pt-sym { font-size: 23px; font-weight: 900; color: #fff; line-height: 1.15; }
      .pt-e0  { font-size: 11px; font-family: "SF Mono", monospace; color: #ffd166; }
      .pt-detail {
        background: rgba(7, 13, 25, 0.9); border: 1.5px solid rgba(56,214,255,0.5);
        border-radius: 12px; padding: 15px 18px; font-size: 15px; line-height: 1.6;
      }
      .galv-row {
        display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 14px;
      }
      .galv-sel {
        background: #0b132b; color: #fff; border: 1.5px solid #38d6ff;
        border-radius: 10px; padding: 10px 12px; font-size: 14px; width: 100%; margin-top: 4px;
      }
      .galv-bar {
        display: flex; flex-direction: column; gap: 5px; max-height: 250px; overflow-y: auto;
        font-size: 13px;
      }
      .galv-item {
        display: flex; justify-content: space-between; gap: 10px; padding: 7px 12px; border-radius: 8px;
        background: rgba(15, 23, 42, 0.78); border-left: 4px solid #475569;
      }
      .galv-item.is-anode   { background: rgba(238,119,51,0.24); border-left-color: #ee7733; color: #ffe0c7; font-weight: 800; }
      .galv-item.is-cathode { background: rgba(56,214,255,0.20); border-left-color: #38d6ff; color: #d6f7ff; font-weight: 800; }
    `;
    document.head.appendChild(st);
  }

  // Sync the 16:9 prop-layer (containing BOTH props AND floor-locked AV cart!) to the exact rendered classroom image rect!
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
    const isMobileGPU = (window.innerWidth < 900) || /iPhone|iPad|iPod/i.test(navigator.userAgent);
    const cvW = isMobileGPU ? 672 : 1344;
    const cvH = isMobileGPU ? 378 : 756;
    el.innerHTML = `
      <div class="classroom-load-curtain" id="classroom-load-curtain">
        <div class="clc-title">Stepping Into the Corrosion Lab…</div>
        <div class="clc-bar"><div class="clc-fill" id="clc-fill"></div></div>
        <div class="clc-sub" id="clc-sub">Setting up the chalkboard, desks &amp; AV cart</div>
      </div>
      <div class="vhs-camera" id="vhs-camera">
        <img class="classroom-bg" id="classroom-bg-img" decoding="async" fetchpriority="high" src="${BASE}/assets/classroom_90s_bg.webp?v=20261230a" alt="Sunlit Science Classroom" />
        <canvas id="dust-cv" width="${isMobileGPU ? 640 : 1280}" height="${isMobileGPU ? 360 : 720}"></canvas>

        <!-- PIXEL-LOCKED 16:9 FRAME: PROPS + SHADES + CHAIR MASKS + 2.5D ACTORS + ROOM LIGHTING! -->
        <div class="prop-layer" id="prop-layer">
          <!-- LEFT-WALL PERSPECTIVE PULL-DOWN ROLLER SHADES -->
          <canvas id="window-shades-cv" width="${cvW}" height="${cvH}"></canvas>

          <div class="c-hotspot" style="left:47.42%;top:10.78%;width:5.10%;height:9.08%;border-radius:50%;z-index:12;" onclick="CorrVHSTV._clickClock()">
            <canvas id="wall-clock-cv" width="140" height="140"></canvas>
            <span class="c-tip">🕒 Live Local Time</span>
          </div>
          <div class="c-hotspot" id="chalkboard-hotspot" style="left:33.8%;top:22.4%;width:32.3%;height:25.2%;border-radius:4px;">
            <canvas id="board-live-cv" width="640" height="310"></canvas>
            <span class="c-tip">🖍 Draw Directly on Chalkboard!</span>
          </div>

          <!-- SPRING-LOADED PULL-DOWN PROJECTION SCREEN + OVERHEAD TRANSPARENCY STAGE! -->
          <div class="ovh-screen-housing" onclick="CorrVHSTV.toggleOverhead()" title="Click to Pull Down / Retract Overhead Projection Screen"></div>
          <div class="ovh-screen-drop" id="ovh-screen-drop">
            <div class="ovh-proj-frame" id="ovh-proj-frame">
              <canvas id="ovh-sheet-cv" width="720" height="460"></canvas>
              <video id="ovh-manim-video" playsinline controls></video>
              <canvas id="ovh-draw-cv" width="720" height="460"></canvas>
              <div class="ovh-fresnel-vignette"></div>
            </div>
            <div class="ovh-screen-ring"></div>
          </div>

          <!-- VOLUMETRIC HALOGEN LIGHT CONE FROM OVERHEAD MIRROR HEAD -> PULL-DOWN SCREEN -->
          <svg class="ovh-beam-svg" id="ovh-beam-svg" viewBox="0 0 1000 562" preserveAspectRatio="none">
            <defs>
              <linearGradient id="ovhBeamG" x1="100%" y1="100%" x2="0%" y2="0%">
                <stop offset="0%" stop-color="#fff6cc" stop-opacity="0.62" />
                <stop offset="55%" stop-color="#ffefad" stop-opacity="0.24" />
                <stop offset="100%" stop-color="#fffef0" stop-opacity="0.09" />
              </linearGradient>
            </defs>
            <polygon points="638,284 320,128 680,128 680,318 320,318" fill="url(#ovhBeamG)" />
          </svg>

          <!-- ROLLING 3M OVERHEAD TRANSPARENCY PROJECTOR CART (FLOOR-LOCKED!) -->
          <div class="ovh-cart" id="ovh-cart" onclick="CorrVHSTV.toggleOvhZoom()" title="Click to Zoom Into Projected Transparency">
            <div class="cart-floor-shadow"></div>
            <img decoding="async" src="${BASE}/assets/overhead_projector.webp?v=20261230a" alt="Rolling 3M Overhead Transparency Projector Cart" />
          </div>

          <!-- LIVING 2.5D MULTI-ANGLE CLASSROOM CHARACTERS + NATIVE 3/4 SEATED PATCHES! -->
          <div id="class-cast-layer"></div>
          <div id="classroom-seat-tooltip" class="classroom-seat-tooltip"></div>

          <!-- DYNAMIC CLASSROOM LIGHTING / DARKENED PROJECTOR TWILIGHT + GLOWING BEAM DUST MOTES -->
          <canvas id="room-light-cv" width="${cvW}" height="${cvH}"></canvas>

          <!-- IN-ROOM COMIC SPEECH BUBBLE OVER THE PRESENTER AT THE FRONT! -->
          <div class="inroom-speech" id="inroom-speech">
            <button class="sp-x" onclick="document.getElementById('inroom-speech').classList.remove('show')" title="Close speech bubble">✕</button>
            <div class="sp-who" id="sp-who">Anthony DiMascio</div>
            <div class="sp-era" id="sp-era">OSU MSE Classroom Host</div>
            <div class="sp-txt" id="sp-txt"></div>
            <div class="sp-actions" id="sp-actions"></div>
          </div>
          <div class="c-hotspot" style="left:30.2%;top:7.6%;width:54.8%;height:8.8%;z-index:5;pointer-events:auto;" onclick="CorrVHSTV._clickIntlBanner()">
            <canvas id="intl-banner-cv" width="900" height="110"></canvas>
            <span class="prop-ping"></span>
            <span class="c-tip">🌍🏳️‍🌈 20-Flag Global &amp; Pride Classroom Banner</span>
          </div>
          <div class="c-hotspot" style="left:66.4%;top:45.8%;width:3.1%;height:6.2%;z-index:10;" onclick="CorrVHSTV._clickSharpener()">
            <canvas id="sharpener-cv" width="110" height="130"></canvas>
            <span class="prop-ping"></span>
            <span class="c-tip">✏️ Crank Pencil Sharpener</span>
          </div>
          <div class="c-hotspot" style="left:20.4%;top:40.4%;width:5.7%;height:12.0%;border-radius:50%;z-index:3;" onclick="CorrVHSTV._clickGlobe()">
            <canvas id="globe-spin-cv" width="140" height="140"></canvas>
            <span class="prop-ping"></span>
            <span class="c-tip">🌍 Spin World Globe</span>
          </div>
          <div class="c-hotspot" style="left:26.8%;top:48.8%;width:2.3%;height:4.4%;border-radius:50%;z-index:10;" onclick="CorrVHSTV._openProp('apple')">
            <span class="c-tip">🍎 Organic Acid Corrosion</span>
          </div>
          <div class="c-hotspot" style="left:20.0%;top:11.5%;width:9.8%;height:28.5%;z-index:5;" onclick="CorrVHSTV._openProp('flag')">
            <span class="c-tip">🇺🇸 Statue of Liberty Case Study</span>
          </div>
          <div class="c-hotspot" style="left:67.2%;top:24.8%;width:15.6%;height:20.8%;z-index:5;" onclick="CorrVHSTV._openProp('periodic')">
            <span class="prop-ping"></span>
            <span class="c-tip">⚛️ Interactive Periodic Table</span>
          </div>
          <div class="c-hotspot" style="left:83.8%;top:23.8%;width:5.2%;height:21.6%;z-index:5;" onclick="CorrVHSTV._openProp('galvanic')">
            <span class="prop-ping"></span>
            <span class="c-tip">⚡ Galvanic &amp; EMF Series</span>
          </div>

          <!-- FLOOR-LOCKED PERSPECTIVE AV CART (CASTERS STAY ON THE FLOOR FROM BACK TO FRONT!) -->
          <div class="rolling-cart" id="rolling-cart">
            <div class="cart-floor-shadow"></div>
            <div class="crt-window">
              <video id="vhs-video" playsinline controls></video>
              <canvas id="vhs-lab-cv" width="760" height="440"></canvas>
              <canvas id="vhs-static-cv" width="320" height="180"></canvas>
              <div class="crt-osd" id="crt-osd">▶ PLAY  SP  TAPE 01</div>
              <div class="crt-glass-fx"></div>
            </div>
            <img class="cart-art" decoding="async" src="${BASE}/assets/av_cart_crt.webp?v=20261230a" alt="Classroom AV Cart and CRT TV" />
            <div class="cart-push-zone" onclick="CorrVHSTV.togglePark()" title="Click AV cart to push back or pull forward">
              <span class="cart-push-tip" id="cart-push-tip">↕ Click Cart to Push Back</span>
            </div>
            <div class="wheel-hub left" id="wh-left"></div>
            <div class="wheel-hub right" id="wh-right"></div>
            <div class="vhs-cassette" id="vhs-cassette">
              <span class="vhs-cassette-label" id="vhs-cass-lbl">MSE 5951 · TAPE 01</span>
            </div>
          </div>
        </div>
      </div>

      <!-- NON-BLOCKING FLOATING GLOBE HOTSPOT CARD -->
      <div class="globe-toast" id="globe-toast"></div>

      <!-- FLOATING TOP BAR -->
      <div class="vhs-hud-top">
        <div class="vhs-badge">
          <strong>🏫 MSE 5951 · Prof. Locke's Classroom</strong>
          <span id="vhs-now-playing">Hover over any of the 8 scientists in their seats — click to call them to the AV cart, chalkboard, or overhead projector!</span>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;">
          <a class="v-btn teal" href="${BASE}/fontana_labs/index.html" style="text-decoration:none;">🔬 Fontana Labs (1–5)</a>
          <button class="v-btn" id="btn-room-lights" onclick="CorrVHSTV.toggleLights()">💡 Lights &amp; Shades</button>
          <button class="v-btn" id="btn-vhs-park" onclick="CorrVHSTV.togglePark()">↕ Park Cart Back</button>
          <button class="v-btn cyan" id="btn-vhs-zoom" onclick="CorrVHSTV.toggleZoom()">⤢ Zoom Into TV</button>
          <button class="v-btn red" onclick="CorrVHSTV.close()">✕ Leave Classroom</button>
        </div>
      </div>

      <!-- FLOATING BOTTOM CONTROLS -->
      <div class="vhs-dock">
        <div class="vhs-dock-row" style="gap:5px;">
          <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
            <span style="font-size:10px;font-weight:900;color:#ffd166;letter-spacing:0.04em;">📼 MINI VHS LECTURES:</span>
            ${Object.keys(TAPES).map(k => `<button class="ovh-chip ${k==='area'?'active':''}" id="vt-${k}" onclick="CorrVHSTV.insertTape('${k}')">${TAPES[k].short}</button>`).join("")}
          </div>
        </div>
        <div class="vhs-dock-row" style="padding-top:4px;border-top:1px solid rgba(255,255,255,0.12);">
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="v-btn teal" id="vm-video" onclick="CorrVHSTV.setMode('video')">▶ Watch VHS</button>
            <button class="v-btn" id="vm-lab" onclick="CorrVHSTV.setMode('lab')">🧪 Try It Live</button>
            <button class="v-btn active" id="btn-ovh-mode" onclick="CorrVHSTV.toggleOverhead()">📽 Overhead (8 Forms)</button>
            <button class="v-btn" id="btn-chalk-mode" onclick="CorrVHSTV._openChalkboard()">🖍 Draw on Board</button>
            <button class="v-btn" onclick="CorrVHSTV._openProp('periodic')">⚛️ Periodic Table</button>
            <button class="v-btn" onclick="CorrVHSTV._openProp('galvanic')">⚡ Galvanic Series</button>
          </div>
        </div>
        <div class="vhs-lab-bar" id="vhs-lab-bar"></div>
        <div class="vhs-ovh-bar" id="vhs-ovh-bar"></div>
        <div class="vhs-chalk-bar" id="vhs-chalk-bar">
          <div style="display:flex;align-items:center;gap:7px;">
            <strong style="color:#ffd166;">🖍 ON-WALL CHALK:</strong>
            <button class="chalk-swatch active" style="background:#f8fafc;width:22px;height:22px;" onclick="CorrVHSTV._setChalk('#f8fafc', this)" title="White Chalk"></button>
            <button class="chalk-swatch" style="background:#ffd166;width:22px;height:22px;" onclick="CorrVHSTV._setChalk('#ffd166', this)" title="Gold Chalk"></button>
            <button class="chalk-swatch" style="background:#ff7058;width:22px;height:22px;" onclick="CorrVHSTV._setChalk('#ff7058', this)" title="Scarlet Chalk"></button>
            <button class="chalk-swatch" style="background:#59c8ff;width:22px;height:22px;" onclick="CorrVHSTV._setChalk('#59c8ff', this)" title="Blue Chalk"></button>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="v-btn" onclick="CorrVHSTV._stampChalk('evans')">+ Evans Axes</button>
            <button class="v-btn" onclick="CorrVHSTV._stampChalk('pourbaix')">+ Pourbaix (a &amp; b)</button>
            <button class="v-btn" onclick="CorrVHSTV._stampChalk('faraday')">+ Faraday / Log Rule</button>
            <button class="v-btn active" onclick="CorrVHSTV._eraseChalk()">🧽 Erase Board</button>
          </div>
        </div>
      </div>

      <!-- INTERACTIVE REFERENCE MODAL -->
      <div class="prop-modal-bg" id="prop-modal-bg" onclick="if(event.target===this) CorrVHSTV._closeProp()">
        <div class="prop-modal">
          <div class="prop-modal-hdr">
            <h3 id="prop-modal-title">Classroom Reference</h3>
            <button class="v-btn red" onclick="CorrVHSTV._closeProp()">✕ Close</button>
          </div>
          <div id="prop-modal-body"></div>
        </div>
      </div>
    `;
    document.body.appendChild(el);
    window.addEventListener("resize", syncPropLayerRect);
    syncPropLayerRect();
    drawGlobe3D();
    initWallChalkboard();
  }

  function renderPeriodicModal(selectedSym = "Fe") {
    const elObj = ELEMENTS.find(x => x.sym === selectedSym) || ELEMENTS[5];
    document.getElementById("prop-modal-title").innerHTML = "⚛️ MSE 5951 Corrosion Periodic Table — Oxidation States &amp; E°";
    document.getElementById("prop-modal-body").innerHTML = `
      <div style="color:#cbd5e1;margin-bottom:12px;">
        Click any element below to inspect its <b>common oxidation states</b>, <b>standard reduction potential (E° vs. SHE)</b>, and <b>corrosion role</b>:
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
          <strong style="font-size:18px;color:#ffd166;">${elObj.name} (${elObj.sym}, Z = ${elObj.z})</strong>
          <span style="font-family:'SF Mono',monospace;font-size:14px;color:#38d6ff;">E° = ${elObj.e0}</span>
        </div>
        <div style="font-size:14px;color:#6ef7c7;margin-bottom:8px;">
          <b>Oxidation States:</b> ${elObj.ox} &nbsp;·&nbsp; <b>Role:</b> ${elObj.role}
        </div>
        <div style="color:#f1f5f9;">${elObj.note}</div>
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
    document.getElementById("prop-modal-title").innerHTML = "⚡ Seawater Galvanic Series &amp; Standard EMF Series";
    document.getElementById("prop-modal-body").innerHTML = `
      <div class="galv-row">
        <div>
          <label style="font-size:12px;font-weight:800;color:#cbd5e1;">METAL 1</label>
          <select class="galv-sel" onchange="CorrVHSTV._setGalv('a', this.value)">
            ${GALVANIC_SERIES.map(m => `<option value="${m.name}" ${m.name===galvA?'selected':''}>${m.name} (${m.swV>=0?'+':''}${m.swV.toFixed(2)} V SCE)</option>`).join("")}
          </select>
        </div>
        <div>
          <label style="font-size:12px;font-weight:800;color:#cbd5e1;">METAL 2</label>
          <select class="galv-sel" onchange="CorrVHSTV._setGalv('b', this.value)">
            ${GALVANIC_SERIES.map(m => `<option value="${m.name}" ${m.name===galvB?'selected':''}>${m.name} (${m.swV>=0?'+':''}${m.swV.toFixed(2)} V SCE)</option>`).join("")}
          </select>
        </div>
      </div>
      <div class="pt-detail" style="margin-bottom:14px;">
        ${same
          ? `<b style="color:#6ef7c7;">Same alloy selected (ΔE = 0.00 V)</b> — no galvanic couple. Pick two different metals to compare them in aerated seawater.`
          : `<div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:10px;">
               <span style="color:#ff944d;"><b>Anode (Corrodes):</b> ${anode.name} (${anode.swV>=0?'+':''}${anode.swV.toFixed(2)} V)</span>
               <span style="color:#38d6ff;"><b>Cathode (Protected):</b> ${cathode.name} (${cathode.swV>=0?'+':''}${cathode.swV.toFixed(2)} V)</span>
             </div>
             <div style="margin-top:8px;color:#ffd166;font-weight:700;">
               Galvanic Driving Voltage ΔE = ${dV.toFixed(2)} V — ${dV >= 0.25 ? "High risk: electrically isolate the joint or coat the cathode." : dV >= 0.12 ? "Moderate couple: avoid a large cathode-to-anode area ratio." : "Small driving force in aerated seawater."}
             </div>`
        }
      </div>
      <div style="font-size:12px;font-weight:700;color:#94a3b8;margin-bottom:6px;">ACTIVE (ANODIC ↑) TO NOBLE (CATHODIC ↓) — SEAWATER V vs. SCE &nbsp;|&nbsp; EMF E° vs. SHE</div>
      <div class="galv-bar">
        ${GALVANIC_SERIES.map(m => {
          const cls = !same && m.name === anode.name ? "is-anode" : !same && m.name === cathode.name ? "is-cathode" : "";
          return `<div class="galv-item ${cls}">
            <span><b>${m.name}</b> — ${m.note}</span>
            <span style="white-space:nowrap;font-family:'SF Mono',monospace;">SW ${m.swV>=0?'+':''}${m.swV.toFixed(2)}V | E° ${m.emfV>=0?'+':''}${m.emfV.toFixed(2)}V</span>
          </div>`;
        }).join("")}
      </div>
    `;
  }

  function openProp(kind) {
    const bg = document.getElementById("prop-modal-bg");
    if (!bg) return;
    playFoley("tap", 0.55);
    const vid = document.getElementById("vhs-video");
    if (vid && !vid.paused) vid.pause();

    if (kind === "periodic") {
      renderPeriodicModal("Fe");
    } else if (kind === "galvanic") {
      renderGalvanicModal();
    } else if (kind === "apple") {
      document.getElementById("prop-modal-title").textContent = "🍎 Organic Acids, 316L Stainless & Tinplate Cans";
      document.getElementById("prop-modal-body").innerHTML = `
        <div class="pt-detail">
          <p style="margin-top:0;">Apple juice sits around <b>pH 3.3–3.8</b> (malic and citric acids)—acidic enough to corrode plain carbon steel quickly.</p>
          <ul style="margin:8px 0;padding-left:20px;">
            <li><b>Food-Grade 316L Stainless:</b> Adding 2–3 wt% <b>Mo</b> stabilizes Cr<sub>2</sub>O<sub>3</sub> against organic acids and salt brines so juice equipment resists pitting.</li>
            <li><b>Tinplate Cans (Polarity Reversal):</b> In open air, tin (Sn) is nobler than steel—but inside a sealed, oxygen-free fruit can, organic acids complex Sn<sup>2+</sup> and shift tin <em>more active</em> than iron, so the thin tin layer sacrificially protects the steel can.</li>
          </ul>
        </div>`;
    } else if (kind === "flag") {
      document.getElementById("prop-modal-title").textContent = "🇺🇸 1986 Statue of Liberty Restoration — Galvanic Failure";
      document.getElementById("prop-modal-body").innerHTML = `
        <div class="pt-detail">
          <p style="margin-top:0;">Gustave Eiffel's interior iron frame was originally insulated from the outer copper skin using shellac-soaked asbestos.</p>
          <p>Over a century in salty New York Harbor air, moisture degraded that insulation, creating a massive <b>large-cathode (Cu) / small-anode (Fe) galvanic couple</b>. Expanding rust pulled rivets straight through the copper plates.</p>
          <p style="margin-bottom:0;color:#6ef7c7;"><b>Engineering Fix:</b> The 1986 restoration replaced all 1,800 iron bars with passive <b>316L stainless steel</b> and duplex <b>Ferralium 255</b> separated by PTFE pads.</p>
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
          <span>Cathode / Anode Area Ratio (<b>A<sub>c</sub> / A<sub>a</sub></b>): <strong style="color:#ffd166;">${L.areaRatio}:1 (+${Math.log10(L.areaRatio).toFixed(2)} decades)</strong></span>
          <input type="range" min="1" max="100" step="1" value="${L.areaRatio}" style="width:100%;accent-color:#ffaa33;margin-top:4px;"
                 oninput="CorrVHSTV._labSet('areaRatio', +this.value)" />
        </div>
        <div style="max-width:300px;color:#7be6ff;font-size:12.5px;">
          log(I<sub>c</sub>) = log(i<sub>c</sub>) + log(${L.areaRatio}) → curve shifts right by <b>+${Math.log10(L.areaRatio).toFixed(2)}</b> decades
        </div>
      `;
    } else {
      bar.innerHTML = `
        <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
          <span><b>Test Loop:</b></span>
          <button class="v-btn ${L.hystMode==='pos'?'active':''}" onclick="CorrVHSTV._labSet('hystMode','pos')">304L (Positive — Pits Grow)</button>
          <button class="v-btn ${L.hystMode==='neg'?'active':''}" onclick="CorrVHSTV._labSet('hystMode','neg')">Alloy 625 (Negative — Self-Heals)</button>
          <span style="color:#6ef7c7;font-size:12.5px;">${L.hystMode==='pos' ? 'Reverse scan RIGHT of forward → E<sub>rp</sub> &lt; E<sub>corr</sub>' : 'Reverse scan LEFT of forward → E<sub>rp</sub> &gt;&gt; E<sub>corr</sub>'}</span>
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
    // Authentic mechanical VHS insertion + VCR servo whir (NO sci-fi beep!)
    playFoley("vhsLoad", 0.65);

    setTimeout(() => {
      if (!open) return;
      staticTimer = 0.52;
      playFoley("crtOn", 0.45);
      const vid = document.getElementById("vhs-video");
      if (vid) {
        vid.src = info.mp4;
        vid.currentTime = 0;
        if (mode === "video") vid.play().catch(() => {});
      }
      const osd = document.getElementById("crt-osd");
      if (osd) osd.textContent = `▶ PLAY  SP  ${info.code}`;
      const np = document.getElementById("vhs-now-playing");
      if (np) np.innerHTML = `Playing <b>${info.code}</b>: ${info.label} (${info.subHtml})`;
    }, 820);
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
      ctx.fillText(`Area Ratio = ${L.areaRatio}:1   (Shift = +${shift.toFixed(2)} decades)`, 24, 42);

      ctx.fillStyle = "#ee7733"; ctx.fillRect(34, 148, 44, 145);
      const cw = 44 + shift * 105;
      ctx.fillStyle = "#0077bb"; ctx.fillRect(104, 148, cw, 145);
      ctx.fillStyle = "#fff"; ctx.font = "bold 14px Avenir Next, sans-serif"; ctx.textAlign = "center";
      ctx.fillText("Steel (1)", 56, 136);
      ctx.fillText(`Bronze (${L.areaRatio}×)`, 104 + cw / 2, 136);

      drawSubText(ctx, "log I", "c", ` = log i + ${shift.toFixed(2)}`, 28, 342, 16, "#2ee8a5", "left");
      ctx.fillStyle = "#ff8566"; ctx.font = "bold 16px SF Mono, monospace"; ctx.textAlign = "left";
      ctx.fillText(`Anode Rate: ~${Math.pow(10, shift * 0.533).toFixed(1)}× faster`, 28, 376);

      const gx = 398, gy = 76, gw = 330, gh = 285;
      ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx, gy + gh); ctx.lineTo(gx + gw, gy + gh); ctx.stroke();
      const ix = d => gx + ((d + 6) / 5) * gw;
      const ey = e => gy + ((0.4 - e) / 1.2) * gh;
      const anodicFn = x => -0.60 + 0.14 * (x + 5.5);
      const cathodicFn = (x, s) => -0.10 - 0.16 * ((x - s) + 5.5);

      ctx.fillStyle = "#cbd5e1"; ctx.font = "bold 13px SF Mono, monospace";
      ctx.textAlign = "right"; ctx.fillText("E (V)", gx - 8, gy + 12);
      drawSubText(ctx, "log", "10", "(I [A])", gx + gw / 2, gy + gh + 28, 13, "#cbd5e1", "center");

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
      drawSubText(ctx, "E", "couple", ` = ${yc >= 0 ? "+" : ""}${yc.toFixed(2)}V`, ix(xc), ey(yc) + 26, 14, "#ffd166", "center");
    } else {
      const pos = L.hystMode === "pos";
      ctx.fillStyle = pos ? "#ff5c7c" : "#2ee8a5";
      ctx.font = "bold 21px Avenir Next, sans-serif"; ctx.textAlign = "left";
      ctx.fillText(pos ? "Positive Hysteresis — Pits Keep Growing" : "Negative Hysteresis — Passive Film Self-Heals", 26, 46);

      const gx = 78, gy = 78, gw = 615, gh = 290;
      ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx, gy + gh); ctx.lineTo(gx + gw, gy + gh); ctx.stroke();

      ctx.fillStyle = "#cbd5e1"; ctx.font = "bold 14px SF Mono, monospace";
      ctx.textAlign = "right"; ctx.fillText("E (V)", gx - 8, gy + 12);
      drawSubText(ctx, "log", "10", "(i [A/cm²])", gx + gw / 2, gy + gh + 30, 14, "#cbd5e1", "center");

      ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2.2; ctx.setLineDash([6, 5]);
      ctx.beginPath(); ctx.moveTo(gx, gy + 195); ctx.lineTo(gx + gw, gy + 195); ctx.stroke();
      ctx.setLineDash([]);
      drawSubText(ctx, "E", "corr", "", gx + gw - 62, gy + 186, 15, "#ffd166", "left");

      ctx.strokeStyle = "#38d6ff"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(gx + 130, gy + 195); ctx.lineTo(gx + 130, gy + 110); ctx.lineTo(gx + 465, gy + 45); ctx.stroke();

      ctx.strokeStyle = pos ? "#ff5c7c" : "#2ee8a5"; ctx.lineWidth = 5; ctx.setLineDash([10, 7]);
      ctx.beginPath();
      if (pos) { ctx.moveTo(gx + 465, gy + 45); ctx.quadraticCurveTo(gx + 430, gy + 220, gx + 130, gy + 245); }
      else     { ctx.moveTo(gx + 465, gy + 45); ctx.quadraticCurveTo(gx + 220, gy + 66, gx + 130, gy + 126); }
      ctx.stroke(); ctx.setLineDash([]);

      ctx.fillStyle = "#ee7733"; ctx.beginPath(); ctx.arc(gx + 130, gy + 110, 8, 0, Math.PI * 2); ctx.fill();
      drawSubText(ctx, "E", "pit", "", gx + 114, gy + 106, 15, "#ee7733", "right");

      const erpY = pos ? gy + 245 : gy + 126;
      const col = pos ? "#ff5c7c" : "#2ee8a5";
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(gx + 130, erpY, 9, 0, Math.PI * 2); ctx.fill();
      drawSubText(ctx, "E", "rp", pos ? " < E" : " >> E", gx + 148, erpY + 5, 15, col, "left");
      drawSubText(ctx, "", "corr", pos ? "  (Pits Grow)" : "  (Self-Heals)", gx + (pos ? 204 : 214), erpY + 5, 15, col, "left");
    }
  }

  // REAL 3D ROTATING GLOBE WITH SCROLLING CONTINENTS, SPHERICAL SHADING & MERIDIANS!
  function drawGlobe3D() {
    const gcv = document.getElementById("globe-spin-cv");
    if (!gcv) return;
    const ctx = gcv.getContext("2d");
    const w = gcv.width, h = gcv.height, cx = w / 2, cy = h / 2, r = w * 0.48;
    ctx.clearRect(0, 0, w, h);

    ctx.save();
    ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();

    // Warm painterly teal ocean gradient matching the classroom art
    const og = ctx.createRadialGradient(cx - r * 0.32, cy - r * 0.30, r * 0.08, cx, cy, r);
    og.addColorStop(0, "#8fd6de");
    og.addColorStop(0.55, "#4c9fb0");
    og.addColorStop(1, "#255868");
    ctx.fillStyle = og;
    ctx.fillRect(0, 0, w, h);

    // Project continents on rotating sphere (orthographic projection with visible front hemisphere!)
    const rotRad = globeAngle;
    const tilt = 0.28; // axial tilt
    ctx.fillStyle = "#b5cf88";
    ctx.strokeStyle = "#6c8c50";
    ctx.lineWidth = 1.4;
    for (const poly of LAND_BLOBS) {
      let anyFront = false;
      const pts = [];
      for (const [lonDeg, latDeg] of poly) {
        const lon = (lonDeg * Math.PI) / 180 + rotRad;
        const lat = (latDeg * Math.PI) / 180;
        const x3 = Math.cos(lat) * Math.sin(lon);
        const y3 = Math.sin(lat) * Math.cos(tilt) - Math.cos(lat) * Math.cos(lon) * Math.sin(tilt);
        const z3 = Math.sin(lat) * Math.sin(tilt) + Math.cos(lat) * Math.cos(lon) * Math.cos(tilt);
        if (z3 > -0.15) anyFront = true;
        pts.push([cx + x3 * r * 0.96, cy - y3 * r * 0.96, z3]);
      }
      if (!anyFront) continue;
      const visible = pts.filter(p => p[2] > -0.05);
      if (visible.length < 3) continue;
      ctx.beginPath();
      visible.forEach((p, i) => i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1]));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Subtle longitude/latitude grid lines that physically move with rotation!
    ctx.strokeStyle = "rgba(255, 245, 210, 0.28)";
    ctx.lineWidth = 1;
    for (let i = 0; i < 6; i++) {
      const ph = ((rotRad + (i * Math.PI) / 3) % Math.PI + Math.PI) % Math.PI;
      const rx = Math.abs(Math.cos(ph)) * r;
      ctx.beginPath(); ctx.ellipse(cx, cy, Math.max(1.5, rx), r, 0, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy); ctx.stroke();

    // Warm sunlight highlight + edge shadow
    const sh = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.04, cx, cy, r);
    sh.addColorStop(0, "rgba(255, 250, 225, 0.35)");
    sh.addColorStop(0.65, "rgba(0,0,0,0)");
    sh.addColorStop(1, "rgba(10, 24, 34, 0.48)");
    ctx.fillStyle = sh;
    ctx.fillRect(0, 0, w, h);
    ctx.restore();
  }

  function startRollTo(targetZ, delayMs = 0, durationMs = 2100) {
    depthFrom = depthZ;
    depthTarget = targetZ;
    rollStartMs = performance.now() + delayMs;
    rollDurMs = Math.max(200, durationMs);
    rollSoundPlayed = false;
  }

  function loop(nowMs) {
    if (!open) return;
    const now = typeof nowMs === "number" ? nowMs : performance.now();
    const dt = lastFrameMs ? Math.min(0.05, Math.max(0.004, (now - lastFrameMs) / 1000)) : 0.016;
    lastFrameMs = now;

    // 1. FLOOR-LOCKED ONE-POINT PERSPECTIVE BACK-TO-FRONT AISLE ROLL
    const prevZ = depthZ;
    if (now >= rollStartMs) {
      if (!rollSoundPlayed && Math.abs(depthTarget - depthFrom) > 0.1) {
        rollSoundPlayed = true;
        playFoley("cartRoll", 0.42);
      }
      const t = Math.min(1, (now - rollStartMs) / rollDurMs);
      const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      depthZ = depthFrom + (depthTarget - depthFrom) * eased;
    }
    const dz = depthZ - prevZ;
    wheelAngle += dz * 980;

    // Anchored inside 16:9 .prop-layer with transform-origin: 50% 100% (exact caster floor contact!)
    // Back floor tile in front of baseboard = bottom 33.5%; foreground aisle = bottom 8.0%!
    const scale = 0.36 + 0.60 * depthZ;
    const bottomPct = 33.5 - 25.5 * depthZ;
    const speedMag = Math.abs(dz) / Math.max(0.008, dt);
    const tileBumpPx = speedMag > 0.04 ? Math.sin(depthZ * 40) * Math.min(2.0, speedMag * 2.5) : 0;
    const swayDeg = speedMag > 0.04 ? Math.sin(depthZ * 20) * Math.min(1.2, speedMag * 1.6) : 0;

    const cartEl = document.getElementById("rolling-cart");
    if (cartEl) {
      cartEl.style.bottom = `${bottomPct.toFixed(2)}%`;
      cartEl.style.transform = `translateX(-50%) translateY(${tileBumpPx.toFixed(1)}px) scale(${scale.toFixed(3)}) rotate(${swayDeg.toFixed(2)}deg)`;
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

    // 3. Real 3D World Globe rotation physics (visible continuous spin!)
    if (Math.abs(globeVel) > 0.004) {
      globeAngle += globeVel * dt * 60;
      globeVel *= Math.pow(0.972, dt * 60);
      drawGlobe3D();
    }

    // 3b. Live Real-Time Classroom Wall Clock + Cohesive International/Pride Flag Banner + Sharpener + Window Shades + Overhead Projector + Living 2.5D Actors + Room Lighting!
    drawWallClock();
    drawIntlBanner(nowMs / 1000);
    drawSharpener(dt);
    updateWindowShadesAndLighting(dt, nowMs / 1000);
    updateOverheadCart(dt, nowMs / 1000);
    updateClassroomActors(dt, nowMs / 1000);
    updateLiveBoardDerivation(dt);

    // 4. CRT Snow Static flicker on tape insert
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

  let classroomAssetsReady = false;
  function ensureClassroomReady() {
    const curtain = document.getElementById("classroom-load-curtain");
    const fill = document.getElementById("clc-fill");
    if (!curtain) return Promise.resolve();
    if (classroomAssetsReady) {
      curtain.classList.add("ready");
      return Promise.resolve();
    }
    curtain.classList.remove("ready");
    const imgs = Array.from(document.querySelectorAll("#vhs-stage .classroom-bg, #class-cast-layer .native-seat img.seat-back, #vhs-stage .cart-art"));
    let done = 0;
    const total = Math.max(1, imgs.length);
    const tick = () => {
      done++;
      if (fill) fill.style.width = `${Math.min(100, Math.round(14 + 86 * (done / total)))}%`;
    };
    const waits = imgs.map(im => {
      if (im.complete && im.naturalWidth > 0) { tick(); return Promise.resolve(); }
      return new Promise(res => {
        const fin = () => { tick(); res(); };
        if (typeof im.decode === "function") im.decode().then(fin).catch(fin);
        else { im.addEventListener("load", fin, { once: true }); im.addEventListener("error", fin, { once: true }); }
      });
    });
    // Safety timeout (max 1.1s) so curtain never lingers on a flaky mobile connection
    return Promise.race([
      Promise.all(waits),
      new Promise(res => setTimeout(res, 1100))
    ]).then(() => {
      classroomAssetsReady = true;
      if (fill) fill.style.width = "100%";
      curtain.classList.add("ready");
      setTimeout(() => { curtain.style.display = "none"; }, 340);
      // Warm all 8 smiling hover-glance WebPs (~200 KB total) right after first paint with zero-blink onload flag!
      setTimeout(() => {
        Object.keys(NATIVE_SEAT_BOXES).forEach(id => {
          const seatEl = document.getElementById(`seat-${id}`);
          const gImg = seatEl ? seatEl.querySelector("img.seat-glance") : null;
          if (gImg && !gImg.getAttribute("src")) {
            gImg.onload = () => { if (seatEl) seatEl.classList.add("glance-loaded"); };
            gImg.src = `${BASE}/assets/classroom_seats/${NATIVE_SEAT_BOXES[id].glance}?v=20261231c`;
            if (gImg.complete && gImg.naturalWidth > 0 && seatEl) seatEl.classList.add("glance-loaded");
          }
        });
      }, 250);
    });
  }

  function openTV(initialTape = "area") {
    mount();
    initClassroomActors();
    syncPropLayerRect();
    drawGlobe3D();
    tape = TAPES[initialTape] ? initialTape : "area";
    mode = "video";
    zoomed = false;
    cartParked = false;
    open = true;
    window.__CORR_MODAL_OPEN__ = true;

    depthZ = 0.0;
    lastFrameMs = performance.now();

    document.getElementById("vhs-camera").classList.remove("zoomed");
    syncZoomBtnUI();
    syncCartParkUI();
    document.getElementById("globe-toast").classList.remove("show");
    document.getElementById("vhs-stage").classList.add("show");
    if (window.CorrAudio) CorrAudio.stopVoice();

    const vid = document.getElementById("vhs-video");
    if (vid) { vid.pause(); vid.removeAttribute("src"); vid.load(); }

    updateModeUI();
    updateTapeButtons();

    if (insertTimer) clearTimeout(insertTimer);
    ensureClassroomReady().then(() => {
      if (!open) return;
      startRollTo(1.0, 450, 2000);
      insertTimer = setTimeout(() => { if (open && !cartParked) triggerTapeInsertAnimation(tape); }, 2600);
    });

    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(loop);
  }

  function updateTapeButtons() {
    Object.keys(TAPES).forEach(k => {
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
    ovhZoom = false;
    document.getElementById("vhs-camera").classList.remove("zoomed", "zoomed-ovh");
    document.getElementById("vhs-stage").classList.remove("ovh-zoom-active");
    document.getElementById("prop-modal-bg").classList.remove("show");
    document.getElementById("globe-toast").classList.remove("show");
    startRollTo(0.0, 0, 580);
    setTimeout(() => {
      open = false;
      window.__CORR_MODAL_OPEN__ = false;
      if (rafId) cancelAnimationFrame(rafId);
      const st = document.getElementById("vhs-stage");
      if (st) st.classList.remove("show");
    }, 620);
  }

  function drawWallClock() {
    const c = document.getElementById("wall-clock-cv");
    if (!c) return;
    const ctx = c.getContext("2d");
    const w = c.width, h = c.height, cx = w / 2, cy = h / 2, r = w * 0.46;
    ctx.clearRect(0, 0, w, h);

    // Outer charcoal schoolhouse bezel + warm cream dial matching classroom sunlight
    ctx.fillStyle = "#2f3134";
    ctx.beginPath(); ctx.arc(cx, cy, r + 4, 0, Math.PI * 2); ctx.fill();
    const dialG = ctx.createRadialGradient(cx - 8, cy - 8, 6, cx, cy, r);
    dialG.addColorStop(0, "#fdf8e6");
    dialG.addColorStop(1, "#e7dcc0");
    ctx.fillStyle = dialG;
    ctx.beginPath(); ctx.arc(cx, cy, r - 3, 0, Math.PI * 2); ctx.fill();

    // 60 minute ticks + 12 numerals
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
      const major = i % 5 === 0;
      ctx.strokeStyle = major ? "#2b2d30" : "rgba(43,45,48,0.45)";
      ctx.lineWidth = major ? 2.4 : 1.1;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * (r - (major ? 10 : 7)), cy + Math.sin(a) * (r - (major ? 10 : 7)));
      ctx.lineTo(cx + Math.cos(a) * (r - 4), cy + Math.sin(a) * (r - 4));
      ctx.stroke();
    }
    ctx.fillStyle = "#232528";
    ctx.font = "bold 13px -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    for (let n = 1; n <= 12; n++) {
      const a = (n / 12) * Math.PI * 2 - Math.PI / 2;
      ctx.fillText(String(n), cx + Math.cos(a) * (r - 20), cy + Math.sin(a) * (r - 20));
    }

    // Real user local time (e.g. Eastern Time)
    const now = new Date();
    const sec = now.getSeconds() + now.getMilliseconds() / 1000;
    const min = now.getMinutes() + sec / 60;
    const hr = (now.getHours() % 12) + min / 60;

    // Hour hand
    const hAng = (hr / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = "#1f2124"; ctx.lineWidth = 4.5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(hAng) * (r * 0.50), cy + Math.sin(hAng) * (r * 0.50)); ctx.stroke();

    // Minute hand
    const mAng = (min / 60) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = "#1f2124"; ctx.lineWidth = 3.2;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(mAng) * (r * 0.72), cy + Math.sin(mAng) * (r * 0.72)); ctx.stroke();

    // Red second hand
    const sAng = (Math.floor(sec) / 60) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = "#c9302c"; ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(cx - Math.cos(sAng) * 10, cy - Math.sin(sAng) * 10);
    ctx.lineTo(cx + Math.cos(sAng) * (r * 0.78), cy + Math.sin(sAng) * (r * 0.78));
    ctx.stroke();

    // Center cap
    ctx.fillStyle = "#232528";
    ctx.beginPath(); ctx.arc(cx, cy, 4.2, 0, Math.PI * 2); ctx.fill();
  }

  function drawIntlBanner(sec) {
    const c = document.getElementById("intl-banner-cv");
    if (!c) return;
    const ctx = c.getContext("2d");
    const w = c.width, h = c.height;
    ctx.clearRect(0, 0, w, h);

    // Full 20-flag two-swag Global & Pride classroom garland draping on BOTH sides of the wall clock!
    // Muted warm gouache paper/fabric palette matching the sunlit 1990s classroom art style.
    const leftSwag = ["us", "ca", "mx", "br", "ar", "gb", "fr", "pride"];
    const rightSwag = ["pride", "de", "it", "es", "ua", "pl", "ng", "ke", "in", "jp", "kr", "au"];

    function drawOneFlag(kind, fw, fh) {
      const x = -fw / 2, y = 1;
      if (kind === "pride") {
        ["#c94a44", "#d98236", "#d9be48", "#4d9458", "#3f72a8", "#7d5494"].forEach((col, k) => {
          ctx.fillStyle = col; ctx.fillRect(x, y + k * (fh / 6), fw, fh / 6 + 0.6);
        });
      } else if (kind === "us") {
        for (let k = 0; k < 7; k++) { ctx.fillStyle = k % 2 === 0 ? "#b5423d" : "#f2ead8"; ctx.fillRect(x, y + k * (fh / 7), fw, fh / 7 + 0.5); }
        ctx.fillStyle = "#2d4c85"; ctx.fillRect(x, y, fw * 0.45, fh * 0.54);
      } else if (kind === "ca") {
        ctx.fillStyle = "#b8403b"; ctx.fillRect(x, y, fw * 0.27, fh); ctx.fillRect(x + fw * 0.73, y, fw * 0.27, fh);
        ctx.fillStyle = "#f2ead8"; ctx.fillRect(x + fw * 0.27, y, fw * 0.46, fh);
        ctx.fillStyle = "#b8403b"; ctx.beginPath(); ctx.arc(0, y + fh / 2, 3.6, 0, Math.PI * 2); ctx.fill();
      } else if (kind === "mx") {
        ["#3d7a52", "#f2ead8", "#b5403b"].forEach((col, k) => { ctx.fillStyle = col; ctx.fillRect(x + k * (fw / 3), y, fw / 3 + 0.6, fh); });
        ctx.fillStyle = "#7a5735"; ctx.beginPath(); ctx.arc(0, y + fh / 2, 2.5, 0, Math.PI * 2); ctx.fill();
      } else if (kind === "br") {
        ctx.fillStyle = "#3c8551"; ctx.fillRect(x, y, fw, fh);
        ctx.fillStyle = "#d9ba43"; ctx.beginPath(); ctx.moveTo(0, y + 3); ctx.lineTo(fw * 0.36, y + fh / 2); ctx.lineTo(0, y + fh - 3); ctx.lineTo(-fw * 0.36, y + fh / 2); ctx.closePath(); ctx.fill();
        ctx.fillStyle = "#2d4c85"; ctx.beginPath(); ctx.arc(0, y + fh / 2, 4, 0, Math.PI * 2); ctx.fill();
      } else if (kind === "ar") {
        ["#6fa8d6", "#f2ead8", "#6fa8d6"].forEach((col, k) => { ctx.fillStyle = col; ctx.fillRect(x, y + k * (fh / 3), fw, fh / 3 + 0.6); });
        ctx.fillStyle = "#d9a938"; ctx.beginPath(); ctx.arc(0, y + fh / 2, 2.8, 0, Math.PI * 2); ctx.fill();
      } else if (kind === "gb") {
        ctx.fillStyle = "#2d4c85"; ctx.fillRect(x, y, fw, fh);
        ctx.strokeStyle = "#f2ead8"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + fw, y + fh); ctx.moveTo(x + fw, y); ctx.lineTo(x, y + fh); ctx.stroke();
        ctx.fillStyle = "#f2ead8"; ctx.fillRect(-3.2, y, 6.4, fh); ctx.fillRect(x, y + fh / 2 - 3.2, fw, 6.4);
        ctx.fillStyle = "#b8403b"; ctx.fillRect(-1.8, y, 3.6, fh); ctx.fillRect(x, y + fh / 2 - 1.8, fw, 3.6);
      } else if (kind === "fr") {
        ["#36558f", "#f2ead8", "#b84440"].forEach((col, k) => { ctx.fillStyle = col; ctx.fillRect(x + k * (fw / 3), y, fw / 3 + 0.6, fh); });
      } else if (kind === "de") {
        ["#2f2d2a", "#b83c34", "#d9b445"].forEach((col, k) => { ctx.fillStyle = col; ctx.fillRect(x, y + k * (fh / 3), fw, fh / 3 + 0.6); });
      } else if (kind === "it") {
        ["#3c8252", "#f2ead8", "#b84440"].forEach((col, k) => { ctx.fillStyle = col; ctx.fillRect(x + k * (fw / 3), y, fw / 3 + 0.6, fh); });
      } else if (kind === "es") {
        ctx.fillStyle = "#b8403b"; ctx.fillRect(x, y, fw, fh);
        ctx.fillStyle = "#d9ba43"; ctx.fillRect(x, y + fh * 0.25, fw, fh * 0.5);
      } else if (kind === "ua") {
        ctx.fillStyle = "#487bb0"; ctx.fillRect(x, y, fw, fh / 2);
        ctx.fillStyle = "#d9ba43"; ctx.fillRect(x, y + fh / 2, fw, fh / 2);
      } else if (kind === "pl") {
        ctx.fillStyle = "#f2ead8"; ctx.fillRect(x, y, fw, fh / 2);
        ctx.fillStyle = "#b8403b"; ctx.fillRect(x, y + fh / 2, fw, fh / 2);
      } else if (kind === "ng") {
        ["#3c8252", "#f2ead8", "#3c8252"].forEach((col, k) => { ctx.fillStyle = col; ctx.fillRect(x + k * (fw / 3), y, fw / 3 + 0.6, fh); });
      } else if (kind === "ke") {
        ["#2f2d2a", "#b5403b", "#3d7a52"].forEach((col, k) => { ctx.fillStyle = col; ctx.fillRect(x, y + k * (fh / 3), fw, fh / 3 + 0.6); });
      } else if (kind === "in") {
        ["#d47f3b", "#f2ead8", "#468252"].forEach((col, k) => { ctx.fillStyle = col; ctx.fillRect(x, y + k * (fh / 3), fw, fh / 3 + 0.6); });
        ctx.strokeStyle = "#2d4c85"; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.arc(0, y + fh / 2, 3, 0, Math.PI * 2); ctx.stroke();
      } else if (kind === "jp") {
        ctx.fillStyle = "#f2ead8"; ctx.fillRect(x, y, fw, fh);
        ctx.fillStyle = "#b83b3b"; ctx.beginPath(); ctx.arc(0, y + fh / 2, 5.5, 0, Math.PI * 2); ctx.fill();
      } else if (kind === "kr") {
        ctx.fillStyle = "#f2ead8"; ctx.fillRect(x, y, fw, fh);
        ctx.fillStyle = "#b8403b"; ctx.beginPath(); ctx.arc(0, y + fh / 2, 4.8, Math.PI, 0); ctx.fill();
        ctx.fillStyle = "#2d4c85"; ctx.beginPath(); ctx.arc(0, y + fh / 2, 4.8, 0, Math.PI); ctx.fill();
      } else if (kind === "au") {
        ctx.fillStyle = "#2d4c85"; ctx.fillRect(x, y, fw, fh);
        ctx.fillStyle = "#b8403b"; ctx.fillRect(x, y, fw * 0.42, fh * 0.45);
        ctx.fillStyle = "#f2ead8"; ctx.beginPath(); ctx.arc(fw * 0.24, y + fh * 0.62, 2.2, 0, Math.PI * 2); ctx.fill();
      }
    }

    function renderSwag(list, sx0, sx1, yPin, sag) {
      const sy = u => yPin + 4 * sag * u * (1 - u);
      ctx.strokeStyle = "rgba(82, 58, 34, 0.22)"; ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i <= 28; i++) { const u = i / 28; const x = sx0 + u * (sx1 - sx0), y = sy(u) + 4; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
      ctx.stroke();
      ctx.strokeStyle = "#7a5e42"; ctx.lineWidth = 1.8;
      ctx.beginPath();
      for (let i = 0; i <= 28; i++) { const u = i / 28; const x = sx0 + u * (sx1 - sx0), y = sy(u); if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }
      ctx.stroke();
      [sx0, sx1].forEach(px => { ctx.fillStyle = "#b58b4c"; ctx.beginPath(); ctx.arc(px, yPin, 3.2, 0, Math.PI * 2); ctx.fill(); });

      const fw = 32, fh = 23;
      list.forEach((kind, idx) => {
        const u = (idx + 0.5) / list.length;
        const fx = sx0 + u * (sx1 - sx0), fy = sy(u);
        const slope = Math.atan2(4 * sag * (1 - 2 * u), (sx1 - sx0));
        const sway = Math.sin(sec * 1.45 + idx * 0.65) * 0.032;
        ctx.save(); ctx.translate(fx, fy); ctx.rotate(slope * 0.62 + sway);
        ctx.fillStyle = "rgba(72, 52, 32, 0.20)"; ctx.fillRect(-fw / 2 + 2, 3.5, fw, fh);
        ctx.save(); ctx.beginPath(); ctx.rect(-fw / 2, 1, fw, fh); ctx.clip();
        drawOneFlag(kind, fw, fh);
        ctx.fillStyle = "rgba(255, 232, 185, 0.14)"; ctx.fillRect(-fw / 2, 1, fw, fh);
        ctx.restore();
        ctx.strokeStyle = "rgba(72, 50, 30, 0.55)"; ctx.lineWidth = 1.1; ctx.strokeRect(-fw / 2, 1, fw, fh);
        ctx.restore();
      });
    }

    // Left swag (between USA flag & wall clock) + Right swag (between wall clock & right corner)
    renderSwag(leftSwag, 10, 278, 12, 20);
    renderSwag(rightSwag, 412, w - 10, 12, 24);
  }

  function drawSharpener(dt) {
    const c = document.getElementById("sharpener-cv");
    if (!c) return;
    const ctx = c.getContext("2d");
    const w = c.width, h = c.height;
    ctx.clearRect(0, 0, w, h);

    if (sharpSpin > 0) {
      sharpSpin = Math.max(0, sharpSpin - dt);
      sharpAngle += dt * 19.0;
      if (Math.random() < 0.6) {
        sharpShavings.push({ x: 56 + (Math.random() - 0.5) * 16, y: 88, vx: (Math.random() - 0.5) * 26, vy: 34 + Math.random() * 24, life: 0.7 });
      }
    }
    for (let i = sharpShavings.length - 1; i >= 0; i--) {
      const p = sharpShavings[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      if (p.life <= 0) sharpShavings.splice(i, 1);
    }

    // Warm sunlit wall shadow matching the gouache classroom style
    ctx.save();
    ctx.fillStyle = "rgba(62, 44, 22, 0.24)";
    ctx.beginPath(); ctx.ellipse(58, 72, 34, 26, 0.12, 0, Math.PI * 2); ctx.fill();

    // Vintage wall-mounted brass/aged-tan mounting flange
    ctx.fillStyle = "#8a7558";
    ctx.strokeStyle = "#3f3222"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(74, 34, 16, 52, 5); ctx.fill(); ctx.stroke();

    // Classic Boston schoolhouse vacuum-housing (warm brushed pewter & cream matching sunlit classroom!)
    const bodyG = ctx.createLinearGradient(26, 32, 26, 86);
    bodyG.addColorStop(0, "#d8cbb3");
    bodyG.addColorStop(0.5, "#a99980");
    bodyG.addColorStop(1, "#6b5d49");
    ctx.fillStyle = bodyG;
    ctx.strokeStyle = "#3b2f21"; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.roundRect(24, 36, 54, 48, [20, 7, 7, 20]); ctx.fill(); ctx.stroke();

    // Shavings receptacle collar & dial
    ctx.strokeStyle = "rgba(59,47,33,0.55)"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(56, 37); ctx.lineTo(56, 83); ctx.stroke();
    ctx.fillStyle = "#3b2f21";
    ctx.beginPath(); ctx.arc(32, 60, 4.5, 0, Math.PI * 2); ctx.fill();

    // Yellow #2 pencil inserting cleanly from the left while sharpening!
    if (sharpSpin > 0) {
      const vib = Math.sin(sharpAngle * 2.5) * 1.5;
      ctx.fillStyle = "#e5a02c";
      ctx.strokeStyle = "#4d3310"; ctx.lineWidth = 1.4;
      ctx.fillRect(2, 55 + vib, 30, 10); ctx.strokeRect(2, 55 + vib, 30, 10);
      ctx.fillStyle = "#d97a8a";
      ctx.fillRect(0, 55 + vib, 7, 10);
    }

    // Spinning aged-nickel crank arm & dark wooden knob
    const hx = 64, hy = 60;
    const kx = hx + Math.cos(sharpAngle) * 18;
    const ky = hy + Math.sin(sharpAngle) * 22;
    ctx.strokeStyle = "#e6dfd0"; ctx.lineWidth = 4.2; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(kx, ky); ctx.stroke();
    ctx.strokeStyle = "#3b2f21"; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.fillStyle = "#3b2f21";
    ctx.beginPath(); ctx.arc(kx, ky, 6.8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#c9bca5"; ctx.lineWidth = 1.4; ctx.stroke();

    // Falling cedar wood shavings
    sharpShavings.forEach(p => {
      ctx.fillStyle = `rgba(196, 134, 62, ${Math.max(0, p.life / 0.7).toFixed(2)})`;
      ctx.beginPath(); ctx.ellipse(p.x, p.y, 4, 2, p.life * 6, 0, Math.PI * 2); ctx.fill();
    });
    ctx.restore();
  }

  function initWallChalkboard() {
    const cv = document.getElementById("board-live-cv");
    if (!cv || cv._bound) return;
    cv._bound = true;
    const ctx = cv.getContext("2d");

    const pt = ev => {
      const r = cv.getBoundingClientRect();
      return { x: (ev.clientX - r.left) * (cv.width / r.width), y: (ev.clientY - r.top) * (cv.height / r.height) };
    };
    const drawChalkStroke = (a, b) => {
      ctx.save();
      ctx.strokeStyle = chalkColor;
      ctx.lineWidth = 3.8;
      ctx.lineCap = "round";
      ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      for (let i = 0; i < 6; i++) {
        ctx.fillStyle = chalkColor;
        ctx.globalAlpha = 0.25 + Math.random() * 0.35;
        const u = Math.random();
        ctx.fillRect(a.x + (b.x - a.x) * u + (Math.random() - 0.5) * 5, a.y + (b.y - a.y) * u + (Math.random() - 0.5) * 5, 1.8, 1.8);
      }
      ctx.restore();
    };
    cv.addEventListener("pointerdown", ev => {
      ev.stopPropagation();
      // Auto-reveal the on-wall chalk tray bar when user draws directly on the board!
      const cb = document.getElementById("vhs-chalk-bar");
      if (cb) cb.classList.add("show");
      chalkDrawing = true;
      chalkLast = pt(ev);
      cv.setPointerCapture(ev.pointerId);
      drawChalkStroke(chalkLast, { x: chalkLast.x + 0.5, y: chalkLast.y + 0.5 });
    });
    cv.addEventListener("pointermove", ev => {
      if (!chalkDrawing) return;
      const p = pt(ev);
      drawChalkStroke(chalkLast, p);
      chalkLast = p;
    });
    cv.addEventListener("pointerup", () => { chalkDrawing = false; });
    cv._clearBoard = () => ctx.clearRect(0, 0, cv.width, cv.height);
  }

  function initChalkboardCanvas() { initWallChalkboard(); }

  window.addEventListener("DOMContentLoaded", () => {
    const q = new URLSearchParams(window.location.search).get("vhs");
    if (q && TAPES[q]) setTimeout(() => openTV(q), 120);
  });

  return {
    open: openTV,
    close,
    insertTape(t) {
      tape = TAPES[t] ? t : "area";
      if (ovhOpen) this.toggleOverhead();
      const tvCart = document.getElementById("rolling-cart");
      if (tvCart) tvCart.classList.remove("ovh-stowed");
      if (cartParked) { cartParked = false; startRollTo(1.0, 0, 1200); document.getElementById("btn-vhs-park").textContent = "↕ Park Cart Back"; }
      updateTapeButtons();
      renderLabControls();
      triggerTapeInsertAnimation(tape);
      if (activeSpeakerId === "anthony") showAnthonyAvSpeech();
    },
    setMode(m) {
      mode = m;
      playFoley("tap", 0.5);
      updateModeUI();
    },
    toggleZoom() {
      if (ovhOpen) {
        this.toggleOvhZoom();
        return;
      }
      const tvCart = document.getElementById("rolling-cart");
      if (tvCart && tvCart.classList.contains("ovh-stowed")) {
        tvCart.classList.remove("ovh-stowed");
        cartParked = false;
        startRollTo(1.0, 0, 1100);
        syncCartParkUI();
      } else if (cartParked) {
        cartParked = false;
        startRollTo(1.0, 0, 1100);
        syncCartParkUI();
      }
      zoomed = !zoomed;
      document.getElementById("vhs-camera").classList.toggle("zoomed", zoomed);
      syncZoomBtnUI();
      playFoley("tap", 0.45);
    },
    togglePark() {
      const tvCart = document.getElementById("rolling-cart");
      if (tvCart && tvCart.classList.contains("ovh-stowed")) {
        tvCart.classList.remove("ovh-stowed");
        cartParked = false;
        startRollTo(1.0, 0, 1200);
        syncCartParkUI();
        return;
      }
      cartParked = !cartParked;
      if (zoomed) {
        zoomed = false;
        document.getElementById("vhs-camera").classList.remove("zoomed");
        syncZoomBtnUI();
      }
      startRollTo(cartParked ? 0.0 : 1.0, 0, 1400);
      syncCartParkUI();
    },
    _clickIntlBanner() {
      playFoley("tap", 0.5);
      const gt = document.getElementById("globe-toast");
      if (gt) {
        gt.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <strong style="font-size:15px;color:#ffd166;">🌍🏳️‍🌈 Global Corrosion Community</strong>
            <button style="background:none;border:none;color:#94a3b8;font-size:18px;cursor:pointer;" onclick="document.getElementById('globe-toast').classList.remove('show')">✕</button>
          </div>
          <div style="font-size:12.5px;color:#38d6ff;font-weight:800;margin-bottom:6px;">Science &amp; Engineering Belong to Everyone</div>
          <div style="font-size:13px;line-height:1.5;color:#e2e8f0;">Electrochemistry has no borders: Marcel Pourbaix (Belgium), Ulick Evans (UK), Julius Tafel (Switzerland/Germany), Mars Fontana (Ohio State), and engineers of every background worldwide collaborate to keep bridges, clean water, medicine, and spacecraft safe from corrosion!</div>
        `;
        gt.classList.add("show");
      }
    },
    _clickSharpener() {
      sharpSpin = 1.65;
      sharpCount++;
      playFoley("sharpener", 0.62);
      const gt = document.getElementById("globe-toast");
      if (gt) {
        gt.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <strong style="font-size:15px;color:#ffd166;">✏️ Wall-Mounted Crank Sharpener (#${sharpCount})</strong>
            <button style="background:none;border:none;color:#94a3b8;font-size:18px;cursor:pointer;" onclick="document.getElementById('globe-toast').classList.remove('show')">✕</button>
          </div>
          <div style="font-size:12.5px;color:#38d6ff;font-weight:700;margin-bottom:6px;">Freshly Sharpened #2 Pencil · Helical Tool-Steel Burrs</div>
          <div style="font-size:13px;line-height:1.5;color:#e2e8f0;">Those spiral cutters are <b>hardened high-carbon tool steel</b> (HRC ~62) so they stay razor-sharp — unlike stainless steel, they lack 11%+ Cr, so dry indoor air and graphite/wood oils are all that keep them from rusting!</div>
        `;
        gt.classList.add("show");
      }
    },
    _openChalkboard() {
      playFoley("tap", 0.5);
      const cb = document.getElementById("vhs-chalk-bar");
      const btn = document.getElementById("btn-chalk-mode");
      const nowOpen = cb ? !cb.classList.contains("show") : true;
      if (cb) cb.classList.toggle("show", nowOpen);
      if (btn) btn.classList.toggle("active", nowOpen);
      // Smoothly park the AV cart aside/back so the real green chalkboard is wide open to draw on!
      if (nowOpen && !cartParked) {
        cartParked = true;
        if (zoomed) { zoomed = false; document.getElementById("vhs-camera").classList.remove("zoomed"); document.getElementById("btn-vhs-zoom").textContent = "⤢ Zoom Into TV"; }
        startRollTo(0.0, 0, 950);
        syncCartParkUI();
      }
      initWallChalkboard();
    },
    _setChalk(col, btn) {
      chalkColor = col;
      document.querySelectorAll(".chalk-swatch").forEach(b => b.classList.remove("active"));
      if (btn) btn.classList.add("active");
      playFoley("tap", 0.35);
    },
    _eraseChalk() {
      const cv = document.getElementById("board-live-cv");
      if (cv && cv._clearBoard) cv._clearBoard();
      playFoley("chalkWipe", 0.55);
    },
    _stampChalk(kind) {
      const cv = document.getElementById("board-live-cv");
      if (!cv) return;
      const ctx = cv.getContext("2d");
      playFoley("tap", 0.45);
      ctx.save();
      ctx.strokeStyle = "rgba(248,250,252,0.88)";
      ctx.fillStyle = "rgba(255,209,102,0.94)";
      ctx.lineWidth = 2.4;
      ctx.font = "bold 15px Georgia, serif";
      if (kind === "evans") {
        ctx.beginPath(); ctx.moveTo(45, 42); ctx.lineTo(45, 255); ctx.lineTo(300, 255); ctx.stroke();
        ctx.fillText("E (V)", 12, 54); ctx.fillText("log₁₀(I)", 242, 282);
        ctx.strokeStyle = "#ff9b54"; ctx.beginPath(); ctx.moveTo(64, 232); ctx.lineTo(275, 92); ctx.stroke();
        ctx.strokeStyle = "#59c8ff"; ctx.beginPath(); ctx.moveTo(64, 82); ctx.lineTo(275, 218); ctx.stroke();
        ctx.fillStyle = "#ffd166"; ctx.fillText("Anode (Fe → Fe²⁺)", 150, 82);
        ctx.fillStyle = "#7be6ff"; ctx.fillText("Cathode (O₂ ORR)", 150, 238);
      } else if (kind === "pourbaix") {
        ctx.beginPath(); ctx.moveTo(45, 42); ctx.lineTo(45, 255); ctx.lineTo(310, 255); ctx.stroke();
        ctx.fillText("E", 20, 56); ctx.fillText("pH (0→14)", 225, 282);
        ctx.setLineDash([6, 4]); ctx.strokeStyle = "#7be6ff";
        ctx.beginPath(); ctx.moveTo(52, 85); ctx.lineTo(295, 165); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(52, 160); ctx.lineTo(295, 240); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillText("(b) O₂/H₂O (-59 mV/pH)", 92, 92);
        ctx.fillText("(a) H⁺/H₂ (-59 mV/pH)", 92, 235);
      } else if (kind === "faraday") {
        ctx.fillStyle = "#f8fafc"; ctx.font = "bold 17px Georgia, serif";
        ctx.fillText("Faraday:  m = (I·t·M) / (n·F)", 330, 88);
        ctx.fillStyle = "#ffd166"; ctx.font = "bold 16px Georgia, serif";
        ctx.fillText("Product Rule: log(I) = log(i) + log(A)", 330, 148);
        drawSubText(ctx, "Stern-Geary:  R", "p", " = B / i", 330, 208, 16, "#7be6ff", "left");
        drawSubText(ctx, "", "corr", "", 542, 208, 16, "#7be6ff", "left");
      }
      ctx.restore();
    },
    _clickClock() {
      playFoley("tap", 0.5);
      const now = new Date();
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "Local Time";
      const str = now.toLocaleTimeString([], { hour: "numeric", minute: "2-digit", second: "2-digit", timeZoneName: "short" });
      const gt = document.getElementById("globe-toast");
      if (gt) {
        gt.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <strong style="font-size:15px;color:#ffd166;">🕒 Classroom Wall Clock (Live)</strong>
            <button style="background:none;border:none;color:#94a3b8;font-size:18px;cursor:pointer;" onclick="document.getElementById('globe-toast').classList.remove('show')">✕</button>
          </div>
          <div style="font-size:14px;color:#38d6ff;font-weight:800;margin-bottom:6px;">${str} · ${tz}</div>
          <div style="font-size:13px;line-height:1.5;color:#e2e8f0;">Synced live to your computer's local clock. In Faraday's Law (<b>m = I·t·M / nF</b>), time <b>t</b> runs non-stop — every second an unprotected anode sits in seawater, metal keeps dissolving!</div>
        `;
        gt.classList.add("show");
      }
    },
    _clickGlobe() {
      globeVel = 0.24; // visible 3+ second continental rotation with inertia!
      hotspotIdx++;
      playFoley("globeSpin", 0.35);
      const h = HOTSPOTS[hotspotIdx % HOTSPOTS.length];
      const gt = document.getElementById("globe-toast");
      if (gt) {
        gt.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <strong style="font-size:15px;color:#ffd166;">🌍 ${h.name}</strong>
            <button style="background:none;border:none;color:#94a3b8;font-size:18px;cursor:pointer;" onclick="document.getElementById('globe-toast').classList.remove('show')">✕</button>
          </div>
          <div style="font-size:12.5px;color:#38d6ff;font-weight:700;margin-bottom:6px;">${h.chem}</div>
          <div style="font-size:13.5px;line-height:1.5;color:#e2e8f0;margin-bottom:10px;">${h.note}</div>
          <button class="v-btn cyan" onclick="CorrVHSTV._clickGlobe()">Spin Again (${(hotspotIdx % HOTSPOTS.length) + 1}/${HOTSPOTS.length})</button>
        `;
        gt.classList.add("show");
      }
    },
    _openProp: openProp,
    _closeProp() {
      const bg = document.getElementById("prop-modal-bg");
      if (bg) bg.classList.remove("show");
      playFoley("tap", 0.4);
    },
    _selectEl(sym) {
      playFoley("tap", 0.45);
      renderPeriodicModal(sym);
    },
    _setGalv(which, val) {
      if (which === "a") galvA = val; else galvB = val;
      playFoley("tap", 0.45);
      renderGalvanicModal();
    },
    _labSet(k, v) {
      L[k] = v;
      renderLabControls();
    },
    toggleLights(forceOff) {
      const next = typeof forceOff === "boolean" ? forceOff : !roomLightsOff;
      if (next === roomLightsOff) return;
      roomLightsOff = next;
      playFoley("windowShade", 0.58);
      setTimeout(() => playFoley("lightSwitch", 0.65), 240);
      const btn = document.getElementById("btn-room-lights");
      if (btn) {
        btn.classList.toggle("active", roomLightsOff);
        btn.textContent = roomLightsOff ? "☀️ Lights On & Shades Up" : "💡 Lights & Shades";
      }
    },
    toggleOverhead() {
      ovhOpen = !ovhOpen;
      const drop = document.getElementById("ovh-screen-drop");
      const beam = document.getElementById("ovh-beam-svg");
      const cart = document.getElementById("ovh-cart");
      const bar = document.getElementById("vhs-ovh-bar");
      const btn = document.getElementById("btn-ovh-mode");
      const vid = document.getElementById("vhs-video");
      const ovhVid = document.getElementById("ovh-manim-video");

      if (ovhOpen) {
        if (vid && !vid.paused) vid.pause();
        // Roll CRT cart cleanly off-stage left so it NEVER pokes under the pull-down screen!
        cartParked = true;
        if (zoomed) { zoomed = false; document.getElementById("vhs-camera").classList.remove("zoomed"); document.getElementById("btn-vhs-zoom").textContent = "⤢ Zoom Into TV"; }
        const tvCart = document.getElementById("rolling-cart");
        if (tvCart) tvCart.classList.add("ovh-stowed");
        const pk = document.getElementById("btn-vhs-park");
        if (pk) pk.textContent = "▶ Roll TV Cart Forward";
        const cb = document.getElementById("vhs-chalk-bar");
        if (cb) cb.classList.remove("show");

        // Authentic classroom theater: pull window shades DOWN + CLACK ceiling lights OFF + roll projector out from back center!
        this.toggleLights(true);
        playFoley("screenPull", 0.65);
        playFoley("cartRoll", 0.44);
        setTimeout(() => { if (ovhOpen) playFoley("projOn", 0.55); }, 420);
        if (drop) drop.classList.add("down");
        if (beam) beam.classList.add("on");
        if (cart) cart.classList.add("show");
        if (bar) bar.classList.add("show");
        if (btn) btn.classList.add("teal");
        ovhLesson.step = 1;
        ovhLesson.stepTime = 0;
        ovhLesson.sheetDropT = 0;
        ovhLesson.revealY = 0.54;
        ovhLesson.quizChoice = null;
        initOvhDraw();
        syncZoomBtnUI();
        syncCartParkUI();
        renderOvhControls();
        updateClassroomPresenter();
      } else {
        ovhZoom = false;
        document.getElementById("vhs-camera").classList.remove("zoomed-ovh");
        document.getElementById("vhs-stage").classList.remove("ovh-zoom-active");
        // Keep CRT cart stowed cleanly out of the aisle while speaker walks back to seat!
        if (ovhVid && !ovhVid.paused) ovhVid.pause();
        this.toggleLights(false);
        playFoley("screenPull", 0.45);
        playFoley("cartRoll", 0.36);
        if (drop) drop.classList.remove("down");
        if (beam) beam.classList.remove("on");
        if (cart) cart.classList.remove("show");
        if (bar) bar.classList.remove("show");
        if (btn) btn.classList.remove("teal");
        syncZoomBtnUI();
        syncCartParkUI();
        if (activeSpeakerId && ["fontana", "easley", "blodgett", "hawkins"].includes(activeSpeakerId)) {
          sendActorToSeat(activeSpeakerId);
          activeSpeakerId = null;
        }
        const box = document.getElementById("inroom-speech");
        if (box) box.classList.remove("show");
      }
    },
    toggleOvhZoom() {
      if (!ovhOpen) return;
      ovhZoom = !ovhZoom;
      document.getElementById("vhs-camera").classList.toggle("zoomed-ovh", ovhZoom);
      document.getElementById("vhs-stage").classList.toggle("ovh-zoom-active", ovhZoom);
      playFoley("tap", 0.45);
      syncZoomBtnUI();
      renderOvhControls();
    },
    setOvhSheet(idx) {
      ovhSheetIdx = idx;
      ovhSubMode = "sheet";
      ovhLesson.sheetDropT = 0;
      ovhLesson.step = 1;
      ovhLesson.stepTime = 0;
      ovhLesson.revealY = 0.56;
      ovhLesson.inhibitorOn = false;
      ovhLesson.quizChoice = null;
      const ovhVid = document.getElementById("ovh-manim-video");
      const shCv = document.getElementById("ovh-sheet-cv");
      const drCv = document.getElementById("ovh-draw-cv");
      if (ovhVid) { ovhVid.pause(); ovhVid.style.display = "none"; }
      if (shCv) shCv.style.display = "block";
      if (drCv) drCv.style.pointerEvents = "auto";
      playFoley("tap", 0.5);
      // Trigger active overhead speaker's physical acetate-placement motion when swapping sheets!
      const actSp = activeSpeakerId && actorState[activeSpeakerId];
      if (actSp && actSp.mode === "presenting") {
        actSp.mode = "acting";
        actSp.actionTimer = 1.2;
      }
      renderOvhControls();
      updateClassroomPresenter();
    },
    setOvhStep(stepNum) {
      ovhLesson.step = stepNum;
      ovhLesson.stepTime = 0;
      if (stepNum === 1) ovhLesson.revealY = 0.54;
      if (stepNum === 2) ovhLesson.revealY = 0.765;
      if (stepNum === 3) ovhLesson.revealY = 1.15;
      playFoley("tap", 0.45);
      // Active speaker briefly leans over projector to slide the paper reveal card down!
      const actSp = activeSpeakerId && actorState[activeSpeakerId];
      if (actSp && actSp.mode === "presenting") {
        actSp.mode = "acting";
        actSp.actionTimer = 0.85;
      }
      renderOvhControls();
      updateClassroomPresenter();
    },
    setOvhIcorr(val) {
      ovhLesson.icorr = Number(val);
      renderOvhControls();
      updateClassroomPresenter();
    },
    setOvhParam(key, val) {
      ovhLesson[key] = Number(val);
      renderOvhControls();
      updateClassroomPresenter();
    },
    toggleInhibitorAcetate() {
      ovhLesson.inhibitorOn = !ovhLesson.inhibitorOn;
      ovhLesson.inhibDropT = 0;
      playFoley("tap", 0.55);
      const actSp = activeSpeakerId && actorState[activeSpeakerId];
      if (actSp && actSp.mode === "presenting") {
        actSp.mode = "acting";
        actSp.actionTimer = 1.05;
      }
      renderOvhControls();
      updateClassroomPresenter();
    },
    answerOvhQuiz(choice) {
      const shId = (OVH_SHEETS[ovhSheetIdx] || OVH_SHEETS[0]).id;
      const right = OVH_QUIZ_ANSWERS[shId] || "A";
      ovhLesson.quizChoice = choice;
      playFoley(choice === right ? "tap" : "chalkWipe", 0.55);
      const actSp = activeSpeakerId && actorState[activeSpeakerId];
      if (actSp && actSp.mode === "presenting") {
        actSp.mode = "acting";
        actSp.actionTimer = 0.85;
      }
      renderOvhControls();
      updateClassroomPresenter();
    },
    setOvhMode(m) {
      ovhSubMode = m;
      const ovhVid = document.getElementById("ovh-manim-video");
      const shCv = document.getElementById("ovh-sheet-cv");
      const drCv = document.getElementById("ovh-draw-cv");
      playFoley("tap", 0.5);
      if (shCv) shCv.style.display = m === "manim" ? "none" : "block";
      if (drCv) drCv.style.pointerEvents = m === "manim" ? "none" : "auto";
      if (m === "manim" && ovhVid) {
        ovhVid.style.display = "block";
        if (!ovhVid.src || !ovhVid.src.includes("ovh_8forms_manim")) {
          ovhVid.src = `${BASE}/assets/ovh_8forms_manim.mp4?v=3`;
        }
        ovhVid.play().catch(() => {});
        showInRoomSpeech("Dr. Mars G. Fontana", "OSU FONTANA CORROSION CENTER (1910–1988)",
          "Now projecting our <b>animated 8 Forms of Corrosion transparency lesson!</b> Click <b>⤢ Zoom Into Projector Screen</b> for a front-row view.",
          `<button class="sp-btn gold" onclick="CorrVHSTV.setOvhMode('sheet')">📄 Back to Live Lesson</button>
           <button class="sp-btn ghost" onclick="CorrVHSTV.returnSpeakerToSeat()">🪑 Return to Seat</button>`);
      } else if (ovhVid) {
        ovhVid.pause();
        ovhVid.style.display = "none";
        updateClassroomPresenter();
      }
      renderOvhControls();
    },
    toggleOvhPb(layer) {
      ovhPb[layer] = !ovhPb[layer];
      playFoley("tap", 0.45);
      renderOvhControls();
    },
    setOvhMarker(col) {
      ovhMarkerCol = col;
      playFoley("tap", 0.35);
      renderOvhControls();
    },
    wipeOvhMarker() {
      const cv = document.getElementById("ovh-draw-cv");
      if (cv) cv.getContext("2d").clearRect(0, 0, cv.width, cv.height);
      playFoley("chalkWipe", 0.5);
    },
    setBoardVariant(actorId, variant) {
      const a = CLASS_ACTORS.find(x => x.id === actorId);
      if (!a) return;
      boardAnim = { active: true, t: 0, dur: 2.0, topic: a.boardTopic, variant, done: false };
      playFoley("chalkWipe", 0.45);
      const st = actorState[actorId];
      if (st && (st.mode === "presenting" || st.mode === "acting")) {
        st.mode = "acting";
        st.actionTimer = 2.0;
        st.x = a.actionSpot.x; st.b = a.actionSpot.b;
      }
      showChalkboardSpeech(actorId, variant);
    },
    returnSpeakerToSeat() {
      playFoley("tap", 0.45);
      if (ovhOpen) {
        this.toggleOverhead();
        return;
      }
      if (activeSpeakerId) {
        sendActorToSeat(activeSpeakerId);
        activeSpeakerId = null;
      }
      const box = document.getElementById("inroom-speech");
      if (box) box.classList.remove("show");
    },
    callActor(actorId) {
      playFoley("tap", 0.5);
      const a = CLASS_ACTORS.find(x => x.id === actorId);
      if (!a) return;
      const tvCart = document.getElementById("rolling-cart");
      const vid = document.getElementById("vhs-video");

      if (a.actionKind === "avcart") {
        if (ovhOpen) this.toggleOverhead();
        if (tvCart) tvCart.classList.remove("ovh-stowed");
        cartParked = false;
        startRollTo(1.0, 0, 1150);
        syncCartParkUI();
        if (!vid || !vid.src) {
          setTimeout(() => { if (open && !ovhOpen) triggerTapeInsertAnimation(tape); }, 950);
        } else if (vid.paused) {
          vid.play().catch(() => {});
        }
        showAnthonyAvSpeech();
      } else if (a.actionKind === "projector") {
        // Park TV cart off-stage so aisle & overhead screen are wide open!
        if (tvCart) tvCart.classList.add("ovh-stowed");
        cartParked = true;
        syncCartParkUI();
        if (vid && !vid.paused) vid.pause();
        ovhSheetIdx = a.sheetIdx ?? 0;
        if (!ovhOpen) {
          this.toggleOverhead();
        } else {
          this.setOvhSheet(ovhSheetIdx);
        }
      } else if (a.actionKind === "chalkboard") {
        if (ovhOpen) this.toggleOverhead();
        if (tvCart) tvCart.classList.add("ovh-stowed");
        cartParked = true;
        syncCartParkUI();
        if (vid && !vid.paused) vid.pause();
        const defVar = a.boardTopic === "pourbaix" ? "fe" : (a.boardTopic === "sato" ? "clean" : "sensitized");
        boardAnim = { active: false, t: 0, dur: 2.5, topic: a.boardTopic, variant: defVar, done: false };
        showChalkboardSpeech(actorId, defVar, true);
      }
    },
    toggleAvPlay() {
      const vid = document.getElementById("vhs-video");
      if (!vid) return;
      if (!vid.src) { triggerTapeInsertAnimation(tape); return; }
      if (vid.paused) vid.play().catch(() => {}); else vid.pause();
    }
  };

  function syncZoomBtnUI() {
    const zb = document.getElementById("btn-vhs-zoom");
    if (!zb) return;
    if (ovhOpen) {
      zb.textContent = ovhZoom ? "⤡ Full Classroom View" : "⤢ Zoom Into Projector Screen";
    } else {
      zb.textContent = zoomed ? "⤡ Classroom View" : "⤢ Zoom Into TV";
    }
  }

  function syncCartParkUI() {
    const pk = document.getElementById("btn-vhs-park");
    const tip = document.getElementById("cart-push-tip");
    const tvCart = document.getElementById("rolling-cart");
    const isBack = cartParked || (tvCart && tvCart.classList.contains("ovh-stowed"));
    if (pk) pk.textContent = isBack ? "▶ Pull TV Cart Forward" : "↕ Push TV Cart Back";
    if (tip) tip.textContent = isBack ? "▶ Click Cart to Pull Forward" : "↕ Click Cart to Push Back";
  }

  function showAnthonyAvSpeech() {
    const tObj = TAPES[tape] || TAPES.area;
    setPresenter(
      "anthony",
      "OSU MSE · MINI VHS LECTURE HOST",
      "Anthony DiMascio",
      `Now cueing <b>${tObj.code}: ${tObj.label}</b> right on the AV cart! Watch the short lecture, switch tapes below, or hit <b>Try It Live</b> to adjust the curves yourself.`,
      `<button class="sp-btn gold" onclick="CorrVHSTV.toggleAvPlay()">⏯ Play / Pause Tape</button>
       <button class="sp-btn" onclick="CorrVHSTV.setMode('lab')">🧪 Try It Live</button>
       <button class="sp-btn" onclick="CorrVHSTV.toggleLights()">💡 Dim Room</button>
       <button class="sp-btn ghost" onclick="CorrVHSTV.returnSpeakerToSeat()">🪑 Sit Down</button>`
    );
  }

  function showChalkboardSpeech(actorId, variant, triggerWalk = false) {
    const a = CLASS_ACTORS.find(x => x.id === actorId);
    if (!a) return;
    let msg = "", acts = "";
    if (actorId === "pourbaix") {
      if (variant === "fe") {
        msg = "<b>Pourbaix E–pH (Iron):</b> Between water lines <b>(a)</b> and <b>(b)</b> (−59 mV/pH), iron corrodes as Fe²⁺ in acid, passivates as <b>Fe₂O₃/Fe₃O₄</b> in alkaline water, and becomes immune under cathodic protection!";
      } else if (variant === "al") {
        msg = "<b>Amphoteric Aluminum!</b> Unlike iron, Al₂O₃ is only passive near <b>pH 4–8.5</b>. Raise pH above 9 (like Enceladus pH 10.5!) and aluminum dissolves rapidly as aluminate <b>AlO₂⁻</b>!";
      } else {
        msg = "<b>Water Stability Lines (a) &amp; (b):</b> Both slope <b>−59 mV per pH unit</b> from Nernst. Below line (a), H⁺ reduces to H₂ gas; above line (b), O₂ evolves.";
      }
      acts = `<button class="sp-btn ${variant==='fe'?'gold':''}" onclick="CorrVHSTV.setBoardVariant('pourbaix','fe')">Iron (Fe)</button>
              <button class="sp-btn ${variant==='al'?'gold':''}" onclick="CorrVHSTV.setBoardVariant('pourbaix','al')">Amphoteric Al</button>
              <button class="sp-btn ${variant==='water'?'gold':''}" onclick="CorrVHSTV.setBoardVariant('pourbaix','water')">Water (a &amp; b)</button>
              <button class="sp-btn ghost" onclick="CorrVHSTV.returnSpeakerToSeat()">🪑 Sit Down</button>`;
    } else if (actorId === "sato") {
      if (variant === "clean") {
        msg = "<b>Active–Passive Curve (304 SS):</b> Past the critical Flade nose (<b>E<sub>pp</sub>, i<sub>crit</sub></b>), a 3 nm Cr₂O₃ film drops corrosion current by 10⁴× across the passive plateau!";
      } else if (variant === "cl") {
        msg = "<b>Chloride Attack!</b> Adding seawater Cl⁻ shrinks the passive window dramatically—dropping <b>E<sub>pit</sub></b> down toward E<sub>corr</sub> so localized pitting perforates the alloy!";
      } else {
        msg = "<b>316L Molybdenum Fix (+3% Mo):</b> Molybdate stabilizes the passive oxide film, pushing <b>E<sub>pit</sub></b> sharply noble so seawater stays safely inside the passive plateau!";
      }
      acts = `<button class="sp-btn ${variant==='clean'?'gold':''}" onclick="CorrVHSTV.setBoardVariant('sato','clean')">Clean 304 SS</button>
              <button class="sp-btn ${variant==='cl'?'gold':''}" onclick="CorrVHSTV.setBoardVariant('sato','cl')">+ Cl⁻ Breakdown</button>
              <button class="sp-btn ${variant==='mo'?'green':''}" onclick="CorrVHSTV.setBoardVariant('sato','mo')">+ 3% Mo (316L)</button>
              <button class="sp-btn ghost" onclick="CorrVHSTV.returnSpeakerToSeat()">🪑 Sit Down</button>`;
    } else if (actorId === "franklin") {
      if (variant === "sensitized") {
        msg = "<b>Sensitized 304 SS (650 °C Weld Zone):</b> Carbon ties up Cr as grain-boundary <b>Cr₂₃C₆</b> carbides—starving the adjacent metal below 11% Cr so corrosion races between grains (IGC)!";
      } else if (variant === "lowc") {
        msg = "<b>Low-Carbon 316L (&lt;0.03% C):</b> Without excess carbon, Cr₂₃C₆ carbides cannot form during welding—every grain boundary keeps its protective passive Cr₂O₃ film!";
      } else {
        msg = "<b>Selective Leaching (Dezincification):</b> In yellow brass (Cu–30%Zn), active Zn dissolves out leaving a brittle, porous red copper sponge that holds its shape until it snaps!";
      }
      acts = `<button class="sp-btn ${variant==='sensitized'?'gold':''}" onclick="CorrVHSTV.setBoardVariant('franklin','sensitized')">Sensitized 304</button>
              <button class="sp-btn ${variant==='lowc'?'green':''}" onclick="CorrVHSTV.setBoardVariant('franklin','lowc')">Low-C 316L</button>
              <button class="sp-btn ${variant==='brass'?'gold':''}" onclick="CorrVHSTV.setBoardVariant('franklin','brass')">Brass Dealloy</button>
              <button class="sp-btn ghost" onclick="CorrVHSTV.returnSpeakerToSeat()">🪑 Sit Down</button>`;
    }
    if (triggerWalk) {
      setPresenter(actorId, a.meta, a.name, msg, acts);
    } else {
      showInRoomSpeech(a.name, a.meta, msg, acts);
    }
  }

  function spriteUrl(actor, key) {
    const webpFn = actor.sprites[key].replace(/\.png$/i, ".webp");
    return `${BASE}/assets/sprites/v2/${webpFn}?v=20261230a`;
  }
  function preloadActorWalkPoses(actor) {
    if (!actor || preloadedActors.has(actor.id)) return;
    preloadedActors.add(actor.id);
    Object.keys(actor.sprites).forEach(k => {
      if (k === "seated_back") return;
      const pre = new Image();
      pre.src = spriteUrl(actor, k);
    });
  }

  function initClassroomActors() {
    const layer = document.getElementById("class-cast-layer");
    if (!layer || actorsMounted) return;
    actorsMounted = true;
    layer.innerHTML = "";
    // ZERO 64-file preload stampede! Only the 8 visible seated_back WebPs load on room entry (~282 KB total!).

    CLASS_ACTORS.forEach((a, idx) => {
      actorState[a.id] = {
        mode: "seated",   // "seated" | "walk_to_action" | "acting" | "walk_to_present" | "presenting" | "walk_to_seat"
        x: a.exitX, b: a.floorRowB, h: perspectiveHeight(a.floorRowB),
        hovered: false,
        poseKey: "walk_away_1",
        flipX: false,
        waypoints: [],
        wpIdx: 0,
        walkPhase: idx * 1.1,
        actionTimer: 0,
        pendingSpeech: null
      };

      // 1. Seamless Native 3/4 Seated Patch + Tight Silhouette SVG Hit-Target + Top-Level Tooltip!
      const nb = NATIVE_SEAT_BOXES[a.id];
      if (nb) {
        const seatEl = document.createElement("div");
        seatEl.className = "native-seat";
        seatEl.id = `seat-${a.id}`;
        seatEl.style.left = `${nb.left}%`;
        seatEl.style.top = `${nb.top}%`;
        seatEl.style.width = `${nb.width}%`;
        seatEl.style.height = `${nb.height}%`;
        seatEl.style.zIndex = String(nb.z);
        const showTip = () => {
          const tip = document.getElementById("classroom-seat-tooltip");
          if (!tip || actorState[a.id].mode !== "seated") return;
          tip.textContent = a.hoverTip;
          tip.className = "classroom-seat-tooltip show" + (nb.tipX < 14 ? " align-left" : (nb.tipX > 86 ? " align-right" : ""));
          tip.style.left = `${nb.tipX < 14 ? Math.max(1.5, nb.left + 1.2) : (nb.tipX > 86 ? Math.min(98.5, nb.left + nb.width - 1.2) : nb.tipX)}%`;
          tip.style.top = `${nb.tipY}%`;
        };
        const hideTip = () => {
          const tip = document.getElementById("classroom-seat-tooltip");
          if (tip) tip.classList.remove("show");
        };
        seatEl.innerHTML = `
          <img class="seat-back" decoding="async" src="${BASE}/assets/classroom_seats/${nb.file}?v=20261231c" alt="${a.name}" />
          <img class="seat-glance" decoding="async" alt="" />
          <svg class="seat-hit-svg" viewBox="0 0 100 100" preserveAspectRatio="none" aria-label="${a.name}">
            <polygon class="seat-hit-poly" points="${nb.hitPoly}" />
          </svg>
        `;
        const hitPolyEl = seatEl.querySelector(".seat-hit-poly");
        if (hitPolyEl) {
          hitPolyEl.onclick = (e) => { e.stopPropagation(); hideTip(); preloadActorWalkPoses(a); CorrVHSTV.callActor(a.id); };
          hitPolyEl.onmouseenter = () => {
            actorState[a.id].hovered = true;
            seatEl.classList.add("glancing");
            const gImg = seatEl.querySelector("img.seat-glance");
            if (gImg && !gImg.getAttribute("src")) {
              gImg.onload = () => seatEl.classList.add("glance-loaded");
              gImg.src = `${BASE}/assets/classroom_seats/${nb.glance}?v=20261231c`;
            } else if (gImg && gImg.complete && gImg.naturalWidth > 0) {
              seatEl.classList.add("glance-loaded");
            }
            showTip();
            preloadActorWalkPoses(a);
            if (actorState[a.id].mode === "seated") playFoley("tap", 0.22);
          };
          hitPolyEl.onmouseleave = () => {
            actorState[a.id].hovered = false;
            seatEl.classList.remove("glancing");
            hideTip();
          };
        }
        layer.appendChild(seatEl);
      }

      // 2. Open-Aisle Walking / Chalkboard / Overhead Presenting Sprite (hidden until called!)
      const el = document.createElement("div");
      el.className = "class-actor is-seated";
      el.id = `actor-${a.id}`;
      el.onclick = (e) => { e.stopPropagation(); preloadActorWalkPoses(a); CorrVHSTV.callActor(a.id); };
      el.innerHTML = `
        <div class="actor-shadow"></div>
        <div class="actor-tag">${a.name}</div>
        <img decoding="async" alt="${a.name}" />
      `;
      layer.appendChild(el);
    });
  }

  function sendActorToSeat(id) {
    const a = CLASS_ACTORS.find(x => x.id === id);
    const st = actorState[id];
    if (!a || !st || st.mode === "seated" || st.mode === "walk_to_seat") return;
    st.mode = "walk_to_seat";
    st.pendingSpeech = null;
    // Walk back down the open sunlit aisle directly beside their chair row, then smoothly sit back in!
    st.waypoints = [
      { x: a.exitX, b: a.floorRowB, walkDir: "toward" }
    ];
    st.wpIdx = 0;
  }

  function showInRoomSpeech(name, meta, quote, actionsHtml = "") {
    const box = document.getElementById("inroom-speech");
    const wEl = document.getElementById("sp-who");
    const eEl = document.getElementById("sp-era");
    const tEl = document.getElementById("sp-txt");
    const aEl = document.getElementById("sp-actions");
    if (wEl) wEl.textContent = name;
    if (eEl) eEl.textContent = meta;
    if (tEl) tEl.innerHTML = quote;
    if (aEl) aEl.innerHTML = actionsHtml;
    if (box) box.classList.add("show");
  }

  function setPresenter(charId, meta, name, quote, actionsHtml = "") {
    initClassroomActors();
    // In this 2-person vertical slice, other 8-forms sheets are demonstrated by Dr. Fontana on the projector!
    const actorId = CLASS_ACTORS.some(x => x.id === charId) ? charId : "fontana";
    if (activeSpeakerId && activeSpeakerId !== actorId) {
      sendActorToSeat(activeSpeakerId);
    }
    activeSpeakerId = actorId;
    const a = CLASS_ACTORS.find(x => x.id === actorId);
    const st = actorState[actorId];
    if (!a || !st) {
      showInRoomSpeech(name, meta, quote, actionsHtml);
      return;
    }
    // Always keep pendingSpeech synced to the latest step/interaction so finishing a walk never reverts text!
    st.pendingSpeech = { name, meta, quote, actionsHtml };
    if (st.mode === "presenting" || st.mode === "acting" || st.mode === "walk_to_action" || st.mode === "walk_to_present") {
      showInRoomSpeech(name, meta, quote, actionsHtml);
      return;
    }
    // Vacate native seat patch (cleanly reveals empty chair!) and step out directly into open sunlit aisle!
    preloadActorWalkPoses(a);
    st.x = a.exitX;
    st.b = a.floorRowB;
    st.h = perspectiveHeight(a.floorRowB);
    st.mode = "walk_to_action";
    st.waypoints = [
      { x: a.aisleX,       b: a.actionSpot.b, walkDir: "away" },
      { x: a.actionSpot.x, b: a.actionSpot.b, walkDir: "away" }
    ];
    st.wpIdx = 0;
    showInRoomSpeech(name, meta, quote, actionsHtml);
  }

  function updateClassroomActors(dt, tSec) {
    if (!actorsMounted) initClassroomActors();
    const walkSpeed = 24; // %/sec smooth, natural human classroom stride!

    CLASS_ACTORS.forEach((a, idx) => {
      const st = actorState[a.id];
      const el = document.getElementById(`actor-${a.id}`);
      if (!st || !el) return;

      let bobPx = 0, tiltDeg = 0;
      let targetPose = st.poseKey;
      let flipX = false;

      if (st.mode === "walk_to_action" || st.mode === "walk_to_present" || st.mode === "walk_to_seat") {
        const tgt = st.waypoints[st.wpIdx];
        if (tgt) {
          const dx = tgt.x - st.x;
          const dy = tgt.b - st.b;
          const dist = Math.hypot(dx, dy);
          const step = walkSpeed * dt;
          if (dist <= step) {
            st.x = tgt.x; st.b = tgt.b;
            st.wpIdx++;
            if (st.wpIdx >= st.waypoints.length) {
              if (st.mode === "walk_to_action") {
                if (a.actionKind === "avcart") {
                  // Anthony steps cleanly beside the AV Cart and turns right to present the mini VHS lecture!
                  st.mode = "presenting";
                  if (st.pendingSpeech) {
                    showInRoomSpeech(st.pendingSpeech.name, st.pendingSpeech.meta, st.pendingSpeech.quote, st.pendingSpeech.actionsHtml);
                  }
                } else {
                  st.mode = "acting";
                  st.actionTimer = a.actionKind === "chalkboard" ? 2.5 : 1.45;
                  if (a.actionKind === "chalkboard") {
                    boardAnim.active = true; boardAnim.t = 0; boardAnim.done = false;
                    playFoley("chalkWipe", 0.35);
                  } else {
                    ovhLesson.sheetDropT = 0;
                    playFoley("tap", 0.45);
                  }
                }
              } else if (st.mode === "walk_to_present") {
                st.mode = "presenting";
                if (st.pendingSpeech) {
                  showInRoomSpeech(st.pendingSpeech.name, st.pendingSpeech.meta, st.pendingSpeech.quote, st.pendingSpeech.actionsHtml);
                }
              } else {
                st.mode = "seated";
                st.x = a.seatX; st.b = a.seatB; st.h = a.seatH;
              }
            }
          } else {
            const f = step / dist;
            st.x += dx * f;
            st.b += dy * f;
          }
          // Calibrated 1-point perspective standing height strictly anchored to the floor plane!
          st.h = perspectiveHeight(st.b);
          st.walkPhase += dt * 11.0;
          const strideIdx = Math.floor(st.walkPhase / Math.PI) % 2;
          targetPose = (tgt.walkDir === "toward")
            ? (strideIdx === 0 ? "walk_toward_1" : "walk_toward_2")
            : (strideIdx === 0 ? "walk_away_1" : "walk_away_2");
          bobPx = -Math.abs(Math.sin(st.walkPhase)) * 4.5;
          tiltDeg = Math.sin(st.walkPhase) * 1.3;
        }
      } else if (st.mode === "acting") {
        st.h = perspectiveHeight(st.b);
        targetPose = "action";
        flipX = Boolean(a.flipAction);
        st.actionTimer -= dt;
        if (a.actionKind === "chalkboard") {
          bobPx = Math.sin(tSec * 14) * 1.8;
          tiltDeg = Math.sin(tSec * 9) * 1.2;
        } else {
          bobPx = Math.sin(tSec * 4.5) * 1.5;
        }
        if (st.actionTimer <= 0) {
          if (Math.hypot(a.presentSpot.x - st.x, a.presentSpot.b - st.b) > 2.0) {
            st.mode = "walk_to_present";
            st.waypoints = [{ x: a.presentSpot.x, b: a.presentSpot.b, walkDir: "toward" }];
            st.wpIdx = 0;
          } else {
            st.mode = "presenting";
            if (st.pendingSpeech) {
              showInRoomSpeech(st.pendingSpeech.name, st.pendingSpeech.meta, st.pendingSpeech.quote, st.pendingSpeech.actionsHtml);
            }
          }
        }
      } else if (st.mode === "presenting") {
        st.h = perspectiveHeight(st.b);
        targetPose = "present";
        // Speakers standing right of screen/projector face left toward the board/screen!
        flipX = (a.actionKind === "projector") || (a.actionKind === "chalkboard" && a.side === "right");
        bobPx = Math.sin(tSec * 3.1 + idx) * 1.6;
        tiltDeg = Math.sin(tSec * 2.0 + idx) * 0.9;
      } else {
        // SEATED BEHIND THEIR ROW'S REAL PAINTED WOODEN CHAIR BACKREST!
        st.x = a.seatX; st.b = a.seatB; st.h = a.seatH;
        targetPose = st.hovered ? "seated_glance" : "seated_back";
        bobPx = st.hovered ? -2.2 : Math.sin(tSec * 1.7 + idx * 1.1) * 1.0;
      }

      const isSeated = st.mode === "seated";
      const seatEl = document.getElementById(`seat-${a.id}`);
      if (seatEl) seatEl.classList.toggle("vacated", !isSeated);
      el.classList.toggle("is-seated", isSeated);
      el.classList.toggle("is-acting", st.mode === "acting");
      el.classList.toggle("is-presenting", st.mode === "presenting");
      if (isSeated) return;

      el.style.left = `${st.x.toFixed(2)}%`;
      el.style.bottom = `${st.b.toFixed(2)}%`;
      el.style.height = `${st.h.toFixed(2)}%`;
      const z = Math.max(10, Math.min(14, Math.round(14 - (st.b - 4) * 0.12)));
      el.style.zIndex = String(z);
      const shEl = el.querySelector(".actor-shadow");
      if (shEl) shEl.style.opacity = "1";
      el.style.transform = `translateX(-50%) translateY(${bobPx.toFixed(1)}px) rotate(${tiltDeg.toFixed(2)}deg)`;

      const img = el.querySelector("img");
      if (img) {
        const wantSrc = spriteUrl(a, targetPose);
        if (st.poseKey !== targetPose || !img.getAttribute("src")) {
          st.poseKey = targetPose;
          img.src = wantSrc;
        }
        img.style.transform = flipX ? "scaleX(-1)" : "scaleX(1)";
      }
      const tag = el.querySelector(".actor-tag");
      if (tag) {
        tag.textContent = st.mode === "acting" ? (a.actionKind === "chalkboard" ? "🖍 Writing Derivation…" : "📄 Aligning Acetate…") : a.name;
      }
    });
  }

  // ── LIVE STROKE-BY-STROKE CHALKBOARD DERIVATIONS (POURBAIX / SATO / FRANKLIN!) ──
  function updateLiveBoardDerivation(dt) {
    if (!boardAnim.active) return;
    boardAnim.t = Math.min(boardAnim.dur, boardAnim.t + dt);
    const p = boardAnim.t / boardAnim.dur;
    const cv = document.getElementById("board-live-cv");
    if (!cv) return;
    const ctx = cv.getContext("2d");
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.save();
    ctx.lineCap = "round";

    const p1 = Math.min(1, p / 0.34);
    const p2 = p > 0.34 ? Math.min(1, (p - 0.34) / 0.36) : 0;
    const p3 = p > 0.70 ? Math.min(1, (p - 0.70) / 0.30) : 0;

    if (boardAnim.topic === "pourbaix") {
      // Dr. Marcel Pourbaix: Live E-pH Diagram!
      ctx.strokeStyle = "rgba(248,250,252,0.92)"; ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(52, 34); ctx.lineTo(52, 34 + 224 * p1);
      if (p1 > 0.45) { const hx = (p1 - 0.45) / 0.55; ctx.moveTo(52, 258); ctx.lineTo(52 + 280 * hx, 258); }
      ctx.stroke();
      if (p1 > 0.65) {
        ctx.fillStyle = "#f8fafc"; ctx.font = "bold 14px Georgia, serif";
        ctx.fillText("E (V)", 8, 48); ctx.fillText("pH  0 ───── 7 ───── 14", 82, 284);
      }
      if (p2 > 0) {
        // Water stability lines (a) & (b) sloping -59 mV/pH
        ctx.setLineDash([7, 5]); ctx.strokeStyle = "#7be6ff"; ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(58, 72); ctx.lineTo(58 + 260 * p2, 72 + 88 * p2);
        ctx.moveTo(58, 148); ctx.lineTo(58 + 260 * p2, 148 + 88 * p2);
        ctx.stroke(); ctx.setLineDash([]);
        if (boardAnim.variant === "fe") {
          ctx.fillStyle = "rgba(110, 247, 199, 0.22)"; ctx.fillRect(202, 56, 125 * p2, 138);
          ctx.strokeStyle = "#6ef7c7"; ctx.lineWidth = 2.6; ctx.strokeRect(202, 56, 125 * p2, 138);
        } else if (boardAnim.variant === "al") {
          ctx.fillStyle = "rgba(110, 247, 199, 0.22)"; ctx.fillRect(128, 66, 98 * p2, 142);
          ctx.strokeStyle = "#6ef7c7"; ctx.lineWidth = 2.6; ctx.strokeRect(128, 66, 98 * p2, 142);
          ctx.fillStyle = "rgba(255, 112, 88, 0.24)"; ctx.fillRect(228, 66, 96 * p2, 142);
          ctx.strokeStyle = "#ff7058"; ctx.strokeRect(228, 66, 96 * p2, 142);
        }
      }
      if (p3 > 0) {
        ctx.fillStyle = "#ffd166"; ctx.font = "bold 17px Georgia, serif";
        ctx.fillText("ΔG = −nFE", 365, 76);
        ctx.fillStyle = "#7be6ff"; ctx.font = "bold 15px Georgia, serif";
        ctx.fillText("Slope: −59 mV / pH", 365, 124);
        if (boardAnim.variant === "fe") {
          ctx.fillStyle = "#6ef7c7"; ctx.fillText("Fe₂O₃ Passive (pH > 8)", 365, 174);
          ctx.fillStyle = "#ff9b54"; ctx.fillText("Fe²⁺ Corrodes (Acid)", 365, 218);
        } else if (boardAnim.variant === "al") {
          ctx.fillStyle = "#6ef7c7"; ctx.fillText("Al₂O₃ Passive (pH 4–8.5)", 365, 174);
          ctx.fillStyle = "#ff7058"; ctx.fillText("AlO₂⁻ Dissolves (pH > 9!)", 365, 218);
        } else {
          ctx.fillStyle = "#f8fafc"; ctx.fillText("(b) O₂ / H₂O  +1.23 V", 365, 174);
          ctx.fillStyle = "#f8fafc"; ctx.fillText("(a) H⁺ / H₂    0.00 V", 365, 218);
        }
      }
    } else if (boardAnim.topic === "sato") {
      // Dr. Norio Sato: Active-Passive Flade Nose & Chloride Pitting!
      ctx.strokeStyle = "rgba(248,250,252,0.92)"; ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(52, 34); ctx.lineTo(52, 34 + 224 * p1);
      if (p1 > 0.45) { const hx = (p1 - 0.45) / 0.55; ctx.moveTo(52, 258); ctx.lineTo(52 + 280 * hx, 258); }
      ctx.stroke();
      if (p1 > 0.65) {
        ctx.fillStyle = "#f8fafc"; ctx.font = "bold 14px Georgia, serif";
        ctx.fillText("E (V)", 8, 48); ctx.fillText("log₁₀(i)  (A/cm²)", 148, 284);
      }
      if (p2 > 0) {
        // S-shaped Active -> Flade Nose -> Passive Plateau -> Pitting Breakdown!
        const pitY = boardAnim.variant === "cl" ? 132 : (boardAnim.variant === "mo" ? 56 : 86);
        const pts = [[120,240],[245,192],[112,172],[112,pitY],[265,pitY - 28]];
        ctx.strokeStyle = boardAnim.variant === "cl" ? "#ff7058" : "#6ef7c7";
        ctx.lineWidth = 3.4;
        ctx.beginPath();
        const segs = pts.length - 1;
        const maxS = p2 * segs;
        ctx.moveTo(pts[0][0], pts[0][1]);
        for (let i = 0; i < segs; i++) {
          const f = Math.max(0, Math.min(1, maxS - i));
          if (f <= 0) break;
          ctx.lineTo(pts[i][0] + (pts[i+1][0] - pts[i][0]) * f, pts[i][1] + (pts[i+1][1] - pts[i][1]) * f);
        }
        ctx.stroke();
      }
      if (p3 > 0) {
        drawSubText(ctx, "Flade Nose: E", "pp", " (Critical Peak)", 352, 82, 15, "#ffd166", "left");
        drawSubText(ctx, "Passive: Cr", "2", "O₃ (3 nm film)", 352, 132, 15, "#6ef7c7", "left");
        if (boardAnim.variant === "cl") {
          drawSubText(ctx, "Cl⁻ Drops E", "pit", " → PITTING!", 352, 188, 15, "#ff7058", "left");
        } else if (boardAnim.variant === "mo") {
          drawSubText(ctx, "+3% Mo Raises E", "pit", " (316L!)", 352, 188, 15, "#7be6ff", "left");
        } else {
          drawSubText(ctx, "Safe Window: E < E", "pit", "", 352, 188, 15, "#7be6ff", "left");
        }
      }
    } else if (boardAnim.topic === "franklin") {
      // Dr. Ursula Franklin: Polygonal Grains & Cr23C6 IGC vs Brass Dealloying!
      const polys = [
        [[46,48],[168,42],[188,144],[62,158]],
        [[168,42],[305,48],[292,150],[188,144]],
        [[62,158],[188,144],[206,256],[52,252]],
        [[188,144],[292,150],[312,256],[206,256]]
      ];
      const gCol = boardAnim.variant === "sensitized" ? "#ff7058" : (boardAnim.variant === "lowc" ? "#6ef7c7" : "#ffd166");
      polys.forEach((poly, idx) => {
        if (p < idx * 0.16) return;
        ctx.fillStyle = boardAnim.variant === "brass" && idx % 2 === 1 ? "rgba(220,38,38,0.28)" : "rgba(123,230,255,0.10)";
        ctx.strokeStyle = gCol; ctx.lineWidth = 3.0;
        ctx.beginPath();
        poly.forEach((pt, k) => k === 0 ? ctx.moveTo(pt[0], pt[1]) : ctx.lineTo(pt[0], pt[1]));
        ctx.closePath(); ctx.fill(); ctx.stroke();
      });
      if (p2 > 0 && boardAnim.variant === "sensitized") {
        ctx.fillStyle = "#ffd166";
        [[178,94],[188,144],[240,147],[196,202],[124,151]].forEach(([x,y]) => {
          ctx.beginPath(); ctx.arc(x, y, 5.5, 0, Math.PI * 2); ctx.fill();
        });
      }
      if (p3 > 0) {
        ctx.fillStyle = "#ffd166"; ctx.font = "bold 16px Georgia, serif";
        if (boardAnim.variant === "sensitized") {
          ctx.fillText("650 °C Sensitization", 345, 86);
          ctx.fillStyle = "#ff7058"; ctx.font = "bold 15px Georgia, serif";
          ctx.fillText("Cr₂₃C₆ carbides on boundaries", 345, 134);
          ctx.fillStyle = "#f8fafc"; ctx.fillText("→ Cr < 11% adjacent zone!", 345, 178);
        } else if (boardAnim.variant === "lowc") {
          ctx.fillStyle = "#6ef7c7"; ctx.fillText("Low-Carbon 316L (<0.03% C)", 345, 92);
          ctx.fillStyle = "#f8fafc"; ctx.font = "bold 15px Georgia, serif";
          ctx.fillText("✓ No Cr₂₃C₆ precipitation", 345, 144);
          ctx.fillText("✓ Intact passive grain walls!", 345, 188);
        } else {
          ctx.fillText("Yellow Brass (Cu–30%Zn)", 345, 92);
          ctx.fillStyle = "#ff9b54"; ctx.font = "bold 15px Georgia, serif";
          ctx.fillText("Zn²⁺ leaches selectively →", 345, 144);
          ctx.fillText("Weak porous Cu sponge!", 345, 188);
        }
      }
    }
    ctx.restore();
    if (boardAnim.t >= boardAnim.dur) {
      boardAnim.active = false;
      boardAnim.done = true;
    }
  }

  // ── LEFT-WINDOW PERSPECTIVE PULL-DOWN ROLLER SHADES + DARKENED CLASSROOM LIGHTING ──
  function updateWindowShadesAndLighting(dt, tSec) {
    const targetShade = roomLightsOff ? 1.0 : 0.0;
    const targetDim = roomLightsOff ? 1.0 : 0.0;
    shadeDrop += (targetShade - shadeDrop) * Math.min(1, dt * 3.8);
    roomDim += (targetDim - roomDim) * Math.min(1, dt * 3.2);

    // 1. Draw perspective roller shades smoothly sliding down inside BOTH sunlit left window frames!
    const scv = document.getElementById("window-shades-cv");
    if (scv) {
      const ctx = scv.getContext("2d");
      ctx.clearRect(0, 0, scv.width, scv.height);
      if (shadeDrop > 0.01) {
        ctx.save();
        ctx.scale(scv.width / 1344, scv.height / 756);
        // Exact perspective polygons traced from /tmp/left_windows_grid.jpg (1344x756)
        const wins = [
          { tl: [0, 0],   tr: [88, 22],  bl: [0, 404],  br: [88, 386] },   // Near-left window
          { tl: [168, 70], tr: [232, 108], bl: [168, 378], br: [232, 366] } // Far-left window
        ];
        wins.forEach((wn, wi) => {
          const d = Math.min(1, Math.max(0, shadeDrop));
          const curBL = [wn.tl[0] + (wn.bl[0] - wn.tl[0]) * d, wn.tl[1] + (wn.bl[1] - wn.tl[1]) * d];
          const curBR = [wn.tr[0] + (wn.br[0] - wn.tr[0]) * d, wn.tr[1] + (wn.br[1] - wn.tr[1]) * d];

          // Warm golden sunlight halo peeking tightly around the shade perimeter!
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(wn.tl[0], wn.tl[1]); ctx.lineTo(wn.tr[0], wn.tr[1]);
          ctx.lineTo(curBR[0], curBR[1]); ctx.lineTo(curBL[0], curBL[1]);
          ctx.closePath();

          const g = ctx.createLinearGradient(wn.tl[0], wn.tl[1], curBR[0], curBR[1]);
          g.addColorStop(0, "#8f7e60");
          g.addColorStop(0.55, "#b39f79");
          g.addColorStop(0.92, "#c8b288");
          g.addColorStop(1, "#7a6849");
          ctx.fillStyle = g;
          ctx.fill();
          ctx.strokeStyle = "rgba(255, 226, 148, 0.55)";
          ctx.lineWidth = 2.5;
          ctx.stroke();

          // Subtle backlit sunlight glow through vinyl shade + horizontal roller seams
          ctx.strokeStyle = "rgba(72, 56, 36, 0.22)"; ctx.lineWidth = 1.2;
          for (let s = 1; s <= 4; s++) {
            const u = s / 5;
            const lx = wn.tl[0] + (curBL[0] - wn.tl[0]) * u;
            const ly = wn.tl[1] + (curBL[1] - wn.tl[1]) * u;
            const rx = wn.tr[0] + (curBR[0] - wn.tr[0]) * u;
            const ry = wn.tr[1] + (curBR[1] - wn.tr[1]) * u;
            ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(rx, ry); ctx.stroke();
          }

          // Wooden bottom slat + dangling pull cord with brass ring!
          ctx.strokeStyle = "#4d3a22"; ctx.lineWidth = 5;
          ctx.beginPath(); ctx.moveTo(curBL[0], curBL[1]); ctx.lineTo(curBR[0], curBR[1]); ctx.stroke();
          const mx = (curBL[0] + curBR[0]) * 0.5;
          const my = (curBL[1] + curBR[1]) * 0.5;
          const sway = Math.sin(tSec * 2.2 + wi) * 2.2 * (1 - d * 0.6);
          ctx.strokeStyle = "#e8dcc0"; ctx.lineWidth = 1.6;
          ctx.beginPath(); ctx.moveTo(mx, my); ctx.lineTo(mx + sway, my + 24); ctx.stroke();
          ctx.strokeStyle = "#d4af37"; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.arc(mx + sway, my + 29, 4.5, 0, Math.PI * 2); ctx.stroke();
          ctx.restore();
        });
        ctx.restore();
      }
    }

    // 2. Darkened Classroom Twilight + Bright Glowing Overhead Screen & Volumetric Halogen Beam!
    const lcv = document.getElementById("room-light-cv");
    if (lcv) {
      const ctx = lcv.getContext("2d");
      const w = lcv.width, h = lcv.height;
      ctx.clearRect(0, 0, w, h);
      if (roomDim > 0.01) {
        // Fill entire room with warm blue-indigo darkened classroom twilight
        ctx.save();
        ctx.fillStyle = `rgba(9, 14, 30, ${(0.72 * roomDim).toFixed(3)})`;
        ctx.fillRect(0, 0, w, h);

        // Punch crisp luminous light holes using destination-out so the screen & projector GLOW!
        ctx.globalCompositeOperation = "destination-out";

        if (ovhOpen) {
          // A) Pull-down projection screen (32%..68% x, 22.5%..57% y) — 100% crisp full luminance!
          const sx = w * 0.320, sy = h * 0.224, sw = w * 0.360, sh = h * 0.348;
          ctx.fillStyle = `rgba(0, 0, 0, ${(0.98 * roomDim).toFixed(3)})`;
          ctx.fillRect(sx, sy, sw, sh);

          // Soft ambient screen glow spill onto the surrounding wall & Dr. Fontana standing right beside it!
          const spill = ctx.createRadialGradient(w * 0.52, h * 0.42, 90, w * 0.54, h * 0.46, 440);
          spill.addColorStop(0, `rgba(0,0,0,${(0.68 * roomDim).toFixed(3)})`);
          spill.addColorStop(0.55, `rgba(0,0,0,${(0.32 * roomDim).toFixed(3)})`);
          spill.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = spill;
          ctx.fillRect(0, 0, w, h);

          // B) Blazing incandescent Fresnel glass stage on the 3M Overhead Projector cart!
          const px = w * 0.638, py = h * 0.575;
          const fres = ctx.createRadialGradient(px, py, 14, px, py, 165);
          fres.addColorStop(0, `rgba(0,0,0,${(0.95 * roomDim).toFixed(3)})`);
          fres.addColorStop(0.5, `rgba(0,0,0,${(0.50 * roomDim).toFixed(3)})`);
          fres.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = fres;
          ctx.fillRect(px - 180, py - 180, 360, 360);
        } else {
          // If lights turned off during CRT VHS movie mode: punch bright glow over the CRT screen!
          const tv = ctx.createRadialGradient(w * 0.50, h * 0.44, 70, w * 0.50, h * 0.48, 360);
          tv.addColorStop(0, `rgba(0,0,0,${(0.94 * roomDim).toFixed(3)})`);
          tv.addColorStop(0.6, `rgba(0,0,0,${(0.40 * roomDim).toFixed(3)})`);
          tv.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = tv;
          ctx.fillRect(0, 0, w, h);
        }

        // Subtle warm sunlight cracks leaking along left window borders even with shades pulled down!
        const crack = ctx.createLinearGradient(0, 0, 260, 0);
        crack.addColorStop(0, `rgba(0,0,0,${(0.22 * roomDim).toFixed(3)})`);
        crack.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = crack;
        ctx.fillRect(0, 0, 260, 420);
        ctx.restore();

        // Add golden incandescent projector-lamp bloom + floating sparkling dust motes in the halogen beam!
        if (ovhOpen) {
          ctx.save();
          if (beamMotes.length === 0) {
            for (let i = 0; i < 36; i++) {
              beamMotes.push({ u: Math.random(), v: Math.random(), r: 1.1 + Math.random() * 2.0, sp: 0.04 + Math.random() * 0.07, ph: Math.random() * 6.28 });
            }
          }
          // Glowing Fresnel bulb bloom on the 3M projector bed
          const lampG = ctx.createRadialGradient(w * 0.638, h * 0.562, 6, w * 0.638, h * 0.562, 88);
          lampG.addColorStop(0, `rgba(255, 250, 210, ${(0.55 * roomDim).toFixed(3)})`);
          lampG.addColorStop(0.5, `rgba(255, 224, 128, ${(0.18 * roomDim).toFixed(3)})`);
          lampG.addColorStop(1, "rgba(255, 224, 128, 0)");
          ctx.fillStyle = lampG;
          ctx.beginPath(); ctx.arc(w * 0.638, h * 0.562, 88, 0, Math.PI * 2); ctx.fill();

          // Drifting glowing dust motes caught right inside the diagonal halogen cone!
          beamMotes.forEach(m => {
            m.u = (m.u + m.sp * dt) % 1;
            const bx = w * (0.638 - m.u * 0.25 + (m.v - 0.5) * 0.14 * m.u);
            const by = h * (0.505 - m.u * 0.22 + (m.v - 0.5) * 0.24 * m.u);
            const tw = 0.35 + 0.65 * Math.abs(Math.sin(tSec * 1.8 + m.ph));
            ctx.fillStyle = `rgba(255, 245, 200, ${(tw * 0.68 * roomDim).toFixed(3)})`;
            ctx.beginPath(); ctx.arc(bx, by, m.r, 0, Math.PI * 2); ctx.fill();
          });
          ctx.restore();
        }
      }
    }
  }

  function updateClassroomPresenter() {
    const sh = OVH_SHEETS[ovhSheetIdx] || OVH_SHEETS[0];
    // Guided 3-step active speech for Uniform Corrosion (Form 1) + interactive actions on ALL sheets!
    let msg = `<b>${sh.title}:</b> ${sh.quote}`;
    let acts = "";
    if (sh.id === "uniform") {
      if (ovhLesson.step === 1) {
        msg = `<b>Step 1 — Watch the Acetate Live:</b> Notice the paper reveal card hiding the math while I trace <b>Fe → Fe²⁺ + 2e⁻</b>. Uniform attack dissolves thickness Δx evenly across the whole steel wall!`;
        acts = `<button class="sp-btn gold" onclick="CorrVHSTV.setOvhStep(2)">⬇ Slide Reveal: Faraday Lab →</button>
                <button class="sp-btn ghost" onclick="CorrVHSTV.returnSpeakerToSeat()">🪑 Sit Down</button>`;
      } else if (ovhLesson.step === 2) {
        const effI = ovhLesson.inhibitorOn ? ovhLesson.icorr * 0.15 : ovhLesson.icorr;
        const rate = (0.00327 * effI * 27.92 / 7.87).toFixed(2);
        const yrs = (6.0 / Math.max(0.01, Number(rate))).toFixed(1);
        msg = `<b>Step 2 — Try Stacking the Inhibitor Sheet!</b> At <b>i<sub>corr</sub> = ${effI.toFixed(1)} μA/cm²</b>, this 6 mm steel pipe loses <b>${rate} mm/yr</b> (fails in <b>${yrs} yrs</b>). Drop the green Inhibitor Acetate onto the projector to slash attack!`;
        acts = `<button class="sp-btn ${ovhLesson.inhibitorOn?'green':'gold'}" onclick="CorrVHSTV.toggleInhibitorAcetate()">${ovhLesson.inhibitorOn ? '✓ Remove Inhibitor Acetate' : '🧪 Drop Inhibitor Acetate (-85%)'}</button>
                <button class="sp-btn" onclick="CorrVHSTV.setOvhStep(3)">⬇ Step 3: Quick Check →</button>
                <button class="sp-btn ghost" onclick="CorrVHSTV.returnSpeakerToSeat()">🪑 Sit Down</button>`;
      } else {
        if (!ovhLesson.quizChoice) {
          msg = `<b>Step 3 — Quick Check on the Screen:</b> If corrosion current density <b>i<sub>corr</sub> doubles (2×)</b>, what happens to this pipe's time-to-perforation? Click your answer right here or on the screen!`;
        } else if (ovhLesson.quizChoice === "A") {
          msg = `<b>✓ Spot on!</b> Because Faraday's wall-loss rate is <b>linearly proportional to i<sub>corr</sub></b>, doubling current density cuts wall lifetime cleanly in <b>HALF (½×)</b>!`;
        } else {
          msg = `<b>Not quite — look at Faraday's Law on the acetate!</b> Rate = 0.00327·(i<sub>corr</sub>·EW)/ρ. Doubling <b>i<sub>corr</sub></b> doubles the rate of metal loss, so pipe lifetime is cut in <b>HALF (½×)</b>!`;
        }
        acts = `<button class="sp-btn ${ovhLesson.quizChoice==='A'?'green':''}" onclick="CorrVHSTV.answerOvhQuiz('A')">A) Halves (½×)</button>
                <button class="sp-btn" onclick="CorrVHSTV.answerOvhQuiz('B')">B) Doubles (2×)</button>
                <button class="sp-btn" onclick="CorrVHSTV.answerOvhQuiz('C')">C) Same</button>
                <button class="sp-btn ghost" onclick="CorrVHSTV.setOvhStep(1)">↺ Step 1</button>`;
      }
    } else if (sh.id === "crevice") {
      const localPH = ovhLesson.inhibitorOn ? 7.1 : Math.max(1.6, Math.min(7.0, 1.5 + ovhLesson.gapMm * 5.2));
      if (ovhLesson.step === 1) {
        msg = `<b>Step 1 — Occluded Gap Starvation:</b> Watch dissolved O<sub>2</sub> vanish inside the tight gasket gap. Metal ions draw Cl<sup>−</sup> inward and hydrolyze water into HCl — turning the seam acidic!`;
        acts = `<button class="sp-btn gold" onclick="CorrVHSTV.setOvhStep(2)">⬇ Slide Reveal: Gap &amp; pH Lab →</button>
                <button class="sp-btn ghost" onclick="CorrVHSTV.returnSpeakerToSeat()">🪑 Sit Down</button>`;
      } else if (ovhLesson.step === 2) {
        msg = `<b>Step 2 — Eliminate the Occluded Gap!</b> At gap <b>${ovhLesson.gapMm.toFixed(2)} mm</b>, stagnant crevice pH drops to <b>${localPH.toFixed(1)}</b>${localPH < 3.5 ? " (ACTIVE ACID TRAP!)" : " (flushed)"}. Drop my green <b>Seal-Weld / PTFE Acetate</b> to block water entry!`;
        acts = `<button class="sp-btn ${ovhLesson.inhibitorOn?'green':'gold'}" onclick="CorrVHSTV.toggleInhibitorAcetate()">${ovhLesson.inhibitorOn ? '✓ Remove Seal-Weld Acetate' : '🛡 Drop Seal-Weld + PTFE Acetate'}</button>
                <button class="sp-btn" onclick="CorrVHSTV.setOvhStep(3)">⬇ Step 3: Quick Check →</button>
                <button class="sp-btn ghost" onclick="CorrVHSTV.returnSpeakerToSeat()">🪑 Sit Down</button>`;
      } else {
        if (!ovhLesson.quizChoice) {
          msg = `<b>Step 3 — Quick Check:</b> Why does pH plunge below 2 inside a stagnant steel crevice? Click your answer below or right on the screen!`;
        } else if (ovhLesson.quizChoice === "B") {
          msg = `<b>✓ Exactly right!</b> Dissolved metal ions hydrolyze water (<b>M<sup>+</sup> + H<sub>2</sub>O → MOH + H<sup>+</sup></b>) while Cl<sup>−</sup> migrates in to keep charge balance — creating hot HCl right inside the gap!`;
        } else {
          msg = `<b>Look at the reaction on the acetate!</b> Oxygen is actually <i>depleted</i> inside the crevice; <b>metal-ion hydrolysis + Cl<sup>−</sup> migration (B)</b> generates H<sup>+</sup> acid!`;
        }
        acts = `<button class="sp-btn" onclick="CorrVHSTV.answerOvhQuiz('A')">A) O₂ builds up</button>
                <button class="sp-btn ${ovhLesson.quizChoice==='B'?'green':''}" onclick="CorrVHSTV.answerOvhQuiz('B')">B) Hydrolysis + Cl⁻</button>
                <button class="sp-btn" onclick="CorrVHSTV.answerOvhQuiz('C')">C) Fast flow</button>
                <button class="sp-btn ghost" onclick="CorrVHSTV.setOvhStep(1)">↺ Step 1</button>`;
      }
    } else if (sh.id === "erosion") {
      const vCrit = ovhLesson.inhibitorOn ? 4.6 : 2.0;
      const stripped = ovhLesson.velMs > vCrit;
      if (ovhLesson.step === 1) {
        msg = `<b>Step 1 — Film Shear Stripping:</b> Protective Cu<sub>2</sub>O and thin inhibitor monolayers only work while intact. Watch turbulent flow rip surface flakes downstream once fluid velocity exceeds <b>v<sub>crit</sub></b>!`;
        acts = `<button class="sp-btn gold" onclick="CorrVHSTV.setOvhStep(2)">⬇ Slide Reveal: Velocity Lab →</button>
                <button class="sp-btn ghost" onclick="CorrVHSTV.returnSpeakerToSeat()">🪑 Sit Down</button>`;
      } else if (ovhLesson.step === 2) {
        msg = `<b>Step 2 — Test Fluid Velocity vs. Alloy Upgrade!</b> At <b>v = ${ovhLesson.velMs.toFixed(1)} m/s</b> (limit v<sub>crit</sub> = <b>${vCrit.toFixed(1)} m/s</b>), the protective film is <b>${stripped ? "RIPPED OFF!" : "INTACT ✓"}</b>. Drop my green <b>90-10 Cu-Ni Acetate</b> to more than double v<sub>crit</sub>!`;
        acts = `<button class="sp-btn ${ovhLesson.inhibitorOn?'green':'gold'}" onclick="CorrVHSTV.toggleInhibitorAcetate()">${ovhLesson.inhibitorOn ? '✓ Remove 90-10 Cu-Ni Acetate' : '🛡 Drop 90-10 Cu-Ni Upgrade Acetate'}</button>
                <button class="sp-btn" onclick="CorrVHSTV.setOvhStep(3)">⬇ Step 3: Quick Check →</button>
                <button class="sp-btn ghost" onclick="CorrVHSTV.returnSpeakerToSeat()">🪑 Sit Down</button>`;
      } else {
        if (!ovhLesson.quizChoice) {
          msg = `<b>Step 3 — Quick Check:</b> What happens when turbulent flow exceeds critical velocity <b>v<sub>crit</sub></b>?`;
        } else if (ovhLesson.quizChoice === "A") {
          msg = `<b>✓ Brilliant!</b> Fluid wall shear physically tears off the protective oxide/monolayer faster than it can repassivate — carving directional horseshoe pits!`;
        } else {
          msg = `<b>Check the velocity diagram!</b> Above <b>v<sub>crit</sub></b>, mechanical shear strips the protective film right off bare metal (<b>A</b>)!`;
        }
        acts = `<button class="sp-btn ${ovhLesson.quizChoice==='A'?'green':''}" onclick="CorrVHSTV.answerOvhQuiz('A')">A) Shear strips film</button>
                <button class="sp-btn" onclick="CorrVHSTV.answerOvhQuiz('B')">B) Film thickens</button>
                <button class="sp-btn" onclick="CorrVHSTV.answerOvhQuiz('C')">C) Zero effect</button>
                <button class="sp-btn ghost" onclick="CorrVHSTV.setOvhStep(1)">↺ Step 1</button>`;
      }
    } else if (sh.id === "scc") {
      const effK = ovhLesson.inhibitorOn ? ovhLesson.kApplied * 0.42 : ovhLesson.kApplied;
      const kThresh = ovhLesson.inhibitorOn ? 38 : 22;
      const cracking = effK > kThresh;
      if (ovhLesson.step === 1) {
        msg = `<b>Step 1 — The Deadly SCC Triad:</b> Brittle branching cracks race through ductile alloys only when <b>Tensile Stress (σ)</b>, a <b>Susceptible Alloy</b>, and a <b>Specific Corrosive Ion</b> act together!`;
        acts = `<button class="sp-btn gold" onclick="CorrVHSTV.setOvhStep(2)">⬇ Slide Reveal: K<sub>I</sub> &amp; Fix Lab →</button>
                <button class="sp-btn ghost" onclick="CorrVHSTV.returnSpeakerToSeat()">🪑 Sit Down</button>`;
      } else if (ovhLesson.step === 2) {
        msg = `<b>Step 2 — Break a Leg of the Triad!</b> Effective <b>K<sub>I</sub> = ${effK.toFixed(0)} MPa√m</b> vs threshold <b>K<sub>ISCC</sub> = ${kThresh} MPa√m</b> → <b>${cracking ? "CRACK PROPAGATING!" : "CRACK ARRESTED ✓"}</b>. Drop my green <b>Shot Peen + T73 Acetate</b> to put the surface in compression!`;
        acts = `<button class="sp-btn ${ovhLesson.inhibitorOn?'green':'gold'}" onclick="CorrVHSTV.toggleInhibitorAcetate()">${ovhLesson.inhibitorOn ? '✓ Remove Shot-Peen + T73 Acetate' : '🛡 Drop Shot-Peen + T73 Acetate'}</button>
                <button class="sp-btn" onclick="CorrVHSTV.setOvhStep(3)">⬇ Step 3: Quick Check →</button>
                <button class="sp-btn ghost" onclick="CorrVHSTV.returnSpeakerToSeat()">🪑 Sit Down</button>`;
      } else {
        if (!ovhLesson.quizChoice) {
          msg = `<b>Step 3 — Quick Check:</b> How many legs of the SCC Triad must an engineer remove to arrest stress corrosion cracking?`;
        } else if (ovhLesson.quizChoice === "C") {
          msg = `<b>✓ Spot on!</b> Because SCC requires ALL THREE simultaneously, removing <b>any 1 leg</b> (compressive shot peening, T73 temper, or blocking Cl<sup>−</sup>/H<sub>2</sub>S) completely halts cracking!`;
        } else {
          msg = `<b>Think about the Triad!</b> SCC collapses the moment you break <b>any 1 of the 3 legs (C)</b> — you don't need to remove all three!`;
        }
        acts = `<button class="sp-btn" onclick="CorrVHSTV.answerOvhQuiz('A')">A) All 3 legs</button>
                <button class="sp-btn" onclick="CorrVHSTV.answerOvhQuiz('B')">B) Exactly 2</button>
                <button class="sp-btn ${ovhLesson.quizChoice==='C'?'green':''}" onclick="CorrVHSTV.answerOvhQuiz('C')">C) Any 1 leg</button>
                <button class="sp-btn ghost" onclick="CorrVHSTV.setOvhStep(1)">↺ Step 1</button>`;
      }
    } else {
      acts = `<button class="sp-btn gold" onclick="CorrVHSTV.toggleOvhZoom()">⤢ Zoom Screen</button>
              <button class="sp-btn ghost" onclick="CorrVHSTV.returnSpeakerToSeat()">🪑 Return to Seat</button>`;
    }
    // Route Overhead sheets to their dedicated Overhead Projector speaker (Fontana, Easley, Blodgett, Hawkins)!
    const ovhSpeakers = new Set(["fontana", "easley", "blodgett", "hawkins"]);
    const spId = ovhSpeakers.has(sh.speaker) ? sh.speaker : "fontana";
    const spActor = CLASS_ACTORS.find(x => x.id === spId) || CLASS_ACTORS[1];
    setPresenter(spId, spActor.meta, spActor.name, msg, acts);
  }

  function renderOvhControls() {
    const bar = document.getElementById("vhs-ovh-bar");
    if (!bar) return;
    const sh = OVH_SHEETS[ovhSheetIdx] || OVH_SHEETS[0];
    let uniformRow = "";
    if (ACTIVE_OVH_IDS.has(sh.id) && ovhSubMode === "sheet") {
      const cfg = {
        uniform: { s2: "2. Faraday + Inhibitor", pLbl: `i<sub>corr</sub>: ${ovhLesson.icorr} μA/cm²`, min: 10, max: 120, step: 5, val: ovhLesson.icorr, key: "icorr", fixOn: "✓ Inhibitor On", fixOff: "+ Drop Inhibitor Sheet" },
        crevice: { s2: "2. Gap pH + Seal", pLbl: `Gap: ${ovhLesson.gapMm.toFixed(2)} mm`, min: 0.05, max: 1.5, step: 0.05, val: ovhLesson.gapMm, key: "gapMm", fixOn: "✓ Seal-Weld On", fixOff: "+ Drop Seal-Weld Sheet" },
        erosion: { s2: "2. Flow v + Cu-Ni", pLbl: `Flow v: ${ovhLesson.velMs.toFixed(1)} m/s`, min: 0.5, max: 6.0, step: 0.2, val: ovhLesson.velMs, key: "velMs", fixOn: "✓ 90-10 Cu-Ni On", fixOff: "+ Drop Cu-Ni Upgrade" },
        scc:     { s2: "2. K<sub>I</sub> + Peen/T73", pLbl: `K<sub>I</sub>: ${ovhLesson.kApplied} MPa√m`, min: 10, max: 56, step: 2, val: ovhLesson.kApplied, key: "kApplied", fixOn: "✓ Peen+T73 On", fixOff: "+ Drop Peen+T73 Sheet" }
      }[sh.id];
      uniformRow = `<div class="ovh-sheet-row" style="font-size:11px;color:#ffd166;font-weight:800;">
           <span>ACTIVE LESSON:</span>
           <button class="ovh-chip ${ovhLesson.step===1?'active':''}" onclick="CorrVHSTV.setOvhStep(1)">1. Live Trace</button>
           <button class="ovh-chip ${ovhLesson.step===2?'active':''}" onclick="CorrVHSTV.setOvhStep(2)">${cfg.s2}</button>
           <button class="ovh-chip ${ovhLesson.step===3?'active':''}" onclick="CorrVHSTV.setOvhStep(3)">3. Concept Check</button>
           ${ovhLesson.step >= 2 ? `
             <span style="margin-left:6px;color:#7be6ff;">${cfg.pLbl}</span>
             <input type="range" min="${cfg.min}" max="${cfg.max}" step="${cfg.step}" value="${cfg.val}" oninput="CorrVHSTV.setOvhParam('${cfg.key}', this.value)" style="width:95px;accent-color:#ffd166;" />
             <button class="ovh-chip ${ovhLesson.inhibitorOn?'active':''}" onclick="CorrVHSTV.toggleInhibitorAcetate()">${ovhLesson.inhibitorOn?cfg.fixOn:cfg.fixOff}</button>
           ` : ""}
         </div>`;
    }
    const pbRow = sh.id === "pourbaix" && ovhSubMode === "sheet"
      ? `<div class="ovh-sheet-row" style="font-size:11px;color:#ffd166;font-weight:800;">
           <span>STACK CLEAR ACETATES:</span>
           <button class="ovh-chip ${ovhPb.water?'active':''}" onclick="CorrVHSTV.toggleOvhPb('water')">${ovhPb.water?'✓ ':''}Sheet 1: H₂O Lines (a &amp; b)</button>
           <button class="ovh-chip ${ovhPb.fe?'active':''}" onclick="CorrVHSTV.toggleOvhPb('fe')">${ovhPb.fe?'✓ ':''}Sheet 2: Iron (Fe)</button>
           <button class="ovh-chip ${ovhPb.al?'active':''}" onclick="CorrVHSTV.toggleOvhPb('al')">${ovhPb.al?'✓ ':''}Sheet 3: Amphoteric Al</button>
         </div>`
      : "";
    bar.innerHTML = `
      <div class="ovh-sheet-row">
        <button class="v-btn ${ovhSubMode==='manim'?'teal':''}" style="padding:5px 10px;font-size:11px;" onclick="CorrVHSTV.setOvhMode('${ovhSubMode==='manim'?'sheet':'manim'}')">
          ${ovhSubMode==='manim' ? '📄 Back to Acetate Lesson' : '🎞 Play Animated 8-Forms Lesson'}
        </button>
        <button class="v-btn cyan" style="padding:5px 10px;font-size:11px;" onclick="CorrVHSTV.toggleOvhZoom()">${ovhZoom ? '⤡ Full Room' : '⤢ Zoom Projector Screen'}</button>
        <span style="font-size:11px;color:#ffd166;font-weight:800;margin-left:4px;">VIS-À-VIS PEN:</span>
        ${["#1d4ed8","#dc2626","#15803d","#111827"].map(c =>
          `<button class="chalk-swatch ${ovhMarkerCol===c?'active':''}" style="background:${c};width:20px;height:20px;" onclick="CorrVHSTV.setOvhMarker('${c}')"></button>`
        ).join("")}
        <button class="v-btn" style="padding:4px 9px;font-size:10.5px;" onclick="CorrVHSTV.wipeOvhMarker()">🧽 Wipe Acetate</button>
      </div>
      ${uniformRow}
      <div class="ovh-sheet-row ovh-sheets-tabs">
        ${OVH_SHEETS.map((s, i) =>
          `<button class="ovh-chip ${ovhSubMode==='sheet' && i===ovhSheetIdx ? 'active' : ''}" onclick="CorrVHSTV.setOvhSheet(${i})">${s.short}</button>`
        ).join("")}
      </div>
      ${pbRow}
    `;
  }

  function initOvhDraw() {
    const cv = document.getElementById("ovh-draw-cv");
    if (!cv || cv._bound) return;
    cv._bound = true;
    const ctx = cv.getContext("2d");
    const pt = ev => {
      const r = cv.getBoundingClientRect();
      return { x: (ev.clientX - r.left) * (cv.width / r.width), y: (ev.clientY - r.top) * (cv.height / r.height) };
    };
    cv.addEventListener("pointerdown", ev => {
      if (!ovhOpen || ovhSubMode === "manim") return;
      const p = pt(ev);
      // Clicking directly on Step 3 A/B/C answers on ANY active overhead lesson selects them cleanly!
      if (ACTIVE_OVH_IDS.has(OVH_SHEETS[ovhSheetIdx]?.id) && ovhLesson.step === 3 && p.y >= 380 && p.y <= 440) {
        if (p.x < 260) CorrVHSTV.answerOvhQuiz("A");
        else if (p.x < 460) CorrVHSTV.answerOvhQuiz("B");
        else CorrVHSTV.answerOvhQuiz("C");
        return;
      }
      ovhDrawing = true; ovhLast = p; cv.setPointerCapture(ev.pointerId);
    });
    cv.addEventListener("pointermove", ev => {
      if (!ovhDrawing || !ovhLast) return;
      const p = pt(ev);
      ctx.strokeStyle = ovhMarkerCol; ctx.globalAlpha = 0.85;
      ctx.lineWidth = 4.2; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(ovhLast.x, ovhLast.y); ctx.lineTo(p.x, p.y); ctx.stroke();
      ctx.globalAlpha = 1; ovhLast = p;
    });
    const end = () => { ovhDrawing = false; ovhLast = null; };
    cv.addEventListener("pointerup", end);
    cv.addEventListener("pointercancel", end);
  }

  function updateOverheadCart(dt, tSec) {
    const target = ovhOpen ? 1.0 : 0.0;
    // Smooth natural rolling pace down the center aisle from back center!
    ovhDepth += (target - ovhDepth) * Math.min(1, dt * 2.75);
    if (Math.abs(target - ovhDepth) < 0.004) ovhDepth = target;
    const cart = document.getElementById("ovh-cart");
    if (cart) {
      // Physically rolls OUT from back-center of the open linoleum aisle (x=50%, b=35.8%, scale=0.42)
      // straight down the sunlit center aisle, then gently angles right into operating spot (x=64%, b=15%, scale=1.0)!
      const d = ovhDepth;
      const ease = d < 0.5 ? 2 * d * d : 1 - Math.pow(-2 * d + 2, 2) / 2;
      const xPct = 50.0 + 14.0 * Math.pow(ease, 1.45);
      const bPct = 35.8 - 20.8 * ease;
      const sc = 0.42 + 0.58 * ease;
      const moving = Math.abs(target - d) > 0.02;
      const bump = moving ? Math.sin(d * 38) * 2.2 : 0;
      const sway = moving ? Math.sin(d * 19) * 1.1 : 0;
      cart.style.left = `${xPct.toFixed(2)}%`;
      cart.style.bottom = `${bPct.toFixed(2)}%`;
      cart.style.opacity = d <= 0.01 ? "0" : Math.min(1, d * 5.5).toFixed(2);
      cart.style.pointerEvents = (ovhOpen && d > 0.4) ? "auto" : "none";
      cart.style.transform = `translateX(-50%) translateY(${bump.toFixed(1)}px) scale(${sc.toFixed(3)}) rotate(${sway.toFixed(2)}deg)`;
    }
    if (ovhOpen && ovhSubMode === "sheet") {
      ovhLesson.stepTime += dt;
      ovhLesson.sheetDropT = Math.min(1, ovhLesson.sheetDropT + dt * 1.45);
      ovhLesson.inhibDropT = Math.min(1, ovhLesson.inhibDropT + dt * 1.6);
      drawOverheadSheet(tSec);
    }
  }

  // Draws authentic Vis-a-Vis wet-erase ink overhead acetate sheets with physical drop-skew alignment,
  // paper reveal mask, live animated Vis-a-Vis marker tracing, and stackable inhibitor acetate!
  function drawOverheadSheet(t) {
    const cv = document.getElementById("ovh-sheet-cv");
    if (!cv) return;
    const ctx = cv.getContext("2d");
    const w = cv.width, h = cv.height;
    ctx.clearRect(0, 0, w, h);

    // Physical acetate drop-and-straighten transform (slides in slightly skewed -4.2 deg then nudges straight!)
    const dropE = 1 - Math.pow(1 - ovhLesson.sheetDropT, 3);
    const skewRad = (1 - dropE) * (-0.075) + (ovhLesson.sheetDropT > 0.55 && ovhLesson.sheetDropT < 0.95 ? Math.sin((ovhLesson.sheetDropT - 0.55) * 16) * 0.012 : 0);
    const slideX = (1 - dropE) * 95;
    const slideY = (1 - dropE) * -32;

    ctx.save();
    ctx.translate(w / 2 + slideX, h / 2 + slideY);
    ctx.rotate(skewRad);
    ctx.translate(-w / 2, -h / 2);

    // Subtle translucent acetate grid lines + registration border
    ctx.strokeStyle = "rgba(37, 99, 235, 0.08)"; ctx.lineWidth = 1;
    for (let x = 36; x < w; x += 36) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = 36; y < h; y += 36) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

    const sh = OVH_SHEETS[ovhSheetIdx] || OVH_SHEETS[0];
    ctx.strokeStyle = "rgba(15, 23, 42, 0.4)"; ctx.lineWidth = 2;
    ctx.strokeRect(14, 12, w - 28, h - 24);

    // Bold Vis-a-Vis Royal Blue Header
    ctx.fillStyle = "#1e3a8a"; ctx.font = "bold 20px Georgia, serif"; ctx.textAlign = "left";
    ctx.fillText(sh.title.toUpperCase(), 26, 46);
    ctx.strokeStyle = "#1d4ed8"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(26, 56); ctx.lineTo(w - 26, 56); ctx.stroke();

    ctx.fillStyle = "#991b1b"; ctx.font = "bold 12px 'SF Mono', monospace"; ctx.textAlign = "right";
    ctx.fillText(sh.name, w - 26, 44);
    ctx.textAlign = "left";

    // Draw live animated mechanism diagram for each of the 8 Forms + Stackable Pourbaix!
    ctx.save();
    if (sh.id === "uniform") {
      // ACTIVE 3-STEP INTERACTIVE LESSON ON FORM 1 UNIFORM CORROSION!
      const effI = ovhLesson.inhibitorOn ? ovhLesson.icorr * 0.15 : ovhLesson.icorr;
      const mmYr = 0.00327 * effI * 27.92 / 7.87;
      const lifeYrs = 6.0 / Math.max(0.01, mmYr);
      const lossFrac = Math.min(0.68, (effI / 120) * (0.45 + 0.35 * (Math.sin(t * 1.4) * 0.5 + 0.5)));
      const lossPx = lossFrac * 78;

      // Steel pipe wall dissolving evenly
      ctx.fillStyle = "rgba(100,116,139,0.28)"; ctx.fillRect(62, 134 + lossPx, 596, 102 - lossPx);
      ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 2.8; ctx.strokeRect(62, 134 + lossPx, 596, 102 - lossPx);
      ctx.setLineDash([7, 5]); ctx.strokeStyle = "#dc2626";
      ctx.beginPath(); ctx.moveTo(62, 134); ctx.lineTo(658, 134); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = "#dc2626"; ctx.font = "bold 14px Georgia, serif";
      ctx.fillText("Original 6.0 mm Wall (even thinning Δx)", 70, 98);

      // Animated Fe2+ ions leaving (rate visually slows WAY down when Inhibitor Acetate drops!)
      const ionCount = ovhLesson.inhibitorOn ? 2 : Math.max(4, Math.round(effI / 12));
      for (let i = 0; i < ionCount; i++) {
        const yOff = (t * (ovhLesson.inhibitorOn ? 12 : 34) + i * 19) % 24;
        ctx.fillStyle = ovhLesson.inhibitorOn ? "#15803d" : "#dc2626";
        ctx.font = "bold 12.5px 'SF Mono', monospace";
        ctx.fillText("Fe²⁺", 86 + (i * (540 / ionCount)), 134 + lossPx - yOff);
      }
      ctx.fillStyle = "#0f172a"; ctx.font = "bold 16px Georgia, serif";
      ctx.fillText("CARBON STEEL SUBSTRATE  (Fe → Fe²⁺ + 2e⁻)", 148, 222);

      // LIVE VIS-A-VIS MARKER ANIMATED ANNOTATION (Draws itself progressively in Step 1!)
      const traceP = Math.min(1, ovhLesson.stepTime / 1.8);
      ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 3.2; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(358, 230); ctx.lineTo(358 + 165 * traceP, 230);
      ctx.stroke();
      if (traceP > 0.45) {
        const aP = (traceP - 0.45) / 0.55;
        ctx.strokeStyle = "#1d4ed8"; ctx.lineWidth = 2.8;
        ctx.beginPath(); ctx.moveTo(570, 82); ctx.lineTo(570, 82 + (50 + lossPx) * aP); ctx.stroke();
        ctx.fillStyle = "#1d4ed8"; ctx.font = "bold 13px Georgia, serif";
        ctx.fillText("Δx (uniform)", 578, 108);
      }

      // STEP 2 REGION (y = 250..340): Faraday's Wall-Loss Equation & Live Pipe Lifetime Readout!
      ctx.fillStyle = "rgba(30, 58, 138, 0.08)"; ctx.fillRect(36, 250, w - 72, 84);
      ctx.strokeStyle = "#1d4ed8"; ctx.lineWidth = 2; ctx.strokeRect(36, 250, w - 72, 84);
      drawSubText(ctx, "FARADAY RATE = 0.00327 · (i", "corr", " · EW) / ρ", 54, 278, 16, "#1e3a8a", "left");
      drawSubText(ctx, "i", "corr", ` = ${effI.toFixed(1)} μA/cm²  →  ${mmYr.toFixed(2)} mm/yr  →  Pipe Life: ${lifeYrs.toFixed(1)} yrs`,
        54, 316, 17, ovhLesson.inhibitorOn ? "#15803d" : "#b91c1c", "left");

      // STEP 3 REGION (y = 358..434): Clean 2-Line On-Screen Interactive Concept Check!
      drawSubText(ctx, "CONCEPT CHECK: Double i", "corr", " (2×) → What happens to pipe lifetime?", 44, 378, 14.5, "#0f172a", "left");
      const opts = [
        { k: "A", lbl: "A) Halves (½×)", x: 76 },
        { k: "B", lbl: "B) Doubles (2×)", x: 286 },
        { k: "C", lbl: "C) Stays Same", x: 500 }
      ];
      opts.forEach(o => {
        ctx.fillStyle = "#1e3a8a"; ctx.font = "bold 15px Georgia, serif";
        ctx.fillText(o.lbl, o.x, 414);
        if (ovhLesson.quizChoice === o.k) {
          ctx.strokeStyle = o.k === "A" ? "#15803d" : "#dc2626";
          ctx.lineWidth = 3.6;
          ctx.beginPath(); ctx.ellipse(o.x + 62, 408, 72, 18, -0.04, 0, Math.PI * 2); ctx.stroke();
        }
      });

      // STACKABLE GREEN INHIBITOR ACETATE OVERLAY (Drops skew -> straight cleanly on the steel surface!)
      if (ovhLesson.inhibitorOn) {
        const ie = 1 - Math.pow(1 - ovhLesson.inhibDropT, 3);
        ctx.save();
        ctx.translate(w / 2 + (1 - ie) * -75, 166 + (1 - ie) * -30);
        ctx.rotate((1 - ie) * 0.08);
        ctx.fillStyle = "rgba(22, 163, 74, 0.24)";
        ctx.fillRect(-300, -18, 600, 36);
        ctx.strokeStyle = "#15803d"; ctx.lineWidth = 2.6;
        ctx.strokeRect(-300, -18, 600, 36);
        drawSubText(ctx, "OVERLAY ACETATE #2: ADSORBED INHIBITOR (−85% i", "corr", "!)", 0, 6, 14, "#14532d", "center");
        ctx.restore();
        ctx.textAlign = "left";
      }

      // CLASSIC 1990s CARDBOARD PAPER REVEAL MASK SLIDING DOWN TO UNCOVER STEPS 2 & 3!
      const maskTop = Math.round(h * ovhLesson.revealY);
      if (maskTop < h - 18) {
        ctx.fillStyle = "#3f382e"; // Opaque shadowed paper card sitting on the overhead glass!
        ctx.fillRect(16, maskTop, w - 32, h - maskTop - 14);
        ctx.fillStyle = "#5c5346";
        ctx.fillRect(16, maskTop, w - 32, 6);
        ctx.fillStyle = "rgba(255, 244, 214, 0.72)";
        ctx.font = "bold 14px Georgia, serif"; ctx.textAlign = "center";
        ctx.fillText("▲ PAPER REVEAL CARD — Click 'Slide Reveal' below to uncover next step! ▲", w / 2, Math.min(h - 32, maskTop + 36));
        ctx.textAlign = "left";
      }
    } else if (sh.id === "galvanic") {
      // Small Steel Anode bolt coupled to Large Bronze Cathode flange
      ctx.fillStyle = "rgba(217,119,6,0.28)"; ctx.fillRect(300, 185, 340, 130);
      ctx.strokeStyle = "#b45309"; ctx.lineWidth = 3; ctx.strokeRect(300, 185, 340, 130);
      ctx.fillStyle = "rgba(220,38,38,0.25)"; ctx.fillRect(110, 210, 85, 105);
      ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 3; ctx.strokeRect(110, 210, 85, 105);
      // Electron wire arc
      ctx.strokeStyle = "#1d4ed8"; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(152, 210); ctx.quadraticCurveTo(310, 95, 470, 185); ctx.stroke();
      const ex = 152 + ((t * 110) % 318);
      const ey = 195 - Math.sin(((ex - 152) / 318) * Math.PI) * 72;
      ctx.fillStyle = "#1d4ed8"; ctx.beginPath(); ctx.arc(ex, ey, 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.font = "bold 10px sans-serif"; ctx.fillText("e⁻", ex - 5, ey + 3);
      ctx.fillStyle = "#dc2626"; ctx.font = "bold 15px Georgia, serif"; ctx.fillText("SMALL ANODE", 102, 336);
      ctx.fillStyle = "#b45309"; ctx.fillText("LARGE BRONZE CATHODE (O₂ + 2H₂O + 4e⁻ → 4OH⁻)", 285, 336);
    } else if (sh.id === "crevice") {
      // DR. ANNIE EASLEY — ACTIVE 3-STEP INTERACTIVE CREVICE LESSON!
      const localPH = ovhLesson.inhibitorOn ? 7.1 : Math.max(1.6, Math.min(7.0, 1.5 + ovhLesson.gapMm * 5.2));
      const gapPx = Math.round(12 + Math.min(1.5, ovhLesson.gapMm) * 20);
      const metalY = 165 + gapPx;
      ctx.fillStyle = "rgba(100,116,139,0.28)"; ctx.fillRect(72, metalY, 576, 232 - metalY);
      ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 2.8; ctx.strokeRect(72, metalY, 576, 232 - metalY);
      ctx.fillStyle = "rgba(51,65,85,0.48)"; ctx.fillRect(205, 118, 310, 47);
      ctx.strokeRect(205, 118, 310, 47);
      ctx.fillStyle = "#fff"; ctx.font = "bold 14px Georgia, serif"; ctx.fillText("GASKET / WASHER (BLOCKS O₂)", 238, 146);
      const acidPulse = localPH < 4.0 ? (0.32 + 0.18 * Math.sin(t * 4)) : 0.12;
      ctx.fillStyle = ovhLesson.inhibitorOn ? "rgba(22,163,74,0.28)" : `rgba(220,38,38,${acidPulse})`;
      ctx.fillRect(208, 165, 304, gapPx);
      if (!ovhLesson.inhibitorOn) {
        ctx.fillStyle = "#b91c1c";
        ctx.font = "bold 12px 'SF Mono', monospace";
        ctx.fillText(`pH = ${localPH.toFixed(1)}  ·  Cl⁻ + H⁺ ACID TRAP`, 222, 165 + gapPx * 0.72);
      }
      ctx.fillStyle = "#15803d"; ctx.font = "bold 13px Georgia, serif";
      ctx.fillText("O₂ Cathode", 84, 148); ctx.fillText("O₂ Cathode", 542, 148);

      // Step 2 box: Hydrolysis & Live pH Readout
      ctx.fillStyle = "rgba(30, 58, 138, 0.08)"; ctx.fillRect(36, 248, w - 72, 86);
      ctx.strokeStyle = "#1d4ed8"; ctx.lineWidth = 2; ctx.strokeRect(36, 248, w - 72, 86);
      ctx.fillStyle = "#1e3a8a"; ctx.font = "bold 15px 'SF Mono', monospace";
      ctx.fillText("HYDROLYSIS:  M⁺ + H₂O → MOH + H⁺  (Cl⁻ migrates in!)", 52, 278);
      ctx.fillStyle = localPH < 4.0 ? "#b91c1c" : "#15803d"; ctx.font = "bold 16px 'SF Mono', monospace";
      ctx.fillText(`Gap = ${ovhLesson.gapMm.toFixed(2)} mm  →  Local pH = ${localPH.toFixed(1)}  (${ovhLesson.inhibitorOn ? "SEALED SAFE ✓" : localPH < 4.0 ? "SELF-ACCELERATING!" : "Flushed"})`, 52, 314);

      // Step 3 Concept Check
      ctx.fillStyle = "#0f172a"; ctx.font = "bold 14.5px Georgia, serif";
      ctx.fillText("CONCEPT CHECK: Why does pH plunge below 2 inside a stagnant steel crevice?", 44, 376);
      [{ k: "A", lbl: "A) O₂ builds up", x: 56 }, { k: "B", lbl: "B) Hydrolysis + Cl⁻", x: 256 }, { k: "C", lbl: "C) Fast flow", x: 500 }].forEach(o => {
        ctx.fillStyle = "#1e3a8a"; ctx.font = "bold 14.5px Georgia, serif"; ctx.fillText(o.lbl, o.x, 414);
        if (ovhLesson.quizChoice === o.k) {
          ctx.strokeStyle = o.k === "B" ? "#15803d" : "#dc2626"; ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.ellipse(o.x + 76, 408, 86, 18, -0.03, 0, Math.PI * 2); ctx.stroke();
        }
      });

      if (ovhLesson.inhibitorOn) {
        const ie = 1 - Math.pow(1 - ovhLesson.inhibDropT, 3);
        ctx.save(); ctx.translate(w / 2 + (1 - ie) * -75, 172 + (1 - ie) * -28); ctx.rotate((1 - ie) * 0.08);
        ctx.fillStyle = "rgba(22, 163, 74, 0.24)"; ctx.fillRect(-290, -18, 580, 36);
        ctx.strokeStyle = "#15803d"; ctx.lineWidth = 2.6; ctx.strokeRect(-290, -18, 580, 36);
        ctx.fillStyle = "#14532d"; ctx.font = "bold 13.5px 'SF Mono', monospace"; ctx.textAlign = "center";
        ctx.fillText("OVERLAY ACETATE #2: CONTINUOUS SEAL-WELD + PTFE GASKET!", 0, 5);
        ctx.restore(); ctx.textAlign = "left";
      }
      const maskTop = Math.round(h * ovhLesson.revealY);
      if (maskTop < h - 18) {
        ctx.fillStyle = "#3f382e"; ctx.fillRect(16, maskTop, w - 32, h - maskTop - 14);
        ctx.fillStyle = "#5c5346"; ctx.fillRect(16, maskTop, w - 32, 6);
        ctx.fillStyle = "rgba(255,244,214,0.72)"; ctx.font = "bold 14px Georgia, serif"; ctx.textAlign = "center";
        ctx.fillText("▲ PAPER REVEAL CARD — Click 'Slide Reveal' below to uncover next step! ▲", w / 2, Math.min(h - 32, maskTop + 36));
        ctx.textAlign = "left";
      }
    } else if (sh.id === "pitting") {
      // Passive Cr2O3 film broken by Cl- into deep undercut pit
      ctx.fillStyle = "rgba(100,116,139,0.24)"; ctx.fillRect(90, 205, 540, 130);
      ctx.fillStyle = "rgba(21,128,61,0.35)"; ctx.fillRect(90, 185, 230, 20); ctx.fillRect(400, 185, 230, 20);
      ctx.strokeStyle = "#15803d"; ctx.lineWidth = 2.5; ctx.strokeRect(90, 185, 230, 20); ctx.strokeRect(400, 185, 230, 20);
      // Undercut deep pit cavity
      const pDepth = 65 + Math.sin(t * 2) * 14;
      ctx.fillStyle = "#fef2f2"; ctx.beginPath(); ctx.ellipse(360, 205 + pDepth * 0.55, 58, pDepth * 0.65, 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 3; ctx.stroke();
      ctx.fillStyle = "#dc2626"; ctx.font = "bold 14px 'SF Mono', monospace";
      ctx.fillText("Cl⁻ BREAKDOWN", 300, 152);
      ctx.fillText("H⁺ + Cl⁻ + Fe²⁺", 296, 205 + pDepth * 0.58);
      ctx.fillStyle = "#15803d"; ctx.fillText("Intact Cr₂O₃ Film", 112, 174); ctx.fillText("Intact Cr₂O₃ Film", 442, 174);
    } else if (sh.id === "igc") {
      // Polygonal grains with Cr23C6 carbide dots along grain boundaries!
      const polys = [
        [[110,120],[260,110],[285,220],[135,235]],
        [[260,110],[440,115],[420,230],[285,220]],
        [[440,115],[605,125],[585,240],[420,230]],
        [[135,235],[285,220],[310,335],[125,330]],
        [[285,220],[420,230],[455,335],[310,335]],
        [[420,230],[585,240],[595,335],[455,335]]
      ];
      polys.forEach(p => {
        ctx.fillStyle = "rgba(59,130,246,0.12)"; ctx.beginPath();
        p.forEach((pt, i) => i===0 ? ctx.moveTo(pt[0], pt[1]) : ctx.lineTo(pt[0], pt[1]));
        ctx.closePath(); ctx.fill(); ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 3.5; ctx.stroke();
      });
      // Glowing Cr23C6 precipitates on boundary
      ctx.fillStyle = "#111827";
      [[272,165],[285,220],[352,225],[420,230],[430,175],[298,280]].forEach(([x,y]) => {
        ctx.beginPath(); ctx.arc(x, y, 5.5 + Math.sin(t*4)*1.2, 0, Math.PI*2); ctx.fill();
      });
      ctx.fillStyle = "#991b1b"; ctx.font = "bold 15px Georgia, serif";
      ctx.fillText("Cr₂₃C₆ carbides starve grain boundaries (<11% Cr) → Corrosion races between grains!", 92, 360);
    } else if (sh.id === "dealloy") {
      // Yellow Brass turning into porous red Copper sponge!
      ctx.fillStyle = "rgba(234,179,8,0.35)"; ctx.fillRect(95, 165, 270, 160);
      ctx.fillStyle = "rgba(185,28,28,0.28)"; ctx.fillRect(365, 165, 260, 160);
      ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 3; ctx.strokeRect(95, 165, 530, 160);
      for (let i = 0; i < 24; i++) {
        ctx.fillStyle = "#fffbeb";
        ctx.beginPath(); ctx.arc(385 + (i % 6) * 40, 185 + Math.floor(i / 6) * 36, 7, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#b91c1c"; ctx.lineWidth = 1.5; ctx.stroke();
      }
      ctx.fillStyle = "#92400e"; ctx.font = "bold 16px Georgia, serif"; ctx.fillText("INTACT YELLOW BRASS (Cu-30%Zn)", 108, 250);
      ctx.fillStyle = "#991b1b"; ctx.fillText("POROUS Cu SPONGE (Zn Leached!)", 378, 352);
      ctx.fillStyle = "#1d4ed8"; ctx.font = "bold 14px 'SF Mono', monospace";
      ctx.fillText("Zn²⁺ →", 500 + (t * 35) % 90, 145);
    } else if (sh.id === "erosion") {
      // DR. KATHARINE BURR BLODGETT — ACTIVE 3-STEP INTERACTIVE EROSION-CORROSION LESSON!
      const vCrit = ovhLesson.inhibitorOn ? 4.6 : 2.0;
      const stripped = ovhLesson.velMs > vCrit;
      ctx.fillStyle = "rgba(180,83,9,0.28)"; ctx.fillRect(72, 185, 576, 48);
      ctx.strokeStyle = "#78350f"; ctx.lineWidth = 2.8; ctx.strokeRect(72, 185, 576, 48);
      // Protective Cu2O / monolayer film (intact across entire wall if v <= v_crit, torn into flakes if v > v_crit!)
      ctx.fillStyle = "#15803d";
      ctx.fillRect(72, 173, stripped ? 205 : 576, 12);
      if (stripped) {
        ctx.fillStyle = "#dc2626";
        for (let f = 0; f < 7; f++) {
          const fx = 285 + ((t * (70 + ovhLesson.velMs * 26) + f * 48) % 340);
          const fy = 168 - Math.sin((fx - 285) * 0.03) * 38;
          ctx.fillRect(fx, fy, 15, 6);
        }
      }
      ctx.strokeStyle = "#1d4ed8"; ctx.lineWidth = 2.4;
      for (let r = 0; r < 3; r++) {
        const y = 96 + r * 22;
        ctx.beginPath(); ctx.moveTo(80, y); ctx.bezierCurveTo(260, y, 360, y + (stripped ? 24 : 6), 636, y - 4); ctx.stroke();
      }
      drawSubText(ctx, "Turbulent Flow v vs Critical Limit v", "crit", stripped ? " → SHEAR STRIPS FILM!" : " → FILM INTACT ✓", 76, 84, 14, stripped ? "#b91c1c" : "#15803d", "left");

      // Step 2 box: Velocity vs Critical Limit
      ctx.fillStyle = "rgba(30, 58, 138, 0.08)"; ctx.fillRect(36, 248, w - 72, 86);
      ctx.strokeStyle = "#1d4ed8"; ctx.lineWidth = 2; ctx.strokeRect(36, 248, w - 72, 86);
      drawSubText(ctx, "CRITERION:  Keep fluid velocity v < v", "crit", " (Cu = 2.0 m/s · 90-10 Cu-Ni = 4.6 m/s)", 52, 278, 14.5, "#1e3a8a", "left");
      drawSubText(ctx, `Flow v = ${ovhLesson.velMs.toFixed(1)} m/s  |  v`, "crit", ` = ${vCrit.toFixed(1)} m/s  →  ${stripped ? "HORSESHOE PITTING!" : "PROTECTED FILM ✓"}`, 52, 314, 16, stripped ? "#b91c1c" : "#15803d", "left");

      // Step 3 Concept Check
      drawSubText(ctx, "CONCEPT CHECK: What happens when fluid velocity exceeds v", "crit", "?", 44, 376, 14.5, "#0f172a", "left");
      [{ k: "A", lbl: "A) Shear strips film", x: 52 }, { k: "B", lbl: "B) Film thickens", x: 274 }, { k: "C", lbl: "C) Zero effect", x: 492 }].forEach(o => {
        ctx.fillStyle = "#1e3a8a"; ctx.font = "bold 14.5px Georgia, serif"; ctx.fillText(o.lbl, o.x, 414);
        if (ovhLesson.quizChoice === o.k) {
          ctx.strokeStyle = o.k === "A" ? "#15803d" : "#dc2626"; ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.ellipse(o.x + 76, 408, 86, 18, -0.03, 0, Math.PI * 2); ctx.stroke();
        }
      });

      if (ovhLesson.inhibitorOn) {
        const ie = 1 - Math.pow(1 - ovhLesson.inhibDropT, 3);
        ctx.save(); ctx.translate(w / 2 + (1 - ie) * -75, 178 + (1 - ie) * -28); ctx.rotate((1 - ie) * 0.08);
        ctx.fillStyle = "rgba(22, 163, 74, 0.24)"; ctx.fillRect(-290, -18, 580, 36);
        ctx.strokeStyle = "#15803d"; ctx.lineWidth = 2.6; ctx.strokeRect(-290, -18, 580, 36);
        drawSubText(ctx, "OVERLAY ACETATE #2: 90-10 Cu-Ni ALLOY UPGRADE (v", "crit", " = 4.6 m/s!)", 0, 5, 13.5, "#14532d", "center");
        ctx.restore(); ctx.textAlign = "left";
      }
      const maskTop = Math.round(h * ovhLesson.revealY);
      if (maskTop < h - 18) {
        ctx.fillStyle = "#3f382e"; ctx.fillRect(16, maskTop, w - 32, h - maskTop - 14);
        ctx.fillStyle = "#5c5346"; ctx.fillRect(16, maskTop, w - 32, 6);
        ctx.fillStyle = "rgba(255,244,214,0.72)"; ctx.font = "bold 14px Georgia, serif"; ctx.textAlign = "center";
        ctx.fillText("▲ PAPER REVEAL CARD — Click 'Slide Reveal' below to uncover next step! ▲", w / 2, Math.min(h - 32, maskTop + 36));
        ctx.textAlign = "left";
      }
    } else if (sh.id === "scc") {
      // DR. WALTER LINCOLN HAWKINS — ACTIVE 3-STEP INTERACTIVE SCC TRIAD LESSON!
      const effK = ovhLesson.inhibitorOn ? ovhLesson.kApplied * 0.42 : ovhLesson.kApplied;
      const kThresh = ovhLesson.inhibitorOn ? 38 : 22;
      const cracking = effK > kThresh;
      ctx.fillStyle = "rgba(100,116,139,0.24)"; ctx.fillRect(156, 118, 408, 114);
      ctx.strokeStyle = "#1e293b"; ctx.lineWidth = 2.8; ctx.strokeRect(156, 118, 408, 114);
      // Tensile stress pull arrows (turn green compressive arrows when Shot-Peen Acetate drops!)
      ctx.strokeStyle = ovhLesson.inhibitorOn ? "#15803d" : "#dc2626"; ctx.lineWidth = 3.8;
      ctx.beginPath(); ctx.moveTo(146, 175); ctx.lineTo(74, 175); ctx.moveTo(574, 175); ctx.lineTo(646, 175); ctx.stroke();
      ctx.fillStyle = ovhLesson.inhibitorOn ? "#15803d" : "#dc2626"; ctx.font = "bold 15px Georgia, serif";
      if (ovhLesson.inhibitorOn) {
        drawSubText(ctx, "→ σ", "c", "", 76, 162, 15, "#15803d", "left");
        drawSubText(ctx, "σ", "c", " ←", 602, 162, 15, "#15803d", "left");
      } else {
        ctx.fillText("← σ", 76, 162);
        ctx.fillText("σ →", 602, 162);
      }
      // Branching lightning crack (arrests completely when effK <= kThresh!)
      const prog = cracking ? (0.45 + 0.52 * (0.5 + 0.5 * Math.sin(t * 2.4))) : 0.14;
      ctx.strokeStyle = cracking ? "#991b1b" : "#15803d"; ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(360, 118); ctx.lineTo(352, 118 + 38 * prog); ctx.lineTo(372, 118 + 74 * prog); ctx.lineTo(356, 118 + 104 * prog);
      if (cracking) {
        ctx.moveTo(352, 118 + 38 * prog); ctx.lineTo(322, 118 + 70 * prog);
        ctx.moveTo(372, 118 + 74 * prog); ctx.lineTo(404, 118 + 98 * prog);
      }
      ctx.stroke();
      ctx.fillStyle = "#1e3a8a"; ctx.font = "bold 13.5px Georgia, serif";
      ctx.fillText("SCC TRIAD: Tensile Stress (σ) + Susceptible Alloy + Specific Ion (Cl⁻ / H₂S)", 106, 98);

      // Step 2 box: Fracture Mechanics K_I vs K_ISCC
      ctx.fillStyle = "rgba(30, 58, 138, 0.08)"; ctx.fillRect(36, 248, w - 72, 86);
      ctx.strokeStyle = "#1d4ed8"; ctx.lineWidth = 2; ctx.strokeRect(36, 248, w - 72, 86);
      drawSubText(ctx, "FRACTURE CRITERION:  Cracks grow when K", "I", " > ", 52, 278, 15, "#1e3a8a", "left");
      drawSubText(ctx, "K", "ISCC", "  (Stage II Plateau)", 424, 278, 15, "#1e3a8a", "left");
      drawSubText(ctx, `Effective K`, "I", ` = ${effK.toFixed(0)} MPa√m  vs  Threshold ${kThresh} MPa√m  →  ${cracking ? "CRACKING!" : "ARRESTED ✓"}`, 52, 314, 15.5, cracking ? "#b91c1c" : "#15803d", "left");

      // Step 3 Concept Check
      ctx.fillStyle = "#0f172a"; ctx.font = "bold 14.5px Georgia, serif";
      ctx.fillText("CONCEPT CHECK: How many legs of the SCC Triad must you break to stop cracking?", 42, 376);
      [{ k: "A", lbl: "A) All 3 legs", x: 64 }, { k: "B", lbl: "B) Exactly 2", x: 280 }, { k: "C", lbl: "C) Any 1 leg", x: 492 }].forEach(o => {
        ctx.fillStyle = "#1e3a8a"; ctx.font = "bold 14.5px Georgia, serif"; ctx.fillText(o.lbl, o.x, 414);
        if (ovhLesson.quizChoice === o.k) {
          ctx.strokeStyle = o.k === "C" ? "#15803d" : "#dc2626"; ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.ellipse(o.x + 64, 408, 74, 18, -0.03, 0, Math.PI * 2); ctx.stroke();
        }
      });

      if (ovhLesson.inhibitorOn) {
        const ie = 1 - Math.pow(1 - ovhLesson.inhibDropT, 3);
        ctx.save(); ctx.translate(w / 2 + (1 - ie) * -75, 175 + (1 - ie) * -28); ctx.rotate((1 - ie) * 0.08);
        ctx.fillStyle = "rgba(22, 163, 74, 0.24)"; ctx.fillRect(-290, -18, 580, 36);
        ctx.strokeStyle = "#15803d"; ctx.lineWidth = 2.6; ctx.strokeRect(-290, -18, 580, 36);
        ctx.fillStyle = "#14532d"; ctx.font = "bold 13.5px 'SF Mono', monospace"; ctx.textAlign = "center";
        ctx.fillText("OVERLAY ACETATE #2: SHOT PEENING (COMPRESSIVE) + 7075-T73!", 0, 5);
        ctx.restore(); ctx.textAlign = "left";
      }
      const maskTop = Math.round(h * ovhLesson.revealY);
      if (maskTop < h - 18) {
        ctx.fillStyle = "#3f382e"; ctx.fillRect(16, maskTop, w - 32, h - maskTop - 14);
        ctx.fillStyle = "#5c5346"; ctx.fillRect(16, maskTop, w - 32, 6);
        ctx.fillStyle = "rgba(255,244,214,0.72)"; ctx.font = "bold 14px Georgia, serif"; ctx.textAlign = "center";
        ctx.fillText("▲ PAPER REVEAL CARD — Click 'Slide Reveal' below to uncover next step! ▲", w / 2, Math.min(h - 32, maskTop + 36));
        ctx.textAlign = "left";
      }
    } else if (sh.id === "pourbaix") {
      // STACKABLE CLEAR ACETATE POURBAIX SHEETS!
      const ox = 95, oy = 355, pw = 545, ph = 265;
      ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(ox, oy - ph); ctx.lineTo(ox, oy); ctx.lineTo(ox + pw, oy); ctx.stroke();
      ctx.fillStyle = "#0f172a"; ctx.font = "bold 14px 'SF Mono', monospace";
      ctx.fillText("E (V SHE)", 22, oy - ph + 14); ctx.fillText("pH  0 ──────────── 7 ──────────── 14", ox + 80, oy + 24);
      if (ovhPb.water) {
        ctx.strokeStyle = "#1d4ed8"; ctx.lineWidth = 2.6; ctx.setLineDash([8, 6]);
        ctx.beginPath(); ctx.moveTo(ox, oy - 210); ctx.lineTo(ox + pw, oy - 95); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(ox, oy - 120); ctx.lineTo(ox + pw, oy - 5); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = "#1d4ed8"; ctx.font = "bold 13px Georgia, serif";
        ctx.fillText("Line (b): O₂ / H₂O (−59 mV/pH)", ox + 280, oy - 185);
        ctx.fillText("Line (a): H⁺ / H₂ (−59 mV/pH)", ox + 35, oy - 48);
      }
      if (ovhPb.fe) {
        ctx.fillStyle = "rgba(21, 128, 61, 0.20)"; ctx.fillRect(ox + pw * 0.56, oy - 230, pw * 0.44, 155);
        ctx.strokeStyle = "#15803d"; ctx.lineWidth = 2.4; ctx.strokeRect(ox + pw * 0.56, oy - 230, pw * 0.44, 155);
        ctx.fillStyle = "#15803d"; ctx.font = "bold 14px Georgia, serif";
        ctx.fillText("Fe PASSIVE (Fe₂O₃/Fe₃O₄)", ox + pw * 0.61, oy - 145);
        ctx.fillStyle = "#dc2626"; ctx.fillText("Fe²⁺ Corrosion", ox + 55, oy - 150);
      }
      if (ovhPb.al) {
        ctx.fillStyle = "rgba(220, 38, 38, 0.22)"; ctx.fillRect(ox + pw * 0.68, oy - 245, pw * 0.32, 195);
        ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 2.6; ctx.strokeRect(ox + pw * 0.68, oy - 245, pw * 0.32, 195);
        ctx.fillStyle = "#991b1b"; ctx.font = "bold 15px Georgia, serif";
        ctx.fillText("AMPHOTERIC AlO₂⁻!", ox + pw * 0.70, oy - 110);
        ctx.fillStyle = "#15803d"; ctx.fillText("Al₂O₃ (pH 4–8.5)", ox + pw * 0.32, oy - 195);
      }
    }
    ctx.restore();

    // Bottom Vis-a-Vis Equation Band (only on non-active sheets; active 3-step lessons show live lab + Check above!)
    if (!ACTIVE_OVH_IDS.has(sh.id)) {
      ctx.fillStyle = "rgba(30, 58, 138, 0.10)"; ctx.fillRect(26, h - 56, w - 52, 34);
      ctx.fillStyle = "#1e3a8a"; ctx.font = "bold 14px 'SF Mono', monospace"; ctx.textAlign = "center";
      ctx.fillText(sh.eq, w / 2, h - 34);
      ctx.textAlign = "left";
    }
    ctx.restore(); // Closes acetate drop-skew transform!
  }
})();
