// =============================================================================
// CORROSION OPS // MISSION 05: Trans-Oceanic & Buried Gas Pipeline
// McCafferty Ch. 9 / Jones Ch. 13:
// - Studio painted coastal/subsea geological cross-section backdrop
// - Stage 1: Drag High-Voltage Holiday Detector Ring across 120 km trunkline
// - Stage 2: Drag live Cu/CuSO4 Half-Cell Reference Probe along 0..120 km,
//   click km 96 to clamp Mid-Line Zn Bracelet, click km 78 under DC Rail
//   Viaduct to install Stray-Current Drainage Bond, tune ICCP Rectifier!
// - Stage 3: 20s Peak DC Rail Surge with Sherlock Holmes Forensic Autopsy!
// =============================================================================

(function () {
  const cv = document.getElementById("pipe-cv");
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
  bgImg.src = "../assets/m05_pipeline_bg.jpg?v=20261229a";

  // Pipeline lies cleanly inside the painted horizontal sandy trench (x=148..1168, y=322..362)!
  const PIPE_X0 = 148, PIPE_W = 1020, PIPE_Y = 322, PIPE_H = 40;
  const kmToX = km => PIPE_X0 + (km / 120) * PIPE_W;
  const xToKm = x => Math.max(0, Math.min(120, ((x - PIPE_X0) / PIPE_W) * 120));

  const HOLIDAYS = [
    { km: 28, patched: false },
    { km: 64, patched: false },
    { km: 102, patched: false }
  ];

  const P = {
    started: false,
    stage: 1,          // 1 = Holiday Detector Wand, 2 = ICCP + Half-Cell Probe + Stray Bond, 3 = 20s Rail Surge
    running: false,
    ended: false,
    scope: "atten",
    time: 0,
    surgeT: 0,
    surgeDur: 20,
    pipeHP: 100,

    wandX: kmToX(10),
    probeKm: 78,       // Directly draggable Cu/CuSO4 Half-Cell Reference Probe!
    dragMode: null,    // "wand" | "probe" | null
    sparks: [],
    drainV: -1.02,     // Near-end rectifier drain potential (V vs CSE: -0.80 .. -1.45)
    midZn: false,      // Mid-line sacrificial Zn booster bracelet at km 96
    strayBond: false,  // Stray-current metallic drainage bond at km 78
    refUnit: "CSE"     // "CSE" | "AgAgCl" | "SHE"
  };

  function potentialAtKm(km) {
    const eNat = -0.60;
    const unpatched = HOLIDAYS.filter(h => !h.patched).length;
    const alpha = 0.0085 + unpatched * 0.0035;
    let e = eNat + (P.drainV - eNat) * Math.exp(-alpha * km);
    if (P.midZn) {
      e -= 0.24 * Math.exp(-Math.pow((km - 96) / 38, 2));
    }
    if (!P.strayBond) {
      const surgeAmp = P.running ? 0.34 : 0.24;
      e += surgeAmp * Math.exp(-Math.pow((km - 78) / 11, 2));
    }
    return e;
  }

  function toUnit(eCSE) {
    if (P.refUnit === "AgAgCl") return eCSE + 0.06;
    if (P.refUnit === "SHE") return eCSE + 0.318;
    return eCSE;
  }

  function evaluate() {
    const eNear = potentialAtKm(0);
    const eStray = potentialAtKm(78);
    const eFar = potentialAtKm(120);
    const eProbe = potentialAtKm(P.probeKm);
    const patchedCount = HOLIDAYS.filter(h => h.patched).length;
    const nearOk = eNear >= -1.20;
    const farOk = eFar <= -0.85;
    const strayOk = eStray <= -0.85;
    const safe = patchedCount === 3 && nearOk && farOk && strayOk;
    return { eNear, eStray, eFar, eProbe, patchedCount, nearOk, farOk, strayOk, safe };
  }

  function say(html) { document.getElementById("comms-msg").innerHTML = html; }

  window.beginMission = function () {
    CorrAudio.sfxWake(); P.started = true;
    document.getElementById("ov-start").classList.add("hidden");
    renderWorkBay();
    say(`<b>120 km Trunkline Inspection:</b> Drag the glowing yellow <b>Holiday Detector Ring</b> straight across the buried pipeline to spark-detect and patch all 3 hidden coating pinholes!`);
  };

  window.setScope = function (m) {
    P.scope = m; CorrAudio.sfxView();
    document.getElementById("st-atten").classList.toggle("active", m === "atten");
    document.getElementById("st-ref").classList.toggle("active", m === "ref");
  };

  window.patchHoliday = function (idx) {
    const h = HOLIDAYS[idx];
    if (!h || h.patched) return;
    h.patched = true;
    const hx = kmToX(h.km);
    P.wandX = hx;
    for (let i = 0; i < 16; i++) {
      const a = Math.random() * Math.PI * 2;
      P.sparks.push({ x: hx, y: PIPE_Y + PIPE_H / 2, vx: Math.cos(a) * 120, vy: Math.sin(a) * 120, life: 0.55 });
    }
    CorrAudio.sfxLockChime();
    const done = HOLIDAYS.filter(x => x.patched).length;
    if (done === 3 && P.stage === 1) {
      P.stage = 2;
      document.getElementById("step-1").className = "st-chip done";
      document.getElementById("step-2").className = "st-chip active";
      say(`<b>All 3 Holidays Patched!</b> Now <b>drag the Cu/CuSO<sub>4</sub> Half-Cell Probe</b> along the pipeline to inspect local potential, <b>click km 78</b> under the DC rail viaduct to clamp the Stray-Current Bond, and <b>click km 96</b> to bolt on the Mid-Line Zn Bracelet!`);
    } else {
      say(`<b>Holiday Patched at km ${h.km}!</b> (${done}/3 sealed) — keep sweeping the yellow detector ring along the buried pipe!`);
    }
    renderWorkBay();
  };

  window.setDrain = function (v) {
    P.drainV = parseFloat(v);
    const el = document.getElementById("lbl-drain");
    if (el) el.textContent = `${P.drainV.toFixed(2)} V`;
    if (P.drainV < -1.20) {
      say(`<b>⚠ Overprotection Warning (${P.drainV.toFixed(2)} V CSE)!</b> Pushing km 0 more negative than <b>−1.20 V CSE</b> evolves H<sub>2</sub> gas bubbles underneath the epoxy coating, causing cathodic disbondment!`);
    }
  };
  window.toggleMidZn = function () {
    P.midZn = !P.midZn;
    CorrAudio.sfxInstall();
    if (P.midZn) say(`<b>Mid-Line Sacrificial Zn Bracelet clamped at km 96!</b> Boosting far-end potential locally lets km 120 reach −0.85 V without over-driving km 0 past −1.20 V!`);
    renderWorkBay();
  };
  window.toggleStray = function () {
    P.strayBond = !P.strayBond;
    CorrAudio.sfxInstall();
    if (P.strayBond) say(`<b>Stray-Current Drainage Bond locked at km 78!</b> DC commuter rail traction current now returns safely via the copper drainage bond instead of discharging through the steel pipe wall!`);
    renderWorkBay();
  };
  window.setRefUnit = function (u) { P.refUnit = u; CorrAudio.sfxPick(); renderWorkBay(); };

  window.startSurge = function () {
    const r = evaluate();
    if (!r.safe) {
      say(`<b>⚠ Energizing Unbalanced ICCP Trunkline!</b> Watch where stray DC discharge or H<sub>2</sub> cathodic disbondment eats the pipeline!`);
    }
    P.running = true; P.ended = false; P.surgeT = 0; P.pipeHP = 100;
    document.getElementById("step-2").className = "st-chip done";
    document.getElementById("step-3").className = "st-chip active";
    CorrAudio.sfxDiveStart();
    renderWorkBay();
    say(`<b>20s PEAK DC RAIL SURGE LIVE!</b> Monitoring all 120 km for anodic stray-current discharge &amp; cathodic H<sub>2</sub> blistering!`);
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

  function canvasPt(ev) {
    const r = cv.getBoundingClientRect();
    return { x: (ev.clientX - r.left) * (W / r.width), y: (ev.clientY - r.top) * (H / r.height) };
  }

  cv.addEventListener("pointerdown", ev => {
    if (!P.started || P.running) return;
    const p = canvasPt(ev);
    if (P.stage === 1) {
      P.dragMode = "wand";
      P.wandX = Math.max(PIPE_X0, Math.min(PIPE_X0 + PIPE_W, p.x));
      cv.setPointerCapture(ev.pointerId);
      HOLIDAYS.forEach((h, i) => { if (!h.patched && Math.abs(P.wandX - kmToX(h.km)) < 36) patchHoliday(i); });
      return;
    }
    // Stage 2: Direct Canvas Tactile Controls!
    const strayX = kmToX(78), znX = kmToX(96), probeX = kmToX(P.probeKm);
    // 1. Click Stray-Current Rail Crossing zone (km 78) to toggle Drainage Bond!
    if (Math.abs(p.x - strayX) < 55 && p.y >= 115 && p.y <= 318) {
      toggleStray(); return;
    }
    // 2. Click Mid-Line Zn Bracelet zone (km 96) directly on pipe!
    if (Math.abs(p.x - znX) < 42 && p.y >= PIPE_Y - 22 && p.y <= PIPE_Y + PIPE_H + 26) {
      toggleMidZn(); return;
    }
    // 3. Drag the Cu/CuSO4 Half-Cell Reference Probe anywhere along the 120 km pipeline!
    if (Math.abs(p.x - probeX) < 46 || (p.x >= PIPE_X0 && p.x <= PIPE_X0 + PIPE_W && p.y >= 260 && p.y <= 395)) {
      P.dragMode = "probe";
      P.probeKm = xToKm(p.x);
      cv.setPointerCapture(ev.pointerId);
    }
  });

  cv.addEventListener("pointermove", ev => {
    const p = canvasPt(ev);
    if (P.dragMode === "wand" && P.stage === 1) {
      P.wandX = Math.max(PIPE_X0, Math.min(PIPE_X0 + PIPE_W, p.x));
      HOLIDAYS.forEach((h, i) => { if (!h.patched && Math.abs(P.wandX - kmToX(h.km)) < 32) patchHoliday(i); });
    } else if (P.dragMode === "probe" && P.stage >= 2) {
      P.probeKm = xToKm(p.x);
    } else if (P.started && !P.running) {
      const strayX = kmToX(78), znX = kmToX(96);
      const hit = P.stage === 1
        ? (p.x >= PIPE_X0 && p.x <= PIPE_X0 + PIPE_W && p.y >= 280 && p.y <= 390)
        : ((Math.abs(p.x - strayX) < 55 && p.y >= 115 && p.y <= 318) ||
           (Math.abs(p.x - znX) < 42 && p.y >= PIPE_Y - 22 && p.y <= PIPE_Y + PIPE_H + 26) ||
           (p.x >= PIPE_X0 && p.x <= PIPE_X0 + PIPE_W && p.y >= 260 && p.y <= 395));
      cv.style.cursor = hit ? "grab" : "default";
    }
  });

  cv.addEventListener("pointerup", () => { P.dragMode = null; });

  function renderWorkBay() {
    const r = evaluate();
    const wb = document.getElementById("work-bay");
    if (P.stage === 1) {
      wb.innerHTML = `
        <div class="bay-hdr"><span>STAGE 1 // HIGH-VOLTAGE HOLIDAY DETECTOR SWEEP</span><span style="font-family:var(--mono);font-size:10px;color:var(--cyan);">${r.patchedCount} / 3 HOLIDAYS PATCHED</span></div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
          ${HOLIDAYS.map((h, i) => `<button class="tactile-btn ${h.patched?'good':'trap'}" style="padding:12px;" onclick="patchHoliday(${i})">Holiday @ km ${h.km}<br/><span style="font-size:9.5px;">${h.patched ? "✓ EPOXY PATCHED" : "⚡ CLICK OR SWEEP"}</span></button>`).join("")}
        </div>
        <div style="font-family:var(--mono);font-size:10.5px;color:#cfe2ff;">Drag the glowing yellow detector ring across the buried trunkline above to spark-test &amp; epoxy-patch all 3 coating holidays!</div>
      `;
      return;
    }
    wb.innerHTML = `
      <div class="bay-hdr"><span>STAGE 2 // ICCP RECTIFIER, HALF-CELL PROBE &amp; STRAY BOND</span><span style="font-family:var(--mono);font-size:10px;color:${r.safe ? 'var(--teal)' : 'var(--gold)'};">${r.safe ? "✓ ALL 120 km IN WINDOW" : "TUNE ATTENUATION"}</span></div>
      <div class="ctrl-grid">
        <div class="ctrl-card">
          <div class="ctrl-top">Rectifier Drain Potential (km 0) <span id="lbl-drain">${P.drainV.toFixed(2)} V CSE</span></div>
          <input class="lcars-range" type="range" min="-1.45" max="-0.80" step="0.01" value="${P.drainV}" oninput="setDrain(this.value)" />
          <div style="font-size:9.5px;color:#cfe2ff;font-family:var(--mono);">Keep km 0 ≥ −1.20 V (no H₂ blisters) &amp; km 120 ≤ −0.85 V!</div>
        </div>
        <div class="ctrl-card warm">
          <div class="ctrl-top">Click On Pipeline OR Toggle Here <span>Ref: ${P.refUnit}</span></div>
          <div style="display:flex;gap:5px;">
            <button class="tactile-btn ${P.midZn?'good':''}" style="flex:1;padding:7px 4px;" onclick="toggleMidZn()">${P.midZn ? "✓ Mid-Line Zn (km 96)" : "+ Clamp Zn (km 96)"}</button>
            <button class="tactile-btn ${P.strayBond?'good':''}" style="flex:1;padding:7px 4px;" onclick="toggleStray()">${P.strayBond ? "✓ Stray Bond (km 78)" : "+ Stray Bond (km 78)"}</button>
          </div>
        </div>
      </div>
      <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <div style="display:flex;gap:4px;align-items:center;">
          <span style="font-family:var(--mono);font-size:9.5px;color:#94a3b8;">REF SCALE:</span>
          ${["CSE", "AgAgCl", "SHE"].map(u => `<button class="tactile-btn ${P.refUnit===u?'on':''}" style="padding:4px 8px;font-size:9.5px;" onclick="setRefUnit('${u}')">${u}</button>`).join("")}
        </div>
        ${P.running ? `<span style="font-family:var(--mono);font-size:11px;font-weight:900;color:var(--cyan);">RAIL SURGE LIVE (${Math.ceil(P.surgeDur - P.surgeT)}s)</span>` : `<button class="cta-glow" style="white-space:nowrap;" onclick="startSurge()">▶ RUN 20s DC RAIL SURGE</button>`}
      </div>
    `;
  }

  function finish(won) {
    P.running = false; P.ended = true;
    const r = evaluate();
    const score = won ? Math.round(P.pipeHP * 12) : 0;
    if (window.CorrCurriculum) CorrCurriculum.recordCompletion("m05", score, 0, won);
    const ov = document.getElementById("ov-end"); ov.classList.remove("hidden");
    if (won) {
      CorrAudio.sfxDone();
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--teal);letter-spacing:0.12em;">MISSION 05 CERTIFIED // BUCKEYE MASTERY STICKER EARNED!</div>
        <h2>120 km TRUNKLINE <span>PROTECTED!</span></h2>
        ${window.CorrChars ? CorrChars.inlineCard("sherlock", `<b>Masterful cathodic protection!</b> Every kilometer stayed strictly inside the <b>−0.85 V to −1.20 V CSE</b> protection window with zero stray-current discharge and zero H<sub>2</sub> coating disbondment!`) : ""}
        <p>Score: <b>${score} PTS</b> · Near km 0: <b>${r.eNear.toFixed(2)} V</b> · Stray km 78: <b>${r.eStray.toFixed(2)} V</b> · Far km 120: <b>${r.eFar.toFixed(2)} V CSE</b></p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:10px;">
          <button class="cta-glow" onclick="window.location.href='../hq.html'">◀ RETURN TO HQ MAP</button>
          <button class="cta-glow cyan" onclick="location.reload()">↻ PLAY AGAIN</button>
        </div>
      `;
    } else {
      CorrAudio.sfxCritical();
      if (window.CorrAudio) CorrAudio.speak("sherlock_pipeline_fail");
      let culprit = "";
      if (!r.strayOk) culprit = `<b>Stray-Current Anodic Discharge at km 78!</b> Traction current from the overhead DC commuter rail jumped onto the pipe and exited back into soil at km 78 (spiking E to <b>${r.eStray.toFixed(2)} V CSE</b>), rapidly pitting right through the pipe wall. <b>Fix:</b> Clamp the Metallic Stray-Current Drainage Bond at km 78!`;
      else if (!r.nearOk) culprit = `<b>Near-End Overprotection &amp; H<sub>2</sub> Disbondment at km 0!</b> Driving the rectifier to <b>${r.eNear.toFixed(2)} V CSE</b> (&lt; −1.20 V) evolved hydrogen gas bubbles underneath the coating, peeling it off! <b>Fix:</b> Dial km 0 back near −1.08 V CSE and clamp the Mid-Line Zn Booster at km 96!`;
      else culprit = `<b>Far-End IR-Drop Underprotection at km 120!</b> Soil/electrolyte resistance attenuated potential to <b>${r.eFar.toFixed(2)} V CSE</b> (more positive than the −0.85 V protection criterion). <b>Fix:</b> Clamp the Mid-Line Zn Bracelet at km 96!`;
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--danger);letter-spacing:0.12em;">FORENSIC PIPELINE AUTOPSY // TRUNKLINE RUPTURE</div>
        <h2>TRUNKLINE <span style="color:var(--danger)">BREACHED!</span></h2>
        ${window.CorrChars ? CorrChars.inlineCard("sherlock", `<b>Elementary, my dear engineer!</b> ${culprit}`) : `<p>${culprit}</p>`}
        <div style="display:flex;gap:10px;justify-content:center;margin-top:12px;"><button class="cta-glow" onclick="location.reload()">↻ RE-ENGINEER CP &amp; RETRY</button></div>
      `;
    }
  }

  function update(dt) {
    P.time += dt;
    for (let i = P.sparks.length - 1; i >= 0; i--) {
      const s = P.sparks[i];
      s.x += s.vx * dt; s.y += s.vy * dt; s.life -= dt;
      if (s.life <= 0) P.sparks.splice(i, 1);
    }
    const r = evaluate();
    if (P.running && !P.ended) {
      P.surgeT += dt;
      if (!r.safe) P.pipeHP = Math.max(0, P.pipeHP - 16 * dt);
      if (P.pipeHP <= 0) { finish(false); return; }
      if (P.surgeT >= P.surgeDur) { finish(true); return; }
    }
    document.getElementById("hud-hp").textContent = `${Math.round(P.pipeHP)}%`;
    document.getElementById("hud-hol").textContent = `${r.patchedCount} / 3`;
    document.getElementById("ph-ends").textContent = `Near: ${toUnit(r.eNear).toFixed(2)} V · Far: ${toUnit(r.eFar).toFixed(2)} V (${P.refUnit})`;
    document.getElementById("led-hol").style.background = r.patchedCount === 3 ? "#2ee8a5" : "#ffaa33";
    document.getElementById("led-far").style.background = r.farOk && r.strayOk ? "#2ee8a5" : "#ff7058";
    document.getElementById("led-near").style.background = r.nearOk ? "#2ee8a5" : "#ff4769";
    document.getElementById("tl-near").textContent = `${toUnit(r.eNear).toFixed(2)} V`;
    document.getElementById("tl-stray").textContent = `${toUnit(r.eStray).toFixed(2)} V`;
    document.getElementById("tl-far").textContent = `${toUnit(r.eFar).toFixed(2)} V`;
  }

  function renderScene() {
    const r = evaluate();
    ctx.clearRect(0, 0, W, H);
    if (bgReady) {
      ctx.drawImage(bgImg, 0, 0, W, H);
      ctx.fillStyle = "rgba(4, 12, 24, 0.22)";
      ctx.fillRect(0, 0, W, H);
    } else {
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#08203e"); bg.addColorStop(0.68, "#051428"); bg.addColorStop(1, "#1e293b");
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    }

    // Coastal ICCP Rectifier Cabinet cleanly mounted beside shoreline hut!
    ctx.fillStyle = "rgba(15, 29, 54, 0.94)"; ctx.strokeStyle = r.nearOk ? "#38d6ff" : "#ff4769"; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.roundRect(44, 244, 96, 126, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#ffd166"; ctx.font = "bold 10.5px SF Mono, monospace"; ctx.textAlign = "center";
    ctx.fillText("ICCP DC", 92, 268); ctx.fillText("RECTIFIER", 92, 282);
    ctx.fillStyle = r.nearOk ? "#2ee8a5" : "#ff4769"; ctx.font = "bold 15px SF Mono, monospace";
    ctx.fillText(`${P.drainV.toFixed(2)}V`, 92, 312);
    ctx.fillStyle = "#cbd5e1"; ctx.font = "bold 9px SF Mono, monospace";
    ctx.fillText(r.nearOk ? "SAFE DRAIN" : "H₂ BLISTER!", 92, 336);
    // Drain cable into pipe km 0
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(140, 342); ctx.lineTo(PIPE_X0, 342); ctx.stroke();

    // 120 km Coated Buried/Subsea Steel Trunkline inside sandy geological trench!
    const pipeG = ctx.createLinearGradient(0, PIPE_Y, 0, PIPE_Y + PIPE_H);
    pipeG.addColorStop(0, "#22d3ee"); pipeG.addColorStop(0.45, "#0e7490"); pipeG.addColorStop(1, "#083344");
    ctx.fillStyle = pipeG; ctx.fillRect(PIPE_X0, PIPE_Y, PIPE_W, PIPE_H);
    ctx.strokeStyle = "#67e8f9"; ctx.lineWidth = 2.2; ctx.strokeRect(PIPE_X0, PIPE_Y, PIPE_W, PIPE_H);

    // Animated protective cathodic electron pulses flowing along the pipe!
    for (let k = 0; k < 10; k++) {
      const ex = PIPE_X0 + ((P.time * 110 + k * 102) % PIPE_W);
      ctx.fillStyle = "rgba(255, 209, 102, 0.72)";
      ctx.beginPath(); ctx.arc(ex, PIPE_Y + PIPE_H / 2, 3.2, 0, Math.PI * 2); ctx.fill();
    }

    // Overprotection H2 blistering bubbles at km 0 if drainV < -1.20 V!
    if (!r.nearOk) {
      for (let b = 0; b < 9; b++) {
        ctx.fillStyle = "rgba(255, 71, 105, 0.82)";
        ctx.beginPath();
        ctx.arc(PIPE_X0 + 18 + b * 14, PIPE_Y - ((P.time * 45 + b * 11) % 34), 3.6, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Kilometer markers cleanly below trench
    ctx.fillStyle = "#f8fafc"; ctx.font = "bold 10px SF Mono, monospace"; ctx.textAlign = "center";
    [0, 30, 60, 78, 96, 120].forEach(km => {
      const kx = kmToX(km);
      ctx.fillStyle = "rgba(8, 15, 30, 0.82)"; ctx.fillRect(kx - 22, PIPE_Y + PIPE_H + 8, 44, 17);
      ctx.fillStyle = km === 78 ? "#ffd166" : "#e2e8f0";
      ctx.fillText(`${km} km`, kx, PIPE_Y + PIPE_H + 20);
    });

    // Overhead DC Rail Stray-Current Crossing at km 78 (Clickable!)
    const sx = kmToX(78);
    if (P.strayBond) {
      ctx.strokeStyle = "#2ee8a5"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(sx, 142); ctx.lineTo(sx, PIPE_Y); ctx.stroke();
    } else {
      // Flashing jagged stray-current lightning arc discharging from pipe!
      ctx.strokeStyle = "#ff4769"; ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(sx, 142);
      for (let seg = 1; seg <= 6; seg++) {
        const jx = sx + Math.sin(P.time * 24 + seg * 2.1) * 11;
        ctx.lineTo(jx, 142 + (PIPE_Y - 142) * (seg / 6));
      }
      ctx.stroke();
    }
    ctx.fillStyle = "rgba(9, 16, 32, 0.90)";
    ctx.strokeStyle = P.strayBond ? "#2ee8a5" : "#ff4769"; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(sx - 118, 114, 236, 26, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = P.strayBond ? "#6ef7c7" : "#ff9eb0"; ctx.font = "bold 9.8px SF Mono, monospace";
    ctx.fillText(P.strayBond ? "✓ STRAY BOND DRAINED (km 78)" : "⚡ DC RAIL STRAY! [CLICK TO BOND]", sx, 131);

    // Mid-Line Sacrificial Zn Bracelet at km 96 (Clickable!)
    const zx = kmToX(96);
    if (P.midZn) {
      ctx.fillStyle = "#38d6ff"; ctx.fillRect(zx - 20, PIPE_Y - 6, 40, PIPE_H + 12);
      ctx.strokeStyle = "#e0f2fe"; ctx.lineWidth = 2; ctx.strokeRect(zx - 20, PIPE_Y - 6, 40, PIPE_H + 12);
      ctx.fillStyle = "#04121f"; ctx.font = "bold 11px SF Mono, monospace"; ctx.fillText("Zn", zx, PIPE_Y + 24);
    } else if (P.stage >= 2) {
      ctx.strokeStyle = "rgba(56,214,255,0.75)"; ctx.setLineDash([4, 4]); ctx.lineWidth = 2;
      ctx.strokeRect(zx - 20, PIPE_Y - 6, 40, PIPE_H + 12); ctx.setLineDash([]);
      ctx.fillStyle = "rgba(9, 16, 32, 0.88)"; ctx.fillRect(zx - 58, PIPE_Y - 32, 116, 20);
      ctx.fillStyle = "#7be6ff"; ctx.font = "bold 9px SF Mono, monospace";
      ctx.fillText("[CLICK: +Zn km 96]", zx, PIPE_Y - 19);
    }

    // 3 Coating Holidays
    HOLIDAYS.forEach(h => {
      const hx = kmToX(h.km);
      ctx.fillStyle = h.patched ? "#2ee8a5" : "#ff4769";
      ctx.beginPath(); ctx.arc(hx, PIPE_Y + PIPE_H / 2, 9.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke();
    });

    // Stage 1: Draggable Holiday Detector Ring
    if (P.stage === 1) {
      ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 4.5;
      ctx.beginPath(); ctx.roundRect(P.wandX - 13, PIPE_Y - 16, 26, PIPE_H + 32, 10); ctx.stroke();
      ctx.fillStyle = "rgba(9,16,32,0.9)"; ctx.fillRect(P.wandX - 46, PIPE_Y - 40, 92, 20);
      ctx.fillStyle = "#ffd166"; ctx.font = "bold 9.5px SF Mono, monospace";
      ctx.fillText("◀ DRAG WAND ▶", P.wandX, PIPE_Y - 26);
    } else {
      // Stage 2+: Draggable Cu/CuSO4 Half-Cell Reference Electrode Probe!
      const px = kmToX(P.probeKm);
      ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(px, PIPE_Y - 4); ctx.lineTo(px, PIPE_Y - 62); ctx.stroke();
      ctx.fillStyle = "#b45309"; ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(px - 10, PIPE_Y - 82, 20, 32, 5); ctx.fill(); ctx.stroke();
      // Live digital probe readout bubble!
      const ePr = r.eProbe;
      const prOk = ePr <= -0.85 && ePr >= -1.20;
      ctx.fillStyle = "rgba(8, 15, 32, 0.94)"; ctx.strokeStyle = prOk ? "#2ee8a5" : "#ff4769"; ctx.lineWidth = 1.8;
      ctx.beginPath(); ctx.roundRect(px - 68, PIPE_Y - 114, 136, 28, 7); ctx.fill(); ctx.stroke();
      ctx.fillStyle = prOk ? "#6ef7c7" : "#ff9eb0"; ctx.font = "bold 9.5px SF Mono, monospace";
      ctx.fillText(`km ${Math.round(P.probeKm)}: ${toUnit(ePr).toFixed(2)}V ${P.refUnit}`, px, PIPE_Y - 96);
    }

    // Electric spark burst particles
    P.sparks.forEach(s => {
      ctx.fillStyle = "#fde047";
      ctx.beginPath(); ctx.arc(s.x, s.y, 3.2, 0, Math.PI * 2); ctx.fill();
    });
  }

  function renderScope() {
    const sw = sCv.width, sh = sCv.height;
    sctx.clearRect(0, 0, sw, sh); sctx.fillStyle = "#041214"; sctx.fillRect(0, 0, sw, sh);
    const pad = { l: 46, r: 16, t: 18, b: 24 }, pw = sw - pad.l - pad.r, ph = sh - pad.t - pad.b;

    if (P.scope === "atten") {
      const py = e => pad.t + ((-0.45 - e) / 1.05) * ph;
      // Safe protection window band (-0.85 to -1.20 V CSE)
      sctx.fillStyle = "rgba(46,232,165,0.16)";
      sctx.fillRect(pad.l, py(-0.85), pw, py(-1.20) - py(-0.85));
      // Disbondment danger below -1.20 V CSE
      sctx.fillStyle = "rgba(255,71,105,0.18)";
      sctx.fillRect(pad.l, py(-1.20), pw, pad.t + ph - py(-1.20));

      sctx.strokeStyle = "#38d6ff"; sctx.lineWidth = 2.6;
      sctx.beginPath();
      for (let km = 0; km <= 120; km += 2) {
        const x = pad.l + (km / 120) * pw;
        const y = py(potentialAtKm(km));
        if (km === 0) sctx.moveTo(x, y); else sctx.lineTo(x, y);
      }
      sctx.stroke();

      // Glowing dot tracking live Half-Cell Reference Probe position!
      const prX = pad.l + (P.probeKm / 120) * pw;
      const prY = py(potentialAtKm(P.probeKm));
      sctx.fillStyle = "#ffd166"; sctx.beginPath(); sctx.arc(prX, prY, 5, 0, Math.PI * 2); sctx.fill();
      sctx.strokeStyle = "#fff"; sctx.lineWidth = 1.5; sctx.stroke();

      sctx.fillStyle = "#9bd4c8"; sctx.font = "bold 8.5px SF Mono, monospace"; sctx.textAlign = "right";
      [-0.6, -0.85, -1.2, -1.4].forEach(v => sctx.fillText(v.toFixed(2), pad.l - 4, py(v) + 3));
      sctx.textAlign = "left";
      sctx.fillStyle = "#6ef7c7"; sctx.font = "bold 9px SF Mono, monospace";
      sctx.fillText("SAFE WINDOW (−0.85 to −1.20 V CSE)", pad.l + 8, py(-1.02));
      sctx.fillStyle = "#ff9eb0"; sctx.fillText("H₂ DISBONDMENT (< −1.20 V)", pad.l + 8, py(-1.35));
      sctx.strokeStyle = "#52b89a"; sctx.beginPath(); sctx.moveTo(pad.l, pad.t); sctx.lineTo(pad.l, pad.t + ph); sctx.lineTo(pad.l + pw, pad.t + ph); sctx.stroke();
    } else {
      const r = evaluate();
      sctx.fillStyle = "#ffd166"; sctx.font = "bold 10px SF Mono, monospace"; sctx.textAlign = "left";
      sctx.fillText(`REFERENCE CONVERSION (AT PROBE km ${Math.round(P.probeKm)})`, 18, 22);
      const rows = [
        ["Cu/CuSO₄ (CSE, Soil):", `${r.eProbe.toFixed(3)} V  (Target ≤ −0.85 V)`],
        ["Ag/AgCl (Seawater):", `${(r.eProbe + 0.06).toFixed(3)} V  (Target ≤ −0.79 V)`],
        ["SHE (Std Hydrogen):", `${(r.eProbe + 0.318).toFixed(3)} V  (Target ≤ −0.53 V)`]
      ];
      rows.forEach((rw, i) => {
        sctx.fillStyle = "#94a3b8"; sctx.fillText(rw[0], 18, 56 + i * 32);
        sctx.fillStyle = "#38d6ff"; sctx.fillText(rw[1], 188, 56 + i * 32);
      });
    }
  }

  function renderWave() {
    const ww = wCv.width, wh = wCv.height;
    wctx.clearRect(0, 0, ww, wh); wctx.fillStyle = "#060d1c"; wctx.fillRect(0, 0, ww, wh);
    for (let i = 0; i < 24; i++) {
      const amp = P.running ? Math.sin(P.time * 9 + i) * 7 : 2;
      wctx.fillStyle = "#0099ee"; wctx.fillRect(8 + i * 10.6, wh / 2 - Math.abs(amp) / 2, 6, Math.max(3, Math.abs(amp)));
    }
  }

  let lastT = performance.now();
  function loop(now) {
    const rawDt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    fx.update(rawDt);
    const dt = fx.scaleDt(rawDt);
    if (P.started && !window.__CORR_MODAL_OPEN__) update(dt);
    renderScene(); fx.drawOverlay(ctx, W, H);
    renderScope(); renderWave();
    requestAnimationFrame(loop);
  }
  renderWorkBay();
  requestAnimationFrame(loop);
})();
