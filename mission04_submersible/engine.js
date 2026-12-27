// =============================================================================
// CORROSION OPS // MISSION 04: RV NERNST — Quantitative Electrochemistry Engine
// 3-Stage Loop: 1) Diagnose (Reactions) -> 2) Engineer Protection -> 3) Live Dive
// =============================================================================

(function () {
  const subCv   = document.getElementById("sub-cv");
  const sctx    = subCv.getContext("2d");
  const scopeCv = document.getElementById("scope-cv");
  const pctx    = scopeCv.getContext("2d");
  const waveCv  = document.getElementById("wave-cv");
  const wctx    = waveCv.getContext("2d");

  const W = subCv.width, H = subCv.height;
  const fx = CorrFX.create();
  window.toggleTime = () => fx.toggleTime("btn-time");
  window.addEventListener("keydown", e => {
    if (window.__CORR_MODAL_OPEN__ || (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))) return;
    if (e.key.toLowerCase() === "t") fx.toggleTime("btn-time");
  });
  const SCE_SHIFT = -0.241; // E(SCE) = E(SHE) - 0.241

  // Load painterly underwater trench art
  const bgImg = new Image();
  let bgReady = false;
  bgImg.onload = () => { bgReady = true; };
  bgImg.src = "../assets/deep_sea_bg.jpg";

  // ===========================================================================
  // UNIFIED ELECTROCHEMICAL STATE
  // ===========================================================================
  const M = {
    started: false,
    stage: 1,            // 1=Diagnose, 2=Engineer, 3=Live Stress Test
    selectedZone: "port",// 'port' | 'bow' | 'stern'
    scopeMode: "evans",  // 'evans' | 'cpp' | 'lpr'
    refScale: "SCE",     // 'SCE' | 'SHE'
    time: 0,
    budgetCap: 14000,

    // Environmental parameters (escalate dynamically during Stage 3 Stress Test!)
    depthM: 30,
    clPpm: 19000,
    tempC: 18,
    o2Factor: 1.0,
    strayShiftV: 0.0,
    stressTime: 0,
    stressDuration: 45,
    stressActive: false,
    stressEnded: false,

    // Stage 1 Diagnosis verification
    diagAnode: null,
    diagCathode: null,
    diagVerified: false,

    // Zone A: PORT INTAKE (Galvanic Couple — Bronze Flange + Steel Fasteners)
    port: {
      hp: 100,
      areaRatio: 10,     // Bronze : Steel area ratio (10:1 default!)
      rivetAlloy: "steel", // 'steel' | 'ss316' | 'copper'
      ptfe: false,
      coating: "none",   // 'none' | 'cathode' | 'anode'
      znAnode: false,
      znLife: 100
    },

    // Zone B: BOW WELD (304 SS -> 316L / Alloy 625 Pitting & CPP)
    bow: {
      hp: 100,
      alloy: "ss304",    // 'ss304' | 'ss316' | 'a625'
      cppSwept: false,
      cppProg: 0,
      hystGuess: null,   // 'pos' | 'neg' — CPP Hysteresis Detective!
      hystSolved: false,
      deaerated: false,
      znAnode: false,
      znLife: 100
    },

    // Zone C: STERN TANK (Active-Passive Potentiostat Tightrope!)
    stern: {
      hp: 100,
      potV: -0.14,       // Starts dangerously in Active Nose! (V vs SHE)
      moUpgrade: false,
      state: "active"    // 'h2' | 'active' | 'passive' | 'pitting'
    },

    // Visual particle systems
    snow: [],
    bubbles: [],
    sparks: [],
    rustPlumes: []
  };

  for (let i = 0; i < 55; i++) {
    M.snow.push({
      x: Math.random() * W, y: Math.random() * H,
      r: 0.8 + Math.random() * 1.8, vx: -10 - Math.random() * 16, a: 0.15 + Math.random() * 0.4
    });
  }

  // ===========================================================================
  // QUANTITATIVE ELECTROCHEMISTRY SOLVERS (FARADAY, EVANS, CPP, STERN-GEARY)
  // ===========================================================================
  function computePort() {
    // Uncoupled E_corr (V vs SHE)
    const E_cu = +0.20, E_fe = -0.42, E_zn = -0.76;
    const baseRateFe = 0.16 * M.o2Factor * (1 + (M.tempC - 18) * 0.02); // mm/yr uncoupled steel
    const pinholeTrap = (!M.port.ptfe && !M.port.znAnode && M.port.rivetAlloy === "steel" && M.port.coating === "anode");

    let eSHE = E_fe, cr = baseRateFe, galvOn = false, iCorr = 1.4e-5;

    if (M.port.rivetAlloy === "copper") {
      eSHE = E_cu; cr = 0.03 * M.o2Factor; iCorr = 2.5e-6;
    } else if (M.port.rivetAlloy === "ss316") {
      eSHE = +0.08; cr = 0.025; iCorr = 2.1e-6;
    } else if (M.port.znAnode && M.port.znLife > 0) {
      eSHE = -0.66; cr = 0.01; iCorr = 8e-7; // Cathodically protected by Zn!
    } else if (M.port.ptfe) {
      eSHE = E_fe; cr = baseRateFe; iCorr = 1.4e-5; // Uncoupled!
    } else {
      // Coupled Steel + Bronze!
      galvOn = true;
      const effRatio = M.port.coating === "cathode" ? 0.25 : M.port.coating === "anode" ? M.port.areaRatio * 22 : M.port.areaRatio;
      eSHE = E_fe + Math.min(0.45, 0.06 * Math.log10(1 + effRatio));
      cr = baseRateFe * (1 + effRatio);
      iCorr = cr / 11600; // Faraday: 1 A/cm² Fe ≈ 11,600 mm/yr
    }

    // Stern-Geary LPR: B ≈ 0.026 V -> R_p = B / i_corr (Ohm·cm²)
    const rp = 0.026 / Math.max(1e-8, iCorr);
    const ok = cr < 0.22;
    return { eSHE, cr, iCorr, rp, galvOn, pinholeTrap, ok };
  }

  function computeBow() {
    // E_pit drops logarithmically with [Cl-] and linearly with Temperature!
    const clShift = 0.14 * Math.log10(M.clPpm / 19000);
    const tShift  = 0.0055 * (M.tempC - 18);
    const basePit = M.bow.alloy === "a625" ? 0.88 : M.bow.alloy === "ss316" ? 0.56 : 0.24;
    const ePit = basePit - clShift - tShift;
    const eRep = M.bow.alloy === "a625" ? ePit - 0.03 : ePit - 0.30; // Negative vs Positive hysteresis!
    let eCorr = (M.bow.deaerated ? -0.10 : +0.16) + M.strayShiftV * 0.4;
    if (M.bow.znAnode && M.bow.znLife > 0) eCorr = -0.62;

    const pitting = (eCorr > ePit) || (M.bow.alloy !== "a625" && eCorr > eRep && ePit - eCorr < 0.05);
    const severity = pitting ? Math.max(0.25, (eCorr - ePit + 0.12) * 3.2) : 0;
    const cr = pitting ? 0.65 + severity * 1.8 : 0.015;
    const iCorr = cr / 10500;
    const rp = 0.026 / Math.max(1e-8, iCorr);
    return { eSHE: eCorr, ePit, eRep, pitting, severity, cr, iCorr, rp, ok: !pitting, negHyst: M.bow.alloy === "a625" };
  }

  function computeStern() {
    const clShift = 0.12 * Math.log10(M.clPpm / 19000);
    const tShift  = 0.004 * (M.tempC - 18);
    const eH2   = -0.45;
    const ePass = +0.04;
    const ePit  = (M.stern.moUpgrade ? 0.72 : 0.50) - clShift - tShift;
    const E     = M.stern.potV + M.strayShiftV;

    let state = "passive", cr = 0.02, iCorr = 2e-6, h2 = false, pitting = false;
    if (E < eH2) {
      state = "h2"; h2 = true; cr = 0.08; iCorr = 4e-4; // H2 evolution / blistering!
    } else if (E < ePass) {
      state = "active"; cr = 0.85 + Math.abs(E - (-0.15)) * 1.4; iCorr = cr / 11000;
    } else if (E > ePit) {
      state = "pitting"; pitting = true; cr = 1.4 + (E - ePit) * 5.0; iCorr = cr / 10500;
    }
    const rp = 0.026 / Math.max(1e-8, iCorr);
    M.stern.state = state;
    return { eSHE: E, eH2, ePass, ePit, state, cr, iCorr, rp, h2, pitting, ok: state === "passive" };
  }

  function totalCost() {
    let c = 0;
    if (M.port.rivetAlloy === "ss316") c += 2800;
    if (M.port.rivetAlloy === "copper") c += 1900;
    if (M.port.ptfe) c += 2400;
    if (M.port.coating === "cathode") c += 1500;
    if (M.port.coating === "anode") c += 600;
    if (M.port.znAnode) c += 1400;

    if (M.bow.alloy === "ss316") c += 3400;
    if (M.bow.alloy === "a625") c += 7200;
    if (M.bow.deaerated) c += 1800;
    if (M.bow.znAnode) c += 1400;

    if (M.stern.moUpgrade) c += 3200;
    return c;
  }

  // ===========================================================================
  // SHIP COMPUTER COMMS & VOICE
  // ===========================================================================
  function computerSay(htmlMsg, clipId = null) {
    document.getElementById("comms-msg").innerHTML = htmlMsg;
    const isMentor = clipId && CorrAudio.isMentorClip(clipId);
    const bay = document.getElementById("comms-bay");
    const spk = document.getElementById("comms-speaker");
    const st = document.getElementById("comms-state");
    if (bay && spk && st) {
      bay.classList.toggle("mentor-active", Boolean(isMentor));
      spk.textContent = isMentor ? "ANTHONY // LEAD ENGINEER" : "CORR-COMP // SHIP COMPUTER";
      st.textContent = isMentor ? "MENTOR INTERCOM" : "LAB VOICE";
      st.style.color = isMentor ? "var(--gold)" : "var(--teal)";
    }
    if (clipId) CorrAudio.speak(clipId);
  }

  window.beginMission = function () {
    CorrAudio.init();
    CorrAudio.sfxLCARS(true);
    M.started = true;
    document.getElementById("ov-start").classList.add("hidden");
    renderWorkBay();
    computerSay(
      `<b>Stage 1 — Electrochemical Diagnosis:</b> Inspect the Port Intake (Bronze flange + Carbon Steel bolts). Identify the active anodic and cathodic half-reactions to unlock the protection toolkit.`,
      "m04_01_intro"
    );
  };

  window.toggleAudio = function () {
    const next = !CorrAudio.isEnabled();
    CorrAudio.setEnabled(next);
    const b = document.getElementById("btn-audio");
    b.textContent = next ? "AUDIO: ON" : "AUDIO: OFF";
    b.classList.toggle("off", !next);
  };
  window.toggleVoice = function () {
    const next = !CorrAudio.isVoiceOn();
    CorrAudio.setVoice(next);
    const b = document.getElementById("btn-voice");
    b.textContent = next ? "VOICE: ON" : "VOICE: OFF";
    b.classList.toggle("off", !next);
  };
  window.toggleRef = function () {
    M.refScale = M.refScale === "SCE" ? "SHE" : "SCE";
    document.getElementById("hud-ref").textContent = M.refScale;
    CorrAudio.sfxView();
  };

  window.selectZone = function (z) {
    M.selectedZone = z;
    CorrAudio.sfxZone();
    ["port", "bow", "stern"].forEach(k => document.getElementById("zt-" + k).classList.toggle("active", k === z));
    document.getElementById("scope-zone-tag").textContent =
      z === "port" ? "PORT INTAKE" : z === "bow" ? "BOW WELD" : "STERN TANK";
    if (z === "bow" || z === "stern") setScope("cpp", true);
    else setScope("evans", true);
    renderWorkBay();
  };

  window.setScope = function (m, silent = false) {
    M.scopeMode = m;
    if (!silent) CorrAudio.sfxView();
    ["evans", "cpp", "lpr"].forEach(k => document.getElementById("st-" + k).classList.toggle("active", k === m));
  };

  // ===========================================================================
  // STAGE 1: HALF-REACTION DIAGNOSIS
  // ===========================================================================
  window.pickRxn = function (side, id) {
    if (M.diagVerified) return;
    CorrAudio.sfxPick();
    if (side === "an") M.diagAnode = id; else M.diagCathode = id;
    renderWorkBay();
  };

  window.verifyDiagnosis = function () {
    if (M.diagAnode === "fe" && M.diagCathode === "orr") {
      M.diagVerified = true;
      M.stage = 2;
      CorrAudio.sfxLockChime();
      document.getElementById("step-1").className = "st-chip done";
      document.getElementById("step-2").className = "st-chip active";
      computerSay(
        `<b>Diagnosis Confirmed!</b> Steel bolts oxidize (<b>Fe → Fe²⁺ + 2e⁻</b>) while O₂ reduces on the large bronze flange (<b>O₂ + 2H₂O + 4e⁻ → 4OH⁻</b>). Protection toolkit unlocked! Stabilize all 3 zones under <b>$14k</b>, then launch the Dive Stress Test.`,
        "m04_02_unlocked"
      );
      renderWorkBay();
    } else {
      CorrAudio.sfxLCARS(false);
      if (window.CorrCurriculum) CorrCurriculum.recordMisconception("anode_cathode_swap", "m04", "Port intake reaction pair");
      computerSay(
        `<b>Anthony (Mentor):</b> Hold on—check the galvanic series! The <i>more active</i> metal (Steel) oxidizes at the anode, while neutral aerated seawater drives <b>Oxygen Reduction (ORR)</b> on the bronze cathode.`,
        "m04_03_mismatch"
      );
    }
  };

  // ===========================================================================
  // STAGE 2 & 3: LIVE ENGINEERING TOOLKIT HANDLERS
  // ===========================================================================
  window.setPort = function (prop, val) {
    M.port[prop] = val;
    CorrAudio.sfxInstall(prop === "ptfe" ? "ptfe" : "metal");
    if (prop === "znAnode" && val) M.port.znLife = 100;
    const res = computePort();
    if (res.pinholeTrap) {
      CorrAudio.sfxPinhole();
      if (window.CorrCurriculum) CorrCurriculum.recordMisconception("coating_pinhole_trap", "m04", "Painted anode only");
      computerSay(
        `<b>Anthony (Mentor) — COATING PINHOLE TRAP!</b> Painting only the anodic steel bolts concentrates all cathodic current from the bare bronze onto one tiny scratch! Corrosion rate surged to <b>${res.cr.toFixed(1)} mm/yr</b> — coat the cathode or break the couple!`,
        "m04_04_pinhole"
      );
    } else if (res.ok) {
      CorrAudio.sfxLockChime();
      computerSay(
        `<b>Port Intake Stabilized!</b> Corrosion rate dropped to <b>${res.cr.toFixed(2)} mm/yr</b>. Check the Evans diagram—now inspect the <b>Bow Weld</b> and <b>Stern Tank</b>.`,
        "m04_05_port_ok"
      );
    }
    renderWorkBay();
  };

  window.setBow = function (prop, val) {
    M.bow[prop] = val;
    CorrAudio.sfxInstall("metal");
    if (prop === "znAnode" && val) M.bow.znLife = 100;
    const res = computeBow();
    if (res.ok) {
      CorrAudio.sfxLockChime();
      computerSay(
        `<b>Bow Weld Protected!</b> E<sub>pit</sub> is now <b>+${res.ePit.toFixed(2)} V SHE</b> (safely above E<sub>corr</sub>). Click <b>Run CPP Scan</b> to verify hysteresis!`,
        "m04_06_bow_ok"
      );
    }
    renderWorkBay();
  };

  window.runBowCPP = function () {
    M.bow.cppSwept = false;
    M.bow.cppProg = 0.01;
    M.bow.hystGuess = null;
    M.bow.hystSolved = false;
    setScope("cpp", true);
    CorrAudio.sfxScan();
    renderWorkBay();
  };

  window.checkHysteresis = function (guess) {
    const res = computeBow();
    M.bow.hystGuess = guess;
    const isNeg = res.negHyst;
    const right = (guess === "neg" && isNeg) || (guess === "pos" && !isNeg);
    if (right) {
      M.bow.hystSolved = true;
      CorrAudio.sfxLockChime();
      computerSay(isNeg
        ? `<b>CPP Hysteresis Verified (NEGATIVE)!</b> Alloy 625's reverse scan stays to the <i>left</i> of the forward curve — pits immediately repassivate!`
        : `<b>CPP Hysteresis Verified (POSITIVE)!</b> The reverse scan loops to the <i>right</i> (higher current) — once pits nucleate above E<sub>pit</sub>, they keep growing down to E<sub>rp</sub>!`);
    } else {
      CorrAudio.sfxDeny();
      computerSay(`<b>Look closely at the dashed reverse scan on the CPP plot:</b> Does the return curve loop to the <i>right</i> (higher current = Positive Hysteresis, pits stay active) or stay <i>left</i> (lower current = Negative Hysteresis, self-healing)?`);
    }
    renderWorkBay();
  };

  window.nudgeStern = function (delta) {
    setSternPot(Math.max(-0.65, Math.min(0.80, M.stern.potV + delta)));
    renderWorkBay();
  };

  window.setSternPot = function (val) {
    M.stern.potV = parseFloat(val);
    CorrAudio.sfxKnob((M.stern.potV + 0.65) / 1.45);
    const lbl = document.getElementById("lbl-pot-v");
    if (lbl) {
      const disp = M.stern.potV + (M.refScale === "SCE" ? SCE_SHIFT : 0);
      lbl.textContent = `${disp >= 0 ? "+" : ""}${disp.toFixed(2)} V (${M.refScale})`;
    }
  };

  window.toggleSternMo = function () {
    M.stern.moUpgrade = !M.stern.moUpgrade;
    CorrAudio.sfxInstall("metal");
    renderWorkBay();
  };

  window.launchStressTest = function () {
    const cost = totalCost();
    if (cost > M.budgetCap) {
      CorrAudio.sfxLCARS(false);
      if (window.CorrCurriculum) CorrCurriculum.recordMisconception("over_budget", "m04", `Cost $${cost}`);
      computerSay(`<b>Anthony (Mentor) — Over Budget ($${cost.toLocaleString()} / $14,000)!</b> Combine lower-cost engineering levers instead of overbuilding every zone.`, "m04_07_overbudget");
      return;
    }
    M.stage = 3;
    M.stressActive = true;
    M.stressEnded = false;
    M.stressTime = 0;
    M.port.hp = 100; M.bow.hp = 100; M.stern.hp = 100;
    document.getElementById("step-2").className = "st-chip done";
    document.getElementById("step-3").className = "st-chip active";
    document.getElementById("stress-hud").classList.add("show");
    selectZone("stern");
    CorrAudio.sfxDiveStart();
    computerSay(
      `<b>DIVE STRESS TEST ACTIVE!</b> Descending to 420m! Watch <b>E<sub>pit</sub> drop</b> on the polarization plot as Cl⁻ and temperature surge—adjust your <b>Stern Potentiostat (Q/E or slider)</b> to stay inside the shrinking Passive Window!`,
      "m04_08_dive_start"
    );
    renderWorkBay();
  };

  // Render Center Engineering Toolkit Bay dynamically
  function renderWorkBay() {
    const bay = document.getElementById("work-bay");
    const cost = totalCost();
    const hudC = document.getElementById("hud-cost");
    hudC.textContent = `$${cost.toLocaleString()} / $14k`;
    hudC.style.color = cost > M.budgetCap ? "var(--danger)" : "var(--teal)";

    if (M.stage === 1) {
      bay.innerHTML = `
        <div class="bay-hdr">
          <span>STAGE 1 // IDENTIFY ACTIVE HALF-REACTIONS (PORT INTAKE: BRONZE + STEEL IN pH 7 SEAWATER)</span>
          <span style="color:var(--amber);">CHAPTER 1–2</span>
        </div>
        <div style="font-size:11px;color:var(--muted);">Select the <b>Anodic (Oxidation)</b> reaction on the steel bolts and the <b>Cathodic (Reduction)</b> reaction on the bronze flange:</div>
        <div class="rxn-grid">
          <div>
            <div style="font-family:var(--mono);font-size:9.8px;color:var(--orange);margin-bottom:4px;font-weight:800;">ANODIC HALF-REACTION (OXIDATION)</div>
            <div style="display:flex;flex-direction:column;gap:5px;">
              <button class="rxn-btn ${M.diagAnode === "fe" ? "picked" : ""}" onclick="pickRxn('an','fe')">Fe → Fe²⁺ + 2e⁻  (Steel dissolves)</button>
              <button class="rxn-btn ${M.diagAnode === "cu" ? "picked" : ""}" onclick="pickRxn('an','cu')">Cu → Cu²⁺ + 2e⁻  (Bronze dissolves)</button>
              <button class="rxn-btn ${M.diagAnode === "h2" ? "picked" : ""}" onclick="pickRxn('an','h2')">2H⁺ + 2e⁻ → H₂  (Hydrogen gas)</button>
            </div>
          </div>
          <div>
            <div style="font-family:var(--mono);font-size:9.8px;color:var(--blue);margin-bottom:4px;font-weight:800;">CATHODIC HALF-REACTION (REDUCTION)</div>
            <div style="display:flex;flex-direction:column;gap:5px;">
              <button class="rxn-btn ${M.diagCathode === "orr" ? "picked" : ""}" onclick="pickRxn('ca','orr')">O₂ + 2H₂O + 4e⁻ → 4OH⁻  (Aerated ORR)</button>
              <button class="rxn-btn ${M.diagCathode === "o2g" ? "picked" : ""}" onclick="pickRxn('ca','o2g')">2H₂O → O₂ + 4H⁺ + 4e⁻  (O₂ Evolution)</button>
              <button class="rxn-btn ${M.diagCathode === "cl" ? "picked" : ""}" onclick="pickRxn('ca','cl')">2Cl⁻ → Cl₂ + 2e⁻  (Chlorine gas)</button>
            </div>
          </div>
        </div>
        <div class="action-row">
          <span style="font-family:var(--mono);font-size:10.5px;color:var(--muted);">Watch the live Evans diagram on the right!</span>
          <button class="cta-btn amber" onclick="verifyDiagnosis()">VERIFY REACTIONS &amp; UNLOCK TOOLKIT →</button>
        </div>`;
      return;
    }

    const pRes = computePort(), bRes = computeBow(), sRes = computeStern();
    const allOk = pRes.ok && bRes.ok && sRes.ok;

    let body = "";
    if (M.selectedZone === "port") {
      body = `
        <div class="bay-hdr">
          <span>PORT INTAKE // GALVANIC COUPLE (BRONZE FLANGE + FASTENERS)</span>
          <span style="color:${pRes.ok ? "var(--teal)" : "var(--orange)"}">${pRes.ok ? "PROTECTED ✓" : "ACTIVE GALVANIC!"}</span>
        </div>
        <div class="levers-grid">
          <div class="lever-card">
            <div class="lever-top">Fastener Alloy<span>${M.port.rivetAlloy.toUpperCase()}</span></div>
            <div class="btn-row">
              <button class="t-btn ${M.port.rivetAlloy==="steel"?"on":""}" onclick="setPort('rivetAlloy','steel')">Steel ($0)</button>
              <button class="t-btn ${M.port.rivetAlloy==="copper"?"on":""}" onclick="setPort('rivetAlloy','copper')">Bronze ($1.9k)</button>
              <button class="t-btn ${M.port.rivetAlloy==="ss316"?"on":""}" onclick="setPort('rivetAlloy','ss316')">316L ($2.8k)</button>
            </div>
          </div>
          <div class="lever-card">
            <div class="lever-top">Circuit &amp; Sacrificial CP<span>${M.port.ptfe ? "ISOLATED" : M.port.znAnode ? "Zn CP" : "COUPLED"}</span></div>
            <div class="btn-row">
              <button class="t-btn ${M.port.ptfe?"on":""}" onclick="setPort('ptfe', ${!M.port.ptfe})">PTFE Sleeve ($2.4k)</button>
              <button class="t-btn ${M.port.znAnode?"on":""}" onclick="setPort('znAnode', ${!M.port.znAnode})">Zn Anode ($1.4k)</button>
            </div>
          </div>
          <div class="lever-card" style="grid-column:span 2;">
            <div class="lever-top">Marine Epoxy Coating (1.5% Holiday Defect)<span>${M.port.coating.toUpperCase()}</span></div>
            <div class="btn-row">
              <button class="t-btn ${M.port.coating==="none"?"on":""}" onclick="setPort('coating','none')">None ($0)</button>
              <button class="t-btn ${M.port.coating==="cathode"?"on":""}" onclick="setPort('coating','cathode')">Coat Bronze Cathode ($1.5k)</button>
              <button class="t-btn ${M.port.coating==="anode"?(pRes.pinholeTrap?"trap":"on"):""}" onclick="setPort('coating','anode')">Coat Steel Anode Only ($600)</button>
            </div>
          </div>
        </div>`;
    } else if (M.selectedZone === "bow") {
      body = `
        <div class="bay-hdr">
          <span>BOW WELD // LOCALIZED CHLORIDE PITTING &amp; CPP HYSTERESIS</span>
          <span style="color:${bRes.ok ? "var(--teal)" : "var(--danger)"}">${bRes.ok ? "E<sub>corr</sub> < E<sub>pit</sub> ✓" : "PITTING RISK!"}</span>
        </div>
        <div class="levers-grid">
          <div class="lever-card">
            <div class="lever-top">Weld Alloy (PREN / E<sub>pit</sub>)<span>E<sub>pit</sub> ${bRes.ePit.toFixed(2)}V</span></div>
            <div class="btn-row">
              <button class="t-btn ${M.bow.alloy==="ss304"?"on":""}" onclick="setBow('alloy','ss304')">304 SS ($0)</button>
              <button class="t-btn ${M.bow.alloy==="ss316"?"on":""}" onclick="setBow('alloy','ss316')">316L ($3.4k)</button>
              <button class="t-btn ${M.bow.alloy==="a625"?"on":""}" onclick="setBow('alloy','a625')">Alloy 625 ($7.2k)</button>
            </div>
          </div>
          <div class="lever-card">
            <div class="lever-top">Environment &amp; CP<span>${M.bow.znAnode ? "Zn CP" : M.bow.deaerated ? "Low O₂" : "Aerated"}</span></div>
            <div class="btn-row">
              <button class="t-btn ${M.bow.deaerated?"on":""}" onclick="setBow('deaerated', ${!M.bow.deaerated})">Deaerate ($1.8k)</button>
              <button class="t-btn ${M.bow.znAnode?"on":""}" onclick="setBow('znAnode', ${!M.bow.znAnode})">Zn Anode ($1.4k)</button>
              <button class="t-btn" style="border-color:var(--teal);color:var(--teal);" onclick="runBowCPP()">▶ CPP Scan</button>
            </div>
          </div>
          ${M.bow.cppProg > 0.2 ? `
          <div class="lever-card" style="grid-column:span 2;border-left-color:${M.bow.hystSolved ? 'var(--teal)' : 'var(--lilac)'};">
            <div class="lever-top">CPP Hysteresis Detective — Identify the Reverse Scan Loop!<span>${M.bow.hystSolved ? 'VERIFIED ✓' : 'READ PLOT →'}</span></div>
            <div class="btn-row">
              <button class="t-btn ${M.bow.hystGuess==='pos'?(M.bow.hystSolved?'on':'trap'):''}" onclick="checkHysteresis('pos')">Positive Hysteresis (Loops Right · Pits Persist to E<sub>rp</sub>)</button>
              <button class="t-btn ${M.bow.hystGuess==='neg'?(M.bow.hystSolved?'on':'trap'):''}" onclick="checkHysteresis('neg')">Negative Hysteresis (Loops Left · Self-Repassivates)</button>
            </div>
          </div>` : ''}
        </div>`;
    } else {
      const disp = M.stern.potV + (M.refScale === "SCE" ? SCE_SHIFT : 0);
      body = `
        <div class="bay-hdr">
          <span>STERN TANK // ACTIVE-PASSIVE CORRIDOR (KEYS Q/E OR A/D)</span>
          <span style="color:${sRes.ok ? "var(--teal)" : "var(--danger)"}">${sRes.state.toUpperCase()}</span>
        </div>
        <div class="levers-grid">
          <div class="lever-card" style="grid-column:span 2;">
            <div class="lever-top">
              <span>Applied Protection Potential (Fly inside green E<sub>pass</sub> → E<sub>pit</sub> corridor!)</span>
              <span id="lbl-pot-v" style="color:var(--amber);">${disp >= 0 ? "+" : ""}${disp.toFixed(2)} V (${M.refScale})</span>
            </div>
            <div style="display:flex;align-items:center;gap:6px;">
              <button class="t-btn" style="flex:0 0 auto;padding:5px 10px;" onclick="nudgeStern(-0.06)">◀ −60 mV</button>
              <input style="flex:1;" type="range" min="-0.65" max="0.80" step="0.02" value="${M.stern.potV}" oninput="setSternPot(this.value)" />
              <button class="t-btn" style="flex:0 0 auto;padding:5px 10px;" onclick="nudgeStern(+0.06)">+60 mV ▶</button>
            </div>
            <div class="btn-row" style="margin-top:2px;">
              <button class="t-btn ${M.stern.moUpgrade ? "on" : ""}" onclick="toggleSternMo()">Add 2.5% Mo Alloy Upgrade (+0.22V Passive Window · $3.2k)</button>
            </div>
          </div>
        </div>`;
    }

    const footer = M.stage === 2
      ? `<div class="action-row">
           <span style="font-family:var(--mono);font-size:10.5px;color:${allOk ? "var(--teal)" : "var(--muted)"}">
             ${allOk ? "ALL 3 ZONES STABILIZED — READY FOR 420m DIVE!" : "Stabilize Port, Bow & Stern (click tabs left or hull)"}
           </span>
           <button class="cta-btn ${allOk ? "amber" : ""}" onclick="launchStressTest()">▶ LAUNCH 420m DIVE STRESS TEST</button>
         </div>`
      : `<div class="action-row">
           <span style="font-family:var(--mono);font-size:10.5px;color:var(--amber);">STRESS TEST LIVE — Use [Q/E] or click zones to adapt to 420m brine &amp; stray current!</span>
         </div>`;

    bay.innerHTML = body + footer;
  }

  // Click directly on submarine hull zones!
  subCv.addEventListener("mousedown", e => {
    if (!M.started) return;
    const r = subCv.getBoundingClientRect();
    const mx = (e.clientX - r.left) * (W / r.width);
    const my = (e.clientY - r.top) * (H / r.height);
    const c = subCenter();
    const hits = [
      { id: "port",  x: c.x + 60,  y: c.y - 36 },
      { id: "bow",   x: c.x + 255, y: c.y - 4 },
      { id: "stern", x: c.x - 195, y: c.y + 4 }
    ];
    for (const h of hits) {
      if (Math.hypot(mx - h.x, my - h.y) <= 58) { selectZone(h.id); return; }
    }
  });

  window.addEventListener("keydown", e => {
    if (!M.started || M.stage < 2 || window.__CORR_MODAL_OPEN__ || (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))) return;
    const k = e.key.toLowerCase();
    if (k === "q" || k === "a" || e.key === "ArrowLeft")  { setSternPot(Math.max(-0.65, M.stern.potV - 0.04)); renderWorkBay(); }
    if (k === "e" || k === "d" || e.key === "ArrowRight") { setSternPot(Math.min(0.80, M.stern.potV + 0.04)); renderWorkBay(); }
  });

  // ===========================================================================
  // LIVE SIMULATION UPDATE + AUDIO PHYSICS COUPLING
  // ===========================================================================
  function subCenter() {
    return { x: W * 0.50, y: H * 0.52 + Math.sin(M.time * 1.4) * 7 };
  }

  function update(dt) {
    M.time += dt;
    M.snow.forEach(s => { s.x += s.vx * dt; if (s.x < -8) s.x = W + 8; });

    if (M.bow.cppProg > 0 && !M.bow.cppSwept) {
      M.bow.cppProg += dt * 0.45;
      if (M.bow.cppProg >= 1) { M.bow.cppProg = 1; M.bow.cppSwept = true; }
    }

    const pRes = computePort(), bRes = computeBow(), sRes = computeStern();

    // Update zone tab status colors
    document.getElementById("zt-port").classList.toggle("ok", pRes.ok);
    document.getElementById("zt-bow").classList.toggle("ok", bRes.ok);
    document.getElementById("zt-stern").classList.toggle("ok", sRes.ok);

    // Update top-left audio/physics status LEDs
    document.getElementById("led-galv").style.background = pRes.galvOn ? "#ff4564" : "#38e8b0";
    document.getElementById("led-pit").style.background  = (bRes.pitting || sRes.pitting) ? "#ff4564" : "#38e8b0";
    document.getElementById("led-h2").style.background   = sRes.h2 ? "#f5b942" : "#38e8b0";
    document.getElementById("led-lock").style.background = (pRes.ok && bRes.ok && sRes.ok) ? "#38e8b0" : "#475569";

    // Update Stage 3 Live Deep-Sea Stress Test!
    if (M.stressActive && !M.stressEnded) {
      M.stressTime += dt;
      const frac = Math.min(1, M.stressTime / M.stressDuration);
      M.depthM = Math.round(30 + frac * 390);
      M.clPpm  = Math.round(19000 + frac * 28000); // Surges to 47,000 ppm hot brine!
      M.tempC  = Math.round(18 + frac * 44);       // Surges to 62 °C!
      M.strayShiftV = Math.sin(M.stressTime * 0.65) * (0.08 + frac * 0.14); // Stray current drift!

      // Apply real Faraday wall thinning during dive
      if (!pRes.ok) M.port.hp  = Math.max(0, M.port.hp  - Math.min(9.5, pRes.cr * 1.4) * dt);
      if (!bRes.ok) M.bow.hp   = Math.max(0, M.bow.hp   - Math.min(9.5, bRes.cr * 2.2) * dt);
      if (!sRes.ok) M.stern.hp = Math.max(0, M.stern.hp - Math.min(9.5, (sRes.h2 ? 4.5 : sRes.cr * 2.1)) * dt);

      if (M.port.znAnode) M.port.znLife = Math.max(0, M.port.znLife - dt * 1.8);
      if (M.bow.znAnode)  M.bow.znLife  = Math.max(0, M.bow.znLife  - dt * 1.8);

      const minHp = Math.min(M.port.hp, M.bow.hp, M.stern.hp);
      document.getElementById("sh-depth").textContent =
        `DEPTH: ${M.depthM}m (${frac < 0.35 ? "SHALLOWS" : frac < 0.7 ? "BRINE TRENCH" : "HYDROTHERMAL VENT"})`;
      document.getElementById("sh-env").textContent = `Cl⁻: ${M.clPpm.toLocaleString()} ppm · T: ${M.tempC}°C`;
      document.getElementById("sh-hull").textContent = `MIN HULL INTEGRITY: ${Math.round(minHp)}%`;
      document.getElementById("sh-hull").style.color = minHp < 35 ? "var(--danger)" : "var(--teal)";
      document.getElementById("sh-timer").textContent = `REMAINING: ${Math.max(0, Math.ceil(M.stressDuration - M.stressTime))}s`;

      if (minHp <= 0) {
        M.stressActive = false;
        const c = subCenter();
        fx.trigger("sub_implosion", c.x, c.y, () => finishMission(false), 2.4);
        return;
      } else if (M.stressTime >= M.stressDuration) finishMission(true);
    }

    // Drive REAL PHYSICS AUDIO!
    const fizz = Math.min(1, (pRes.cr > 0.3 ? 0.5 : 0) + (sRes.h2 ? 0.8 : 0) + (sRes.state === "active" ? 0.45 : 0));
    const pitting = Math.min(1, (bRes.pitting ? 0.7 : 0) + (sRes.pitting ? 0.85 : 0));
    const galvanic = pRes.galvOn ? (pRes.pinholeTrap ? 1.0 : 0.65) : 0;
    const stress = M.stressActive ? Math.max(0, (100 - Math.min(M.port.hp, M.bow.hp, M.stern.hp)) / 70) : 0;
    CorrAudio.updatePhysicsAudio(dt, {
      fizz, pitting, galvanic, stress,
      allProtected: M.started && pRes.ok && bRes.ok && sRes.ok
    });

    // Spawn expressive visual chemistry particles on the submarine!
    const c = subCenter();
    if (pRes.galvOn && Math.random() < 0.35) {
      M.rustPlumes.push({ x: c.x + 60 + (Math.random()-0.5)*22, y: c.y - 36, vx: -12, vy: -22 - Math.random()*18, life: 1.0, col: pRes.pinholeTrap ? "#ff3b5c" : "#ee7733" });
    }
    if ((bRes.pitting || sRes.pitting) && Math.random() < 0.35) {
      const px = bRes.pitting ? c.x + 255 : c.x - 195;
      M.rustPlumes.push({ x: px + (Math.random()-0.5)*16, y: c.y, vx: -8, vy: -26, life: 0.9, col: "#ff4564" });
    }
    if (sRes.h2 && Math.random() < 0.55) {
      M.bubbles.push({ x: c.x - 195 + (Math.random()-0.5)*36, y: c.y + 8, vy: -52 - Math.random()*30, r: 2.5 + Math.random()*2.5, life: 1.0 });
    }

    for (let i = M.rustPlumes.length - 1; i >= 0; i--) {
      const rp = M.rustPlumes[i]; rp.x += rp.vx * dt; rp.y += rp.vy * dt; rp.life -= dt;
      if (rp.life <= 0) M.rustPlumes.splice(i, 1);
    }
    for (let i = M.bubbles.length - 1; i >= 0; i--) {
      const b = M.bubbles[i]; b.y += b.vy * dt; b.life -= dt;
      if (b.life <= 0) M.bubbles.splice(i, 1);
    }

    // Update quantitative telemetry footer under CRT
    const active = M.selectedZone === "port" ? pRes : M.selectedZone === "bow" ? bRes : sRes;
    const dispE = active.eSHE + (M.refScale === "SCE" ? SCE_SHIFT : 0);
    document.getElementById("tl-e").textContent = `${dispE >= 0 ? "+" : ""}${dispE.toFixed(2)} V (${M.refScale})`;
    document.getElementById("tl-cr").textContent = active.cr < 0.05 ? "<0.05 mm/yr" : `${active.cr.toFixed(2)} mm/yr`;
    document.getElementById("tl-cr").style.color = active.ok ? "var(--teal)" : "var(--danger)";
    document.getElementById("tl-rp").textContent = active.rp > 5000 ? `${(active.rp/1000).toFixed(1)} kΩ·cm²` : `${Math.round(active.rp)} Ω·cm²`;
  }

  function finishMission(won) {
    M.stressActive = false;
    M.stressEnded = true;
    const minHp = Math.round(Math.min(M.port.hp, M.bow.hp, M.stern.hp));
    const cost = totalCost();
    const ov = document.getElementById("ov-end");
    ov.classList.remove("hidden");
    if (won) CorrAudio.sfxDone(); else CorrAudio.sfxCritical();
    const score = won ? Math.round(minHp * 10 + Math.max(0, (M.budgetCap - cost) / 40)) : 0;
    if (window.CorrCurriculum) {
      CorrCurriculum.recordCompletion("m04", score, cost, won);
      if (!won) CorrCurriculum.recordMisconception("active_nose_drift", "m04", `Breach at ${M.depthM}m`);
    }
    if (won) {
      CorrAudio.speak("m04_09_win");
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--teal);letter-spacing:0.12em;">MISSION 04 CERTIFIED // LOCKE LAB RECORD</div>
        <h2>DIVE <span>COMPLETE!</span></h2>
        <p><b>RV Nernst</b> cleared the 420m Hydrothermal Brine Trench (47,000 ppm Cl⁻, 62 °C) with <b>${minHp}% minimum hull integrity</b> at a total engineering cost of <b>$${cost.toLocaleString()}</b> (Score: <b>${score}</b>).</p>
        <p style="font-size:12px;color:var(--teal);"><b>Learning Outcomes Verified:</b> Half-Reaction Identification · Galvanic Area Ratios &amp; Isolation · Chloride E<sub>pit</sub> / CPP Hysteresis · Active-Passive Potentiostat Control.</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:10px;">
          <button class="cta-glow" onclick="location.reload()">↻ REPLAY MISSION 04</button>
          <button class="cta-glow cyan" onclick="window.location.href='../hq.html'">◀ RETURN TO HQ MAP</button>
        </div>`;
    } else {
      CorrAudio.speak("m04_10_fail");
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--danger);letter-spacing:0.12em;">STRESS TEST FAILURE // FORENSIC REVIEW</div>
        <h2>HULL <span style="color:var(--danger)">BREACHED</span></h2>
        <p>At <b>${M.depthM}m (${M.clPpm.toLocaleString()} ppm Cl⁻, ${M.tempC} °C)</b>, rising chloride and temperature depressed <b>E<sub>pit</sub></b> and accelerated corrosion beyond structural limits.</p>
        <p style="font-size:12px;color:#cbd5e1;">Tip: Upgrade Bow Weld to 316L/625 before diving, isolate Port Intake, and trim Stern Potentiostat [Q/E] down as E<sub>pit</sub> drops!</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:10px;">
          <button class="cta-glow" onclick="location.reload()">↻ RE-ENGINEER &amp; RETRY</button>
          <button class="cta-glow cyan" onclick="window.location.href='../hq.html'">◀ RETURN TO HQ MAP</button>
        </div>`;
    }
  }

  // ===========================================================================
  // RENDERER 1: ILLUSTRATED SUBMERSIBLE OVER PAINTERLY DEEP-SEA BACKGROUND
  // ===========================================================================
  function renderSub() {
    if (bgReady) {
      const drift = (M.time * 8) % 50;
      sctx.drawImage(bgImg, -25 - drift * 0.4, -12, W + 75, H + 24);
    } else {
      sctx.fillStyle = "#08243a"; sctx.fillRect(0, 0, W, H);
    }

    // Warm deep thermal glow as depth increases during Stage 3!
    const depthFrac = (M.depthM - 30) / 390;
    if (depthFrac > 0.05) {
      sctx.fillStyle = `rgba(175, 42, 18, ${(depthFrac * 0.28).toFixed(2)})`;
      sctx.fillRect(0, 0, W, H);
    }

    // Marine snow
    M.snow.forEach(s => {
      sctx.fillStyle = `rgba(180,235,255,${s.a})`;
      sctx.beginPath(); sctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); sctx.fill();
    });

    const c = subCenter();
    const pRes = computePort(), bRes = computeBow(), sRes = computeStern();

    sctx.save();
    sctx.translate(c.x, c.y);

    // Warm volumetric headlight beam
    const beam = sctx.createRadialGradient(315, -6, 6, 460, 4, 270);
    beam.addColorStop(0, "rgba(255, 224, 145, 0.32)");
    beam.addColorStop(1, "rgba(255, 224, 145, 0)");
    sctx.fillStyle = beam;
    sctx.beginPath();
    sctx.moveTo(310, -14); sctx.lineTo(610, -100); sctx.lineTo(610, 100); sctx.lineTo(310, 8);
    sctx.closePath(); sctx.fill();

    // Brass propeller
    const ph = 14 + Math.abs(Math.sin(M.time * 16)) * 30;
    sctx.fillStyle = "#c98f32"; sctx.fillRect(-344, -6, 26, 12);
    sctx.beginPath(); sctx.ellipse(-349, 0, 6.5, ph, 0, 0, Math.PI * 2); sctx.fill();

    // Conning tower
    const sg = sctx.createLinearGradient(0, -128, 0, -64);
    sg.addColorStop(0, "#4f6580"); sg.addColorStop(1, "#223042");
    sctx.fillStyle = sg; sctx.strokeStyle = "#0b111a"; sctx.lineWidth = 3;
    sctx.beginPath(); sctx.roundRect(-80, -124, 126, 66, [14, 22, 4, 4]); sctx.fill(); sctx.stroke();

    // Main RV Nernst pressure hull
    const hg = sctx.createLinearGradient(0, -78, 0, 82);
    hg.addColorStop(0, "#627a96"); hg.addColorStop(0.32, "#3d5068");
    hg.addColorStop(0.75, "#233040"); hg.addColorStop(1, "#131b26");
    sctx.fillStyle = hg;
    sctx.beginPath();
    sctx.moveTo(-270, -60); sctx.lineTo(230, -68);
    sctx.quadraticCurveTo(328, -64, 328, 0);
    sctx.quadraticCurveTo(328, 70, 226, 74);
    sctx.lineTo(-266, 64);
    sctx.quadraticCurveTo(-332, 48, -332, 0);
    sctx.quadraticCurveTo(-332, -48, -270, -60);
    sctx.closePath(); sctx.fill(); sctx.stroke();

    // Accent stripe + warm lit portholes
    sctx.fillStyle = "rgba(245, 185, 66, 0.72)";
    sctx.fillRect(-255, 20, 475, 8);
    [-95, -18, 160].forEach(px => {
      sctx.beginPath(); sctx.arc(px, -12, 13, 0, Math.PI * 2);
      sctx.fillStyle = "#182230"; sctx.fill(); sctx.strokeStyle = "#91713b"; sctx.lineWidth = 3; sctx.stroke();
      const g = sctx.createRadialGradient(px - 2, -14, 2, px, -12, 11);
      g.addColorStop(0, "#fff2bd"); g.addColorStop(0.7, "#f59e0b"); g.addColorStop(1, "#7c2d12");
      sctx.beginPath(); sctx.arc(px, -12, 9.5, 0, Math.PI * 2); sctx.fillStyle = g; sctx.fill();
    });

    // Live animated electron flow ribbon on Port Intake when galvanic couple active!
    if (pRes.galvOn) {
      sctx.strokeStyle = pRes.pinholeTrap ? "#ff4564" : "#fde047";
      sctx.lineWidth = pRes.pinholeTrap ? 3.5 : 2.2;
      sctx.beginPath();
      sctx.moveTo(28, -36);
      for (let k = 1; k <= 6; k++) sctx.lineTo(28 + k * 11, -36 + (Math.random() - 0.5) * 14);
      sctx.stroke();
    }

    // Draw 3 clickable Hull Stations!
    const drawNode = (id, ox, oy, title, res, hp) => {
      const sel = M.selectedZone === id;
      const col = res.ok ? "#38e8b0" : (res.pinholeTrap || res.pitting) ? "#ff4564" : "#f5b942";
      sctx.save();
      sctx.beginPath(); sctx.arc(ox, oy, 42, 0, Math.PI * 2);
      sctx.fillStyle = sel ? "rgba(0, 153, 238, 0.24)" : "rgba(9, 15, 25, 0.72)";
      sctx.fill();
      sctx.strokeStyle = col; sctx.lineWidth = sel ? 4.5 : 3; sctx.stroke();
      if (sel) {
        sctx.strokeStyle = "#fff"; sctx.lineWidth = 1.5; sctx.setLineDash([5, 4]);
        sctx.beginPath(); sctx.arc(ox, oy, 48, 0, Math.PI * 2); sctx.stroke();
        sctx.setLineDash([]);
      }
      sctx.textAlign = "center";
      sctx.fillStyle = "#fff"; sctx.font = "900 10px SF Mono, monospace";
      sctx.fillText(title, ox, oy - 7);
      sctx.fillStyle = col; sctx.font = "900 12px SF Mono, monospace";
      sctx.fillText(M.stressActive ? `${Math.round(hp)}%` : (res.cr < 0.05 ? "SAFE ✓" : `${res.cr.toFixed(2)} mm/y`), ox, oy + 10);
      sctx.restore();
    };
    drawNode("port",   60, -36, "PORT INTAKE", pRes, M.port.hp);
    drawNode("bow",   255,  -4, "BOW WELD",    bRes, M.bow.hp);
    drawNode("stern",-195,   4, "STERN TANK",  sRes, M.stern.hp);

    sctx.restore();

    // Rust plumes & H2 bubbles
    M.rustPlumes.forEach(rp => {
      sctx.save(); sctx.globalAlpha = rp.life * 0.75; sctx.fillStyle = rp.col;
      sctx.beginPath(); sctx.arc(rp.x, rp.y, 4.5, 0, Math.PI * 2); sctx.fill(); sctx.restore();
    });
    M.bubbles.forEach(b => {
      sctx.save(); sctx.globalAlpha = b.life * 0.8; sctx.strokeStyle = "#bae6fd"; sctx.lineWidth = 1.4;
      sctx.beginPath(); sctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); sctx.stroke(); sctx.restore();
    });

    // Live on-canvas Active-Passive Corridor Tightrope Gauge (Stern Tank / 420m Dive!)
    if (M.selectedZone === "stern" || M.stressActive) {
      const gx = 24, gy = 78, gw = 54, gh = 330;
      const eMin = -0.65, eMax = 0.90;
      const yOf = E => gy + 24 + ((eMax - Math.max(eMin, Math.min(eMax, E))) / (eMax - eMin)) * (gh - 42);
      sctx.save();
      sctx.fillStyle = "rgba(6, 13, 28, 0.88)";
      sctx.strokeStyle = sRes.ok ? "#38e8b0" : "#ff4564"; sctx.lineWidth = 2;
      sctx.beginPath(); sctx.roundRect(gx, gy, gw + 68, gh, 12); sctx.fill(); sctx.stroke();
      sctx.fillStyle = "#ffd166"; sctx.font = "bold 8.5px SF Mono, monospace"; sctx.textAlign = "center";
      sctx.fillText("PASSIVE CORRIDOR", gx + (gw + 68) / 2, gy + 15);
      // Red pitting zone above E_pit
      const yPit = yOf(sRes.ePit), yPass = yOf(sRes.ePass), yH2 = yOf(sRes.eH2);
      sctx.fillStyle = "rgba(255,69,100,0.38)"; sctx.fillRect(gx + 10, gy + 24, 34, Math.max(2, yPit - (gy + 24)));
      // Green safe passive window
      sctx.fillStyle = "rgba(46,232,165,0.45)"; sctx.fillRect(gx + 10, yPit, 34, Math.max(4, yPass - yPit));
      // Orange active nose
      sctx.fillStyle = "rgba(238,119,51,0.38)"; sctx.fillRect(gx + 10, yPass, 34, Math.max(4, yH2 - yPass));
      // Purple H2 zone
      sctx.fillStyle = "rgba(199,138,255,0.35)"; sctx.fillRect(gx + 10, yH2, 34, Math.max(2, (gy + gh - 18) - yH2));
      // Labels
      sctx.font = "bold 8.5px SF Mono, monospace"; sctx.textAlign = "left";
      sctx.fillStyle = "#ff9eb0"; sctx.fillText("E_pit", gx + 48, yPit + 3);
      sctx.fillStyle = "#6ef7c7"; sctx.fillText("SAFE", gx + 48, (yPit + yPass) / 2 + 3);
      sctx.fillStyle = "#fdba74"; sctx.fillText("E_pass", gx + 48, yPass + 3);
      sctx.fillStyle = "#d8b4fe"; sctx.fillText("H₂", gx + 48, yH2 + 12);
      // Live operating potential needle!
      const yCur = yOf(sRes.eSHE);
      sctx.fillStyle = sRes.ok ? "#2ee8a5" : "#ff4564";
      sctx.beginPath(); sctx.moveTo(gx + 4, yCur - 6); sctx.lineTo(gx + 46, yCur); sctx.lineTo(gx + 4, yCur + 6); sctx.closePath(); sctx.fill();
      sctx.strokeStyle = "#fff"; sctx.lineWidth = 1.5; sctx.stroke();
      sctx.restore();
    }
  }

  // ===========================================================================
  // RENDERER 2: QUANTITATIVE ELECTROCHEMISTRY CRT (EVANS / CPP / LPR!)
  // ===========================================================================
  function renderScope() {
    const sw = scopeCv.width, sh = scopeCv.height;
    pctx.clearRect(0, 0, sw, sh);
    pctx.fillStyle = "#04120c"; pctx.fillRect(0, 0, sw, sh);

    const pad = { l: 44, r: 14, t: 16, b: 24 };
    const pw = sw - pad.l - pad.r, ph = sh - pad.t - pad.b;

    // Subtle scientific grid
    pctx.strokeStyle = "rgba(56, 232, 176, 0.12)"; pctx.lineWidth = 1;
    for (let i = 0; i <= 5; i++) {
      const x = pad.l + (i / 5) * pw;
      pctx.beginPath(); pctx.moveTo(x, pad.t); pctx.lineTo(x, sh - pad.b); pctx.stroke();
    }
    for (let i = 0; i <= 4; i++) {
      const y = pad.t + (i / 4) * ph;
      pctx.beginPath(); pctx.moveTo(pad.l, y); pctx.lineTo(sw - pad.r, y); pctx.stroke();
    }
    pctx.strokeStyle = "#38e8b0"; pctx.lineWidth = 1.2;
    pctx.beginPath(); pctx.moveTo(pad.l, pad.t); pctx.lineTo(pad.l, sh - pad.b); pctx.lineTo(sw - pad.r, sh - pad.b); pctx.stroke();

    const off = M.refScale === "SCE" ? SCE_SHIFT : 0;

    if (M.scopeMode === "evans") {
      // Live Evans Mixed-Potential Diagram for Port Intake (E vs log I)
      const pRes = computePort();
      const eMin = -0.85, eMax = 0.75;
      const yOf = E => pad.t + ((eMax - E) / (eMax - eMin)) * ph;

      // Anodic steel line (Orange)
      pctx.strokeStyle = "#ee7733"; pctx.lineWidth = 2.2;
      pctx.beginPath(); pctx.moveTo(pad.l + 30, yOf(-0.55)); pctx.lineTo(pad.l + pw * 0.82, yOf(+0.35)); pctx.stroke();
      // Cathodic bronze ORR line (Blue dashed — shifts left if Bronze coated!)
      const catX = M.port.coating === "cathode" ? pad.l + pw * 0.36 : pad.l + pw * 0.72;
      pctx.strokeStyle = "#0099ee"; pctx.lineWidth = 2.2; pctx.setLineDash([5, 3]);
      pctx.beginPath(); pctx.moveTo(pad.l + 24, yOf(+0.68)); pctx.lineTo(catX, yOf(+0.18)); pctx.lineTo(catX, sh - pad.b); pctx.stroke();
      pctx.setLineDash([]);

      // Optional Zinc Anode line (Purple)
      if (M.port.znAnode) {
        pctx.strokeStyle = "#cc5599"; pctx.lineWidth = 2.2;
        pctx.beginPath(); pctx.moveTo(pad.l + 50, yOf(-0.80)); pctx.lineTo(pad.l + pw * 0.88, yOf(-0.42)); pctx.stroke();
      }

      // Operating E_couple horizontal ruler!
      const yc = yOf(pRes.eSHE);
      pctx.strokeStyle = pRes.ok ? "#38e8b0" : "#ff4564"; pctx.lineWidth = 1.6;
      pctx.beginPath(); pctx.moveTo(pad.l, yc); pctx.lineTo(sw - pad.r, yc); pctx.stroke();
      pctx.fillStyle = pctx.strokeStyle; pctx.font = "bold 9.5px SF Mono, monospace"; pctx.textAlign = "right";
      pctx.fillText(`E=${(pRes.eSHE + off).toFixed(2)}V ${M.refScale} (${pRes.cr.toFixed(2)} mm/y)`, sw - pad.r - 3, Math.max(26, yc - 4));

      pctx.fillStyle = "#8eeec9"; pctx.textAlign = "center";
      pctx.fillText("log₁₀ |Total Current I| (A)", pad.l + pw / 2, sh - 6);
    } else if (M.scopeMode === "cpp") {
      // Live Active-Passive / CPP Polarization Curve (Bow & Stern!)
      const isStern = M.selectedZone === "stern";
      const res = isStern ? computeStern() : computeBow();
      const eMin = -0.65, eMax = 0.90;
      const yOf = E => pad.t + ((eMax - E) / (eMax - eMin)) * ph;

      // Green Passive Safe Band
      const yPit = yOf(res.ePit), yPass = yOf(isStern ? res.ePass : -0.15);
      pctx.fillStyle = "rgba(56, 232, 176, 0.14)";
      pctx.fillRect(pad.l, yPit, pw, Math.max(4, yPass - yPit));
      // Red Pitting Band above E_pit
      pctx.fillStyle = "rgba(255, 69, 100, 0.14)";
      pctx.fillRect(pad.l, pad.t, pw, Math.max(0, yPit - pad.t));

      // Anodic S-Curve
      pctx.strokeStyle = "#38e8b0"; pctx.lineWidth = 2.3;
      pctx.beginPath();
      pctx.moveTo(pad.l + 30, yOf(-0.55));
      pctx.lineTo(pad.l + pw * 0.62, yOf(-0.14)); // Active nose
      pctx.lineTo(pad.l + pw * 0.28, yPass);      // Flade transition
      pctx.lineTo(pad.l + pw * 0.28, yPit);       // Passive plateau
      pctx.lineTo(pad.l + pw * 0.86, yOf(Math.min(0.88, res.ePit + 0.22))); // Breakdown!
      pctx.stroke();

      // CPP Reverse Hysteresis loop if Bow scanned!
      if (!isStern && M.bow.cppProg > 0.2) {
        pctx.strokeStyle = res.negHyst ? "#38d6ff" : "#ee7733";
        pctx.lineWidth = 2; pctx.setLineDash([5, 3]);
        pctx.beginPath();
        pctx.moveTo(pad.l + pw * 0.86, yOf(Math.min(0.88, res.ePit + 0.22)));
        if (res.negHyst) pctx.lineTo(pad.l + pw * 0.20, yOf(res.eRep));
        else pctx.lineTo(pad.l + pw * 0.72, yOf(res.eRep));
        pctx.stroke(); pctx.setLineDash([]);
      }

      // E_pit dashed threshold
      pctx.strokeStyle = "#ff4564"; pctx.setLineDash([4, 3]); pctx.lineWidth = 1.3;
      pctx.beginPath(); pctx.moveTo(pad.l, yPit); pctx.lineTo(sw - pad.r, yPit); pctx.stroke(); pctx.setLineDash([]);

      // Operating Potential Dot & Horizontal Cursor
      const yc = yOf(res.eSHE);
      const col = res.ok ? "#38e8b0" : "#ff4564";
      pctx.strokeStyle = col; pctx.lineWidth = 1.4;
      pctx.beginPath(); pctx.moveTo(pad.l, yc); pctx.lineTo(sw - pad.r, yc); pctx.stroke();
      pctx.beginPath(); pctx.arc(pad.l + pw * (res.ok ? 0.28 : 0.65), yc, 5, 0, Math.PI * 2);
      pctx.fillStyle = col; pctx.fill();

      pctx.font = "bold 9.5px SF Mono, monospace"; pctx.textAlign = "right";
      pctx.fillStyle = "#ff6b81"; pctx.fillText(`E_pit ${(res.ePit + off).toFixed(2)}V`, sw - pad.r - 3, Math.max(25, yPit - 3));
      pctx.fillStyle = "#38e8b0"; pctx.fillText("PASSIVE", sw - pad.r - 3, (yPit + yPass) / 2 + 3);
      pctx.fillStyle = "#8eeec9"; pctx.textAlign = "center";
      pctx.fillText("log₁₀ |Current Density i| (A/cm²)", pad.l + pw / 2, sh - 6);
    } else {
      // LPR (Stern-Geary) Linear Polarization Slope (±20 mV around E_corr!)
      const active = M.selectedZone === "port" ? computePort() : M.selectedZone === "bow" ? computeBow() : computeStern();
      const slopeVisual = Math.max(0.12, Math.min(0.85, 2500 / (active.rp + 2500)));
      pctx.strokeStyle = active.ok ? "#38e8b0" : "#ee7733";
      pctx.lineWidth = 2.6;
      const mx = pad.l + pw / 2, my = pad.t + ph / 2;
      pctx.beginPath();
      pctx.moveTo(mx - pw * 0.36 * slopeVisual, my + ph * 0.36);
      pctx.lineTo(mx + pw * 0.36 * slopeVisual, my - ph * 0.36);
      pctx.stroke();
      pctx.fillStyle = "#38e8b0"; pctx.font = "bold 10px SF Mono, monospace"; pctx.textAlign = "left";
      pctx.fillText(`STERN-GEARY: i_corr = B / R_p  (B = 26 mV)`, pad.l + 8, pad.t + 16);
      pctx.fillStyle = "#fde047";
      pctx.fillText(`Steep Slope = High R_p (Safe) | Flat = High i_corr!`, pad.l + 8, sh - pad.b - 8);
      pctx.fillStyle = "#8eeec9"; pctx.textAlign = "center";
      pctx.fillText("Linear Current i (ΔE = ±20 mV around E_corr)", pad.l + pw / 2, sh - 6);
    }

    // Y-axis title
    pctx.save();
    pctx.translate(12, pad.t + ph / 2); pctx.rotate(-Math.PI / 2);
    pctx.fillStyle = "#8eeec9"; pctx.font = "bold 9.5px SF Mono, monospace"; pctx.textAlign = "center";
    pctx.fillText(`E (${M.refScale})`, 0, 0);
    pctx.restore();
  }

  // ===========================================================================
  // RENDERER 3: LCARS LIVE COMPUTER VOICE WAVEFORM (REPLACES AI PORTRAIT!)
  // ===========================================================================
  function renderWaveform() {
    const ww = waveCv.width, wh = waveCv.height;
    wctx.clearRect(0, 0, ww, wh);
    wctx.fillStyle = "#061022"; wctx.fillRect(0, 0, ww, wh);

    const amp = CorrAudio.getSpeakingAmp();
    const isMentor = CorrAudio.getSpeaker && CorrAudio.getSpeaker() === "mentor";
    const bars = 28;
    const bw = (ww - 16) / bars;
    for (let i = 0; i < bars; i++) {
      const env = Math.sin((i / (bars - 1)) * Math.PI);
      const idle = 2.5 + Math.sin(M.time * 3 + i * 0.5) * 1.8;
      const h = idle + amp * env * (12 + Math.abs(Math.sin(M.time * 18 + i * 1.1)) * 18);
      wctx.fillStyle = amp > 0.08
        ? (isMentor ? "#ffaa33" : "#38d6ff")
        : (isMentor ? "#c78aff" : "#2ee8a5");
      wctx.fillRect(8 + i * bw, (wh - h) / 2, bw - 2.5, h);
    }
  }

  // ===========================================================================
  // MAIN 60 FPS LOOP
  // ===========================================================================
  renderWorkBay();
  let last = performance.now();
  function loop(now) {
    const rawDt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!fx.update(rawDt)) {
      update(fx.scaleDt(rawDt));
    }
    const sh = fx.getShake();
    sctx.save();
    sctx.translate(sh.x, sh.y);
    renderSub();
    sctx.restore();
    fx.drawOverlay(sctx, W, H);
    renderScope();
    renderWaveform();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
