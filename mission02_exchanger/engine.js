// =============================================================================
// CORROSION OPS // MISSION 02: Chemical Heat Exchanger
// McCafferty Ch. 4–5: Mixed Potential, Tafel βa/βc, O2 Diffusion i_L, LPR, Erosion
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

  const bgImg = new Image();
  let bgReady = false;
  bgImg.onload = () => { bgReady = true; };
  bgImg.src = "../assets/heat_exchanger_bg.jpg";

  const TUBES = {
    brass: { name: "Admiralty Brass", vCrit: 2.1, e0: -0.18, kMult: 1.0 },
    cu90:  { name: "90-10 Cu-Ni",     vCrit: 3.1, e0: -0.10, kMult: 0.94 },
    cu70:  { name: "70-30 Cu-Ni",     vCrit: 4.3, e0: -0.04, kMult: 0.90 }
  };

  const X = {
    started: false,
    surgeActive: false,
    ended: false,
    scope: "tafel",
    time: 0,
    surgeTime: 0,
    surgeDur: 25,

    tube: "brass",
    flowMs: 2.0,         // Cooling water velocity (0.6 .. 5.2 m/s)
    deaerator: false,    // Drops dissolved O2 from 8.0 -> 0.8 ppm!
    inhibitor: "none",   // "none" | "anodic" | "cathodic" | "mixed"

    wallHP: 100,
    trapSpoken: false,
    droplets: []
  };

  for (let i = 0; i < 45; i++) {
    X.droplets.push({ x: 250 + Math.random() * 720, y: 165 + Math.random() * 145, r: 2 + Math.random() * 2.5 });
  }

  function evaluate() {
    const tb = TUBES[X.tube];
    const surgeBoost = X.surgeActive ? 1.22 : 1.0;
    const dutyPct = Math.min(115, Math.round((38 + X.flowMs * 20.5) * tb.kMult / (X.surgeActive ? 1.12 : 1.0)));

    // Dissolved O2 limiting diffusion current density i_L (µA/cm²) scales with O2 * v^0.65!
    const o2Ppm = X.deaerator ? 0.9 : 8.0;
    const iLim_uA = (o2Ppm / 8.0) * 62 * Math.pow(X.flowMs, 0.65) * surgeBoost * (X.inhibitor === "cathodic" || X.inhibitor === "mixed" ? 0.38 : 1.0);

    // Anodic Tafel slope βa (V/dec) & Cathodic βc
    const betaA = X.inhibitor === "anodic" || X.inhibitor === "mixed" ? 0.14 : 0.065;
    const betaC = X.inhibitor === "cathodic" || X.inhibitor === "mixed" ? 0.16 : 0.11;

    // Erosion-Corrosion! Exceeding tube's critical shear velocity strips Cu2O film!
    const eroding = X.flowMs > tb.vCrit;
    const erosionBoost = eroding ? (1 + (X.flowMs - tb.vCrit) * 2.4) : 1.0;

    // Mixed potential intersection (activation vs O2 diffusion controlled)
    const iAct_uA = (X.inhibitor === "anodic" || X.inhibitor === "mixed" ? 18 : 75) * surgeBoost;
    let iCorr_uA = Math.min(iLim_uA, iAct_uA) * erosionBoost;
    const ctrlMode = eroding ? "EROSION-CORROSION!" : (iLim_uA < iAct_uA ? "O₂ DIFFUSION (i_L)" : "ACTIVATION TAFEL");
    const eCorr = tb.e0 + (X.inhibitor === "anodic" ? 0.12 : X.inhibitor === "cathodic" ? -0.14 : 0) - (eroding ? 0.12 : 0);

    // Faraday CR for Copper alloy (~0.0116 * i_uA mm/yr)
    const crMmYr = iCorr_uA * 0.0115;
    // Stern-Geary B = (βa * βc) / (2.303 * (βa + βc))
    const B = (betaA * betaC) / (2.303 * (betaA + betaC));
    const rpOhm = B / Math.max(1e-8, iCorr_uA * 1e-6);

    const dutyOk = dutyPct >= 85;
    const crOk = crMmYr <= 0.15 && !eroding;
    const safe = dutyOk && crOk;
    return { tb, dutyPct, o2Ppm, iLim_uA, betaA, betaC, eroding, iCorr_uA, ctrlMode, eCorr, crMmYr, B, rpOhm, dutyOk, crOk, safe };
  }

  function say(html, clipId = null) {
    document.getElementById("comms-msg").innerHTML = html;
    const isMentor = clipId && CorrAudio.isMentorClip(clipId);
    const bay = document.getElementById("comms-bay");
    bay.classList.toggle("mentor-active", Boolean(isMentor));
    document.getElementById("comms-speaker").textContent = isMentor ? "ANTHONY // LEAD ENGINEER" : "CORR-COMP // PLANT AI";
    document.getElementById("comms-state").textContent = isMentor ? "MENTOR INTERCOM" : "af_alloy";
    document.getElementById("comms-state").style.color = isMentor ? "var(--gold)" : "var(--teal)";
    if (clipId) CorrAudio.speak(clipId);
  }

  window.beginMission = function () {
    CorrAudio.sfxWake();
    X.started = true;
    document.getElementById("ov-start").classList.add("hidden");
    document.getElementById("step-1").className = "st-chip done";
    document.getElementById("step-2").className = "st-chip active";
    renderWorkBay();
    say(
      `<b>Exchanger Online!</b> Cooling duty is too low—raise flow velocity to reach <b>85% duty</b>, but watch the tube's <b>critical velocity</b> and the <b>O₂ limiting current (i<sub>L</sub>)</b> on the Tafel scope!`,
      "m02_intro"
    );
  };

  window.setScope = function (m) {
    X.scope = m;
    CorrAudio.sfxView();
    document.getElementById("st-tafel").classList.toggle("active", m === "tafel");
    document.getElementById("st-lpr").classList.toggle("active", m === "lpr");
  };

  window.setTube = function (t) { X.tube = t; CorrAudio.sfxInstall(); renderWorkBay(); };
  window.setInhib = function (i) { X.inhibitor = i; CorrAudio.sfxInstall(); renderWorkBay(); };
  window.toggleDeaer = function () { X.deaerator = !X.deaerator; CorrAudio.sfxInstall(); renderWorkBay(); };
  window.setFlow = function (v) {
    X.flowMs = parseFloat(v);
    const el = document.getElementById("lbl-flow");
    if (el) el.textContent = `${X.flowMs.toFixed(1)} m/s`;
    const r = evaluate();
    if (r.eroding && !X.trapSpoken) {
      X.trapSpoken = true;
      CorrAudio.sfxPinhole();
      if (window.CorrCurriculum) CorrCurriculum.recordMisconception("erosion_corrosion_trap", "m02", `${X.tube} @ ${X.flowMs} m/s`);
      say(`<b>Anthony (Mentor) — EROSION-CORROSION!</b> You just crossed ${r.tb.name}'s critical velocity (${r.tb.vCrit} m/s)! Fluid shear is stripping the protective Cu₂O scale right off the tube walls—upgrade to Cu-Ni tubes or moderate flow!`, "m02_erosion_trap");
    }
  };

  window.launchSurge = function () {
    const r = evaluate();
    if (!r.safe) {
      CorrAudio.sfxDeny();
      say(`<b>Not Ready for Peak Surge!</b> Hit both <b>Cooling Duty ≥ 85%</b> AND <b>Corrosion Rate ≤ 0.15 mm/yr</b> (zero erosion-corrosion) before starting the reactor surge.`);
      return;
    }
    X.surgeActive = true;
    X.ended = false;
    X.surgeTime = 0;
    X.wallHP = 100;
    document.getElementById("step-2").className = "st-chip done";
    document.getElementById("step-3").className = "st-chip active";
    CorrAudio.sfxDiveStart();
    say(`<b>REACTOR PEAK LOAD SURGE!</b> Heat load just jumped—trim flow velocity if duty dips below 85%, without crossing your tube alloy's erosion limit!`);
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
    document.getElementById("work-bay").innerHTML = `
      <div class="bay-hdr">
        <span>HEAT EXCHANGER KINETICS // FLOW × O₂ DIFFUSION × INHIBITORS</span>
        <span style="font-family:var(--mono);font-size:10px;color:var(--cyan);">KEEP Q ≥ 85% &amp; CR ≤ 0.15 mm/yr</span>
      </div>
      <div class="ctrl-grid">
        <div class="ctrl-card cool">
          <div class="ctrl-top">Cooling Water Velocity <span id="lbl-flow">${X.flowMs.toFixed(1)} m/s</span></div>
          <input class="lcars-slider" type="range" min="0.6" max="5.2" step="0.1" value="${X.flowMs}" oninput="setFlow(this.value)" />
          <div style="font-family:var(--mono);font-size:9px;color:var(--muted);">Critical velocity (${TUBES[X.tube].name}): ${TUBES[X.tube].vCrit} m/s</div>
        </div>
        <div class="ctrl-card">
          <div class="ctrl-top">Tube Bundle Alloy <span>${TUBES[X.tube].name}</span></div>
          <div class="btn-row">
            <button class="tactile-btn ${X.tube==='brass'?'on':''}" style="flex:1;" onclick="setTube('brass')">Brass (2.1)</button>
            <button class="tactile-btn ${X.tube==='cu90'?'on':''}" style="flex:1;" onclick="setTube('cu90')">90-10 CuNi (3.1)</button>
            <button class="tactile-btn ${X.tube==='cu70'?'on':''}" style="flex:1;" onclick="setTube('cu70')">70-30 CuNi (4.3)</button>
          </div>
        </div>
        <div class="ctrl-card">
          <div class="ctrl-top">Chemical Inhibitor (Shifts βa / βc) <span>${X.inhibitor.toUpperCase()}</span></div>
          <div class="btn-row">
            <button class="tactile-btn ${X.inhibitor==='none'?'on':''}" style="flex:1;" onclick="setInhib('none')">None</button>
            <button class="tactile-btn ${X.inhibitor==='anodic'?'on':''}" style="flex:1;" onclick="setInhib('anodic')">Anodic</button>
            <button class="tactile-btn ${X.inhibitor==='cathodic'?'on':''}" style="flex:1;" onclick="setInhib('cathodic')">Cathodic</button>
            <button class="tactile-btn ${X.inhibitor==='mixed'?'on':''}" style="flex:1;" onclick="setInhib('mixed')">Mixed</button>
          </div>
        </div>
        <div class="ctrl-card cool">
          <div class="ctrl-top">Vacuum O₂ Deaeration <span>${X.deaerator ? "0.9 ppm O₂" : "8.0 ppm O₂"}</span></div>
          <button class="tactile-btn ${X.deaerator?'on':''}" onclick="toggleDeaer()">
            ${X.deaerator ? "✓ DEAERATOR ACTIVE (DROPS i_L 9×)" : "ENGAGE O₂ DEAERATION TOWER"}
          </button>
        </div>
      </div>
      <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:center;">
        <span style="font-family:var(--mono);font-size:10px;color:var(--gold);">Watch i<sub>L</sub> shift left on the Tafel plot when you deaerate →</span>
        ${X.surgeActive
          ? `<span style="font-family:var(--mono);font-size:11px;font-weight:900;color:var(--coral);">PEAK SURGE ACTIVE...</span>`
          : `<button class="cta-glow" onclick="launchSurge()">LAUNCH 25s REACTOR SURGE ▶</button>`
        }
      </div>
    `;
  }

  function finish(won) {
    X.surgeActive = false;
    X.ended = true;
    const score = won ? Math.round(X.wallHP * 11) : 0;
    if (window.CorrCurriculum) CorrCurriculum.recordCompletion("m02", score, 0, won);
    const ov = document.getElementById("ov-end");
    ov.classList.remove("hidden");
    if (won) {
      CorrAudio.sfxDone();
      CorrAudio.speak("m02_win");
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--teal);letter-spacing:0.12em;">MISSION 02 CERTIFIED // KINETICS &amp; LPR VERIFIED</div>
        <h2>EXCHANGER <span>OPTIMIZED!</span></h2>
        <p>You held reactor cooling above 85% through peak surge with <b>${Math.round(X.wallHP)}% tube wall integrity</b> (Score: <b>${score}</b>)—mastering O₂ mass-transport control, Tafel slopes, and critical erosion velocity!</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:10px;">
          <button class="cta-glow" onclick="window.location.href='../mission04_submersible/index.html'">NEXT: M04 RV NERNST ▶</button>
          <button class="cta-glow cyan" onclick="window.location.href='../hq.html'">◀ RETURN TO HQ MAP</button>
        </div>
      `;
    } else {
      CorrAudio.sfxCritical();
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--danger);letter-spacing:0.12em;">TUBE RUPTURE / OVERHEAT // FORENSIC REVIEW</div>
        <h2>EXCHANGER <span style="color:var(--danger)">OFFLINE</span></h2>
        <p>Either high flow stripped the Cu₂O film via erosion-corrosion or cooling duty dropped below 85% during the surge! Pair <b>70-30 Cu-Ni</b> with <b>Deaeration + Mixed Inhibitor</b> around <b>3.2 m/s</b>.</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:10px;">
          <button class="cta-glow" onclick="location.reload()">↻ RE-TUNE &amp; RETRY</button>
          <button class="cta-glow cyan" onclick="window.location.href='../hq.html'">◀ RETURN TO HQ MAP</button>
        </div>
      `;
    }
  }

  function update(rawDt) {
    if (fx.update(rawDt)) return;
    const dt = fx.scaleDt(rawDt);
    X.time += dt;
    const r = evaluate();

    if (X.surgeActive && !X.ended) {
      X.surgeTime += dt;
      if (!r.crOk) X.wallHP = Math.max(0, X.wallHP - dt * (3.5 + r.crMmYr * 4));
      if (!r.dutyOk) X.wallHP = Math.max(0, X.wallHP - dt * 5.0);
      if (X.wallHP <= 0) {
        X.surgeActive = false;
        fx.trigger("exchanger_blowout", 620, 235, () => finish(false));
        return;
      } else if (X.surgeTime >= X.surgeDur) finish(true);
    }

    document.getElementById("hud-q").textContent = `${r.dutyPct}%`;
    document.getElementById("hud-q").style.color = r.dutyOk ? "var(--teal)" : "var(--coral)";
    document.getElementById("hud-wall").textContent = `${Math.round(X.wallHP)}%`;
    document.getElementById("ph-mode").textContent = X.surgeActive ? `PEAK SURGE: ${Math.max(0, Math.ceil(X.surgeDur - X.surgeTime))}s LEFT` : "PROCESS LOOP // STEADY STATE";
    document.getElementById("ph-flow").textContent = `Flow: ${X.flowMs.toFixed(1)} m/s · O₂: ${r.o2Ppm} ppm`;
    document.getElementById("ph-rp").textContent = `LPR R_p: ${r.rpOhm > 5000 ? (r.rpOhm / 1000).toFixed(1) + " kΩ·cm²" : Math.round(r.rpOhm) + " Ω·cm²"}`;

    document.getElementById("led-ctrl").style.background = X.deaerator ? "#2ee8a5" : "#ffaa33";
    document.getElementById("led-eros").style.background = r.eroding ? "#ff4769" : "#2ee8a5";
    document.getElementById("led-duty").style.background = r.dutyOk ? "#2ee8a5" : "#ff7058";

    document.getElementById("tl-ei").textContent = `${r.eCorr.toFixed(2)}V · ${r.iCorr_uA.toFixed(1)}µA`;
    document.getElementById("tl-cr").textContent = `${r.crMmYr.toFixed(2)} mm/yr`;
    document.getElementById("tl-cr").style.color = r.crOk ? "var(--teal)" : "var(--danger)";
    document.getElementById("tl-mode").textContent = r.ctrlMode;

    CorrAudio.updatePhysicsAudio(dt, { pitting: r.eroding ? 0.65 : 0, fizz: 0, stress: r.dutyOk ? 0 : 0.45 });

    X.droplets.forEach(d => {
      d.x += dt * (45 + X.flowMs * 58);
      if (d.x > 980) { d.x = 240; d.y = 165 + Math.random() * 145; }
    });
  }

  function renderScene() {
    const sh = fx.getShake();
    ctx.save();
    ctx.translate(sh.x, sh.y);
    if (bgReady) ctx.drawImage(bgImg, -16, -12, W + 32, H + 24);
    else { ctx.fillStyle = "#161a32"; ctx.fillRect(0, 0, W, H); }
    const r = evaluate();

    // Animated coolant flow streaks moving at actual selected velocity!
    ctx.strokeStyle = r.eroding ? "rgba(255, 95, 110, 0.72)" : "rgba(56, 214, 255, 0.62)";
    ctx.lineWidth = r.eroding ? 2.8 : 2;
    X.droplets.forEach(d => {
      ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - (10 + X.flowMs * 5), d.y); ctx.stroke();
    });

    // Status overlay pill right over the tube bundle
    ctx.fillStyle = "rgba(9, 14, 34, 0.86)";
    ctx.strokeStyle = r.safe ? "#2ee8a5" : "#ff7058";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(455, 365, 370, 44, 12); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.font = "bold 11px SF Mono, monospace"; ctx.textAlign = "center";
    ctx.fillText(`${r.tb.name.toUpperCase()} BUNDLE · DUTY ${r.dutyPct}% · ${r.crMmYr.toFixed(2)} mm/yr`, 640, 383);
    ctx.fillStyle = r.eroding ? "#ff4769" : r.safe ? "#2ee8a5" : "#ffaa33";
    ctx.fillText(r.eroding ? "⚠ SHEAR STRIPPING Cu₂O FILM (EROSION-CORROSION)!" : r.safe ? "✓ OPTIMAL KINETICS & THERMAL DUTY LOCKED" : `CONTROL: ${r.ctrlMode}`, 640, 400);
    ctx.restore();
    fx.drawOverlay(ctx, W, H);
  }

  function renderScope() {
    const sw = sCv.width, sh = sCv.height;
    sctx.clearRect(0, 0, sw, sh);
    sctx.fillStyle = "#041214"; sctx.fillRect(0, 0, sw, sh);
    const pad = { l: 44, r: 16, t: 14, b: 26 };
    const pw = sw - pad.l - pad.r, ph = sh - pad.t - pad.b;
    const r = evaluate();

    if (X.scope === "tafel") {
      // Log i (-7 to -2 A/cm²) -> x, E (-0.6 to +0.5 V) -> y
      const ix = logI => pad.l + ((logI + 7) / 5) * pw;
      const ey = e => pad.t + ((0.5 - e) / 1.1) * ph;

      const logICorr = Math.max(-6.8, Math.min(-2.2, Math.log10(r.iCorr_uA * 1e-6)));
      const logILim  = Math.max(-6.6, Math.min(-2.2, Math.log10(r.iLim_uA * 1e-6)));

      // Anodic Tafel line (Orange #EE7733, slope +βa)
      sctx.strokeStyle = "#ee7733"; sctx.lineWidth = 2.4;
      sctx.beginPath();
      sctx.moveTo(ix(logICorr - 1.5), ey(r.eCorr - 1.5 * r.betaA));
      sctx.lineTo(ix(logICorr + 1.8), ey(r.eCorr + 1.8 * r.betaA));
      sctx.stroke();

      // Cathodic ORR line (Blue #0099EE, bends into VERTICAL O2 limiting current i_L!)
      sctx.strokeStyle = "#38d6ff"; sctx.lineWidth = 2.4;
      sctx.beginPath();
      sctx.moveTo(ix(logILim - 2.2), ey(r.eCorr + 2.2 * r.betaC));
      sctx.lineTo(ix(logILim), ey(r.eCorr + 0.08));
      sctx.lineTo(ix(logILim), ey(-0.55));
      sctx.stroke();

      // i_L vertical callout
      sctx.fillStyle = "#38d6ff"; sctx.font = "bold 9px SF Mono, monospace"; sctx.textAlign = "center";
      sctx.fillText(`i_L (O₂)`, ix(logILim), pad.t + 12);

      // Intersection dot (E_corr, i_corr)
      sctx.fillStyle = r.crOk ? "#2ee8a5" : "#ff4769";
      sctx.beginPath(); sctx.arc(ix(logICorr), ey(r.eCorr), 6, 0, Math.PI * 2); sctx.fill();
      sctx.strokeStyle = "#fff"; sctx.lineWidth = 2; sctx.stroke();

      sctx.strokeStyle = "#2b695e"; sctx.strokeRect(pad.l, pad.t, pw, ph);
      sctx.fillStyle = "#96e6d3"; sctx.fillText("log i (A/cm²) — Tafel βa/βc & Vertical O₂ Diffusion i_L", pad.l + pw / 2, sh - 7);
    } else {
      // Stern-Geary LPR Slope
      const slopeVis = Math.max(0.14, Math.min(0.86, 2200 / (r.rpOhm + 2200)));
      const mx = pad.l + pw / 2, my = pad.t + ph / 2;
      sctx.strokeStyle = r.crOk ? "#2ee8a5" : "#ee7733"; sctx.lineWidth = 2.8;
      sctx.beginPath();
      sctx.moveTo(mx - pw * 0.36 * slopeVis, my + ph * 0.36);
      sctx.lineTo(mx + pw * 0.36 * slopeVis, my - ph * 0.36);
      sctx.stroke();
      sctx.fillStyle = "#6ef7c7"; sctx.font = "bold 10px SF Mono, monospace"; sctx.textAlign = "left";
      sctx.fillText(`STERN-GEARY: B = ${(r.B * 1000).toFixed(1)} mV  |  R_p = ${Math.round(r.rpOhm)} Ω·cm²`, pad.l + 6, pad.t + 16);
      sctx.fillStyle = "#ffd166";
      sctx.fillText(`Steeper Slope = Higher R_p = Lower Corrosion Rate!`, pad.l + 6, sh - pad.b - 8);
      sctx.strokeStyle = "#2b695e"; sctx.strokeRect(pad.l, pad.t, pw, ph);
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
      const h = 2.5 + Math.sin(X.time * 3 + i * 0.5) * 1.8 + amp * env * (12 + Math.abs(Math.sin(X.time * 18 + i)) * 18);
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
