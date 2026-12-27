// =============================================================================
// CORROSION OPS // MSE 5951 Curriculum Catalog & Instructor Telemetry Store
// Covers McCafferty ("Introduction to Corrosion Science") & Denny Jones
// =============================================================================

window.CorrCurriculum = (function () {
  const STORAGE_KEY = "locke_corrosion_ops_v1";

  const MISSIONS = [
    {
      id: "m01",
      code: "M01",
      chapters: "McCafferty Ch. 1–3 · Jones Ch. 1–2",
      title: "Coastal Suspension Bridge",
      subtitle: "Half-Reactions, Faraday's Law & Amphoteric Pourbaix Balance",
      system: "Golden-Hour Marine Bridge Pier & Aluminum Deck Conduit",
      zoneLabel: "EARTH SHORELINE",
      mapX: 20, mapY: 85,
      color: "#ffaa33",
      art: "assets/coastal_bridge_bg.jpg",
      playable: true,
      url: "mission01_bridge/index.html",
      tools: ["Half-Reaction Lab", "Faraday Mass-Loss Solver", "Live Fe + Al Pourbaix (E-pH)", "Tidal Storm Test"],
      outcomes: [
        "LO 1.1: Identify anodic oxidation vs. cathodic O₂ reduction & H₂ evolution.",
        "LO 2.1: Convert current density i<sub>corr</sub> to penetration rate (mm/yr, mpy) via Faraday's Law.",
        "LO 3.2: Navigate coupled Fe & amphoteric Al Pourbaix regions without alkaline dissolution or H₂ embrittlement."
      ]
    },
    {
      id: "m02",
      code: "M02",
      chapters: "McCafferty Ch. 4–5 · Jones Ch. 3",
      title: "Chemical Heat Exchanger",
      subtitle: "Mixed-Potential Theory, Evans/Tafel Extrapolation & LPR",
      system: "Process Plant Acid-Loop Shell & Tube Exchanger",
      zoneLabel: "INDUSTRIAL COAST",
      mapX: 33, mapY: 74,
      color: "#ff7058",
      art: "assets/heat_exchanger_bg.jpg",
      playable: true,
      url: "mission02_exchanger/index.html",
      tools: ["Interactive Tafel (β<sub>a</sub>, β<sub>c</sub>)", "Stern-Geary LPR Probe", "O₂ Diffusion & Erosion-Corrosion"],
      outcomes: [
        "LO 4.1: Determine E<sub>corr</sub> and i<sub>corr</sub> from intersecting anodic & cathodic Evans lines.",
        "LO 5.2: Measure R<sub>p</sub> via Linear Polarization Resistance and detect mass-transport control."
      ]
    },
    {
      id: "m03",
      code: "M03",
      chapters: "McCafferty Ch. 6 · Jones Ch. 6",
      title: "Offshore Oil Rig & BOP",
      subtitle: "Galvanic Series, Cathode/Anode Area Ratios & Electrolyte IR Drop",
      system: "Continental-Shelf Blowout Preventer & Subsea Manifold",
      zoneLabel: "CONTINENTAL SHELF",
      mapX: 41, mapY: 89,
      color: "#38d6ff",
      art: "assets/deep_sea_bg.jpg",
      playable: false,
      url: null,
      tools: ["Galvanic Series Comparator", "Area-Ratio Multiplier", "IR-Drop Potential Mapper"],
      outcomes: [
        "LO 6.1: Predict galvanic acceleration from unfavorable A<sub>cathode</sub> / A<sub>anode</sub> ratios.",
        "LO 6.2: Diagnose anode-coating holiday failure traps and dielectric isolation."
      ]
    },
    {
      id: "m04",
      code: "M04",
      chapters: "McCafferty Ch. 7–8 · Jones Ch. 4, 7",
      title: "RV Nernst Submersible",
      subtitle: "Passivity, Active-Passive Tightrope & Cyclic Pitting Hysteresis",
      system: "Deep-Sea Trench Research Submersible (420m Thermal Vent Dive)",
      zoneLabel: "ABYSSAL TRENCH",
      mapX: 54, mapY: 82,
      color: "#2ee8a5",
      art: "assets/deep_sea_bg.jpg",
      playable: true,
      url: "mission04_submersible/index.html",
      tools: ["Evans Diagram", "Cyclic Potentiodynamic (CPP)", "Stern-Geary LPR", "Potentiostat Window"],
      outcomes: [
        "LO 7.1: Maintain an active-passive alloy between E<sub>pp</sub> and E<sub>pit</sub> as Cl⁻ and T shift.",
        "LO 8.1: Interpret positive vs. negative CPP hysteresis loops (E<sub>pit</sub> vs. E<sub>rp</sub>) in 304L, 316L, and Alloy 625.",
        "LO 8.2: Avoid galvanic pinhole traps under real capital budget constraints."
      ]
    },
    {
      id: "m05",
      code: "M05",
      chapters: "McCafferty Ch. 9 · Jones Ch. 13",
      title: "Trans-Oceanic Pipeline",
      subtitle: "SACP & ICCP Attenuation, Reference Electrodes & H₂ Overprotection",
      system: "120 km Subsea Natural Gas Trunkline & Rectifier Bed",
      zoneLabel: "DEEP SEAFLOOR",
      mapX: 67, mapY: 78,
      color: "#0099ee",
      art: "assets/deep_sea_bg.jpg",
      playable: false,
      url: null,
      tools: ["Cu/CuSO₄ & Ag/AgCl Reference Converter", "ICCP Attenuation Curve", "Stray-Current Tracer"],
      outcomes: [
        "LO 9.1: Size sacrificial Zn/Al anodes and ICCP rectifier beds to reach -850 mV vs. CSE.",
        "LO 9.2: Balance far-end IR drop against near-end cathodic disbondment & H₂ evolution."
      ]
    },
    {
      id: "m06",
      code: "M06",
      chapters: "McCafferty Ch. 10 · Jones Ch. 8–9",
      title: "Aircraft Wing Spar",
      subtitle: "Stress Corrosion Cracking (SCC), K<sub>ISCC</sub> & Corrosion Fatigue",
      system: "7075-T6 Marine Patrol Wing Box & High-Strength Fasteners",
      zoneLabel: "STRATOSPHERE",
      mapX: 22, mapY: 57,
      color: "#c78aff",
      art: "assets/aircraft_wing_bg.jpg",
      playable: true,
      url: "mission06_aircraft/index.html",
      tools: ["da/dt vs. K<sub>I</sub> (K<sub>ISCC</sub> / K<sub>IC</sub>)", "7075-T6 vs T73 Grain Scope", "Shot Peening & Inhibitor"],
      outcomes: [
        "LO 10.1: Eliminate one leg of the SCC triad (susceptible temper, tensile stress, Cl⁻ environment).",
        "LO 10.2: Distinguish mechanical K<sub>IC</sub> from environmentally assisted K<sub>ISCC</sub> thresholds."
      ]
    },
    {
      id: "m07",
      code: "M07",
      chapters: "McCafferty Ch. 11–12 · Jones Ch. 12",
      title: "Orbital Thermal Shield",
      subtitle: "High-Temperature Oxidation, Pilling-Bedworth Ratio & Parabolic Growth",
      system: "Reusable Orbital Re-Entry Nacelle & Ni-Cr Superalloy Shroud",
      zoneLabel: "LOW EARTH ORBIT",
      mapX: 44, mapY: 54,
      color: "#ffd166",
      art: "assets/hq_world_map_bg.jpg",
      playable: false,
      url: null,
      tools: ["Ellingham Stability Chart", "Pilling-Bedworth Calculator", "Parabolic Scale Timer"],
      outcomes: [
        "LO 11.1: Predict protective vs. spalling oxides via Pilling-Bedworth ratio (1 < PBR < 2).",
        "LO 11.2: Model parabolic scale thickening (x² = k<sub>p</sub> t) and Al₂O₃ / Cr₂O₃ chromia formers."
      ]
    },
    {
      id: "m08",
      code: "M08",
      chapters: "Capstone Synthesis · All Chapters",
      title: "Europa Cryobot Probe",
      subtitle: "Radiolytic O₂ Brine, Hydrothermal Plumes & Multi-Alloy Survival",
      system: "Jovian Subsurface Ocean Explorer (Europa & Enceladus Finale)",
      zoneLabel: "JUPITER / EUROPA",
      mapX: 59, mapY: 46,
      color: "#38d6ff",
      art: "assets/europa_ocean_env.jpg",
      playable: true,
      url: "mission08_europa/index.html",
      tools: ["Piloted Cryobot + Raman Beam", "True Pourbaix (Lines a & b)", "S-Shaped Active-Passive & K<sub>ISCC</sub>"],
      outcomes: [
        "LO 12.1: Synthesize thermodynamics, kinetics, localized attack, and CP on an uncrewed ocean world.",
        "LO 12.2: Optimize mass, power, and corrosion-life envelope with zero maintenance access."
      ]
    },
    {
      id: "m09",
      code: "M09",
      chapters: "Bonus Lab · Reverse Faraday & Area Ratio",
      title: "Electrochemical Escape",
      subtitle: "Weaponize Faraday's Law, Polarity & Reverse Pinhole Kerf on a Jail Bar!",
      system: "Coastal Fortress Cell — 12 mm Carbon Steel Window Bar",
      zoneLabel: "FORTRESS CELL",
      mapX: 10, mapY: 77,
      color: "#ffd166",
      art: "assets/jail_bar_bg.jpg",
      playable: true,
      url: "mission09_jailbreak/index.html",
      tools: ["Anodic Polarity Circuit", "Electrolyte Conductivity / IR", "2mm Razor Kerf (i = I/A)"],
      outcomes: [
        "LO B1: Prove why reversing battery polarity accidentally cathodically protects a steel bar.",
        "LO B2: Maximize penetration rate (mm/hr) using Faraday's Law, low-R brine/acid, and area concentration."
      ]
    },
    {
      id: "m10",
      code: "M10",
      chapters: "Fontana Lab Tribute · Ultra-High-Strength HE",
      title: "Jet Landing Gear (Urea HE)",
      subtitle: "Flight-Line Urea/Cl⁻ Splash, 300M vs AerMet 100 & LHE Zn-Ni Bake-Out",
      system: "Naval Carrier Fighter Main Strut (1950 MPa Steel)",
      zoneLabel: "CARRIER DECK",
      mapX: 47, mapY: 68,
      color: "#38d6ff",
      art: "assets/landing_gear_bg.jpg",
      playable: true,
      url: "mission10_landing_gear/index.html",
      tools: ["Diffusible H (C<sub>H</sub> vs K<sub>IH</sub>)", "Cadmium vs LHE Zn-Ni", "190 °C 24-hr Bake-Out"],
      outcomes: [
        "LO B3: Explain galvanic hydrogen charging at a sacrificial plating scratch in urea + Cl⁻.",
        "LO B4: Prevent delayed brittle touchdown failure via LHE Zn-Ni, H-relief bake-out, and AerMet 100."
      ]
    },
    {
      id: "m11",
      code: "M11",
      chapters: "Special Case · MIC & Biofilms",
      title: "RMS Titanic Rusticles",
      subtitle: "Microbiologically Influenced Corrosion (Halomonas & SRB) at 3,800m",
      system: "1912 High-Sulfur Riveted Wrought Steel Hull",
      zoneLabel: "NORTH ATLANTIC",
      mapX: 70, mapY: 88,
      color: "#ee7733",
      art: "assets/deep_sea_bg.jpg",
      playable: false,
      url: null,
      tools: ["SRB Biofilm H₂S Profiler", "Anodic Tubercle Cutaway", "1912 Slag-Inclusion SEM"],
      outcomes: [
        "LO B5: Model anaerobic sulfate-reducing bacteria (SRB) driving localized H₂S pitting under rusticles."
      ]
    },
    {
      id: "m12",
      code: "M12",
      chapters: "Special Case · Corrosion Fatigue",
      title: "Coastal Roller Coaster",
      subtitle: "Cyclic da/dN vs ΔK Fatigue & Hidden Crevices in Lakefront Track Welds",
      system: "High-G Tubular Steel Spine & Splash-Zone Footings",
      zoneLabel: "LAKEFRONT PARK",
      mapX: 16, mapY: 66,
      color: "#ff7058",
      art: "assets/coastal_bridge_bg.jpg",
      playable: false,
      url: null,
      tools: ["Paris-Law da/dN Scope", "Weld Crevice NDT Scanner", "Zn-Rich Primer & Drainage"],
      outcomes: [
        "LO B6: Separate pure mechanical fatigue limits from aqueous corrosion-fatigue acceleration."
      ]
    },
    {
      id: "m13",
      code: "M13",
      chapters: "Solar System · Alkaline Ocean World",
      title: "Enceladus Geyser Probe",
      subtitle: "Saturn's Alkaline pH 10 Na₂CO₃ Cryovolcanic Plumes (Amphoteric Trap!)",
      system: "South-Polar Tiger-Stripe Plume Flyer & Ice Diver",
      zoneLabel: "SATURN / ENCELADUS",
      mapX: 86, mapY: 45,
      color: "#c78aff",
      art: "assets/enceladus_ocean_env.jpg",
      playable: true,
      url: "mission08_europa/index.html#enceladus",
      tools: ["Piloted Cryobot under Saturn", "Alkaline Pourbaix (AlO₂⁻ Trap!)", "Expandable Active-Passive Scope"],
      outcomes: [
        "LO B7: Contrast Enceladus's alkaline carbonate ocean with Europa's acidic hydrothermal vents."
      ]
    },
    {
      id: "m14",
      code: "M14",
      chapters: "Solar System · Concentrated Acid Clouds",
      title: "Venus H₂SO₄ Aerobot",
      subtitle: "Concentrated Sulfuric-Acid Droplet Passivity at 52 km Cloud Altitude",
      system: "Buoyant Atmospheric Gondola & Tantalum Sensor Mast",
      zoneLabel: "VENUS CLOUDS",
      mapX: 13, mapY: 30,
      color: "#ffaa33",
      art: "assets/hq_world_map_bg.jpg",
      playable: false,
      url: null,
      tools: ["Isocorrosion Chart (% H₂SO₄ vs T)", "Anodic Passivation Window", "PTFE / Ta / Au Cladding"],
      outcomes: [
        "LO B8: Navigate the concentrated-vs-dilute H₂SO₄ passivity cliff on stainless & tantalum."
      ]
    }
  ];

  function defaultState() {
    const unlocked = {};
    MISSIONS.forEach(m => { unlocked[m.id] = true; });
    return {
      studentName: "OSU MSE 5951 Student",
      courseCode: "MSE 5951 — Corrosion (Prof. Locke)",
      unlocked,
      completions: {},   // { m01: { bestScore, attempts, bestTimeSec, completedAt }, ... }
      misconceptions: {
        "anode_cathode_swap": 0,
        "coating_pinhole_trap": 0,
        "amphoteric_al_dissolution": 0,
        "h2_overprotection": 0,
        "active_nose_drift": 0,
        "over_budget": 0
      },
      activityLog: []
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return defaultState();
      const parsed = JSON.parse(raw);
      return Object.assign(defaultState(), parsed);
    } catch (_) {
      return defaultState();
    }
  }

  function save(st) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(st)); } catch (_) {}
  }

  function recordMisconception(key, missionId, note = "") {
    const st = load();
    st.misconceptions[key] = (st.misconceptions[key] || 0) + 1;
    st.activityLog.unshift({
      ts: new Date().toISOString(),
      missionId,
      type: "misconception",
      key,
      note
    });
    st.activityLog = st.activityLog.slice(0, 60);
    save(st);
  }

  function recordCompletion(missionId, score, cost, passed) {
    const st = load();
    const prev = st.completions[missionId] || { bestScore: 0, attempts: 0, passed: false };
    prev.attempts += 1;
    if (passed) {
      prev.passed = true;
      prev.bestScore = Math.max(prev.bestScore, score);
      prev.lastCost = cost;
      prev.completedAt = new Date().toISOString();
    }
    st.completions[missionId] = prev;
    st.activityLog.unshift({
      ts: new Date().toISOString(),
      missionId,
      type: passed ? "pass" : "fail",
      score,
      cost
    });
    st.activityLog = st.activityLog.slice(0, 60);
    save(st);
  }

  function toggleChapterLock(missionId) {
    const st = load();
    st.unlocked[missionId] = !st.unlocked[missionId];
    save(st);
    return st.unlocked[missionId];
  }

  function exportCanvasCSV() {
    const st = load();
    const rows = [
      ["Student", "Course", "Mission", "Status", "BestScore", "Attempts", "LastCompleted"],
      ...MISSIONS.filter(m => m.playable).map(m => {
        const c = st.completions[m.id] || { passed: false, bestScore: 0, attempts: 0, completedAt: "" };
        return [st.studentName, st.courseCode, `${m.code} ${m.title}`, c.passed ? "MASTERED" : "IN_PROGRESS", c.bestScore, c.attempts, c.completedAt || "-"];
      })
    ];
    const csv = rows.map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "MSE5951_CorrosionOps_Participation.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return {
    MISSIONS,
    load,
    save,
    recordMisconception,
    recordCompletion,
    toggleChapterLock,
    exportCanvasCSV
  };
})();
