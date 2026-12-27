// =============================================================================
// CORROSION OPS // MISSION 05: Trans-Oceanic Subsea Gas Pipeline
// McCafferty Ch. 9 / Jones Ch. 13:
// - Interactive High-Voltage Holiday Detector Ring scanning 120 km pipe
// - ICCP Rectifier Attenuation Curve (-0.85 V CSE protection vs -1.20 V H2 disbondment)
// - Stray-Current DC Rail Interference & Drainage Bond at km 78
// - Cu/CuSO4 (CSE) <-> Ag/AgCl <-> SHE Reference Electrode Scale Converter!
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

  const HOLIDAYS = [
    { km: 28, x: 310, patched: false },
    { km: 64, x: 560, patched: false },
    { km: 102, x: 825, patched: false }
  ];

  const P = {
    started: false,
    stage: 1,          // 1 = Holiday Detector Wand, 2 = ICCP + Stray Current, 3 = 20s Rail Surge
    running: false,
    ended: false,
    scope: "atten",
    time: 0,
    surgeT: 0,
    surgeDur: 20,
    pipeHP: 100,

    wandX: 180,
    draggingWand: false,
    drainV: -1.02,     // Near-end rectifier drain potential (V vs CSE: -0.80 .. -1.45)
    midZn: false,      // Mid-line sacrificial Zn booster bracelet at km 90
    strayBond: false,  // Stray-current metallic drainage bond at km 78
    refUnit: "CSE"     // "CSE" | "AgAgCl" | "SHE"
  };

  function potentialAtKm(km) {
    // Exponential ICCP attenuation along 120 km coated pipe: E(x) = E_nat + (E_drain - E_nat) * exp(-alpha * x)
    const eNat = -0.60;
    const unpatched = HOLIDAYS.filter(h => !h.patched).length;
    const alpha = 0.0085 + unpatched * 0.0035;
    let e = eNat + (P.drainV - eNat) * Math.exp(-alpha * km);
    if (P.midZn) {
      e -= 0.24 * Math.exp(-Math.pow((km - 96) / 38, 2));
    }
    // DC rail stray current discharge spike at km 78 (pushes potential POSITIVE / anodic!)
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
    const patchedCount = HOLIDAYS.filter(h => h.patched).length;
    const nearOk = eNear >= -1.20;
    const farOk = eFar <= -0.85;
    const strayOk = eStray <= -0.85;
    const safe = patchedCount === 3 && nearOk && farOk && strayOk;
    return { eNear, eStray, eFar, patchedCount, nearOk, farOk, strayOk, safe };
  }

  function say(html) { document.getElementById("comms-msg").innerHTML = html; }

  window.beginMission = function () {
    CorrAudio.sfxWake(); P.started = true;
    document.getElementById("ov-start").classList.add("hidden");
    renderWorkBay();
    say(`<b>120 km Trunkline Inspection:</b> Drag the yellow <b>Holiday Detector Ring</b> left-to-right across the coated pipe to spark-detect and patch all 3 hidden coating pinholes!`);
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
    P.wandX = h.x;
    CorrAudio.sfxLockChime();
    const done = HOLIDAYS.filter(x => x.patched).length;
    if (done === 3 && P.stage === 1) {
      P.stage = 2;
      document.getElementById("step-1").className = "st-chip done";
      document.getElementById("step-2").className = "st-chip active";
      say(`<b>All 3 Holidays Patched!</b> Now tune the <b>ICCP Rectifier</b>, install a <b>Mid-Line Zn Bracelet</b> (so far-end km 120 reaches −0.85 V without blistering km 0 below −1.20 V!), and install the <b>Stray-Current Drainage Bond</b> at km 78!`);
    } else {
      say(`<b>Holiday Patched at km ${h.km}!</b> (${done}/3 sealed) — keep sweeping the detector wand along the pipe!`);
    }
    renderWorkBay();
  };

  window.setDrain = function (v) { P.drainV = parseFloat(v); const el = document.getElementById("lbl-drain"); if (el) el.textContent = `${P.drainV.toFixed(2)} V`; };
  window.toggleMidZn = function () { P.midZn = !P.midZn; CorrAudio.sfxInstall(); renderWorkBay(); };
  window.toggleStray = function () { P.strayBond = !P.strayBond; CorrAudio.sfxInstall(); renderWorkBay(); };
  window.setRefUnit = function (u) { P.refUnit = u; CorrAudio.sfxPick(); renderWorkBay(); };

  window.startSurge = function () {
    const r = evaluate();
    if (!r.safe) {
      CorrAudio.sfxDeny();
      const why = !r.nearOk ? "Near-end km 0 is below −1.20 V (H₂ cathodic disbondment!)" : !r.strayOk ? "Stray DC current at km 78 is discharging anodically!" : "Far-end km 120 is above −0.85 V CSE!";
      say(`<b>Cannot Energize Surge:</b> ${why}`);
      return;
    }
    P.running = true; P.ended = false; P.surgeT = 0; P.pipeHP = 100;
    document.getElementById("step-2").className = "st-chip done";
    document.getElementById("step-3").className = "st-chip active";
    CorrAudio.sfxDiveStart();
    renderWorkBay();
    say(`<b>20s PEAK DC RAIL SURGE LIVE!</b> Monitoring all 120 km against anodic discharge and cathodic disbondment!`);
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
    if (!P.started || P.stage !== 1) return;
    P.draggingWand = true;
    const p = canvasPt(ev); P.wandX = Math.max(140, Math.min(960, p.x));
    cv.setPointerCapture(ev.pointerId);
    HOLIDAYS.forEach((h, i) => { if (!h.patched && Math.abs(P.wandX - h.x) < 34) patchHoliday(i); });
  });
  cv.addEventListener("pointermove", ev => {
    if (!P.draggingWand || P.stage !== 1) return;
    const p = canvasPt(ev); P.wandX = Math.max(140, Math.min(960, p.x));
    HOLIDAYS.forEach((h, i) => { if (!h.patched && Math.abs(P.wandX - h.x) < 28) patchHoliday(i); });
  });
  cv.addEventListener("pointerup", () => { P.draggingWand = false; });

  function renderWorkBay() {
    const r = evaluate();
    const wb = document.getElementById("work-bay");
    if (P.stage === 1) {
      wb.innerHTML = `
        <div class="bay-hdr"><span>STAGE 1 // HIGH-VOLTAGE HOLIDAY DETECTOR SWEEP</span><span style="font-family:var(--mono);font-size:10px;color:var(--cyan);">${r.patchedCount} / 3 HOLIDAYS PATCHED</span></div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
          ${HOLIDAYS.map((h, i) => `<button class="tactile-btn ${h.patched?'good':'trap'}" style="padding:12px;" onclick="patchHoliday(${i})">Holiday @ km ${h.km}<br/><span style="font-size:9.5px;">${h.patched ? "✓ EPOXY PATCHED" : "⚡ CLICK OR SWEEP"}</span></button>`).join("")}
        </div>
        <div style="font-family:var(--mono);font-size:10.5px;color:#cfe2ff;">Drag the yellow ring along the subsea pipeline above to detect coating pinholes before turning on ICCP!</div>
      `;
      return;
    }
    wb.innerHTML = `
      <div class="bay-hdr"><span>STAGE 2 // ICCP RECTIFIER &amp; STRAY-CURRENT MITIGATION</span><span style="font-family:var(--mono);font-size:10px;color:${r.safe ? 'var(--teal)' : 'var(--gold)'};">${r.safe ? "✓ ALL 120 km IN WINDOW" : "TUNE ATTENUATION"}</span></div>
      <div class="ctrl-grid">
        <div class="ctrl-card">
          <div class="ctrl-top">Rectifier Drain Potential (km 0) <span id="lbl-drain">${P.drainV.toFixed(2)} V CSE</span></div>
          <input class="lcars-range" type="range" min="-1.45" max="-0.80" step="0.01" value="${P.drainV}" oninput="setDrain(this.value)" />
        </div>
        <div class="ctrl-card warm">
          <div class="ctrl-top">Mid-Line Booster &amp; Stray Bond <span>Ref: ${P.refUnit}</span></div>
          <div style="display:flex;gap:5px;">
            <button class="tactile-btn ${P.midZn?'good':''}" style="flex:1;" onclick="toggleMidZn()">${P.midZn ? "✓ Mid-Line Zn" : "+ Mid-Line Zn"}</button>
            <button class="tactile-btn ${P.strayBond?'good':''}" style="flex:1;" onclick="toggleStray()">${P.strayBond ? "✓ Stray Bond" : "+ Stray Bond"}</button>
          </div>
        </div>
      </div>
      <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <div style="display:flex;gap:4px;">
          ${["CSE", "AgAgCl", "SHE"].map(u => `<button class="tactile-btn ${P.refUnit===u?'on':''}" style="padding:4px 8px;font-size:9.5px;" onclick="setRefUnit('${u}')">${u}</button>`).join("")}
        </div>
        ${P.running ? `<span style="font-family:var(--mono);font-size:11px;font-weight:900;color:var(--cyan);">RAIL SURGE LIVE (${Math.ceil(P.surgeDur - P.surgeT)}s)</span>` : `<button class="cta-glow" style="white-space:nowrap;" onclick="startSurge()">▶ RUN 20s DC RAIL SURGE</button>`}
      </div>
    `;
  }

  function finish(won) {
    P.running = false; P.ended = true;
    const score = won ? Math.round(P.pipeHP * 12) : 0;
    if (window.CorrCurriculum) CorrCurriculum.recordCompletion("m05", score, 0, won);
    const ov = document.getElementById("ov-end"); ov.classList.remove("hidden");
    if (won) {
      CorrAudio.sfxDone();
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--teal);letter-spacing:0.12em;">MISSION 05 CERTIFIED // BUCKEYE MASTERY STICKER EARNED!</div>
        <h2>120 km TRUNKLINE <span>PROTECTED!</span></h2>
        <p>Every kilometer of the subsea pipeline stayed between <b>−0.85 V and −1.20 V vs. CSE</b> with zero stray-current discharge and zero cathodic disbondment (Score: <b>${score}</b>)!</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:10px;">
          <button class="cta-glow" onclick="window.location.href='../hq.html'">◀ RETURN TO HQ MAP</button>
          <button class="cta-glow cyan" onclick="location.reload()">↻ PLAY AGAIN</button>
        </div>
      `;
    } else {
      CorrAudio.sfxCritical();
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--danger);letter-spacing:0.12em;">PIPELINE RUPTURE</div>
        <h2>TRUNKLINE <span style="color:var(--danger)">BREACHED!</span></h2>
        <p>Install the Mid-Line Zn Booster and Stray-Current Drainage Bond, and keep rectifier drain around −1.08 V CSE!</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:10px;"><button class="cta-glow" onclick="location.reload()">↻ RETRY</button></div>
      `;
    }
  }

  function update(dt) {
    P.time += dt;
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
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#08203e"); bg.addColorStop(0.68, "#051428"); bg.addColorStop(1, "#1e293b");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    // ICCP Rectifier Station at km 0 (left)
    ctx.fillStyle = "#1e3a5f"; ctx.strokeStyle = "#38d6ff"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(62, 162, 82, 130, 10); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#ffd166"; ctx.font = "bold 10px SF Mono, monospace"; ctx.textAlign = "center";
    ctx.fillText("ICCP", 103, 195); ctx.fillText("RECTIFIER", 103, 210);
    ctx.fillStyle = r.nearOk ? "#2ee8a5" : "#ff4769";
    ctx.fillText(`${P.drainV.toFixed(2)}V`, 103, 236);

    // 120 km Coated Subsea Gas Trunkline (x = 144..1160, y = 248..294)
    ctx.fillStyle = "#0e7490"; ctx.strokeStyle = "#67e8f9"; ctx.lineWidth = 2.5;
    ctx.fillRect(144, 248, 1020, 44); ctx.strokeRect(144, 248, 1020, 44);

    // Kilometer markers
    ctx.fillStyle = "#94a3b8"; ctx.font = "bold 10px SF Mono, monospace";
    [0, 30, 60, 78, 96, 120].forEach(km => {
      const kx = 144 + (km / 120) * 1020;
      ctx.fillText(`${km} km`, kx, 314);
    });

    // Overhead DC Rail Stray-Current Crossing at km 78 (x = 807)!
    const sx = 144 + (78 / 120) * 1020;
    ctx.strokeStyle = P.strayBond ? "#2ee8a5" : "#ff4769"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(sx, 118); ctx.lineTo(sx, 248); ctx.stroke();
    ctx.fillStyle = P.strayBond ? "#6ef7c7" : "#ff9eb0"; ctx.font = "bold 10px SF Mono, monospace";
    ctx.fillText(P.strayBond ? "✓ STRAY BOND DRAINED (km 78)" : "⚡ DC RAIL STRAY DISCHARGE!", sx, 108);

    // Mid-Line Sacrificial Zn Bracelet at km 96
    if (P.midZn) {
      const zx = 144 + (96 / 120) * 1020;
      ctx.fillStyle = "#38d6ff"; ctx.fillRect(zx - 18, 242, 36, 56);
      ctx.fillStyle = "#04121f"; ctx.fillText("Zn", zx, 274);
    }

    // 3 Coating Holidays
    HOLIDAYS.forEach(h => {
      ctx.fillStyle = h.patched ? "#2ee8a5" : "#ff4769";
      ctx.beginPath(); ctx.arc(h.x, 270, 9, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke();
    });

    // Draggable Holiday Detector Ring in Stage 1
    if (P.stage === 1) {
      ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(P.wandX - 12, 232, 24, 76, 10); ctx.stroke();
      ctx.fillStyle = "#ffd166"; ctx.fillText("WAND", P.wandX, 224);
    }
  }

  function renderScope() {
    const sw = sCv.width, sh = sCv.height;
    sctx.clearRect(0, 0, sw, sh); sctx.fillStyle = "#041214"; sctx.fillRect(0, 0, sw, sh);
    const pad = { l: 44, r: 14, t: 16, b: 22 }, pw = sw - pad.l - pad.r, ph = sh - pad.t - pad.b;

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

      sctx.fillStyle = "#6ef7c7"; sctx.font = "bold 9px SF Mono, monospace";
      sctx.fillText("SAFE WINDOW (−0.85 to −1.20 V CSE)", pad.l + 8, py(-1.02));
      sctx.fillStyle = "#ff9eb0"; sctx.fillText("H₂ DISBONDMENT (< −1.20 V)", pad.l + 8, py(-1.35));
      sctx.strokeStyle = "#52b89a"; sctx.beginPath(); sctx.moveTo(pad.l, pad.t); sctx.lineTo(pad.l, pad.t + ph); sctx.lineTo(pad.l + pw, pad.t + ph); sctx.stroke();
    } else {
      const r = evaluate();
      sctx.fillStyle = "#ffd166"; sctx.font = "bold 10.5px SF Mono, monospace";
      sctx.fillText("REFERENCE ELECTRODE CONVERSION (AT FAR END km 120)", 18, 24);
      const rows = [
        ["Cu/CuSO₄ (CSE, Soil/Pipe):", `${r.eFar.toFixed(3)} V  (Criterion: ≤ −0.85 V)`],
        ["Ag/AgCl (Seawater):", `${(r.eFar + 0.06).toFixed(3)} V  (Criterion: ≤ −0.79 V)`],
        ["SHE (Standard Hydrogen):", `${(r.eFar + 0.318).toFixed(3)} V  (Criterion: ≤ −0.53 V)`]
      ];
      rows.forEach((rw, i) => {
        sctx.fillStyle = "#94a3b8"; sctx.fillText(rw[0], 18, 58 + i * 32);
        sctx.fillStyle = "#38d6ff"; sctx.fillText(rw[1], 192, 58 + i * 32);
      });
    }
  }

  function renderWave() {
    const ww = wCv.width, wh = wCv.height;
    wctx.clearRect(0, 0, ww, wh); wctx.fillStyle = "#060d1c"; wctx.fillRect(0, 0, ww, wh);
    for (let i = 0; i < 24; i++) { wctx.fillStyle = "#0099ee"; wctx.fillRect(8 + i * 10.6, wh / 2 - 1.5, 6, 3); }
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
