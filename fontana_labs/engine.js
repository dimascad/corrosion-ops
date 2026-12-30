// =============================================================================
// CORROSION OPS // Fontana Virtual Labs — All 5 Real OSU MSE 5951 Labs!
//   Lab 1: OCP (E_corr vs SCE) & Galvanic Series — Drag coupons straight into beaker!
//   Lab 2: ASTM G110 Intergranular Corrosion (2024-T3 vs Alclad 2024-T3) — Drag
//          Keller's (HF) + Weck's Stain swab & pan/zoom the optical microscope!
//   Lab 3: H-Cell Polarization & Real Gamry Wiring — Drag color-coded alligator
//          clips onto Fe WE / SCE RE / Pt CE with zero-crossing stepped bus paths!
//   Lab 4: Galvanic Area Ratio ZRA Bench — Drag the cathode plate edge (1x..10x)
//          live inside the beaker & watch Evans log I = log i + log A shift!
//   Lab 5: ASTM G61 Syringe Pitting Cell — Drag the syringe vertically to avoid
//          the <=0.25 mm Crevice Trap & run true +/- Hysteresis CPP loops!
// =============================================================================

(function () {
  const cv = document.getElementById("lab-cv");
  const ctx = cv.getContext("2d");
  const sCv = document.getElementById("scope-cv");
  const sctx = sCv.getContext("2d");
  const W = cv.width, H = cv.height;

  const SUP = { "-": "⁻", "+": "⁺", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
  function sup(n) { return String(n).split("").map(c => SUP[c] || c).join(""); }

  // Rich canvas text renderer: turns _{...} into real subscripts & ^{...} into superscripts
  function drawRichText(c, text, x, y, align) {
    const tokens = [];
    const re = /([_^])\{([^}]+)\}/g;
    let lastIdx = 0, m;
    while ((m = re.exec(text)) !== null) {
      if (m.index > lastIdx) tokens.push({ type: "n", text: text.slice(lastIdx, m.index) });
      tokens.push({ type: m[1] === "_" ? "sub" : "sup", text: m[2] });
      lastIdx = re.lastIndex;
    }
    if (lastIdx < text.length) tokens.push({ type: "n", text: text.slice(lastIdx) });

    const baseFont = c.font;
    const fm = baseFont.match(/(\d+(?:\.\d+)?)px/);
    const basePx = fm ? parseFloat(fm[1]) : 11;
    const smallFont = baseFont.replace(/(\d+(?:\.\d+)?)px/, `${(basePx * 0.72).toFixed(1)}px`);

    let totalW = 0;
    const widths = tokens.map(t => {
      c.font = t.type === "n" ? baseFont : smallFont;
      const w = c.measureText(t.text).width;
      totalW += w;
      return w;
    });
    const useAlign = align || c.textAlign || "left";
    let cx = useAlign === "center" ? x - totalW / 2 : (useAlign === "right" ? x - totalW : x);
    c.save();
    c.textAlign = "left";
    tokens.forEach((t, idx) => {
      c.font = t.type === "n" ? baseFont : smallFont;
      const dy = t.type === "sub" ? basePx * 0.28 : (t.type === "sup" ? -basePx * 0.36 : 0);
      c.fillText(t.text, cx, y + dy);
      cx += widths[idx];
    });
    c.restore();
  }

  function drawArrowHead(c, x, y, angle, size, color) {
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(size, 0);
    c.lineTo(-size * 0.75, -size * 0.62);
    c.lineTo(-size * 0.75, size * 0.62);
    c.closePath();
    c.fill();
    c.restore();
  }

  const METALS_L1 = [
    { id: "mg",  name: "Magnesium",     short: "Mg",     nacl: -1.61, sea: -1.58, col: "#94a3b8", hi: "#e2e8f0" },
    { id: "al",  name: "AA2024-T3",     short: "2024 Al",nacl: -0.62, sea: -0.65, col: "#cbd5e1", hi: "#f8fafc" },
    { id: "fe",  name: "Carbon Steel",  short: "Steel",  nacl: -0.58, sea: -0.61, col: "#e07a38", hi: "#fdba74" },
    { id: "cu",  name: "Copper",        short: "Cu",     nacl: -0.21, sea: -0.24, col: "#d97706", hi: "#fcd34d" },
    { id: "ss",  name: "316 Stainless", short: "316 SS", nacl: -0.14, sea: -0.11, col: "#38d6ff", hi: "#bae6fd" },
    { id: "pt",  name: "Platinum",      short: "Pt",     nacl: +0.26, sea: +0.24, col: "#c084fc", hi: "#f5d0fe" }
  ];

  // Lab 3 Electrode lugs & Gamry Jacks (mathematically ZERO-crossing nested stepped paths!)
  const L3_PINS = {
    we: {
      name: "Blue+Green (WE)", lugX: 175, lugY: 148, jackX: 760, jackY: 178,
      busY: 56, dropX: 732, col: "#2ee8a5", stripe: "#38bdf8",
      parkX: 716, parkY: 178
    },
    re: {
      name: "White (SCE RE)", lugX: 300, lugY: 148, jackX: 760, jackY: 248,
      busY: 86, dropX: 702, col: "#f8fafc", stripe: "#94a3b8",
      parkX: 716, parkY: 248
    },
    ce: {
      name: "Red+Orange (Pt CE)", lugX: 465, lugY: 148, jackX: 760, jackY: 318,
      busY: 116, dropX: 672, col: "#ff6b4a", stripe: "#fbbf24",
      parkX: 716, parkY: 318
    }
  };

  const L = {
    lab: 1,
    time: 0,
    done: {},

    // Pointer / Drag State (shared across all 5 tactile benches)
    ptrX: 0, ptrY: 0,
    drag: null, // { type: 'l1_coupon'|'l2_swab'|'l2_pan'|'l3_clip'|'l4_cathode'|'l5_syringe', ... }

    // Lab 1: OCP
    l1Metal: "fe",
    l1Sol: "nacl",
    l1Measured: { fe: -0.58 },
    l1SettleT: 1.0,
    l1SplashT: 0,
    l1DisplayE: -0.58,

    // Lab 2: ASTM G110 IGC
    l2Alloy: "bare",     // "bare" | "alclad"
    l2Etched: false,
    l2EtchAnim: 0,
    l2Mag: 200,
    l2PanX: 0,
    l2PanY: 0,

    // Lab 3: H-Cell + Gamry Lead Wiring
    l3Wires: { we: false, re: false, ce: false },
    l3Sol: "h2so4",      // "h2so4" | "na2so4" | "naoh"
    l3Sweeping: false,
    l3SweepPct: 0,

    // Lab 4: Galvanic Area Ratio ZRA
    l4Anode: "fe",       // "fe" | "al"
    l4Cathode: "cu",     // "cu" | "ss"
    l4Ratio: 1,          // 1..10 (Ac/Aa)

    // Lab 5: ASTM G61 Syringe Pitting Cell
    l5Alloy: "ss316",    // "ss316" | "aa7075" | "hast"
    l5Sol: "06m",        // "06m" | "001m" | "vanadate"
    l5TipMm: 1.0,        // 0.05..2.00 mm (<= 0.25 triggers Crevice Trap!)
    l5Scanning: false,
    l5ScanPct: 0,
    l5CreviceWarned: false
  };

  function say(html) { document.getElementById("comms-msg").innerHTML = html; }
  function markDone(n) {
    L.done[n] = true;
    document.getElementById("lab-done-count").textContent = `${Object.keys(L.done).length} / 5`;
  }

  window.toggleAudio = function () {
    const next = !CorrAudio.isEnabled();
    CorrAudio.setEnabled(next);
    const b = document.getElementById("btn-audio");
    b.textContent = next ? "AUDIO: ON" : "AUDIO: OFF";
    b.classList.toggle("off", !next);
  };

  window.selectLab = function (n) {
    L.lab = n;
    L.drag = null;
    cv.style.cursor = "default";
    CorrAudio.sfxView();
    for (let i = 1; i <= 5; i++) {
      document.getElementById("lt-" + i).classList.toggle("active", i === n);
    }
    const msgs = {
      1: "<b>Lab 1 — OCP &amp; Galvanic Series:</b> <b>Drag any metal coupon</b> from the right bench rack straight into the left electrolyte beaker (or click a coupon below) to measure stabilized <b>E<sub>ocp</sub></b> vs. SCE!",
      2: "<b>Lab 2 — ASTM G110 Intergranular Corrosion:</b> Pick <b>Bare 2024-T3</b> or <b>Alclad 2024-T3</b>, <b>drag the Keller's (HF) + Weck's Stain dropper</b> across the puck to etch the grains, then drag inside the microscope reticle to pan!",
      3: "<b>Lab 3 — Gamry H-Cell Wiring &amp; Passivity:</b> <b>Drag each color-coded alligator clip</b> from the Gamry 1010E onto its matching H-Cell electrode lug (Blue+Green → Fe WE, White → SCE RE, Red+Orange → Pt CE), then sweep to <b>+1.8 V SCE</b>!",
      4: "<b>Lab 4 — Galvanic Area Ratio (ZRA):</b> <b>Drag the glowing right edge of the Cathode plate</b> directly inside the beaker from <b>1× to 10×</b> area and watch the Evans cathodic line shift right by <b>+log<sub>10</sub>(A<sub>c</sub>/A<sub>a</sub>)</b>!",
      5: "<b>Lab 5 — ASTM G61 Syringe Pitting Cell:</b> <b>Drag the syringe vertically</b> above the coupon to set tip clearance. <i>CAREFUL:</i> Pressing ≤ 0.25 mm creates an occluded crevice (<b>−150 mV E<sub>pit</sub></b> &amp; positive hysteresis loop!). Run CPP to inspect <b>E<sub>pit</sub></b> &amp; <b>E<sub>rp</sub></b>!"
    };
    say(msgs[n]);
    renderWorkBay();
  };

  // ── LAB 1 ACTIONS ──
  window.l1Dip = function (id) {
    L.l1Metal = id;
    const m = METALS_L1.find(x => x.id === id);
    const e = L.l1Sol === "nacl" ? m.nacl : m.sea;
    L.l1Measured[id] = e;
    L.l1SettleT = 0;
    L.l1SplashT = 1.0;
    CorrAudio.sfxPick();
    say(`<b>Dipped ${m.name} into ${L.l1Sol === "nacl" ? "3.5% NaCl" : "ASTM Sea Salt"}:</b> Stabilized <b>E<sub>ocp</sub> = ${e >= 0 ? "+" : ""}${e.toFixed(2)} V vs SCE</b>! Dip at least 4 coupons to complete your ranked Galvanic Series.`);
    if (Object.keys(L.l1Measured).length >= 4) {
      markDone(1);
      if (window.CorrChars && Object.keys(L.l1Measured).length === 4) {
        CorrChars.show("faraday", "<b>Splendid bench work!</b> Your Galvanic Series spans Magnesium (−1.61 V) to Platinum (+0.26 V SCE) — remember, the more negative metal becomes the sacrificial anode!", "cheer", 6000);
      }
    }
    renderWorkBay();
  };
  window.l1SetSol = function (s) {
    L.l1Sol = s;
    const m = METALS_L1.find(x => x.id === L.l1Metal);
    if (m) L.l1Measured[m.id] = s === "nacl" ? m.nacl : m.sea;
    L.l1SettleT = 0;
    CorrAudio.sfxPick();
    renderWorkBay();
  };

  // ── LAB 2 ACTIONS ──
  window.l2SetAlloy = function (a) {
    L.l2Alloy = a;
    L.l2PanX = 0; L.l2PanY = 0;
    CorrAudio.sfxPick();
    renderWorkBay();
  };
  window.l2Etch = function () {
    L.l2Etched = true;
    L.l2EtchAnim = 1.0;
    CorrAudio.sfxLockChime();
    markDone(2);
    say(L.l2Alloy === "bare"
      ? "<b>Modified Keller's (HF) + Weck's Stain applied!</b> Pan and zoom to 400×–500×: dark intergranular fissures race down Cu-depleted pancake grain boundaries in bare 2024-T3 (185 µm deep)!"
      : "<b>Alclad 2024-T3 Etched &amp; Stained!</b> Pure Al cladding (<b>−0.76 V SCE</b>) is 160 mV anodic to the 2024-T3 core (<b>−0.60 V SCE</b>), arresting every pit laterally at the cladding interface!");
    renderWorkBay();
  };
  window.l2SetMag = function (v) { L.l2Mag = Math.max(100, Math.min(500, parseInt(v, 10))); renderWorkBay(); };

  // ── LAB 3 ACTIONS ──
  window.l3Connect = function (pin, forceVal) {
    L.l3Wires[pin] = forceVal !== undefined ? forceVal : !L.l3Wires[pin];
    CorrAudio.sfxPick();
    const ok = L.l3Wires.we && L.l3Wires.re && L.l3Wires.ce;
    if (ok) {
      CorrAudio.sfxLockChime();
      say("<b>Gamry Interface 1010E Wired!</b> Blue+Green → Fe WE, White → SCE RE, Red+Orange → Pt CE. Pick <b>0.5 M H<sub>2</sub>SO<sub>4</sub></b> and hit <b>▶ SWEEP POTENTIAL</b> to observe the classic Active Nose → Flade Passivity → Transpassive O<sub>2</sub>!");
    }
    renderWorkBay();
  };
  window.l3SetSol = function (s) { L.l3Sol = s; L.l3SweepPct = 0; L.l3Sweeping = false; CorrAudio.sfxPick(); renderWorkBay(); };
  window.l3Sweep = function () {
    if (!(L.l3Wires.we && L.l3Wires.re && L.l3Wires.ce)) {
      CorrAudio.sfxDeny();
      say("<b>Open-Circuit Fault!</b> Drag all 3 Gamry alligator clips onto their H-Cell electrodes first (Blue+Green WE, White SCE RE, Red+Orange Pt CE)!");
      return;
    }
    L.l3Sweeping = true; L.l3SweepPct = 0;
    CorrAudio.sfxProcess();
    markDone(3);
    say(`<b>Scanning Fe in ${L.l3Sol === "h2so4" ? "0.5 M H<sub>2</sub>SO<sub>4</sub>" : L.l3Sol === "naoh" ? "1.0 M NaOH" : "0.1 M Na<sub>2</sub>SO<sub>4</sub>"} (−0.8 → +1.8 V SCE)!</b> Watch active Fe<sup>2+</sup> dissolution drop 3 orders of magnitude at the Flade potential <b>E<sub>pp</sub></b>!`);
    renderWorkBay();
  };

  // ── LAB 4 ACTIONS ──
  window.l4Set = function (k, v) {
    L[k] = k === "l4Ratio" ? Math.max(1, Math.min(10, Math.round(parseFloat(v)))) : v;
    if (L.l4Ratio >= 5) markDone(4);
    renderWorkBay();
  };

  // ── LAB 5 PHYSICS & ACTIONS (TRUE ASTM G61 CPP MODEL!) ──
  function getL5Params() {
    const crev = L.l5TipMm <= 0.25;
    let eCorr = -0.24, ePit = 0.34, iPassLog = -5.6, betaC = 0.14;
    if (L.l5Alloy === "aa7075") {
      eCorr = -0.78; ePit = -0.58; iPassLog = -5.1; betaC = 0.12;
    } else if (L.l5Alloy === "hast") {
      eCorr = -0.14; ePit = 0.94; iPassLog = -5.85; betaC = 0.15;
    }
    if (L.l5Sol === "001m") ePit += 0.22;
    if (L.l5Sol === "vanadate") ePit += 0.34; // 4 mM NaVO3 vanadate inhibitor raises Epit!
    if (crev) ePit -= 0.15;                   // Fontana syringe crevice trap!
    ePit = Math.min(1.02, ePit);              // Aqueous O2 transpassive ceiling (~1.02 V SCE)

    // Positive hysteresis (clockwise pitting loop, Erp < Epit) vs Negative hysteresis (counter-clockwise immune)!
    const positiveHyst = crev || L.l5Alloy === "aa7075" || (L.l5Alloy === "ss316" && L.l5Sol !== "vanadate");
    const eVertex = Math.min(1.22, ePit + 0.18);
    // For pitting systems, Erp lies meaningfully below Epit (further depressed by high Cl- or crevice trap!)
    const hystDrop = crev ? 0.34 : (L.l5Alloy === "aa7075" ? 0.16 : (L.l5Sol === "001m" ? 0.16 : 0.28));
    const eRp = positiveHyst ? Math.max(eCorr + 0.04, ePit - hystDrop) : ePit;
    return { eCorr, ePit, eRp, eVertex, iPassLog, betaC, positiveHyst, crev };
  }

  // Forward branch: continuous cathodic Tafel -> sharp Ecorr V-notch -> passive plateau -> Epit surge to 1e-3 A/cm²
  function evalL5Forward(E, p) {
    const iCorr = Math.pow(10, p.iPassLog - 0.12);
    const iCat = iCorr * Math.pow(10, (p.eCorr - E) / p.betaC);
    let iAn = 0;
    if (E > p.eCorr - 0.08) {
      const iTafel = iCorr * Math.pow(10, (E - p.eCorr) / 0.075);
      const iPass = Math.pow(10, p.iPassLog);
      // Smooth transition from anodic Tafel into passive plateau
      const iPassive = (iTafel * iPass) / (iTafel + iPass);
      // Exponential pitting / transpassive surge above E_pit reaching ~1e-3 A/cm² at eVertex!
      const pitSpan = Math.max(0.08, p.eVertex - p.ePit);
      const pitSlope = (-3.0 - p.iPassLog) / pitSpan;
      const iPit = E > p.ePit - 0.05 ? Math.pow(10, p.iPassLog + Math.max(0, E - p.ePit) * pitSlope) : 0;
      iAn = iPassive + (E > p.ePit ? iPit : iPit * 0.08);
    }
    const iNet = Math.abs(iAn - iCat);
    return Math.max(-6.85, Math.min(-1.4, Math.log10(Math.max(iNet, 1.5e-7))));
  }

  // Reverse branch: starts EXACTLY at (evalL5Forward(eVertex), eVertex) — ZERO discontinuity!
  function evalL5Reverse(E, p) {
    const logVertex = evalL5Forward(p.eVertex, p);
    const logFwdAtE = evalL5Forward(E, p);
    if (p.positiveHyst) {
      // Clockwise POSITIVE hysteresis: stays to the RIGHT (higher current!) from eVertex down to eRp,
      // then crosses cleanly back to the forward passive plateau at E = eRp!
      if (E >= p.eRp) {
        const u = Math.max(0, Math.min(1, (E - p.eRp) / Math.max(0.06, p.eVertex - p.eRp)));
        // Convex bow rightward (characteristic of active pit propagation until repassivation at E_rp!)
        const logAtRp = evalL5Forward(p.eRp, p);
        const bulge = Math.sin(u * Math.PI) * 0.72;
        const base = logAtRp + Math.pow(u, 0.62) * (logVertex - logAtRp) + bulge;
        return Math.max(logFwdAtE + 0.06 * Math.sin(u * Math.PI), Math.min(-1.4, base));
      } else {
        // Below E_rp: pits repassivated -> dips slightly left of forward passive curve toward E_corr
        const d = Math.min(1, (p.eRp - E) / 0.16);
        return Math.max(-6.85, logFwdAtE - 0.18 * d);
      }
    } else {
      // Counter-clockwise NEGATIVE hysteresis (Hastelloy / 4mM NaVO3 immune):
      // Thicker passive oxide lowers current (stays to the LEFT of forward scan!)
      const u = Math.max(0, Math.min(1, (E - p.eCorr) / Math.max(0.12, p.eVertex - p.eCorr)));
      if (E >= p.ePit - 0.05) {
        const t = Math.max(0, Math.min(1, (E - (p.ePit - 0.05)) / Math.max(0.08, p.eVertex - (p.ePit - 0.05))));
        // Drops steeply LEFT of forward transpassive nose straight back to passive plateau!
        const leftShift = Math.sin(t * Math.PI) * 0.55;
        return Math.max(-6.85, p.iPassLog - 0.28 + Math.pow(t, 2.2) * (logVertex - (p.iPassLog - 0.28)) - leftShift * 0.35);
      }
      return Math.max(-6.85, logFwdAtE - 0.28 * Math.sin(u * Math.PI));
    }
  }

  window.l5Set = function (k, v) {
    L[k] = k === "l5TipMm" ? Math.max(0.05, Math.min(2.0, parseFloat(v))) : v;
    L.l5Scanning = false; L.l5ScanPct = 0;
    if (k !== "l5TipMm") CorrAudio.sfxPick();
    if (k === "l5TipMm" && L.l5TipMm <= 0.25 && !L.l5CreviceWarned) {
      L.l5CreviceWarned = true;
      CorrAudio.sfxDeny();
      say("<b>⚠ FONTANA SYRINGE CREVICE TRAP!</b> Pressing the syringe tip ≤ 0.25 mm onto the coupon traps stagnant acidic Cl<sup>−</sup> under the silicone rim — <b>dropping E<sub>pit</sub> by −150 mV</b> and forcing a clockwise <b>Positive Hysteresis</b> loop!");
      if (window.CorrChars) {
        CorrChars.show("gremlin", "<b>HEHEHE! You squished the syringe tip onto the coupon!</b> Welcome to the Crevice Corrosion Trap — E<sub>pit</sub> just plunged 150 mV!", "panic", 5000);
      }
    } else if (k === "l5TipMm" && L.l5TipMm > 0.25) {
      L.l5CreviceWarned = false;
    }
    renderWorkBay();
  };

  window.l5RunCPP = function () {
    L.l5Scanning = true; L.l5ScanPct = 0;
    CorrAudio.sfxProcess();
    markDone(5);
    const p = getL5Params();
    say(p.positiveHyst
      ? `<b>Running ASTM G61 CPP on ${L.l5Alloy.toUpperCase()}!</b> Forward scan breaks down at <b>E<sub>pit</sub> = ${p.ePit >= 0 ? "+" : ""}${p.ePit.toFixed(2)} V</b>; reverse scan traces a clockwise <b>Positive Hysteresis</b> pitting loop until repassivating at <b>E<sub>rp</sub> = ${p.eRp >= 0 ? "+" : ""}${p.eRp.toFixed(2)} V SCE</b>!`
      : `<b>Running ASTM G61 CPP on ${L.l5Alloy.toUpperCase()} (${L.l5Sol === "vanadate" ? "+4 mM NaVO₃" : "Immune Alloy"})!</b> Watch the reverse scan stay to the <b>LEFT</b> of the forward curve — textbook <b>Negative Hysteresis</b> (no stable pitting)!`);
    renderWorkBay();
  };

  // ===========================================================================
  // DIRECT CANVAS TACTILE POINTER INTERACTION (M09-STYLE DRAG & DROP!)
  // ===========================================================================
  function canvasCoords(e) {
    const r = cv.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * W,
      y: ((e.clientY - r.top) / r.height) * H
    };
  }

  // Coupon rack geometry for Lab 1
  function l1RackRect(idx) {
    const col = idx % 2, row = Math.floor(idx / 2);
    return { x: 1018 + col * 116, y: 142 + row * 74, w: 102, h: 60 };
  }

  function updateCursor(x, y) {
    if (L.drag) { cv.style.cursor = "grabbing"; return; }
    let hover = false;
    if (L.lab === 1) {
      for (let i = 0; i < METALS_L1.length; i++) {
        const b = l1RackRect(i);
        if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) hover = true;
      }
      if (x >= 38 && x <= 145 && y >= 248 && y <= 378) hover = true; // electrolyte bottles
    } else if (L.lab === 2) {
      if (Math.hypot(x - 135, y - 160) < 48) hover = true; // swab bottle
      if (x >= 55 && x <= 215 && y >= 262 && y <= 370) hover = true; // pucks
      if (Math.hypot(x - 455, y - 226) < 172) hover = true; // microscope pan
    } else if (L.lab === 3) {
      for (const k of ["we", "re", "ce"]) {
        const p = L3_PINS[k];
        const cx = L.l3Wires[k] ? p.lugX : p.parkX;
        const cy = L.l3Wires[k] ? p.lugY : p.parkY;
        if (Math.hypot(x - cx, y - cy) < 28) hover = true;
      }
    } else if (L.lab === 4) {
      const cathRight = 408 + (48 + L.l4Ratio * 18);
      if (Math.abs(x - cathRight) < 24 && y >= 132 && y <= 338) {
        cv.style.cursor = "ew-resize"; return;
      }
    } else if (L.lab === 5) {
      const tipY = 286 - L.l5TipMm * 38;
      if (x >= 355 && x <= 485 && y >= tipY - 175 && y <= tipY + 18) {
        cv.style.cursor = "ns-resize"; return;
      }
      // Electrolyte bottles on left bench
      if (x >= 44 && x <= 225 && y >= 235 && y <= 380) hover = true;
    }
    cv.style.cursor = hover ? "grab" : "default";
  }

  cv.addEventListener("pointerdown", e => {
    const { x, y } = canvasCoords(e);
    L.ptrX = x; L.ptrY = y;
    cv.setPointerCapture(e.pointerId);

    if (L.lab === 1) {
      // Check bench electrolyte bottles
      if (x >= 38 && x <= 90 && y >= 252 && y <= 378) { l1SetSol("nacl"); return; }
      if (x >= 96 && x <= 148 && y >= 252 && y <= 378) { l1SetSol("sea"); return; }
      // Check draggable coupon rack
      for (let i = 0; i < METALS_L1.length; i++) {
        const b = l1RackRect(i);
        if (x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h) {
          L.drag = { type: "l1_coupon", id: METALS_L1[i].id, x, y };
          CorrAudio.sfxPick();
          updateCursor(x, y);
          return;
        }
      }
    } else if (L.lab === 2) {
      // Dropper / etch swab bottle
      if (Math.hypot(x - 135, y - 160) < 52) {
        L.drag = { type: "l2_swab", x, y };
        CorrAudio.sfxPick();
        updateCursor(x, y);
        return;
      }
      // Specimen pucks click
      if (x >= 52 && x <= 130 && y >= 265 && y <= 370) { l2SetAlloy("bare"); return; }
      if (x >= 136 && x <= 216 && y >= 265 && y <= 370) { l2SetAlloy("alclad"); return; }
      // Microscope drag-pan
      if (Math.hypot(x - 455, y - 226) < 172) {
        L.drag = { type: "l2_pan", startX: x, startY: y, origPX: L.l2PanX, origPY: L.l2PanY };
        updateCursor(x, y);
        return;
      }
    } else if (L.lab === 3) {
      // Grab any alligator clip (either parked near Gamry or attached on lug)
      for (const k of ["we", "re", "ce"]) {
        const p = L3_PINS[k];
        const cx = L.l3Wires[k] ? p.lugX : p.parkX;
        const cy = L.l3Wires[k] ? p.lugY : p.parkY;
        if (Math.hypot(x - cx, y - cy) < 30) {
          L.l3Wires[k] = false;
          L.drag = { type: "l3_clip", pin: k, x, y };
          CorrAudio.sfxPick();
          updateCursor(x, y);
          renderWorkBay();
          return;
        }
      }
    } else if (L.lab === 4) {
      const cathRight = 408 + (48 + L.l4Ratio * 18);
      if (Math.abs(x - cathRight) < 28 && y >= 128 && y <= 345) {
        L.drag = { type: "l4_cathode" };
        CorrAudio.sfxPick();
        updateCursor(x, y);
        return;
      }
    } else if (L.lab === 5) {
      // Clickable electrolyte bottles on left bench
      if (x >= 42 && x <= 98 && y >= 242 && y <= 378) { l5Set("l5Sol", "06m"); return; }
      if (x >= 104 && x <= 160 && y >= 242 && y <= 378) { l5Set("l5Sol", "001m"); return; }
      if (x >= 166 && x <= 226 && y >= 242 && y <= 378) { l5Set("l5Sol", "vanadate"); return; }
      // Draggable vertical syringe assembly
      const tipY = 286 - L.l5TipMm * 38;
      if (x >= 355 && x <= 485 && y >= tipY - 175 && y <= tipY + 20) {
        L.drag = { type: "l5_syringe", offsetY: y - tipY };
        CorrAudio.sfxPick();
        updateCursor(x, y);
        return;
      }
    }
  });

  cv.addEventListener("pointermove", e => {
    const { x, y } = canvasCoords(e);
    L.ptrX = x; L.ptrY = y;
    if (!L.drag) { updateCursor(x, y); return; }

    if (L.drag.type === "l1_coupon" || L.drag.type === "l2_swab" || L.drag.type === "l3_clip") {
      L.drag.x = x; L.drag.y = y;
    } else if (L.drag.type === "l2_pan") {
      L.l2PanX = Math.max(-75, Math.min(75, L.drag.origPX + (x - L.drag.startX)));
      L.l2PanY = Math.max(-75, Math.min(75, L.drag.origPY + (y - L.drag.startY)));
    } else if (L.drag.type === "l4_cathode") {
      const rawW = x - 408;
      const ratio = Math.max(1, Math.min(10, Math.round((rawW - 48) / 18)));
      if (ratio !== L.l4Ratio) {
        L.l4Ratio = ratio;
        CorrAudio.sfxPick();
        if (L.l4Ratio >= 5) markDone(4);
        renderWorkBay();
      }
    } else if (L.drag.type === "l5_syringe") {
      const newTipY = y - L.drag.offsetY;
      const mm = Math.max(0.05, Math.min(2.0, Math.round(((286 - newTipY) / 38) * 20) / 20));
      if (Math.abs(mm - L.l5TipMm) >= 0.04) {
        l5Set("l5TipMm", mm);
      }
    }
  });

  cv.addEventListener("pointerup", e => {
    if (!L.drag) return;
    const { x, y } = canvasCoords(e);
    const d = L.drag;
    L.drag = null;

    if (d.type === "l1_coupon") {
      // Dropped over left test beaker (x: 165..430, y: 110..385)?
      if (x >= 165 && x <= 430 && y >= 110 && y <= 388) {
        l1Dip(d.id);
      } else {
        // Also allow quick click on rack coupon to dip!
        l1Dip(d.id);
      }
    } else if (d.type === "l2_swab") {
      // Dropped over microscope OR specimen pucks!
      if (Math.hypot(x - 455, y - 226) < 185 || (x >= 45 && x <= 225 && y >= 250 && y <= 380)) {
        l2Etch();
      }
    } else if (d.type === "l3_clip") {
      const target = L3_PINS[d.pin];
      if (Math.hypot(x - target.lugX, y - target.lugY) < 48) {
        l3Connect(d.pin, true);
      } else {
        // Check if user dropped on the wrong electrode lug — give clear educational feedback!
        for (const other of ["we", "re", "ce"]) {
          if (other !== d.pin && Math.hypot(x - L3_PINS[other].lugX, y - L3_PINS[other].lugY) < 44) {
            CorrAudio.sfxDeny();
            say(`<b>Wrong Electrode Lug!</b> <b>${target.name}</b> belongs on the <b>${d.pin.toUpperCase()}</b> lug, not ${other.toUpperCase()} — swapping Gamry leads will corrupt your polarization scan!`);
            break;
          }
        }
      }
    }
    updateCursor(x, y);
  });

  // Mouse wheel zooms microscope in Lab 2!
  cv.addEventListener("wheel", e => {
    if (L.lab !== 2) return;
    const { x, y } = canvasCoords(e);
    if (Math.hypot(x - 455, y - 226) < 180) {
      e.preventDefault();
      l2SetMag(L.l2Mag + (e.deltaY < 0 ? 25 : -25));
    }
  }, { passive: false });

  // ===========================================================================
  // WORK BAY CONSOLE RENDERER (LARGE, CLEAR, ACCESSIBLE CONTROLS + SUBSCRIPTS!)
  // ===========================================================================
  function renderWorkBay() {
    const wb = document.getElementById("work-bay");
    if (L.lab === 1) {
      wb.innerHTML = `
        <div class="bay-hdr"><span>LAB 1 · DRAG COUPONS INTO BEAKER (OR CLICK BELOW)</span><span>${Object.keys(L.l1Measured).length}/6 MEASURED</span></div>
        <div class="ctrl-grid">
          <div class="ctrl-card">
            <div class="ctrl-top"><span>1. ELECTROLYTE BEAKER</span><span>${L.l1Sol === "nacl" ? "3.5% NaCl" : "ASTM Sea Salt"}</span></div>
            <div style="display:flex;gap:5px;">
              <button class="tactile-btn ${L.l1Sol === "nacl" ? "good" : ""}" style="flex:1;padding:6px;font-size:10px;" onclick="l1SetSol('nacl')">3.5% NaCl</button>
              <button class="tactile-btn ${L.l1Sol === "sea" ? "good" : ""}" style="flex:1;padding:6px;font-size:10px;" onclick="l1SetSol('sea')">ASTM Sea Salt</button>
            </div>
          </div>
          <div class="ctrl-card cyan">
            <div class="ctrl-top"><span>2. REFERENCE ELECTRODE</span><span>SCE (+0.242 V SHE)</span></div>
            <div style="font-size:10px;color:#cfe2ff;font-family:var(--mono);">Drag any coupon on the right bench rack straight into the left beaker to log E<sub>ocp</sub>!</div>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:4px;">
          ${METALS_L1.map(m => {
            const meas = L.l1Measured[m.id];
            return `<button class="tactile-btn ${L.l1Metal === m.id ? "active" : ""} ${meas !== undefined ? "good" : ""}" style="padding:7px 5px;font-size:10px;" onclick="l1Dip('${m.id}')">
              <b>${m.name}</b><br><span style="font-size:9px;color:${meas !== undefined ? "#ffd166" : "#94a3b8"};">${meas !== undefined ? (meas >= 0 ? "+" : "") + meas.toFixed(2) + " V SCE" : "Drag / Dip"}</span>
            </button>`;
          }).join("")}
        </div>
      `;
    } else if (L.lab === 2) {
      wb.innerHTML = `
        <div class="bay-hdr"><span>LAB 2 · ASTM G110 INTERGRANULAR CORROSION METALLOGRAPHY</span><span>MAG: ${L.l2Mag}×</span></div>
        <div class="ctrl-grid">
          <div class="ctrl-card">
            <div class="ctrl-top"><span>1. ALUMINUM SPECIMEN</span><span>${L.l2Alloy === "alclad" ? "SACRIFICIAL CLAD" : "UNCLAD CORE"}</span></div>
            <div style="display:flex;gap:5px;">
              <button class="tactile-btn ${L.l2Alloy === "bare" ? "active" : ""}" style="flex:1;padding:7px;font-size:10px;" onclick="l2SetAlloy('bare')">Bare 2024-T3</button>
              <button class="tactile-btn ${L.l2Alloy === "alclad" ? "good" : ""}" style="flex:1;padding:7px;font-size:10px;" onclick="l2SetAlloy('alclad')">Alclad 2024-T3</button>
            </div>
          </div>
          <div class="ctrl-card warm">
            <div class="ctrl-top"><span>2. METALLOGRAPHIC ETCH</span><span>${L.l2Etched ? "STAINED!" : "AS-POLISHED"}</span></div>
            <button class="cta-glow" style="padding:8px;font-size:10.5px;" onclick="l2Etch()">🧪 Swab Keller's (HF) + Weck's Stain</button>
          </div>
        </div>
        <div class="ctrl-card cyan" style="margin-top:4px;">
          <div class="ctrl-top"><span>3. OPTICAL MICROSCOPE OBJECTIVE (OR SCROLL/DRAG ON LENS)</span><span>${L.l2Mag}× ZOOM</span></div>
          <input type="range" min="100" max="500" step="25" value="${L.l2Mag}" oninput="l2SetMag(this.value)" style="width:100%;accent-color:#38d6ff;" />
          <div style="font-size:10px;color:#cfe2ff;font-family:var(--mono);">Pure Al cladding (−0.76 V SCE) is 160 mV more active than the 2024-T3 core (−0.60 V SCE), halting intergranular fissures right at the interface!</div>
        </div>
      `;
    } else if (L.lab === 3) {
      const wiredCount = (L.l3Wires.we ? 1 : 0) + (L.l3Wires.re ? 1 : 0) + (L.l3Wires.ce ? 1 : 0);
      wb.innerHTML = `
        <div class="bay-hdr"><span>LAB 3 · DRAG GAMRY ALLIGATOR CLIPS TO H-CELL LUGS</span><span>${wiredCount}/3 WIRED</span></div>
        <div class="ctrl-grid">
          <div class="ctrl-card">
            <div class="ctrl-top"><span>1. GAMRY 1010E LEADS</span><span>${wiredCount === 3 ? "ALL 3 LOCKED ✓" : "DRAG OR CLICK"}</span></div>
            <div style="display:flex;gap:4px;">
              <button class="tactile-btn ${L.l3Wires.we ? "good" : ""}" style="flex:1;padding:6px 4px;font-size:9.3px;" onclick="l3Connect('we')">${L.l3Wires.we ? "✓ " : ""}Blue+Grn WE</button>
              <button class="tactile-btn ${L.l3Wires.re ? "good" : ""}" style="flex:1;padding:6px 4px;font-size:9.3px;" onclick="l3Connect('re')">${L.l3Wires.re ? "✓ " : ""}White RE</button>
              <button class="tactile-btn ${L.l3Wires.ce ? "good" : ""}" style="flex:1;padding:6px 4px;font-size:9.3px;" onclick="l3Connect('ce')">${L.l3Wires.ce ? "✓ " : ""}Red+Org CE</button>
            </div>
          </div>
          <div class="ctrl-card cyan">
            <div class="ctrl-top"><span>2. H-CELL ELECTROLYTE</span><span>${L.l3Sol === "h2so4" ? "0.5 M H₂SO₄" : L.l3Sol === "naoh" ? "1.0 M NaOH" : "0.1 M Na₂SO₄"}</span></div>
            <div style="display:flex;gap:4px;">
              <button class="tactile-btn ${L.l3Sol === "h2so4" ? "active" : ""}" style="flex:1;padding:6px 4px;font-size:9.5px;" onclick="l3SetSol('h2so4')">0.5M H<sub>2</sub>SO<sub>4</sub></button>
              <button class="tactile-btn ${L.l3Sol === "na2so4" ? "active" : ""}" style="flex:1;padding:6px 4px;font-size:9.5px;" onclick="l3SetSol('na2so4')">0.1M Na<sub>2</sub>SO<sub>4</sub></button>
              <button class="tactile-btn ${L.l3Sol === "naoh" ? "active" : ""}" style="flex:1;padding:6px 4px;font-size:9.5px;" onclick="l3SetSol('naoh')">1.0M NaOH</button>
            </div>
          </div>
        </div>
        <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:center;gap:8px;">
          <span style="font-family:var(--mono);font-size:9.8px;color:#cfe2ff;">Sweep −0.8 → +1.8 V SCE: Active Fe<sup>2+</sup> → Flade Passivity (E<sub>pp</sub>) → Transpassive O<sub>2</sub>!</span>
          <button class="cta-glow" style="white-space:nowrap;" onclick="l3Sweep()">▶ SWEEP H-CELL</button>
        </div>
      `;
    } else if (L.lab === 4) {
      wb.innerHTML = `
        <div class="bay-hdr"><span>LAB 4 · GALVANIC COUPLE &amp; CATHODE AREA RATIO ZRA</span><span>A<sub>c</sub>/A<sub>a</sub> = ${L.l4Ratio}:1</span></div>
        <div class="ctrl-grid">
          <div class="ctrl-card">
            <div class="ctrl-top"><span>1. SACRIFICIAL ANODE (1× AREA)</span><span>ACTIVE METAL</span></div>
            <div style="display:flex;gap:6px;">
              <button class="tactile-btn ${L.l4Anode === "fe" ? "active" : ""}" style="flex:1;padding:8px 6px;font-size:10.5px;" onclick="l4Set('l4Anode','fe')">Carbon Steel</button>
              <button class="tactile-btn ${L.l4Anode === "al" ? "active" : ""}" style="flex:1;padding:8px 6px;font-size:10.5px;" onclick="l4Set('l4Anode','al')">AA2024 Al</button>
            </div>
          </div>
          <div class="ctrl-card cyan">
            <div class="ctrl-top"><span>2. NOBLE CATHODE (${L.l4Ratio}× AREA)</span><span>DRAG ON BEAKER!</span></div>
            <div style="display:flex;gap:6px;">
              <button class="tactile-btn ${L.l4Cathode === "cu" ? "active" : ""}" style="flex:1;padding:8px 6px;font-size:10.5px;" onclick="l4Set('l4Cathode','cu')">Copper</button>
              <button class="tactile-btn ${L.l4Cathode === "ss" ? "active" : ""}" style="flex:1;padding:8px 6px;font-size:10.5px;" onclick="l4Set('l4Cathode','ss')">316 Stainless</button>
            </div>
          </div>
        </div>
        <div class="ctrl-card warm" style="margin-top:4px;">
          <div class="ctrl-top"><span>3. CATHODE / ANODE AREA RATIO (OR DRAG CATHODE EDGE IN BEAKER)</span><span>${L.l4Ratio}:1 (+${Math.log10(L.l4Ratio).toFixed(2)} DEC)</span></div>
          <input type="range" min="1" max="10" step="1" value="${L.l4Ratio}" oninput="l4Set('l4Ratio',this.value)" style="width:100%;height:10px;accent-color:#ffaa33;cursor:pointer;" />
          <div style="font-size:10.2px;color:#cfe2ff;font-family:var(--mono);">log I<sub>c</sub> = log i<sub>c</sub> + log<sub>10</sub>(A<sub>c</sub>/A<sub>a</sub>) → larger cathode drives intense anodic current density into the small 1× anode!</div>
        </div>
      `;
    } else {
      const p = getL5Params();
      wb.innerHTML = `
        <div class="bay-hdr"><span>LAB 5 · ASTM G61 SYRINGE CELL &amp; VANADATE INHIBITOR</span><span style="color:${p.crev ? "var(--danger)" : "var(--teal)"};">${p.crev ? "⚠ CREVICE TRAP!" : "DROPLET CLEAR"}</span></div>
        <div class="ctrl-grid">
          <div class="ctrl-card">
            <div class="ctrl-top"><span>1. TEST ALLOY</span><span>E<sub>pit</sub> = ${p.ePit >= 0 ? "+" : ""}${p.ePit.toFixed(2)} V</span></div>
            <div style="display:flex;gap:5px;">
              <button class="tactile-btn ${L.l5Alloy === "ss316" ? "active" : ""}" style="flex:1;padding:6px;font-size:9.8px;" onclick="l5Set('l5Alloy','ss316')">316 SS</button>
              <button class="tactile-btn ${L.l5Alloy === "aa7075" ? "active" : ""}" style="flex:1;padding:6px;font-size:9.8px;" onclick="l5Set('l5Alloy','aa7075')">AA7075</button>
              <button class="tactile-btn ${L.l5Alloy === "hast" ? "good" : ""}" style="flex:1;padding:6px;font-size:9.8px;" onclick="l5Set('l5Alloy','hast')">Hastelloy</button>
            </div>
          </div>
          <div class="ctrl-card cyan">
            <div class="ctrl-top"><span>2. SYRINGE ELECTROLYTE</span><span>Cl<sup>−</sup> / NaVO<sub>3</sub></span></div>
            <div style="display:flex;gap:5px;">
              <button class="tactile-btn ${L.l5Sol === "06m" ? "active" : ""}" style="flex:1;padding:6px;font-size:9.2px;" onclick="l5Set('l5Sol','06m')">0.6M NaCl</button>
              <button class="tactile-btn ${L.l5Sol === "001m" ? "active" : ""}" style="flex:1;padding:6px;font-size:9.2px;" onclick="l5Set('l5Sol','001m')">0.01M NaCl</button>
              <button class="tactile-btn ${L.l5Sol === "vanadate" ? "good" : ""}" style="flex:1;padding:6px;font-size:9.2px;" onclick="l5Set('l5Sol','vanadate')">+4mM NaVO<sub>3</sub></button>
            </div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:10px;margin-top:4px;">
          <div style="flex:1;font-family:var(--mono);font-size:10px;color:${p.crev ? "var(--danger)" : "#cfe2ff"};">
            Syringe Gap (drag syringe up/down): <b>${L.l5TipMm.toFixed(2)} mm</b> ${p.crev ? "(CREVICE TRAP: −150 mV E<sub>pit</sub>!)" : "(Clean hanging droplet)"}
            <input type="range" min="0.05" max="2.0" step="0.05" value="${L.l5TipMm}" oninput="l5Set('l5TipMm',this.value)" style="width:100%;accent-color:${p.crev ? "#ff4769" : "#2ee8a5"};" />
          </div>
          <button class="cta-glow" style="white-space:nowrap;padding:10px 14px;" onclick="l5RunCPP()">▶ RUN ASTM G61 CPP</button>
        </div>
      `;
    }
  }

  // ===========================================================================
  // MAIN BENCH CANVAS RENDERING (5 TACTILE HANDS-ON LABS)
  // ===========================================================================
  function drawBenchBackdrop() {
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#0b1a34");
    bg.addColorStop(0.75, "#071124");
    bg.addColorStop(1, "#050a16");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    // Subtle Fontana lab tile grid on back wall
    ctx.strokeStyle = "rgba(56, 214, 255, 0.05)";
    ctx.lineWidth = 1;
    for (let gx = 40; gx < W; gx += 64) {
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, 388); ctx.stroke();
    }
    for (let gy = 40; gy < 388; gy += 64) {
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke();
    }

    // Epoxy lab bench tabletop
    const bench = ctx.createLinearGradient(0, 386, 0, H);
    bench.addColorStop(0, "#1d2a44");
    bench.addColorStop(0.18, "#141d31");
    bench.addColorStop(1, "#0c1220");
    ctx.fillStyle = bench; ctx.fillRect(0, 386, W, H - 386);
    ctx.strokeStyle = "rgba(46,232,165,0.52)"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(0, 386); ctx.lineTo(W, 386); ctx.stroke();
  }

  function drawBottle(x, y, w, h, label, color, active) {
    ctx.save();
    ctx.fillStyle = "#16243d";
    ctx.strokeStyle = active ? "#2ee8a5" : "rgba(148,163,184,0.45)";
    ctx.lineWidth = active ? 2.5 : 1.5;
    // Neck
    ctx.fillRect(x + w * 0.3, y - 14, w * 0.4, 16);
    ctx.strokeRect(x + w * 0.3, y - 14, w * 0.4, 16);
    // Cap
    ctx.fillStyle = active ? "#2ee8a5" : "#475569";
    ctx.fillRect(x + w * 0.25, y - 24, w * 0.5, 11);
    // Body
    ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fillStyle = "#0e192f"; ctx.fill(); ctx.stroke();
    // Liquid
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.roundRect(x + 4, y + h * 0.34, w - 8, h * 0.62, 5); ctx.fill();
    // Label
    ctx.fillStyle = "#091121";
    ctx.fillRect(x + 4, y + h * 0.38, w - 8, 30);
    ctx.fillStyle = active ? "#ffd166" : "#e2e8f0";
    ctx.font = "bold 9px 'SF Mono', monospace";
    ctx.textAlign = "center";
    label.split("\n").forEach((ln, i) => drawRichText(ctx, ln, x + w / 2, y + h * 0.38 + 12 + i * 11, "center"));
    ctx.restore();
  }

  function drawMainCanvas() {
    ctx.clearRect(0, 0, W, H);
    drawBenchBackdrop();

    if (L.lab === 1) {
      const m = METALS_L1.find(x => x.id === L.l1Metal);
      const targetE = L.l1Sol === "nacl" ? m.nacl : m.sea;
      const noise = L.l1SettleT < 0.99 ? Math.sin(L.time * 28) * 0.05 * (1 - L.l1SettleT) : 0;
      L.l1DisplayE += (targetE + noise - L.l1DisplayE) * 0.16;

      // Left Bench Electrolyte Bottles (clickable)
      drawBottle(38, 276, 52, 108, "3.5%\nNaCl", "rgba(56,214,255,0.45)", L.l1Sol === "nacl");
      drawBottle(98, 276, 52, 108, "ASTM\nSea Salt", "rgba(46,232,165,0.42)", L.l1Sol === "sea");

      // Left Test Beaker
      const dropHover = L.drag && L.drag.type === "l1_coupon" && L.drag.x >= 165 && L.drag.x <= 430;
      ctx.fillStyle = L.l1Sol === "nacl" ? "rgba(56, 214, 255, 0.22)" : "rgba(46, 232, 165, 0.22)";
      ctx.fillRect(195, 212, 215, 172);
      // Meniscus + splash ripples
      ctx.strokeStyle = dropHover ? "#ffd166" : "rgba(186,230,253,0.65)";
      ctx.lineWidth = dropHover ? 3 : 2;
      ctx.beginPath(); ctx.moveTo(195, 212); ctx.lineTo(410, 212); ctx.stroke();
      if (L.l1SplashT > 0.01) {
        ctx.strokeStyle = `rgba(255, 209, 102, ${L.l1SplashT * 0.7})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(264, 212, 18 + (1 - L.l1SplashT) * 55, 5 + (1 - L.l1SplashT) * 8, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeStyle = dropHover ? "#ffd166" : "#cbd5e1"; ctx.lineWidth = 3;
      ctx.strokeRect(195, 174, 215, 212);

      // Immersed Metal Coupon with metallic sheen
      const cg = ctx.createLinearGradient(246, 146, 282, 326);
      cg.addColorStop(0, m.hi); cg.addColorStop(0.5, m.col); cg.addColorStop(1, "#334155");
      ctx.fillStyle = cg; ctx.fillRect(246, 148, 36, 176);
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.6; ctx.strokeRect(246, 148, 36, 176);
      ctx.fillStyle = "#fff"; ctx.font = "bold 11.5px 'SF Mono', monospace"; ctx.textAlign = "center";
      ctx.fillText(m.name.toUpperCase(), 264, 134);
      ctx.fillStyle = "#38d6ff";
      ctx.fillText(L.l1Sol === "nacl" ? "3.5% NaCl" : "ASTM Sea Salt", 302, 368);

      // Right Reference Beaker (Sat. KCl + SCE)
      ctx.fillStyle = "rgba(199, 138, 255, 0.22)"; ctx.fillRect(468, 212, 175, 172);
      ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 3; ctx.strokeRect(468, 174, 175, 212);
      ctx.fillStyle = "#e2e8f0"; ctx.fillRect(558, 136, 22, 186);
      ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 1.5; ctx.strokeRect(558, 136, 22, 186);
      ctx.fillStyle = "#ffd166"; ctx.fillText("SCE REF", 569, 124);
      ctx.fillStyle = "#c78aff"; ctx.fillText("Sat. KCl", 555, 368);

      // Glass U-Tube KCl Agar Salt Bridge
      ctx.strokeStyle = "rgba(226, 232, 240, 0.85)"; ctx.lineWidth = 13; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(352, 290); ctx.lineTo(352, 148); ctx.quadraticCurveTo(432, 118, 506, 148); ctx.lineTo(506, 290);
      ctx.stroke();
      ctx.strokeStyle = "rgba(46, 232, 165, 0.48)"; ctx.lineWidth = 5; ctx.stroke();
      ctx.fillStyle = "#2ee8a5"; ctx.font = "bold 10.5px 'SF Mono', monospace";
      ctx.fillText("KCl AGAR LUGGIN BRIDGE", 432, 112);

      // Voltmeter Wires cleanly arching above
      ctx.strokeStyle = "#2ee8a5"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(264, 148); ctx.lineTo(264, 70); ctx.lineTo(760, 70); ctx.lineTo(760, 146); ctx.stroke();
      ctx.strokeStyle = "#f8fafc"; ctx.lineWidth = 2.6;
      ctx.beginPath(); ctx.moveTo(569, 136); ctx.lineTo(569, 92); ctx.lineTo(835, 92); ctx.lineTo(835, 146); ctx.stroke();

      // High-Impedance Voltmeter Box (center-right)
      ctx.fillStyle = "#0c1528"; ctx.fillRect(674, 146, 304, 198);
      ctx.strokeStyle = "#2ee8a5"; ctx.lineWidth = 2.5; ctx.strokeRect(674, 146, 304, 198);
      ctx.fillStyle = "#ffd166"; ctx.font = "bold 11px 'SF Mono', monospace";
      ctx.fillText("HIGH-Z VOLTMETER (>10¹⁰ Ω)", 826, 174);
      ctx.fillStyle = "#2ee8a5"; ctx.font = "bold 42px 'SF Mono', monospace";
      ctx.fillText(`${L.l1DisplayE >= 0 ? "+" : ""}${L.l1DisplayE.toFixed(2)} V`, 826, 238);
      ctx.fillStyle = "#cfe2ff"; ctx.font = "bold 11.5px 'SF Mono', monospace";
      const she = L.l1DisplayE + 0.242;
      ctx.fillText(`vs. SCE  (${she >= 0 ? "+" : ""}${she.toFixed(2)} V vs SHE)`, 826, 274);
      ctx.fillStyle = targetE < -0.5 ? "#ff7058" : "#38d6ff";
      ctx.fillText(targetE < -0.5 ? "ACTIVE / ANODIC END" : "NOBLE / CATHODIC END", 826, 308);

      // Draggable Coupon Rack (far right, below HUD)
      ctx.fillStyle = "rgba(13, 25, 48, 0.92)";
      ctx.strokeStyle = "rgba(56, 214, 255, 0.45)";
      ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.roundRect(1004, 114, 256, 260, 12); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ffd166"; ctx.font = "bold 10.5px 'SF Mono', monospace";
      ctx.fillText("COUPON RACK (DRAG TO BEAKER)", 1132, 132);
      METALS_L1.forEach((cm, idx) => {
        const b = l1RackRect(idx);
        const meas = L.l1Measured[cm.id] !== undefined;
        const active = L.l1Metal === cm.id;
        ctx.fillStyle = active ? "rgba(46,232,165,0.22)" : "rgba(15,23,42,0.88)";
        ctx.strokeStyle = active ? "#2ee8a5" : (meas ? "#ffd166" : "rgba(148,163,184,0.35)");
        ctx.lineWidth = active ? 2.2 : 1.4;
        ctx.beginPath(); ctx.roundRect(b.x, b.y, b.w, b.h, 8); ctx.fill(); ctx.stroke();
        // Metallic bar swatch
        ctx.fillStyle = cm.col; ctx.fillRect(b.x + 8, b.y + 8, 12, b.h - 16);
        ctx.fillStyle = "#fff"; ctx.font = "bold 10.5px 'SF Mono', monospace"; ctx.textAlign = "left";
        ctx.fillText(cm.short, b.x + 26, b.y + 26);
        ctx.fillStyle = meas ? "#ffd166" : "#94a3b8"; ctx.font = "bold 9.5px 'SF Mono', monospace";
        ctx.fillText(meas ? `${L.l1Measured[cm.id] >= 0 ? "+" : ""}${L.l1Measured[cm.id].toFixed(2)}V` : "Drag ◀", b.x + 26, b.y + 44);
      });

      // Dragged Coupon Ghost
      if (L.drag && L.drag.type === "l1_coupon") {
        const dm = METALS_L1.find(x => x.id === L.drag.id);
        ctx.save();
        ctx.shadowColor = "#ffd166"; ctx.shadowBlur = 14;
        ctx.fillStyle = dm.col; ctx.fillRect(L.drag.x - 16, L.drag.y - 44, 32, 88);
        ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2; ctx.strokeRect(L.drag.x - 16, L.drag.y - 44, 32, 88);
        ctx.restore();
      }

      document.getElementById("lh-title").textContent = "MSE 5951 LAB 1 // OCP & GALVANIC SERIES";
      document.getElementById("lh-v1").innerHTML = `E<sub>ocp</sub> = ${targetE >= 0 ? "+" : ""}${targetE.toFixed(2)} V vs SCE`;
      document.getElementById("lh-v2").textContent = `Electrolyte: ${L.l1Sol === "nacl" ? "3.5% NaCl" : "ASTM Sea Salt"} · Luggin Bridge`;
      document.getElementById("scope-title").textContent = "GALVANIC SERIES // RANKED E vs SCE";
      document.getElementById("scope-eq").innerHTML = "E<sub>ocp</sub> (V vs SCE)";
      document.getElementById("t1-lbl").textContent = "COUPON"; document.getElementById("t1-val").textContent = m.name;
      document.getElementById("t2-lbl").innerHTML = "E<sub>ocp</sub> (SCE)"; document.getElementById("t2-val").textContent = `${targetE >= 0 ? "+" : ""}${targetE.toFixed(2)} V`;
      document.getElementById("t3-lbl").textContent = "MEASURED"; document.getElementById("t3-val").textContent = `${Object.keys(L.l1Measured).length}/6`;

    } else if (L.lab === 2) {
      // LAB 2: INTERACTIVE PREP BENCH (LEFT) + PAN/ZOOM MICROSCOPE (CENTER) + TELEMETRY CARD (RIGHT)
      // Left: Draggable Keller's HF + Weck's Stain Bottle
      ctx.fillStyle = "rgba(14, 24, 48, 0.9)";
      ctx.strokeStyle = "rgba(255, 170, 51, 0.55)"; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.roundRect(36, 78, 198, 302, 14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ffd166"; ctx.font = "bold 10.5px 'SF Mono', monospace"; ctx.textAlign = "center";
      ctx.fillText("PREP BENCH (DRAG / CLICK)", 135, 100);

      // Etchant Dropper Bottle
      drawBottle(102, 134, 66, 94, "Keller HF\n+ Weck's", "rgba(192,132,252,0.58)", L.l2Etched);
      ctx.fillStyle = "#facc15"; ctx.font = "bold 9.5px 'SF Mono', monospace";
      ctx.fillText("DRAG TO STAIN ➔", 135, 246);

      // Mounted Epoxy Pucks (Bare vs Alclad)
      const drawPuck = (px, py, label, active, isClad) => {
        ctx.fillStyle = active ? "#1e3a5f" : "#0f172a";
        ctx.strokeStyle = active ? "#2ee8a5" : "#475569"; ctx.lineWidth = active ? 2.5 : 1.5;
        ctx.beginPath(); ctx.arc(px, py, 34, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#cbd5e1"; ctx.fillRect(px - 18, py - 8, 36, 16);
        if (isClad) { ctx.fillStyle = "#38d6ff"; ctx.fillRect(px - 18, py - 11, 36, 4); }
        ctx.fillStyle = active ? "#2ee8a5" : "#cbd5e1"; ctx.font = "bold 9.5px 'SF Mono', monospace";
        ctx.fillText(label, px, py + 48);
      };
      drawPuck(92, 312, "Bare 2024", L.l2Alloy === "bare", false);
      drawPuck(178, 312, "Alclad 2024", L.l2Alloy === "alclad", true);

      // Center: Optical Microscope Viewport with drag-to-pan + micron scale bar
      const cx = 455, cy = 226, r = 172;
      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = L.l2Etched ? "#1e293b" : "#94a3b8";
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

      const scale = L.l2Mag / 200;
      const rowH = 18 * scale;
      const panX = L.l2PanX, panY = L.l2PanY;
      const cladY = cy - 54 * scale + panY;

      // Rolled pancake aluminum grains with crystallographic Weck's tint
      for (let row = -16; row <= 16; row++) {
        const y = cy + row * rowH + panY;
        const inClad = L.l2Alloy === "alclad" && y < cladY;
        if (L.l2Etched) {
          const palette = inClad ? ["#bae6fd", "#7dd3fc", "#e0f2fe"] : ["#c084fc", "#60a5fa", "#818cf8", "#f472b6"];
          ctx.fillStyle = palette[Math.abs(row) % palette.length];
          ctx.globalAlpha = 0.52;
          ctx.fillRect(cx - r, y, r * 2, rowH - 1.5);
          ctx.globalAlpha = 1;
        }
        ctx.strokeStyle = L.l2Etched ? "#0f172a" : "rgba(30,41,59,0.22)";
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(cx - r, y); ctx.lineTo(cx + r, y); ctx.stroke();
        // Vertical grain ends (pancake aspect ratio ~4:1)
        for (let g = -4; g <= 4; g++) {
          const gx = cx + panX + g * 76 * scale + (row % 2) * 34 * scale;
          ctx.beginPath(); ctx.moveTo(gx, y); ctx.lineTo(gx + 5 * scale, y + rowH); ctx.stroke();
        }
      }

      if (L.l2Alloy === "alclad") {
        // Cladding interface line
        ctx.strokeStyle = "#2ee8a5"; ctx.lineWidth = 3; ctx.setLineDash([7, 5]);
        ctx.beginPath(); ctx.moveTo(cx - r, cladY); ctx.lineTo(cx + r, cladY); ctx.stroke();
        ctx.setLineDash([]);
        // Wide shallow sacrificial pit arrested cleanly at cladding interface!
        ctx.fillStyle = "#080d18";
        ctx.beginPath();
        ctx.ellipse(cx + panX, cladY - 22 * scale, 78 * scale, 22 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#2ee8a5"; ctx.font = "bold 10px 'SF Mono', monospace";
        ctx.fillText("PURE Al CLAD INTERFACE (PIT ARRESTED)", cx, cladY + 15);
      } else {
        // Deep branching Intergranular Corrosion (IGC) fissures penetrating bare 2024-T3!
        ctx.strokeStyle = "#020617"; ctx.lineWidth = 4.2 * scale; ctx.lineCap = "round";
        ctx.beginPath();
        ctx.moveTo(cx - 24 * scale + panX, cy - r);
        ctx.lineTo(cx - 16 * scale + panX, cy - 60 * scale + panY);
        ctx.lineTo(cx + 28 * scale + panX, cy - 28 * scale + panY);
        ctx.lineTo(cx + 14 * scale + panX, cy + 44 * scale + panY);
        ctx.lineTo(cx + 58 * scale + panX, cy + 102 * scale + panY);
        ctx.moveTo(cx - 16 * scale + panX, cy - 60 * scale + panY);
        ctx.lineTo(cx - 72 * scale + panX, cy - 8 * scale + panY);
        ctx.lineTo(cx - 56 * scale + panX, cy + 82 * scale + panY);
        ctx.stroke();
      }

      // Crosshair reticle + calibrated micron scale bar!
      ctx.strokeStyle = "rgba(46,232,165,0.35)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy); ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r); ctx.stroke();
      const umVal = Math.round(10000 / L.l2Mag);
      ctx.fillStyle = "rgba(4,12,24,0.82)"; ctx.fillRect(cx - 48, cy + r - 34, 96, 22);
      ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(cx - 34, cy + r - 18); ctx.lineTo(cx + 34, cy + r - 18); ctx.stroke();
      ctx.fillStyle = "#ffd166"; ctx.font = "bold 9.5px 'SF Mono', monospace";
      ctx.fillText(`${umVal} µm`, cx, cy + r - 22);
      ctx.restore();

      ctx.strokeStyle = "#2ee8a5"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();

      // Dragged swab bottle ghost
      if (L.drag && L.drag.type === "l2_swab") {
        drawBottle(L.drag.x - 28, L.drag.y - 45, 56, 78, "Keller\nStain", "rgba(192,132,252,0.8)", true);
      }

      // Right side explanation card (positioned cleanly below HUD!)
      ctx.fillStyle = "rgba(10,20,42,0.92)"; ctx.strokeStyle = "rgba(56,214,255,0.55)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(676, 118, 564, 248, 14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ffd166"; ctx.font = "bold 12.5px 'SF Mono', monospace"; ctx.textAlign = "left";
      ctx.fillText(`ASTM G110 METALLOGRAPHY // ${L.l2Alloy === "alclad" ? "ALCLAD 2024-T3" : "BARE 2024-T3"} (${L.l2Mag}×)`, 696, 148);
      ctx.fillStyle = "#e2e8f0"; ctx.font = "12.5px 'Avenir Next', sans-serif";
      const lines = L.l2Alloy === "alclad"
        ? [
            "• Pure Al cladding E_{corr} = −0.76 V SCE (sacrificial anode)",
            "• AA2024-T3 core E_{corr} = −0.60 V SCE (160 mV cathodic protection!)",
            "• Pits halt cleanly at the interface & spread sideways in the clad",
            "• Measured IGC penetration into load-bearing core: 0 µm (SAFE!)"
          ]
        : [
            "• θ-phase (Al_{2}Cu) precipitates along pancake grain boundaries",
            "• Adjacent Cu-depleted zone becomes strongly anodic vs. grain interior",
            "• In NaCl + H_{2}O_{2} (ASTM G110), deep IGC fissures race inward",
            "• Measured IGC fissure depth: 185 µm — severe fatigue life loss!"
          ];
      lines.forEach((ln, i) => drawRichText(ctx, ln, 696, 186 + i * 34, "left"));
      ctx.fillStyle = "#38d6ff"; ctx.font = "bold 10.5px 'SF Mono', monospace";
      ctx.fillText("TIP: Drag inside the microscope lens to pan · Scroll to zoom!", 696, 344);

      document.getElementById("lh-title").textContent = "MSE 5951 LAB 2 // ASTM G110 IGC";
      document.getElementById("lh-v1").innerHTML = L.l2Alloy === "alclad" ? "ALCLAD: ARRESTED AT CLAD" : "BARE 2024-T3: 185 µm IGC!";
      document.getElementById("lh-v2").textContent = `Zoom: ${L.l2Mag}× · ${L.l2Etched ? "Keller's (HF) + Weck's Stained" : "As-Polished"}`;
      document.getElementById("scope-title").textContent = "ALCLAD VS CORE // GALVANIC ARREST";
      document.getElementById("scope-eq").innerHTML = "ΔE<sub>corr</sub> = 160 mV";
      document.getElementById("t1-lbl").textContent = "SPECIMEN"; document.getElementById("t1-val").textContent = L.l2Alloy === "alclad" ? "Alclad 2024" : "Bare 2024";
      document.getElementById("t2-lbl").textContent = "DEPTH"; document.getElementById("t2-val").textContent = L.l2Alloy === "alclad" ? "32 µm (Clad)" : "185 µm (Core)";
      document.getElementById("t3-lbl").textContent = "ETCH"; document.getElementById("t3-val").textContent = L.l2Etched ? "Keller+Weck" : "Polished";

    } else if (L.lab === 3) {
      // LAB 3: H-CELL + GAMRY 1010E WITH ZERO-CROSSING STEPPED WIRE BUS & DRAGGABLE CLIPS!
      const solFill = L.l3Sol === "h2so4" ? "rgba(255, 170, 51, 0.20)" : L.l3Sol === "naoh" ? "rgba(192, 132, 252, 0.22)" : "rgba(56, 214, 255, 0.22)";
      // Left Working/Ref chamber, right Counter chamber, glass frit bridge
      ctx.fillStyle = solFill;
      ctx.fillRect(110, 212, 238, 172);
      ctx.fillRect(398, 212, 142, 172);
      ctx.fillRect(348, 272, 50, 42);
      // Porous glass frit
      ctx.fillStyle = "rgba(226,232,240,0.45)"; ctx.fillRect(369, 272, 8, 42);
      ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 3;
      ctx.strokeRect(110, 178, 238, 208);
      ctx.strokeRect(398, 178, 142, 208);
      ctx.strokeRect(348, 272, 50, 42);

      // Electrolyte label centered at bottom of chambers (zero collision!)
      ctx.fillStyle = "#38d6ff"; ctx.font = "bold 11px 'SF Mono', monospace"; ctx.textAlign = "center";
      drawRichText(ctx, L.l3Sol === "h2so4" ? "0.5 M H_{2}SO_{4}" : L.l3Sol === "naoh" ? "1.0 M NaOH" : "0.1 M Na_{2}SO_{4}", 229, 372, "center");
      ctx.fillStyle = "#94a3b8"; ctx.font = "bold 9px 'SF Mono', monospace";
      ctx.fillText("FRIT", 373, 330);

      // 3 Generously Spaced Electrodes: Fe WE (175), SCE RE (300), Pt CE (465)
      const curE = -0.8 + L.l3SweepPct * 2.6;
      const inPassive = L.l3Sweeping && L.l3Sol === "h2so4" && curE >= 0.22 && curE < 1.15;
      // Fe WE
      ctx.fillStyle = "#f97316"; ctx.fillRect(161, 148, 28, 186);
      if (inPassive) {
        // Glowing passive Fe2O3 oxide film shimmer!
        ctx.strokeStyle = "#2ee8a5"; ctx.lineWidth = 3.5; ctx.strokeRect(159, 212, 32, 122);
      }
      // SCE RE with bent Luggin capillary pointing close to Fe WE!
      ctx.fillStyle = "#f8fafc"; ctx.fillRect(291, 148, 18, 152);
      ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(300, 298); ctx.lineTo(300, 316); ctx.lineTo(205, 316); ctx.stroke();
      // Pt Mesh CE
      ctx.fillStyle = "#c084fc"; ctx.fillRect(453, 148, 24, 186);

      // Electrode badges cleanly positioned BELOW waterline (zero overlap with wires!)
      const drawBadge = (bx, by, txt, col) => {
        ctx.fillStyle = "rgba(8,14,28,0.88)"; ctx.strokeStyle = col; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.roundRect(bx - 34, by - 11, 68, 22, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = col; ctx.font = "bold 10px 'SF Mono', monospace"; ctx.textAlign = "center";
        ctx.fillText(txt, bx, by + 3.5);
      };
      drawBadge(175, 250, "Fe WE", "#ffaa33");
      drawBadge(300, 250, "SCE RE", "#ffffff");
      drawBadge(465, 250, "Pt CE", "#e879f9");

      // Active Fe2+ ions vs Transpassive O2 bubbles!
      if (L.l3SweepPct > 0.08 && L.l3SweepPct < 0.38 && L.l3Sol === "h2so4") {
        ctx.fillStyle = "rgba(255, 112, 88, 0.72)";
        for (let p = 0; p < 8; p++) {
          ctx.beginPath();
          ctx.arc(175 + Math.sin(L.time * 5 + p) * 26, 270 + Math.cos(L.time * 4 + p * 2) * 35, 3.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (L.l3SweepPct > 0.74) {
        ctx.fillStyle = "rgba(186,230,253,0.82)";
        for (let b = 0; b < 11; b++) {
          ctx.beginPath();
          ctx.arc(175 + Math.sin(L.time * 8 + b) * 18, 326 - ((L.time * 95 + b * 24) % 116), 3.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Electrode top lugs (pulsing target rings when dragging!)
      for (const k of ["we", "re", "ce"]) {
        const p = L3_PINS[k];
        const isTarget = L.drag && L.drag.type === "l3_clip" && L.drag.pin === k;
        ctx.fillStyle = L.l3Wires[k] ? p.col : "#334155";
        ctx.strokeStyle = isTarget ? "#ffd166" : p.col;
        ctx.lineWidth = isTarget ? 3.5 : 2;
        ctx.beginPath(); ctx.arc(p.lugX, p.lugY, isTarget ? 12 + Math.sin(L.time * 10) * 2.5 : 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }

      // Gamry Interface 1010E Chassis (Right side, neatly below HUD!)
      ctx.fillStyle = "#101b34"; ctx.strokeStyle = "#38d6ff"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(760, 128, 468, 240, 14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ffd166"; ctx.font = "bold 12px 'SF Mono', monospace"; ctx.textAlign = "left";
      ctx.fillText("GAMRY INTERFACE 1010E POTENTIOSTAT", 784, 154);

      // Front-panel jack labels cleanly INSIDE the chassis (ZERO overlap with wires!)
      const jackInfo = [
        { k: "we", title: "BLUE + GREEN — Working Electrode (WE)", sub: "Sense + Working current lead → Fe Lug" },
        { k: "re", title: "WHITE — Reference Electrode (RE)", sub: "High-Z voltage sense → SCE Lug" },
        { k: "ce", title: "RED + ORANGE — Counter Electrode (CE)", sub: "Auxiliary current return → Pt Mesh Lug" }
      ];
      jackInfo.forEach(j => {
        const p = L3_PINS[j.k];
        const on = L.l3Wires[j.k];
        // Banana jack socket on left rim of chassis
        ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.jackX, p.jackY, 9, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = "#0b1326"; ctx.lineWidth = 2.5; ctx.stroke();
        // Status pill & clean spaced text inside chassis
        ctx.fillStyle = on ? p.col : "#cbd5e1";
        ctx.font = "bold 11.5px 'SF Mono', monospace"; ctx.textAlign = "left";
        ctx.fillText(j.title, 784, p.jackY - 3);
        ctx.fillStyle = on ? "#2ee8a5" : "#94a3b8";
        ctx.font = "10px 'SF Mono', monospace";
        ctx.fillText(on ? "✓ LOCKED TO H-CELL" : j.sub, 784, p.jackY + 13);
      });

      // Draw ZERO-CROSSING Stepped Bus Wires & Draggable Alligator Clips!
      for (const k of ["we", "re", "ce"]) {
        const p = L3_PINS[k];
        const draggingThis = L.drag && L.drag.type === "l3_clip" && L.drag.pin === k;
        if (L.l3Wires[k]) {
          // Clean orthogonal rounded stepped routing channel (mathematically ZERO crossings!)
          ctx.save();
          ctx.strokeStyle = p.col; ctx.lineWidth = 4.5; ctx.lineJoin = "round"; ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(p.jackX, p.jackY);
          ctx.lineTo(p.dropX, p.jackY);
          ctx.lineTo(p.dropX, p.busY);
          ctx.lineTo(p.lugX, p.busY);
          ctx.lineTo(p.lugX, p.lugY);
          ctx.stroke();
          // Secondary Gamry dual-lead stripe for WE & CE!
          if (k !== "re") {
            ctx.strokeStyle = p.stripe; ctx.lineWidth = 2; ctx.setLineDash([10, 8]);
            ctx.stroke(); ctx.setLineDash([]);
          }
          ctx.restore();
        } else if (draggingThis) {
          // Live elastic cord from Gamry jack to dragged alligator clip!
          ctx.save();
          ctx.strokeStyle = p.col; ctx.lineWidth = 4; ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(p.jackX, p.jackY);
          ctx.quadraticCurveTo((p.jackX + L.drag.x) / 2, Math.min(p.jackY, L.drag.y) - 45, L.drag.x, L.drag.y);
          ctx.stroke();
          // Alligator clip head
          ctx.fillStyle = p.col; ctx.strokeStyle = "#fff"; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.roundRect(L.drag.x - 14, L.drag.y - 9, 28, 18, 5); ctx.fill(); ctx.stroke();
          ctx.restore();
        } else {
          // Faint dashed guide path + parked draggable alligator clip right next to its jack!
          ctx.save();
          ctx.strokeStyle = "rgba(148,163,184,0.20)"; ctx.lineWidth = 1.6; ctx.setLineDash([5, 5]);
          ctx.beginPath();
          ctx.moveTo(p.jackX, p.jackY); ctx.lineTo(p.dropX, p.jackY); ctx.lineTo(p.dropX, p.busY);
          ctx.lineTo(p.lugX, p.busY); ctx.lineTo(p.lugX, p.lugY); ctx.stroke();
          ctx.setLineDash([]);
          // Short lead to parked clip
          ctx.strokeStyle = p.col; ctx.lineWidth = 3.5;
          ctx.beginPath(); ctx.moveTo(p.jackX, p.jackY); ctx.lineTo(p.parkX, p.parkY); ctx.stroke();
          // Grabbable alligator clip pill
          ctx.fillStyle = p.col; ctx.strokeStyle = "#0b1326"; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.roundRect(p.parkX - 24, p.parkY - 11, 34, 22, 6); ctx.fill(); ctx.stroke();
          ctx.fillStyle = "#081224"; ctx.font = "bold 9px 'SF Mono', monospace"; ctx.textAlign = "center";
          ctx.fillText(k.toUpperCase(), p.parkX - 7, p.parkY + 3.5);
          ctx.restore();
        }
      }

      if (!(L.l3Wires.we && L.l3Wires.re && L.l3Wires.ce)) {
        ctx.fillStyle = "#ffd166"; ctx.font = "bold 11px 'SF Mono', monospace"; ctx.textAlign = "center";
        ctx.fillText("◀ DRAG COLOR-CODED CLIPS FROM GAMRY ONTO H-CELL LUGS", 560, 36);
      }

      document.getElementById("lh-title").textContent = "MSE 5951 LAB 3 // H-CELL POLARIZATION";
      document.getElementById("lh-v1").innerHTML = `Applied E = ${curE >= 0 ? "+" : ""}${curE.toFixed(2)} V vs SCE`;
      document.getElementById("lh-v2").innerHTML = `Electrolyte: ${L.l3Sol === "h2so4" ? "0.5 M H<sub>2</sub>SO<sub>4</sub>" : L.l3Sol === "naoh" ? "1.0 M NaOH" : "0.1 M Na<sub>2</sub>SO<sub>4</sub>"} · 3-Electrode`;
      document.getElementById("scope-title").textContent = "POTENTIODYNAMIC SCAN // E vs log i";
      document.getElementById("scope-eq").innerHTML = "E (V SCE) vs log i";
      document.getElementById("t1-lbl").textContent = "WIRING"; document.getElementById("t1-val").textContent = `${(L.l3Wires.we ? 1 : 0) + (L.l3Wires.re ? 1 : 0) + (L.l3Wires.ce ? 1 : 0)}/3 OK`;
      document.getElementById("t2-lbl").textContent = "E APPLIED"; document.getElementById("t2-val").textContent = `${curE >= 0 ? "+" : ""}${curE.toFixed(2)} V`;
      document.getElementById("t3-lbl").textContent = "REGIME";
      document.getElementById("t3-val").textContent = curE < 0.22 ? "ACTIVE" : curE < 1.15 ? "PASSIVE!" : "TRANSPASS.";

    } else if (L.lab === 4) {
      // LAB 4: GALVANIC AREA RATIO ZRA BENCH WITH DRAGGABLE CATHODE PLATE EDGE!
      const anodeW = 48;
      const cathX = 408;
      const cathW = 48 + L.l4Ratio * 18;
      const cathRight = cathX + cathW;

      // Wide electrolyte beaker
      ctx.fillStyle = "rgba(56,214,255,0.20)"; ctx.fillRect(150, 206, 560, 178);
      ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 3; ctx.strokeRect(150, 168, 560, 218);
      ctx.fillStyle = "#38d6ff"; ctx.font = "bold 10.5px 'SF Mono', monospace"; ctx.textAlign = "center";
      ctx.fillText("AERATED 3.5% NaCl ELECTROLYTE", 430, 372);

      // Anode coupon (fixed 1x area) + intensifying corrosion plume!
      const plumeAlpha = Math.min(0.65, 0.14 + L.l4Ratio * 0.055);
      const pg = ctx.createRadialGradient(244, 278, 8, 244, 278, 42 + L.l4Ratio * 6);
      pg.addColorStop(0, `rgba(255, 112, 88, ${plumeAlpha})`);
      pg.addColorStop(1, "rgba(255, 112, 88, 0)");
      ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(244, 278, 42 + L.l4Ratio * 6, 0, Math.PI * 2); ctx.fill();

      // Anode coupon (fixed 1x area)
      ctx.fillStyle = L.l4Anode === "fe" ? "#ea580c" : "#cbd5e1";
      ctx.fillRect(220, 134, anodeW, 198);
      ctx.strokeStyle = "#ff7058"; ctx.lineWidth = 2; ctx.strokeRect(220, 134, anodeW, 198);
      ctx.fillStyle = "rgba(8,14,28,0.88)"; ctx.beginPath(); ctx.roundRect(190, 240, 108, 22, 6); ctx.fill();
      ctx.strokeStyle = "#ff7058"; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.font = "bold 10px 'SF Mono', monospace"; ctx.textAlign = "center";
      ctx.fillText(`ANODE (${L.l4Anode === "fe" ? "STEEL" : "2024 Al"}) 1×`, 244, 254.5);

      // Cathode coupon (directly draggable right edge!)
      ctx.fillStyle = L.l4Cathode === "cu" ? "#d97706" : "#0284c7";
      ctx.fillRect(cathX, 134, cathW, 198);
      ctx.strokeStyle = "#38d6ff"; ctx.lineWidth = 2; ctx.strokeRect(cathX, 134, cathW, 198);
      ctx.fillStyle = "rgba(8,14,28,0.88)";
      const cBadgeW = Math.max(122, Math.min(182, cathW - 10));
      ctx.beginPath(); ctx.roundRect(cathX + cathW / 2 - cBadgeW / 2, 240, cBadgeW, 22, 6); ctx.fill();
      ctx.strokeStyle = "#38d6ff"; ctx.lineWidth = 1.4; ctx.stroke();
      ctx.fillStyle = "#fff";
      ctx.fillText(`CATHODE (${L.l4Cathode === "cu" ? "Cu" : "316 SS"}) ${L.l4Ratio}×`, cathX + cathW / 2, 254.5);

      // Glowing vertical drag handle on cathode right edge!
      ctx.fillStyle = "#ffd166";
      ctx.beginPath(); ctx.roundRect(cathRight - 8, 206, 16, 54, 7); ctx.fill();
      ctx.fillStyle = "#081224"; ctx.font = "bold 11px 'SF Mono', monospace";
      ctx.fillText("↔", cathRight, 237);
      ctx.fillStyle = "#ffd166"; ctx.font = "bold 9.5px 'SF Mono', monospace"; ctx.textAlign = "left";
      ctx.fillText("DRAG", Math.min(668, cathRight + 12), 236);

      // Top ZRA bridge with animated e- chevrons proportional to galvanic current!
      const cathMid = cathX + cathW / 2;
      ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(244, 134); ctx.lineTo(244, 68); ctx.lineTo(cathMid, 68); ctx.lineTo(cathMid, 134); ctx.stroke();
      const speed = 55 + L.l4Ratio * 22;
      const span = Math.max(80, cathMid - 244);
      for (let e = 0; e < 6; e++) {
        const ex = 244 + ((L.time * speed + e * (span / 6)) % span);
        drawArrowHead(ctx, ex, 68, 0, 5.5, "#ffd166");
      }
      ctx.fillStyle = "#0c162b"; ctx.fillRect(322, 48, 120, 38);
      ctx.strokeStyle = "#2ee8a5"; ctx.lineWidth = 2; ctx.strokeRect(322, 48, 120, 38);
      ctx.fillStyle = "#2ee8a5"; ctx.font = "bold 11px 'SF Mono', monospace"; ctx.textAlign = "center";
      ctx.fillText("ZRA  e⁻ ➔", 382, 71);

      // Prominent Live ZRA Readout Box (right side, below HUD)
      const baseI = (L.l4Anode === "al" ? 0.18 : 0.14) * (L.l4Cathode === "cu" ? 1.15 : 0.85);
      const iGalv = (baseI * Math.pow(L.l4Ratio, 0.88)).toFixed(2);
      const cr = (parseFloat(iGalv) * 11.6).toFixed(2);
      ctx.fillStyle = "#0c162b"; ctx.strokeStyle = L.l4Ratio >= 6 ? "#ff4769" : "#ffaa33"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(764, 138, 466, 226, 14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ffd166"; ctx.font = "bold 12px 'SF Mono', monospace"; ctx.textAlign = "center";
      ctx.fillText("ZERO-RESISTANCE AMMETER (ZRA)", 997, 170);
      ctx.fillStyle = L.l4Ratio >= 6 ? "#ff4769" : "#2ee8a5"; ctx.font = "bold 40px 'SF Mono', monospace";
      ctx.fillText(`${iGalv} mA/cm²`, 997, 232);
      ctx.fillStyle = "#e2e8f0"; ctx.font = "bold 12.5px 'SF Mono', monospace";
      ctx.fillText(`Anode Penetration Rate: ${cr} mm/yr`, 997, 272);
      ctx.fillStyle = "#38d6ff"; ctx.font = "bold 11.5px 'SF Mono', monospace";
      drawRichText(ctx, `Cathode Shift: +${Math.log10(L.l4Ratio).toFixed(2)} decades (log I = log i + log A)`, 997, 308, "center");
      ctx.fillStyle = L.l4Ratio >= 6 ? "#ff9eb0" : "#94a3b8"; ctx.font = "bold 10.5px 'SF Mono', monospace";
      ctx.fillText(L.l4Ratio >= 6 ? "⚠ DANGER: SMALL ANODE / LARGE CATHODE ACCELERATION!" : "Drag cathode right edge wide to test the Area Ratio Effect!", 997, 340);

      document.getElementById("lh-title").textContent = "MSE 5951 LAB 4 // GALVANIC AREA RATIO";
      document.getElementById("lh-v1").innerHTML = `i<sub>galv</sub> = ${iGalv} mA/cm² (${L.l4Ratio}:1)`;
      document.getElementById("lh-v2").textContent = `Couple: ${L.l4Anode === "fe" ? "Steel" : "AA2024"} Anode / ${L.l4Cathode === "cu" ? "Copper" : "316 SS"} Cathode`;
      document.getElementById("scope-title").textContent = "EVANS TOTAL-CURRENT DIAGRAM";
      document.getElementById("scope-eq").innerHTML = "log I = log i + log(A<sub>c</sub>/A<sub>a</sub>)";
      document.getElementById("t1-lbl").innerHTML = "A<sub>c</sub>/A<sub>a</sub>"; document.getElementById("t1-val").textContent = `${L.l4Ratio}:1`;
      document.getElementById("t2-lbl").innerHTML = "i<sub>galv</sub>"; document.getElementById("t2-val").textContent = `${iGalv} mA/cm²`;
      document.getElementById("t3-lbl").textContent = "ANODE CR"; document.getElementById("t3-val").textContent = `${cr} mm/yr`;

    } else {
      // LAB 5: ASTM G61 SYRINGE PITTING CELL WITH VERTICALLY DRAGGABLE SYRINGE & MICROMETER!
      const p = getL5Params();
      const tipY = 286 - L.l5TipMm * 38;

      // Left Bench Electrolyte Dropper Bottles (clickable!)
      drawBottle(44, 270, 52, 112, "0.6 M\nNaCl", "rgba(56,214,255,0.48)", L.l5Sol === "06m");
      drawBottle(106, 270, 52, 112, "0.01 M\nNaCl", "rgba(125,211,252,0.34)", L.l5Sol === "001m");
      drawBottle(168, 270, 56, 112, "+4 mM\nNaVO_{3}", "rgba(250,204,21,0.58)", L.l5Sol === "vanadate");
      ctx.fillStyle = "#94a3b8"; ctx.font = "bold 9.5px 'SF Mono', monospace"; ctx.textAlign = "center";
      ctx.fillText("CLICK BOTTLE TO FILL", 134, 232);

      // Vertical Micrometer Vernier Ruler beside Syringe!
      const rulerX = 528;
      ctx.strokeStyle = "#475569"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(rulerX, 206); ctx.lineTo(rulerX, 290); ctx.stroke();
      for (let mm = 0; mm <= 2.01; mm += 0.5) {
        const ry = 286 - mm * 38;
        ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(rulerX - 6, ry); ctx.lineTo(rulerX + 6, ry); ctx.stroke();
        ctx.fillStyle = "#cbd5e1"; ctx.font = "bold 9px 'SF Mono', monospace"; ctx.textAlign = "left";
        ctx.fillText(`${mm.toFixed(1)} mm`, rulerX + 10, ry + 3);
      }
      // Red 0.25 mm Crevice Trap Threshold line!
      const crevY = 286 - 0.25 * 38;
      ctx.strokeStyle = "#ff4769"; ctx.lineWidth = 1.6; ctx.setLineDash([4, 3]);
      ctx.beginPath(); ctx.moveTo(355, crevY); ctx.lineTo(rulerX + 58, crevY); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#ff6b81"; ctx.font = "bold 9px 'SF Mono', monospace"; ctx.textAlign = "left";
      ctx.fillText("0.25 mm CREVICE TRAP", rulerX + 62, crevY + 3);

      // Metal Working Electrode Coupon on insulated stage
      ctx.fillStyle = L.l5Alloy === "hast" ? "#2ee8a5" : L.l5Alloy === "ss316" ? "#94a3b8" : "#cbd5e1";
      ctx.fillRect(274, 290, 292, 48);
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2; ctx.strokeRect(274, 290, 292, 48);
      ctx.fillStyle = "#081224"; ctx.font = "bold 12.5px 'SF Mono', monospace"; ctx.textAlign = "center";
      ctx.fillText(`${L.l5Alloy.toUpperCase()} WORKING ELECTRODE`, 420, 319);

      // Draggable Syringe Assembly (vertical drag!)
      ctx.save();
      // Plunger rod
      ctx.fillStyle = "#cbd5e1"; ctx.fillRect(415, tipY - 178, 10, 40);
      ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.roundRect(394, tipY - 184, 52, 12, 5); ctx.fill();
      // Syringe Barrel
      ctx.fillStyle = "rgba(226, 232, 240, 0.88)";
      ctx.beginPath(); ctx.roundRect(396, tipY - 142, 48, 122, 6); ctx.fill();
      ctx.strokeStyle = L.drag && L.drag.type === "l5_syringe" ? "#ffd166" : "#64748b";
      ctx.lineWidth = 2; ctx.stroke();
      // Electrolyte inside syringe
      ctx.fillStyle = L.l5Sol === "vanadate" ? "#facc15" : "#38d6ff";
      ctx.fillRect(402, tipY - 94, 36, 68);
      // Internal Pt wire & Ag/AgCl micro-reference inside barrel
      ctx.strokeStyle = "#e879f9"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(412, tipY - 138); ctx.lineTo(412, tipY - 30); ctx.stroke();
      // Silicone nozzle tip
      ctx.fillStyle = p.crev ? "#ff4769" : "#e2e8f0";
      ctx.fillRect(413, tipY - 20, 14, 22);
      // Drag grip cue
      ctx.fillStyle = "#081224"; ctx.font = "bold 11px 'SF Mono', monospace";
      ctx.fillText("↕", 420, tipY - 108);
      ctx.restore();

      // Hanging meniscus droplet (or crushed crimson crevice rim!)
      const dropCol = p.crev ? "rgba(255, 71, 105, 0.72)" : (L.l5Sol === "vanadate" ? "rgba(250, 204, 21, 0.68)" : "rgba(56, 214, 255, 0.65)");
      ctx.fillStyle = dropCol;
      ctx.beginPath();
      ctx.ellipse(420, 286, p.crev ? 38 : 19, p.crev ? 6.5 : Math.max(9, (290 - tipY) * 0.52), 0, 0, Math.PI * 2);
      ctx.fill();

      // Active pitting bubbles if scanning past E_pit!
      if (L.l5Scanning && L.l5ScanPct > 0.35 && L.l5ScanPct < 0.75 && p.positiveHyst) {
        ctx.fillStyle = "rgba(255, 112, 88, 0.85)";
        for (let b = 0; b < 6; b++) {
          ctx.beginPath();
          ctx.arc(410 + b * 4, 288 - ((L.time * 40 + b * 7) % 16), 2.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.fillStyle = p.crev ? "#ff4769" : "#2ee8a5"; ctx.font = "bold 11.5px 'SF Mono', monospace"; ctx.textAlign = "center";
      drawRichText(ctx, p.crev ? "⚠ TIP SQUISHED → OCCLUDED CREVICE (−150 mV E_{pit}!)" : "✓ CLEAN HANGING DROPLET (DRAG SYRINGE UP/DOWN)", 420, 366, "center");

      // Right Info Telemetry Card (positioned cleanly below HUD!)
      ctx.fillStyle = "#0c162b"; ctx.strokeStyle = p.crev ? "#ff4769" : "#2ee8a5"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(720, 128, 514, 232, 14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ffd166"; ctx.font = "bold 12px 'SF Mono', monospace"; ctx.textAlign = "left";
      ctx.fillText("ASTM G61 SYRINGE CELL TELEMETRY", 742, 158);
      ctx.fillStyle = "#e2e8f0"; ctx.font = "11.5px 'SF Mono', monospace";
      drawRichText(ctx, `Breakdown E_{pit}:   ${p.ePit >= 0 ? "+" : ""}${p.ePit.toFixed(2)} V vs SCE`, 742, 192, "left");
      drawRichText(ctx, `Repassivation E_{rp}: ${p.positiveHyst ? (p.eRp >= 0 ? "+" : "") + p.eRp.toFixed(2) + " V SCE (Pitting Loop!)" : "IMMUNE (Negative Hysteresis!)"}`, 742, 222, "left");
      drawRichText(ctx, `Electrolyte:       ${L.l5Sol === "vanadate" ? "0.6 M NaCl + 4 mM NaVO_{3}" : L.l5Sol === "001m" ? "0.01 M NaCl (Low Cl^{-})" : "0.6 M NaCl (Seawater Cl^{-})"}`, 742, 252, "left");
      ctx.font = "11.5px 'SF Mono', monospace";
      drawRichText(ctx, `Tip Clearance:     ${L.l5TipMm.toFixed(2)} mm ${p.crev ? "[CREVICE ARTIFACT!]" : "[VALID DROPLET]"}`, 742, 282, "left");
      ctx.fillStyle = p.positiveHyst ? "#ff9eb0" : "#6ef7c7"; ctx.font = "bold 10.5px 'SF Mono', monospace";
      drawRichText(ctx, p.positiveHyst
        ? "Loop: CLOCKWISE (+ Hysteresis) · Active Pits Grow Until E_{rp}"
        : "Loop: COUNTER-CLOCKWISE (− Hysteresis) · Oxide Thickens, No Pits!",
        742, 326, "left");

      document.getElementById("lh-title").textContent = "MSE 5951 LAB 5 // ASTM G61 SYRINGE CELL";
      document.getElementById("lh-v1").innerHTML = `E<sub>pit</sub> = ${p.ePit >= 0 ? "+" : ""}${p.ePit.toFixed(2)} V · E<sub>rp</sub> = ${p.eRp >= 0 ? "+" : ""}${p.eRp.toFixed(2)} V`;
      document.getElementById("lh-v2").textContent = `Tip Gap: ${L.l5TipMm.toFixed(2)} mm · ${p.crev ? "CREVICE TRAP!" : "Droplet Clear"}`;
      document.getElementById("scope-title").textContent = "ASTM G61 CPP // CYCLIC HYSTERESIS LOOP";
      document.getElementById("scope-eq").innerHTML = p.positiveHyst ? "+ HYSTERESIS (CW)" : "− HYSTERESIS (CCW)";
      document.getElementById("t1-lbl").textContent = "ALLOY"; document.getElementById("t1-val").textContent = L.l5Alloy.toUpperCase();
      document.getElementById("t2-lbl").innerHTML = "E<sub>pit</sub> / E<sub>rp</sub>"; document.getElementById("t2-val").textContent = `${p.ePit >= 0 ? "+" : ""}${p.ePit.toFixed(2)} / ${p.eRp >= 0 ? "+" : ""}${p.eRp.toFixed(2)}`;
      document.getElementById("t3-lbl").textContent = "HYSTERESIS"; document.getElementById("t3-val").textContent = p.positiveHyst ? "POSITIVE (+)" : "NEGATIVE (−)";
    }
  }

  // ===========================================================================
  // HIGH-PRECISION SCIENTIFIC SCOPE PLOTS (ALL 5 LABS WITH AXES & SUBSCRIPTS!)
  // ===========================================================================
  function drawScope() {
    const sw = sCv.width, sh = sCv.height;
    sctx.clearRect(0, 0, sw, sh);
    sctx.fillStyle = "#041214"; sctx.fillRect(0, 0, sw, sh);

    if (L.lab === 1) {
      // Ranked Galvanic Series Horizontal Bar Chart with real 0.0 V SCE reference axis!
      const pad = { l: 58, r: 22, t: 22, b: 24 };
      const pw = sw - pad.l - pad.r, ph = sh - pad.t - pad.b;
      const eMin = -1.8, eMax = 0.45;
      const ex = e => pad.l + ((e - eMin) / (eMax - eMin)) * pw;

      // Gridlines + 0 V dashed axis
      for (let v = -1.6; v <= 0.41; v += 0.4) {
        sctx.strokeStyle = Math.abs(v) < 0.01 ? "rgba(255,209,102,0.5)" : "rgba(130,220,195,0.12)";
        sctx.setLineDash(Math.abs(v) < 0.01 ? [4, 3] : []);
        sctx.beginPath(); sctx.moveTo(ex(v), pad.t); sctx.lineTo(ex(v), pad.t + ph); sctx.stroke();
        sctx.setLineDash([]);
        sctx.fillStyle = "#8fd4c4"; sctx.font = "bold 8.5px 'SF Mono', monospace"; sctx.textAlign = "center";
        sctx.fillText(`${v >= 0 ? "+" : ""}${v.toFixed(1)}`, ex(v), pad.t + ph + 12);
      }
      sctx.fillStyle = "#ffd166"; sctx.font = "bold 9.5px 'SF Mono', monospace"; sctx.textAlign = "left";
      drawRichText(sctx, "MEASURED GALVANIC SERIES (E_{ocp} V vs SCE)", pad.l, 14, "left");

      // Draw metals sorted from Noble (top) to Active (bottom)
      const sorted = [...METALS_L1].reverse();
      sorted.forEach((m, idx) => {
        const y = pad.t + idx * (ph / 6) + 3;
        const val = L.l1Measured[m.id];
        sctx.fillStyle = "#cbd5e1"; sctx.font = "bold 9px 'SF Mono', monospace"; sctx.textAlign = "right";
        sctx.fillText(m.short, pad.l - 6, y + 11);
        if (val !== undefined) {
          const x0 = ex(0), xv = ex(val);
          const bx = Math.min(x0, xv), bw = Math.max(4, Math.abs(xv - x0));
          sctx.fillStyle = m.col; sctx.fillRect(bx, y + 2, bw, 11);
          sctx.font = "bold 8.5px 'SF Mono', monospace";
          const lbl = `${val >= 0 ? "+" : ""}${val.toFixed(2)}V`;
          if (bw > 56) {
            sctx.fillStyle = "#06111c"; sctx.textAlign = "center";
            sctx.fillText(lbl, bx + bw / 2, y + 10.5);
          } else {
            sctx.fillStyle = "#ffffff"; sctx.textAlign = val < 0 ? "right" : "left";
            sctx.fillText(lbl, val < 0 ? bx - 4 : bx + bw + 4, y + 11);
          }
        } else {
          sctx.fillStyle = "#475569"; sctx.font = "8.5px 'SF Mono', monospace"; sctx.textAlign = "left";
          sctx.fillText("— dip coupon —", pad.l + 8, y + 11);
        }
      });

    } else if (L.lab === 2) {
      // Lab 2: Alclad (-0.76 V) vs 2024-T3 Core (-0.60 V) Mixed-Potential Evans Diagram!
      const pad = { l: 50, r: 16, t: 22, b: 26 };
      const pw = sw - pad.l - pad.r, ph = sh - pad.t - pad.b;
      const px = f => pad.l + f * pw;
      const py = e => pad.t + (( -0.35 - e) / (-0.35 - (-0.90))) * ph;

      // Grid & axes
      sctx.strokeStyle = "rgba(130,220,195,0.14)"; sctx.lineWidth = 1;
      for (let e = -0.8; e <= -0.4; e += 0.1) {
        sctx.beginPath(); sctx.moveTo(pad.l, py(e)); sctx.lineTo(pad.l + pw, py(e)); sctx.stroke();
        sctx.fillStyle = "#9bd4c8"; sctx.font = "bold 8.5px 'SF Mono', monospace"; sctx.textAlign = "right";
        sctx.fillText(e.toFixed(1), pad.l - 5, py(e) + 3);
      }
      sctx.strokeStyle = "#52b89a"; sctx.lineWidth = 1.4;
      sctx.beginPath(); sctx.moveTo(pad.l, pad.t); sctx.lineTo(pad.l, pad.t + ph); sctx.lineTo(pad.l + pw, pad.t + ph); sctx.stroke();

      // Core 2024-T3 anodic line (Orange, E_corr = -0.60 V)
      sctx.strokeStyle = "#ff7058"; sctx.lineWidth = 2.2;
      sctx.beginPath(); sctx.moveTo(px(0.18), py(-0.60)); sctx.lineTo(px(0.84), py(-0.42)); sctx.stroke();
      // Pure Al Cladding anodic line (Teal, E_corr = -0.76 V)
      sctx.strokeStyle = "#2ee8a5"; sctx.lineWidth = 2.4;
      sctx.beginPath(); sctx.moveTo(px(0.18), py(-0.76)); sctx.lineTo(px(0.86), py(-0.56)); sctx.stroke();
      // Cathodic ORR line (Cyan)
      sctx.strokeStyle = "#38d6ff"; sctx.lineWidth = 2.0;
      sctx.beginPath(); sctx.moveTo(px(0.16), py(-0.40)); sctx.lineTo(px(0.84), py(-0.82)); sctx.stroke();

      // Labels
      sctx.fillStyle = "#ffd166"; sctx.font = "bold 9.5px 'SF Mono', monospace";
      drawRichText(sctx, "ALCLAD (−0.76 V) SACRIFICIALLY PROTECTS 2024 CORE (−0.60 V)", pad.l, 14, "left");
      sctx.fillStyle = "#ff9eb0"; sctx.font = "bold 8.5px 'SF Mono', monospace";
      sctx.fillText("2024 Core", px(0.68), py(-0.44) - 4);
      sctx.fillStyle = "#6ef7c7";
      sctx.fillText("Pure Al Clad", px(0.66), py(-0.58) + 12);
      sctx.fillStyle = "#9bd4c8"; sctx.textAlign = "center";
      sctx.fillText("log i (A/cm²)", pad.l + pw / 2, sh - 6);

    } else if (L.lab === 3) {
      // Lab 3: Real Flade Active-Passive Polarization Curve with Axes & Subscript Callouts!
      const pad = { l: 48, r: 16, t: 22, b: 26 };
      const pw = sw - pad.l - pad.r, ph = sh - pad.t - pad.b;
      const logMin = -6.0, logMax = -0.5, eMin = -0.8, eMax = 1.8;
      const ix = l => pad.l + ((l - logMin) / (logMax - logMin)) * pw;
      const py = e => pad.t + ((eMax - e) / (eMax - eMin)) * ph;

      // Grid & ticks
      for (let d = -6; d <= -1; d++) {
        sctx.strokeStyle = "rgba(130,220,195,0.14)"; sctx.lineWidth = 1;
        sctx.beginPath(); sctx.moveTo(ix(d), pad.t); sctx.lineTo(ix(d), pad.t + ph); sctx.stroke();
        sctx.fillStyle = "#9bd4c8"; sctx.font = "bold 8.5px 'SF Mono', monospace"; sctx.textAlign = "center";
        sctx.fillText(`10${sup(d)}`, ix(d), pad.t + ph + 12);
      }
      for (let e = -0.4; e <= 1.61; e += 0.5) {
        sctx.strokeStyle = "rgba(130,220,195,0.14)";
        sctx.beginPath(); sctx.moveTo(pad.l, py(e)); sctx.lineTo(pad.l + pw, py(e)); sctx.stroke();
        sctx.fillStyle = "#9bd4c8"; sctx.textAlign = "right";
        sctx.fillText(`${e >= 0 ? "+" : ""}${e.toFixed(1)}`, pad.l - 5, py(e) + 3);
      }
      sctx.strokeStyle = "#52b89a"; sctx.lineWidth = 1.4;
      sctx.beginPath(); sctx.moveTo(pad.l, pad.t); sctx.lineTo(pad.l, pad.t + ph); sctx.lineTo(pad.l + pw, pad.t + ph); sctx.stroke();

      const evalL3 = E => {
        if (L.l3Sol === "h2so4") {
          const eCorr = -0.52;
          const iCat = 1e-4 * Math.pow(10, (eCorr - E) / 0.12);
          let iAn = 0;
          if (E > eCorr - 0.05) {
            if (E < 0.22) {
              const iAct = 1e-4 * Math.pow(10, (E - eCorr) / 0.16);
              const iLim = 0.065;
              iAn = (iAct * iLim) / (iAct + iLim);
            } else if (E < 0.29) {
              const t = (E - 0.22) / 0.07;
              iAn = Math.pow(10, -1.25 * (1 - t) + -4.38 * t);
            } else if (E < 1.15) {
              iAn = Math.pow(10, -4.38);
            } else {
              iAn = Math.pow(10, Math.min(-0.8, -4.38 + (E - 1.15) * 4.8));
            }
          }
          return Math.max(-5.85, Math.min(-0.7, Math.log10(Math.max(Math.abs(iAn - iCat), 1.5e-6))));
        } else if (L.l3Sol === "naoh") {
          const eCorr = -0.42;
          const iCat = 2e-5 * Math.pow(10, (eCorr - E) / 0.13);
          const iAn = E < 0.92 ? 2e-5 : Math.pow(10, Math.min(-0.8, -4.7 + (E - 0.92) * 4.2));
          return Math.max(-5.85, Math.min(-0.7, Math.log10(Math.max(Math.abs(iAn - iCat), 1.5e-6))));
        } else {
          return Math.min(-0.9, -4.2 + (E + 0.8) * 1.45);
        }
      };

      // Faint preview curve
      sctx.strokeStyle = "rgba(46,232,165,0.22)"; sctx.lineWidth = 1.4;
      sctx.beginPath();
      for (let i = 0; i <= 90; i++) {
        const E = eMin + (i / 90) * (eMax - eMin);
        const x = ix(evalL3(E)), y = py(E);
        if (i === 0) sctx.moveTo(x, y); else sctx.lineTo(x, y);
      }
      sctx.stroke();

      // Live swept curve
      const maxSteps = Math.max(2, Math.floor(L.l3SweepPct * 90));
      sctx.strokeStyle = "#2ee8a5"; sctx.lineWidth = 2.4;
      sctx.beginPath();
      let lastX = pad.l, lastY = pad.t + ph;
      for (let i = 0; i <= maxSteps; i++) {
        const E = eMin + (i / 90) * (eMax - eMin);
        lastX = ix(evalL3(E)); lastY = py(E);
        if (i === 0) sctx.moveTo(lastX, lastY); else sctx.lineTo(lastX, lastY);
      }
      sctx.stroke();
      if (L.l3SweepPct > 0.01) {
        sctx.fillStyle = "#ffd166"; sctx.beginPath(); sctx.arc(lastX, lastY, 4, 0, Math.PI * 2); sctx.fill();
      }

      sctx.fillStyle = "#ffd166"; sctx.font = "bold 9.5px 'SF Mono', monospace";
      drawRichText(sctx, `FE H-CELL (${L.l3Sol === "h2so4" ? "0.5 M H_{2}SO_{4}" : L.l3Sol === "naoh" ? "1.0 M NaOH" : "0.1 M Na_{2}SO_{4}"})`, pad.l, 14, "left");
      if (L.l3Sol === "h2so4") {
        sctx.fillStyle = "#ffaa33"; sctx.font = "bold 8.5px 'SF Mono', monospace";
        drawRichText(sctx, "E_{pp}", ix(-1.2) + 8, py(0.24), "left");
        sctx.fillStyle = "#6ef7c7";
        drawRichText(sctx, "i_{pass}", ix(-4.35) + 8, py(0.72), "left");
        sctx.fillStyle = "#38d6ff";
        drawRichText(sctx, "O_{2}", ix(-2.1), py(1.52), "left");
      }

    } else if (L.lab === 4) {
      // Lab 4: Real Evans Total-Current Shift Diagram with 1:1 ghost & +log(Ac/Aa) arrow!
      const pad = { l: 48, r: 16, t: 22, b: 26 };
      const pw = sw - pad.l - pad.r, ph = sh - pad.t - pad.b;
      const logMin = -3.0, logMax = 1.5, eMin = -0.9, eMax = 0.25;
      const ix = l => pad.l + ((l - logMin) / (logMax - logMin)) * pw;
      const py = e => pad.t + ((eMax - e) / (eMax - eMin)) * ph;

      for (let d = -3; d <= 1; d++) {
        sctx.strokeStyle = "rgba(130,220,195,0.14)";
        sctx.beginPath(); sctx.moveTo(ix(d), pad.t); sctx.lineTo(ix(d), pad.t + ph); sctx.stroke();
        sctx.fillStyle = "#9bd4c8"; sctx.font = "bold 8.5px 'SF Mono', monospace"; sctx.textAlign = "center";
        sctx.fillText(`10${sup(d)}`, ix(d), pad.t + ph + 12);
      }
      for (let e = -0.8; e <= 0.21; e += 0.25) {
        sctx.strokeStyle = "rgba(130,220,195,0.14)";
        sctx.beginPath(); sctx.moveTo(pad.l, py(e)); sctx.lineTo(pad.l + pw, py(e)); sctx.stroke();
        sctx.fillStyle = "#9bd4c8"; sctx.textAlign = "right";
        sctx.fillText(e.toFixed(1), pad.l - 5, py(e) + 3);
      }
      sctx.strokeStyle = "#52b89a"; sctx.lineWidth = 1.4;
      sctx.beginPath(); sctx.moveTo(pad.l, pad.t); sctx.lineTo(pad.l, pad.t + ph); sctx.lineTo(pad.l + pw, pad.t + ph); sctx.stroke();

      const shift = Math.log10(L.l4Ratio);
      // Fixed 1x Anode line: E = -0.62 + 0.12 * (logI + 2.0)
      sctx.strokeStyle = "#ff7058"; sctx.lineWidth = 2.4;
      sctx.beginPath(); sctx.moveTo(ix(-2.6), py(-0.69)); sctx.lineTo(ix(1.1), py(-0.25)); sctx.stroke();

      // Ghost 1:1 Cathode line (dashed)
      sctx.strokeStyle = "rgba(56,214,255,0.34)"; sctx.lineWidth = 1.6; sctx.setLineDash([4, 4]);
      sctx.beginPath(); sctx.moveTo(ix(-2.4), py(0.10)); sctx.lineTo(ix(0.2), py(-0.72)); sctx.stroke();
      sctx.setLineDash([]);

      // Shifted Cathode line (+log10(Ac/Aa) rightward!)
      sctx.strokeStyle = "#38d6ff"; sctx.lineWidth = 2.5;
      sctx.beginPath(); sctx.moveTo(ix(-2.4 + shift), py(0.10)); sctx.lineTo(ix(Math.min(1.45, 0.2 + shift)), py(-0.72)); sctx.stroke();

      // Compute exact intersection (I_galv, E_galv)
      const intLogI = -0.82 + shift * 0.72;
      const intE = -0.62 + 0.12 * (intLogI + 2.0);
      sctx.fillStyle = "#ffd166";
      sctx.beginPath(); sctx.arc(ix(intLogI), py(intE), 5, 0, Math.PI * 2); sctx.fill();
      sctx.strokeStyle = "#fff"; sctx.lineWidth = 1.5; sctx.stroke();

      sctx.fillStyle = "#ffd166"; sctx.font = "bold 9.5px 'SF Mono', monospace";
      drawRichText(sctx, `EVANS SHIFT: +log_{10}(${L.l4Ratio}) = +${shift.toFixed(2)} DECADES`, pad.l, 14, "left");
      sctx.fillStyle = "#ffd166"; sctx.font = "bold 8.5px 'SF Mono', monospace";
      drawRichText(sctx, "(I_{galv}, E_{galv})", ix(intLogI) + 7, py(intE) + 4, "left");
      sctx.fillStyle = "#9bd4c8"; sctx.textAlign = "center";
      sctx.fillText("Total Current I (mA)", pad.l + pw / 2, sh - 4);

    } else {
      // LAB 5: TRUE TEXTBOOK ASTM G61 CYCLIC POTENTIODYNAMIC POLARIZATION (CPP) LOOP!
      const p = getL5Params();
      const pad = { l: 48, r: 16, t: 22, b: 26 };
      const pw = sw - pad.l - pad.r, ph = sh - pad.t - pad.b;
      const logMin = -7.0, logMax = -1.4;
      const eMin = L.l5Alloy === "aa7075" ? -1.15 : -0.60;
      const eMax = L.l5Alloy === "aa7075" ? 0.15 : 1.30;
      const ix = l => pad.l + ((Math.max(logMin, Math.min(logMax, l)) - logMin) / (logMax - logMin)) * pw;
      const py = e => pad.t + ((eMax - e) / (eMax - eMin)) * ph;

      // Vertical log-decade gridlines & ticks (10^-7 .. 10^-2)
      for (let d = -7; d <= -2; d++) {
        sctx.strokeStyle = d === -3 ? "rgba(255,209,102,0.22)" : "rgba(130,220,195,0.13)";
        sctx.lineWidth = 1;
        sctx.beginPath(); sctx.moveTo(ix(d), pad.t); sctx.lineTo(ix(d), pad.t + ph); sctx.stroke();
        sctx.fillStyle = "#9bd4c8"; sctx.font = "bold 8.5px 'SF Mono', monospace"; sctx.textAlign = "center";
        sctx.fillText(`10${sup(d)}`, ix(d), pad.t + ph + 12);
      }
      // Horizontal E gridlines
      const eStep = L.l5Alloy === "aa7075" ? 0.3 : 0.4;
      for (let e = Math.ceil(eMin / eStep) * eStep; e <= eMax + 0.01; e += eStep) {
        sctx.strokeStyle = "rgba(130,220,195,0.13)";
        sctx.beginPath(); sctx.moveTo(pad.l, py(e)); sctx.lineTo(pad.l + pw, py(e)); sctx.stroke();
        sctx.fillStyle = "#9bd4c8"; sctx.textAlign = "right";
        sctx.fillText(`${e >= 0 ? "+" : ""}${e.toFixed(1)}`, pad.l - 5, py(e) + 3);
      }

      // Clip interior
      sctx.save();
      sctx.beginPath(); sctx.rect(pad.l, pad.t, pw, ph); sctx.clip();

      const eStart = p.eCorr - 0.24;
      const eEndRev = Math.max(eMin + 0.05, p.eCorr - 0.06);
      const N = 64;

      // Dashed horizontal markers for E_pit and E_rp!
      sctx.setLineDash([4, 3]); sctx.lineWidth = 1.2;
      sctx.strokeStyle = "rgba(255, 71, 105, 0.65)";
      sctx.beginPath(); sctx.moveTo(pad.l, py(p.ePit)); sctx.lineTo(pad.l + pw, py(p.ePit)); sctx.stroke();
      if (p.positiveHyst) {
        sctx.strokeStyle = "rgba(255, 209, 102, 0.68)";
        sctx.beginPath(); sctx.moveTo(pad.l, py(p.eRp)); sctx.lineTo(pad.l + pw, py(p.eRp)); sctx.stroke();
      }
      sctx.setLineDash([]);

      // Build full forward & reverse point arrays (for faint preview + hysteresis shading + live animation!)
      const fwdPts = [], revPts = [];
      for (let i = 0; i <= N; i++) {
        const E = eStart + (i / N) * (p.eVertex - eStart);
        fwdPts.push({ E, x: ix(evalL5Forward(E, p)), y: py(E) });
      }
      for (let i = 0; i <= N; i++) {
        const E = p.eVertex - (i / N) * (p.eVertex - eEndRev);
        revPts.push({ E, x: ix(evalL5Reverse(E, p)), y: py(E) });
      }

      // Show faint ghost preview before scanning, or complete scan when pct === 1
      const scanFrac = L.l5ScanPct > 0.005 ? L.l5ScanPct : 1.0;
      const isLive = L.l5Scanning;

      // Shaded Hysteresis Loop polygon (between E_rp and E_vertex once reverse reaches it!)
      if (scanFrac > 0.56) {
        const revEndIdx = Math.min(N, Math.floor(((scanFrac - 0.5) * 2) * N));
        sctx.fillStyle = p.positiveHyst ? "rgba(255, 71, 105, 0.20)" : "rgba(46, 232, 165, 0.18)";
        sctx.beginPath();
        let started = false;
        for (let i = 0; i <= revEndIdx; i++) {
          if (revPts[i].E < p.eRp && p.positiveHyst) break;
          if (!started) { sctx.moveTo(revPts[i].x, revPts[i].y); started = true; }
          else sctx.lineTo(revPts[i].x, revPts[i].y);
        }
        for (let i = N; i >= 0; i--) {
          if (fwdPts[i].E < (p.positiveHyst ? p.eRp : p.eCorr)) break;
          sctx.lineTo(fwdPts[i].x, fwdPts[i].y);
        }
        sctx.closePath(); sctx.fill();
      }

      // Forward Scan Stroke (Cyan #38d6ff)
      const fwdCount = Math.min(N, Math.floor(Math.min(1, scanFrac * 2) * N));
      sctx.strokeStyle = isLive ? "#38d6ff" : "rgba(56, 214, 255, 0.92)";
      sctx.lineWidth = 2.4;
      sctx.beginPath();
      for (let i = 0; i <= fwdCount; i++) {
        if (i === 0) sctx.moveTo(fwdPts[i].x, fwdPts[i].y);
        else sctx.lineTo(fwdPts[i].x, fwdPts[i].y);
      }
      sctx.stroke();

      // Forward upward directional arrow in passive region
      if (fwdCount > Math.floor(N * 0.45)) {
        const ai = Math.floor(N * 0.42);
        const ang = Math.atan2(fwdPts[ai + 1].y - fwdPts[ai].y, fwdPts[ai + 1].x - fwdPts[ai].x);
        drawArrowHead(sctx, fwdPts[ai].x, fwdPts[ai].y, ang, 5, "#38d6ff");
      }

      // Reverse Scan Stroke (Warm Amber/Coral for Positive Hysteresis, Teal for Negative!)
      if (scanFrac > 0.5) {
        const revCount = Math.min(N, Math.floor(((scanFrac - 0.5) * 2) * N));
        const revCol = p.positiveHyst ? "#ff8844" : "#2ee8a5";
        sctx.strokeStyle = revCol;
        sctx.lineWidth = 2.4;
        sctx.beginPath();
        for (let i = 0; i <= revCount; i++) {
          if (i === 0) sctx.moveTo(revPts[i].x, revPts[i].y);
          else sctx.lineTo(revPts[i].x, revPts[i].y);
        }
        sctx.stroke();

        // Reverse downward directional arrow
        if (revCount > Math.floor(N * 0.35)) {
          const ri = Math.floor(N * 0.32);
          const rang = Math.atan2(revPts[ri + 1].y - revPts[ri].y, revPts[ri + 1].x - revPts[ri].x);
          drawArrowHead(sctx, revPts[ri].x, revPts[ri].y, rang, 5, revCol);
        }

        // Glowing live scan pen head
        if (isLive) {
          const head = revPts[revCount];
          sctx.fillStyle = "#ffd166"; sctx.beginPath(); sctx.arc(head.x, head.y, 4.2, 0, Math.PI * 2); sctx.fill();
        }
      } else if (isLive) {
        const head = fwdPts[fwdCount];
        sctx.fillStyle = "#ffd166"; sctx.beginPath(); sctx.arc(head.x, head.y, 4.2, 0, Math.PI * 2); sctx.fill();
      }

      // Crisp Subscripted Plot Annotations (E_pit, E_rp, E_corr)
      sctx.font = "bold 8.8px 'SF Mono', monospace";
      sctx.fillStyle = "#ff859d";
      drawRichText(sctx, `E_{pit} ${p.ePit >= 0 ? "+" : ""}${p.ePit.toFixed(2)}V`, pad.l + pw - 4, py(p.ePit) - 3, "right");
      if (p.positiveHyst) {
        sctx.fillStyle = "#ffd166";
        drawRichText(sctx, `E_{rp} ${p.eRp >= 0 ? "+" : ""}${p.eRp.toFixed(2)}V`, pad.l + pw - 4, py(p.eRp) + 10, "right");
      }
      sctx.fillStyle = "#9bd4c8";
      drawRichText(sctx, "E_{corr}", ix(p.iPassLog - 0.8) - 4, py(p.eCorr) + 3, "right");

      sctx.restore();

      // Outer L-Axes
      sctx.strokeStyle = "#52b89a"; sctx.lineWidth = 1.4;
      sctx.beginPath(); sctx.moveTo(pad.l, pad.t); sctx.lineTo(pad.l, pad.t + ph); sctx.lineTo(pad.l + pw, pad.t + ph); sctx.stroke();

      // Title + legend
      sctx.fillStyle = "#ffd166"; sctx.font = "bold 9px 'SF Mono', monospace";
      drawRichText(sctx, `ASTM G61 CPP · ${p.positiveHyst ? "CW +HYSTERESIS (PITTING)" : "CCW −HYSTERESIS (IMMUNE)"}`, pad.l, 14, "left");
      sctx.fillStyle = "#9bd4c8"; sctx.font = "bold 8.2px 'SF Mono', monospace"; sctx.textAlign = "center";
      sctx.fillText("Current Density |i| (A/cm²)", pad.l + pw / 2, sh - 3);
    }
  }

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    L.time += dt;
    if (L.l1SettleT < 1) L.l1SettleT = Math.min(1, L.l1SettleT + dt * 1.15);
    if (L.l1SplashT > 0) L.l1SplashT = Math.max(0, L.l1SplashT - dt * 1.5);
    if (L.l2EtchAnim > 0) L.l2EtchAnim = Math.max(0, L.l2EtchAnim - dt * 1.2);
    if (L.l3Sweeping) {
      L.l3SweepPct = Math.min(1, L.l3SweepPct + dt * 0.24);
      if (L.l3SweepPct >= 1) L.l3Sweeping = false;
    }
    if (L.l5Scanning) {
      L.l5ScanPct = Math.min(1, L.l5ScanPct + dt * 0.26);
      if (L.l5ScanPct >= 1) L.l5Scanning = false;
    }
    drawMainCanvas();
    drawScope();
    requestAnimationFrame(loop);
  }
  renderWorkBay();
  requestAnimationFrame(loop);
})();
