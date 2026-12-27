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
  const bgImg = new Image(); let bgReady = false;
  bgImg.onload = () => { bgReady = true; };
  bgImg.src = "../assets/m11_titanic_bg.jpg";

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

    // Modern MIC engineering controls + LIVE Active ROV Defense!
    lowSulfur: false, // Replace 1912 high-S MnS slag steel with clean modern low-S marine steel
    biocide: false,   // Antifouling / biocide barrier prevents Halomonas tubercle crust
    srbCP: false,     // Cathodic protection pushed to -0.95 V CSE (note: SRB requires -0.95V, not -0.85V!)
    cpV: -0.82,       // Live potentiostat potential (V vs CSE; keep -0.95 to -1.12 V during active surges!)
    cpDrift: 0.0,
    blastedCount: 0,
    jetTarget: null,  // { x, y, timer } active ROV cyan biocide jet stream!
    outbreaks: [
      { id: 0, x: 265, y: 245, level: 0.35, label: "Bow Strake #2" },
      { id: 1, x: 430, y: 215, level: 0.55, label: "Mid-Deck Seam" },
      { id: 2, x: 585, y: 270, level: 0.45, label: "Anchor Hawse" },
      { id: 3, x: 690, y: 205, level: 0.25, label: "Forepeak Plate" }
    ]
  };

  function probeChemistry(d) {
    // d = 0 (open water) -> 1 (under anaerobic rusticle crust on steel)
    const o2 = 6.2 * Math.exp(-d * 4.5);
    const h2s = (M.biocide ? 8 : 88) * Math.pow(d, 2.2);
    return { o2, h2s };
  }

  function evaluate() {
    const ch = probeChemistry(M.probeDepth);
    const maxOutbreak = Math.max(...M.outbreaks.map(o => o.level));
    const effCp = M.srbCP ? (M.cpV + M.cpDrift) : -0.68;
    const cpInWindow = effCp <= -0.94 && effCp >= -1.15;
    const h2Risk = effCp < -1.15;
    const pitH2s = M.biocide ? Math.round(10 + maxOutbreak * 45) : Math.round(70 + maxOutbreak * 30);
    let cr = 2.15;
    if (M.lowSulfur) cr *= 0.62;
    if (M.biocide) cr *= 0.28;
    if (M.srbCP && cpInWindow) cr *= 0.22;
    else if (h2Risk) cr *= 0.95;
    cr += maxOutbreak * (M.running ? 0.65 : 0.15);
    const safe = cr <= 0.26 && M.biocide && M.srbCP && cpInWindow;
    return { ch, pitH2s, cr, safe, effCp, cpInWindow, h2Risk, maxOutbreak };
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

  window.toggleMic = function (prop) {
    M[prop] = !M[prop];
    if (prop === "srbCP" && M.srbCP && M.cpV > -0.95) M.cpV = -1.00;
    CorrAudio.sfxInstall();
    renderWorkBay();
  };

  window.setCpV = function (v) {
    M.cpV = parseFloat(v);
    M.srbCP = true;
    const lbl = document.getElementById("lbl-cpv");
    if (lbl) lbl.textContent = `${M.cpV.toFixed(2)} V CSE`;
  };

  window.startSim = function () {
    const r = evaluate();
    if (!M.biocide || !M.srbCP) {
      CorrAudio.sfxDeny();
      say(`<b>Defense Incomplete!</b> Enable <b>Biocide Coat</b> and <b>−0.95 V CSE SRB CP</b> first — then click erupting rusticles on the bow to blast them with your ROV jet while holding CP between −0.95 and −1.15 V CSE!`);
      return;
    }
    M.running = true; M.ended = false; M.simT = 0; M.hullHP = 100; M.blastedCount = 0;
    M.outbreaks.forEach((o, i) => { o.level = 0.25 + (i % 2) * 0.2; });
    document.getElementById("step-2").className = "st-chip done";
    document.getElementById("step-3").className = "st-chip active";
    CorrAudio.sfxDiveStart();
    renderWorkBay();
    say(`<b>ACTIVE ROV DEFENSE LIVE!</b> Click glowing orange <b>Rusticle Outbreaks</b> on the Titanic bow to fire your cyan ROV biocide jet — AND trim the CP slider (or Q/E) to stay between <b>−0.95 V &amp; −1.15 V CSE</b> as sulfide currents surge!`);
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
    // Right panel: drag micro-probe
    if (p.x >= 870 && p.x <= 1260 && p.y >= 110 && p.y <= 400) {
      M.draggingProbe = true;
      setProbeDepth((p.y - 160) / 160);
      cv.setPointerCapture(ev.pointerId);
      return;
    }
    // Left/center Titanic bow: fire ROV Biocide Water-Jet at any rusticle outbreak!
    for (const o of M.outbreaks) {
      if (Math.hypot(p.x - o.x, p.y - o.y) <= 58) {
        o.level = Math.max(0, o.level - 0.85);
        M.blastedCount++;
        M.jetTarget = { x: o.x, y: o.y, timer: 0.42 };
        CorrAudio.sfxScan();
        say(`<b>ROV Biocide Jet Hit ${o.label}!</b> Stripped the aerobic crust so O<sub>2</sub> floods in and shuts down anaerobic SRB! (${M.blastedCount} colonies cleared)`);
        return;
      }
    }
  });

  window.addEventListener("keydown", e => {
    if (!M.started || window.__CORR_MODAL_OPEN__ || (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))) return;
    const k = e.key.toLowerCase();
    if (k === "q" || e.key === "ArrowLeft")  setCpV(Math.max(-1.25, M.cpV - 0.03));
    if (k === "e" || e.key === "ArrowRight") setCpV(Math.min(-0.75, M.cpV + 0.03));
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
          <div class="ctrl-top">SRB Cathodic Protection (Target −0.95 to −1.15 V) <span id="lbl-cpv">${M.cpV.toFixed(2)} V CSE</span></div>
          <div style="display:flex;gap:5px;align-items:center;">
            <button class="tactile-btn ${M.srbCP?'good':''}" style="flex:0 0 auto;" onclick="toggleMic('srbCP')">${M.srbCP ? "✓ CP ON" : "Enable CP"}</button>
            <input style="flex:1;" class="lcars-range" type="range" min="-1.25" max="-0.75" step="0.01" value="${M.cpV}" oninput="setCpV(this.value)" />
          </div>
        </div>
      </div>
      <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:center;gap:10px;">
        <span style="font-family:var(--mono);font-size:10px;color:${r.safe ? 'var(--teal)' : 'var(--gold)'};">${M.running ? `CLICK GLOWING RUSTICLES TO BLAST (${M.blastedCount} CLEARED) · HOLD CP −0.95 TO −1.15 V!` : "Click outbreaks on the bow anytime + lock CP in −0.95 to −1.15 V CSE!"}</span>
        ${M.running ? `<span style="font-family:var(--mono);font-size:11px;font-weight:900;color:#ee7733;">DEFENSE LIVE (${Math.ceil(M.simDur - M.simT)}s)</span>` : `<button class="cta-glow" style="white-space:nowrap;" onclick="startSim()">▶ LAUNCH ACTIVE 100-YR DEFENSE</button>`}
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
    if (M.jetTarget) { M.jetTarget.timer -= dt; if (M.jetTarget.timer <= 0) M.jetTarget = null; }
    if (M.running && !M.ended) {
      M.simT += dt;
      // Live deep-ocean sulfide current shifts CP potential gently (+0.07 to -0.07 V)!
      M.cpDrift = Math.sin(M.simT * 0.55) * 0.07;
      // Rusticle outbreaks grow continuously until player blasts them with the ROV jet!
      M.outbreaks.forEach((o, i) => {
        const rate = (M.biocide ? 0.08 : 0.19) * (0.8 + (i % 3) * 0.25);
        o.level = Math.min(1.0, o.level + rate * dt);
      });
    } else {
      M.cpDrift = 0;
    }
    const r = evaluate();
    if (M.running && !M.ended) {
      if (!r.safe) M.hullHP = Math.max(0, M.hullHP - (4.5 + r.cr * 6.5) * dt);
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

    // Hybrid Studio Ink-and-Gouache Abyssal RMS Titanic Bow Backdrop + Animated ROV Sweep & Marine Snow!
    if (bgReady) {
      ctx.drawImage(bgImg, 0, 0, W, H);
      // Animated sweeping ROV floodlight beam accent
      ctx.save();
      const sweepX = 340 + Math.sin(t * 0.45) * 140;
      const beamG = ctx.createRadialGradient(85, 68, 12, sweepX, 240, 420);
      beamG.addColorStop(0, "rgba(186,230,253,0.24)");
      beamG.addColorStop(0.45, "rgba(56,189,248,0.08)");
      beamG.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = beamG;
      ctx.beginPath(); ctx.moveTo(45, 55); ctx.lineTo(sweepX + 260, 410); ctx.lineTo(sweepX - 180, 410); ctx.closePath(); ctx.fill();
      // Drifting rust-silt particles off the bow when active MIC
      if (!M.biocide) {
        for (let i = 0; i < 12; i++) {
          const rx = 200 + i * 48;
          const dy = ((t * 22 + i * 29) % 75);
          ctx.fillStyle = `rgba(217,119,6,${0.55 * (1 - dy / 75)})`;
          ctx.beginPath(); ctx.arc(rx + Math.sin(t + i) * 6, 210 + (i % 3) * 28 + dy, 2.4, 0, Math.PI * 2); ctx.fill();
        }
      } else {
        ctx.fillStyle = "rgba(4,24,30,0.86)";
        ctx.beginPath(); ctx.roundRect(140, 396, 490, 36, 10); ctx.fill();
        ctx.strokeStyle = "#2ee8a5"; ctx.lineWidth = 1.8; ctx.stroke();
        ctx.fillStyle = "#6ef7c7"; ctx.font = "bold 11.5px SF Mono, monospace"; ctx.textAlign = "center";
        ctx.fillText("✓ BIOCIDE BARRIER HALTS RUSTICLE COLONIZATION", 385, 418);
      }
      if (M.srbCP) {
        ctx.strokeStyle = r.cpInWindow ? "rgba(56,214,255,0.68)" : "rgba(255,71,105,0.75)";
        ctx.lineWidth = 2.6; ctx.setLineDash([8, 6]);
        ctx.beginPath(); ctx.ellipse(410, 260, 320, 125, -0.06, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = r.cpInWindow ? "#7be6ff" : "#ff9eb0";
        ctx.font = "bold 10px SF Mono, monospace"; ctx.textAlign = "center";
        ctx.fillText(`⚡ LIVE CP: ${r.effCp.toFixed(2)} V CSE ${r.cpInWindow ? "(SRB SUPPRESSED ✓)" : r.h2Risk ? "(⚠ H₂ BLISTERING!)" : "(⚠ TOO POSITIVE FOR SRB!)"}`, 410, 122);
      }

      // LIVE CLICKABLE RUSTICLE OUTBREAK TARGETS ON THE TITANIC BOW!
      M.outbreaks.forEach(o => {
        if (o.level < 0.12) return;
        const rad = 14 + o.level * 22;
        const pulse = Math.sin(t * 6 + o.id) * 3;
        const og = ctx.createRadialGradient(o.x, o.y, 4, o.x, o.y, rad + 10);
        og.addColorStop(0, o.level > 0.7 ? "rgba(255,71,105,0.85)" : "rgba(238,119,51,0.8)");
        og.addColorStop(0.65, "rgba(192,132,252,0.35)");
        og.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = og;
        ctx.beginPath(); ctx.arc(o.x, o.y, rad + 10, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = o.level > 0.7 ? "#ff4769" : "#ffd166"; ctx.lineWidth = 2.2;
        ctx.beginPath(); ctx.arc(o.x, o.y, rad + pulse, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = "#fff"; ctx.font = "bold 9px SF Mono, monospace"; ctx.textAlign = "center";
        ctx.fillText(`CLICK BLAST ${Math.round(o.level * 100)}%`, o.x, o.y + rad + 14);
      });

      // Pressurized Cyan ROV Biocide Water-Jet Stream when clicking a colony!
      if (M.jetTarget) {
        const jt = M.jetTarget;
        ctx.strokeStyle = "#38d6ff"; ctx.lineWidth = 6; ctx.shadowColor = "#38d6ff"; ctx.shadowBlur = 14;
        ctx.beginPath(); ctx.moveTo(75, 72); ctx.lineTo(jt.x, jt.y); ctx.stroke();
        ctx.shadowBlur = 0;
        for (let k = 0; k < 10; k++) {
          const ang = (k / 10) * Math.PI * 2 + t * 8;
          ctx.fillStyle = "#bae6fd";
          ctx.beginPath(); ctx.arc(jt.x + Math.cos(ang) * 26, jt.y + Math.sin(ang) * 26, 3.5, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.restore();
    } else {
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, "#020b18"); bg.addColorStop(0.75, "#041628"); bg.addColorStop(1, "#0a1118");
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    }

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
