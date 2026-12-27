// =============================================================================
// CORROSION OPS // MISSION 07: NASA Glenn Orbital Thermal Shield
// McCafferty Ch. 11-12: High-Temperature Oxidation, Pilling-Bedworth Ratio (PBR),
// Parabolic Wagner Scale Growth (x² = k_p t), Yttrium Pegging & YSZ TBC!
// =============================================================================

(function () {
  const cv = document.getElementById("orb-cv");
  const ctx = cv.getContext("2d");
  const sCv = document.getElementById("scope-cv");
  const sctx = sCv.getContext("2d");
  const wCv = document.getElementById("wave-cv");
  const wctx = wCv.getContext("2d");
  const W = cv.width, H = cv.height;
  const fx = CorrFX.create();

  const ALLOYS = {
    mg:    { name: "Mg Alloy",      oxide: "MgO",   pbr: 0.81, mode: "porous",    kp: 4.5, col: "#94a3b8" },
    nb:    { name: "Nb Refractory", oxide: "Nb₂O₅", pbr: 2.68, mode: "spall",     kp: 6.0, col: "#c78aff" },
    nicr:  { name: "Ni-20Cr",       oxide: "Cr₂O₃", pbr: 2.02, mode: "border",    kp: 1.4, col: "#38d6ff" },
    nicral:{ name: "Ni-Cr-Al (Al₂O₃)", oxide: "Al₂O₃", pbr: 1.28, mode: "parabolic", kp: 0.35, col: "#2ee8a5" }
  };

  const O = {
    started: false,
    running: false,
    ended: false,
    scope: "kinetics",
    time: 0,
    reentryT: 0,
    reentryDur: 20,
    alloy: "mg",
    tbc: false,      // YSZ Thermal Barrier Coating drops metal temp by 210 °C!
    yttrium: false,  // Reactive Yttrium pegging prevents thermal-cycle spallation!
    shroudHP: 100,
    scaleUm: 4
  };

  function evaluate() {
    const al = ALLOYS[O.alloy];
    const pbrOk = al.pbr >= 1.0 && al.pbr <= 2.0;
    const tempC = (O.running ? 1160 : 1100) - (O.tbc ? 210 : 0);
    const arrhenius = Math.exp((tempC - 950) / 140);
    const spalling = al.mode === "spall" || (al.mode === "border" && !O.yttrium);
    const porous = al.mode === "porous";
    const parabolic = pbrOk && !spalling;
    const safe = parabolic && (O.tbc || O.yttrium) && tempC <= 1050;
    return { al, pbrOk, tempC, arrhenius, spalling, porous, parabolic, safe };
  }

  function say(html) { document.getElementById("comms-msg").innerHTML = html; }

  window.beginMission = function () {
    CorrAudio.sfxWake(); O.started = true;
    document.getElementById("ov-start").classList.add("hidden");
    renderWorkBay();
    say(`<b>NASA Glenn Arc-Jet Chamber Online.</b> Select candidate alloys below and watch how <b>PBR &lt; 1</b> leaves porous cracks while <b>PBR &gt; 2</b> buckles and spalls off!`);
  };

  window.setScope = function (m) {
    O.scope = m; CorrAudio.sfxView();
    document.getElementById("st-kinetics").classList.toggle("active", m === "kinetics");
    document.getElementById("st-pbr").classList.toggle("active", m === "pbr");
  };

  window.setAlloy = function (a) {
    O.alloy = a; CorrAudio.sfxInstall();
    const al = ALLOYS[a];
    if (al.mode === "porous") say(`<b>MgO (PBR = 0.81 &lt; 1):</b> Oxide volume is smaller than the metal consumed — forms a porous, non-protective film with fast linear oxidation!`);
    else if (al.mode === "spall") say(`<b>Nb<sub>2</sub>O<sub>5</sub> (PBR = 2.68 &gt; 2):</b> Huge compressive growth stress buckles and spalls the scale right off into the plasma stream!`);
    else if (al.mode === "border") say(`<b>Cr<sub>2</sub>O<sub>3</sub> (PBR = 2.02):</b> Good chromia former, but above 1,000 °C CrO<sub>3</sub> volatilizes and thermal cycling spalls without Yttrium pegging + TBC.`);
    else {
      document.getElementById("step-1").className = "st-chip done";
      document.getElementById("step-2").className = "st-chip active";
      say(`<b>Al<sub>2</sub>O<sub>3</sub> Former Locked (PBR = 1.28 — Optimal 1 &lt; PBR &lt; 2)!</b> Now add <b>YSZ Thermal Barrier Coating</b> and <b>Yttrium Pegging</b> before orbital re-entry!`);
    }
    renderWorkBay();
  };

  window.toggleTBC = function () { O.tbc = !O.tbc; CorrAudio.sfxInstall(); renderWorkBay(); };
  window.toggleYttrium = function () { O.yttrium = !O.yttrium; CorrAudio.sfxInstall(); renderWorkBay(); };

  window.launchReentry = function () {
    const r = evaluate();
    if (!r.pbrOk) {
      CorrAudio.sfxDeny();
      say(`<b>Unsafe Alloy PBR (${r.al.pbr})!</b> Choose an alumina-forming alloy with <b>1 &lt; PBR &lt; 2</b> so scale growth stays dense and parabolic!`);
      return;
    }
    O.running = true; O.ended = false; O.reentryT = 0; O.shroudHP = 100; O.scaleUm = 4;
    document.getElementById("step-1").className = "st-chip done";
    document.getElementById("step-2").className = "st-chip done";
    document.getElementById("step-3").className = "st-chip active";
    CorrAudio.sfxDiveStart();
    renderWorkBay();
    say(`<b>ORBITAL RE-ENTRY LIVE (20s)!</b> Holding 1,160 °C oxidizing plasma against your thermal shroud — watch parabolic Al<sub>2</sub>O<sub>3</sub> scale growth self-limit!`);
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
      <div class="bay-hdr"><span>NASA GLENN HIGH-TEMP ALLOY &amp; TBC BENCH</span><span style="font-family:var(--mono);font-size:10px;color:${r.safe ? 'var(--teal)' : 'var(--gold)'};">${r.safe ? "✓ RE-ENTRY QUALIFIED" : "SELECT 1 < PBR < 2 + TBC"}</span></div>
      <div class="ctrl-grid">
        <div class="ctrl-card">
          <div class="ctrl-top">Base Superalloy (PBR) <span>${r.al.oxide} (${r.al.pbr})</span></div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;">
            ${Object.keys(ALLOYS).map(k => `<button class="tactile-btn ${O.alloy===k?(ALLOYS[k].mode==='parabolic'?'good':'on'):''}" style="font-size:10px;" onclick="setAlloy('${k}')">${ALLOYS[k].name}</button>`).join("")}
          </div>
        </div>
        <div class="ctrl-card cool">
          <div class="ctrl-top">Thermal &amp; Spallation Protection <span>${r.tempC} °C</span></div>
          <div style="display:flex;flex-direction:column;gap:5px;">
            <button class="tactile-btn ${O.tbc?'good':''}" onclick="toggleTBC()">${O.tbc ? "✓ YSZ Ceramic TBC (−210 °C)" : "+ YSZ Thermal Barrier Coat"}</button>
            <button class="tactile-btn ${O.yttrium?'good':''}" onclick="toggleYttrium()">${O.yttrium ? "✓ Yttrium Pegging (No Spall)" : "+ Reactive Yttrium Pegging"}</button>
          </div>
        </div>
      </div>
      <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:center;gap:10px;">
        <span style="font-family:var(--mono);font-size:10px;color:${r.safe ? 'var(--teal)' : 'var(--gold)'};">Parabolic growth x² = k<sub>p</sub>t slows down as dense Al<sub>2</sub>O<sub>3</sub> thickens!</span>
        ${O.running ? `<span style="font-family:var(--mono);font-size:11px;font-weight:900;color:var(--coral);">RE-ENTRY FIRE (${Math.ceil(O.reentryDur - O.reentryT)}s)</span>` : `<button class="cta-glow" style="white-space:nowrap;" onclick="launchReentry()">▶ LAUNCH 20s RE-ENTRY</button>`}
      </div>
    `;
  }

  function finish(won) {
    O.running = false; O.ended = true;
    const score = won ? Math.round(O.shroudHP * 12) : 0;
    if (window.CorrCurriculum) CorrCurriculum.recordCompletion("m07", score, 0, won);
    const ov = document.getElementById("ov-end"); ov.classList.remove("hidden");
    if (won) {
      CorrAudio.sfxDone();
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--teal);letter-spacing:0.12em;">MISSION 07 CERTIFIED // NASA GLENN BUCKEYE STICKER EARNED!</div>
        <h2>ORBITAL SHROUD <span>QUALIFIED!</span></h2>
        <p>Dense parabolic <b>Al<sub>2</sub>O<sub>3</sub> (PBR 1.28)</b> plus YSZ thermal barrier and Yttrium pegging held shroud integrity at <b>${Math.round(O.shroudHP)}%</b> through 1,160 °C re-entry plasma (Score: <b>${score}</b>)!</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:10px;">
          <button class="cta-glow" onclick="window.location.href='../hq.html'">◀ RETURN TO HQ MAP</button>
          <button class="cta-glow cyan" onclick="location.reload()">↻ PLAY AGAIN</button>
        </div>
      `;
    } else {
      CorrAudio.sfxCritical();
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--danger);letter-spacing:0.12em;">RE-ENTRY BURN-THROUGH</div>
        <h2>SHIELD <span style="color:var(--danger)">SPALLED!</span></h2>
        <p>Select <b>Ni-Cr-Al (Al<sub>2</sub>O<sub>3</sub>, PBR 1.28)</b> with <b>YSZ TBC</b> and <b>Yttrium Pegging</b> to maintain adherent parabolic scale growth!</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:10px;"><button class="cta-glow" onclick="location.reload()">↻ RETRY</button></div>
      `;
    }
  }

  function update(dt) {
    O.time += dt;
    const r = evaluate();
    if (O.running && !O.ended) {
      O.reentryT += dt;
      // Parabolic growth slows down as 1/x; linear porous/spalling keeps burning!
      const dx = r.parabolic ? (r.al.kp * r.arrhenius * 8 / Math.max(4, O.scaleUm)) * dt : (r.al.kp * r.arrhenius * 3.5) * dt;
      O.scaleUm = Math.min(180, O.scaleUm + dx);
      if (!r.safe) O.shroudHP = Math.max(0, O.shroudHP - 12 * dt);
      if (O.shroudHP <= 0) { finish(false); return; }
      if (O.reentryT >= O.reentryDur) { finish(true); return; }
    }
    document.getElementById("hud-hp").textContent = `${Math.round(O.shroudHP)}%`;
    document.getElementById("hud-pbr").textContent = r.al.pbr.toFixed(2);
    document.getElementById("hud-pbr").style.color = r.pbrOk ? "var(--teal)" : "var(--coral)";
    document.getElementById("oh-temp").textContent = `Metal Temp: ${r.tempC} °C · Oxide: ${r.al.oxide}`;
    document.getElementById("oh-scale").textContent = r.parabolic ? "Scale Kinetics: PARABOLIC (SELF-LIMITING)" : r.porous ? "Scale Kinetics: LINEAR POROUS (PBR < 1)" : "Scale Kinetics: SPALLING (PBR > 2)";
    document.getElementById("oh-scale").style.color = r.parabolic ? "var(--teal)" : "var(--coral)";
    document.getElementById("led-pbr").style.background = r.pbrOk ? "#2ee8a5" : "#ff4769";
    document.getElementById("led-par").style.background = r.safe ? "#2ee8a5" : "#ff7058";
    document.getElementById("tl-pbr").textContent = r.al.pbr.toFixed(2);
    document.getElementById("tl-x").textContent = `${O.scaleUm.toFixed(1)} µm`;
    document.getElementById("tl-t").textContent = `${r.tempC} °C`;
  }

  function renderScene() {
    const r = evaluate();
    const t = O.time;
    ctx.clearRect(0, 0, W, H);

    // Deep space sky + twinkling starfield
    const skyG = ctx.createLinearGradient(0, 0, 0, H);
    skyG.addColorStop(0, "#030612"); skyG.addColorStop(0.65, "#071026"); skyG.addColorStop(1, "#091d3e");
    ctx.fillStyle = skyG; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 65; i++) {
      const sx = (i * 197.3) % W;
      const sy = (i * 83.7) % (H * 0.72);
      const tw = 0.35 + 0.65 * Math.abs(Math.sin(t * (1.2 + (i % 5) * 0.4) + i));
      ctx.fillStyle = `rgba(220,238,255,${tw * 0.8})`;
      ctx.beginPath(); ctx.arc(sx, sy, (i % 3 === 0) ? 1.6 : 1.0, 0, Math.PI * 2); ctx.fill();
    }

    // Curved Earth atmospheric limb + glowing blue horizon
    ctx.save();
    const limbG = ctx.createRadialGradient(420, 960, 560, 420, 960, 720);
    limbG.addColorStop(0, "#0b254f");
    limbG.addColorStop(0.76, "#1d6fe8");
    limbG.addColorStop(0.84, "#38d6ff");
    limbG.addColorStop(0.92, "rgba(56,214,255,0.22)");
    limbG.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = limbG;
    ctx.beginPath(); ctx.arc(420, 960, 720, Math.PI, Math.PI * 2); ctx.fill();
    ctx.restore();

    // Hypersonic Mach Bow Shock Cone + Streaming Plasma Ribbons
    const heatInt = O.running ? 1.0 : 0.62;
    const shockG = ctx.createRadialGradient(260, 232, 18, 340, 232, 260);
    shockG.addColorStop(0, `rgba(255,244,180,${0.92 * heatInt})`);
    shockG.addColorStop(0.28, `rgba(255,126,38,${0.72 * heatInt})`);
    shockG.addColorStop(0.62, `rgba(225,52,115,${0.32 * heatInt})`);
    shockG.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = shockG;
    ctx.beginPath(); ctx.ellipse(390, 232, 290, 155, 0, 0, Math.PI * 2); ctx.fill();

    // Outer detached bow shock arc
    ctx.save();
    ctx.strokeStyle = O.running ? "rgba(255,220,130,0.85)" : "rgba(255,170,70,0.48)";
    ctx.lineWidth = O.running ? 4 : 2.5;
    ctx.shadowColor = "#ff7a29"; ctx.shadowBlur = 18;
    ctx.beginPath();
    ctx.moveTo(640, 92);
    ctx.quadraticCurveTo(185, 162, 185, 232);
    ctx.quadraticCurveTo(185, 302, 640, 372);
    ctx.stroke();
    ctx.restore();

    // Streaming high-speed plasma particles rushing past shroud
    const speed = O.running ? 420 : 180;
    for (let i = 0; i < 28; i++) {
      const p = ((t * speed + i * 47) % 520) / 520;
      const side = i % 2 === 0 ? -1 : 1;
      const spread = 14 + p * 128 + (i % 4) * 14;
      const px = 215 + p * 495;
      const py = 232 + side * spread * (0.65 + 0.35 * Math.sin(i));
      const len = 18 + p * 36;
      ctx.strokeStyle = i % 3 === 0 ? `rgba(255,245,190,${0.75 * (1 - p)})` : `rgba(255,112,64,${0.8 * (1 - p)})`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + len, py + side * 4); ctx.stroke();
    }

    // Sculpted Reusable Orbital Re-Entry Shroud (3D shaded metallic body + panel seams)
    ctx.save();
    const bob = Math.sin(t * 2.8) * (O.running ? 4 : 2);
    ctx.translate(0, bob);

    // Rear engine / thruster collar
    ctx.fillStyle = "#1e293b"; ctx.strokeStyle = "#475569"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(615, 166, 36, 132, 6); ctx.fill(); ctx.stroke();
    // Subtle blue RCS attitude plume
    const rcsG = ctx.createLinearGradient(651, 232, 740, 232);
    rcsG.addColorStop(0, "rgba(56,214,255,0.65)"); rcsG.addColorStop(1, "rgba(56,214,255,0)");
    ctx.fillStyle = rcsG;
    ctx.beginPath(); ctx.moveTo(651, 206); ctx.lineTo(745 + Math.sin(t * 24) * 14, 232); ctx.lineTo(651, 258); ctx.closePath(); ctx.fill();

    // Main Shroud Hull with metallic gradient
    const hullG = ctx.createLinearGradient(255, 132, 255, 332);
    hullG.addColorStop(0, "#e2e8f0");
    hullG.addColorStop(0.28, r.al.col);
    hullG.addColorStop(0.72, "#334155");
    hullG.addColorStop(1, "#0f172a");
    ctx.fillStyle = hullG;
    ctx.beginPath();
    ctx.moveTo(248, 232);
    ctx.bezierCurveTo(295, 148, 435, 134, 622, 144);
    ctx.lineTo(622, 320);
    ctx.bezierCurveTo(435, 330, 295, 316, 248, 232);
    ctx.closePath();
    ctx.fill();

    // Ceramic YSZ Thermal Barrier Coat outer luminescent jacket
    if (O.tbc) {
      ctx.strokeStyle = "#fef9c3"; ctx.lineWidth = 6.5;
      ctx.shadowColor = "#fde047"; ctx.shadowBlur = 12;
      ctx.stroke();
      ctx.shadowBlur = 0;
    } else {
      ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // Stagnation-point glowing red-hot nose heat gradient
    const noseG = ctx.createRadialGradient(256, 232, 6, 285, 232, 95);
    noseG.addColorStop(0, O.tbc ? "rgba(255,214,102,0.55)" : "rgba(255,68,68,0.88)");
    noseG.addColorStop(0.55, O.tbc ? "rgba(255,140,40,0.18)" : "rgba(255,112,56,0.42)");
    noseG.addColorStop(1, "rgba(0,0,0,0)");
    ctx.save(); ctx.clip();
    ctx.fillStyle = noseG; ctx.fillRect(240, 120, 400, 230);
    // Thermal tile seam lines across shroud
    ctx.strokeStyle = "rgba(15,23,42,0.36)"; ctx.lineWidth = 1.4;
    for (let sx = 330; sx <= 580; sx += 52) {
      ctx.beginPath(); ctx.moveTo(sx, 130); ctx.lineTo(sx, 335); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(270, 232); ctx.lineTo(622, 232); ctx.stroke();
    ctx.restore();

    // Spalling glowing embers flying off shroud when PBR is bad!
    if (!r.parabolic) {
      for (let k = 0; k < 10; k++) {
        const u = ((t * 1.4 + k * 0.23) % 1);
        const fx = 285 + u * 290;
        const fy = 232 + (k % 2 === 0 ? -1 : 1) * (42 + u * 75 + (k % 3) * 12);
        ctx.fillStyle = r.spalling ? "#ff4769" : "#fb923c";
        ctx.fillRect(fx, fy, 8 - u * 5, 4);
      }
    }

    // Crisp NASA Glenn callout badge
    ctx.fillStyle = "rgba(7,12,26,0.82)";
    ctx.beginPath(); ctx.roundRect(352, 204, 240, 56, 10); ctx.fill();
    ctx.strokeStyle = O.tbc ? "#fde047" : "#64748b"; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = "#f8fafc"; ctx.font = "bold 11.5px SF Mono, monospace"; ctx.textAlign = "center";
    ctx.fillText("NASA GLENN RE-ENTRY SHROUD", 472, 226);
    ctx.fillStyle = O.tbc ? "#fde047" : "#fb923c"; ctx.font = "bold 10px SF Mono, monospace";
    ctx.fillText(O.tbc ? `YSZ TBC + ${r.al.name}` : `UNCOATED ${r.al.name}`, 472, 246);
    ctx.restore();

    // Right Inset: 500x OXIDE SCALE MICROSTRUCTURE (Animated O2 atoms + Pegging + TBC!)
    const ix = 876, iy = 114, iw = 384, ih = 288;
    ctx.save();
    ctx.fillStyle = "rgba(8,13,30,0.95)"; ctx.strokeStyle = r.parabolic ? "#2ee8a5" : "#ff4769"; ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.roundRect(ix, iy, iw, ih, 16); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#ffd166"; ctx.font = "bold 10.5px SF Mono, monospace"; ctx.textAlign = "left";
    ctx.fillText(`500× OXIDE SCALE (${r.al.oxide} · PBR = ${r.al.pbr})`, ix + 14, iy + 22);

    // Hot oxidizing gas zone at top of inset
    const gasG = ctx.createLinearGradient(ix, iy + 32, ix, iy + 130);
    gasG.addColorStop(0, "rgba(255,112,64,0.34)"); gasG.addColorStop(1, "rgba(255,112,64,0.03)");
    ctx.fillStyle = gasG; ctx.fillRect(ix + 16, iy + 32, iw - 32, 110);
    ctx.fillStyle = "#fed7aa"; ctx.font = "bold 9px SF Mono, monospace";
    ctx.fillText(`HOT PLASMA GAS (${r.tempC} °C O₂)`, ix + 24, iy + 46);

    const subY = iy + 196;
    // Superalloy grain substrate
    const subG = ctx.createLinearGradient(ix, subY, ix, subY + 52);
    subG.addColorStop(0, "#64748b"); subG.addColorStop(1, "#334155");
    ctx.fillStyle = subG; ctx.fillRect(ix + 16, subY, iw - 32, 52);
    ctx.strokeStyle = "rgba(15,23,42,0.45)"; ctx.lineWidth = 1.2;
    for (let gx = ix + 56; gx < ix + iw - 30; gx += 58) {
      ctx.beginPath(); ctx.moveTo(gx, subY); ctx.lineTo(gx + 10, subY + 52); ctx.stroke();
    }
    ctx.fillStyle = "#f8fafc"; ctx.font = "bold 10px SF Mono, monospace";
    ctx.fillText(`ALLOY SUBSTRATE (${r.al.name})`, ix + 26, subY + 30);

    // Thermal Oxide Scale layer
    const oxH = Math.min(68, 22 + O.scaleUm * 0.55);
    const oxTop = subY - oxH;
    const oxG = ctx.createLinearGradient(ix, oxTop, ix, subY);
    if (r.parabolic) {
      oxG.addColorStop(0, "#34d399"); oxG.addColorStop(1, "#059669");
    } else if (r.porous) {
      oxG.addColorStop(0, "#94a3b8"); oxG.addColorStop(1, "#475569");
    } else {
      oxG.addColorStop(0, "#e879f9"); oxG.addColorStop(1, "#9333ea");
    }
    ctx.fillStyle = oxG; ctx.fillRect(ix + 16, oxTop, iw - 32, oxH);

    // YSZ Ceramic Thermal Barrier Coating columnar layer above the oxide!
    if (O.tbc) {
      const tbcH = 26;
      const tbcTop = oxTop - tbcH;
      ctx.fillStyle = "#fef3c7"; ctx.fillRect(ix + 16, tbcTop, iw - 32, tbcH);
      ctx.strokeStyle = "rgba(180,83,9,0.4)"; ctx.lineWidth = 1;
      for (let cx = ix + 28; cx < ix + iw - 20; cx += 14) {
        ctx.beginPath(); ctx.moveTo(cx, tbcTop); ctx.lineTo(cx, oxTop); ctx.stroke();
      }
      ctx.fillStyle = "#78350f"; ctx.font = "bold 8.5px SF Mono, monospace";
      ctx.fillText("YSZ CERAMIC TBC (−180 °C THERMAL DROP)", ix + 26, tbcTop + 16);
    }

    // Reactive Yttrium Oxide Pegs anchoring oxide into alloy grain boundaries!
    if (O.yttrium) {
      ctx.fillStyle = "#38d6ff";
      for (let px = ix + 56; px < ix + iw - 30; px += 58) {
        ctx.beginPath();
        ctx.moveTo(px - 6, subY); ctx.lineTo(px + 6, subY); ctx.lineTo(px + 2, subY + 18); ctx.closePath();
        ctx.fill();
      }
    }

    if (r.porous) {
      // Open vertical cracks + red O2 atoms streaming straight to bare metal!
      ctx.strokeStyle = "#070b18"; ctx.lineWidth = 4.5;
      for (let k = 0; k < 6; k++) {
        const cx = ix + 48 + k * 56;
        ctx.beginPath(); ctx.moveTo(cx, oxTop); ctx.lineTo(cx, subY); ctx.stroke();
        const oy = iy + 54 + ((t * 68 + k * 29) % (subY - iy - 54));
        ctx.fillStyle = "#ff4769";
        ctx.beginPath(); ctx.arc(cx, oy, 4, 0, Math.PI * 2); ctx.fill();
      }
    } else if (r.spalling) {
      // Buckling arches + flying detached purple/red oxide chips!
      for (let k = 0; k < 4; k++) {
        const lift = 14 + Math.abs(Math.sin(t * 3.8 + k * 1.4)) * 22;
        const rot = Math.sin(t * 3.8 + k) * 0.25;
        ctx.save();
        ctx.translate(ix + 64 + k * 82, oxTop - lift);
        ctx.rotate(rot);
        ctx.fillStyle = "#ff4769"; ctx.fillRect(-22, -6, 44, 11);
        ctx.restore();
      }
    } else {
      // Parabolic: O2 atoms bounce harmlessly off dense Al2O3/Cr2O3 barrier!
      for (let k = 0; k < 6; k++) {
        const cx = ix + 48 + k * 56;
        const bounceTop = O.tbc ? oxTop - 32 : oxTop - 8;
        const oy = bounceTop - 10 - Math.abs(Math.sin(t * 3.2 + k * 1.1)) * 34;
        ctx.fillStyle = "#38d6ff";
        ctx.beginPath(); ctx.arc(cx, oy, 3.8, 0, Math.PI * 2); ctx.fill();
      }
    }

    ctx.fillStyle = r.parabolic ? "#6ef7c7" : "#ff9eb0"; ctx.font = "bold 9.5px SF Mono, monospace";
    ctx.fillText(
      r.parabolic ? "✓ DENSE PARABOLIC BARRIER — O₂ DIFFUSION BLOCKED!" :
      r.porous    ? "⚠ POROUS SCALE (PBR < 1) — O₂ LEAKS TO METAL!" :
                    "⚠ BUCKLED SPALLING SCALE (PBR > 2) — FLAKES OFF!",
      ix + 16, iy + ih - 12
    );
    ctx.restore();
  }

  function renderScope() {
    const sw = sCv.width, sh = sCv.height;
    sctx.clearRect(0, 0, sw, sh); sctx.fillStyle = "#041214"; sctx.fillRect(0, 0, sw, sh);
    const pad = { l: 42, r: 14, t: 16, b: 22 }, pw = sw - pad.l - pad.r, ph = sh - pad.t - pad.b;
    const r = evaluate();
    if (O.scope === "kinetics") {
      // Linear (red) vs Parabolic x=sqrt(kp*t) (teal)
      sctx.strokeStyle = "#ff4769"; sctx.lineWidth = 2.2;
      sctx.beginPath(); sctx.moveTo(pad.l, pad.t + ph); sctx.lineTo(pad.l + pw, pad.t + 12); sctx.stroke();
      sctx.strokeStyle = "#2ee8a5"; sctx.lineWidth = 2.6;
      sctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const u = i / 40;
        const x = pad.l + u * pw, y = pad.t + ph - Math.sqrt(u) * (ph * 0.45);
        if (i === 0) sctx.moveTo(x, y); else sctx.lineTo(x, y);
      }
      sctx.stroke();
      sctx.fillStyle = "#ff9eb0"; sctx.font = "bold 9px SF Mono, monospace"; sctx.fillText("Linear (Porous / Spalling)", pad.l + 14, pad.t + 22);
      sctx.fillStyle = "#6ef7c7"; sctx.fillText("Parabolic x = √(k_p t)", pad.l + pw * 0.48, pad.t + ph * 0.50);
    } else {
      // PBR bar 0 -> 3 with green 1..2 sweet spot
      const px = p => pad.l + (p / 3.0) * pw;
      sctx.fillStyle = "rgba(46,232,165,0.22)"; sctx.fillRect(px(1.0), pad.t, px(2.0) - px(1.0), ph);
      sctx.fillStyle = "#ffd166"; sctx.beginPath(); sctx.arc(px(r.al.pbr), pad.t + ph / 2, 7, 0, Math.PI * 2); sctx.fill();
      sctx.fillStyle = "#6ef7c7"; sctx.font = "bold 9.5px SF Mono, monospace"; sctx.fillText("PROTECTIVE (1 < PBR < 2)", px(1.05), pad.t + 18);
    }
    sctx.strokeStyle = "#52b89a"; sctx.beginPath(); sctx.moveTo(pad.l, pad.t); sctx.lineTo(pad.l, pad.t + ph); sctx.lineTo(pad.l + pw, pad.t + ph); sctx.stroke();
  }

  function renderWave() {
    const ww = wCv.width, wh = wCv.height;
    wctx.clearRect(0, 0, ww, wh); wctx.fillStyle = "#080d1d"; wctx.fillRect(0, 0, ww, wh);
    for (let i = 0; i < 24; i++) { wctx.fillStyle = "#ffd166"; wctx.fillRect(8 + i * 10.6, wh / 2 - 1.5, 6, 3); }
  }

  let lastT = performance.now();
  function loop(now) {
    const rawDt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    fx.update(rawDt);
    const dt = fx.scaleDt(rawDt);
    if (O.started && !window.__CORR_MODAL_OPEN__) update(dt);
    renderScene(); fx.drawOverlay(ctx, W, H);
    renderScope(); renderWave();
    requestAnimationFrame(loop);
  }
  renderWorkBay();
  requestAnimationFrame(loop);
})();
