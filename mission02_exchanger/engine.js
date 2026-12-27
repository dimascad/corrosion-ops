// =============================================================================
// CORROSION OPS // MISSION 02: Chemical Heat Exchanger (Vertical Slice Rebuild)
// - Hand-crafted animated 2D shell-and-tube engineering cutaway (no AI backdrop)
// - Live 200x tube-wall microscope inset: O2 diffusion boundary layer δ, Cu2O
//   oxide film, FeOOH inhibitor topcoat, and shear-stripped erosion flakes
// - Stage 1: Hands-on ±20 mV Stern-Geary LPR sweep + mechanism diagnosis
// - Stage 2: Engineering stabilization under a real $240k capital budget
// - Stage 3: 30s reactor thermal spike + inlet O2 scrubber disturbance
// =============================================================================

(function () {
  const cv = document.getElementById("hx-cv");
  const ctx = cv.getContext("2d");
  const sCv = document.getElementById("scope-cv");
  const sctx = sCv.getContext("2d");
  const wCv = document.getElementById("wave-cv");
  const wctx = wCv.getContext("2d");
  const W = cv.width, H = cv.height;
  const fx = CorrFX.create();
  window.toggleTime = () => fx.toggleTime("btn-time");
  window.addEventListener("keydown", e => {
    if (window.__CORR_MODAL_OPEN__ || (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))) return;
    if (e.key.toLowerCase() === "t") fx.toggleTime("btn-time");
  });

  const BUDGET_MAX = 240; // $240k capital budget (forces genuine trade-offs!)

  const TUBES = {
    brass: { name: "Admiralty Brass", short: "Brass", vCrit: 2.1, e0: -0.18, kMult: 1.00, cost: 0,   col: "#d8a84e" },
    cu90:  { name: "90-10 Cu-Ni",     short: "90-10", vCrit: 3.1, e0: -0.10, kMult: 0.94, cost: 85,  col: "#c89f86" },
    cu70:  { name: "70-30 Cu-Ni",     short: "70-30", vCrit: 4.3, e0: -0.04, kMult: 0.90, cost: 155, col: "#b8bec8" }
  };

  const INHIBS = {
    none:     { name: "None",       cost: 0,  vBonus: 0,    desc: "Untreated" },
    anodic:   { name: "Anodic",     cost: 35, vBonus: 0,    desc: "Steepens β_a" },
    cathodic: { name: "Cathodic",   cost: 35, vBonus: 0,    desc: "Drops i_L" },
    feso4:    { name: "FeSO₄ Film", cost: 50, vBonus: 0.55, desc: "FeOOH armor (+0.55 m/s)" }
  };

  const X = {
    started: false,
    stage: 1,            // 1 = LPR sweep + diagnosis, 2 = stabilize under budget, 3 = 30s live surge
    surgeActive: false,
    ended: false,
    scope: "lpr",
    time: 0,
    surgeTime: 0,
    surgeDur: 30,

    // Stage 1 interactive LPR sweep state
    lprSweepMv: -20,
    lprMinVisited: -20,
    lprMaxVisited: -20,
    lprSamples: [],
    lprMeasured: false,
    diagWrong: false,

    // Engineering controls
    tube: "brass",
    flowMs: 2.0,
    deaerator: false,    // $75k — drops dissolved O2 from 8.0 -> 0.9 ppm
    straightener: false, // $40k — smooths inlet turbulence (+0.35 m/s vCrit, +5% duty)
    inhibitor: "none",

    // Live surge events
    heatSpike: false,    // triggers at t=8s
    o2Spike: false,      // triggers at t=17s
    heatAnnounced: false,
    o2Announced: false,

    wallHP: 100,
    trapSpoken: false,

    // Animated physical particles
    tubeStream: [],
    o2Bubbles: [],
    shellFlow: [],
    oxideFlakes: [],
    deaerBubbles: []
  };

  // Seed animated streamlines & particles for the live cutaway
  const TUBE_YS = [156, 194, 232, 270, 308];
  for (let i = 0; i < 65; i++) {
    const lane = i % TUBE_YS.length;
    X.tubeStream.push({ x: 255 + Math.random() * 545, lane, yOff: (Math.random() - 0.5) * 14, len: 14 + Math.random() * 14 });
  }
  for (let i = 0; i < 42; i++) {
    X.o2Bubbles.push({ x: 255 + Math.random() * 545, lane: i % TUBE_YS.length, yOff: (Math.random() - 0.5) * 14, r: 2.0 + Math.random() * 1.6 });
  }
  for (let i = 0; i < 38; i++) {
    X.shellFlow.push({ p: Math.random(), jitter: (Math.random() - 0.5) * 18 });
  }
  for (let i = 0; i < 18; i++) {
    X.deaerBubbles.push({ x: 76 + Math.random() * 54, y: 140 + Math.random() * 170, vy: 28 + Math.random() * 30, r: 2 + Math.random() * 2.2 });
  }

  function calcBudget() {
    return TUBES[X.tube].cost + (X.deaerator ? 75 : 0) + (X.straightener ? 40 : 0) + INHIBS[X.inhibitor].cost;
  }

  function evaluate() {
    const tb = TUBES[X.tube];
    const inh = INHIBS[X.inhibitor];
    const costK = calcBudget();
    const budgetOk = costK <= BUDGET_MAX;

    const vCritEff = tb.vCrit + inh.vBonus + (X.straightener ? 0.35 : 0);
    const heatDiv = X.heatSpike ? 1.15 : 1.0;
    const straightBonus = X.straightener ? 1.05 : 1.0;
    const dutyPct = Math.min(115, Math.round((38 + X.flowMs * 20.5) * tb.kMult * straightBonus / heatDiv));

    // Dissolved O2 concentration (ppm) & boundary-layer thickness δ (mm, shrinks with v^0.65)
    const baseO2 = X.deaerator ? 0.9 : 8.0;
    const o2Ppm = baseO2 + (X.o2Spike ? (X.deaerator ? 1.4 : 3.5) : 0);
    const deltaMm = 0.24 / Math.pow(Math.max(0.5, X.flowMs), 0.65);

    const inhO2Mult = X.inhibitor === "cathodic" ? 0.36 : X.inhibitor === "feso4" ? 0.58 : 1.0;
    const iLim_uA = (o2Ppm / 8.0) * 64 * Math.pow(X.flowMs, 0.65) * inhO2Mult;

    const betaA = X.inhibitor === "anodic" ? 0.145 : X.inhibitor === "feso4" ? 0.125 : 0.065;
    const betaC = X.inhibitor === "cathodic" ? 0.165 : X.inhibitor === "feso4" ? 0.135 : 0.11;

    // Erosion-corrosion when wall shear crosses effective critical velocity
    const eroding = X.flowMs > vCritEff;
    const erosionBoost = eroding ? (1 + (X.flowMs - vCritEff) * 2.5) : 1.0;

    const iAct_uA = (X.inhibitor === "anodic" ? 24 : X.inhibitor === "feso4" ? 42 : 145) * (X.heatSpike ? 1.16 : 1.0);
    const iCorr_uA = Math.min(iLim_uA, iAct_uA) * erosionBoost;
    const ctrlMode = eroding ? "EROSION-CORROSION" : (iLim_uA < iAct_uA ? "O₂ DIFFUSION (i_L)" : "ACTIVATION TAFEL");
    const eCorr = tb.e0 + (X.inhibitor === "anodic" ? 0.11 : X.inhibitor === "cathodic" ? -0.13 : 0) - (eroding ? 0.12 : 0);

    const crMmYr = iCorr_uA * 0.0115;
    const B = (betaA * betaC) / (2.303 * (betaA + betaC));
    const rpOhm = B / Math.max(1e-8, iCorr_uA * 1e-6);

    const dutyOk = dutyPct >= 85;
    const crOk = crMmYr <= 0.15 && !eroding;
    const safe = dutyOk && crOk && budgetOk;
    return {
      tb, inh, costK, budgetOk, vCritEff, dutyPct, o2Ppm, deltaMm,
      iLim_uA, betaA, betaC, eroding, iCorr_uA, ctrlMode, eCorr, crMmYr, B, rpOhm, dutyOk, crOk, safe
    };
  }

  function say(html, clipId = null) {
    document.getElementById("comms-msg").innerHTML = html;
    const isMentor = clipId && CorrAudio.isMentorClip(clipId);
    const bay = document.getElementById("comms-bay");
    bay.classList.toggle("mentor-active", Boolean(isMentor));
    document.getElementById("comms-speaker").textContent = isMentor ? "ANTHONY // LEAD ENGINEER" : "CORR-COMP // PLANT AI";
    document.getElementById("comms-state").textContent = isMentor ? "MENTOR INTERCOM" : "LAB VOICE";
    document.getElementById("comms-state").style.color = isMentor ? "var(--gold)" : "var(--teal)";
    if (clipId) CorrAudio.speak(clipId);
  }

  window.beginMission = function () {
    CorrAudio.sfxWake();
    X.started = true;
    document.getElementById("ov-start").classList.add("hidden");
    renderWorkBay();
    say(
      `<b>Reactor Cooling Loop Live.</b> Hot fluid runs across the shell side while oxygenated seawater cools the copper tubes. Drag the <b>±20 mV LPR sweep</b> to measure baseline polarization resistance R<sub>p</sub>.`,
      "m02_intro"
    );
  };

  window.setScope = function (m) {
    X.scope = m;
    CorrAudio.sfxView();
    document.getElementById("st-tafel").classList.toggle("active", m === "tafel");
    document.getElementById("st-lpr").classList.toggle("active", m === "lpr");
  };

  // Stage 1: Hands-on ±20 mV LPR sweep!
  window.sweepLPR = function (mv) {
    const val = parseFloat(mv);
    X.lprSweepMv = val;
    X.lprMinVisited = Math.min(X.lprMinVisited, val);
    X.lprMaxVisited = Math.max(X.lprMaxVisited, val);
    const r = evaluate();
    // Measured current density i(ΔE) = ΔE / R_p (in µA/cm²) with tiny realistic noise
    const i_uA = (val * 1e-3 / r.rpOhm) * 1e6;
    if (!X.lprSamples.some(pt => Math.abs(pt.mv - val) < 1.8)) {
      X.lprSamples.push({ mv: val, i_uA });
      X.lprSamples.sort((a, b) => a.mv - b.mv);
    }
    const lbl = document.getElementById("lpr-mv-lbl");
    if (lbl) lbl.textContent = `${val >= 0 ? "+" : ""}${val.toFixed(0)} mV`;
    if (!X.lprMeasured && X.lprMinVisited <= -14 && X.lprMaxVisited >= 14 && X.lprSamples.length >= 6) {
      X.lprMeasured = true;
      CorrAudio.sfxLockChime();
      setScope("tafel");
      renderWorkBay();
      say(
        `<b>LPR Locked!</b> Measured R<sub>p</sub> = <b>${Math.round(r.rpOhm)} Ω·cm²</b> → Corrosion Rate = <b>${r.crMmYr.toFixed(2)} mm/yr</b> (5× above limit!). Now look at the <b>Tafel / Evans scope</b> on the right and diagnose what limits the cathodic reaction.`
      );
    }
  };

  window.answerDiag = function (choice) {
    if (choice === "o2") {
      X.stage = 2;
      document.getElementById("step-1").className = "st-chip done";
      document.getElementById("step-2").className = "st-chip active";
      CorrAudio.sfxLockChime();
      renderWorkBay();
      say(
        `<b>Correct — O<sub>2</sub> Diffusion Control (i<sub>L</sub>)!</b> Notice the vertical blue wall on the Evans plot: oxygen transport across boundary layer δ sets the rate. Stabilize <b>Q ≥ 85%</b> and <b>CR ≤ 0.15 mm/yr</b> within your <b>$240k budget</b>.`,
        "m02_lpr_done"
      );
    } else {
      X.diagWrong = true;
      CorrAudio.sfxDeny();
      say(
        `<b>Look closer at the blue cathodic curve!</b> It bends into a vertical wall where current stops increasing with potential—that's the signature of <b>mass-transport limited O<sub>2</sub> diffusion (i<sub>L</sub>)</b>.`
      );
    }
  };

  window.setTube = function (t) { X.tube = t; CorrAudio.sfxInstall(); renderWorkBay(); };
  window.setInhib = function (i) { X.inhibitor = i; CorrAudio.sfxInstall(); renderWorkBay(); };
  window.toggleDeaer = function () { X.deaerator = !X.deaerator; CorrAudio.sfxInstall(); renderWorkBay(); };
  window.toggleStraight = function () { X.straightener = !X.straightener; CorrAudio.sfxInstall(); renderWorkBay(); };

  window.setFlow = function (v) {
    X.flowMs = parseFloat(v);
    const el = document.getElementById("lbl-flow");
    if (el) el.textContent = `${X.flowMs.toFixed(1)} m/s`;
    const r = evaluate();
    if (r.eroding && !X.trapSpoken) {
      X.trapSpoken = true;
      CorrAudio.sfxPinhole();
      if (window.CorrCurriculum) CorrCurriculum.recordMisconception("erosion_corrosion_trap", "m02", `${X.tube} @ ${X.flowMs} m/s`);
      say(
        `<b>Anthony — Erosion-Corrosion on the 200× Wall Inset!</b> Flow (${X.flowMs.toFixed(1)} m/s) exceeded ${r.tb.name}'s effective limit (${r.vCritEff.toFixed(2)} m/s). Turbulent shear is tearing the maroon Cu<sub>2</sub>O film right off the metal—upgrade tubes, add FeSO<sub>4</sub> / flow straightener, or ease flow!`,
        "m02_erosion_trap"
      );
    }
  };

  window.launchSurge = function () {
    const r = evaluate();
    if (!r.safe) {
      CorrAudio.sfxDeny();
      const why = !r.budgetOk ? `over the $240k budget ($${r.costK}k)` : !r.dutyOk ? `cooling duty is below 85% (${r.dutyPct}%)` : `tube corrosion exceeds 0.15 mm/yr or is eroding`;
      say(`<b>Not Ready for Surge:</b> Currently ${why}. Tune your design so Q ≥ 85%, CR ≤ 0.15 mm/yr, and Cost ≤ $240k.`);
      return;
    }
    X.stage = 3;
    X.surgeActive = true;
    X.ended = false;
    X.surgeTime = 0;
    X.heatSpike = false;
    X.o2Spike = false;
    X.heatAnnounced = false;
    X.o2Announced = false;
    X.wallHP = 100;
    document.getElementById("step-2").className = "st-chip done";
    document.getElementById("step-3").className = "st-chip active";
    CorrAudio.sfxDiveStart();
    say(`<b>30s Reactor Surge Started!</b> Watch for mid-run heat spikes and O<sub>2</sub> scrubber upsets—adjust flow live (or press <b>T</b> for 0.1× Time Dilation) without crossing v<sub>crit</sub>!`);
    renderWorkBay();
  };

  window.toggleAudio = function () {
    const n = !CorrAudio.isEnabled();
    if (!n) CorrAudio.sfxClosePanel();
    CorrAudio.setEnabled(n);
    if (n) CorrAudio.sfxWake();
    const b = document.getElementById("btn-audio");
    b.textContent = n ? "AUDIO: ON" : "AUDIO: OFF";
    b.classList.toggle("off", !n);
  };
  window.toggleVoice = function () {
    const n = !CorrAudio.isVoiceOn();
    CorrAudio.setVoice(n);
    if (n) CorrAudio.sfxOpenPanel(); else CorrAudio.sfxClosePanel();
    const b = document.getElementById("btn-voice");
    b.textContent = n ? "VOICE: ON" : "VOICE: OFF";
    b.classList.toggle("off", !n);
  };

  function renderWorkBay() {
    const wb = document.getElementById("work-bay");
    const r = evaluate();

    if (X.stage === 1) {
      wb.innerHTML = `
        <div class="bay-hdr">
          <span>STAGE 1 // HANDS-ON STERN-GEARY LPR MEASUREMENT</span>
          <span style="font-family:var(--mono);font-size:10.5px;color:var(--cyan);">R<sub>p</sub> = B / i<sub>corr</sub></span>
        </div>
        <div class="lpr-box">
          <div class="ctrl-top">
            <span>1. Drag Potentiostat Sweep (−20 mV → +20 mV around E<sub>corr</sub>)</span>
            <span id="lpr-mv-lbl">${X.lprSweepMv >= 0 ? "+" : ""}${X.lprSweepMv.toFixed(0)} mV</span>
          </div>
          <input class="lcars-slider" type="range" min="-20" max="20" step="2" value="${X.lprSweepMv}" oninput="sweepLPR(this.value)" />
          <div style="font-size:11.5px;color:${X.lprMeasured ? 'var(--teal)' : '#cbd5e1'};">
            ${X.lprMeasured
              ? `✓ Sweep complete: R<sub>p</sub> = <b>${Math.round(r.rpOhm)} Ω·cm²</b> → Baseline CR = <b style="color:#ff7058;">${r.crMmYr.toFixed(2)} mm/yr</b> (target ≤ 0.15 mm/yr).`
              : `Sweep smoothly from −20 mV up to +20 mV and watch the linear slope plot on the LPR scope (${X.lprSamples.length}/6 points).`}
          </div>
        </div>
        ${X.lprMeasured ? `
          <div class="lpr-box" style="border-color:rgba(255,170,51,0.65);">
            <div style="font-size:12px;font-weight:800;color:var(--gold);">2. Check the Evans / Tafel plot on the right. Why does the blue cathodic curve go vertical?</div>
            <div class="diag-row">
              <button class="tactile-btn" onclick="answerDiag('pass')">Anodic Passivity</button>
              <button class="tactile-btn" onclick="answerDiag('o2')">O<sub>2</sub> Diffusion Limit (i<sub>L</sub>)</button>
              <button class="tactile-btn" onclick="answerDiag('h2')">H<sub>2</sub> Gas Evolution</button>
            </div>
          </div>
        ` : ""}
      `;
      return;
    }

    wb.innerHTML = `
      <div class="bay-hdr">
        <span>PLANT CONTROLS // FLOW × O<sub>2</sub> DIFFUSION × FILM ARMOR</span>
        <span style="font-family:var(--mono);font-size:10.5px;color:${r.budgetOk ? 'var(--teal)' : 'var(--danger)'};">BUDGET: $${r.costK}k / $${BUDGET_MAX}k</span>
      </div>
      <div class="ctrl-grid">
        <div class="ctrl-card cool">
          <div class="ctrl-top">Cooling Velocity <span id="lbl-flow">${X.flowMs.toFixed(1)} m/s</span></div>
          <input class="lcars-slider" type="range" min="0.8" max="4.8" step="0.1" value="${X.flowMs}" oninput="setFlow(this.value)" />
          <div style="font-family:var(--mono);font-size:9.5px;color:${r.eroding ? '#ff6b81' : 'var(--muted)'};">
            Effective v<sub>crit</sub>: <b>${r.vCritEff.toFixed(2)} m/s</b> · Boundary layer δ: <b>${r.deltaMm.toFixed(2)} mm</b>
          </div>
        </div>
        <div class="ctrl-card">
          <div class="ctrl-top">Tube Alloy <span>$${TUBES[X.tube].cost}k</span></div>
          <div class="btn-row">
            <button class="tactile-btn ${X.tube==='brass'?'on':''}" style="flex:1;" onclick="setTube('brass')">Brass ($0k)</button>
            <button class="tactile-btn ${X.tube==='cu90'?'on':''}" style="flex:1;" onclick="setTube('cu90')">90-10 ($85k)</button>
            <button class="tactile-btn ${X.tube==='cu70'?'on':''}" style="flex:1;" onclick="setTube('cu70')">70-30 ($155k)</button>
          </div>
        </div>
        <div class="ctrl-card">
          <div class="ctrl-top">Inhibitor / Film Dosing <span>$${INHIBS[X.inhibitor].cost}k</span></div>
          <div class="btn-row">
            <button class="tactile-btn ${X.inhibitor==='none'?'on':''}" style="flex:1;" onclick="setInhib('none')">None</button>
            <button class="tactile-btn ${X.inhibitor==='anodic'?'on':''}" style="flex:1;" onclick="setInhib('anodic')">Anodic $35k</button>
            <button class="tactile-btn ${X.inhibitor==='cathodic'?'on':''}" style="flex:1;" onclick="setInhib('cathodic')">Cath $35k</button>
            <button class="tactile-btn ${X.inhibitor==='feso4'?'on':''}" style="flex:1;" onclick="setInhib('feso4')">FeSO<sub>4</sub> $50k</button>
          </div>
        </div>
        <div class="ctrl-card cool">
          <div class="ctrl-top">Process Equipment <span>${X.deaerator ? "Deaer ON" : "8 ppm O₂"}</span></div>
          <div class="btn-row">
            <button class="tactile-btn ${X.deaerator?'on':''}" style="flex:1;" onclick="toggleDeaer()">${X.deaerator ? "✓ O₂ Deaerator" : "O₂ Deaerator ($75k)"}</button>
            <button class="tactile-btn ${X.straightener?'on':''}" style="flex:1;" onclick="toggleStraight()">${X.straightener ? "✓ Flow Vanes" : "Flow Vanes ($40k)"}</button>
          </div>
        </div>
      </div>
      <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:center;gap:10px;">
        <span style="font-family:var(--mono);font-size:10px;color:${r.safe ? 'var(--teal)' : 'var(--gold)'};">
          ${r.safe ? "✓ All targets met (Q ≥ 85%, CR ≤ 0.15, within budget)" : !r.budgetOk ? "⚠ Over $240k budget — mix smarter lower-cost fixes!" : "Tune flow, O₂ deaeration & film protection to hit targets"}
        </span>
        ${X.surgeActive
          ? `<span style="font-family:var(--mono);font-size:11px;font-weight:900;color:var(--coral);">SURGE LIVE — ADJUST FLOW!</span>`
          : `<button class="cta-glow" style="white-space:nowrap;flex-shrink:0;" onclick="launchSurge()">▶ START 30s SURGE</button>`
        }
      </div>
    `;
  }

  function finish(won) {
    X.surgeActive = false;
    X.ended = true;
    const r = evaluate();
    const budgetBonus = Math.max(0, (BUDGET_MAX - r.costK) * 3);
    const score = won ? Math.round(X.wallHP * 10 + budgetBonus) : 0;
    if (window.CorrCurriculum) CorrCurriculum.recordCompletion("m02", score, r.costK, won);
    const ov = document.getElementById("ov-end");
    ov.classList.remove("hidden");
    if (won) {
      CorrAudio.sfxDone();
      CorrAudio.speak("m02_win");
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--teal);letter-spacing:0.12em;">MISSION 02 CERTIFIED // LPR, DIFFUSION &amp; EROSION VERIFIED</div>
        <h2>EXCHANGER <span>STABILIZED</span></h2>
        <p>Survived both the reactor heat spike and O<sub>2</sub> scrubber upset with <b>${Math.round(X.wallHP)}% tube wall integrity</b> at <b>$${r.costK}k</b> capital cost (Score: <b>${score}</b>).</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:10px;">
          <button class="cta-glow" onclick="window.location.href='../mission04_submersible/index.html'">NEXT: M04 RV NERNST ▶</button>
          <button class="cta-glow cyan" onclick="window.location.href='../hq.html'">◀ RETURN TO HQ MAP</button>
        </div>
      `;
    } else {
      CorrAudio.sfxCritical();
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--danger);letter-spacing:0.12em;">TUBE RUPTURE / THERMAL TRIP // FORENSIC REVIEW</div>
        <h2>EXCHANGER <span style="color:var(--danger)">OFFLINE</span></h2>
        <p>During the surge, either turbulent shear stripped the Cu<sub>2</sub>O film or cooling duty fell below 85%. Try <b>90-10 Cu-Ni ($85k) + O<sub>2</sub> Deaerator ($75k) + FeSO<sub>4</sub> ($50k)</b> ($210k total, v<sub>crit</sub> = 3.65 m/s) and trim flow during the heat spike.</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:10px;">
          <button class="cta-glow" onclick="location.reload()">↻ RE-ENGINEER &amp; RETRY</button>
          <button class="cta-glow cyan" onclick="window.location.href='../hq.html'">◀ RETURN TO HQ MAP</button>
        </div>
      `;
    }
  }

  function update(rawDt) {
    if (window.__CORR_MODAL_OPEN__) return;
    if (fx.update(rawDt)) return;
    const dt = fx.scaleDt(rawDt);
    X.time += dt;

    if (X.surgeActive && !X.ended) {
      X.surgeTime += dt;
      if (X.surgeTime >= 8 && !X.heatAnnounced) {
        X.heatSpike = true; X.heatAnnounced = true;
        CorrAudio.sfxDeny();
        say(`<b>⚠ t = 8s: Reactor Heat Spike (+15%)!</b> Cooling duty dropped—nudge coolant velocity up if Q fell under 85%, watching your v<sub>crit</sub> margin!`);
      }
      if (X.surgeTime >= 17 && !X.o2Announced) {
        X.o2Spike = true; X.o2Announced = true;
        CorrAudio.sfxScan();
        say(`<b>⚠ t = 17s: Inlet O<sub>2</sub> Scrubber Upset!</b> Watch the vertical i<sub>L</sub> wall jump right on the Evans plot—keep deaeration or cathodic/FeSO<sub>4</sub> dosing active!`);
      }
    }

    const r = evaluate();
    if (X.surgeActive && !X.ended) {
      if (!r.crOk) X.wallHP = Math.max(0, X.wallHP - dt * (3.8 + r.crMmYr * 4.5));
      if (!r.dutyOk) X.wallHP = Math.max(0, X.wallHP - dt * 5.2);
      if (X.wallHP <= 0) {
        X.surgeActive = false;
        fx.trigger("exchanger_blowout", 540, 230, () => finish(false));
        return;
      } else if (X.surgeTime >= X.surgeDur) {
        finish(true);
      }
    }

    document.getElementById("hud-q").textContent = `${r.dutyPct}%`;
    document.getElementById("hud-q").style.color = r.dutyOk ? "var(--teal)" : "var(--coral)";
    document.getElementById("hud-cap").textContent = `$${r.costK}k / $${BUDGET_MAX}k`;
    document.getElementById("hud-cap").style.color = r.budgetOk ? "var(--gold)" : "var(--danger)";
    document.getElementById("hud-wall").textContent = `${Math.round(X.wallHP)}%`;

    document.getElementById("ph-mode").textContent = X.surgeActive
      ? `SURGE: ${Math.max(0, Math.ceil(X.surgeDur - X.surgeTime))}s LEFT ${X.o2Spike ? "· O₂ UPSET" : X.heatSpike ? "· HEAT SPIKE" : ""}`
      : X.stage === 1 ? "STAGE 1 // BASELINE LPR SWEEP" : "STAGE 2 // ENGINEERING DESIGN";
    document.getElementById("ph-flow").innerHTML = `Flow: ${X.flowMs.toFixed(1)} m/s · O<sub>2</sub>: ${r.o2Ppm.toFixed(1)} ppm`;
    document.getElementById("ph-rp").innerHTML = (X.lprMeasured || X.stage > 1)
      ? `LPR R<sub>p</sub>: ${r.rpOhm > 5000 ? (r.rpOhm / 1000).toFixed(1) + " kΩ·cm²" : Math.round(r.rpOhm) + " Ω·cm²"}`
      : `LPR R<sub>p</sub>: sweep ±20 mV to measure`;

    document.getElementById("led-ctrl").style.background = X.deaerator ? "#2ee8a5" : "#ffaa33";
    document.getElementById("led-eros").style.background = r.eroding ? "#ff4769" : "#2ee8a5";
    document.getElementById("led-duty").style.background = r.dutyOk ? "#2ee8a5" : "#ff7058";

    document.getElementById("tl-ei").textContent = `${r.eCorr.toFixed(2)}V · ${r.iCorr_uA.toFixed(1)}µA`;
    document.getElementById("tl-cr").textContent = `${r.crMmYr.toFixed(2)} mm/yr`;
    document.getElementById("tl-cr").style.color = r.crOk ? "var(--teal)" : "var(--danger)";
    document.getElementById("tl-mode").innerHTML = r.ctrlMode.replace("i_L", "i<sub>L</sub>");

    CorrAudio.updatePhysicsAudio(dt, { pitting: r.eroding ? 0.65 : 0, fizz: 0, stress: (X.surgeActive && !r.dutyOk) ? 0.45 : 0 });

    // Animate particles
    const speed = 55 + X.flowMs * 78;
    X.tubeStream.forEach(s => {
      s.x += dt * speed;
      if (s.x > 805) { s.x = 248; s.yOff = (Math.random() - 0.5) * 14; }
    });
    X.o2Bubbles.forEach(b => {
      b.x += dt * speed * 0.85;
      if (b.x > 805) { b.x = 248; b.yOff = (Math.random() - 0.5) * 14; }
    });
    X.shellFlow.forEach(f => {
      f.p = (f.p + dt * (X.heatSpike ? 0.24 : 0.16)) % 1;
    });
    X.deaerBubbles.forEach(db => {
      db.y -= dt * db.vy * (X.deaerator ? 1.8 : 0.35);
      if (db.y < 125) { db.y = 315; db.x = 74 + Math.random() * 58; }
    });

    // Spawn flying Cu2O oxide flakes in the 200x tube-wall inset when eroding!
    if (r.eroding && Math.random() < dt * 14) {
      X.oxideFlakes.push({
        x: 910 + Math.random() * 210,
        y: 318 - Math.random() * 14,
        vx: 75 + X.flowMs * 24,
        vy: -20 - Math.random() * 45,
        rot: Math.random() * 6,
        life: 1.4
      });
    }
    for (let i = X.oxideFlakes.length - 1; i >= 0; i--) {
      const fl = X.oxideFlakes[i];
      fl.x += fl.vx * dt; fl.y += fl.vy * dt; fl.vy += 12 * dt; fl.rot += 5 * dt; fl.life -= dt;
      if (fl.life <= 0 || fl.x > 1245) X.oxideFlakes.splice(i, 1);
    }
  }

  // ===========================================================================
  // CRISP HAND-CRAFTED 2D SHELL-AND-TUBE ENGINEERING CUTAWAY + 200× WALL INSET
  // ===========================================================================
  function renderScene() {
    const sh = fx.getShake();
    const r = evaluate();
    ctx.save();
    ctx.translate(sh.x, sh.y);

    // Clean technical blueprint background (zero AI noise!)
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#0b1428");
    bg.addColorStop(1, "#070d1b");
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle engineering grid
    ctx.strokeStyle = "rgba(56, 189, 248, 0.065)";
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    // -------------------------------------------------------------------------
    // 1. LEFT: INLINE VACUUM O2 DEAERATION TOWER (x=54..152, y=104..344)
    // -------------------------------------------------------------------------
    ctx.fillStyle = X.deaerator ? "#10283d" : "#111b30";
    ctx.strokeStyle = X.deaerator ? "#2ee8a5" : "#475569";
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(58, 108, 90, 232, [34, 34, 14, 14]); ctx.fill(); ctx.stroke();

    // Water fill inside deaerator
    const dg = ctx.createLinearGradient(0, 145, 0, 336);
    dg.addColorStop(0, X.deaerator ? "rgba(46,232,165,0.22)" : "rgba(56,214,255,0.22)");
    dg.addColorStop(1, "rgba(14,116,144,0.45)");
    ctx.fillStyle = dg;
    ctx.beginPath(); ctx.roundRect(62, 154, 82, 182, [4, 4, 10, 10]); ctx.fill();

    // Vacuum vent pipe at top + stripped O2 bubbles rising out!
    ctx.strokeStyle = X.deaerator ? "#2ee8a5" : "#64748b";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(103, 108); ctx.lineTo(103, 76); ctx.lineTo(138, 76); ctx.stroke();
    ctx.fillStyle = X.deaerator ? "#6ef7c7" : "#94a3b8";
    ctx.font = "bold 10px SF Mono, monospace"; ctx.textAlign = "center";
    ctx.fillText(X.deaerator ? "VACUUM O₂ VENT ON" : "DEAERATOR BYPASSED", 103, 68);
    ctx.fillText(`${r.o2Ppm.toFixed(1)} ppm O₂`, 103, 358);

    X.deaerBubbles.forEach(db => {
      ctx.fillStyle = X.deaerator ? "rgba(110, 247, 199, 0.78)" : "rgba(255, 209, 102, 0.35)";
      ctx.beginPath(); ctx.arc(db.x, db.y, db.r, 0, Math.PI * 2); ctx.fill();
    });

    // Inlet pipe from deaerator into exchanger front channel
    ctx.fillStyle = "#163b54";
    ctx.strokeStyle = "#38d6ff";
    ctx.lineWidth = 2;
    ctx.fillRect(148, 214, 44, 34);
    ctx.strokeRect(148, 214, 44, 34);

    // -------------------------------------------------------------------------
    // 2. CENTER: SHELL-AND-TUBE REACTOR COOLER CUTAWAY (x=192..842, y=108..356)
    // -------------------------------------------------------------------------
    // Outer steel shell casing + bolted flanges
    const shellGrad = ctx.createLinearGradient(240, 108, 800, 108);
    shellGrad.addColorStop(0, X.heatSpike ? "#4d171f" : "#3a1b24");
    shellGrad.addColorStop(0.5, "#281c36");
    shellGrad.addColorStop(1, "#15253e");
    ctx.fillStyle = shellGrad;
    ctx.strokeStyle = "#94a3b8";
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(236, 114, 574, 236, 12); ctx.fill(); ctx.stroke();

    // Hot reactor fluid inlet nozzle (top-left of shell) & cooled outlet (bottom-right)
    ctx.fillStyle = X.heatSpike ? "#ff4769" : "#ee7733";
    ctx.fillRect(284, 72, 46, 44);
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2; ctx.strokeRect(284, 72, 46, 44);
    ctx.fillStyle = "#ffd166"; ctx.font = "bold 10px SF Mono, monospace"; ctx.textAlign = "left";
    ctx.fillText(X.heatSpike ? "HOT REACTOR IN (162 °C!)" : "HOT REACTOR IN (140 °C)", 338, 92);

    ctx.fillStyle = "#3b82f6";
    ctx.fillRect(722, 350, 46, 36);
    ctx.strokeStyle = "#7be6ff"; ctx.strokeRect(722, 350, 46, 36);
    ctx.fillStyle = "#7be6ff"; ctx.textAlign = "right";
    ctx.fillText(`COOLED OUT (${Math.max(58, Math.round(132 - r.dutyPct * 0.62))} °C)`, 712, 374);

    // Shell-side vertical steel baffles (routing hot fluid serpentine across tubes!)
    const baffles = [
      { x: 355, y0: 116, y1: 298 },
      { x: 472, y0: 166, y1: 348 },
      { x: 589, y0: 116, y1: 298 },
      { x: 706, y0: 166, y1: 348 }
    ];
    ctx.fillStyle = "#64748b";
    baffles.forEach(bf => {
      ctx.fillRect(bf.x, bf.y0, 8, bf.y1 - bf.y0);
    });

    // Animated serpentine shell-side hot fluid dots cooling from coral -> blue!
    const pathPts = [
      [307, 112], [307, 326], [412, 326], [412, 138], [530, 138], [530, 326], [648, 326], [648, 138], [745, 138], [745, 352]
    ];
    X.shellFlow.forEach(f => {
      const segs = pathPts.length - 1;
      const idx = Math.min(segs - 1, Math.floor(f.p * segs));
      const frac = f.p * segs - idx;
      const px = pathPts[idx][0] + (pathPts[idx + 1][0] - pathPts[idx][0]) * frac + f.jitter * 0.4;
      const py = pathPts[idx][1] + (pathPts[idx + 1][1] - pathPts[idx][1]) * frac + f.jitter * 0.4;
      ctx.fillStyle = f.p < 0.38 ? "rgba(255, 112, 88, 0.55)" : f.p < 0.72 ? "rgba(255, 170, 51, 0.48)" : "rgba(56, 214, 255, 0.48)";
      ctx.beginPath(); ctx.arc(px, py, 4.2, 0, Math.PI * 2); ctx.fill();
    });

    // Front & rear seawater header plenums + tube sheets
    ctx.fillStyle = "#0e2f44";
    ctx.strokeStyle = "#38d6ff";
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(190, 124, 46, 216, [24, 0, 0, 24]); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.roundRect(810, 124, 38, 216, [0, 24, 24, 0]); ctx.fill(); ctx.stroke();

    // Optional Inlet Flow Straightener vanes inside front plenum
    if (X.straightener) {
      ctx.strokeStyle = "#2ee8a5";
      ctx.lineWidth = 2;
      for (let y = 144; y <= 322; y += 16) {
        ctx.beginPath(); ctx.moveTo(202, y); ctx.lineTo(234, y); ctx.stroke();
      }
    }

    // Thick steel tube sheets
    ctx.fillStyle = "#475569";
    ctx.fillRect(234, 114, 14, 236);
    ctx.fillRect(798, 114, 14, 236);

    // 5 Cutaway Copper-Alloy Cooling Tubes!
    TUBE_YS.forEach(ty => {
      // Tube outer wall (colored by alloy: Brass gold, 90-10 bronze, 70-30 silvery)
      ctx.fillStyle = r.tb.col;
      ctx.fillRect(248, ty - 11, 550, 22);
      // Inner seawater bore
      ctx.fillStyle = r.eroding ? "#2b1622" : "#0b2a3c";
      ctx.fillRect(248, ty - 7.5, 550, 15);
      // Thin maroon Cu2O protective inner film (breaks up & flashes red when eroding!)
      ctx.strokeStyle = r.eroding ? "rgba(255, 71, 105, 0.85)" : (X.inhibitor === "feso4" ? "#f59e0b" : "#b45309");
      ctx.lineWidth = 2;
      ctx.setLineDash(r.eroding ? [6, 8] : []);
      ctx.beginPath();
      ctx.moveTo(248, ty - 7.5); ctx.lineTo(798, ty - 7.5);
      ctx.moveTo(248, ty + 7.5); ctx.lineTo(798, ty + 7.5);
      ctx.stroke();
      ctx.setLineDash([]);
    });

    // Animated coolant streamlines & O2 molecules inside the 5 tubes
    ctx.strokeStyle = r.eroding ? "rgba(255, 110, 130, 0.78)" : "rgba(56, 214, 255, 0.75)";
    ctx.lineWidth = r.eroding ? 2.2 : 1.7;
    X.tubeStream.forEach(s => {
      const y = TUBE_YS[s.lane] + s.yOff * 0.42;
      ctx.beginPath(); ctx.moveTo(s.x, y); ctx.lineTo(s.x - s.len, y); ctx.stroke();
    });

    // Show dissolved O2 dots proportional to actual O2 ppm (9x fewer when deaerated!)
    const visibleO2 = Math.max(4, Math.round((r.o2Ppm / 11.5) * X.o2Bubbles.length));
    ctx.fillStyle = "#ffd166";
    for (let i = 0; i < visibleO2; i++) {
      const b = X.o2Bubbles[i];
      ctx.beginPath(); ctx.arc(b.x, TUBE_YS[b.lane] + b.yOff * 0.4, b.r, 0, Math.PI * 2); ctx.fill();
    }

    // Zoom callout ring on middle tube connecting straight to 200x Microscope Inset!
    ctx.strokeStyle = "#ffd166";
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 4]);
    ctx.strokeRect(722, 218, 44, 28);
    ctx.beginPath(); ctx.moveTo(766, 224); ctx.lineTo(876, 130); ctx.moveTo(766, 240); ctx.lineTo(876, 378); ctx.stroke();
    ctx.setLineDash([]);

    // -------------------------------------------------------------------------
    // 3. RIGHT: 200× TUBE-WALL CROSS-SECTION INSET (x=876..1254, y=108..388)
    //    Visually explains O2 diffusion boundary layer δ, Cu2O film & shear!
    // -------------------------------------------------------------------------
    const ix = 876, iy = 108, iw = 378, ih = 280;
    ctx.save();
    ctx.beginPath(); ctx.roundRect(ix, iy, iw, ih, 14); ctx.clip();

    // Seawater bulk flow region (top)
    const wg = ctx.createLinearGradient(0, iy, 0, iy + 215);
    wg.addColorStop(0, "#0a2a42");
    wg.addColorStop(1, "#0f3b57");
    ctx.fillStyle = wg;
    ctx.fillRect(ix, iy, iw, 220);

    // O2 Diffusion Boundary Layer δ (visibly SHRINKS as flow velocity rises!)
    const blPx = Math.max(18, Math.min(72, r.deltaMm * 250));
    const wallTopY = iy + 214;
    const filmThick = r.eroding ? 4 : (X.inhibitor === "feso4" ? 18 : 13);
    const blTopY = wallTopY - filmThick - blPx;

    ctx.fillStyle = "rgba(56, 214, 255, 0.14)";
    ctx.fillRect(ix, blTopY, iw, blPx);
    ctx.strokeStyle = "rgba(123, 230, 255, 0.72)";
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 5]);
    ctx.beginPath(); ctx.moveTo(ix, blTopY); ctx.lineTo(ix + iw, blTopY); ctx.stroke();
    ctx.setLineDash([]);

    // Boundary layer δ bracket & label
    ctx.fillStyle = "#7be6ff"; ctx.font = "bold 11px SF Mono, monospace"; ctx.textAlign = "left";
    ctx.fillText(`O₂ Diffusion Layer δ = ${r.deltaMm.toFixed(2)} mm`, ix + 12, blTopY - 6);

    // Animated streamlines + turbulent eddies inside 200x inset
    for (let k = 0; k < 6; k++) {
      const sy = iy + 36 + k * 24;
      if (sy > wallTopY - filmThick - 6) continue;
      ctx.strokeStyle = r.eroding ? "rgba(255, 110, 130, 0.65)" : "rgba(123, 230, 255, 0.45)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      for (let px = ix; px <= ix + iw; px += 12) {
        const wave = r.eroding ? Math.sin(px * 0.09 - X.time * 16 + k) * 7 : Math.sin(px * 0.03 - X.time * 4 + k) * 1.6;
        if (px === ix) ctx.moveTo(px, sy + wave); else ctx.lineTo(px, sy + wave);
      }
      ctx.stroke();
    }

    // Protective Cu2O Oxide Film (plus optional FeOOH topcoat!)
    if (!r.eroding) {
      ctx.fillStyle = "#b45309";
      ctx.fillRect(ix, wallTopY - filmThick, iw, filmThick);
      if (X.inhibitor === "feso4") {
        ctx.fillStyle = "#f59e0b";
        ctx.fillRect(ix, wallTopY - filmThick, iw, 5);
      }
    } else {
      // Torn, patchy Cu2O film with exposed bare metal horseshoe pits!
      ctx.fillStyle = "#b45309";
      for (let px = ix; px < ix + iw; px += 52) {
        ctx.fillRect(px, wallTopY - 7, 18, 7);
      }
    }

    // Copper-alloy tube wall substrate at bottom
    ctx.fillStyle = r.tb.col;
    ctx.fillRect(ix, wallTopY, iw, ih - (wallTopY - iy));
    // Carve horseshoe erosion pits into metal when eroding!
    if (r.eroding) {
      ctx.fillStyle = "#3b111c";
      [940, 1045, 1150].forEach(px => {
        ctx.beginPath(); ctx.ellipse(px, wallTopY + 5, 18, 9, 0, 0, Math.PI); ctx.fill();
      });
    }

    // Flying stripped Cu2O flakes!
    ctx.fillStyle = "#d97706";
    X.oxideFlakes.forEach(fl => {
      ctx.save(); ctx.translate(fl.x, fl.y); ctx.rotate(fl.rot);
      ctx.fillRect(-5, -2.5, 10, 5);
      ctx.restore();
    });

    // Clear labels inside 200x inset
    ctx.fillStyle = "rgba(6, 12, 26, 0.82)";
    ctx.fillRect(ix, iy, iw, 26);
    ctx.fillStyle = "#ffd166"; ctx.font = "bold 11px SF Mono, monospace"; ctx.textAlign = "left";
    ctx.fillText(`200× TUBE WALL (${r.tb.name.toUpperCase()})`, ix + 10, iy + 17);

    ctx.fillStyle = "#181008"; ctx.font = "bold 11.5px SF Mono, monospace"; ctx.textAlign = "left";
    ctx.fillText(
      r.eroding ? "⚠ Cu₂O FILM STRIPPED — BARE ALLOY PITTING!"
      : X.inhibitor === "feso4" ? "✓ Intact Cu₂O + FeOOH Protective Film"
      : "✓ Intact Cu₂O Oxide Film",
      ix + 12, wallTopY + 38
    );
    ctx.restore();

    // Inset outer border
    ctx.strokeStyle = r.eroding ? "#ff4769" : "#ffd166";
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(ix, iy, iw, ih, 14); ctx.stroke();

    // Bottom clean status caption bar under cutaway
    ctx.fillStyle = "rgba(9, 14, 32, 0.9)";
    ctx.strokeStyle = r.safe ? "#2ee8a5" : "#ff7058";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(236, 396, 574, 42, 11); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.font = "bold 11.5px SF Mono, monospace"; ctx.textAlign = "center";
    ctx.fillText(`${r.tb.name.toUpperCase()} · DUTY ${r.dutyPct}% · CR ${r.crMmYr.toFixed(2)} mm/yr · COST $${r.costK}k`, 523, 413);
    ctx.fillStyle = r.eroding ? "#ff6b81" : r.safe ? "#2ee8a5" : "#ffd166";
    ctx.fillText(
      r.eroding ? `SHEAR > v_crit (${r.vCritEff.toFixed(2)} m/s) — EROSION-CORROSION!`
      : r.safe ? "✓ THERMAL DUTY, CORROSION RATE & BUDGET LOCKED"
      : `RATE CONTROL: ${r.ctrlMode}`,
      523, 430
    );

    ctx.restore();
    fx.drawOverlay(ctx, W, H);
  }

  function renderScope() {
    const sw = sCv.width, sh = sCv.height;
    sctx.clearRect(0, 0, sw, sh);
    sctx.fillStyle = "#041214"; sctx.fillRect(0, 0, sw, sh);
    const pad = { l: 44, r: 16, t: 16, b: 26 };
    const pw = sw - pad.l - pad.r, ph = sh - pad.t - pad.b;
    const r = evaluate();

    if (X.scope === "tafel") {
      const ix = logI => pad.l + ((logI + 7) / 5) * pw;
      const ey = e => pad.t + ((0.5 - e) / 1.1) * ph;

      const logICorr = Math.max(-6.8, Math.min(-2.2, Math.log10(r.iCorr_uA * 1e-6)));
      const logILim  = Math.max(-6.6, Math.min(-2.2, Math.log10(r.iLim_uA * 1e-6)));

      // Anodic Tafel line
      sctx.strokeStyle = "#ee7733"; sctx.lineWidth = 2.5;
      sctx.beginPath();
      sctx.moveTo(ix(logICorr - 1.5), ey(r.eCorr - 1.5 * r.betaA));
      sctx.lineTo(ix(logICorr + 1.8), ey(r.eCorr + 1.8 * r.betaA));
      sctx.stroke();

      // Cathodic ORR line bending into VERTICAL O2 diffusion wall i_L!
      sctx.strokeStyle = "#38d6ff"; sctx.lineWidth = 2.5;
      sctx.beginPath();
      sctx.moveTo(ix(logILim - 2.2), ey(r.eCorr + 2.2 * r.betaC));
      sctx.lineTo(ix(logILim), ey(r.eCorr + 0.08));
      sctx.lineTo(ix(logILim), ey(-0.55));
      sctx.stroke();

      sctx.fillStyle = "#38d6ff"; sctx.font = "bold 10px SF Mono, monospace"; sctx.textAlign = "center";
      sctx.fillText("i_L (O₂)", ix(logILim), pad.t + 12);

      sctx.fillStyle = r.crOk ? "#2ee8a5" : "#ff4769";
      sctx.beginPath(); sctx.arc(ix(logICorr), ey(r.eCorr), 6, 0, Math.PI * 2); sctx.fill();
      sctx.strokeStyle = "#fff"; sctx.lineWidth = 2; sctx.stroke();

      sctx.strokeStyle = "#2b695e"; sctx.strokeRect(pad.l, pad.t, pw, ph);
      sctx.fillStyle = "#96e6d3"; sctx.fillText("log i (A/cm²) — Tafel βa / βc & O₂ Diffusion i_L", pad.l + pw / 2, sh - 7);
    } else {
      // Interactive Stern-Geary LPR plot (±20 mV around E_corr)
      const mx = pad.l + pw / 2, my = pad.t + ph / 2;
      // Axes through (0, E_corr)
      sctx.strokeStyle = "rgba(148, 163, 184, 0.3)"; sctx.lineWidth = 1;
      sctx.beginPath(); sctx.moveTo(pad.l, my); sctx.lineTo(pad.l + pw, my); sctx.moveTo(mx, pad.t); sctx.lineTo(mx, pad.t + ph); sctx.stroke();

      const iMax = Math.max(15, (0.02 / r.rpOhm) * 1e6 * 1.35);
      const px = iVal => mx + (iVal / iMax) * (pw * 0.44);
      const py = mv => my - (mv / 22) * (ph * 0.42);

      // True linear polarization line
      if (X.lprMeasured || X.stage > 1) {
        sctx.strokeStyle = r.crOk ? "#2ee8a5" : "#ee7733"; sctx.lineWidth = 2.6;
        sctx.beginPath();
        sctx.moveTo(px((-0.02 / r.rpOhm) * 1e6), py(-20));
        sctx.lineTo(px((0.02 / r.rpOhm) * 1e6), py(20));
        sctx.stroke();
      }

      // Live swept measurement points from player's Stage 1 drag!
      X.lprSamples.forEach(pt => {
        sctx.fillStyle = "#38d6ff";
        sctx.beginPath(); sctx.arc(px(pt.i_uA), py(pt.mv), 3.6, 0, Math.PI * 2); sctx.fill();
      });

      // Live cursor dot at current sweep mV in Stage 1
      if (X.stage === 1) {
        const curI = (X.lprSweepMv * 1e-3 / r.rpOhm) * 1e6;
        sctx.fillStyle = "#ffd166";
        sctx.beginPath(); sctx.arc(px(curI), py(X.lprSweepMv), 5.5, 0, Math.PI * 2); sctx.fill();
      }

      sctx.fillStyle = "#6ef7c7"; sctx.font = "bold 10px SF Mono, monospace"; sctx.textAlign = "left";
      sctx.fillText(
        (X.lprMeasured || X.stage > 1)
          ? `B = ${(r.B * 1000).toFixed(1)} mV  |  R_p = ${Math.round(r.rpOhm)} Ω·cm²`
          : "Drag −20 mV → +20 mV to measure LPR slope R_p",
        pad.l + 6, pad.t + 14
      );
      sctx.strokeStyle = "#2b695e"; sctx.strokeRect(pad.l, pad.t, pw, ph);
      sctx.fillStyle = "#96e6d3"; sctx.textAlign = "center";
      sctx.fillText("Current Δi (µA/cm²)  vs.  ΔE = ±20 mV around E_corr", pad.l + pw / 2, sh - 7);
    }
  }

  function renderWaveform() {
    const ww = wCv.width, wh = wCv.height;
    wctx.clearRect(0, 0, ww, wh);
    wctx.fillStyle = "#080d1d"; wctx.fillRect(0, 0, ww, wh);
    const amp = CorrAudio.getSpeakingAmp(), isMentor = CorrAudio.getSpeaker() === "mentor";
    const bars = 28, bw = (ww - 16) / bars;
    for (let i = 0; i < bars; i++) {
      const env = Math.sin((i / (bars - 1)) * Math.PI);
      const h = 2.5 + Math.sin(X.time * 3 + i * 0.5) * 1.8 + amp * env * (11 + Math.abs(Math.sin(X.time * 18 + i)) * 16);
      wctx.fillStyle = amp > 0.08 ? (isMentor ? "#ffaa33" : "#ff7058") : (isMentor ? "#ffaa33" : "#2ee8a5");
      wctx.fillRect(8 + i * bw, (wh - h) / 2, bw - 2.5, h);
    }
  }

  renderWorkBay();
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    renderScene();
    renderScope();
    renderWaveform();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
