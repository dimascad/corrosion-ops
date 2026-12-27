// =============================================================================
// CORROSION OPS // MISSION 12: Lake Erie Roller Coaster Corrosion Fatigue
// - Animated 2D Lake Erie coaster loop with live train cars & salt spray
// - Stage 1: Hands-on Ultrasonic NDT Probe scanning 4 track welds for hidden crack
// - Stage 2: Budget ($140k) Corrosion-Fatigue Engineering (drainage, Zn primer,
//            shot peening, gusset collar) + Paris Law da/dN & S-N Curve scopes
// - Stage 3: Live 1,000-cycle high-G opening weekend endurance run!
// =============================================================================

(function () {
  const cv = document.getElementById("coaster-cv");
  const ctx = cv.getContext("2d");
  const sCv = document.getElementById("scope-cv");
  const sctx = sCv.getContext("2d");
  const wCv = document.getElementById("wave-cv");
  const wctx = wCv.getContext("2d");
  const W = cv.width, H = cv.height;
  const fx = CorrFX.create();

  const BUDGET_MAX = 140;
  // 4 track support welds; Weld #3 (loop bottom, 4.2 G) hides the water-trapped crack!
  const WELDS = [
    { id: 1, x: 215, y: 278, label: "W1 · Lift Hill", cracked: false, scanned: false },
    { id: 2, x: 435, y: 298, label: "W2 · First Drop", cracked: false, scanned: false },
    { id: 3, x: 618, y: 312, label: "W3 · Loop Base (4.2 G)", cracked: true, scanned: false },
    { id: 4, x: 790, y: 270, label: "W4 · Brake Run", cracked: false, scanned: false }
  ];

  const C = {
    started: false,
    stage: 1,         // 1=NDT scan, 2=Fix under $140k, 3=1000-cycle run
    running: false,
    ended: false,
    scope: "paris",
    time: 0,
    trainT: 0,
    cycles: 0,
    crackMm: 3.2,
    probeX: 215,
    probeY: 210,
    dragging: false,

    // Engineering retrofits (Budget = $140k)
    drain: false,     // $30k — drill weep holes to eliminate trapped salty crevice water
    znPrimer: false,  // $45k — sacrificial zinc-rich barrier primer
    peen: false,      // $55k — shot peening compressive stress (slashes ΔK_eff by 40%!)
    gusset: false     // $85k — welded steel reinforcement collar (cuts ΔK by 28%)
  };

  function calcCost() {
    return (C.drain ? 30 : 0) + (C.znPrimer ? 45 : 0) + (C.peen ? 55 : 0) + (C.gusset ? 85 : 0);
  }

  function evaluate() {
    const cost = calcCost();
    const budgetOk = cost <= BUDGET_MAX;
    // Effective cyclic stress intensity range ΔK (MPa√m)
    let dk = 14.5 * Math.sqrt(C.crackMm / 3.2);
    if (C.peen) dk *= 0.58;
    if (C.gusset) dk *= 0.72;
    // Salt-mist crevice accelerates Paris C by 10x unless drained + primed!
    const envMult = (C.drain && C.znPrimer) ? 0.14 : (C.drain || C.znPrimer) ? 0.42 : 1.35;
    const dkTh = (C.drain && C.znPrimer) ? 6.8 : 3.2; // Aqueous corrosion lowers ΔK_th!
    const dadn = dk <= dkTh ? 1e-10 : 1.4e-10 * envMult * Math.pow(dk, 3.05);
    const estEndMm = C.crackMm + dadn * 1000 * 1000; // meters -> mm over 1000 cycles!
    const safe = budgetOk && estEndMm < 7.8;
    return { cost, budgetOk, dk, dkTh, envMult, dadn, estEndMm, safe };
  }

  function say(html) { document.getElementById("comms-msg").innerHTML = html; }

  window.beginMission = function () {
    CorrAudio.sfxWake();
    C.started = true;
    document.getElementById("ov-start").classList.add("hidden");
    renderWorkBay();
    say(`<b>Sandusky Lakefront Coaster Inspection:</b> Drag the yellow <b>Ultrasonic NDT Probe</b> over all 4 support welds (or click a weld) to find the hidden water-trapped fatigue crack!`);
  };

  window.setScope = function (m) {
    C.scope = m; CorrAudio.sfxView();
    document.getElementById("st-paris").classList.toggle("active", m === "paris");
    document.getElementById("st-sn").classList.toggle("active", m === "sn");
  };

  window.scanWeld = function (idx) {
    const w = WELDS[idx];
    if (!w) return;
    C.probeX = w.x; C.probeY = w.y - 16;
    w.scanned = true;
    if (w.cracked) {
      CorrAudio.sfxPinhole();
      if (C.stage === 1) {
        C.stage = 2;
        document.getElementById("step-1").className = "st-chip done";
        document.getElementById("step-2").className = "st-chip active";
        renderWorkBay();
        say(`<b>CRACK FOUND AT W3 (LOOP BASE — 4.2 G)!</b> Trapped Lake Erie salt water inside the tubular weld initiated a <b>3.2 mm corrosion-fatigue crack</b>. Combine drainage, primer, and compressive peening under <b>$140k</b>!`);
      }
    } else {
      CorrAudio.sfxScan();
      say(`<b>${w.label}: Clean Ultrasonic Echo!</b> Keep sweeping the remaining welds to locate the high-G fatigue crack.`);
    }
  };

  window.toggleFix = function (prop) {
    C[prop] = !C[prop];
    CorrAudio.sfxInstall();
    renderWorkBay();
  };

  window.startRun = function () {
    const r = evaluate();
    if (!r.budgetOk) {
      CorrAudio.sfxDeny();
      say(`<b>Over $140k Maintenance Budget ($${r.cost}k)!</b> Drop an expensive option and combine smarter drainage + coating + peening.`);
      return;
    }
    C.running = true; C.ended = false; C.cycles = 0; C.crackMm = 3.2;
    document.getElementById("step-2").className = "st-chip done";
    document.getElementById("step-3").className = "st-chip active";
    CorrAudio.sfxDiveStart();
    renderWorkBay();
    say(`<b>OPENING WEEKEND TEST LIVE!</b> Running 1,000 high-G coaster cycles across the loop — keep crack length <b>a &lt; 8.0 mm</b>!`);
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
    if (!C.started || C.stage !== 1) return;
    C.dragging = true;
    const p = canvasPt(ev); C.probeX = p.x; C.probeY = p.y;
    cv.setPointerCapture(ev.pointerId);
    WELDS.forEach((w, i) => { if (Math.hypot(p.x - w.x, p.y - w.y) < 38) scanWeld(i); });
  });
  cv.addEventListener("pointermove", ev => {
    if (!C.dragging || C.stage !== 1) return;
    const p = canvasPt(ev); C.probeX = p.x; C.probeY = p.y;
    WELDS.forEach((w, i) => { if (!w.scanned && Math.hypot(p.x - w.x, p.y - w.y) < 36) scanWeld(i); });
  });
  cv.addEventListener("pointerup", () => { C.dragging = false; });

  function renderWorkBay() {
    const r = evaluate();
    const wb = document.getElementById("work-bay");
    if (C.stage === 1) {
      wb.innerHTML = `
        <div class="bay-hdr"><span>STAGE 1 // ULTRASONIC NDT WELD INSPECTION</span><span style="font-family:var(--mono);font-size:10px;color:var(--cyan);">DRAG PROBE OR CLICK WELD</span></div>
        <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;">
          ${WELDS.map((w, i) => `<button class="tactile-btn ${w.scanned ? (w.cracked ? 'trap' : 'good') : ''}" style="padding:12px 8px;" onclick="scanWeld(${i})">${w.label}<br/><span style="font-size:9.5px;">${w.scanned ? (w.cracked ? "⚠ CRACK 3.2mm" : "✓ CLEAN") : "SCAN"}</span></button>`).join("")}
        </div>
        <div style="font-family:var(--mono);font-size:10.5px;color:#cfe2ff;">Tip: Drag across the coaster spine above to inspect each weld with live ultrasonic echoes!</div>
      `;
      return;
    }
    wb.innerHTML = `
      <div class="bay-hdr">
        <span>STAGE 2 // BREAK CORROSION FATIGUE (BUDGET: $${r.cost}k / $${BUDGET_MAX}k)</span>
        <span style="font-family:var(--mono);font-size:10px;color:${r.safe ? 'var(--teal)' : 'var(--gold)'};">EST FINAL a: ${r.estEndMm.toFixed(1)} mm</span>
      </div>
      <div class="ctrl-grid">
        <div class="ctrl-card">
          <div class="ctrl-top">Environment Control <span>${C.drain && C.znPrimer ? "DRY + ZINC ✓" : "SALT CREVICE!"}</span></div>
          <div style="display:flex;gap:5px;">
            <button class="tactile-btn ${C.drain?'good':''}" style="flex:1;" onclick="toggleFix('drain')">${C.drain ? "✓ Weep Drains" : "Weep Drains ($30k)"}</button>
            <button class="tactile-btn ${C.znPrimer?'good':''}" style="flex:1;" onclick="toggleFix('znPrimer')">${C.znPrimer ? "✓ Zn Primer" : "Zn Primer ($45k)"}</button>
          </div>
        </div>
        <div class="ctrl-card cool">
          <div class="ctrl-top">Cyclic Stress ΔK Control <span>ΔK = ${r.dk.toFixed(1)} MPa√m</span></div>
          <div style="display:flex;gap:5px;">
            <button class="tactile-btn ${C.peen?'good':''}" style="flex:1;" onclick="toggleFix('peen')">${C.peen ? "✓ Shot Peen" : "Shot Peen ($55k)"}</button>
            <button class="tactile-btn ${C.gusset?'on':''}" style="flex:1;" onclick="toggleFix('gusset')">${C.gusset ? "✓ Gusset" : "Gusset ($85k)"}</button>
          </div>
        </div>
      </div>
      <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:center;gap:10px;">
        <span style="font-family:var(--mono);font-size:10px;color:${r.safe ? 'var(--teal)' : 'var(--gold)'};">
          ${!r.budgetOk ? "⚠ Over $140k budget!" : r.safe ? "✓ Paris-law growth arrested — ready for 1,000 cycles!" : "Remove salt water & cut ΔK so final crack stays < 8.0 mm"}
        </span>
        ${C.running ? `<span style="font-family:var(--mono);font-size:11px;font-weight:900;color:var(--coral);">RUNNING 1,000 CYCLES...</span>` : `<button class="cta-glow" style="white-space:nowrap;" onclick="startRun()">▶ RUN 1,000 CYCLES</button>`}
      </div>
    `;
  }

  function finish(won) {
    C.running = false; C.ended = true;
    const r = evaluate();
    const score = won ? Math.round((8.0 - C.crackMm) * 180 + (BUDGET_MAX - r.cost) * 4) : 0;
    if (window.CorrCurriculum) CorrCurriculum.recordCompletion("m12", score, r.cost, won);
    const ov = document.getElementById("ov-end"); ov.classList.remove("hidden");
    if (won) {
      CorrAudio.sfxDone();
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--teal);letter-spacing:0.12em;">MISSION 12 CERTIFIED // OHIO BUCKEYE STICKER EARNED!</div>
        <h2>COASTER CLEARED FOR <span>OPENING DAY!</span></h2>
        <p>After 1,000 high-G loop cycles in Lake Erie salt mist, weld crack length stayed safely at <b>${C.crackMm.toFixed(2)} mm</b> (&lt; 8.0 mm critical) for <b>$${r.cost}k</b> (Score: <b>${score}</b>)!</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:10px;">
          <button class="cta-glow" onclick="window.location.href='../hq.html'">◀ RETURN TO HQ MAP</button>
          <button class="cta-glow cyan" onclick="location.reload()">↻ PLAY AGAIN</button>
        </div>
      `;
    } else {
      CorrAudio.sfxCritical();
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--danger);letter-spacing:0.12em;">LOOP WELD FRACTURE // CORROSION FATIGUE</div>
        <h2>TRACK WELD <span style="color:var(--danger)">FRACTURED!</span></h2>
        <p>Cyclic 4.2 G loading in Lake Erie salt water drove crack length past <b>8.0 mm</b>! Try <b>Weep Drains ($30k) + Zn Primer ($45k) + Shot Peening ($55k)</b> ($130k total) to restore the fatigue endurance threshold!</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:10px;">
          <button class="cta-glow" onclick="location.reload()">↻ RE-ENGINEER &amp; RETRY</button>
          <button class="cta-glow cyan" onclick="window.location.href='../hq.html'">◀ RETURN TO HQ MAP</button>
        </div>
      `;
    }
  }

  function update(dt) {
    C.time += dt;
    C.trainT = (C.trainT + dt * (C.running ? 0.55 : 0.22)) % 1;
    const r = evaluate();

    if (C.running && !C.ended) {
      const dCycles = 115 * dt;
      C.cycles = Math.min(1000, C.cycles + dCycles);
      C.crackMm += r.dadn * dCycles * 1000;
      if (C.crackMm >= 8.0) {
        C.running = false;
        fx.trigger("wing_snap", 618, 312, () => finish(false), 1.8);
        return;
      }
      if (C.cycles >= 1000) { finish(true); return; }
    }

    document.getElementById("hud-a").textContent = `${C.crackMm.toFixed(2)} mm`;
    document.getElementById("hud-cap").textContent = `$${r.cost}k/$${BUDGET_MAX}k`;
    document.getElementById("ch-load").textContent = `Peak Loop Load: 4.2 G · ΔK = ${r.dk.toFixed(1)} MPa√m`;
    document.getElementById("ch-rate").textContent = `da/dN = ${r.dadn.toExponential(1)} m/cycle`;
    document.getElementById("led-ndt").style.background = C.stage > 1 ? "#2ee8a5" : "#ffaa33";
    document.getElementById("led-env").style.background = (C.drain && C.znPrimer) ? "#2ee8a5" : "#ff7058";
    document.getElementById("led-dk").style.background = r.safe ? "#2ee8a5" : "#ff7058";
    document.getElementById("tl-dk").textContent = `${r.dk.toFixed(1)} MPa√m`;
    document.getElementById("tl-a").textContent = `${C.crackMm.toFixed(2)} mm`;
    document.getElementById("tl-n").textContent = `${Math.round(C.cycles)} / 1000`;
  }

  function trackPoint(u) {
    // Smooth parametric path: climb -> drop -> vertical loop centered at (618, 224) -> exit
    if (u < 0.35) {
      const t = u / 0.35;
      return { x: 70 + t * 548, y: 290 - Math.sin(t * Math.PI) * 140 + t * 22 };
    } else if (u < 0.72) {
      const ang = ((u - 0.35) / 0.37) * Math.PI * 2 + Math.PI * 0.5;
      return { x: 618 + Math.cos(ang) * 86, y: 226 + Math.sin(ang) * 86 };
    } else {
      const t = (u - 0.72) / 0.28;
      return { x: 618 + t * 240, y: 312 - Math.sin(t * Math.PI * 0.6) * 58 };
    }
  }

  function renderScene() {
    const r = evaluate();
    ctx.clearRect(0, 0, W, H);
    // Lake Erie sunset sky & water
    const sky = ctx.createLinearGradient(0, 0, 0, 340);
    sky.addColorStop(0, "#102145"); sky.addColorStop(0.65, "#3b2c5c"); sky.addColorStop(1, "#e07a5f");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, 340);
    ctx.fillStyle = "#0e3b5c"; ctx.fillRect(0, 340, W, H - 340);

    // Support columns
    ctx.strokeStyle = "#475569"; ctx.lineWidth = 6;
    WELDS.forEach(w => { ctx.beginPath(); ctx.moveTo(w.x, w.y); ctx.lineTo(w.x, 380); ctx.stroke(); });

    // Coaster scarlet tubular steel track!
    ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 7;
    ctx.beginPath();
    for (let i = 0; i <= 120; i++) {
      const p = trackPoint(i / 120);
      if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
    }
    ctx.stroke();

    // Animated 3-car coaster train!
    for (let k = 0; k < 3; k++) {
      const p = trackPoint((C.trainT - k * 0.022 + 1) % 1);
      ctx.fillStyle = k === 0 ? "#ffd166" : "#38d6ff";
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(p.x, p.y, 7.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    // 4 Inspectable Welds
    WELDS.forEach(w => {
      ctx.fillStyle = w.scanned ? (w.cracked ? "#ff4769" : "#2ee8a5") : "#ffd166";
      ctx.beginPath(); ctx.arc(w.x, w.y, 9, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#fff"; ctx.font = "bold 9.5px SF Mono, monospace"; ctx.textAlign = "center";
      ctx.fillText(w.label, w.x, w.y + 24);
    });

    // Handheld Ultrasonic NDT Probe in Stage 1
    if (C.stage === 1) {
      ctx.fillStyle = "#ffd166"; ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(C.probeX - 14, C.probeY - 24, 28, 26, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#0f172a"; ctx.font = "bold 9px SF Mono, monospace"; ctx.fillText("NDT", C.probeX, C.probeY - 8);
    }

    // Right Inset: 200x LOOP BASE TUBULAR WELD CRACK CUTAWAY
    const ix = 890, iy = 122, iw = 368, ih = 278;
    ctx.save();
    ctx.fillStyle = "rgba(8, 13, 30, 0.94)"; ctx.strokeStyle = r.safe ? "#2ee8a5" : "#ff7058"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.roundRect(ix, iy, iw, ih, 16); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#ffd166"; ctx.font = "bold 10.5px SF Mono, monospace"; ctx.textAlign = "left";
    ctx.fillText("200× LOOP BASE WELD (4.2 G CYCLIC)", ix + 14, iy + 22);

    // Steel tube wall + trapped salt water pool (disappears when drained!)
    ctx.fillStyle = "#64748b"; ctx.fillRect(ix + 18, iy + 125, iw - 36, 95);
    if (!C.drain) {
      ctx.fillStyle = "rgba(56, 214, 255, 0.42)"; ctx.fillRect(ix + 18, iy + 92, iw - 36, 33);
      ctx.fillStyle = "#7be6ff"; ctx.fillText("TRAPPED LAKE ERIE SALT WATER!", ix + 24, iy + 112);
    } else {
      ctx.fillStyle = "#6ef7c7"; ctx.fillText("✓ WEEP-HOLE DRAINED (DRY WELD)", ix + 24, iy + 112);
    }
    // Growing fatigue crack downward into wall!
    const crPx = Math.min(92, (C.crackMm / 8.0) * 90);
    ctx.strokeStyle = "#ff4769"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(ix + iw / 2, iy + 125); ctx.lineTo(ix + iw / 2 + 8, iy + 125 + crPx * 0.5); ctx.lineTo(ix + iw / 2 - 4, iy + 125 + crPx); ctx.stroke();

    ctx.fillStyle = "#fff"; ctx.font = "bold 10.5px SF Mono, monospace";
    ctx.fillText(`Crack Length a = ${C.crackMm.toFixed(2)} mm / 8.0 mm`, ix + 18, iy + ih - 24);
    ctx.fillStyle = "#b8cce8"; ctx.font = "bold 9.5px SF Mono, monospace";
    ctx.fillText(C.peen ? "✓ Compressive Shot Peening Closing Crack Tip" : "Tensile weld residual stress pulling crack open", ix + 18, iy + ih - 9);
    ctx.restore();
  }

  function renderScope() {
    const sw = sCv.width, sh = sCv.height;
    sctx.clearRect(0, 0, sw, sh); sctx.fillStyle = "#041214"; sctx.fillRect(0, 0, sw, sh);
    const pad = { l: 44, r: 14, t: 16, b: 22 }, pw = sw - pad.l - pad.r, ph = sh - pad.t - pad.b;
    const r = evaluate();

    if (C.scope === "paris") {
      sctx.strokeStyle = "#2ee8a5"; sctx.lineWidth = 2.2;
      sctx.beginPath(); sctx.moveTo(pad.l + 40, pad.t + ph - 10); sctx.lineTo(pad.l + pw - 20, pad.t + 38); sctx.stroke();
      sctx.strokeStyle = "#ff7058"; sctx.lineWidth = 2.4;
      sctx.beginPath(); sctx.moveTo(pad.l + 15, pad.t + ph - 10); sctx.lineTo(pad.l + pw - 20, pad.t + 14); sctx.stroke();
      const dotX = pad.l + Math.min(pw - 8, (r.dk / 24) * pw);
      const dotY = pad.t + ph - Math.min(ph - 8, Math.max(8, ((Math.log10(r.dadn) + 10) / 5) * ph));
      sctx.fillStyle = r.safe ? "#2ee8a5" : "#ff4769";
      sctx.beginPath(); sctx.arc(dotX, dotY, 6, 0, Math.PI * 2); sctx.fill();
      sctx.fillStyle = "#ff9eb0"; sctx.font = "bold 9px SF Mono, monospace"; sctx.fillText("Salt Mist (10× faster!)", pad.l + 10, pad.t + 16);
      sctx.fillStyle = "#6ef7c7"; sctx.fillText("Dry Air Baseline", pad.l + 10, pad.t + 32);
    } else {
      // S-N Curve: Dry air hits flat endurance limit; Salt spray keeps dropping!
      sctx.strokeStyle = "#2ee8a5"; sctx.lineWidth = 2.4;
      sctx.beginPath(); sctx.moveTo(pad.l, pad.t + 16); sctx.lineTo(pad.l + pw * 0.55, pad.t + ph * 0.55); sctx.lineTo(pad.l + pw, pad.t + ph * 0.55); sctx.stroke();
      sctx.strokeStyle = "#ff4769"; sctx.lineWidth = 2.4;
      sctx.beginPath(); sctx.moveTo(pad.l, pad.t + 22); sctx.lineTo(pad.l + pw, pad.t + ph - 6); sctx.stroke();
      sctx.fillStyle = "#6ef7c7"; sctx.font = "bold 9px SF Mono, monospace"; sctx.fillText("Air: Endurance Limit!", pad.l + pw * 0.52, pad.t + ph * 0.48);
      sctx.fillStyle = "#ff9eb0"; sctx.fillText("Salt Water: NO Endurance Limit!", pad.l + pw * 0.35, pad.t + ph - 12);
    }
    sctx.strokeStyle = "#52b89a"; sctx.beginPath(); sctx.moveTo(pad.l, pad.t); sctx.lineTo(pad.l, pad.t + ph); sctx.lineTo(pad.l + pw, pad.t + ph); sctx.stroke();
  }

  function renderWave() {
    const ww = wCv.width, wh = wCv.height;
    wctx.clearRect(0, 0, ww, wh); wctx.fillStyle = "#080d1d"; wctx.fillRect(0, 0, ww, wh);
    for (let i = 0; i < 24; i++) {
      wctx.fillStyle = "#2ee8a5";
      wctx.fillRect(8 + i * 10.6, wh / 2 - 1.5, 6, 3);
    }
  }

  let lastT = performance.now();
  function loop(now) {
    const rawDt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    fx.update(rawDt);
    const dt = fx.scaleDt(rawDt);
    if (C.started && !window.__CORR_MODAL_OPEN__) update(dt);
    const sh = fx.getShake();
    ctx.save(); ctx.translate(sh.x, sh.y); renderScene(); ctx.restore();
    fx.drawOverlay(ctx, W, H);
    renderScope(); renderWave();
    requestAnimationFrame(loop);
  }
  renderWorkBay();
  requestAnimationFrame(loop);
})();
