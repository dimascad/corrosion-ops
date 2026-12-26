// =============================================================================
// CORROSION OPS // MISSION 09: The Great Electrochemical Escape
// Reverse Corrosion: Faraday's Law, Polarity, Electrolyte Conductivity, Area Ratio!
// =============================================================================

(function () {
  const cv = document.getElementById("jail-cv");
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
  bgImg.src = "../assets/jail_bar_bg.jpg";

  const BREWS = {
    tap:     { name: "Tap Water",        cond: 0.08, pH: 7.0, mult: 1.0 },
    brine:   { name: "Salt Brine (NaCl)", cond: 7.5,  pH: 6.8, mult: 1.15 },
    vinegar: { name: "Vinegar + Salt",    cond: 10.5, pH: 2.5, mult: 1.35 },
    warm:    { name: "Warm Acid-Brine (45°C)", cond: 14.5, pH: 2.4, mult: 1.65 }
  };

  const J = {
    started: false,
    running: false,
    ended: false,
    scope: "faraday",
    time: 0,
    simHours: 0,        // 0 -> 8.0 hours (10:00 PM -> 6:00 AM!)
    barRemaining: 12.0, // mm diameter steel bar

    brew: "tap",
    power: "free",      // "free" | "galv" | "batt_cat" (TRAP!) | "batt_an" (ANODE!)
    kerfMm: 100,        // 100 (bare) | 25 (half-taped) | 2 (razor notch!)
    closeGap: false,    // 8cm vs 0.4cm counter-electrode spacing

    trapSpoken: false,
    bubbles: [],
    rustDrops: []
  };

  function evaluate() {
    const br = BREWS[J.brew];
    // Exposed surface area of bar (12 mm diameter, circumference 3.77 cm, length kerfMm/10 cm)
    const areaCm2 = Math.PI * 1.2 * (J.kerfMm / 10);
    // Cell resistance R = L / (sigma * A_eff)
    const gapCm = J.closeGap ? 0.4 : 6.0;
    const rOhm = Math.max(1.8, (gapCm * 18) / (br.cond * Math.max(0.4, Math.sqrt(areaCm2))));

    let currentA = 0;
    let backwardsTrap = false;
    if (J.power === "free") {
      currentA = 0.0005 * br.mult * areaCm2;
    } else if (J.power === "galv") {
      currentA = 0.008 * br.mult * Math.min(8, br.cond);
    } else if (J.power === "batt_cat") {
      backwardsTrap = true;
      currentA = 0; // Cathodically PROTECTED!
    } else if (J.power === "batt_an") {
      // 9V battery minus ~1.6V decomposition/overpotential
      currentA = Math.min(2.6, (9.0 - 1.6) / rOhm) * br.mult * 0.72;
    }

    // Current density i (A/cm²) = I / A
    const iAcm2 = currentA / areaCm2;
    // Faraday's Law for Fe -> Fe2+ + 2e-:
    // Rate (mm/hr) = i (A/cm²) * (EW / (F * rho)) * 3600 * 10
    // EW = 27.92 g/mol, F = 96485 C/mol, rho = 7.87 g/cm³ => 1 A/cm² = 1.324 mm/hr!
    const rateMmHr = backwardsTrap ? 0 : iAcm2 * 1.324;
    const etaHrs = rateMmHr > 1e-4 ? (J.barRemaining / rateMmHr) : 99999;
    const canEscape = !backwardsTrap && etaHrs <= 7.8;
    return { br, areaCm2, rOhm, currentA, iAcm2, rateMmHr, etaHrs, backwardsTrap, canEscape };
  }

  function say(html, clipId = null) {
    document.getElementById("comms-msg").innerHTML = html;
    const isMentor = clipId && CorrAudio.isMentorClip(clipId);
    const bay = document.getElementById("comms-bay");
    bay.classList.toggle("mentor-active", Boolean(isMentor));
    document.getElementById("comms-speaker").textContent = isMentor ? "ANTHONY // LEAD ENGINEER" : "CORR-COMP // LAB COMPUTER";
    document.getElementById("comms-state").textContent = isMentor ? "MENTOR INTERCOM" : "af_alloy";
    document.getElementById("comms-state").style.color = isMentor ? "var(--gold)" : "var(--teal)";
    if (clipId) CorrAudio.speak(clipId);
  }

  window.beginMission = function () {
    CorrAudio.sfxWake();
    J.started = true;
    document.getElementById("ov-start").classList.add("hidden");
    renderWorkBay();
    say(`<b>10:00 PM — Cell Lockdown!</b> Configure your electrolyte, battery polarity, gap spacing, and tape kerf width so Faraday's Law cuts through all <b>12.0 mm</b> of steel in under <b>8.0 hours</b>!`, "m09_intro");
  };

  window.setScope = function (m) {
    J.scope = m; CorrAudio.sfxView();
    document.getElementById("st-faraday").classList.toggle("active", m === "faraday");
    document.getElementById("st-circuit").classList.toggle("active", m === "circuit");
  };

  window.setBrew = function (b) { J.brew = b; CorrAudio.sfxInstall(); renderWorkBay(); };
  window.setKerf = function (k) { J.kerfMm = k; CorrAudio.sfxPick(); renderWorkBay(); };
  window.toggleGap = function () { J.closeGap = !J.closeGap; CorrAudio.sfxInstall(); renderWorkBay(); };

  window.setPower = function (p) {
    J.power = p;
    if (p === "batt_cat") {
      CorrAudio.sfxPinhole();
      if (window.CorrCurriculum) CorrCurriculum.recordMisconception("cathodic_jailbar_trap", "m09", "Wired bar as cathode");
      say(`<b>Anthony (Mentor) — POLARITY BACKWARDS!</b> Haha, you wired the steel jail bar to the NEGATIVE terminal—you're literally <i>cathodically protecting</i> your own prison bar! Flip the leads so the bar is the <b>ANODE (+)</b>!`, "m09_backwards_trap");
    } else {
      CorrAudio.sfxInstall();
    }
    renderWorkBay();
  };

  window.startEscape = function () {
    J.running = true;
    J.ended = false;
    J.simHours = 0;
    J.barRemaining = 12.0;
    document.getElementById("step-1").className = "st-chip done";
    document.getElementById("step-2").className = "st-chip done";
    document.getElementById("step-3").className = "st-chip active";
    CorrAudio.sfxDiveStart();
    say(`<b>ELECTROLYSIS RUNNING!</b> Fast-forwarding cell clock from 10:00 PM to 6:00 AM—watch the steel notch dissolve in real time!`);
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
        <span>REVERSE CORROSION WORKBENCH // MAXIMIZE FARADAY DISSOLUTION</span>
        <span style="font-family:var(--mono);font-size:10px;color:var(--cyan);">GOAL: CUT TIME &lt; 8.0 HOURS</span>
      </div>
      <div class="ctrl-grid">
        <div class="ctrl-card">
          <div class="ctrl-top">Power &amp; Polarity <span>${J.power.toUpperCase()}</span></div>
          <div class="btn-row">
            <button class="tactile-btn ${J.power==='free'?'on':''}" style="flex:1;" onclick="setPower('free')">Free</button>
            <button class="tactile-btn ${J.power==='galv'?'on':''}" style="flex:1;" onclick="setPower('galv')">Cu Couple</button>
            <button class="tactile-btn ${J.power==='batt_cat'?'trap':''}" style="flex:1;" onclick="setPower('batt_cat')">9V Bar (−)</button>
            <button class="tactile-btn ${J.power==='batt_an'?'good':''}" style="flex:1;" onclick="setPower('batt_an')">9V Bar (+)</button>
          </div>
        </div>
        <div class="ctrl-card cool">
          <div class="ctrl-top">Electrolyte Poultice <span>${BREWS[J.brew].name}</span></div>
          <div class="btn-row">
            <button class="tactile-btn ${J.brew==='tap'?'on':''}" style="flex:1;" onclick="setBrew('tap')">Tap</button>
            <button class="tactile-btn ${J.brew==='brine'?'on':''}" style="flex:1;" onclick="setBrew('brine')">NaCl</button>
            <button class="tactile-btn ${J.brew==='vinegar'?'on':''}" style="flex:1;" onclick="setBrew('vinegar')">Acid+NaCl</button>
            <button class="tactile-btn ${J.brew==='warm'?'good':''}" style="flex:1;" onclick="setBrew('warm')">Warm 45°C</button>
          </div>
        </div>
        <div class="ctrl-card">
          <div class="ctrl-top">Tape Masking Kerf (i = I / A!) <span>${J.kerfMm} mm wide</span></div>
          <div class="btn-row">
            <button class="tactile-btn ${J.kerfMm===100?'on':''}" style="flex:1;" onclick="setKerf(100)">Bare (100mm)</button>
            <button class="tactile-btn ${J.kerfMm===25?'on':''}" style="flex:1;" onclick="setKerf(25)">25mm Band</button>
            <button class="tactile-btn ${J.kerfMm===2?'good':''}" style="flex:1;" onclick="setKerf(2)">2mm Razor Kerf!</button>
          </div>
        </div>
        <div class="ctrl-card cool">
          <div class="ctrl-top">Counter-Electrode Spacing <span>${J.closeGap ? "0.4 cm (Low R!)" : "6.0 cm (High IR)"}</span></div>
          <button class="tactile-btn ${J.closeGap?'good':''}" onclick="toggleGap()">
            ${J.closeGap ? "✓ CLOSE MESH WRAP (MIN IR DROP)" : "WRAP CLOSE CATHODE MESH (SLASH IR)"}
          </button>
        </div>
      </div>
      <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:center;">
        <span style="font-family:var(--mono);font-size:10px;color:var(--gold);">Reverse Pinhole: shrinking exposed area A multiplies penetration rate!</span>
        ${J.running
          ? `<span style="font-family:var(--mono);font-size:11px;font-weight:900;color:var(--coral);">DISSOLVING BAR...</span>`
          : `<button class="cta-glow" onclick="startEscape()">ENGAGE CELL &amp; RUN TO 6:00 AM ▶</button>`
        }
      </div>
    `;
  }

  function finish(won) {
    J.running = false; J.ended = true;
    const score = won ? Math.round(1000 + (8.0 - J.simHours) * 120) : 0;
    if (window.CorrCurriculum) CorrCurriculum.recordCompletion("m09", score, 0, won);
    const ov = document.getElementById("ov-end");
    ov.classList.remove("hidden");
    if (won) {
      CorrAudio.sfxDone();
      CorrAudio.speak("m09_win");
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--teal);letter-spacing:0.12em;">BREAKOUT COMPLETE // FARADAY'S LAW MASTERED</div>
        <h2>FREEDOM BY <span>FARADAY!</span></h2>
        <p>The 12.0 mm steel bar snapped cleanly in <b>${J.simHours.toFixed(1)} hours</b>—with <b>${(8.0 - J.simHours).toFixed(1)} hours</b> to spare before 6:00 AM guard inspection (Score: <b>${score}</b>)!</p>
        <p style="font-size:12px;color:var(--teal);"><b>Concepts Proven:</b> Anodic Impressed Polarity · Electrolyte Conductivity &amp; IR Drop · Reverse Area-Ratio Current Concentration (<i>i = I / A</i>).</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:10px;">
          <button class="cta-glow" onclick="window.location.href='../mission10_landing_gear/index.html'">NEXT: M10 JET LANDING GEAR ▶</button>
          <button class="cta-glow cyan" onclick="window.location.href='../hq.html'">◀ RETURN TO HQ MAP</button>
        </div>
      `;
    } else {
      CorrAudio.sfxCritical();
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--danger);letter-spacing:0.12em;">6:00 AM GUARD INSPECTION // BAR STILL INTACT</div>
        <h2>CAUGHT AT <span style="color:var(--danger)">DAWN!</span></h2>
        <p>You still had <b>${J.barRemaining.toFixed(1)} mm</b> of solid steel left! Remember: wire the bar as the <b>ANODE (+)</b>, use <b>Warm Acid-Brine + Close Cathode Mesh</b> to crush IR drop, and mask down to a <b>2 mm Razor Kerf</b>!</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:10px;">
          <button class="cta-glow" onclick="location.reload()">↻ RE-WIRE &amp; TRY AGAIN</button>
          <button class="cta-glow cyan" onclick="window.location.href='../hq.html'">◀ RETURN TO HQ MAP</button>
        </div>
      `;
    }
  }

  function update(dt) {
    J.time += dt;
    const r = evaluate();

    if (J.running && !J.ended) {
      const hrsStep = dt * 0.65; // 8 hours takes ~12.3 seconds of real time!
      J.simHours = Math.min(8.0, J.simHours + hrsStep);
      J.barRemaining = Math.max(0, J.barRemaining - r.rateMmHr * hrsStep);
      if (J.barRemaining <= 0.05) finish(true);
      else if (J.simHours >= 8.0) {
        J.running = false;
        fx.trigger("jail_spotlight", W / 2, H / 2, () => finish(false), 2.1);
        return;
      }
    }

    document.getElementById("hud-bar").textContent = `${J.barRemaining.toFixed(1)} mm`;
    document.getElementById("hud-eta").textContent = r.backwardsTrap ? "∞ (PROTECTED!)" : (r.etaHrs > 999 ? ">999 hrs" : `${r.etaHrs.toFixed(1)} hrs`);
    document.getElementById("hud-eta").style.color = r.canEscape ? "var(--teal)" : "var(--coral)";

    const hr = (22 + Math.floor(J.simHours)) % 24;
    const min = Math.floor((J.simHours % 1) * 60);
    const ampm = hr >= 12 ? "PM" : "AM";
    const h12 = hr % 12 === 0 ? 12 : hr % 12;
    document.getElementById("ch-clock").textContent = `CELL CLOCK: ${h12}:${String(min).padStart(2, "0")} ${ampm} (${Math.max(0, 8 - J.simHours).toFixed(1)}h left)`;
    document.getElementById("ch-rate").textContent = `Cut Rate: ${r.rateMmHr.toFixed(2)} mm/hr · I = ${r.currentA.toFixed(2)} A`;
    document.getElementById("ch-i").textContent = `Kerf Current Density: ${(r.iAcm2 * 1000).toFixed(0)} mA/cm²`;

    document.getElementById("led-pol").style.background = J.power === "batt_an" ? "#2ee8a5" : J.power === "batt_cat" ? "#ff4769" : "#ffaa33";
    document.getElementById("led-ir").style.background = (J.closeGap && J.brew !== "tap") ? "#2ee8a5" : "#ff7058";
    document.getElementById("led-kerf").style.background = J.kerfMm === 2 ? "#2ee8a5" : "#ff7058";

    document.getElementById("tl-I").textContent = `${r.currentA.toFixed(2)} A`;
    document.getElementById("tl-i").textContent = `${(r.iAcm2 * 1000).toFixed(0)} mA/cm²`;
    document.getElementById("tl-t").textContent = r.backwardsTrap ? "INFINITE!" : (r.etaHrs > 999 ? ">999 h" : `${r.etaHrs.toFixed(1)} h`);
    document.getElementById("tl-t").style.color = r.canEscape ? "var(--teal)" : "var(--coral)";

    if (r.rateMmHr > 0.15 && Math.random() < 0.65) {
      J.rustDrops.push({ x: 1095 + (Math.random()-0.5)*16, y: 315, vy: 28 + Math.random()*30, r: 3 + Math.random()*4, life: 1.5 });
      J.bubbles.push({ x: 1155 + (Math.random()-0.5)*16, y: 345, vy: -45 - Math.random()*35, r: 2 + Math.random()*2.5, life: 1.2 });
    }
    for (let i = J.rustDrops.length - 1; i >= 0; i--) { const p = J.rustDrops[i]; p.y += p.vy * dt; p.life -= dt; if (p.life <= 0) J.rustDrops.splice(i, 1); }
    for (let i = J.bubbles.length - 1; i >= 0; i--) { const p = J.bubbles[i]; p.y += p.vy * dt; p.life -= dt; if (p.life <= 0) J.bubbles.splice(i, 1); }
  }

  function renderScene() {
    if (bgReady) ctx.drawImage(bgImg, 0, 0, W, H);
    else { ctx.fillStyle = "#1c1722"; ctx.fillRect(0, 0, W, H); }
    const r = evaluate();

    // LIVE ZOOMED KERF CUT CROSS-SECTION INSET (bottom-right)
    const ix = 955, iy = 195, iw = 295, ih = 240;
    ctx.save();
    ctx.fillStyle = "rgba(8, 13, 30, 0.92)";
    ctx.strokeStyle = r.backwardsTrap ? "#ff4769" : r.canEscape ? "#2ee8a5" : "#ffaa33";
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(ix, iy, iw, ih, 16); ctx.fill(); ctx.stroke();

    ctx.fillStyle = "#ffd166"; ctx.font = "bold 10px SF Mono, monospace"; ctx.textAlign = "center";
    ctx.fillText("LIVE BAR DISSOLUTION KERF (12.0 mm)", ix + iw / 2, iy + 18);

    // Draw Steel Bar with live dissolving notch!
    const barX = ix + 115, barW = 54;
    const cutDepthPx = ((12.0 - J.barRemaining) / 12.0) * (barW / 2);
    ctx.fillStyle = "#7c8ea6";
    ctx.fillRect(barX, iy + 34, barW, 185);

    // Tape masking bands above & below notch
    if (J.kerfMm < 100) {
      const notchH = J.kerfMm === 2 ? 16 : 58;
      const midY = iy + 125;
      ctx.fillStyle = "#334155";
      ctx.fillRect(barX - 4, iy + 36, barW + 8, midY - notchH / 2 - (iy + 36));
      ctx.fillRect(barX - 4, midY + notchH / 2, barW + 8, (iy + 216) - (midY + notchH / 2));
      ctx.fillStyle = "#cbd5e1"; ctx.font = "bold 8.5px SF Mono, monospace";
      ctx.fillText("INSULATING TAPE", barX + barW / 2, iy + 68);
    }

    // Dissolving Kerf Cutout!
    const kerfH = J.kerfMm === 2 ? 18 : J.kerfMm === 25 ? 56 : 110;
    ctx.fillStyle = r.backwardsTrap ? "#2ee8a5" : "#0a1020";
    ctx.fillRect(barX - 1, iy + 125 - kerfH / 2, cutDepthPx + 2, kerfH);
    ctx.fillRect(barX + barW - cutDepthPx - 1, iy + 125 - kerfH / 2, cutDepthPx + 2, kerfH);

    // Cathode mesh on right
    const meshX = J.closeGap ? barX + barW + 14 : barX + barW + 58;
    ctx.strokeStyle = "#38d6ff"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(meshX, iy + 65); ctx.lineTo(meshX, iy + 185); ctx.stroke();
    ctx.fillStyle = "#38d6ff"; ctx.font = "bold 9px SF Mono, monospace";
    ctx.fillText(J.power === "batt_cat" ? "ANODE (+)" : "CATHODE (−)", meshX, iy + 56);

    // Dissolving orange Fe2+ & cyan H2 bubbles
    J.rustDrops.forEach(p => { ctx.fillStyle = `rgba(238,119,51,${p.life/1.5})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI*2); ctx.fill(); });
    J.bubbles.forEach(p => { ctx.strokeStyle = `rgba(56,214,255,${p.life/1.2})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI*2); ctx.stroke(); });

    ctx.fillStyle = r.backwardsTrap ? "#ff4769" : "#2ee8a5"; ctx.font = "bold 10px SF Mono, monospace";
    ctx.fillText(r.backwardsTrap ? "⚠ CATHODICALLY PROTECTED!" : `REMAINING: ${J.barRemaining.toFixed(1)} mm`, ix + iw / 2, iy + ih - 10);
    ctx.restore();
  }

  function renderScope() {
    const sw = sCv.width, sh = sCv.height;
    sctx.clearRect(0, 0, sw, sh);
    sctx.fillStyle = "#041214"; sctx.fillRect(0, 0, sw, sh);
    const pad = { l: 44, r: 16, t: 14, b: 24 };
    const pw = sw - pad.l - pad.r;
    const r = evaluate();

    if (J.scope === "faraday") {
      sctx.fillStyle = "#ffd166"; sctx.font = "bold 10px SF Mono, monospace"; sctx.textAlign = "left";
      sctx.fillText("FARADAY DISSOLUTION: Rate = 1.324 × (I / A_kerf) mm/hr", pad.l, pad.t + 14);
      const bars = [
        { lbl: `Penetration Rate (${r.rateMmHr.toFixed(2)} mm/hr — Need ≥ 1.5!)`, val: r.rateMmHr, max: 3.5, col: r.rateMmHr >= 1.5 ? "#2ee8a5" : "#ff7058" },
        { lbl: `Cell Current I (${r.currentA.toFixed(2)} A)`, val: r.currentA, max: 3.0, col: "#38d6ff" },
        { lbl: `Progress (${Math.round(((12 - J.barRemaining)/12)*100)}% Dissolved)`, val: 12 - J.barRemaining, max: 12, col: "#ffaa33" }
      ];
      bars.forEach((b, i) => {
        const y = pad.t + 40 + i * 38;
        sctx.fillStyle = "#dbeafe"; sctx.font = "10px SF Mono, monospace";
        sctx.fillText(b.lbl, pad.l, y);
        sctx.fillStyle = "rgba(255,255,255,0.1)"; sctx.fillRect(pad.l, y + 6, pw, 13);
        sctx.fillStyle = b.col; sctx.fillRect(pad.l, y + 6, pw * Math.min(1, b.val / b.max), 13);
      });
    } else {
      sctx.fillStyle = "#38d6ff"; sctx.font = "bold 10.5px SF Mono, monospace"; sctx.textAlign = "left";
      sctx.fillText("OHM'S LAW ELECTROLYTE RESISTANCE: R = L / (κ · A)", pad.l, pad.t + 16);
      sctx.fillStyle = "#dbeafe"; sctx.font = "10.5px SF Mono, monospace";
      sctx.fillText(`• Conductivity κ (${r.br.name}): ${r.br.cond} S/m`, pad.l, pad.t + 46);
      sctx.fillText(`• Cell Resistance R_cell: ${r.rOhm.toFixed(1)} Ω`, pad.l, pad.t + 72);
      sctx.fillText(`• Exposed Anode Area A: ${r.areaCm2.toFixed(2)} cm²`, pad.l, pad.t + 98);
      sctx.fillStyle = r.canEscape ? "#2ee8a5" : "#ffaa33";
      sctx.fillText(r.canEscape ? "✓ ESCAPE FEASIBLE BEFORE 6:00 AM!" : "✗ TOO SLOW — LOWER R OR SHRINK KERF A!", pad.l, pad.t + 130);
    }
  }

  function renderWaveform() {
    const ww = wCv.width, wh = wCv.height;
    wctx.clearRect(0, 0, ww, wh); wctx.fillStyle = "#080d1d"; wctx.fillRect(0, 0, ww, wh);
    const amp = CorrAudio.getSpeakingAmp(), isMentor = CorrAudio.getSpeaker() === "mentor";
    const bars = 28, bw = (ww - 16) / bars;
    for (let i = 0; i < bars; i++) {
      const env = Math.sin((i / (bars - 1)) * Math.PI);
      const h = 2.5 + Math.sin(J.time * 3 + i * 0.5) * 1.8 + amp * env * (12 + Math.abs(Math.sin(J.time * 18 + i)) * 18);
      wctx.fillStyle = amp > 0.08 ? (isMentor ? "#ff7058" : "#ffaa33") : "#2ee8a5";
      wctx.fillRect(8 + i * bw, (wh - h) / 2, bw - 2.5, h);
    }
  }

  renderWorkBay();
  let last = performance.now();
  function loop(now) {
    const rawDt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!fx.update(rawDt)) update(rawDt);
    renderScene();
    fx.drawOverlay(ctx, W, H);
    renderScope();
    renderWaveform();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
