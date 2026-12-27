// =============================================================================
// CORROSION OPS // MISSION 10: Jet Landing Gear — Urea/Cl- Hydrogen Embrittlement
// Ultra-High-Strength 300M vs AerMet 100, Cd vs LHE Zn-Ni, 190°C Bake-Out!
// =============================================================================

(function () {
  const cv = document.getElementById("lg-cv");
  const ctx = cv.getContext("2d");
  const sCv = document.getElementById("scope-cv");
  const sctx = sCv.getContext("2d");
  const wCv = document.getElementById("wave-cv");
  const wctx = wCv.getContext("2d");
  const W = cv.width, H = cv.height;
  const fx = CorrFX.create();

  const bgImg = new Image();
  let bgReady = false;
  bgImg.onload = () => { bgReady = true; };
  bgImg.src = "../assets/landing_gear_bg.jpg";

  const STEELS = {
    s300m:  { name: "300M (1950 MPa)", kIc: 62, hSens: 0.48 },
    aermet: { name: "AerMet 100 (Co-Ni)", kIc: 115, hSens: 0.24 }
  };

  const COATS = {
    bare: { name: "Bare Steel",     eCouple: -0.45, hPlate: 0.2, hEnv: 2.8, rustRisk: true },
    cd:   { name: "Legacy Cadmium", eCouple: -0.82, hPlate: 2.6, hEnv: 1.9, rustRisk: false },
    znni: { name: "LHE Zn-Ni (14%)", eCouple: -0.68, hPlate: 0.7, hEnv: 0.65, rustRisk: false },
    ivd:  { name: "Al-IVD + Primer", eCouple: -0.74, hPlate: 0.3, hEnv: 0.95, rustRisk: false }
  };

  const L = {
    started: false,
    testing: false,
    ended: false,
    scope: "he",
    time: 0,
    landingIdx: 0,      // 0..5 carrier trap landings!
    dropTimer: 0,
    shockCompress: 0,

    steel: "s300m",
    coat: "cd",
    baked: false,       // 190°C 24-hr post-plating hydrogen relief bake!
    washdown: false,    // Fresh-water urea/Cl- rinse + barrier sealant!

    trapSpoken: false,
    hAtoms: []
  };

  for (let i = 0; i < 36; i++) {
    L.hAtoms.push({ x: Math.random(), y: Math.random(), vx: 0.08 + Math.random() * 0.14 });
  }

  function evaluate() {
    const st = STEELS[L.steel];
    const ct = COATS[L.coat];
    const plateH = ct.hPlate * (L.baked ? 0.15 : 1.0);
    const envH = ct.hEnv * (L.washdown ? 0.35 : 1.0);
    const totalH = plateH + envH; // diffusible H in ppm!

    // K_IH degrades exponentially with diffusible hydrogen concentration C_H!
    const kIH = Math.max(12, st.kIc * Math.exp(-st.hSens * totalH));
    const impactK = 34.0; // Peak carrier arrested touchdown K_I (MPa√m)
    const safe = (kIH > impactK) && !ct.rustRisk;
    return { st, ct, plateH, envH, totalH, kIH, impactK, safe };
  }

  function say(html, clipId = null) {
    document.getElementById("comms-msg").innerHTML = html;
    const isMentor = clipId && CorrAudio.isMentorClip(clipId);
    const bay = document.getElementById("comms-bay");
    bay.classList.toggle("mentor-active", Boolean(isMentor));
    document.getElementById("comms-speaker").textContent = isMentor ? "ANTHONY // LEAD ENGINEER" : "CORR-COMP // NAVAL AERO";
    document.getElementById("comms-state").textContent = isMentor ? "MENTOR INTERCOM" : "af_alloy";
    document.getElementById("comms-state").style.color = isMentor ? "var(--gold)" : "var(--teal)";
    if (clipId) CorrAudio.speak(clipId);
  }

  window.beginMission = function () {
    CorrAudio.sfxWake();
    L.started = true;
    document.getElementById("ov-start").classList.add("hidden");
    document.getElementById("step-1").className = "st-chip done";
    document.getElementById("step-2").className = "st-chip active";
    renderWorkBay();
    say(`<b>Flight-Line Forensics Live!</b> Legacy Cadmium plating + skipped bake-out + urea/chloride splash has loaded <b>4.5 ppm diffusible hydrogen</b> into the 300M strut! Cut C<sub>H</sub> so <b>K<sub>IH</sub> exceeds 34 MPa√m</b> before carrier touchdown!`, "m10_intro");
  };

  window.setScope = function (m) {
    L.scope = m; CorrAudio.sfxView();
    document.getElementById("st-he").classList.toggle("active", m === "he");
    document.getElementById("st-galv").classList.toggle("active", m === "galv");
  };

  window.setSteel = function (s) { L.steel = s; CorrAudio.sfxInstall(); renderWorkBay(); };
  window.setCoat = function (c) { L.coat = c; CorrAudio.sfxInstall(); renderWorkBay(); };
  window.toggleOpt = function (p) { L[p] = !L[p]; CorrAudio.sfxInstall(); renderWorkBay(); };

  window.runLandings = function () {
    L.testing = true; L.ended = false; L.landingIdx = 0; L.dropTimer = 0;
    document.getElementById("step-2").className = "st-chip done";
    document.getElementById("step-3").className = "st-chip active";
    CorrAudio.sfxDiveStart();
    say(`<b>CARRIER ARRESTED TOUCHDOWN SEQUENCE!</b> Running 5 slam-landings at K<sub>I</sub> = 34 MPa√m—hold onto your strut!`);
    renderWorkBay();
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

  function renderWorkBay() {
    document.getElementById("work-bay").innerHTML = `
      <div class="bay-hdr">
        <span>HYDROGEN EMBRITTLEMENT MITIGATION // BEAT K<sub>I</sub> = 34 MPa√m</span>
        <span style="font-family:var(--mono);font-size:10px;color:var(--cyan);">GOAL: K<sub>IH</sub> &gt; 34 MPa√m</span>
      </div>
      <div class="ctrl-grid">
        <div class="ctrl-card">
          <div class="ctrl-top">Strut Steel Alloy <span>${STEELS[L.steel].name}</span></div>
          <div class="btn-row">
            <button class="tactile-btn ${L.steel==='s300m'?'on':''}" style="flex:1;" onclick="setSteel('s300m')">300M (1950 MPa)</button>
            <button class="tactile-btn ${L.steel==='aermet'?'good':''}" style="flex:1;" onclick="setSteel('aermet')">AerMet 100 (Co-Ni)</button>
          </div>
        </div>
        <div class="ctrl-card warm">
          <div class="ctrl-top">Sacrificial Coating <span>${COATS[L.coat].name}</span></div>
          <div class="btn-row">
            <button class="tactile-btn ${L.coat==='bare'?'trap':''}" style="flex:1;" onclick="setCoat('bare')">Bare</button>
            <button class="tactile-btn ${L.coat==='cd'?'on':''}" style="flex:1;" onclick="setCoat('cd')">Cadmium</button>
            <button class="tactile-btn ${L.coat==='znni'?'good':''}" style="flex:1;" onclick="setCoat('znni')">LHE Zn-Ni</button>
            <button class="tactile-btn ${L.coat==='ivd'?'on':''}" style="flex:1;" onclick="setCoat('ivd')">Al-IVD</button>
          </div>
        </div>
        <div class="ctrl-card">
          <div class="ctrl-top">Post-Plating Bake-Out <span>${L.baked ? "BAKED (−85% H)" : "SKIPPED!"}</span></div>
          <button class="tactile-btn ${L.baked?'good':''}" onclick="toggleOpt('baked')">
            ${L.baked ? "✓ 190 °C × 24 HR H-RELIEF BAKE COMPLETE" : "RUN 190 °C 24-HR HYDROGEN BAKE-OUT"}
          </button>
        </div>
        <div class="ctrl-card warm">
          <div class="ctrl-top">Flight-Line Urea / Cl⁻ Protocol <span>${L.washdown ? "SEALED + RINSED" : "EXPOSED"}</span></div>
          <button class="tactile-btn ${L.washdown?'on':''}" onclick="toggleOpt('washdown')">
            ${L.washdown ? "✓ WASH-DOWN + TRIVALENT SEALER ACTIVE" : "ADD WASH-DOWN &amp; SEALER (−65% ENV H)"}
          </button>
        </div>
      </div>
      <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:center;">
        <span style="font-family:var(--mono);font-size:10px;color:var(--gold);">Watch atomic H (violet dots) leave the steel grain boundaries!</span>
        <button class="cta-glow cyan" onclick="runLandings()">TEST 5 CARRIER TRAP LANDINGS ▶</button>
      </div>
    `;
  }

  function finish(won) {
    L.testing = false; L.ended = true;
    const r = evaluate();
    const score = won ? Math.round(900 + (r.kIH - r.impactK) * 8) : 0;
    if (window.CorrCurriculum) CorrCurriculum.recordCompletion("m10", score, 0, won);
    const ov = document.getElementById("ov-end");
    ov.classList.remove("hidden");
    if (won) {
      CorrAudio.sfxDone();
      CorrAudio.speak("m10_win");
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--teal);letter-spacing:0.12em;">MISSION 10 CERTIFIED // CARRIER FLIGHT LINE CLEARED</div>
        <h2>ALL 5 TRAPS <span>SURVIVED!</span></h2>
        <p>Your <b>${r.st.name}</b> strut with <b>${r.ct.name}</b> held diffusible hydrogen down to <b>${r.totalH.toFixed(2)} ppm</b>, raising <b>K<sub>IH</sub> to ${r.kIH.toFixed(1)} MPa√m</b>—crushing all 5 carrier touchdowns (Score: <b>${score}</b>)!</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:10px;">
          <button class="cta-glow" onclick="location.reload()">↻ REPLAY MISSION 10</button>
          <button class="cta-glow cyan" onclick="window.location.href='../hq.html'">◀ RETURN TO HQ MAP</button>
        </div>
      `;
    } else {
      CorrAudio.sfxCritical();
      if (!L.trapSpoken) {
        L.trapSpoken = true;
        CorrAudio.speak("m10_he_trap");
      }
      if (window.CorrCurriculum) CorrCurriculum.recordMisconception("landing_gear_he", "m10", `C_H=${r.totalH.toFixed(1)} K_IH=${r.kIH.toFixed(1)}`);
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--danger);letter-spacing:0.12em;">STRUT FRACTURE ON TOUCHDOWN // HYDROGEN EMBRITTLEMENT</div>
        <h2>BRITTLE <span style="color:var(--danger)">SNAP!</span></h2>
        <p>${r.ct.rustRisk ? "Bare steel pitted deeply in urea + chloride splash!" : `Diffusible hydrogen (${r.totalH.toFixed(2)} ppm) slashed K<sub>IH</sub> to ${r.kIH.toFixed(1)} MPa√m—below the 34 MPa√m touchdown load!`} Switch to <b>LHE Zn-Ni</b>, run the <b>190 °C Bake-Out</b>, and add washdown sealing (or upgrade to <b>AerMet 100</b>)!</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:10px;">
          <button class="cta-glow" onclick="location.reload()">↻ RE-ENGINEER &amp; RE-TEST</button>
          <button class="cta-glow cyan" onclick="window.location.href='../hq.html'">◀ RETURN TO HQ MAP</button>
        </div>
      `;
    }
  }

  function update(dt) {
    L.time += dt;
    const r = evaluate();

    if (L.testing && !L.ended) {
      L.dropTimer += dt;
      if (L.dropTimer >= 1.15) {
        L.dropTimer = 0;
        L.landingIdx += 1;
        L.shockCompress = 1.0;
        if (!r.safe && L.landingIdx >= 2) {
          L.testing = false;
          fx.trigger("strut_snap", 640, 260, () => finish(false), 2.1);
          return;
        } else {
          CorrAudio.sfxLockChime();
          if (L.landingIdx >= 5) finish(true);
        }
      }
    }
    L.shockCompress *= Math.pow(0.06, dt);

    document.getElementById("hud-h").textContent = `${r.totalH.toFixed(2)} ppm`;
    document.getElementById("hud-h").style.color = r.totalH < 1.2 ? "var(--teal)" : "var(--coral)";
    document.getElementById("hud-kih").textContent = `${r.kIH.toFixed(0)} MPa√m`;
    document.getElementById("hud-kih").style.color = r.safe ? "var(--teal)" : "var(--danger)";

    document.getElementById("dh-stat").textContent = L.testing ? `CARRIER TRAP LANDING #${L.landingIdx} / 5!` : "CARRIER FLIGHT LINE // STRUT INSPECTION";
    document.getElementById("dh-k").textContent = `Impact K_I: 34.0 vs K_IH: ${r.kIH.toFixed(1)} MPa√m`;
    document.getElementById("dh-res").textContent = r.safe ? "✓ SAFE MARGIN FOR CARRIER ARREST!" : "⚠ EMBRITTLEMENT FAILURE RISK ON LANDING";

    document.getElementById("led-urea").style.background = L.washdown ? "#2ee8a5" : "#ffaa33";
    document.getElementById("led-h").style.background = r.totalH < 1.2 ? "#2ee8a5" : "#ff4769";
    document.getElementById("led-drop").style.background = r.safe ? "#2ee8a5" : "#ff7058";

    document.getElementById("tl-h").textContent = `${r.totalH.toFixed(2)} ppm`;
    document.getElementById("tl-k").textContent = `${r.kIH.toFixed(1)} MPa√m`;
    document.getElementById("tl-v").textContent = r.safe ? "PASS (>34)" : "SNAP (<34)";
    document.getElementById("tl-v").style.color = r.safe ? "var(--teal)" : "var(--danger)";

    L.hAtoms.forEach(h => {
      h.x += h.vx * dt * (0.4 + r.totalH * 0.35);
      if (h.x > 1) { h.x = 0; h.y = Math.random(); }
    });
  }

  function renderScene() {
    if (bgReady) {
      const shakeY = L.shockCompress * 9 * Math.sin(L.time * 45);
      ctx.drawImage(bgImg, 0, shakeY, W, H);
    } else { ctx.fillStyle = "#102038"; ctx.fillRect(0, 0, W, H); }
    const r = evaluate();

    // LIVE ATOMIC HYDROGEN DIFFUSION INSET (bottom-right)
    const ix = 945, iy = 200, iw = 305, ih = 235;
    ctx.save();
    ctx.fillStyle = "rgba(7, 13, 32, 0.92)";
    ctx.strokeStyle = r.safe ? "#2ee8a5" : "#ff4769";
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(ix, iy, iw, ih, 16); ctx.fill(); ctx.stroke();

    ctx.fillStyle = "#ffd166"; ctx.font = "bold 9.5px SF Mono, monospace"; ctx.textAlign = "center";
    ctx.fillText("SCRATCH → ATOMIC H DIFFUSION INTO STEEL", ix + iw / 2, iy + 18);

    // Left electrolyte urea+Cl- band -> Plating layer -> Steel lattice
    ctx.fillStyle = L.washdown ? "rgba(56,214,255,0.22)" : "rgba(255, 200, 60, 0.32)";
    ctx.fillRect(ix + 12, iy + 28, 68, 178);
    ctx.fillStyle = "#fff"; ctx.font = "bold 9px SF Mono, monospace";
    ctx.fillText(L.washdown ? "RINSED" : "UREA+Cl⁻", ix + 46, iy + 120);

    // Plating bar with scratch gap in center
    ctx.fillStyle = L.coat === "bare" ? "#475569" : L.coat === "znni" ? "#38d6ff" : "#cbd5e1";
    ctx.fillRect(ix + 82, iy + 28, 22, 68);
    ctx.fillRect(ix + 82, iy + 138, 22, 68);
    ctx.fillStyle = "#ffaa33"; ctx.fillText("SCRATCH", ix + 93, iy + 119);

    // Steel lattice + diffusing violet H atoms!
    ctx.fillStyle = "rgba(120, 155, 205, 0.16)";
    ctx.fillRect(ix + 106, iy + 28, 185, 178);
    const activeCount = Math.min(L.hAtoms.length, Math.round(r.totalH * 7));
    for (let i = 0; i < activeCount; i++) {
      const h = L.hAtoms[i];
      ctx.fillStyle = "#c78aff";
      ctx.beginPath();
      ctx.arc(ix + 112 + h.x * 172, iy + 36 + h.y * 160, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = r.safe ? "#2ee8a5" : "#ff4769"; ctx.font = "bold 10px SF Mono, monospace";
    ctx.fillText(`C_H = ${r.totalH.toFixed(2)} ppm  |  K_IH = ${r.kIH.toFixed(0)} MPa√m`, ix + iw / 2, iy + ih - 10);
    ctx.restore();
  }

  function renderScope() {
    const sw = sCv.width, sh = sCv.height;
    sctx.clearRect(0, 0, sw, sh);
    sctx.fillStyle = "#041118"; sctx.fillRect(0, 0, sw, sh);
    const pad = { l: 44, r: 16, t: 14, b: 26 };
    const pw = sw - pad.l - pad.r, ph = sh - pad.t - pad.b;
    const r = evaluate();

    if (L.scope === "he") {
      // Exponential K_IH vs Diffusible Hydrogen C_H (0..6 ppm)
      const px = h => pad.l + (Math.min(6, h) / 6) * pw;
      const py = k => pad.t + ((120 - k) / 120) * ph;

      // Danger zone below Impact K_I = 34 MPa√m
      sctx.fillStyle = "rgba(255, 71, 105, 0.2)";
      sctx.fillRect(pad.l, py(34), pw, pad.t + ph - py(34));
      sctx.strokeStyle = "#ff4769"; sctx.setLineDash([5, 4]);
      sctx.beginPath(); sctx.moveTo(pad.l, py(34)); sctx.lineTo(pad.l + pw, py(34)); sctx.stroke();
      sctx.setLineDash([]);

      // Curve for selected steel
      sctx.strokeStyle = "#38d6ff"; sctx.lineWidth = 2.6;
      sctx.beginPath();
      for (let h = 0; h <= 6; h += 0.15) {
        const k = Math.max(12, r.st.kIc * Math.exp(-r.st.hSens * h));
        if (h === 0) sctx.moveTo(px(h), py(k)); else sctx.lineTo(px(h), py(k));
      }
      sctx.stroke();

      // Current operating point
      sctx.fillStyle = r.safe ? "#2ee8a5" : "#ff4769";
      sctx.beginPath(); sctx.arc(px(r.totalH), py(r.kIH), 6.5, 0, Math.PI * 2); sctx.fill();
      sctx.strokeStyle = "#fff"; sctx.lineWidth = 2; sctx.stroke();

      sctx.strokeStyle = "#2b695e"; sctx.strokeRect(pad.l, pad.t, pw, ph);
      sctx.fillStyle = "#ff9eb0"; sctx.font = "bold 9px SF Mono, monospace"; sctx.textAlign = "right";
      sctx.fillText("CARRIER IMPACT K_I = 34 MPa√m", pad.l + pw - 6, py(34) - 4);
      sctx.fillStyle = "#96e6d3"; sctx.textAlign = "center";
      sctx.fillText("Diffusible Hydrogen C_H (ppm) — Stay ABOVE Red Line!", pad.l + pw / 2, sh - 7);
    } else {
      sctx.fillStyle = "#38d6ff"; sctx.font = "bold 10px SF Mono, monospace"; sctx.textAlign = "left";
      sctx.fillText("SCRATCH GALVANIC POLARIZATION (COATING → STEEL)", pad.l, pad.t + 16);
      sctx.fillStyle = "#dbeafe";
      sctx.fillText(`• Coupled Scratch Potential: ${r.ct.eCouple.toFixed(2)} V SCE`, pad.l, pad.t + 46);
      sctx.fillText(`• Plating H Residual: ${r.plateH.toFixed(2)} ppm (${L.baked ? "Baked" : "UNBAKED!"})`, pad.l, pad.t + 72);
      sctx.fillText(`• Urea/Cl⁻ Service H: ${r.envH.toFixed(2)} ppm`, pad.l, pad.t + 98);
      sctx.fillStyle = r.safe ? "#2ee8a5" : "#ffaa33";
      sctx.fillText("LHE Zn-Ni (-0.68 V) protects steel WITHOUT heavy H₂ charging!", pad.l, pad.t + 128);
    }
  }

  function renderWaveform() {
    const ww = wCv.width, wh = wCv.height;
    wctx.clearRect(0, 0, ww, wh); wctx.fillStyle = "#050d1e"; wctx.fillRect(0, 0, ww, wh);
    const amp = CorrAudio.getSpeakingAmp(), isMentor = CorrAudio.getSpeaker() === "mentor";
    const bars = 28, bw = (ww - 16) / bars;
    for (let i = 0; i < bars; i++) {
      const env = Math.sin((i / (bars - 1)) * Math.PI);
      const h = 2.5 + Math.sin(L.time * 3 + i * 0.5) * 1.8 + amp * env * (12 + Math.abs(Math.sin(L.time * 18 + i)) * 18);
      wctx.fillStyle = amp > 0.08 ? (isMentor ? "#ffaa33" : "#38d6ff") : "#2ee8a5";
      wctx.fillRect(8 + i * bw, (wh - h) / 2, bw - 2.5, h);
    }
  }

  renderWorkBay();
  let last = performance.now();
  function loop(now) {
    const rawDt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!fx.update(rawDt)) update(rawDt);
    const sh = fx.getShake();
    ctx.save(); ctx.translate(sh.x, sh.y);
    renderScene();
    ctx.restore();
    fx.drawOverlay(ctx, W, H);
    renderScope();
    renderWaveform();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
