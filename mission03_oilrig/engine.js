// =============================================================================
// CORROSION OPS // MISSION 03: Offshore Oil Rig & Subsea Blowout Preventer (BOP)
// McCafferty Ch. 6: Galvanic Series, Area-Ratio Pinhole Trap, Dielectric Isolation,
// Sacrificial Anode Sizing & Draggable Ag/AgCl Seabed IR-Drop Reference Probe!
// =============================================================================

(function () {
  const cv = document.getElementById("rig-cv");
  const ctx = cv.getContext("2d");
  const sCv = document.getElementById("scope-cv");
  const sctx = sCv.getContext("2d");
  const wCv = document.getElementById("wave-cv");
  const wctx = wCv.getContext("2d");
  const W = cv.width, H = cv.height;
  const fx = CorrFX.create();

  const R = {
    started: false,
    stage: 1,         // 1 = Diagnose Pinhole Trap, 2 = Fix BOP + Map IR Drop, 3 = 20s Pressure Surge
    running: false,
    ended: false,
    scope: "evans",
    time: 0,
    surgeT: 0,
    surgeDur: 20,
    boltHP: 100,

    // Engineering fixes
    coatMode: "anode_only", // "anode_only" (TRAP!) | "cathode" | "both"
    dielectric: false,      // PTFE sleeve & washers break galvanic circuit!
    znAnodes: 0,            // 0, 1, 2 sacrificial Zn anode pods!
    probePos: 0.72,         // Draggable Ag/AgCl reference probe along BOP manifold (0..1)
    draggingProbe: false
  };

  function evaluate() {
    const areaRatio = R.dielectric ? 1 : (R.coatMode === "anode_only" ? 100 : R.coatMode === "cathode" ? 2 : 1);
    const pinholeTrap = (!R.dielectric && R.coatMode === "anode_only");
    // Potential along manifold (x = 0 near Zn anode -> x = 1 far end suffers IR drop!)
    const baseE = R.znAnodes === 2 ? -0.96 : R.znAnodes === 1 ? -0.84 : (R.dielectric ? -0.64 : -0.42);
    const irSlope = R.znAnodes === 2 ? 0.08 : R.znAnodes === 1 ? 0.14 : 0.04;
    const probeE = baseE + R.probePos * irSlope;
    const farEndE = baseE + irSlope;

    let cr = 0.06;
    if (pinholeTrap && R.znAnodes === 0) cr = 6.4;
    else if (!R.dielectric && R.coatMode === "anode_only" && R.znAnodes === 1) cr = 1.1;
    else if (R.dielectric && R.znAnodes === 0) cr = 0.24;
    else if (farEndE <= -0.80 && !pinholeTrap) cr = 0.03;
    else cr = 0.32;

    const cpOk = farEndE <= -0.80 || (R.dielectric && R.znAnodes >= 1);
    const arOk = !pinholeTrap && areaRatio <= 2;
    const safe = arOk && cpOk && cr <= 0.12;
    return { areaRatio, pinholeTrap, baseE, irSlope, probeE, farEndE, cr, cpOk, arOk, safe };
  }

  function say(html) { document.getElementById("comms-msg").innerHTML = html; }

  window.beginMission = function () {
    CorrAudio.sfxWake(); R.started = true;
    document.getElementById("ov-start").classList.add("hidden");
    renderWorkBay();
    say(`<b>Subsea BOP Inspection:</b> Cut-Corners coated ONLY the carbon steel bolts on a huge bare alloy manifold. Diagnose why a single scratch is eating the bolts at <b>6.4 mm/yr</b>!`);
  };

  window.setScope = function (m) {
    R.scope = m; CorrAudio.sfxView();
    document.getElementById("st-evans").classList.toggle("active", m === "evans");
    document.getElementById("st-ir").classList.toggle("active", m === "ir");
  };

  window.answerDiag = function (ans) {
    if (ans === "pinhole") {
      R.stage = 2;
      document.getElementById("step-1").className = "st-chip done";
      document.getElementById("step-2").className = "st-chip active";
      CorrAudio.sfxLockChime();
      renderWorkBay();
      say(`<b>Correct — Classic 100:1 Galvanic Pinhole Trap!</b> Now re-coat the <b>cathode manifold</b> (or isolate bolts with PTFE dielectric sleeves), mount sacrificial <b>Zn anodes</b>, and drag the <b>Ag/AgCl probe</b> to verify far-end IR drop stays ≤ −0.80 V!`);
    } else {
      CorrAudio.sfxDeny();
      if (window.CorrCurriculum) CorrCurriculum.recordMisconception("coating_pinhole_trap", "m03", "Missed anode-coating pinhole trap");
      say(`<b>Look at the Area Ratio (100:1)!</b> Painting ONLY the steel anode shrinks A<sub>a</sub> at a scratch while leaving the entire noble cathode bare — cramming all cathodic current into one tiny pinhole!`);
    }
  };

  window.setCoat = function (m) { R.coatMode = m; CorrAudio.sfxInstall(); renderWorkBay(); };
  window.toggleDiel = function () { R.dielectric = !R.dielectric; CorrAudio.sfxInstall(); renderWorkBay(); };
  window.setZn = function (n) { R.znAnodes = n; CorrAudio.sfxInstall(); renderWorkBay(); };

  window.startSurge = function () {
    const r = evaluate();
    if (!r.safe) {
      CorrAudio.sfxDeny();
      say(`<b>BOP Not Protected Yet!</b> Eliminate the 100:1 anode-coating pinhole trap (coat the cathode or install PTFE dielectric sleeves) and add enough Zn anodes so far-end potential stays ≤ −0.80 V vs Ag/AgCl.`);
      return;
    }
    R.running = true; R.ended = false; R.surgeT = 0; R.boltHP = 100;
    document.getElementById("step-2").className = "st-chip done";
    document.getElementById("step-3").className = "st-chip active";
    CorrAudio.sfxDiveStart();
    renderWorkBay();
    say(`<b>20s DEEPWATER PRESSURE SURGE LIVE!</b> High-velocity seafloor current is testing IR drop and galvanic isolation across the BOP flange!`);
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

  // Drag Ag/AgCl Reference Probe horizontally along BOP manifold (x = 220..760)!
  function canvasPt(ev) {
    const r = cv.getBoundingClientRect();
    return { x: (ev.clientX - r.left) * (W / r.width), y: (ev.clientY - r.top) * (H / r.height) };
  }
  cv.addEventListener("pointerdown", ev => {
    if (!R.started) return;
    const p = canvasPt(ev);
    if (p.x >= 200 && p.x <= 780 && p.y >= 150 && p.y <= 370) {
      R.draggingProbe = true;
      R.probePos = Math.max(0, Math.min(1, (p.x - 220) / 540));
      setScope("ir");
      cv.setPointerCapture(ev.pointerId);
    }
  });
  cv.addEventListener("pointermove", ev => {
    if (!R.draggingProbe) return;
    const p = canvasPt(ev);
    R.probePos = Math.max(0, Math.min(1, (p.x - 220) / 540));
  });
  cv.addEventListener("pointerup", () => { R.draggingProbe = false; });

  function renderWorkBay() {
    const r = evaluate();
    const wb = document.getElementById("work-bay");
    if (R.stage === 1) {
      wb.innerHTML = `
        <div class="bay-hdr"><span>STAGE 1 // DIAGNOSE THE BOP BOLT FAILURE</span><span style="font-family:var(--mono);font-size:10px;color:var(--coral);">A<sub>c</sub> / A<sub>a</sub> = 100 : 1</span></div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
          <button class="tactile-btn good" style="padding:10px;text-align:left;" onclick="answerDiag('pinhole')"><b>A. Anode Pinhole Trap</b><br/><span style="font-size:9.5px;color:#cfe2ff;">Coating only the steel bolts forces all cathodic current from the huge bare manifold into one tiny scratch.</span></button>
          <button class="tactile-btn" style="padding:10px;text-align:left;" onclick="answerDiag('erosion')"><b>B. High-Temp Oxidation</b><br/><span style="font-size:9.5px;color:#cfe2ff;">Cold 4 °C seabed water forms spalling parabolic oxide scales.</span></button>
          <button class="tactile-btn" style="padding:10px;text-align:left;" onclick="answerDiag('safe')"><b>C. Coating Helped</b><br/><span style="font-size:9.5px;color:#cfe2ff;">Painting the anode always reduces penetration rate at scratches.</span></button>
        </div>
      `;
      return;
    }
    wb.innerHTML = `
      <div class="bay-hdr"><span>STAGE 2 // BREAK GALVANIC COUPLE &amp; SIZE SACRIFICIAL Zn CP</span><span style="font-family:var(--mono);font-size:10px;color:${r.safe ? 'var(--teal)' : 'var(--gold)'};">FAR END: ${r.farEndE.toFixed(2)} V</span></div>
      <div class="ctrl-grid">
        <div class="ctrl-card warm">
          <div class="ctrl-top">Coating Strategy <span>Ratio ${r.areaRatio}:1</span></div>
          <div style="display:flex;gap:4px;">
            <button class="tactile-btn ${R.coatMode==='anode_only'?'trap':''}" style="flex:1;" onclick="setCoat('anode_only')">Anode Only</button>
            <button class="tactile-btn ${R.coatMode==='cathode'?'good':''}" style="flex:1;" onclick="setCoat('cathode')">Coat Cathode</button>
            <button class="tactile-btn ${R.coatMode==='both'?'good':''}" style="flex:1;" onclick="setCoat('both')">Coat Both</button>
          </div>
        </div>
        <div class="ctrl-card">
          <div class="ctrl-top">Dielectric &amp; Sacrificial Zn Anodes <span>${R.znAnodes} Zn Pods</span></div>
          <div style="display:flex;gap:4px;">
            <button class="tactile-btn ${R.dielectric?'good':''}" style="flex:1;" onclick="toggleDiel()">${R.dielectric ? "✓ PTFE Sleeve" : "PTFE Sleeve"}</button>
            <button class="tactile-btn ${R.znAnodes===1?'on':''}" onclick="setZn(1)">1 Zn</button>
            <button class="tactile-btn ${R.znAnodes===2?'good':''}" onclick="setZn(2)">2 Zn</button>
          </div>
        </div>
      </div>
      <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:center;gap:10px;">
        <span style="font-family:var(--mono);font-size:10px;color:${r.safe ? 'var(--teal)' : 'var(--gold)'};">Drag the yellow Ag/AgCl probe on the manifold above to check IR drop!</span>
        ${R.running ? `<span style="font-family:var(--mono);font-size:11px;font-weight:900;color:var(--cyan);">SURGE TEST LIVE (${Math.ceil(R.surgeDur - R.surgeT)}s)</span>` : `<button class="cta-glow" style="white-space:nowrap;" onclick="startSurge()">▶ START 20s SURGE TEST</button>`}
      </div>
    `;
  }

  function finish(won) {
    R.running = false; R.ended = true;
    const score = won ? Math.round(R.boltHP * 12) : 0;
    if (window.CorrCurriculum) CorrCurriculum.recordCompletion("m03", score, 0, won);
    const ov = document.getElementById("ov-end"); ov.classList.remove("hidden");
    if (won) {
      CorrAudio.sfxDone();
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--teal);letter-spacing:0.12em;">MISSION 03 CERTIFIED // BUCKEYE MASTERY STICKER EARNED!</div>
        <h2>SUBSEA BOP <span>PROTECTED!</span></h2>
        <p>You eliminated the 100:1 galvanic pinhole trap, verified seabed IR drop with the Ag/AgCl probe, and held flange bolt integrity at <b>${Math.round(R.boltHP)}%</b> through the pressure surge (Score: <b>${score}</b>)!</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:10px;">
          <button class="cta-glow" onclick="window.location.href='../hq.html'">◀ RETURN TO HQ MAP</button>
          <button class="cta-glow cyan" onclick="location.reload()">↻ PLAY AGAIN</button>
        </div>
      `;
    } else {
      CorrAudio.sfxCritical();
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--danger);letter-spacing:0.12em;">BOP FLANGE FAILURE</div>
        <h2>BOLTS <span style="color:var(--danger)">SHEARED!</span></h2>
        <p>Coat the cathode manifold (or install PTFE dielectric sleeves) and mount 2 sacrificial Zn anode pods so far-end IR drop stays below −0.80 V!</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:10px;"><button class="cta-glow" onclick="location.reload()">↻ RETRY</button></div>
      `;
    }
  }

  function update(dt) {
    R.time += dt;
    const r = evaluate();
    if (R.running && !R.ended) {
      R.surgeT += dt;
      if (!r.safe) R.boltHP = Math.max(0, R.boltHP - 16 * dt);
      if (R.boltHP <= 0) { finish(false); return; }
      if (R.surgeT >= R.surgeDur) { finish(true); return; }
    }
    document.getElementById("hud-hp").textContent = `${Math.round(R.boltHP)}%`;
    document.getElementById("hud-ar").textContent = `${r.areaRatio}:1`;
    document.getElementById("hud-ar").style.color = r.arOk ? "var(--teal)" : "var(--coral)";
    document.getElementById("rh-e").textContent = `Probe E: ${r.probeE.toFixed(2)} V vs Ag/AgCl`;
    document.getElementById("rh-cr").textContent = `Bolt CR: ${r.cr.toFixed(2)} mm/yr (${r.pinholeTrap ? "PINHOLE!" : r.safe ? "SAFE" : "ACTIVE"})`;
    document.getElementById("rh-cr").style.color = r.safe ? "var(--teal)" : "var(--coral)";
    document.getElementById("led-ar").style.background = r.arOk ? "#2ee8a5" : "#ff4769";
    document.getElementById("led-cp").style.background = r.cpOk ? "#2ee8a5" : "#ff7058";
    document.getElementById("tl-ar").textContent = `${r.areaRatio}:1`;
    document.getElementById("tl-e").textContent = `${r.probeE.toFixed(2)} V`;
    document.getElementById("tl-cr").textContent = `${r.cr.toFixed(2)} mm/yr`;
  }

  function renderScene() {
    const r = evaluate();
    ctx.clearRect(0, 0, W, H);
    // Deep continental shelf ocean gradient
    const g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#0b2e4d"); g.addColorStop(0.75, "#061b33"); g.addColorStop(1, "#1e293b");
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    // Massive Stainless/Nickel Subsea BOP Manifold (x = 220..760, y = 210..330)
    ctx.fillStyle = R.coatMode === "cathode" || R.coatMode === "both" ? "#0f766e" : "#94a3b8";
    ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.roundRect(220, 212, 540, 118, 16); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fff"; ctx.font = "bold 12px SF Mono, monospace"; ctx.textAlign = "center";
    ctx.fillText(R.coatMode === "anode_only" ? "BARE NOBLE ALLOY MANIFOLD (HUGE CATHODE!)" : "COATED BOP MANIFOLD (LOW O₂ FLUX)", 490, 276);

    // Vertical BOP stack riser
    ctx.fillStyle = "#475569"; ctx.fillRect(420, 95, 140, 118);
    ctx.strokeStyle = "#cbd5e1"; ctx.strokeRect(420, 95, 140, 118);

    // Carbon Steel Flange Bolts along top rim (with optional PTFE green dielectric sleeves!)
    for (let i = 0; i < 6; i++) {
      const bx = 260 + i * 92;
      if (R.dielectric) {
        ctx.fillStyle = "#2ee8a5"; ctx.fillRect(bx - 12, 198, 24, 24);
      }
      ctx.fillStyle = r.pinholeTrap ? "#ff7058" : "#cbd5e1";
      ctx.fillRect(bx - 7, 194, 14, 28);
    }

    // Sacrificial Zinc Anode Pods bolted on left & right!
    if (R.znAnodes >= 1) {
      ctx.fillStyle = "#38d6ff"; ctx.fillRect(184, 240, 32, 68);
      ctx.fillStyle = "#04121f"; ctx.font = "bold 10px SF Mono, monospace"; ctx.fillText("Zn", 200, 278);
    }
    if (R.znAnodes >= 2) {
      ctx.fillStyle = "#38d6ff"; ctx.fillRect(764, 240, 32, 68);
      ctx.fillStyle = "#04121f"; ctx.font = "bold 10px SF Mono, monospace"; ctx.fillText("Zn", 780, 278);
    }

    // Draggable Ag/AgCl Seabed Reference Electrode Probe!
    const px = 220 + R.probePos * 540;
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(px, 68); ctx.lineTo(px, 178); ctx.stroke();
    ctx.fillStyle = "#ffd166";
    ctx.beginPath(); ctx.roundRect(px - 28, 162, 56, 22, 6); ctx.fill();
    ctx.fillStyle = "#0f172a"; ctx.font = "bold 9.5px SF Mono, monospace";
    ctx.fillText("Ag/AgCl", px, 177);

    // Right Inset: BOLT SCRATCH ZOOM
    const ix = 885, iy = 124, iw = 372, ih = 276;
    ctx.save();
    ctx.fillStyle = "rgba(8,14,30,0.94)"; ctx.strokeStyle = r.safe ? "#2ee8a5" : "#ff4769"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.roundRect(ix, iy, iw, ih, 16); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#ffd166"; ctx.font = "bold 10.5px SF Mono, monospace"; ctx.textAlign = "left";
    ctx.fillText("GALVANIC FLANGE BOLT CROSS-SECTION", ix + 14, iy + 22);
    ctx.fillStyle = "#64748b"; ctx.fillRect(ix + 115, iy + 55, 130, 150);
    if (R.dielectric) {
      ctx.strokeStyle = "#2ee8a5"; ctx.lineWidth = 7; ctx.strokeRect(ix + 111, iy + 51, 138, 158);
      ctx.fillStyle = "#6ef7c7"; ctx.fillText("✓ PTFE DIELECTRIC SLEEVE BREAKS COUPLE!", ix + 18, iy + ih - 24);
    } else if (r.pinholeTrap) {
      ctx.fillStyle = "#ff4769"; ctx.beginPath(); ctx.arc(ix + 180, iy + 130, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ff9eb0"; ctx.fillText("⚠ 100:1 PINHOLE CRATER EATING BOLT!", ix + 18, iy + ih - 24);
    } else {
      ctx.fillStyle = "#6ef7c7"; ctx.fillText(`✓ BOLT STABILIZED (${r.cr.toFixed(2)} mm/yr)`, ix + 18, iy + ih - 24);
    }
    ctx.fillStyle = "#b8cce8"; ctx.font = "bold 9.5px SF Mono, monospace";
    ctx.fillText(`Far-End Potential: ${r.farEndE.toFixed(2)} V vs Ag/AgCl (Need ≤ −0.80 V)`, ix + 18, iy + ih - 9);
    ctx.restore();
  }

  function renderScope() {
    const sw = sCv.width, sh = sCv.height;
    sctx.clearRect(0, 0, sw, sh); sctx.fillStyle = "#041214"; sctx.fillRect(0, 0, sw, sh);
    const pad = { l: 44, r: 14, t: 16, b: 22 }, pw = sw - pad.l - pad.r, ph = sh - pad.t - pad.b;
    const r = evaluate();
    if (R.scope === "evans") {
      const shift = Math.log10(Math.max(1, r.areaRatio)) * (pw * 0.25);
      sctx.strokeStyle = "#ee7733"; sctx.lineWidth = 2.6;
      sctx.beginPath(); sctx.moveTo(pad.l + 15, pad.t + ph - 12); sctx.lineTo(pad.l + pw - 20, pad.t + 22); sctx.stroke();
      sctx.strokeStyle = "#38d6ff"; sctx.lineWidth = 2.6;
      sctx.beginPath(); sctx.moveTo(pad.l + 15 + shift, pad.t + 16); sctx.lineTo(pad.l + pw * 0.52 + shift, pad.t + ph - 10); sctx.stroke();
      sctx.fillStyle = "#ffd166"; sctx.font = "bold 9.5px SF Mono, monospace";
      sctx.fillText(`Area Ratio A_c/A_a = ${r.areaRatio}:1 (+${Math.log10(Math.max(1, r.areaRatio)).toFixed(1)} dec shift)`, pad.l + 6, pad.t + 14);
    } else {
      // Seabed IR-Drop Profile (E vs x along manifold)
      const py = e => pad.t + ((-0.3 - e) / 0.85) * ph;
      sctx.setLineDash([5, 4]); sctx.strokeStyle = "#2ee8a5";
      sctx.beginPath(); sctx.moveTo(pad.l, py(-0.80)); sctx.lineTo(pad.l + pw, py(-0.80)); sctx.stroke();
      sctx.setLineDash([]);
      sctx.strokeStyle = "#38d6ff"; sctx.lineWidth = 2.6;
      sctx.beginPath(); sctx.moveTo(pad.l, py(r.baseE)); sctx.lineTo(pad.l + pw, py(r.farEndE)); sctx.stroke();
      sctx.fillStyle = "#ffd166";
      sctx.beginPath(); sctx.arc(pad.l + R.probePos * pw, py(r.probeE), 6, 0, Math.PI * 2); sctx.fill();
      sctx.font = "bold 9px SF Mono, monospace"; sctx.fillStyle = "#6ef7c7";
      sctx.fillText("Protection Criterion: −0.80 V vs Ag/AgCl", pad.l + 6, py(-0.80) - 5);
    }
    sctx.strokeStyle = "#52b89a"; sctx.beginPath(); sctx.moveTo(pad.l, pad.t); sctx.lineTo(pad.l, pad.t + ph); sctx.lineTo(pad.l + pw, pad.t + ph); sctx.stroke();
  }

  function renderWave() {
    const ww = wCv.width, wh = wCv.height;
    wctx.clearRect(0, 0, ww, wh); wctx.fillStyle = "#060d1c"; wctx.fillRect(0, 0, ww, wh);
    for (let i = 0; i < 24; i++) { wctx.fillStyle = "#38d6ff"; wctx.fillRect(8 + i * 10.6, wh / 2 - 1.5, 6, 3); }
  }

  let lastT = performance.now();
  function loop(now) {
    const rawDt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    fx.update(rawDt);
    const dt = fx.scaleDt(rawDt);
    if (R.started && !window.__CORR_MODAL_OPEN__) update(dt);
    renderScene(); fx.drawOverlay(ctx, W, H);
    renderScope(); renderWave();
    requestAnimationFrame(loop);
  }
  renderWorkBay();
  requestAnimationFrame(loop);
})();
