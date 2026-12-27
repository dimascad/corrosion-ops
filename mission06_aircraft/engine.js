// =============================================================================
// CORROSION OPS // MISSION 06: Aircraft Wing Spar — SCC & Fracture Mechanics
// McCafferty Ch. 10: 7075-T6 vs T73, Shot Peening, Inhibitor, da/dt vs K_I
// =============================================================================

(function () {
  const cv = document.getElementById("air-cv");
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
  bgImg.src = "../assets/aircraft_wing_bg.jpg";

  const TEMPERS = {
    t6:  { name: "7075-T6 (Peak-Aged)", ys: 505, kIscc: 11.0, kIc: 28.0, stage2: 1e-6, gbCont: true },
    t73: { name: "7075-T73 (Overaged)", ys: 435, kIscc: 35.0, kIc: 38.0, stage2: 1e-9, gbCont: false },
    t76: { name: "7075-T76 (Exfoliation-Res)", ys: 470, kIscc: 24.0, kIc: 33.0, stage2: 4e-8, gbCont: false }
  };

  const A = {
    started: false,
    stage: 1,           // 1 = Handheld Eddy-Current NDT Scan, 2 = Break SCC Triad, 3 = 3.2g Storm Flight
    flightActive: false,
    ended: false,
    scope: "dadt",
    time: 0,
    flightTime: 0,
    flightDur: 28,

    // Stage 1: Interactive Handheld Eddy-Current NDT Probe!
    probeX: 220,
    crackTargetX: 575,
    ndtLock: 0,
    draggingProbe: false,

    temper: "t6",
    shotPeen: false,    // -9.5 MPa√m compressive surface stress relief!
    inhibitor: false,   // Cerium/chromate primer raises effective K_ISCC by +45% & cuts Stage II rate 10x
    ribReinforce: false,// Drops nominal stress by 18% so overaged T73 easily carries 3.2g storm load!
    gLoad: 1.5,         // 1.5g cruise -> 3.2g storm gust!

    crackMm: 1.2,       // Critical fracture at 9.0 mm
    trapSpoken: false,
    mist: []
  };

  for (let i = 0; i < 40; i++) {
    A.mist.push({ x: Math.random() * W, y: Math.random() * H, vx: -120 - Math.random() * 90, r: 1.5 + Math.random() * 2.5 });
  }

  function evaluate() {
    const tp = TEMPERS[A.temper];
    const gNow = A.flightActive ? (1.6 + 1.65 * Math.pow(Math.sin(A.flightTime * 0.42), 2)) : A.gLoad;
    const nominalStress = gNow * 128 * (A.ribReinforce ? 0.82 : 1.0); // MPa
    // K_I = Y * sigma * sqrt(pi * a) minus compressive shot-peening relief
    const aMeters = A.crackMm / 1000;
    const kRaw = 1.12 * nominalStress * Math.sqrt(Math.PI * aMeters);
    const kEff = Math.max(2.0, kRaw - (A.shotPeen ? 9.5 : 0));

    const kIsccEff = tp.kIscc * (A.inhibitor ? 1.45 : 1.0);
    const kIc = tp.kIc;

    // 3-Stage da/dt velocity (m/s)
    let dadt = 0;
    let stageLbl = "ARRESTED (K_I < K_ISCC)";
    if (kEff >= kIc) {
      dadt = 1e-2; stageLbl = "STAGE III FAST FRACTURE!";
    } else if (kEff > kIsccEff) {
      const ratio = (kEff - kIsccEff) / Math.max(1, kIc - kIsccEff);
      const s2 = tp.stage2 * (A.inhibitor ? 0.12 : 1.0);
      if (ratio < 0.25) {
        dadt = s2 * (ratio / 0.25);
        stageLbl = "STAGE I SCC GROWTH";
      } else {
        dadt = s2;
        stageLbl = "STAGE II PLATEAU SCC!";
      }
    }

    const yieldOverload = nominalStress > tp.ys * 0.88;
    const sccActive = kEff > kIsccEff;
    const safe = !sccActive && !yieldOverload && kEff < kIc;
    return { tp, gNow, nominalStress, kEff, kIsccEff, kIc, dadt, stageLbl, yieldOverload, sccActive, safe };
  }

  function say(html, clipId = null) {
    document.getElementById("comms-msg").innerHTML = html;
    const isMentor = clipId && CorrAudio.isMentorClip(clipId);
    const bay = document.getElementById("comms-bay");
    bay.classList.toggle("mentor-active", Boolean(isMentor));
    document.getElementById("comms-speaker").textContent = isMentor ? "ANTHONY // LEAD ENGINEER" : "CORR-COMP // AERO-LAB";
    document.getElementById("comms-state").textContent = isMentor ? "MENTOR INTERCOM" : "LAB VOICE";
    document.getElementById("comms-state").style.color = isMentor ? "var(--gold)" : "var(--teal)";
    if (clipId) CorrAudio.speak(clipId);
  }

  window.beginMission = function () {
    CorrAudio.sfxWake();
    A.started = true;
    document.getElementById("ov-start").classList.add("hidden");
    renderWorkBay();
    say(
      `<b>Stage 1 — Wright-Patterson Hangar NDT Scan:</b> Drag the glowing <b>Eddy-Current NDT Probe</b> across the 7075-T6 wing spar cutaway above (or slide station) to locate the hidden intergranular SCC crack!`,
      "m06_intro"
    );
  };

  window.setProbeX = function (v) {
    A.probeX = Math.max(130, Math.min(820, parseFloat(v)));
    const dist = Math.abs(A.probeX - A.crackTargetX);
    if (dist < 28 && A.stage === 1) {
      A.ndtLock = 100;
      A.stage = 2;
      CorrAudio.sfxLockChime();
      document.getElementById("step-1").className = "st-chip done";
      document.getElementById("step-2").className = "st-chip active";
      say(`<b>Intergranular SCC Crack Pinpointed at Station 142 (1.2 mm)!</b> Inspect the 500× SEM inset: continuous MgZn₂ films let cracks race along 7075-T6 grain boundaries. Break the <b>SCC Triad</b> before launching the 3.2g storm flight!`);
      renderWorkBay();
    }
  };

  cv.addEventListener("mousedown", e => {
    if (!A.started || A.stage !== 1) return;
    const rect = cv.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (W / rect.width);
    if (mx >= 100 && mx <= 860) { A.draggingProbe = true; setProbeX(mx); }
  });
  window.addEventListener("mousemove", e => {
    if (!A.draggingProbe || A.stage !== 1) return;
    const rect = cv.getBoundingClientRect();
    setProbeX((e.clientX - rect.left) * (W / rect.width));
  });
  window.addEventListener("mouseup", () => { A.draggingProbe = false; });

  window.setScope = function (m) {
    A.scope = m;
    CorrAudio.sfxView();
    document.getElementById("st-dadt").classList.toggle("active", m === "dadt");
    document.getElementById("st-triad").classList.toggle("active", m === "triad");
  };

  window.setTemper = function (t) {
    A.temper = t;
    CorrAudio.sfxInstall();
    renderWorkBay();
  };

  window.toggleMod = function (prop) {
    A[prop] = !A[prop];
    CorrAudio.sfxInstall();
    renderWorkBay();
  };

  window.setGLoad = function (v) {
    A.gLoad = parseFloat(v);
    const el = document.getElementById("lbl-g");
    if (el) el.textContent = `${A.gLoad.toFixed(1)} g`;
  };

  window.launchFlight = function () {
    A.flightActive = true;
    A.ended = false;
    A.flightTime = 0;
    A.crackMm = 1.2;
    document.getElementById("step-2").className = "st-chip done";
    document.getElementById("step-3").className = "st-chip active";
    CorrAudio.sfxDiveStart();
    say(`<b>3.2g COASTAL SALT-STORM FLIGHT ACTIVE!</b> Gust loads are surging across the wing spar—watch the microscope &amp; da/dt curve to verify crack arrest!`);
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
    const tp = TEMPERS[A.temper];
    document.getElementById("hud-ys").textContent = `${tp.ys} MPa`;
    if (A.stage === 1) {
      const dist = Math.abs(A.probeX - A.crackTargetX);
      const sig = Math.round(Math.max(4, 100 * Math.exp(-Math.pow(dist / 65, 2))));
      document.getElementById("work-bay").innerHTML = `
        <div class="bay-hdr">
          <span>STAGE 1 // HANDHELD EDDY-CURRENT NDT SCAN (WRIGHT-PATTERSON AFB)</span>
          <span style="font-family:var(--mono);font-size:10px;color:var(--cyan);">IMPEDANCE ECHO: ${sig}%</span>
        </div>
        <div class="ctrl-card" style="grid-column:span 2;">
          <div class="ctrl-top">Drag the glowing Eddy-Current Probe along the Wing Spar Cutaway above to locate the hidden SCC crack! <span>STA ${Math.round(A.probeX * 0.25)}</span></div>
          <input class="lcars-slider" type="range" min="130" max="820" step="2" value="${A.probeX}" oninput="setProbeX(this.value)" />
          <div style="display:flex;justify-content:space-between;font-family:var(--mono);font-size:10px;color:#cbd5e1;margin-top:4px;">
            <span>Root Bay (STA 32)</span>
            <span style="color:${sig > 60 ? '#ff4769' : '#38d6ff'};font-weight:800;">${sig > 60 ? '⚠ STRONG INTERGRANULAR CRACK ECHO!' : 'Sweep slowly across mid-spar fastener bays...'}</span>
            <span>Outboard Tip (STA 205)</span>
          </div>
        </div>
      `;
      return;
    }
    document.getElementById("work-bay").innerHTML = `
      <div class="bay-hdr">
        <span>BREAK THE SCC TRIAD // MICROSTRUCTURE × STRESS × Cl⁻ ENVIRONMENT</span>
        <span style="font-family:var(--mono);font-size:10px;color:var(--cyan);">PASS TARGET: CRACK &lt; 9mm AT 3.2g</span>
      </div>
      <div class="ctrl-grid">
        <div class="ctrl-card" style="grid-column:span 2;">
          <div class="ctrl-top">Heat-Treatment Temper (Grain-Boundary Microstructure) <span>${tp.name}</span></div>
          <div class="btn-row">
            <button class="tactile-btn ${A.temper==='t6'?'trap':''}" style="flex:1;" onclick="setTemper('t6')">7075-T6 (K<sub>ISCC</sub> 11 · 505 MPa)</button>
            <button class="tactile-btn ${A.temper==='t76'?'on':''}" style="flex:1;" onclick="setTemper('t76')">7075-T76 (K<sub>ISCC</sub> 24 · 470 MPa)</button>
            <button class="tactile-btn ${A.temper==='t73'?'good':''}" style="flex:1;" onclick="setTemper('t73')">7075-T73 (K<sub>ISCC</sub> 35 · 435 MPa)</button>
          </div>
        </div>
        <div class="ctrl-card warm">
          <div class="ctrl-top">Mechanical Stress Relief <span>Compressive &amp; Load</span></div>
          <div class="btn-row">
            <button class="tactile-btn ${A.shotPeen?'on':''}" style="flex:1;" onclick="toggleMod('shotPeen')">${A.shotPeen?'✓ ':''}Shot Peening (−9.5 K<sub>I</sub>)</button>
            <button class="tactile-btn ${A.ribReinforce?'on':''}" style="flex:1;" onclick="toggleMod('ribReinforce')">${A.ribReinforce?'✓ ':''}Spar Rib (−18% σ)</button>
          </div>
        </div>
        <div class="ctrl-card">
          <div class="ctrl-top">Cl⁻ Barrier &amp; Test Load <span id="lbl-g">${A.gLoad.toFixed(1)} g</span></div>
          <button class="tactile-btn ${A.inhibitor?'on':''}" onclick="toggleMod('inhibitor')">${A.inhibitor?'✓ CERIUM INHIBITOR PRIMER ACTIVE':'APPLY CERIUM/CHROMATE PRIMER (+45% K<sub>ISCC</sub>)'}</button>
          ${!A.flightActive ? `<input class="lcars-slider" type="range" min="1.0" max="3.2" step="0.1" value="${A.gLoad}" oninput="setGLoad(this.value)" />` : ''}
        </div>
      </div>
      <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:center;">
        <span style="font-family:var(--mono);font-size:10px;color:var(--lilac);">Watch the live grain-boundary crack arrest in the microscope inset ↑</span>
        ${A.flightActive
          ? `<span style="font-family:var(--mono);font-size:11px;font-weight:900;color:var(--gold);">STORM FLIGHT IN PROGRESS...</span>`
          : `<button class="cta-glow" onclick="launchFlight()">LAUNCH 3.2G SALT-STORM TEST ▶</button>`
        }
      </div>
    `;
  }

  function finish(won) {
    A.flightActive = false;
    A.ended = true;
    const score = won ? Math.round(1000 - A.crackMm * 40 + (A.temper === "t73" ? 180 : 80)) : 0;
    if (window.CorrCurriculum) CorrCurriculum.recordCompletion("m06", score, 0, won);
    const ov = document.getElementById("ov-end");
    ov.classList.remove("hidden");
    if (won) {
      CorrAudio.sfxDone();
      CorrAudio.speak("m06_win");
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--teal);letter-spacing:0.12em;">MISSION 06 CERTIFIED // AIRFRAME SCC CLEARED</div>
        <h2>WING SPAR <span>CERTIFIED!</span></h2>
        <p>Your <b>${TEMPERS[A.temper].name}</b> wing spar survived 3.2g coastal salt-storm gusts with crack length held to <b>${A.crackMm.toFixed(2)} mm</b> (Score: <b>${score}</b>)!</p>
        <p style="font-size:12px;color:var(--teal);"><b>Learning Outcomes Verified:</b> SCC Triad Disruption · Overaged T73 Discrete Precipitates · Compressive Shot-Peening Stress Relief · Stage I/II/III Fracture Mechanics.</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:10px;">
          <button class="cta-glow" onclick="window.location.href='../mission08_europa/index.html'">NEXT: M08 EUROPA CRYOBOT ▶</button>
          <button class="cta-glow cyan" onclick="window.location.href='../hq.html'">◀ RETURN TO HQ MAP</button>
        </div>
      `;
    } else {
      CorrAudio.sfxCritical();
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--danger);letter-spacing:0.12em;">WING SPAR FAILURE // INTERGRANULAR SCC FRACTURE</div>
        <h2>FAST FRACTURE <span style="color:var(--danger)">(K<sub>I</sub> ≥ K<sub>IC</sub>)</span></h2>
        <p>Intergranular SCC grew past critical crack length during the storm pull-up! Switch out of susceptible <b>7075-T6</b> to <b>7075-T73</b>, add <b>Shot Peening</b> + <b>Spar Rib Reinforcement</b>, and re-test!</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:10px;">
          <button class="cta-glow" onclick="location.reload()">↻ RE-ENGINEER &amp; RETRY</button>
          <button class="cta-glow cyan" onclick="window.location.href='../hq.html'">◀ RETURN TO HQ MAP</button>
        </div>
      `;
    }
  }

  function update(dt) {
    A.time += dt;
    const r = evaluate();

    if (A.flightActive && !A.ended) {
      A.flightTime += dt;
      if (r.sccActive) {
        // Accelerated visual crack propagation proportional to Stage I/II rate
        const visualGrow = r.kEff >= r.kIc ? 3.5 : (r.dadt > 5e-7 ? 0.42 : 0.14);
        A.crackMm += dt * visualGrow;
        if (!A.trapSpoken) {
          A.trapSpoken = true;
          CorrAudio.sfxPinhole();
          if (window.CorrCurriculum) CorrCurriculum.recordMisconception("scc_triad_failure", "m06", `${A.temper} K=${r.kEff.toFixed(1)}`);
          say(`<b>Anthony (Mentor) — INTERGRANULAR SCC GROWING!</b> Look at the grain boundaries—7075-T6's continuous MgZn₂ precipitates let chloride cracks zip right through when K<sub>I</sub> passes K<sub>ISCC</sub>. Overaging to T73 and shot peening break the triad!`, "m06_scc_trap");
        }
      }
      if (r.yieldOverload) A.crackMm += dt * 0.55;

      if (A.crackMm >= 9.0 || r.kEff >= r.kIc) {
        A.flightActive = false;
        fx.trigger("wing_snap", 575, 255, () => finish(false));
        return;
      } else if (A.flightTime >= A.flightDur) finish(true);
    }

    document.getElementById("hud-a").textContent = `${A.crackMm.toFixed(2)} mm`;
    document.getElementById("hud-a").style.color = A.crackMm < 3 ? "var(--teal)" : A.crackMm < 6 ? "var(--amber)" : "var(--danger)";
    document.getElementById("fh-mode").textContent = A.flightActive ? "LIVE 3.2G COASTAL STORM PULL-UP!" : "HANGAR BENCH // METALLOGRAPHY";
    document.getElementById("fh-load").textContent = `Load: ${r.gNow.toFixed(2)}g (${Math.round(r.nominalStress)} MPa) · Cl⁻ Mist`;
    document.getElementById("fh-k").innerHTML = `K<sub>I</sub>: ${r.kEff.toFixed(1)} vs K<sub>ISCC</sub>: ${r.kIsccEff.toFixed(1)} MPa√m`;
    document.getElementById("fh-time").textContent = A.flightActive ? `STORM REMAINING: ${Math.max(0, Math.ceil(A.flightDur - A.flightTime))}s` : (r.safe ? "✓ SCC TRIAD BROKEN — READY FOR FLIGHT" : "⚠ SCC ACTIVE — MODIFY TEMPER / STRESS");

    document.getElementById("led-micro").style.background = r.tp.gbCont ? "#ff4769" : "#2ee8a5";
    document.getElementById("led-stress").style.background = r.kEff < r.kIsccEff ? "#2ee8a5" : "#ffaa33";
    document.getElementById("led-env").style.background = A.inhibitor ? "#2ee8a5" : "#ff7058";

    document.getElementById("tl-k").textContent = `${r.kEff.toFixed(1)} / ${r.kIsccEff.toFixed(1)}`;
    document.getElementById("tl-v").textContent = r.dadt === 0 ? "0 (ARRESTED)" : `${r.dadt.toExponential(1)} m/s`;
    document.getElementById("tl-st").textContent = r.safe ? "SAFE" : (r.yieldOverload ? "YIELD RISK!" : "CRACKING!");
    document.getElementById("tl-st").style.color = r.safe ? "var(--teal)" : "var(--danger)";

    CorrAudio.updatePhysicsAudio(dt, { pitting: r.sccActive ? 0.55 : 0, fizz: 0, stress: r.yieldOverload ? 0.6 : 0 });

    A.mist.forEach(m => { m.x += m.vx * dt; if (m.x < 0) { m.x = W; m.y = Math.random() * H; } });
  }

  // ===========================================================================
  // RENDERER: PAINTED WING + LIVE ZOOMED GRAIN-BOUNDARY MICROSCOPE INSET!
  // ===========================================================================
  function renderScene() {
    const r = evaluate();
    const t = A.time;
    ctx.clearRect(0, 0, W, H);

    // Crisp 2D Wright-Patterson Aerospace Engineering Cutaway Backdrop (Zero AI plastic!)
    const skyG = ctx.createLinearGradient(0, 0, 0, H);
    if (A.flightActive) {
      skyG.addColorStop(0, "#0b1a36"); skyG.addColorStop(0.55, "#153257"); skyG.addColorStop(1, "#071426");
    } else {
      skyG.addColorStop(0, "#081226"); skyG.addColorStop(0.6, "#101f3d"); skyG.addColorStop(1, "#091120");
    }
    ctx.fillStyle = skyG; ctx.fillRect(0, 0, W, H);

    // Subtle CAD blueprint grid lines
    ctx.strokeStyle = "rgba(56, 214, 255, 0.06)"; ctx.lineWidth = 1;
    for (let gx = 0; gx < W; gx += 48) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); }
    for (let gy = 0; gy < H; gy += 48) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }

    // Live Wing-Box Cutaway Structure flexing realistically with g-Load!
    const flex = (r.gNow - 1.0) * 14 + (A.flightActive ? Math.sin(t * 10) * 3.5 : 0);
    ctx.save();
    // Outer wing aerodynamic fairing silhouette
    const skinG = ctx.createLinearGradient(0, 120, 0, 360);
    skinG.addColorStop(0, "#475569"); skinG.addColorStop(0.5, "#334155"); skinG.addColorStop(1, "#1e293b");
    ctx.fillStyle = skinG; ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(80, 155);
    ctx.quadraticCurveTo(470, 138 - flex * 0.4, 880, 178 - flex);
    ctx.lineTo(880, 315 - flex);
    ctx.quadraticCurveTo(470, 355 - flex * 0.4, 80, 352);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    // Cutaway inspection window revealing internal 7075 I-Beam Main Spar & Ribs!
    ctx.fillStyle = "#0a1324";
    ctx.beginPath();
    ctx.roundRect(116, 174 - flex * 0.3, 730, 152, 12);
    ctx.fill(); ctx.strokeStyle = "#38d6ff"; ctx.lineWidth = 1.6; ctx.stroke();

    // Vertical structural ribs (extra rib highlights when Spar Rib Reinforcement enabled!)
    for (let rx = 175; rx <= 795; rx += 102) {
      ctx.fillStyle = A.ribReinforce ? "#38bdf8" : "#334155";
      ctx.fillRect(rx - 5, 178 - flex * 0.3, 10, 144);
    }

    // 7075 Aluminum Main I-Beam Spar Cap & Web
    const sparCol = A.temper === "t73" ? "#34d399" : A.temper === "t76" ? "#60a5fa" : "#cbd5e1";
    ctx.fillStyle = sparCol;
    ctx.fillRect(122, 204 - flex * 0.3, 718, 20); // Upper cap
    ctx.fillRect(122, 282 - flex * 0.3, 718, 20); // Lower tension cap
    ctx.fillStyle = A.inhibitor ? "rgba(250, 204, 21, 0.35)" : "rgba(148, 163, 184, 0.25)";
    ctx.fillRect(122, 224 - flex * 0.3, 718, 58); // Spar web (Cerium yellow-green primer tint!)

    // Rivet fastener line along lower tension spar cap
    for (let fx = 148; fx <= 815; fx += 38) {
      ctx.fillStyle = "#0f172a";
      ctx.beginPath(); ctx.arc(fx, 292 - flex * 0.3, 4.2, 0, Math.PI * 2); ctx.fill();
    }

    // Glowing crack hotspot at Station 142 (revealed once NDT scans it or in Stage 2+!)
    const crackY = 282 - flex * 0.3;
    if (A.stage >= 2 || Math.abs(A.probeX - A.crackTargetX) < 55) {
      ctx.strokeStyle = r.sccActive ? "#ff4769" : "#2ee8a5"; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(A.crackTargetX, crackY + 20);
      ctx.lineTo(A.crackTargetX - 6, crackY + 8);
      ctx.lineTo(A.crackTargetX + 5, crackY - A.crackMm * 2.5);
      ctx.stroke();
      ctx.strokeStyle = r.sccActive ? "rgba(255,71,105,0.65)" : "rgba(46,232,165,0.65)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(A.crackTargetX, crackY + 4, 20 + Math.sin(t * 6) * 4, 0, Math.PI * 2); ctx.stroke();
    }

    // Stage 1: Draggable Handheld Eddy-Current NDT Probe!
    if (A.stage === 1) {
      const dist = Math.abs(A.probeX - A.crackTargetX);
      const sig = Math.exp(-Math.pow(dist / 65, 2));
      const py = 250 - flex * 0.3;
      // Glowing eddy-current field rings
      ctx.strokeStyle = sig > 0.55 ? "#ff4769" : "#c78aff"; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(A.probeX, py + 38, 12 + sig * 18, 0, Math.PI * 2); ctx.stroke();
      // Probe housing
      ctx.fillStyle = "#1e293b"; ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.roundRect(A.probeX - 18, py - 24, 36, 54, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = sig > 0.55 ? "#ff4769" : "#38d6ff";
      ctx.fillRect(A.probeX - 11, py - 14, 22, 16);
      ctx.fillStyle = "#ffd166"; ctx.font = "bold 9px SF Mono, monospace"; ctx.textAlign = "center";
      ctx.fillText("NDT PROBE", A.probeX, py - 32);
    }

    // Spar info plate
    ctx.fillStyle = "#94a3b8"; ctx.font = "bold 10px SF Mono, monospace"; ctx.textAlign = "left";
    ctx.fillText(`WRIGHT-PATTERSON WING BOX CUTAWAY · ${r.tp.name} · ${A.inhibitor ? "CERIUM PRIMER ON" : "BARE Cl⁻ EXPOSED"}`, 124, 164 - flex * 0.3);
    ctx.restore();

    // Salt mist streaks rushing across the wing
    ctx.strokeStyle = "rgba(215, 245, 255, 0.25)";
    ctx.lineWidth = 1.4;
    A.mist.forEach(m => {
      ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m.x + 28, m.y + 4); ctx.stroke();
    });

    // LIVE ZOOMED METALLOGRAPHIC MICROSCOPE INSET (bottom-right of viewport)
    const mx = 940, my = 205, mw = 310, mh = 235;
    // Callout leader line from wing spar cutaway to microscope!
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.moveTo(575, 282 - flex * 0.3); ctx.lineTo(mx, my + 60); ctx.stroke();
    ctx.setLineDash([]);

    ctx.save();
    ctx.fillStyle = "rgba(8, 15, 34, 0.94)";
    ctx.strokeStyle = r.safe ? "#2ee8a5" : "#ff4769";
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(mx, my, mw, mh, 16); ctx.fill(); ctx.stroke();
    ctx.clip();

    // Draw polygonal aluminum grains inside microscope!
    const grainNodes = [
      [0,45],[65,30],[135,55],[210,28],[310,48],
      [0,115],[80,105],[155,125],[235,98],[310,120],
      [0,185],[70,175],[160,195],[245,172],[310,190]
    ];
    ctx.strokeStyle = r.tp.gbCont ? "rgba(255, 140, 55, 0.85)" : "rgba(110, 180, 235, 0.45)";
    ctx.lineWidth = r.tp.gbCont ? 3.2 : 1.5;
    for (let row = 0; row < 2; row++) {
      for (let col = 0; col < 4; col++) {
        const a = grainNodes[row * 5 + col];
        const b = grainNodes[row * 5 + col + 1];
        const c = grainNodes[(row + 1) * 5 + col + 1];
        const d = grainNodes[(row + 1) * 5 + col];
        ctx.fillStyle = (row + col) % 2 === 0 ? "rgba(125, 165, 215, 0.14)" : "rgba(85, 130, 190, 0.10)";
        ctx.beginPath();
        ctx.moveTo(mx + a[0], my + a[1]); ctx.lineTo(mx + b[0], my + b[1]);
        ctx.lineTo(mx + c[0], my + c[1]); ctx.lineTo(mx + d[0], my + d[1]);
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    }

    // Discrete MgZn2 globules in T73/T76 (non-continuous -> breaks anodic path!)
    if (!r.tp.gbCont) {
      ctx.fillStyle = "#38d6ff";
      grainNodes.forEach(pt => {
        ctx.beginPath(); ctx.arc(mx + pt[0], my + pt[1], 3.2, 0, Math.PI * 2); ctx.fill();
      });
    }

    // Compressive shot-peening shield band on top edge
    if (A.shotPeen) {
      ctx.fillStyle = "rgba(56, 214, 255, 0.25)";
      ctx.fillRect(mx, my + 24, mw, 18);
      ctx.fillStyle = "#7be6ff"; ctx.font = "bold 9px SF Mono, monospace"; ctx.textAlign = "center";
      ctx.fillText("◀ COMPRESSIVE SHOT-PEENED LAYER ▶", mx + mw / 2, my + 37);
    }

    // INTERGRANULAR BRANCHING SCC CRACK!
    const frac = Math.min(1, A.crackMm / 9.0);
    ctx.strokeStyle = r.sccActive ? "#ff4769" : "#2ee8a5";
    ctx.lineWidth = 3.5;
    ctx.shadowColor = r.sccActive ? "#ff4769" : "#2ee8a5";
    ctx.shadowBlur = 10;
    const pts = [[0,115],[80,105],[155,125],[235,98],[310,120]];
    ctx.beginPath();
    ctx.moveTo(mx + pts[0][0], my + pts[0][1]);
    const targetX = frac * mw;
    for (let i = 1; i < pts.length; i++) {
      if (pts[i][0] <= targetX) ctx.lineTo(mx + pts[i][0], my + pts[i][1]);
      else {
        const prev = pts[i - 1];
        const t = Math.max(0, (targetX - prev[0]) / (pts[i][0] - prev[0]));
        ctx.lineTo(mx + prev[0] + (pts[i][0] - prev[0]) * t, my + prev[1] + (pts[i][1] - prev[1]) * t);
        break;
      }
    }
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Microscope header ribbon
    ctx.fillStyle = "rgba(7, 13, 30, 0.9)";
    ctx.fillRect(mx, my, mw, 24);
    ctx.fillStyle = "#ffd166"; ctx.font = "bold 10px SF Mono, monospace"; ctx.textAlign = "left";
    ctx.fillText(`500× SEM: ${r.tp.gbCont ? "CONTINUOUS η-MgZn₂ (VULNERABLE)" : "DISCRETE PRECIPITATES (ARRESTED)"}`, mx + 10, my + 16);
    ctx.restore();
  }

  function renderScope() {
    const sw = sCv.width, sh = sCv.height;
    sctx.clearRect(0, 0, sw, sh);
    sctx.fillStyle = "#041118"; sctx.fillRect(0, 0, sw, sh);
    const pad = { l: 44, r: 16, t: 14, b: 26 };
    const pw = sw - pad.l - pad.r, ph = sh - pad.t - pad.b;
    const r = evaluate();

    if (A.scope === "dadt") {
      // Classic Stage I, II, III log(da/dt) vs K_I plot (K: 0..45 MPa√m)
      const px = k => pad.l + (Math.min(45, k) / 45) * pw;
      const py = logv => pad.t + ((-2 - logv) / 8) * ph; // log(da/dt) from -10 to -2

      // Safe zone left of K_ISCC
      sctx.fillStyle = "rgba(46, 232, 165, 0.14)";
      sctx.fillRect(pad.l, pad.t, px(r.kIsccEff) - pad.l, ph);
      // Fast fracture zone right of K_IC
      sctx.fillStyle = "rgba(255, 71, 105, 0.2)";
      sctx.fillRect(px(r.kIc), pad.t, pad.l + pw - px(r.kIc), ph);

      // Draw Stage I -> II -> III curve
      const s2Log = Math.max(-9.5, Math.log10(r.tp.stage2 * (A.inhibitor ? 0.12 : 1.0)));
      sctx.strokeStyle = "#38d6ff"; sctx.lineWidth = 2.6;
      sctx.beginPath();
      sctx.moveTo(px(r.kIsccEff), py(-9.8));
      sctx.lineTo(px(r.kIsccEff + 3), py(s2Log));
      sctx.lineTo(px(r.kIc - 2), py(s2Log));
      sctx.lineTo(px(r.kIc), py(-2.2));
      sctx.stroke();

      // K_ISCC & K_IC vertical markers
      sctx.strokeStyle = "#2ee8a5"; sctx.setLineDash([4, 4]);
      sctx.beginPath(); sctx.moveTo(px(r.kIsccEff), pad.t); sctx.lineTo(px(r.kIsccEff), pad.t + ph); sctx.stroke();
      sctx.strokeStyle = "#ff4769";
      sctx.beginPath(); sctx.moveTo(px(r.kIc), pad.t); sctx.lineTo(px(r.kIc), pad.t + ph); sctx.stroke();
      sctx.setLineDash([]);

      // Operating point dot!
      const curLog = r.dadt <= 0 ? -9.6 : Math.max(-9.6, Math.min(-2.2, Math.log10(r.dadt)));
      sctx.fillStyle = r.safe ? "#2ee8a5" : "#ff4769";
      sctx.beginPath(); sctx.arc(px(r.kEff), py(curLog), 6.5, 0, Math.PI * 2); sctx.fill();
      sctx.strokeStyle = "#fff"; sctx.lineWidth = 2; sctx.stroke();

      sctx.strokeStyle = "#2b695e"; sctx.strokeRect(pad.l, pad.t, pw, ph);
      sctx.font = "bold 9px SF Mono, monospace"; sctx.textAlign = "center";
      sctx.fillStyle = "#6ef7c7"; sctx.fillText(`K_ISCC=${r.kIsccEff.toFixed(0)}`, px(r.kIsccEff), pad.t + 11);
      sctx.fillStyle = "#ff9eb0"; sctx.fillText(`K_IC=${r.kIc.toFixed(0)}`, px(r.kIc), pad.t + 11);
      sctx.fillStyle = "#96e6d3"; sctx.fillText("Stress Intensity Factor K_I (MPa√m)", pad.l + pw / 2, sh - 7);
    } else {
      sctx.fillStyle = "#ffd166"; sctx.font = "bold 10.5px SF Mono, monospace"; sctx.textAlign = "left";
      sctx.fillText("SCC TRIAD AUDIT — ELIMINATE AT LEAST ONE LEG!", pad.l, pad.t + 16);
      const legs = [
        { lbl: "1. Susceptible Microstructure", ok: !r.tp.gbCont, txt: r.tp.gbCont ? "ACTIVE (7075-T6 Continuous GB)" : "BROKEN (Discrete Overaged GB)" },
        { lbl: "2. Tensile Stress K_I < K_ISCC", ok: !r.sccActive, txt: `K_I ${r.kEff.toFixed(1)} vs K_ISCC ${r.kIsccEff.toFixed(1)} MPa√m` },
        { lbl: "3. Cl⁻ Coastal Environment", ok: A.inhibitor, txt: A.inhibitor ? "MITIGATED (Cerium Primer)" : "EXPOSED (Salt Mist Active)" }
      ];
      legs.forEach((l, i) => {
        const y = pad.t + 44 + i * 36;
        sctx.fillStyle = l.ok ? "#2ee8a5" : "#ff7058";
        sctx.fillText(`${l.ok ? "✓" : "✗"} ${l.lbl}: ${l.txt}`, pad.l, y);
      });
    }
  }

  function renderWaveform() {
    const ww = wCv.width, wh = wCv.height;
    wctx.clearRect(0, 0, ww, wh);
    wctx.fillStyle = "#050d1e"; wctx.fillRect(0, 0, ww, wh);
    const amp = CorrAudio.getSpeakingAmp(), isMentor = CorrAudio.getSpeaker() === "mentor";
    const bars = 28, bw = (ww - 16) / bars;
    for (let i = 0; i < bars; i++) {
      const env = Math.sin((i / (bars - 1)) * Math.PI);
      const h = 2.5 + Math.sin(A.time * 3 + i * 0.5) * 1.8 + amp * env * (12 + Math.abs(Math.sin(A.time * 18 + i)) * 18);
      wctx.fillStyle = amp > 0.08 ? (isMentor ? "#ffaa33" : "#c78aff") : (isMentor ? "#ffaa33" : "#2ee8a5");
      wctx.fillRect(8 + i * bw, (wh - h) / 2, bw - 2.5, h);
    }
  }

  renderWorkBay();
  let last = performance.now();
  function loop(now) {
    const rawDt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!fx.update(rawDt)) update(fx.scaleDt(rawDt));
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
