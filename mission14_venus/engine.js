// =============================================================================
// CORROSION OPS // MISSION 14: NASA Glenn GEER Venus H2SO4 Aerobot
// - Animated 2D Buoyant Venusian Aerobot in golden 52 km H2SO4 clouds
// - Live Isocorrosion Chart (% H2SO4 vs Temperature) proving the concentrated
//   vs. dilute sulfuric-acid passivity cliff on 316L vs Alloy 20 vs Tantalum!
// - PTFE Teflon Envelope Cladding + Anodic Protection Potentiostat!
// =============================================================================

(function () {
  const cv = document.getElementById("ven-cv");
  const ctx = cv.getContext("2d");
  const sCv = document.getElementById("scope-cv");
  const sctx = sCv.getContext("2d");
  const wCv = document.getElementById("wave-cv");
  const wctx = wCv.getContext("2d");
  const W = cv.width, H = cv.height;
  const fx = CorrFX.create();

  const MASTS = {
    ss316:   { name: "316L Stainless", col: "#94a3b8", cost: 0 },
    alloy20: { name: "Alloy 20 (Cu-Mo)", col: "#38d6ff", cost: 110 },
    ta:      { name: "Tantalum (Ta₂O₅)", col: "#ffd166", cost: 210 }
  };

  const V = {
    started: false,
    running: false,
    ended: false,
    scope: "iso",
    time: 0,
    flightT: 0,
    flightDur: 20,
    altKm: 52.0,       // 48 km (96% acid, 105 C) .. 56 km (68% acid, 25 C)
    mast: "ss316",
    ptfe: false,       // PTFE Teflon envelope barrier ($60k)
    anodicProt: false, // Anodic Protection potentiostat ($75k)
    mastHP: 100,
    budgetMax: 280
  };

  function calcCost() { return MASTS[V.mast].cost + (V.ptfe ? 60 : 0) + (V.anodicProt ? 75 : 0); }

  function evaluate() {
    const alt = V.running ? (52.0 + Math.sin(V.flightT * 0.55) * 3.8) : V.altKm;
    // Lower Venus clouds = hotter & more concentrated H2SO4; higher = cooler & more dilute!
    const acidPct = Math.max(65, Math.min(97, 96 - (alt - 48) * 3.5));
    const tempC = Math.max(20, Math.min(115, 108 - (alt - 48) * 10.5));
    const cost = calcCost();
    const budgetOk = cost <= V.budgetMax;

    // Classic H2SO4 Isocorrosion physics:
    // 316L rapidly dissolves in 65-88% H2SO4 unless Anodic Protection is on!
    let cr = 0.02;
    if (V.mast === "ss316") {
      if (acidPct >= 93 && tempC < 115) cr = 0.14;
      else cr = V.anodicProt ? 0.09 : 4.2;
    } else if (V.mast === "alloy20") {
      cr = (tempC > 85 && !V.anodicProt) ? 0.65 : 0.06;
    } else {
      cr = 0.005; // Tantalum Ta2O5 is practically immune across 0-98% H2SO4!
    }
    const safe = budgetOk && V.ptfe && cr <= 0.12;
    return { alt, acidPct, tempC, cost, budgetOk, cr, safe };
  }

  function say(html) { document.getElementById("comms-msg").innerHTML = html; }

  window.beginMission = function () {
    CorrAudio.sfxWake(); V.started = true;
    document.getElementById("ov-start").classList.add("hidden");
    renderWorkBay();
    say(`<b>NASA Glenn GEER Venus Testbed Live.</b> Sweep altitude (48–56 km) to see why <b>316L Stainless</b> collapses in dilute 70–85% H<sub>2</sub>SO<sub>4</sub>, then choose cladding + alloy under <b>$280k</b>!`);
  };

  window.setScope = function (m) {
    V.scope = m; CorrAudio.sfxView();
    document.getElementById("st-iso").classList.toggle("active", m === "iso");
    document.getElementById("st-ap").classList.toggle("active", m === "ap");
  };

  window.setAlt = function (v) { V.altKm = parseFloat(v); const el = document.getElementById("lbl-alt"); if (el) el.textContent = `${V.altKm.toFixed(1)} km`; };
  window.setMast = function (m) {
    V.mast = m; CorrAudio.sfxInstall();
    document.getElementById("step-1").className = "st-chip done";
    document.getElementById("step-2").className = "st-chip active";
    renderWorkBay();
  };
  window.togglePTFE = function () { V.ptfe = !V.ptfe; CorrAudio.sfxInstall(); renderWorkBay(); };
  window.toggleAP = function () { V.anodicProt = !V.anodicProt; CorrAudio.sfxInstall(); renderWorkBay(); };

  window.launchFlight = function () {
    const r = evaluate();
    if (!r.budgetOk || !V.ptfe) {
      CorrAudio.sfxDeny();
      say(!r.budgetOk ? `<b>Over $280k NASA Budget ($${r.cost}k)!</b> Combine Tantalum + PTFE ($270k) OR Alloy 20 + PTFE + Anodic Protection ($245k)!` : `<b>Balloon Envelope Unprotected!</b> Add the <b>PTFE Fluoropolymer Liner ($60k)</b> so H<sub>2</sub>SO<sub>4</sub> droplets don't dissolve the balloon!`);
      return;
    }
    V.running = true; V.ended = false; V.flightT = 0; V.mastHP = 100;
    document.getElementById("step-1").className = "st-chip done";
    document.getElementById("step-2").className = "st-chip done";
    document.getElementById("step-3").className = "st-chip active";
    CorrAudio.sfxDiveStart();
    renderWorkBay();
    say(`<b>52 km VENUS CLOUD FLIGHT LIVE (20s)!</b> Updrafts are cycling your aerobot between 48 km (96% hot acid) and 56 km (68% dilute acid)!`);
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
    const r = evaluate();
    document.getElementById("work-bay").innerHTML = `
      <div class="bay-hdr"><span>VENUS AEROBOT DESIGN (BUDGET: $${r.cost}k / $${V.budgetMax}k)</span><span style="font-family:var(--mono);font-size:10px;color:${r.safe ? 'var(--teal)' : 'var(--gold)'};">${r.safe ? "✓ VENUS QUALIFIED" : "PICK ALLOY + PTFE"}</span></div>
      <div class="ctrl-grid">
        <div class="ctrl-card">
          <div class="ctrl-top">Sensor Mast Alloy <span>${MASTS[V.mast].name}</span></div>
          <div style="display:flex;gap:4px;">
            <button class="tactile-btn ${V.mast==='ss316'?'on':''}" style="flex:1;font-size:10px;" onclick="setMast('ss316')">316L ($0)</button>
            <button class="tactile-btn ${V.mast==='alloy20'?'good':''}" style="flex:1;font-size:10px;" onclick="setMast('alloy20')">Alloy 20 ($110k)</button>
            <button class="tactile-btn ${V.mast==='ta'?'good':''}" style="flex:1;font-size:10px;" onclick="setMast('ta')">Tantalum ($210k)</button>
          </div>
        </div>
        <div class="ctrl-card cool">
          <div class="ctrl-top">Envelope &amp; Anodic Protection <span>${r.acidPct.toFixed(0)}% H₂SO₄</span></div>
          <div style="display:flex;gap:5px;">
            <button class="tactile-btn ${V.ptfe?'good':''}" style="flex:1;font-size:10px;" onclick="togglePTFE()">${V.ptfe ? "✓ PTFE Liner" : "PTFE ($60k)"}</button>
            <button class="tactile-btn ${V.anodicProt?'good':''}" style="flex:1;font-size:10px;" onclick="toggleAP()">${V.anodicProt ? "✓ Anodic Prot" : "Anodic Prot ($75k)"}</button>
          </div>
        </div>
      </div>
      <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:auto;">
        <div style="flex:1;">
          <div style="display:flex;justify-content:space-between;font-family:var(--mono);font-size:9.5px;color:#dbeafe;">
            <span>Test Altitude (48–56 km)</span><strong id="lbl-alt" style="color:var(--gold);">${V.altKm.toFixed(1)} km</strong>
          </div>
          <input class="lcars-range" type="range" min="48" max="56" step="0.2" value="${V.altKm}" oninput="setAlt(this.value)" />
        </div>
        ${V.running ? `<span style="font-family:var(--mono);font-size:11px;font-weight:900;color:var(--gold);">FLIGHT LIVE (${Math.ceil(V.flightDur - V.flightT)}s)</span>` : `<button class="cta-glow" style="white-space:nowrap;" onclick="launchFlight()">▶ FLY 20s CLOUD DECK</button>`}
      </div>
    `;
  }

  function finish(won) {
    V.running = false; V.ended = true;
    const r = evaluate();
    const score = won ? Math.round(V.mastHP * 11 + (V.budgetMax - r.cost) * 3) : 0;
    if (window.CorrCurriculum) CorrCurriculum.recordCompletion("m14", score, r.cost, won);
    const ov = document.getElementById("ov-end"); ov.classList.remove("hidden");
    if (won) {
      CorrAudio.sfxDone();
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--teal);letter-spacing:0.12em;">MISSION 14 CERTIFIED // NASA GLENN VENUS BUCKEYE STICKER!</div>
        <h2>VENUS AEROBOT <span>SURVIVED!</span></h2>
        <p>Your gondola rode the 48–56 km sulfuric-acid updrafts with <b>${Math.round(V.mastHP)}% sensor-mast integrity</b> for <b>$${r.cost}k</b> (Score: <b>${score}</b>)!</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:10px;">
          <button class="cta-glow" onclick="window.location.href='../hq.html'">◀ RETURN TO HQ MAP</button>
          <button class="cta-glow cyan" onclick="location.reload()">↻ PLAY AGAIN</button>
        </div>
      `;
    } else {
      CorrAudio.sfxCritical();
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--danger);letter-spacing:0.12em;">SULFURIC ACID MAST FAILURE</div>
        <h2>AEROBOT <span style="color:var(--danger)">DISSOLVED!</span></h2>
        <p>Dilute 68–85% H<sub>2</sub>SO<sub>4</sub> ate through the sensor mast! Use <b>Tantalum ($210k) + PTFE ($60k)</b> OR <b>Alloy 20 ($110k) + PTFE ($60k) + Anodic Protection ($75k)</b>!</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:10px;"><button class="cta-glow" onclick="location.reload()">↻ RETRY</button></div>
      `;
    }
  }

  function update(dt) {
    V.time += dt;
    const r = evaluate();
    if (V.running && !V.ended) {
      V.flightT += dt;
      if (r.cr > 0.25) V.mastHP = Math.max(0, V.mastHP - r.cr * 8 * dt);
      if (V.mastHP <= 0) { finish(false); return; }
      if (V.flightT >= V.flightDur) { finish(true); return; }
    }
    document.getElementById("hud-hp").textContent = `${Math.round(V.mastHP)}%`;
    document.getElementById("hud-acid").textContent = `${Math.round(r.acidPct)}%`;
    document.getElementById("vh-alt").textContent = `Alt: ${r.alt.toFixed(1)} km · ${Math.round(r.acidPct)}% H₂SO₄ · ${Math.round(r.tempC)} °C`;
    document.getElementById("vh-cr").textContent = `Mast CR: ${r.cr.toFixed(2)} mm/yr (${r.cr <= 0.12 ? "PASSIVE ✓" : "DISSOLVING!"})`;
    document.getElementById("vh-cr").style.color = r.cr <= 0.12 ? "var(--teal)" : "var(--coral)";
    document.getElementById("led-iso").style.background = r.cr <= 0.12 ? "#2ee8a5" : "#ff4769";
    document.getElementById("led-clad").style.background = V.ptfe ? "#2ee8a5" : "#ffaa33";
    document.getElementById("tl-conc").textContent = `${Math.round(r.acidPct)}%`;
    document.getElementById("tl-t").textContent = `${Math.round(r.tempC)} °C`;
    document.getElementById("tl-cr").textContent = `${r.cr.toFixed(2)} mm/yr`;
  }

  function renderScene() {
    const r = evaluate();
    const t = V.time;
    ctx.clearRect(0, 0, W, H);

    // Backlit Venusian Sulfuric-Acid Cloud Strata (56 km pale gold -> 48 km glowing amber furnace)
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#7c4a12");
    bg.addColorStop(0.32, "#c27d22");
    bg.addColorStop(0.70, "#8c4212");
    bg.addColorStop(1, "#331206");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    // Filtered Venusian solar halo breaking through upper cloud deck
    const sunG = ctx.createRadialGradient(260, 48, 12, 260, 48, 320);
    sunG.addColorStop(0, "rgba(255,250,210,0.68)");
    sunG.addColorStop(0.45, "rgba(255,204,102,0.24)");
    sunG.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = sunG; ctx.fillRect(0, 0, 720, 360);

    // Layered billowing sulfuric-acid cloud decks drifting in super-rotating 300 km/h winds
    for (let i = 0; i < 8; i++) {
      const y = 62 + i * 54 + Math.sin(t * 0.7 + i) * 7;
      const cx = ((t * (22 + (i % 3) * 14) + i * 210) % (W + 460)) - 230;
      const clG = ctx.createRadialGradient(cx, y, 18, cx, y, 260);
      clG.addColorStop(0, i < 3 ? "rgba(255,235,175,0.26)" : "rgba(255,176,82,0.18)");
      clG.addColorStop(1, "rgba(255,160,60,0)");
      ctx.fillStyle = clG;
      ctx.beginPath(); ctx.ellipse(cx, y, 270, 38, 0, 0, Math.PI * 2); ctx.fill();
    }

    // Subtle altitude ruler on far left (48 km -> 56 km)
    ctx.save();
    ctx.strokeStyle = "rgba(255,235,190,0.38)"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(46, 98); ctx.lineTo(46, 360); ctx.stroke();
    ctx.fillStyle = "rgba(255,244,210,0.75)"; ctx.font = "bold 9.5px SF Mono, monospace"; ctx.textAlign = "left";
    [[56, 102, "56 km (68% H₂SO₄)"], [52, 230, "52 km (82% H₂SO₄)"], [48, 356, "48 km (95% H₂SO₄)"]].forEach(([km, y, lbl]) => {
      ctx.beginPath(); ctx.moveTo(40, y); ctx.lineTo(52, y); ctx.stroke();
      ctx.fillText(lbl, 58, y + 3);
    });
    ctx.restore();

    // Drifting H2SO4 acid aerosol streaks blowing across the scene
    for (let i = 0; i < 34; i++) {
      const dx = ((t * 140 + i * 87) % 860);
      const dy = ((t * 28 + i * 53) % H);
      ctx.strokeStyle = "rgba(254,240,138,0.42)"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(dx, dy); ctx.lineTo(dx + 14, dy + 3); ctx.stroke();
    }

    // Multi-Ribbed NASA Super-Pressure Aerobot Balloon + Solar Gondola (tracks live altitude!)
    const by = 296 - ((r.alt - 48) / 8) * 142 + Math.sin(t * 2.1) * 5;
    const bx = 485;
    ctx.save();
    // Balloon shadow glow
    const balG = ctx.createRadialGradient(bx - 24, by - 76, 12, bx, by - 55, 86);
    if (V.ptfe) {
      balG.addColorStop(0, "#ffffff"); balG.addColorStop(0.55, "#e0f2fe"); balG.addColorStop(1, "#94a3b8");
    } else {
      balG.addColorStop(0, "#fef3c7"); balG.addColorStop(0.55, "#d6b888"); balG.addColorStop(1, "#7c5c33");
    }
    ctx.fillStyle = balG;
    ctx.strokeStyle = V.ptfe ? "#38d6ff" : "#f59e0b"; ctx.lineWidth = V.ptfe ? 3.5 : 2;
    ctx.beginPath(); ctx.ellipse(bx, by - 56, 80, 62, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Super-pressure balloon vertical gore ribs
    ctx.strokeStyle = V.ptfe ? "rgba(14,116,144,0.28)" : "rgba(120,53,15,0.32)"; ctx.lineWidth = 1.5;
    [-46, -22, 0, 22, 46].forEach(ox => {
      ctx.beginPath();
      ctx.moveTo(bx + ox * 0.4, by - 117);
      ctx.quadraticCurveTo(bx + ox * 1.25, by - 56, bx + ox * 0.4, by + 5);
      ctx.stroke();
    });

    // Envelope badge
    ctx.fillStyle = "rgba(15,23,42,0.82)";
    ctx.beginPath(); ctx.roundRect(bx - 64, by - 69, 128, 24, 8); ctx.fill();
    ctx.fillStyle = V.ptfe ? "#7be6ff" : "#fde68a"; ctx.font = "bold 9.5px SF Mono, monospace"; ctx.textAlign = "center";
    ctx.fillText(V.ptfe ? "PTFE FLUOROPOLYMER" : "BARE ENVELOPE", bx, by - 53);

    // Suspension cables + Solar-Winged NASA Gondola
    ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(bx - 42, by - 4); ctx.lineTo(bx - 22, by + 34);
    ctx.moveTo(bx + 42, by - 4); ctx.lineTo(bx + 22, by + 34);
    ctx.moveTo(bx, by + 6); ctx.lineTo(bx, by + 34);
    ctx.stroke();

    // Left/Right Solar Panels
    ctx.fillStyle = "#1e3a8a"; ctx.strokeStyle = "#60a5fa"; ctx.lineWidth = 1.5;
    ctx.fillRect(bx - 82, by + 44, 48, 16); ctx.strokeRect(bx - 82, by + 44, 48, 16);
    ctx.fillRect(bx + 34, by + 44, 48, 16); ctx.strokeRect(bx + 34, by + 44, 48, 16);

    // Gondola Body
    const gG = ctx.createLinearGradient(bx - 34, by + 32, bx - 34, by + 74);
    gG.addColorStop(0, "#475569"); gG.addColorStop(1, "#1e293b");
    ctx.fillStyle = gG; ctx.strokeStyle = MASTS[V.mast].col; ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.roundRect(bx - 34, by + 32, 68, 42, 8); ctx.fill(); ctx.stroke();
    // Telemetry LED
    ctx.fillStyle = r.cr <= 0.12 ? "#2ee8a5" : "#ff4769";
    ctx.beginPath(); ctx.arc(bx - 16, by + 46, 3.5, 0, Math.PI * 2); ctx.fill();

    // Chemistry Sensor Mast + Acid Sizzle Plume when actively corroding!
    ctx.strokeStyle = r.cr <= 0.12 ? MASTS[V.mast].col : "#ff4769"; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(bx, by + 74); ctx.lineTo(bx, by + 124); ctx.stroke();
    if (V.anodicProt) {
      ctx.strokeStyle = "rgba(56,214,255,0.75)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(bx, by + 100, 18 + Math.sin(t * 5) * 2, 0, Math.PI * 2); ctx.stroke();
    }
    if (r.cr > 0.2) {
      // Fizzing acid corrosion plumes stripping off the mast!
      for (let k = 0; k < 8; k++) {
        const u = ((t * 2.4 + k * 0.17) % 1);
        ctx.fillStyle = `rgba(255,71,105,${0.85 * (1 - u)})`;
        ctx.beginPath(); ctx.arc(bx + (k % 2 === 0 ? 1 : -1) * (6 + u * 26), by + 84 + (k % 4) * 10 - u * 16, 3.2, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.fillStyle = "#fff"; ctx.font = "bold 10.5px SF Mono, monospace";
    ctx.fillText(`${MASTS[V.mast].name} Mast (${r.cr.toFixed(2)} mm/yr)`, bx, by + 144);
    ctx.restore();

    // Right Inset: 300x H2SO4 DROPLET SURFACE PASSIVITY MICROSCOPE
    const ix = 874, iy = 114, iw = 386, ih = 288;
    ctx.save();
    ctx.fillStyle = "rgba(18,12,8,0.94)"; ctx.strokeStyle = r.cr <= 0.12 ? "#2ee8a5" : "#ff4769"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.roundRect(ix, iy, iw, ih, 16); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#ffd166"; ctx.font = "bold 10.5px SF Mono, monospace"; ctx.textAlign = "left";
    ctx.fillText(`300× MAST SURFACE (${Math.round(r.acidPct)}% H₂SO₄)`, ix + 14, iy + 22);

    const surfY = iy + 198;
    // Mast metal cross-section
    ctx.fillStyle = MASTS[V.mast].col; ctx.fillRect(ix + 16, surfY, iw - 32, 48);
    ctx.fillStyle = "#0f172a"; ctx.font = "bold 10px SF Mono, monospace";
    ctx.fillText(`MAST: ${MASTS[V.mast].name}`, ix + 26, surfY + 28);

    // Protective passive film (Ta2O5 / Anodic Passive Oxide / Concentrated 95% passivity)
    const isPassive = r.cr <= 0.12;
    if (isPassive) {
      ctx.fillStyle = V.mast === "ta" ? "#fde047" : "#2ee8a5";
      ctx.fillRect(ix + 16, surfY - 11, iw - 32, 11);
      ctx.fillStyle = "#6ef7c7"; ctx.font = "bold 9px SF Mono, monospace";
      ctx.fillText(V.mast === "ta" ? "IMPERVIOUS Ta₂O₅ BARRIER" : V.anodicProt ? "ANODIC PROTECTION PASSIVE FILM" : "CONCENTRATED H₂SO₄ PASSIVITY", ix + 24, surfY - 18);
    } else {
      // Active dissolution scallops chewing into bare 316L!
      ctx.fillStyle = "rgba(18,12,8,0.94)";
      for (let k = 0; k < 5; k++) {
        ctx.beginPath(); ctx.arc(ix + 54 + k * 68, surfY, 16 + Math.sin(t * 3 + k) * 3, 0, Math.PI); ctx.fill();
      }
    }

    // Animated falling H2SO4 droplets!
    for (let k = 0; k < 6; k++) {
      const dx = ix + 44 + k * 58;
      const u = ((t * 0.9 + k * 0.19) % 1);
      const dy = iy + 42 + u * (surfY - iy - 54);
      ctx.fillStyle = r.acidPct > 90 ? "#fbbf24" : "#f87171";
      ctx.beginPath();
      ctx.moveTo(dx, dy - 8); ctx.quadraticCurveTo(dx + 7, dy + 4, dx, dy + 7); ctx.quadraticCurveTo(dx - 7, dy + 4, dx, dy - 8);
      ctx.fill();
    }

    ctx.fillStyle = isPassive ? "#6ef7c7" : "#ff9eb0"; ctx.font = "bold 9.5px SF Mono, monospace";
    ctx.fillText(
      isPassive ? "✓ PASSIVE FILM INTACT — DROPLETS BEAD OFF!" :
                  "⚠ DILUTE 68–88% H₂SO₄ STRIPS Cr₂O₃ PASSIVE LAYER!",
      ix + 16, iy + ih - 12
    );
    ctx.restore();
  }

  function renderScope() {
    const sw = sCv.width, sh = sCv.height;
    sctx.clearRect(0, 0, sw, sh); sctx.fillStyle = "#041214"; sctx.fillRect(0, 0, sw, sh);
    const pad = { l: 42, r: 14, t: 16, b: 22 }, pw = sw - pad.l - pad.r, ph = sh - pad.t - pad.b;
    const r = evaluate();
    const px = pct => pad.l + ((pct - 55) / 45) * pw;
    const py = t => pad.t + ((130 - t) / 120) * ph;

    // 316L rapid-dissolution red mountain in dilute-to-mid H2SO4 (60-90%)!
    sctx.fillStyle = "rgba(255,71,105,0.24)";
    sctx.fillRect(px(60), pad.t, px(90) - px(60), ph);
    sctx.fillStyle = "rgba(46,232,165,0.18)";
    sctx.fillRect(px(91), pad.t, px(100) - px(91), ph);

    sctx.fillStyle = r.cr <= 0.12 ? "#2ee8a5" : "#ff4769";
    sctx.beginPath(); sctx.arc(px(r.acidPct), py(r.tempC), 6.5, 0, Math.PI * 2); sctx.fill();
    sctx.strokeStyle = "#fff"; sctx.lineWidth = 2; sctx.stroke();

    sctx.fillStyle = "#ff9eb0"; sctx.font = "bold 9px SF Mono, monospace";
    sctx.fillText("316L ACTIVE CLIFF (60–90% H₂SO₄)", px(61), pad.t + 14);
    sctx.fillStyle = "#6ef7c7"; sctx.fillText("95%+", px(92), pad.t + 14);
    sctx.strokeStyle = "#52b89a"; sctx.beginPath(); sctx.moveTo(pad.l, pad.t); sctx.lineTo(pad.l, pad.t + ph); sctx.lineTo(pad.l + pw, pad.t + ph); sctx.stroke();
  }

  function renderWave() {
    const ww = wCv.width, wh = wCv.height;
    wctx.clearRect(0, 0, ww, wh); wctx.fillStyle = "#0a0b16"; wctx.fillRect(0, 0, ww, wh);
    for (let i = 0; i < 24; i++) { wctx.fillStyle = "#ffd166"; wctx.fillRect(8 + i * 10.6, wh / 2 - 1.5, 6, 3); }
  }

  let lastT = performance.now();
  function loop(now) {
    const rawDt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    fx.update(rawDt);
    const dt = fx.scaleDt(rawDt);
    if (V.started && !window.__CORR_MODAL_OPEN__) update(dt);
    renderScene(); fx.drawOverlay(ctx, W, H);
    renderScope(); renderWave();
    requestAnimationFrame(loop);
  }
  renderWorkBay();
  requestAnimationFrame(loop);
})();
