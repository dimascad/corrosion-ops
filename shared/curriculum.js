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
      act: 1,
      actLabel: "ACT I · BUCKEYE STATE (OHIO)",
      story: "DISPATCH — OHIO RIVER CROSSING: Apex Cut-Corners Corp brushed one thin coat over road-salt bridge pilings and mixed aluminum conduit right next to rebar. Columbus HQ is up first.",
      chapters: "McCafferty Ch. 1–3 · Jones Ch. 1–2",
      title: "Coastal Suspension Bridge",
      subtitle: "Half-Reactions, Faraday's Law & Amphoteric Pourbaix Balance",
      system: "Golden-Hour Marine Bridge Pier & Aluminum Deck Conduit",
      zoneLabel: "EARTH SHORELINE",
      mapX: 16, mapY: 85,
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
      act: 1,
      actLabel: "ACT I · BUCKEYE STATE (OHIO)",
      story: "DISPATCH — OHIO VALLEY PLANT: Cut-Corners cranked cooling velocity past v<sub>crit</sub> to meet quota, stripping the Cu<sub>2</sub>O film right off the brass heat-exchanger tubes.",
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
      act: 2,
      actLabel: "ACT II · COAST-TO-COAST & DEEP SEA",
      story: "DISPATCH — PLATFORM LEO-1 (OIL RIG): Unlock a tight 3,000 m silicate reservoir using 12% HCl + 3% HF mud acid, heavy CaBr<sub>2</sub> kill brine, sour H<sub>2</sub>S Alloy 825 tubing, and Monel-400 splash-zone sheathing!",
      chapters: "McCafferty Ch. 6 · Oil & Gas Extraction",
      title: "Offshore Oil Rig & Extraction",
      subtitle: "OIL RIG / LEO says GER, Splash Zone, HCl+HF Mud Acid & Kill Brine",
      system: "Offshore Platform Splash Zone, BOP & 3,000 m Sour Wellbore",
      zoneLabel: "CONTINENTAL SHELF",
      mapX: 36, mapY: 85,
      color: "#38d6ff",
      art: "assets/m03_oilrig_thumb.jpg",
      playable: true,
      url: "mission03_oilrig/index.html",
      tools: ["OIL RIG / LEO says GER", "Splash Zone Monel-400", "12% HCl + 3% HF Inhibitor", "CaBr₂ Kill Brine & Sour CRA"],
      outcomes: [
        "LO 6.1: Apply OIL RIG / LEO says GER redox fundamentals and explain why subsea CP stops working in the offshore splash zone.",
        "LO 6.2: Balance silicate mud-acidizing (HCl+HF) with organic inhibitors, heavy kill brines, and sour H₂S CRA selection."
      ]
    },
    {
      id: "m04",
      code: "M04",
      act: 2,
      actLabel: "ACT II · COAST-TO-COAST & DEEP SEA",
      story: "DISPATCH — ABYSSAL TRENCH: Research Vessel Nernst needs Fontana Lab clearance across 3 zones before diving 420 meters into hot chloride vents.",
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
      act: 2,
      actLabel: "ACT II · COAST-TO-COAST & DEEP SEA",
      story: "DISPATCH — SUBSEA TRUNKLINE: Stray DC traction currents and coating holidays are eating through a 120 km gas pipeline. Size the ICCP rectifier bed without H<sub>2</sub> disbondment.",
      chapters: "McCafferty Ch. 9 · Jones Ch. 13",
      title: "Trans-Oceanic Pipeline",
      subtitle: "SACP & ICCP Attenuation, Reference Electrodes & H₂ Overprotection",
      system: "120 km Subsea Natural Gas Trunkline & Rectifier Bed",
      zoneLabel: "DEEP SEAFLOOR",
      mapX: 66, mapY: 73,
      color: "#0099ee",
      art: "assets/m05_pipeline_thumb.jpg",
      playable: true,
      url: "mission05_pipeline/index.html",
      tools: ["Cu/CuSO₄ & Ag/AgCl Reference Converter", "ICCP Attenuation Curve", "Stray-Current Tracer"],
      outcomes: [
        "LO 9.1: Size sacrificial Zn/Al anodes and ICCP rectifier beds to reach -850 mV vs. CSE.",
        "LO 9.2: Balance far-end IR drop against near-end cathodic disbondment & H₂ evolution."
      ]
    },
    {
      id: "m06",
      code: "M06",
      act: 2,
      actLabel: "ACT II · COAST-TO-COAST & DEEP SEA",
      story: "DISPATCH — WRIGHT-PATTERSON AFB (DAYTON, OH): Coastal patrol aircraft shows suspicious grain-boundary echoes in its 7075-T6 wing spar. Break the SCC triad before flight.",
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
      act: 3,
      actLabel: "ACT III · NASA GLENN → SOLAR SYSTEM",
      story: "DISPATCH — NASA GLENN (CLEVELAND, OH): Re-entry shroud oxidizes rapidly at 1,100 °C. Verify Pilling-Bedworth ratio (1 < PBR < 2) and parabolic scale growth before orbital launch.",
      chapters: "McCafferty Ch. 11–12 · Jones Ch. 12",
      title: "Orbital Thermal Shield",
      subtitle: "High-Temperature Oxidation, Pilling-Bedworth Ratio & Parabolic Growth",
      system: "Reusable Orbital Re-Entry Nacelle & Ni-Cr Superalloy Shroud",
      zoneLabel: "LOW EARTH ORBIT",
      mapX: 44, mapY: 54,
      color: "#ffd166",
      art: "assets/m07_orbital_thumb.jpg",
      playable: true,
      url: "mission07_orbital/index.html",
      tools: ["Ellingham Stability Chart", "Pilling-Bedworth Calculator", "Parabolic Scale Timer"],
      outcomes: [
        "LO 11.1: Predict protective vs. spalling oxides via Pilling-Bedworth ratio (1 < PBR < 2).",
        "LO 11.2: Model parabolic scale thickening (x² = k<sub>p</sub> t) and Al₂O₃ / Cr₂O₃ chromia formers."
      ]
    },
    {
      id: "m08",
      code: "M08",
      act: 3,
      actLabel: "ACT III · NASA GLENN → SOLAR SYSTEM",
      story: "DISPATCH — NASA GLENN / JOVIAN MISSION: \"Wait, it's all Ohio?\" Always has been. Pilot Ohio's Cryobot from Europa's radiolytic O<sub>2</sub> ice into acidic H<sub>2</sub>S hydrothermal chimneys.",
      chapters: "Capstone Synthesis · All Chapters",
      title: "Europa Cryobot Probe",
      subtitle: "Radiolytic O₂ Brine, Hydrothermal Plumes & Multi-Alloy Survival",
      system: "Jovian Subsurface Ocean Explorer (Europa & Enceladus Finale)",
      zoneLabel: "JUPITER / EUROPA",
      mapX: 58, mapY: 40,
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
      act: 2,
      actLabel: "ACT II · COAST-TO-COAST & DEEP SEA",
      story: "DISPATCH — OFF-THE-BOOKS FIELD DETOUR: Apex Cut-Corners locked our investigator in a coastal pump-house cell before the audit! Flip Faraday's Law backwards and sever the bar before 6:00 AM.",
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
      act: 2,
      actLabel: "ACT II · COAST-TO-COAST & DEEP SEA",
      story: "DISPATCH — FONTANA LAB TRIBUTE (DAYTON / CARRIER DECK): Flight-line urea + Cl⁻ splash at a plating scratch is driving atomic H into 1950 MPa landing gear steel. Prevent touchdown fracture.",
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
      act: 2,
      actLabel: "ACT II · COAST-TO-COAST & DEEP SEA",
      story: "DISPATCH — NORTH ATLANTIC (3,800 m): Anaerobic sulfate-reducing bacteria and Halomonas rusticles are consuming 1912 high-sulfur wrought steel hull plates.",
      chapters: "Special Case · MIC & Biofilms",
      title: "RMS Titanic Rusticles",
      subtitle: "Microbiologically Influenced Corrosion (Halomonas & SRB) at 3,800m",
      system: "1912 High-Sulfur Riveted Wrought Steel Hull",
      zoneLabel: "NORTH ATLANTIC",
      mapX: 73, mapY: 85,
      color: "#ee7733",
      art: "assets/m11_titanic_thumb.jpg",
      playable: true,
      url: "mission11_titanic/index.html",
      tools: ["SRB Biofilm H₂S Profiler", "Anodic Tubercle Cutaway", "1912 Slag-Inclusion SEM"],
      outcomes: [
        "LO B5: Model anaerobic sulfate-reducing bacteria (SRB) driving localized H₂S pitting under rusticles."
      ]
    },
    {
      id: "m12",
      code: "M12",
      act: 1,
      actLabel: "ACT I · BUCKEYE STATE (OHIO)",
      story: "DISPATCH — LAKE ERIE PENINSULA (SANDUSKY, OH): Lakefront salt mist and trapped water inside tubular roller-coaster welds are accelerating cyclic corrosion fatigue before opening weekend!",
      chapters: "Special Case · Corrosion Fatigue",
      title: "Coastal Roller Coaster",
      subtitle: "Cyclic da/dN vs ΔK Fatigue & Hidden Crevices in Lakefront Track Welds",
      system: "High-G Tubular Steel Spine & Splash-Zone Footings",
      zoneLabel: "LAKEFRONT PARK",
      mapX: 16, mapY: 66,
      color: "#ff7058",
      art: "assets/m12_coaster_thumb.jpg",
      playable: true,
      url: "mission12_coaster/index.html",
      tools: ["Paris-Law da/dN Scope", "Weld Crevice NDT Scanner", "Zn-Rich Primer & Drainage"],
      outcomes: [
        "LO B6: Separate pure mechanical fatigue limits from aqueous corrosion-fatigue acceleration."
      ]
    },
    {
      id: "m13",
      code: "M13",
      act: 3,
      actLabel: "ACT III · NASA GLENN → SOLAR SYSTEM",
      story: "DISPATCH — SATURN / ENCELADUS: Cut-Corners proposed lightweight 7075-Al for Saturn's alkaline pH 10.5 Na<sub>2</sub>CO<sub>3</sub> geyser plumes — catch the amphoteric AlO<sub>2</sub>⁻ trap!",
      chapters: "Solar System · Alkaline Ocean World",
      title: "Enceladus Geyser Probe",
      subtitle: "Saturn's Alkaline pH 10 Na₂CO₃ Cryovolcanic Plumes (Amphoteric Trap!)",
      system: "South-Polar Tiger-Stripe Plume Flyer & Ice Diver",
      zoneLabel: "SATURN / ENCELADUS",
      mapX: 86, mapY: 48,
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
      act: 3,
      actLabel: "ACT III · NASA GLENN → SOLAR SYSTEM",
      story: "DISPATCH — NASA GLENN GEER CHAMBER (CLEVELAND → VENUS): Qualify a buoyant aerobot gondola against 85% H<sub>2</sub>SO<sub>4</sub> cloud droplets at 52 km altitude.",
      chapters: "Solar System · Concentrated Acid Clouds",
      title: "Venus H₂SO₄ Aerobot",
      subtitle: "Concentrated Sulfuric-Acid Droplet Passivity at 52 km Cloud Altitude",
      system: "Buoyant Atmospheric Gondola & Tantalum Sensor Mast",
      zoneLabel: "VENUS CLOUDS",
      mapX: 14, mapY: 26,
      color: "#ffaa33",
      art: "assets/m14_venus_thumb.jpg",
      playable: true,
      url: "mission14_venus/index.html",
      tools: ["Isocorrosion Chart (% H₂SO₄ vs T)", "Anodic Passivation Window", "PTFE / Ta / Au Cladding"],
      outcomes: [
        "LO B8: Navigate the concentrated-vs-dilute H₂SO₄ passivity cliff on stainless & tantalum."
      ]
    },
    {
      id: "m15",
      code: "M15",
      act: 1,
      actLabel: "ACT I · GREAT LAKES FORENSICS",
      story: "DISPATCH — FLINT, MICHIGAN (2014): Switching to the Flint River without $140/day orthophosphate and adding FeCl<sub>3</sub> stripped lead service-line passivation scale past 100+ ppb Pb<sup>2+</sup>. Stop the crisis!",
      chapters: "Real-World Case · Water Chemistry & Passivation",
      title: "Flint, MI Lead Pipes",
      subtitle: "Orthophosphate Pb₅(PO₄)₃OH Scale, CSMR (Cl⁻/SO₄²⁻) & Cu-Pb Galvanic Trap",
      system: "Municipal Water Plant & 300× Lead Service-Line Scale",
      zoneLabel: "FLINT, MICHIGAN",
      mapX: 36, mapY: 61,
      color: "#ff7058",
      art: "assets/m15_flint_thumb.jpg",
      playable: true,
      url: "mission15_flint/index.html",
      tools: ["300× Pipe Scale Scope", "Orthophosphate Dosing", "Larson-Skold CSMR", "Partial Cu-Pb Galvanic Trap"],
      outcomes: [
        "LO B11: Explain how orthophosphate precipitates insoluble hydroxylpyromorphite (Pb₅(PO₄)₃OH) inside municipal lead pipes.",
        "LO B12: Diagnose how FeCl₃ coagulant raises CSMR ([Cl⁻]/[SO₄²⁻]) and why partial copper replacement accelerates lead leaching."
      ]
    },
    {
      id: "b01",
      code: "B01",
      act: 1,
      actLabel: "ACT I · BUCKEYE STATE (OHIO)",
      story: "BONUS LAB — COLUMBUS LAB SNACK BREAK: Buckeye peanut-butter chocolate & candy pack sucrose into molar crevices! Compare ceramic enamel acid leaching (pH 5.5 vs 4.5) against metallic MIC.",
      chapters: "Bonus Lab · Ceramics vs. Metallic MIC",
      title: "Buckeye Candy & Teeth",
      subtitle: "Oral Biofilm Acid Crevices, Flossing & Hydroxyapatite → Fluorapatite",
      system: "Human Molar Enamel Crevice (Non-Conductive Ceramic vs. Metal MIC)",
      zoneLabel: "COLUMBUS, OH",
      mapX: 29, mapY: 64,
      color: "#ff99cc",
      art: "assets/b01_teeth_thumb.jpg",
      playable: true,
      url: "bonus01_teeth/index.html",
      tools: ["Stephan Curve (pH 5.5 vs 4.5)", "Interactive Dental Floss", "Fluoride Remineralizer", "Ceramic vs. Metal MIC"],
      outcomes: [
        "LO B9: Explain why corrosion/chemical dissolution extends to ceramics (hydroxyapatite enamel) without electron conduction.",
        "LO B10: Prevent crevice acid attack by removing biofilm (flossing) and converting enamel to fluorapatite (pH<sub>crit</sub> 4.5)."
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

  function getRank(st) {
    const n = Object.values((st || load()).completions || {}).filter(c => c && c.passed).length;
    if (n >= 12) return { title: "Chief Corrosion Engineer", tier: 5, count: n };
    if (n >= 8)  return { title: "NASA Glenn Consultant", tier: 4, count: n };
    if (n >= 5)  return { title: "Fontana Forensics Lead", tier: 3, count: n };
    if (n >= 2)  return { title: "Buckeye Field Investigator", tier: 2, count: n };
    return { title: "OSU MSE Lab Tech", tier: 1, count: n };
  }

  const PATCH_GLYPHS = {
    M01: `<path d="M7 24 L29 24 M9 24 Q18 10 27 24 M13 18 L13 24 M18 15 L18 24 M23 18 L23 24" fill="none" stroke-width="2"/>`,
    M02: `<path d="M9 13 H25 Q28 13 28 16 Q28 19 25 19 H11 Q8 19 8 22 Q8 25 11 25 H27" fill="none" stroke-width="2.1"/>`,
    M03: `<path d="M18 8 L11 26 H25 Z M13 19 H23 M18 8 V26" fill="none" stroke-width="1.9"/>`,
    M04: `<ellipse cx="18" cy="20" rx="10" ry="5" fill="none" stroke-width="2"/><path d="M15 15 V11 H21 V15" fill="none" stroke-width="1.9"/>`,
    M05: `<path d="M7 18 H29 M12 13 V23 M24 13 V23" fill="none" stroke-width="2.2"/>`,
    M06: `<path d="M8 22 L18 10 L28 22 L18 18 Z" fill="none" stroke-width="2"/>`,
    M07: `<path d="M9 18 Q18 9 27 18 Q18 27 9 18 Z M18 12 V24" fill="none" stroke-width="2"/>`,
    M08: `<ellipse cx="18" cy="18" rx="9" ry="4.5" fill="none" stroke-width="2"/><path d="M27 18 L30 15 M27 18 L30 21 M9 18 L6 18" stroke-width="1.8"/>`,
    M09: `<path d="M11 10 V26 M18 10 V16 M18 20 V26 M25 10 V26 M9 18 H27" fill="none" stroke-width="2"/>`,
    M10: `<path d="M18 9 V20 M12 20 H24" fill="none" stroke-width="2.2"/><circle cx="18" cy="24" r="3.5" fill="none" stroke-width="2"/>`,
    M11: `<path d="M8 22 L14 14 H26 L23 22 Z M16 14 V10 H20 V14" fill="none" stroke-width="1.9"/>`,
    M12: `<circle cx="18" cy="18" r="7" fill="none" stroke-width="2"/><path d="M7 25 H29" stroke-width="2"/>`,
    M13: `<circle cx="18" cy="20" r="6" fill="none" stroke-width="2"/><path d="M18 14 L15 8 M18 14 L18 7 M18 14 L21 8" stroke-width="1.8"/>`,
    M14: `<circle cx="18" cy="14" r="6" fill="none" stroke-width="2"/><path d="M15 20 L16 25 H20 L21 20" fill="none" stroke-width="1.8"/>`,
    M15: `<path d="M18 8 C18 8 11 17 11 21 A7 7 0 0 0 25 21 C25 17 18 8 18 8 Z" fill="none" stroke-width="2"/>`,
    B01: `<path d="M12 12 Q18 9 24 12 Q26 19 22 26 Q19 23 18 21 Q17 23 14 26 Q10 19 12 12 Z" fill="none" stroke-width="1.9"/>`
  };

  function missionPatchSVG(earned, code = "", size = 24, accent = "#ffd166") {
    const bg = earned ? "#122244" : "#0a1122";
    const border = earned ? accent : "#33476b";
    const stroke = earned ? "#fff7d6" : "#4b6289";
    const glyph = PATCH_GLYPHS[code] || `<circle cx="18" cy="18" r="6" fill="none" stroke-width="2"/>`;
    return `<svg width="${size}" height="${size}" viewBox="0 0 36 36" title="${code} Flight Hardware Patch — ${earned ? 'QUALIFIED' : 'PENDING'}" style="flex-shrink:0;">
      <polygon points="18,2 32,10 32,26 18,34 4,26 4,10" fill="${bg}" stroke="${border}" stroke-width="2.4"/>
      <g stroke="${stroke}" stroke-linecap="round" stroke-linejoin="round">${glyph}</g>
    </svg>`;
  }

  return {
    MISSIONS,
    load,
    save,
    getRank,
    missionPatchSVG,
    buckeyeStickerSVG: missionPatchSVG,
    recordMisconception,
    recordCompletion,
    toggleChapterLock,
    exportCanvasCSV
  };
})();
