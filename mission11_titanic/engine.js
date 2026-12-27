// =============================================================================
// CORROSION OPS // MISSION 11: RMS Titanic Rusticles & MIC (SRB Biofilms)
// - Animated 2D 3,800m riveted steel hull + hanging Halomonas rusticles
// - Stage 1: Draggable O2 / H2S Biofilm Micro-Probe profiling aerobic->anaerobic SRB pit
// - Stage 2: Modern MIC Control (Low-S steel, Biocide/Antifouling, -0.95 V SRB CP)
// - Stage 3: Accelerated Century Biofilm Simulation!
// =============================================================================

(function () {
  const cv = document.getElementById("tit-cv");
  const ctx = cv.getContext("2d");
  const sCv = document.getElementById("scope-cv");
  const sctx = sCv.getContext("2d");
  const wCv = document.getElementById("wave-cv");
  const wctx = wCv.getContext("2d");
  const W = cv.width, H = cv.height;
  const fx = CorrFX.create();

  const M = {
    started: false,
    stage: 1,         // 1 = Probe biofilm gradient, 2 = Engineer MIC defense, 3 = 18s Century Sim
    running: false,
    ended: false,
    scope: "grad",
    time: 0,
    simT: 0,
    simDur: 18,
    hullHP: 100,

    probeDepth: 0.0,  // 0.0 (seawater) -> 1.0 (deep anaerobic SRB pit on steel!)
    draggingProbe: false,
    profiled: false,

    // Modern MIC engineering controls
    lowSulfur: false, // Replace 1912 high-S MnS slag steel with clean modern low-S marine steel
    biocide: false,   // Antifouling / biocide barrier prevents Halomonas tubercle crust
    srbCP: false      // Cathodic protection pushed to -0.95 V CSE (note: SRB requires -0.95V, not -0.85V!)
  };

  function probeChemistry(d) {
    // d = 0 (open water) -> 1 (under anaerobic rusticle crust on steel)
    const o2 = 6.2 * Math.exp(-d * 4.5);
    const h2s = (M.biocide ? 8 : 88) * Math.pow(d, 2.2);
    return { o2, h2s };
  }

  function evaluate() {
    const ch = probeChemistry(M.probeDepth);
    const pitH2s = M.biocide ? 8 : 88;
    let cr = 2.15;
    if (M.lowSulfur) cr *= 0.62;
    if (M.biocide) cr *= 0.25;
    if (M.srbCP) cr *= 0.22;
    const safe = cr <= 0.14 && M.biocide && M.srbCP;
    return { ch, pitH2s, cr, safe };
  }

  function say(html) { document.getElementById("comms-msg").innerHTML = html; }

  window.beginMission = function () {
    CorrAudio.sfxWake(); M.started = true;
    document.getElementById("ov-start").classList.add("hidden");
    renderWorkBay();
    say(`<b>3,800 m Deep-Sea ROV Online.</b> Drag the yellow <b>Micro-Probe</b> deep into the rusticle tubercle (right panel) to measure how O<sub>2</sub> vanishes and anaerobic SRB H<sub>2</sub>S spikes!`);
  };

  window.setScope = function (m) {
    M.scope = m; CorrAudio.sfxView();
    document.getElementById("st-grad").classList.toggle("active", m === "grad");
    document.getElementById("st-pit").classList.toggle("active", m === "pit");
  };

  window.setProbeDepth = function (d) {
    M.probeDepth = Math.max(0, Math.min(1, parseFloat(d)));
    if (M.probeDepth >= 0.85 && !M.profiled) {
      M.profiled = true;
      M.stage = 2;
      document.getElementById("step-1").className = "st-chip done";
      document.getElementById("step-2").className = "st-chip active";
      CorrAudio.sfxLockChime();
      renderWorkBay();
      say(`<b>SRB Anaerobic Pit Confirmed!</b> Under the rusticle crust, O<sub>2</sub> hits <b>0.1 ppm</b> while Sulfate-Reducing Bacteria pump out <b>88 ppm H<sub>2</sub>S</b>, forming black FeS! Remember: SRB MIC requires <b>−0.95 V CSE</b> CP (more negative than the usual −0.85 V!) plus biofilm control.`);
    }
  };

  window.toggleMic = function (prop) { M[prop] = !M[prop]; CorrAudio.sfxInstall(); renderWorkBay(); };

  window.startSim = function () {
    const r = evaluate();
    if (!r.safe) {
      CorrAudio.sfxDeny();
      say(`<b>SRB Still Active (${r.cr.toFixed(2)} mm/yr)!</b> Combine <b>Antifouling Biocide</b> + <b>−0.95 V CSE SRB Cathodic Protection</b> (and clean low-S steel) to halt MIC pitting!`);
      return;
    }
    M.running = true; M.ended = false; M.simT = 0; M.hullHP = 100;
    document.getElementById("step-2").className = "st-chip done";
    document.getElementById("step-3").className = "st-chip active";
    CorrAudio.sfxDiveStart();
    renderWorkBay();
    say(`<b>ACCELERATED 100-YEAR BIOFILM TEST LIVE!</b> Watching your modern MIC defense resist Halomonas &amp; SRB colonization!`);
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
    if (!M.started) return;
    const p = canvasPt(ev);
    if (p.x >= 870 && p.x <= 1260 && p.y >= 110 && p.y <= 400) {
      M.draggingProbe = true;
      setProbeDepth((p.y - 160) / 160);
      cv.setPointerCapture(ev.pointerId);
    }
  });
  cv.addEventListener("pointermove", ev => {
    if (!M.draggingProbe) return;
    const p = canvasPt(ev);
    setProbeDepth((p.y - 160) / 160);
  });
  cv.addEventListener("pointerup", () => { M.draggingProbe = false; });

  function renderWorkBay() {
    const r = evaluate();
    const wb = document.getElementById("work-bay");
    if (M.stage === 1) {
      wb.innerHTML = `
        <div class="bay-hdr"><span>STAGE 1 // PROFILE RUSTICLE O₂ → H₂S GRADIENT</span><span style="font-family:var(--mono);font-size:10px;color:var(--gold);">DEPTH: ${(M.probeDepth * 4.0).toFixed(1)} mm</span></div>
        <div style="background:rgba(8,14,34,0.88);border:1.5px solid rgba(238,119,51,0.45);border-radius:10px;padding:10px 12px;display:flex;flex-direction:column;gap:8px;">
          <div style="font-size:11.5px;color:#fff;font-weight:700;">Drag the yellow probe down inside the <b>Tubercle Cutaway</b> above (or slide depth) to reach the anaerobic SRB steel interface:</div>
          <input class="lcars-range" type="range" min="0" max="1" step="0.02" value="${M.probeDepth}" oninput="setProbeDepth(this.value)" />
        </div>
      `;
      return;
    }
    wb.innerHTML = `
      <div class="bay-hdr"><span>STAGE 2 // MODERN MARINE MIC DEFENSE PACKAGE</span><span style="font-family:var(--mono);font-size:10px;color:${r.safe ? 'var(--teal)' : 'var(--gold)'};">PIT RATE: ${r.cr.toFixed(2)} mm/yr</span></div>
      <div class="ctrl-grid">
        <div class="ctrl-card">
          <div class="ctrl-top">Metallurgy &amp; Biofilm Barrier <span>${M.biocide ? "CLEAN" : "SRB ACTIVE"}</span></div>
          <div style="display:flex;gap:5px;">
            <button class="tactile-btn ${M.lowSulfur?'good':''}" style="flex:1;" onclick="toggleMic('lowSulfur')">${M.lowSulfur ? "✓ Low-S Steel" : "Low-S Steel"}</button>
            <button class="tactile-btn ${M.biocide?'good':''}" style="flex:1;" onclick="toggleMic('biocide')">${M.biocide ? "✓ Biocide Coat" : "Biocide Coat"}</button>
          </div>
        </div>
        <div class="ctrl-card cool">
          <div class="ctrl-top">SRB Cathodic Protection <span>Need −0.95 V CSE!</span></div>
          <button class="tactile-btn ${M.srbCP?'good':''}" onclick="toggleMic('srbCP')">${M.srbCP ? "✓ −0.95 V CSE SRB CP LOCKED" : "Engage −0.95 V CSE SRB CP"}</button>
        </div>
      </div>
      <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:center;gap:10px;">
        <span style="font-family:var(--mono);font-size:10px;color:${r.safe ? 'var(--teal)' : 'var(--gold)'};">Anaerobic SRB needs −0.95 V CSE (100 mV more negative than standard −0.85 V)!</span>
        ${M.running ? `<span style="font-family:var(--mono);font-size:11px;font-weight:900;color:#ee7733;">SIMULATING 100 YRS (${Math.ceil(M.simDur - M.simT)}s)</span>` : `<button class="cta-glow" style="white-space:nowrap;" onclick="startSim()">▶ RUN 100-YEAR SIM</button>`}
      </div>
    `;
  }

  function finish(won) {
    M.running = false; M.ended = true;
    const score = won ? Math.round(M.hullHP * 12) : 0;
    if (window.CorrCurriculum) CorrCurriculum.recordCompletion("m11", score, 0, won);
    const ov = document.getElementById("ov-end"); ov.classList.remove("hidden");
    if (won) {
      CorrAudio.sfxDone();
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--teal);letter-spacing:0.12em;">MISSION 11 CERTIFIED // BUCKEYE MASTERY STICKER EARNED!</div>
        <h2>SRB BIOFILM <span>NEUTRALIZED!</span></h2>
        <p>You profiled the anaerobic O<sub>2</sub> → H<sub>2</sub>S gradient inside Titanic's rusticles and halted SRB pitting with clean low-sulfur metallurgy, biocide barrier, and <b>−0.95 V CSE</b> cathodic protection (Score: <b>${score}</b>)!</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:10px;">
          <button class="cta-glow" onclick="window.location.href='../hq.html'">◀ RETURN TO HQ MAP</button>
          <button class="cta-glow cyan" onclick="location.reload()">↻ PLAY AGAIN</button>
        </div>
      `;
    } else {
      CorrAudio.sfxCritical();
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--danger);letter-spacing:0.12em;">MIC HULL PERFORATION</div>
        <h2>HULL <span style="color:var(--danger)">PERFORATED!</span></h2>
        <p>Enable Biocide Coating, Low-Sulfur Steel, and −0.95 V CSE SRB Cathodic Protection!</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:10px;"><button class="cta-glow" onclick="location.reload()">↻ RETRY</button></div>
      `;
    }
  }

  function update(dt) {
    M.time += dt;
    const r = evaluate();
    if (M.running && !M.ended) {
      M.simT += dt;
      if (!r.safe) M.hullHP = Math.max(0, M.hullHP - 16 * dt);
      if (M.hullHP <= 0) { finish(false); return; }
      if (M.simT >= M.simDur) { finish(true); return; }
    }
    document.getElementById("hud-hp").textContent = `${Math.round(M.hullHP)}%`;
    document.getElementById("hud-h2s").textContent = `${Math.round(r.pitH2s)} ppm`;
    document.getElementById("th-probe").textContent = `Probe Depth: ${(M.probeDepth * 4.0).toFixed(1)} mm · O₂: ${r.ch.o2.toFixed(1)} ppm`;
    document.getElementById("th-cr").textContent = `Pit Rate: ${r.cr.toFixed(2)} mm/yr`;
    document.getElementById("th-cr").style.color = r.safe ? "var(--teal)" : "var(--coral)";
    document.getElementById("led-probe").style.background = M.profiled ? "#2ee8a5" : "#ffaa33";
    document.getElementById("led-mic").style.background = r.safe ? "#2ee8a5" : "#ff7058";
    document.getElementById("tl-o2").textContent = `${r.ch.o2.toFixed(1)} ppm`;
    document.getElementById("tl-h2s").textContent = `${Math.round(r.ch.h2s)} ppm`;
    document.getElementById("tl-cr").textContent = `${r.cr.toFixed(2)} mm/yr`;
  }

  function renderScene() {
    const r = evaluate();
    const t = M.time;
    ctx.clearRect(0, 0, W, H);

    // Deep North Atlantic abyssal blue (3,800m) + silt seafloor
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#020b18"); bg.addColorStop(0.75, "#041628"); bg.addColorStop(1, "#0a1118");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    // Abyssal silt floor
    ctx.fillStyle = "#111b24";
    ctx.beginPath(); ctx.moveTo(0, 392); ctx.quadraticCurveTo(360, 366, 860, 398); ctx.lineTo(860, H); ctx.lineTo(0, H); ctx.closePath(); ctx.fill();

    // ROV Twin Floodlight Beams sweeping dramatically across the Titanic bow!
    ctx.save();
    const sweepX = 340 + Math.sin(t * 0.45) * 140;
    const beamG = ctx.createRadialGradient(85, 68, 12, sweepX, 240, 420);
    beamG.addColorStop(0, "rgba(186,230,253,0.42)");
    beamG.addColorStop(0.45, "rgba(56,189,248,0.14)");
    beamG.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = beamG;
    ctx.beginPath(); ctx.moveTo(45, 55); ctx.lineTo(sweepX + 260, 410); ctx.lineTo(sweepX - 180, 410); ctx.closePath(); ctx.fill();
    ctx.restore();

    // 1912 RMS Titanic Riveted Steel Bow & Portholes
    ctx.save();
    const hullG = ctx.createLinearGradient(90, 108, 90, 368);
    hullG.addColorStop(0, M.lowSulfur ? "#475569" : "#3a3536");
    hullG.addColorStop(0.55, M.lowSulfur ? "#334155" : "#272226");
    hullG.addColorStop(1, "#131720");
    ctx.fillStyle = hullG;
    ctx.beginPath();
    ctx.moveTo(85, 112); ctx.lineTo(820, 126); ctx.lineTo(790, 365); ctx.lineTo(120, 355); ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "#64748b"; ctx.lineWidth = 2.5; ctx.stroke();

    // Horizontal strake plate overlap seams + 1912 rivet heads
    ctx.strokeStyle = "rgba(15,23,42,0.72)"; ctx.lineWidth = 2;
    [186, 266].forEach(sy => {
      ctx.beginPath(); ctx.moveTo(96, sy); ctx.lineTo(808, sy + 8); ctx.stroke();
    });
    for (let x = 132; x < 790; x += 48) {
      [134, 178, 258, 336].forEach(ry => {
        ctx.fillStyle = M.lowSulfur ? "#94a3b8" : "#8b6d5c";
        ctx.beginPath(); ctx.arc(x, ry, 5.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(255,255,255,0.22)";
        ctx.beginPath(); ctx.arc(x - 1.5, ry - 1.5, 1.8, 0, Math.PI * 2); ctx.fill();
      });
    }

    // Brass-rimmed dark Titanic portholes
    [225, 435, 645].forEach(px => {
      ctx.fillStyle = "#060c14"; ctx.strokeStyle = "#855d35"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.arc(px, 224, 24, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.strokeStyle = "rgba(255,214,128,0.28)"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(px, 224, 20, 0, Math.PI * 2); ctx.stroke();
    });

    // Organic Branching Orange Halomonas Rusticle Curtains (disappear when Biocide applied!)
    if (!M.biocide) {
      for (let i = 0; i < 14; i++) {
        const rx = 128 + i * 50;
        const baseY = 126 + (i % 2) * 58;
        const len = 68 + (i % 4) * 28 + Math.sin(t * 1.4 + i) * 3.5;
        const sway = Math.sin(t * 1.1 + i * 0.7) * 4;
        const rG = ctx.createLinearGradient(rx, baseY, rx, baseY + len);
        rG.addColorStop(0, "#d97706"); rG.addColorStop(0.55, "#b44318"); rG.addColorStop(1, "#6b230d");
        ctx.fillStyle = rG;
        ctx.beginPath();
        ctx.moveTo(rx - 13, baseY);
        ctx.quadraticCurveTo(rx - 9, baseY + len * 0.45, rx - 3 + sway, baseY + len);
        ctx.lineTo(rx + 3 + sway, baseY + len);
        ctx.quadraticCurveTo(rx + 10, baseY + len * 0.45, rx + 13, baseY);
        ctx.closePath();
        ctx.fill();
        // Secondary stalactite side-fingers
        ctx.beginPath();
        ctx.moveTo(rx - 8, baseY + 18); ctx.lineTo(rx - 17 + sway * 0.6, baseY + len * 0.62); ctx.lineTo(rx - 4, baseY + 34); ctx.fill();
        // Drifting ferric-oxide silt wisps
        const dy = ((t * 18 + i * 27) % 55);
        ctx.fillStyle = `rgba(217,119,6,${0.45 * (1 - dy / 55)})`;
        ctx.beginPath(); ctx.arc(rx + sway, baseY + len + dy, 2.5, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      ctx.fillStyle = "rgba(4,24,30,0.82)";
      ctx.beginPath(); ctx.roundRect(210, 198, 490, 44, 10); ctx.fill();
      ctx.strokeStyle = "#2ee8a5"; ctx.lineWidth = 1.8; ctx.stroke();
      ctx.fillStyle = "#6ef7c7"; ctx.font = "bold 12px SF Mono, monospace"; ctx.textAlign = "center";
      ctx.fillText("✓ BIOCIDE BARRIER HALTS RUSTICLE COLONIZATION", 455, 224);
    }

    // Cathodic Protection negative-electron shield aura when -0.95 V CSE is active
    if (M.srbCP) {
      ctx.strokeStyle = "rgba(56,214,255,0.65)"; ctx.lineWidth = 3; ctx.setLineDash([8, 6]);
      ctx.strokeRect(88, 114, 728, 248);
      ctx.setLineDash([]);
    }
    ctx.restore();

    // Floating deep-sea marine snow particles
    for (let i = 0; i < 42; i++) {
      const mx = (i * 91 + t * (6 + (i % 3) * 3)) % 860;
      const my = (i * 53 + t * 9) % H;
      ctx.fillStyle = "rgba(210,235,255,0.28)";
      ctx.beginPath(); ctx.arc(mx, my, 1.2 + (i % 2) * 0.8, 0, Math.PI * 2); ctx.fill();
    }

    // Right Inset: ANAEROBIC SRB TUBERCLE CUTAWAY + WRIGGLING MICROBES + DRAGGABLE MICRO-PROBE
    const ix = 874, iy = 114, iw = 386, ih = 288;
    ctx.save();
    ctx.fillStyle = "rgba(5,13,26,0.95)"; ctx.strokeStyle = r.safe ? "#2ee8a5" : "#ee7733"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.roundRect(ix, iy, iw, ih, 16); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#ffd166"; ctx.font = "bold 10.5px SF Mono, monospace"; ctx.textAlign = "left";
    ctx.fillText("RUSTICLE TUBERCLE CUTAWAY (DRAG PROBE)", ix + 14, iy + 22);

    // Steel plate at bottom + deep black FeS SRB Pit
    const plateY = iy + 206;
    ctx.fillStyle = "#475569"; ctx.fillRect(ix + 16, plateY, iw - 32, 46);
    // MnS slag inclusions if 1912 steel still active
    if (!M.lowSulfur) {
      ctx.fillStyle = "#a855f7";
      for (let sx = ix + 34; sx < ix + iw - 40; sx += 44) {
        ctx.fillRect(sx, plateY + 14 + (sx % 15), 14, 3);
      }
    }
    const pitG = ctx.createRadialGradient(ix + iw / 2, plateY + 10, 6, ix + iw / 2, plateY + 8, 48);
    pitG.addColorStop(0, "#1e082f"); pitG.addColorStop(1, "#09040f");
    ctx.fillStyle = pitG;
    ctx.beginPath(); ctx.arc(ix + iw / 2, plateY, 46, 0, Math.PI); ctx.fill();

    // Orange Halomonas Biofilm Dome sealing out O2!
    if (!M.biocide) {
      const domeG = ctx.createRadialGradient(ix + iw / 2, plateY - 12, 18, ix + iw / 2, plateY, 98);
      domeG.addColorStop(0, "rgba(192,132,252,0.28)");
      domeG.addColorStop(0.55, "rgba(238,119,51,0.52)");
      domeG.addColorStop(1, "rgba(180,67,24,0.85)");
      ctx.fillStyle = domeG; ctx.strokeStyle = "#f97316"; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(ix + iw / 2, plateY, 96, Math.PI, 0); ctx.fill(); ctx.stroke();

      // Wriggling aerobic Halomonas rods on outer crust + purple anaerobic SRB bacteria inside pit!
      for (let k = 0; k < 9; k++) {
        const ang = Math.PI + 0.25 + (k / 8) * (Math.PI - 0.5);
        const bx = ix + iw / 2 + Math.cos(ang) * 78 + Math.sin(t * 4 + k) * 2;
        const by = plateY + Math.sin(ang) * 78 + Math.cos(t * 4 + k) * 2;
        ctx.fillStyle = "#fdba74";
        ctx.beginPath(); ctx.ellipse(bx, by, 5, 2.2, ang + 1.4, 0, Math.PI * 2); ctx.fill();
      }
      for (let k = 0; k < 7; k++) {
        const bx = ix + iw / 2 - 28 + k * 9 + Math.sin(t * 5 + k) * 3;
        const by = plateY - 10 - (k % 3) * 10 + Math.cos(t * 4 + k) * 2;
        ctx.fillStyle = "#c084fc";
        ctx.beginPath(); ctx.ellipse(bx, by, 5.5, 2.5, Math.sin(t * 2 + k), 0, Math.PI * 2); ctx.fill();
      }
      // Rising H2S micro-bubbles in anaerobic core
      for (let k = 0; k < 5; k++) {
        const u = ((t * 0.7 + k * 0.21) % 1);
        ctx.fillStyle = `rgba(199,138,255,${0.8 * (1 - u)})`;
        ctx.beginPath(); ctx.arc(ix + iw / 2 - 22 + k * 11, plateY - 6 - u * 44, 2.4, 0, Math.PI * 2); ctx.fill();
      }

      ctx.fillStyle = "#fde68a"; ctx.font = "bold 9px SF Mono, monospace"; ctx.textAlign = "center";
      ctx.fillText("AEROBIC HALOMONAS CRUST (SEALS O₂)", ix + iw / 2, iy + 138);
      ctx.fillStyle = "#e9d5ff"; ctx.fillText("ANAEROBIC SRB PIT (H₂S + FeS)", ix + iw / 2, iy + 196);
    }

    // Draggable Glass Micro-Electrode Probe Tip + Depth Track
    const py = iy + 64 + M.probeDepth * 145;
    ctx.strokeStyle = "rgba(255,209,102,0.22)"; ctx.lineWidth = 1.5; ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(ix + iw / 2, iy + 40); ctx.lineTo(ix + iw / 2, plateY + 10); ctx.stroke();
    ctx.setLineDash([]);
    // Probe barrel
    ctx.fillStyle = "#38bdf8"; ctx.fillRect(ix + iw / 2 - 4, iy + 36, 8, Math.max(12, py - (iy + 46)));
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(ix + iw / 2, py - 10); ctx.lineTo(ix + iw / 2, py); ctx.stroke();
    // Glowing sensor tip
    ctx.fillStyle = "#ffd166"; ctx.shadowColor = "#ffd166"; ctx.shadowBlur = 10;
    ctx.beginPath(); ctx.arc(ix + iw / 2, py, 6.5, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = "#e2e8f0"; ctx.font = "bold 9.5px SF Mono, monospace"; ctx.textAlign = "left";
    ctx.fillText(`DEPTH: ${(M.probeDepth * 4.0).toFixed(1)} mm · O₂: ${r.ch.o2.toFixed(1)} · H₂S: ${Math.round(r.ch.h2s)} ppm`, ix + 16, iy + ih - 12);
    ctx.restore();
  }

  function renderScope() {
    const sw = sCv.width, sh = sCv.height;
    sctx.clearRect(0, 0, sw, sh); sctx.fillStyle = "#041214"; sctx.fillRect(0, 0, sw, sh);
    const pad = { l: 42, r: 14, t: 16, b: 22 }, pw = sw - pad.l - pad.r, ph = sh - pad.t - pad.b;
    // O2 drops exponentially (cyan), H2S rises steeply (purple) with depth!
    sctx.strokeStyle = "#38d6ff"; sctx.lineWidth = 2.4;
    sctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const d = i / 40, ch = probeChemistry(d);
      const x = pad.l + d * pw, y = pad.t + ph - (ch.o2 / 7.0) * ph;
      if (i === 0) sctx.moveTo(x, y); else sctx.lineTo(x, y);
    }
    sctx.stroke();
    sctx.strokeStyle = "#c78aff"; sctx.lineWidth = 2.4;
    sctx.beginPath();
    for (let i = 0; i <= 40; i++) {
      const d = i / 40, ch = probeChemistry(d);
      const x = pad.l + d * pw, y = pad.t + ph - (ch.h2s / 95) * ph;
      if (i === 0) sctx.moveTo(x, y); else sctx.lineTo(x, y);
    }
    sctx.stroke();
    // Vertical probe cursor
    const cx = pad.l + M.probeDepth * pw;
    sctx.strokeStyle = "#ffd166"; sctx.setLineDash([4, 3]);
    sctx.beginPath(); sctx.moveTo(cx, pad.t); sctx.lineTo(cx, pad.t + ph); sctx.stroke();
    sctx.setLineDash([]);
    sctx.fillStyle = "#7be6ff"; sctx.font = "bold 9px SF Mono, monospace"; sctx.fillText("O₂ (drops to 0)", pad.l + 8, pad.t + 16);
    sctx.fillStyle = "#d8b4fe"; sctx.fillText("SRB H₂S (spikes!)", pad.l + pw - 110, pad.t + 16);
    sctx.strokeStyle = "#52b89a"; sctx.beginPath(); sctx.moveTo(pad.l, pad.t); sctx.lineTo(pad.l, pad.t + ph); sctx.lineTo(pad.l + pw, pad.t + ph); sctx.stroke();
  }

  function renderWave() {
    const ww = wCv.width, wh = wCv.height;
    wctx.clearRect(0, 0, ww, wh); wctx.fillStyle = "#070c18"; wctx.fillRect(0, 0, ww, wh);
    for (let i = 0; i < 24; i++) { wctx.fillStyle = "#ee7733"; wctx.fillRect(8 + i * 10.6, wh / 2 - 1.5, 6, 3); }
  }

  let lastT = performance.now();
  function loop(now) {
    const rawDt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    fx.update(rawDt);
    const dt = fx.scaleDt(rawDt);
    if (M.started && !window.__CORR_MODAL_OPEN__) update(dt);
    renderScene(); fx.drawOverlay(ctx, W, H);
    renderScope(); renderWave();
    requestAnimationFrame(loop);
  }
  renderWorkBay();
  requestAnimationFrame(loop);
})();
