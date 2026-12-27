// =============================================================================
// CORROSION OPS // MISSION 01: Ohio River Suspension Bridge (Deep Rebuild)
// - Animated 2D Suspension Bridge Pier & Submerged Rebar / Al Conduit Cutaway
// - Stage 1: Tactile Half-Reaction & Electron Charge Balancer (4e- = 4e-)
// - Stage 2: Interactive Coatings Thickness Applicator (Too Thin = Pinholes,
//            150-320 µm = Optimal Barrier, Too Thick > 380 µm = Mud-Cracking!)
// - Stage 3: Coupled Fe + Amphoteric Al Pourbaix + 25s Road-Salt Storm!
// =============================================================================

(function () {
  const bCv = document.getElementById("bridge-cv");
  const ctx = bCv.getContext("2d");
  const sCv = document.getElementById("scope-cv");
  const sctx = sCv.getContext("2d");
  const wCv = document.getElementById("wave-cv");
  const wctx = wCv.getContext("2d");
  const W = bCv.width, H = bCv.height;
  const fx = CorrFX.create();

  window.toggleTime = () => fx.toggleTime("btn-time");
  window.addEventListener("keydown", e => {
    if (window.__CORR_MODAL_OPEN__ || (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))) return;
    if (e.key.toLowerCase() === "t") fx.toggleTime("btn-time");
  });

  const EW_FE = 27.92, RHO_FE = 7.87, K_MMYR = 3.27e-3, PIER_AREA_M2 = 42;

  const S = {
    started: false,
    stage: 1,           // 1 = Reaction & e- Balancer, 2 = Coatings Thickness Applicator, 3 = Pourbaix & Storm
    scope: "pourbaix",
    time: 0,

    // Stage 1: Half-reaction picks & stoichiometric electron balance!
    anodePick: null,    // "fe_ox" (correct) | "fe_red"
    cathodePick: null,  // "o2_red" (correct) | "na_red"
    coefAn: 1,          // Need 2 × (Fe -> Fe2+ + 2e-) = 4e-!
    coefCat: 1,         // Need 1 × (O2 + 2H2O + 4e- -> 4OH-) = 4e-!

    // Stage 2: Interactive Coatings Thickness Applicator (Dry Film Thickness µm!)
    dftUm: 45,          // Starts at Cut-Corners' sloppy 45 µm (pinholes!)
    spraying: false,
    sprayX: 430,
    sprayY: 220,

    // Stage 3: Coupled Fe + Al Pourbaix & Winter Road-Salt Storm
    pH: 7.4,
    potV: -0.35,
    alIsolated: false,
    stormActive: false,
    stormEnded: false,
    stormTime: 0,
    stormDur: 25,
    stormPhDrift: 0,
    stormPotDrift: 0,

    feHP: 100,
    alHP: 100,
    lastTrap: "",
    trapCooldown: 0,

    rust: [],
    h2Bubbles: [],
    sprayMist: []
  };

  function getCoatState() {
    if (S.dftUm < 120) return { code: "pinhole", label: "PINHOLES (TOO THIN)", mult: 1.35, ok: false, col: "#ff7058" };
    if (S.dftUm <= 320) return { code: "spec", label: "SPEC BARRIER ✓", mult: 0.28, ok: true, col: "#2ee8a5" };
    if (S.dftUm <= 380) return { code: "thick", label: "HEAVY BUILD", mult: 0.45, ok: true, col: "#ffd166" };
    return { code: "mudcrack", label: "MUD-CRACKED (TOO THICK!)", mult: 1.55, ok: false, col: "#ff4769" };
  }

  function evaluate() {
    const effPH = Math.max(2.8, Math.min(12.2, S.pH + S.stormPhDrift));
    const effE = Math.max(-1.40, Math.min(0.40, S.potV + S.stormPotDrift));
    const coat = getCoatState();
    const eH2Line = -0.059 * effPH;
    const h2Overprot = effE < (eH2Line - 0.42);
    const eFeImm = effPH < 9.2 ? -0.62 : -0.62 - 0.059 * (effPH - 9.2);

    let feState = "corroding";
    let iCorr_uA = 95 * coat.mult * (S.stormActive ? 1.45 : 1.0);
    if (effE <= eFeImm) {
      feState = h2Overprot ? "h2_risk" : "immune";
      iCorr_uA = h2Overprot ? 9 : 1.4;
    } else if (effPH >= 8.6 && effPH <= 12.0 && coat.ok) {
      feState = "passive";
      iCorr_uA = 2.8;
    } else {
      const acidBoost = effPH < 5.2 ? (5.2 - effPH) * 42 : 0;
      const anodicBoost = Math.max(0, (effE + 0.45) * 165);
      iCorr_uA = Math.min(380, iCorr_uA + acidBoost + anodicBoost);
    }

    const crMmYr = (K_MMYR * iCorr_uA * EW_FE) / RHO_FE;
    const massKgYr = (crMmYr / 1000) * PIER_AREA_M2 * (RHO_FE * 1000);

    let alState = "passive";
    if (!S.alIsolated) {
      if (effPH > 8.5) alState = "alk_dissolve";
      else if (effPH < 4.2) alState = "acid_dissolve";
    } else {
      alState = "isolated";
    }

    const feSafe = (feState === "immune" || feState === "passive") && !h2Overprot && coat.ok;
    const alSafe = (alState === "passive" || alState === "isolated");
    return { effPH, effE, coat, eH2Line, h2Overprot, eFeImm, feState, alState, iCorr_uA, crMmYr, massKgYr, feSafe, alSafe, bothSafe: feSafe && alSafe };
  }

  function say(html, clipId = null) {
    document.getElementById("comms-msg").innerHTML = html;
    const isMentor = clipId && CorrAudio.isMentorClip(clipId);
    const bay = document.getElementById("comms-bay");
    bay.classList.toggle("mentor-active", Boolean(isMentor));
    document.getElementById("comms-speaker").textContent = isMentor ? "ANTHONY // LEAD ENGINEER" : "CORR-COMP // LAB COMPUTER";
    document.getElementById("comms-state").textContent = isMentor ? "MENTOR INTERCOM" : "LAB VOICE";
    document.getElementById("comms-state").style.color = isMentor ? "var(--gold)" : "var(--teal)";
    if (clipId) CorrAudio.speak(clipId);
  }

  window.beginMission = function () {
    CorrAudio.sfxWake();
    S.started = true;
    document.getElementById("ov-start").classList.add("hidden");
    renderWorkBay();
    say(`<b>Ohio River Bridge Pier Online.</b> Step 1: Identify the anodic and cathodic half-reactions, then balance the electrons (e<sup>−</sup> out = e<sup>−</sup> in)!`, "m01_intro");
  };

  window.setScope = function (m) {
    S.scope = m; CorrAudio.sfxView();
    document.getElementById("st-pourbaix").classList.toggle("active", m === "pourbaix");
    document.getElementById("st-faraday").classList.toggle("active", m === "faraday");
  };

  // Stage 1: Half-Reaction & Electron Charge Balancer!
  window.pickHalf = function (side, val) {
    if (side === "an") S.anodePick = val; else S.cathodePick = val;
    CorrAudio.sfxPick();
    renderWorkBay();
  };
  window.adjCoef = function (side, d) {
    if (side === "an") S.coefAn = Math.max(1, Math.min(4, S.coefAn + d));
    else S.coefCat = Math.max(1, Math.min(4, S.coefCat + d));
    CorrAudio.sfxPick();
    renderWorkBay();
  };
  window.verifyBalance = function () {
    if (S.anodePick !== "fe_ox" || S.cathodePick !== "o2_red") {
      CorrAudio.sfxDeny();
      if (window.CorrCurriculum) CorrCurriculum.recordMisconception("anode_cathode_swap", "m01", "Wrong half-reaction choice");
      say(`<b>Check the Half-Reactions!</b> Steel oxidizes at the anode (<b>Fe → Fe²⁺ + 2e⁻</b>) while aerated river water reduces dissolved oxygen at the cathode (<b>O₂ + 2H₂O + 4e⁻ → 4OH⁻</b>).`);
      return;
    }
    const eOut = S.coefAn * 2;
    const eIn = S.coefCat * 4;
    if (eOut !== eIn) {
      CorrAudio.sfxDeny();
      say(`<b>Electrons Don't Cancel!</b> Currently <b>${eOut}e⁻</b> produced by iron oxidation vs. <b>${eIn}e⁻</b> consumed by oxygen reduction. Multiply the iron half-reaction by <b>2</b> (or balance both to equal electrons)!`);
      return;
    }
    S.stage = 2;
    document.getElementById("step-1").className = "st-chip done";
    document.getElementById("step-2").className = "st-chip active";
    CorrAudio.sfxLockChime();
    renderWorkBay();
    say(`<b>Balanced: 2 Fe + O<sub>2</sub> + 2 H<sub>2</sub>O → 2 Fe<sup>2+</sup> + 4 OH<sup>−</sup> (${eOut}e<sup>−</sup> = ${eIn}e<sup>−</sup>)!</b> Now drag across the bridge pier above (or use the applicator below) to spray zinc-rich primer into the <b>150–320 µm</b> spec window — don't leave pinholes or over-apply into mud-cracking!`);
  };

  // Stage 2: Interactive Coatings Thickness Applicator!
  window.setCoatDFT = function (v) {
    S.dftUm = Math.max(0, Math.min(540, parseFloat(v)));
    const el = document.getElementById("lbl-dft");
    if (el) el.textContent = `${Math.round(S.dftUm)} µm`;
    const c = getCoatState();
    const st = document.getElementById("coat-status-msg");
    if (st) { st.textContent = c.label; st.style.color = c.col; }
  };
  window.stripCoating = function () {
    S.dftUm = 0;
    CorrAudio.sfxPick();
    renderWorkBay();
    say(`<b>Sandblasted Clean (0 µm)!</b> Drag across the steel pier or spray passes to build a smooth <b>150–320 µm</b> zinc-rich barrier.`);
  };
  window.lockCoating = function () {
    const c = getCoatState();
    if (!c.ok) {
      CorrAudio.sfxDeny();
      if (c.code === "pinhole") say(`<b>Too Thin (${Math.round(S.dftUm)} µm)!</b> Look at the 500× Wall Inset — open holidays/pinholes expose bare steel to road-salt water! Build up to <b>150–320 µm</b>.`);
      else say(`<b>Too Thick (${Math.round(S.dftUm)} µm — Mud-Cracking)!</b> Excess solvent shrinkage stress cracked the coating right down to the steel! Sandblast & re-spray into <b>150–320 µm</b>.`);
      return;
    }
    S.stage = 3;
    document.getElementById("step-2").className = "st-chip done";
    document.getElementById("step-3").className = "st-chip active";
    CorrAudio.sfxLockChime();
    renderWorkBay();
    say(`<b>Coating Passed Inspection (${Math.round(S.dftUm)} µm)!</b> Now tune pier potential <b>E</b>, local <b>pH</b>, and <b>Aluminum Conduit Isolation</b> on the coupled Fe + Al Pourbaix diagram before the winter road-salt storm hits!`, "m01_unlocked");
  };

  // Stage 3: Pourbaix & Winter Road-Salt Storm!
  window.setPH = function (v) {
    S.pH = parseFloat(v);
    const el = document.getElementById("lbl-ph");
    if (el) el.textContent = `pH ${S.pH.toFixed(1)}`;
    checkTraps();
  };
  window.setPot = function (v) {
    S.potV = parseFloat(v);
    const el = document.getElementById("lbl-pot");
    if (el) el.textContent = `${S.potV >= 0 ? "+" : ""}${S.potV.toFixed(2)} V`;
    checkTraps();
  };
  window.toggleAlIso = function () {
    S.alIsolated = !S.alIsolated;
    CorrAudio.sfxInstall();
    renderWorkBay();
  };
  function checkTraps() {
    const r = evaluate();
    if (S.trapCooldown > 0) return;
    if (r.alState === "alk_dissolve" && S.lastTrap !== "alk") {
      S.lastTrap = "alk"; S.trapCooldown = 6;
      CorrAudio.sfxPinhole();
      if (window.CorrCurriculum) CorrCurriculum.recordMisconception("amphoteric_al_dissolution", "m01", `pH ${r.effPH.toFixed(1)}`);
      say(`<b>Anthony — AMPHOTERIC ALUMINUM TRAP!</b> Raising pH above 8.5 passivates steel, but dissolves the aluminum conduit's Al<sub>2</sub>O<sub>3</sub> film into AlO<sub>2</sub><sup>−</sup>! Install the <b>Dielectric Sleeve</b> or protect steel cathodically at neutral pH!`, "m01_amphoteric_trap");
    } else if (r.h2Overprot && S.lastTrap !== "h2") {
      S.lastTrap = "h2"; S.trapCooldown = 6;
      CorrAudio.sfxPinhole();
      if (window.CorrCurriculum) CorrCurriculum.recordMisconception("h2_overprotection", "m01", `E=${r.effE.toFixed(2)}V`);
      say(`<b>Anthony — H<sub>2</sub> OVERPROTECTION!</b> Driving potential far below the water H<sub>2</sub> line pumps out hydrogen bubbles that blister your fresh coating and embrittle anchor bolts! Ease back to ~−0.75 V SHE!`, "m01_h2_trap");
    }
  }
  window.launchStorm = function () {
    // Allow launching ANY design so players can watch real corrosion/amphoteric/H2 failures!
    const r = evaluate();
    if (!r.bothSafe) {
      say(`<b>⚠ Launching Unprotected Bridge into Road-Salt Storm!</b> Watch what happens to Steel &amp; Aluminum on the live Pourbaix diagram!`);
    }
    S.stormActive = true;
    S.stormTime = 0;
    CorrAudio.sfxDiveStart();
    renderWorkBay();
    say(`<b>WINTER ROAD-SALT SURGE LIVE (25s)!</b> Acidic runoff and stray currents are shifting pH and potential — keep both Steel and Aluminum inside their Pourbaix safe zones!`);
  };

  window.toggleAudio = function () {
    const n = !CorrAudio.isEnabled();
    if (!n) CorrAudio.sfxClosePanel();
    CorrAudio.setEnabled(n);
    if (n) CorrAudio.sfxWake();
    const b = document.getElementById("btn-audio");
    b.textContent = n ? "AUDIO: ON" : "AUDIO: OFF"; b.classList.toggle("off", !n);
  };
  window.toggleVoice = function () {
    const n = !CorrAudio.isVoiceOn();
    CorrAudio.setVoice(n);
    if (n) CorrAudio.sfxOpenPanel(); else CorrAudio.sfxClosePanel();
    const b = document.getElementById("btn-voice");
    b.textContent = n ? "VOICE: ON" : "VOICE: OFF"; b.classList.toggle("off", !n);
  };

  // Interactive Canvas Spray-Painting during Stage 2!
  function canvasPt(ev) {
    const r = bCv.getBoundingClientRect();
    return { x: (ev.clientX - r.left) * (W / r.width), y: (ev.clientY - r.top) * (H / r.height) };
  }
  bCv.addEventListener("pointerdown", ev => {
    if (!S.started || S.stage !== 2) return;
    const p = canvasPt(ev);
    if (p.x >= 280 && p.x <= 660 && p.y >= 110 && p.y <= 370) {
      S.spraying = true; S.sprayX = p.x; S.sprayY = p.y;
      bCv.setPointerCapture(ev.pointerId);
      CorrAudio.sfxPick();
    }
  });
  bCv.addEventListener("pointermove", ev => {
    if (!S.spraying || S.stage !== 2) return;
    const p = canvasPt(ev);
    const d = Math.hypot(p.x - S.sprayX, p.y - S.sprayY);
    S.sprayX = p.x; S.sprayY = p.y;
    if (d > 2 && p.x >= 290 && p.x <= 650) {
      S.dftUm = Math.min(540, S.dftUm + d * 0.42);
      const sl = document.getElementById("sl-dft"); if (sl) sl.value = Math.round(S.dftUm);
      const lbl = document.getElementById("lbl-dft"); if (lbl) lbl.textContent = `${Math.round(S.dftUm)} µm`;
      const c = getCoatState();
      const st = document.getElementById("coat-status-msg");
      if (st) { st.textContent = c.label; st.style.color = c.col; }
      for (let i = 0; i < 3; i++) {
        S.sprayMist.push({ x: p.x + (Math.random() - 0.5) * 26, y: p.y + (Math.random() - 0.5) * 26, r: 3 + Math.random() * 4, life: 0.45 });
      }
    }
  });
  bCv.addEventListener("pointerup", () => { S.spraying = false; });
  bCv.addEventListener("pointercancel", () => { S.spraying = false; });

  function renderWorkBay() {
    const wb = document.getElementById("work-bay");
    if (S.stage === 1) {
      const eOut = S.coefAn * 2, eIn = S.coefCat * 4;
      const eMatch = eOut === eIn && S.anodePick === "fe_ox" && S.cathodePick === "o2_red";
      wb.innerHTML = `
        <div class="bay-hdr">
          <span>STAGE 1 // HALF-REACTION &amp; ELECTRON CHARGE BALANCER</span>
          <span style="font-family:var(--mono);font-size:10px;color:${eMatch ? 'var(--teal)' : 'var(--gold)'};">e⁻ OUT: ${eOut} vs. e⁻ IN: ${eIn}</span>
        </div>
        <div class="rxn-grid">
          <div>
            <div style="font-family:var(--mono);font-size:9.5px;color:var(--amber);font-weight:900;margin-bottom:4px;">1. ANODIC OXIDATION (STEEL PIER)</div>
            <div style="display:flex;flex-direction:column;gap:5px;">
              <button class="rxn-btn ${S.anodePick==='fe_ox'?'picked':''}" onclick="pickHalf('an','fe_ox')">Fe → Fe²⁺ + 2e⁻ (Dissolution)</button>
              <button class="rxn-btn ${S.anodePick==='fe_red'?'picked':''}" onclick="pickHalf('an','fe_red')">Fe²⁺ + 2e⁻ → Fe (Plating)</button>
            </div>
          </div>
          <div>
            <div style="font-family:var(--mono);font-size:9.5px;color:var(--cyan);font-weight:900;margin-bottom:4px;">2. CATHODIC REDUCTION (AERATED WATER)</div>
            <div style="display:flex;flex-direction:column;gap:5px;">
              <button class="rxn-btn ${S.cathodePick==='o2_red'?'picked':''}" onclick="pickHalf('cat','o2_red')">O₂ + 2H₂O + 4e⁻ → 4OH⁻</button>
              <button class="rxn-btn ${S.cathodePick==='na_red'?'picked':''}" onclick="pickHalf('cat','na_red')">Na⁺ + e⁻ → Na (Metal)</button>
            </div>
          </div>
        </div>
        <div class="bal-row">
          <div class="coef-ctl">
            <span style="color:var(--amber);">ANODE ×</span>
            <button class="coef-btn" onclick="adjCoef('an',-1)">−</button>
            <strong style="width:18px;text-align:center;">${S.coefAn}</strong>
            <button class="coef-btn" onclick="adjCoef('an',1)">+</button>
            <span style="color:#94a3b8;font-size:10px;">(${eOut}e⁻)</span>
          </div>
          <div class="coef-ctl">
            <span style="color:var(--cyan);">CATHODE ×</span>
            <button class="coef-btn" onclick="adjCoef('cat',-1)">−</button>
            <strong style="width:18px;text-align:center;">${S.coefCat}</strong>
            <button class="coef-btn" onclick="adjCoef('cat',1)">+</button>
            <span style="color:#94a3b8;font-size:10px;">(${eIn}e⁻)</span>
          </div>
          <button class="cta-glow" style="padding:7px 14px;font-size:11.5px;white-space:nowrap;" onclick="verifyBalance()">CHECK BALANCE ▶</button>
        </div>
      `;
      return;
    }

    if (S.stage === 2) {
      const c = getCoatState();
      wb.innerHTML = `
        <div class="bay-hdr">
          <span>STAGE 2 // COATINGS THICKNESS APPLICATOR (SPEC: 150–320 µm)</span>
          <span id="coat-status-msg" style="font-family:var(--mono);font-size:10px;color:${c.col};">${c.label}</span>
        </div>
        <div style="background:rgba(8,15,34,0.88);border:1.5px solid rgba(56,214,255,0.45);border-radius:11px;padding:10px 12px;display:flex;flex-direction:column;gap:8px;">
          <div style="display:flex;justify-content:space-between;font-family:var(--mono);font-size:11px;color:#fff;">
            <span>Drag across the Steel Pier above to Spray Primer — or Tune DFT:</span>
            <strong id="lbl-dft" style="color:var(--gold);">${Math.round(S.dftUm)} µm</strong>
          </div>
          <input id="sl-dft" class="lcars-range" type="range" min="0" max="540" step="5" value="${Math.round(S.dftUm)}" oninput="setCoatDFT(this.value)" />
          <div style="display:flex;justify-content:space-between;font-family:var(--mono);font-size:9.5px;">
            <span style="color:#ff7058;">&lt; 120 µm: Pinholes / Holidays</span>
            <span style="color:#2ee8a5;">150–320 µm: Continuous Barrier ✓</span>
            <span style="color:#ff4769;">&gt; 380 µm: Mud-Cracking!</span>
          </div>
        </div>
        <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:center;gap:10px;">
          <button class="tactile-btn" onclick="stripCoating()">↻ Sandblast Clean (0 µm)</button>
          <button class="cta-glow" style="white-space:nowrap;" onclick="lockCoating()">INSPECT COATING &amp; PROCEED ▶</button>
        </div>
      `;
      return;
    }

    const r = evaluate();
    wb.innerHTML = `
      <div class="bay-hdr">
        <span>STAGE 3 // COUPLED Fe + AMPHOTERIC Al POURBAIX CONTROL</span>
        <span style="font-family:var(--mono);font-size:10px;color:${r.bothSafe ? 'var(--teal)' : 'var(--gold)'};">
          ${S.stormActive ? `ROAD-SALT STORM: ${Math.ceil(S.stormDur - S.stormTime)}s` : (r.bothSafe ? "✓ BOTH SAFE" : "STABILIZE Fe & Al")}
        </span>
      </div>
      <div class="control-grid">
        <div class="ctrl-card">
          <div class="ctrl-top">Rectifier Potential E (SHE) <span id="lbl-pot">${S.potV >= 0 ? "+" : ""}${S.potV.toFixed(2)} V</span></div>
          <input class="lcars-range" type="range" min="-1.30" max="0.25" step="0.02" value="${S.potV}" oninput="setPot(this.value)" />
        </div>
        <div class="ctrl-card warm">
          <div class="ctrl-top">Local Pier Water pH <span id="lbl-ph">pH ${S.pH.toFixed(1)}</span></div>
          <input class="lcars-range" type="range" min="3.5" max="11.5" step="0.1" value="${S.pH}" oninput="setPH(this.value)" />
        </div>
      </div>
      <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:center;gap:10px;">
        <button class="tactile-btn ${S.alIsolated?'good':''}" onclick="toggleAlIso()">
          ${S.alIsolated ? "✓ Al Conduit Isolated (Dielectric Sleeve)" : "Install Al Dielectric Sleeve"}
        </button>
        ${S.stormActive
          ? `<span style="font-family:var(--mono);font-size:11px;font-weight:900;color:var(--coral);">STORM LIVE — HOLD POURBAIX!</span>`
          : `<button class="cta-glow" style="white-space:nowrap;" onclick="launchStorm()">▶ LAUNCH 25s ROAD-SALT STORM</button>`
        }
      </div>
    `;
  }

  function finish(won) {
    S.stormActive = false; S.stormEnded = true;
    const score = won ? Math.round((S.feHP + S.alHP) * 6) : 0;
    if (window.CorrCurriculum) CorrCurriculum.recordCompletion("m01", score, 0, won);
    const ov = document.getElementById("ov-end");
    ov.classList.remove("hidden");
    if (won) {
      CorrAudio.sfxDone();
      CorrAudio.speak("m01_win");
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--teal);letter-spacing:0.12em;">MISSION 01 CERTIFIED // BUCKEYE MASTERY STICKER EARNED!</div>
        <h2>OHIO RIVER BRIDGE <span>SECURED!</span></h2>
        <p>You balanced the 4-electron redox cell, applied a defect-free <b>${Math.round(S.dftUm)} µm</b> zinc-rich coating, and kept both Carbon Steel (<b>${Math.round(S.feHP)}%</b>) and Amphoteric Aluminum (<b>${Math.round(S.alHP)}%</b>) safe through the road-salt storm (Score: <b>${score}</b>)!</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:10px;">
          <button class="cta-glow" onclick="window.location.href='../mission02_exchanger/index.html'">NEXT: M02 HEAT EXCHANGER ▶</button>
          <button class="cta-glow cyan" onclick="window.location.href='../hq.html'">◀ RETURN TO HQ MAP</button>
        </div>
      `;
    } else {
      CorrAudio.sfxCritical();
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--danger);letter-spacing:0.12em;">PIER STRUCTURAL FAILURE // FORENSIC REVIEW</div>
        <h2>BRIDGE PIER <span style="color:var(--danger)">BREACHED!</span></h2>
        <p>Either acidic road-salt runoff drove active steel corrosion, alkaline pH dissolved the un-isolated amphoteric aluminum conduit, or overprotection evolved blistering H<sub>2</sub> gas. Keep E around <b>−0.75 V SHE</b> at neutral pH (or isolate Al before raising pH)!</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:10px;">
          <button class="cta-glow" onclick="location.reload()">↻ RE-ENGINEER &amp; RETRY</button>
          <button class="cta-glow cyan" onclick="window.location.href='../hq.html'">◀ RETURN TO HQ MAP</button>
        </div>
      `;
    }
  }

  function update(dt) {
    S.time += dt;
    S.trapCooldown = Math.max(0, S.trapCooldown - dt);
    const r = evaluate();

    if (S.stormActive && !S.stormEnded) {
      S.stormTime += dt;
      S.stormPhDrift = Math.sin(S.stormTime * 0.45) * 1.4 - 0.55;
      S.stormPotDrift = Math.cos(S.stormTime * 0.35) * 0.14;
      if (!r.feSafe) S.feHP = Math.max(0, S.feHP - (r.h2Overprot ? 9 : 11) * dt);
      if (!r.alSafe) S.alHP = Math.max(0, S.alHP - 13 * dt);
      if (S.feHP <= 0 || S.alHP <= 0) {
        S.stormActive = false;
        fx.trigger("bridge_collapse", 470, 260, () => finish(false), 2.0);
        return;
      }
      if (S.stormTime >= S.stormDur) { finish(true); return; }
    }

    // Particles
    if (r.feState === "corroding" && Math.random() < 0.45) {
      S.rust.push({ x: 400 + Math.random() * 140, y: 240 + Math.random() * 90, vy: 22 + Math.random() * 18, life: 1.3 });
    }
    if (r.h2Overprot && Math.random() < 0.65) {
      S.h2Bubbles.push({ x: 390 + Math.random() * 160, y: 310 + Math.random() * 50, vy: -55, life: 1.1 });
    }
    for (let i = S.rust.length - 1; i >= 0; i--) { const p = S.rust[i]; p.y += p.vy * dt; p.life -= dt; if (p.life <= 0) S.rust.splice(i, 1); }
    for (let i = S.h2Bubbles.length - 1; i >= 0; i--) { const p = S.h2Bubbles[i]; p.y += p.vy * dt; p.life -= dt; if (p.life <= 0) S.h2Bubbles.splice(i, 1); }
    for (let i = S.sprayMist.length - 1; i >= 0; i--) { const p = S.sprayMist[i]; p.life -= dt; if (p.life <= 0) S.sprayMist.splice(i, 1); }

    document.getElementById("hud-fe").textContent = `${Math.round(S.feHP)}%`;
    document.getElementById("hud-al").textContent = `${Math.round(S.alHP)}%`;
    document.getElementById("sh-stage").textContent = S.stage === 1 ? "STAGE 1 // HALF-REACTION BALANCER" : S.stage === 2 ? "STAGE 2 // SPRAY COATING (150–320 µm)" : (S.stormActive ? `ROAD-SALT STORM (${Math.ceil(S.stormDur - S.stormTime)}s)` : "STAGE 3 // COUPLED Fe + Al POURBAIX");
    document.getElementById("sh-chem").textContent = `pH: ${r.effPH.toFixed(1)} · E: ${r.effE >= 0 ? "+" : ""}${r.effE.toFixed(2)} V SHE`;
    document.getElementById("sh-coat").textContent = `Coating DFT: ${Math.round(S.dftUm)} µm (${r.coat.label})`;
    document.getElementById("sh-coat").style.color = r.coat.col;

    document.getElementById("led-bal").style.background = S.stage > 1 ? "#2ee8a5" : "#ffaa33";
    document.getElementById("led-coat").style.background = r.coat.ok ? "#2ee8a5" : "#ff4769";
    document.getElementById("led-pbx").style.background = r.bothSafe ? "#2ee8a5" : "#ff7058";

    document.getElementById("tl-cr").textContent = `${r.crMmYr.toFixed(2)} mm/yr`;
    document.getElementById("tl-cr").style.color = r.feSafe ? "var(--teal)" : "var(--coral)";
    document.getElementById("tl-coat").textContent = `${Math.round(S.dftUm)} µm`;
    document.getElementById("tl-coat").style.color = r.coat.col;
    document.getElementById("tl-al").textContent = r.alState.toUpperCase().replace("_", " ");
    document.getElementById("tl-al").style.color = r.alSafe ? "var(--teal)" : "var(--danger)";
  }

  // ---------------------------------------------------------------------------
  // RENDER: ANIMATED 2D OHIO RIVER SUSPENSION BRIDGE PIER + 500x COATING INSET
  // ---------------------------------------------------------------------------
  function renderScene() {
    const r = evaluate();
    ctx.clearRect(0, 0, W, H);

    // Golden-hour Ohio River sky (darkens slightly during winter road-salt storm)
    const skyG = ctx.createLinearGradient(0, 0, 0, 260);
    skyG.addColorStop(0, S.stormActive ? "#0f172a" : "#172554");
    skyG.addColorStop(0.65, S.stormActive ? "#334155" : "#4c3b6b");
    skyG.addColorStop(1, S.stormActive ? "#475569" : "#d97757");
    ctx.fillStyle = skyG; ctx.fillRect(0, 0, W, 260);

    // Suspension bridge deck, towers, & parabolic cables!
    ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(0, 128); ctx.quadraticCurveTo(220, 178, 470, 56); ctx.quadraticCurveTo(680, 175, 860, 108); ctx.stroke();
    ctx.lineWidth = 1.4; ctx.strokeStyle = "rgba(226,232,240,0.45)";
    for (let x = 60; x <= 820; x += 48) {
      ctx.beginPath(); ctx.moveTo(x, 125); ctx.lineTo(x, 186); ctx.stroke();
    }
    // Bridge deck truss
    ctx.fillStyle = "#1e293b"; ctx.fillRect(0, 182, 860, 18);
    ctx.fillStyle = "#f59e0b"; ctx.fillRect(0, 182, 860, 3);

    // Tall Steel Suspension Tower & Submerged Pier (x = 395..545)
    ctx.fillStyle = "#64748b"; ctx.fillRect(428, 52, 84, 132);
    // Main Coated Steel Pier Piling entering the river!
    ctx.fillStyle = "#475569"; ctx.fillRect(380, 198, 180, 220);

    // Coating overlay on steel pier (changes visually with DFT!)
    const coatAlpha = Math.min(0.92, S.dftUm / 200);
    ctx.fillStyle = r.coat.code === "mudcrack" ? `rgba(180, 83, 9, 0.78)` : `rgba(56, 189, 248, ${coatAlpha.toFixed(2)})`;
    ctx.fillRect(376, 198, 188, 220);
    if (r.coat.code === "pinhole") {
      // Glowing rust pinholes where coat is too thin!
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = "#ff7058";
        ctx.beginPath(); ctx.arc(395 + (i * 21) % 150, 220 + (i * 29) % 150, 4.5, 0, Math.PI * 2); ctx.fill();
      }
    } else if (r.coat.code === "mudcrack") {
      // Jagged dark mud-cracks!
      ctx.strokeStyle = "#1e0c0c"; ctx.lineWidth = 2.6;
      for (let i = 0; i < 6; i++) {
        const cx = 400 + i * 26, cy = 228 + (i % 2) * 35;
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + 12, cy + 24); ctx.lineTo(cx - 6, cy + 52); ctx.stroke();
      }
    }

    // Aluminum Deck Conduit clamped beside steel pier!
    ctx.fillStyle = r.alState === "alk_dissolve" ? "#f8fafc" : "#cbd5e1";
    ctx.strokeStyle = S.alIsolated ? "#2ee8a5" : (r.alSafe ? "#38d6ff" : "#ff4769");
    ctx.lineWidth = S.alIsolated ? 4 : 2;
    ctx.fillRect(574, 198, 22, 185); ctx.strokeRect(574, 198, 22, 185);
    ctx.fillStyle = "#fff"; ctx.font = "bold 9.5px SF Mono, monospace"; ctx.textAlign = "left";
    ctx.fillText(S.alIsolated ? "Al CONDUIT (ISOLATED)" : "Al CONDUIT", 602, 232);

    // Animated Ohio River Waterline (y = 258..460)
    const watG = ctx.createLinearGradient(0, 258, 0, H);
    watG.addColorStop(0, "rgba(14, 116, 144, 0.72)");
    watG.addColorStop(1, "rgba(7, 25, 48, 0.94)");
    ctx.fillStyle = watG;
    ctx.beginPath(); ctx.moveTo(0, 258);
    for (let x = 0; x <= W; x += 24) ctx.lineTo(x, 258 + Math.sin(x * 0.035 + S.time * (S.stormActive ? 5 : 2)) * (S.stormActive ? 7 : 3));
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();

    // Particles (rust, H2 bubbles, spray mist)
    S.rust.forEach(p => { ctx.fillStyle = `rgba(238,119,51,${Math.max(0, p.life / 1.3).toFixed(2)})`; ctx.beginPath(); ctx.arc(p.x, p.y, 3.5, 0, Math.PI * 2); ctx.fill(); });
    S.h2Bubbles.forEach(p => { ctx.strokeStyle = `rgba(123,230,255,${Math.max(0, p.life).toFixed(2)})`; ctx.beginPath(); ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2); ctx.stroke(); });
    S.sprayMist.forEach(p => { ctx.fillStyle = `rgba(56,214,255,${Math.max(0, p.life * 1.4).toFixed(2)})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill(); });

    // RIGHT INSET: 500x COATING CROSS-SECTION (PINHOLES vs SPEC vs MUD-CRACKING!)
    const ix = 876, iy = 122, iw = 382, ih = 285;
    ctx.save();
    ctx.fillStyle = "rgba(8, 14, 30, 0.94)";
    ctx.strokeStyle = r.coat.col; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(ix, iy, iw, ih, 16); ctx.fill(); ctx.stroke();

    ctx.fillStyle = "#ffd166"; ctx.font = "bold 11px SF Mono, monospace"; ctx.textAlign = "left";
    ctx.fillText(`500× COATING CROSS-SECTION (${Math.round(S.dftUm)} µm)`, ix + 14, iy + 22);

    // Carbon steel substrate at bottom
    const subY = iy + 188;
    ctx.fillStyle = "#64748b"; ctx.fillRect(ix + 16, subY, iw - 32, 48);
    ctx.fillStyle = "#fff"; ctx.font = "bold 10px SF Mono, monospace";
    ctx.fillText("CARBON STEEL BRIDGE PILING (Fe)", ix + 26, subY + 28);

    // Zinc-rich coating film rising proportionally to dftUm!
    const filmH = Math.min(130, (S.dftUm / 500) * 124);
    if (filmH > 1) {
      ctx.fillStyle = r.coat.code === "mudcrack" ? "#b45309" : "#0ea5e9";
      ctx.fillRect(ix + 16, subY - filmH, iw - 32, filmH);
    }

    // Visual Defect Rendering: Pinholes (<120) vs Mud-Cracks (>380)!
    if (r.coat.code === "pinhole") {
      [ix + 75, ix + 178, ix + 285].forEach(px => {
        ctx.fillStyle = "#081224";
        ctx.fillRect(px - 6, subY - Math.max(12, filmH) - 2, 12, Math.max(14, filmH) + 3);
        ctx.fillStyle = "#ff7058";
        ctx.beginPath(); ctx.arc(px, subY, 8, Math.PI, 0); ctx.fill();
      });
      ctx.fillStyle = "#ff9eb0"; ctx.fillText("⚠ PINHOLES / HOLIDAYS — BARE STEEL EXPOSED!", ix + 16, iy + ih - 24);
    } else if (r.coat.code === "mudcrack") {
      [ix + 95, ix + 215, ix + 310].forEach(px => {
        ctx.strokeStyle = "#080e1c"; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(px, subY - filmH); ctx.lineTo(px + 9, subY - filmH * 0.5); ctx.lineTo(px - 5, subY); ctx.stroke();
      });
      ctx.fillStyle = "#ff9eb0"; ctx.fillText("⚠ CURING STRESS MUD-CRACKS TO STEEL!", ix + 16, iy + ih - 24);
    } else {
      ctx.fillStyle = "#6ef7c7"; ctx.fillText("✓ CONTINUOUS PORE-FREE ZINC BARRIER!", ix + 16, iy + ih - 24);
    }
    ctx.fillStyle = "#b8cce8"; ctx.font = "bold 9.5px SF Mono, monospace";
    ctx.fillText("Spec Window: 150–320 µm (No Pinholes, No Mud-Cracks)", ix + 16, iy + ih - 9);
    ctx.restore();
  }

  function renderScope() {
    const sw = sCv.width, sh = sCv.height;
    sctx.clearRect(0, 0, sw, sh);
    sctx.fillStyle = "#040d14"; sctx.fillRect(0, 0, sw, sh);
    const pad = { l: 42, r: 12, t: 16, b: 22 };
    const pw = sw - pad.l - pad.r, ph = sh - pad.t - pad.b;
    const r = evaluate();

    if (S.scope === "pourbaix") {
      const px = pH => pad.l + ((pH - 2) / 11) * pw;
      const py = E => pad.t + ((0.5 - E) / 2.0) * ph;

      // Fe Immunity (teal) + Fe Passive (blue) + Amphoteric Al Alkaline Danger (red)
      sctx.fillStyle = "rgba(46,232,165,0.16)"; sctx.fillRect(pad.l, py(-0.62), pw, pad.t + ph - py(-0.62));
      sctx.fillStyle = "rgba(56,214,255,0.18)"; sctx.fillRect(px(8.6), pad.t, px(12.2) - px(8.6), py(-0.62) - pad.t);
      if (!S.alIsolated) {
        sctx.fillStyle = "rgba(255,71,105,0.22)";
        sctx.fillRect(px(8.5), pad.t, pad.l + pw - px(8.5), ph);
      }

      // Water H2 evolution line (Line a)
      sctx.setLineDash([5, 4]); sctx.strokeStyle = "#ffd166"; sctx.lineWidth = 1.6;
      sctx.beginPath(); sctx.moveTo(px(2), py(-0.059 * 2)); sctx.lineTo(px(13), py(-0.059 * 13)); sctx.stroke();
      sctx.setLineDash([]);

      // Live Operating Point Dot
      sctx.fillStyle = r.bothSafe ? "#2ee8a5" : "#ff4769";
      sctx.beginPath(); sctx.arc(px(r.effPH), py(r.effE), 6.5, 0, Math.PI * 2); sctx.fill();
      sctx.strokeStyle = "#fff"; sctx.lineWidth = 2; sctx.stroke();

      sctx.strokeStyle = "#52b89a"; sctx.lineWidth = 1.2;
      sctx.beginPath(); sctx.moveTo(pad.l, pad.t); sctx.lineTo(pad.l, pad.t + ph); sctx.lineTo(pad.l + pw, pad.t + ph); sctx.stroke();
      sctx.fillStyle = "#a8ebd6"; sctx.font = "bold 9px SF Mono, monospace"; sctx.textAlign = "left";
      sctx.fillText("FE IMMUNITY", pad.l + 8, py(-0.92));
      sctx.fillStyle = S.alIsolated ? "#6ef7c7" : "#ff9eb0";
      sctx.fillText(S.alIsolated ? "FE PASSIVE (Al ISO)" : "AlO₂⁻ DANGER (pH>8.5)", px(8.65), pad.t + 14);
      sctx.fillStyle = "#ffd166"; sctx.fillText("Line (a): H₂", px(2.4), py(-0.32));
    } else {
      sctx.fillStyle = "#ffd166"; sctx.font = "bold 10px SF Mono, monospace"; sctx.textAlign = "left";
      sctx.fillText(`FARADAY MASS LOSS: ${r.massKgYr.toFixed(0)} kg Fe/yr (${r.crMmYr.toFixed(2)} mm/yr)`, pad.l, pad.t + 16);
      sctx.fillStyle = "#0b1a28"; sctx.fillRect(pad.l, pad.t + 36, pw, 22);
      sctx.fillStyle = r.feSafe ? "#2ee8a5" : "#ff7058";
      sctx.fillRect(pad.l, pad.t + 36, Math.min(pw, (r.crMmYr / 2.0) * pw), 22);
      sctx.fillStyle = "#dbeafe"; sctx.fillText(`Current Density i_corr = ${r.iCorr_uA.toFixed(1)} µA/cm²`, pad.l, pad.t + 82);
      sctx.fillText(`Pier Area = 42 m²  ·  Coating Factor = ×${r.coat.mult.toFixed(2)}`, pad.l, pad.t + 104);
    }
  }

  function renderWave() {
    const ww = wCv.width, wh = wCv.height;
    wctx.clearRect(0, 0, ww, wh); wctx.fillStyle = "#040b18"; wctx.fillRect(0, 0, ww, wh);
    const sp = CorrAudio.isSpeaking();
    for (let i = 0; i < 24; i++) {
      const a = sp ? (6 + Math.abs(Math.sin(S.time * 12 + i * 0.6)) * 18) : 2.5;
      wctx.fillStyle = sp ? "#ffd166" : "#2ee8a5";
      wctx.fillRect(8 + i * 10.6, wh / 2 - a / 2, 6, a);
    }
  }

  let lastT = performance.now();
  function loop(now) {
    const rawDt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    fx.update(rawDt);
    const dt = fx.scaleDt(rawDt);
    if (S.started && !window.__CORR_MODAL_OPEN__) update(dt);
    const sh = fx.getShake();
    ctx.save(); ctx.translate(sh.x, sh.y); renderScene(); ctx.restore();
    fx.drawOverlay(ctx, W, H);
    renderScope(); renderWave();
    requestAnimationFrame(loop);
  }
  renderWorkBay();
  requestAnimationFrame(loop);
})();
