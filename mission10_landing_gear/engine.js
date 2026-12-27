// =============================================================================
// CORROSION OPS // MISSION 10: Jet Landing Gear — Urea/Cl- Hydrogen Embrittlement
// Ultra-High-Strength 300M vs AerMet 100, Cd vs LHE Zn-Ni, 190°C Bake-Out!
// =============================================================================

(function () {
  const cv = document.getElementById("lg-cv");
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
  bgImg.src = "../assets/landing_gear_bg.jpg";

  const STEELS = {
    s300m:  { name: "300M (1950 MPa)", kIc: 62, hSens: 0.48 },
    aermet: { name: "AerMet 100 (Co-Ni)", kIc: 115, hSens: 0.24 }
  };

  const COATS = {
    bare: { name: "Bare Steel",     eCouple: -0.45, hPlate: 0.2, hEnv: 2.8, rustRisk: true },
    cd:   { name: "Legacy Cadmium", eCouple: -0.82, hPlate: 2.6, hEnv: 1.9, rustRisk: false },
    znni: { name: "LHE Zn-Ni (14%)", eCouple: -0.68, hPlate: 0.7, hEnv: 0.65, rustRisk: false },
    ivd:  { name: "Al-IVD + Primer", eCouple: -0.74, hPlate: 0.3, hEnv: 0.95, rustRisk: false }
  };

  const L = {
    started: false,
    testing: false,
    ended: false,
    scope: "he",
    time: 0,
    landingIdx: 0,      // 0..5 carrier trap landings!
    dropTimer: 0,
    shockCompress: 0,

    steel: "s300m",
    coat: "cd",
    baked: false,       // 190°C 24-hr post-plating hydrogen relief bake!
    bakingProg: 0,      // Animated 190°C oven thermal ramp (0 -> 1)
    bakingActive: false,
    washdown: false,    // Fresh-water urea/Cl- rinse + barrier sealant!
    sprayProg: 0,       // Animated washdown spray jet (0 -> 1)
    spraying: false,

    trapSpoken: false,
    hAtoms: []
  };

  for (let i = 0; i < 36; i++) {
    L.hAtoms.push({ x: Math.random(), y: Math.random(), vx: 0.08 + Math.random() * 0.14 });
  }

  function evaluate() {
    const st = STEELS[L.steel];
    const ct = COATS[L.coat];
    const plateH = ct.hPlate * (L.baked ? 0.15 : 1.0);
    const envH = ct.hEnv * (L.washdown ? 0.35 : 1.0);
    const totalH = plateH + envH; // diffusible H in ppm!

    // K_IH degrades exponentially with diffusible hydrogen concentration C_H!
    const kIH = Math.max(12, st.kIc * Math.exp(-st.hSens * totalH));
    const impactK = 34.0; // Peak carrier arrested touchdown K_I (MPa√m)
    const safe = (kIH > impactK) && !ct.rustRisk;
    return { st, ct, plateH, envH, totalH, kIH, impactK, safe };
  }

  function say(html, clipId = null) {
    document.getElementById("comms-msg").innerHTML = html;
    const isMentor = clipId && CorrAudio.isMentorClip(clipId);
    const bay = document.getElementById("comms-bay");
    bay.classList.toggle("mentor-active", Boolean(isMentor));
    document.getElementById("comms-speaker").textContent = isMentor ? "ANTHONY // LEAD ENGINEER" : "CORR-COMP // NAVAL AERO";
    document.getElementById("comms-state").textContent = isMentor ? "MENTOR INTERCOM" : "LAB VOICE";
    document.getElementById("comms-state").style.color = isMentor ? "var(--gold)" : "var(--teal)";
    if (clipId) CorrAudio.speak(clipId);
  }

  window.beginMission = function () {
    CorrAudio.sfxWake();
    L.started = true;
    document.getElementById("ov-start").classList.add("hidden");
    document.getElementById("step-1").className = "st-chip done";
    document.getElementById("step-2").className = "st-chip active";
    renderWorkBay();
    say(`<b>Flight-Line Forensics Live!</b> Legacy Cadmium plating + skipped bake-out + urea/chloride splash has loaded <b>4.5 ppm diffusible hydrogen</b> into the 300M strut! Cut C<sub>H</sub> so <b>K<sub>IH</sub> exceeds 34 MPa√m</b> before carrier touchdown!`, "m10_intro");
  };

  window.setScope = function (m) {
    L.scope = m; CorrAudio.sfxView();
    document.getElementById("st-he").classList.toggle("active", m === "he");
    document.getElementById("st-galv").classList.toggle("active", m === "galv");
  };

  window.setSteel = function (s) { L.steel = s; CorrAudio.sfxInstall(); renderWorkBay(); };
  window.setCoat = function (c) { L.coat = c; CorrAudio.sfxInstall(); renderWorkBay(); };
  window.toggleOpt = function (p) {
    if (p === "baked" && !L.baked) {
      L.bakingActive = true; L.bakingProg = 0.01; CorrAudio.sfxScan();
      say(`<b>190 °C × 24-hr Hydrogen Relief Oven Engaged!</b> Watch the thermal ramp bake diffusible atomic H out of the steel lattice!`);
      renderWorkBay(); return;
    }
    if (p === "washdown" && !L.washdown) {
      L.spraying = true; L.sprayProg = 0.01; CorrAudio.sfxInstall();
      say(`<b>Flight-Deck Fresh-Water Washdown &amp; Sealer Active!</b> Flushing urea + chloride splash from the scratch site!`);
      renderWorkBay(); return;
    }
    L[p] = !L[p];
    if (p === "baked" && !L.baked) { L.bakingActive = false; L.bakingProg = 0; }
    if (p === "washdown" && !L.washdown) { L.spraying = false; L.sprayProg = 0; }
    CorrAudio.sfxInstall(); renderWorkBay();
  };

  // Allow clicking directly on the yellow urea/Cl- puddle on the deck to trigger washdown!
  cv.addEventListener("mousedown", e => {
    if (!L.started || L.washdown || L.spraying) return;
    const rect = cv.getBoundingClientRect();
    const mx = (e.clientX - rect.left) * (W / rect.width);
    const my = (e.clientY - rect.top) * (H / rect.height);
    if (mx > 330 && mx < 690 && my > 280 && my < 430) toggleOpt("washdown");
  });

  window.runLandings = function () {
    L.testing = true; L.ended = false; L.landingIdx = 0; L.dropTimer = 0;
    document.getElementById("step-2").className = "st-chip done";
    document.getElementById("step-3").className = "st-chip active";
    CorrAudio.sfxDiveStart();
    say(`<b>CARRIER ARRESTED TOUCHDOWN SEQUENCE!</b> Running 5 slam-landings at K<sub>I</sub> = 34 MPa√m—hold onto your strut!`);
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
        <span>HYDROGEN EMBRITTLEMENT MITIGATION // BEAT K<sub>I</sub> = 34 MPa√m</span>
        <span style="font-family:var(--mono);font-size:10px;color:var(--cyan);">GOAL: K<sub>IH</sub> &gt; 34 MPa√m</span>
      </div>
      <div class="ctrl-grid">
        <div class="ctrl-card">
          <div class="ctrl-top">Strut Steel Alloy <span>${STEELS[L.steel].name}</span></div>
          <div class="btn-row">
            <button class="tactile-btn ${L.steel==='s300m'?'on':''}" style="flex:1;" onclick="setSteel('s300m')">300M (1950 MPa)</button>
            <button class="tactile-btn ${L.steel==='aermet'?'good':''}" style="flex:1;" onclick="setSteel('aermet')">AerMet 100 (Co-Ni)</button>
          </div>
        </div>
        <div class="ctrl-card warm">
          <div class="ctrl-top">Sacrificial Coating <span>${COATS[L.coat].name}</span></div>
          <div class="btn-row">
            <button class="tactile-btn ${L.coat==='bare'?'trap':''}" style="flex:1;" onclick="setCoat('bare')">Bare</button>
            <button class="tactile-btn ${L.coat==='cd'?'on':''}" style="flex:1;" onclick="setCoat('cd')">Cadmium</button>
            <button class="tactile-btn ${L.coat==='znni'?'good':''}" style="flex:1;" onclick="setCoat('znni')">LHE Zn-Ni</button>
            <button class="tactile-btn ${L.coat==='ivd'?'on':''}" style="flex:1;" onclick="setCoat('ivd')">Al-IVD</button>
          </div>
        </div>
        <div class="ctrl-card">
          <div class="ctrl-top">Post-Plating Bake-Out <span>${L.baked ? "BAKED (−85% H)" : L.bakingActive ? `BAKING ${Math.round(25 + L.bakingProg * 165)}°C...` : "SKIPPED!"}</span></div>
          <button class="tactile-btn ${L.baked?'good':L.bakingActive?'on':''}" onclick="toggleOpt('baked')">
            ${L.baked ? "✓ 190 °C × 24 HR H-RELIEF BAKE COMPLETE" : L.bakingActive ? `🔥 OVEN RAMP: ${Math.round(L.bakingProg * 24)} / 24 HR...` : "RUN 190 °C 24-HR HYDROGEN BAKE-OUT"}
          </button>
        </div>
        <div class="ctrl-card warm">
          <div class="ctrl-top">Flight-Line Urea / Cl⁻ Protocol <span>${L.washdown ? "SEALED + RINSED" : L.spraying ? "SPRAYING..." : "CLICK PUDDLE OR RINSE"}</span></div>
          <button class="tactile-btn ${L.washdown?'on':L.spraying?'good':''}" onclick="toggleOpt('washdown')">
            ${L.washdown ? "✓ WASH-DOWN + TRIVALENT SEALER ACTIVE" : L.spraying ? "💧 FLUSHING UREA + Cl⁻ SPLASH..." : "SPRAY WASH-DOWN &amp; SEALER (−65% ENV H)"}
          </button>
        </div>
      </div>
      <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:center;">
        <span style="font-family:var(--mono);font-size:10px;color:var(--gold);">Watch atomic H (violet dots) leave the steel grain boundaries!</span>
        <button class="cta-glow cyan" onclick="runLandings()">TEST 5 CARRIER TRAP LANDINGS ▶</button>
      </div>
    `;
  }

  function finish(won) {
    L.testing = false; L.ended = true;
    const r = evaluate();
    const score = won ? Math.round(900 + (r.kIH - r.impactK) * 8) : 0;
    if (window.CorrCurriculum) CorrCurriculum.recordCompletion("m10", score, 0, won);
    const ov = document.getElementById("ov-end");
    ov.classList.remove("hidden");
    if (won) {
      CorrAudio.sfxDone();
      CorrAudio.speak("m10_win");
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--teal);letter-spacing:0.12em;">MISSION 10 CERTIFIED // CARRIER FLIGHT LINE CLEARED</div>
        <h2>ALL 5 TRAPS <span>SURVIVED!</span></h2>
        <p>Your <b>${r.st.name}</b> strut with <b>${r.ct.name}</b> held diffusible hydrogen down to <b>${r.totalH.toFixed(2)} ppm</b>, raising <b>K<sub>IH</sub> to ${r.kIH.toFixed(1)} MPa√m</b>—crushing all 5 carrier touchdowns (Score: <b>${score}</b>)!</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:10px;">
          <button class="cta-glow" onclick="location.reload()">↻ REPLAY MISSION 10</button>
          <button class="cta-glow cyan" onclick="window.location.href='../hq.html'">◀ RETURN TO HQ MAP</button>
        </div>
      `;
    } else {
      CorrAudio.sfxCritical();
      if (!L.trapSpoken) {
        L.trapSpoken = true;
        CorrAudio.speak("m10_he_trap");
      }
      if (window.CorrCurriculum) CorrCurriculum.recordMisconception("landing_gear_he", "m10", `C_H=${r.totalH.toFixed(1)} K_IH=${r.kIH.toFixed(1)}`);
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--danger);letter-spacing:0.12em;">STRUT FRACTURE ON TOUCHDOWN // HYDROGEN EMBRITTLEMENT</div>
        <h2>BRITTLE <span style="color:var(--danger)">SNAP!</span></h2>
        <p>${r.ct.rustRisk ? "Bare steel pitted deeply in urea + chloride splash!" : `Diffusible hydrogen (${r.totalH.toFixed(2)} ppm) slashed K<sub>IH</sub> to ${r.kIH.toFixed(1)} MPa√m—below the 34 MPa√m touchdown load!`} Switch to <b>LHE Zn-Ni</b>, run the <b>190 °C Bake-Out</b>, and add washdown sealing (or upgrade to <b>AerMet 100</b>)!</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:10px;">
          <button class="cta-glow" onclick="location.reload()">↻ RE-ENGINEER &amp; RE-TEST</button>
          <button class="cta-glow cyan" onclick="window.location.href='../hq.html'">◀ RETURN TO HQ MAP</button>
        </div>
      `;
    }
  }

  function update(dt) {
    L.time += dt;
    const r = evaluate();

    if (L.testing && !L.ended) {
      L.dropTimer += dt;
      if (L.dropTimer >= 1.15) {
        L.dropTimer = 0;
        L.landingIdx += 1;
        L.shockCompress = 1.0;
        if (!r.safe && L.landingIdx >= 2) {
          L.testing = false;
          fx.trigger("strut_snap", 640, 260, () => finish(false), 2.1);
          return;
        } else {
          CorrAudio.sfxLockChime();
          if (L.landingIdx >= 5) finish(true);
        }
      }
    }
    L.shockCompress *= Math.pow(0.06, dt);

    document.getElementById("hud-h").textContent = `${r.totalH.toFixed(2)} ppm`;
    document.getElementById("hud-h").style.color = r.totalH < 1.2 ? "var(--teal)" : "var(--coral)";
    document.getElementById("hud-kih").textContent = `${r.kIH.toFixed(0)} MPa√m`;
    document.getElementById("hud-kih").style.color = r.safe ? "var(--teal)" : "var(--danger)";

    if (L.bakingActive && !L.baked) {
      L.bakingProg = Math.min(1, L.bakingProg + dt * 0.48);
      if (L.bakingProg >= 1) {
        L.bakingActive = false; L.baked = true;
        CorrAudio.sfxLockChime();
        say(`<b>190 °C Bake-Out Complete!</b> Diffusible plating hydrogen dropped by 85% — check the K<sub>IH</sub> scope!`);
        renderWorkBay();
      }
    }
    if (L.spraying && !L.washdown) {
      L.sprayProg = Math.min(1, L.sprayProg + dt * 0.72);
      if (L.sprayProg >= 1) {
        L.spraying = false; L.washdown = true;
        CorrAudio.sfxLockChime();
        renderWorkBay();
      }
    }

    document.getElementById("dh-stat").textContent = L.testing ? `CARRIER TRAP LANDING #${L.landingIdx} / 5!` : L.bakingActive ? `BAKE-OUT OVEN: ${Math.round(25 + L.bakingProg * 165)} °C` : "CARRIER FLIGHT LINE // STRUT INSPECTION";
    document.getElementById("dh-k").innerHTML = `Impact K<sub>I</sub>: 34.0 vs K<sub>IH</sub>: ${r.kIH.toFixed(1)} MPa√m`;
    document.getElementById("dh-res").textContent = r.safe ? "✓ SAFE MARGIN FOR CARRIER ARREST!" : "⚠ EMBRITTLEMENT FAILURE RISK ON LANDING";

    document.getElementById("led-urea").style.background = L.washdown ? "#2ee8a5" : "#ffaa33";
    document.getElementById("led-h").style.background = r.totalH < 1.2 ? "#2ee8a5" : "#ff4769";
    document.getElementById("led-drop").style.background = r.safe ? "#2ee8a5" : "#ff7058";

    document.getElementById("tl-h").textContent = `${r.totalH.toFixed(2)} ppm`;
    document.getElementById("tl-k").textContent = `${r.kIH.toFixed(1)} MPa√m`;
    document.getElementById("tl-v").textContent = r.safe ? "PASS (>34)" : "SNAP (<34)";
    document.getElementById("tl-v").style.color = r.safe ? "var(--teal)" : "var(--danger)";

    L.hAtoms.forEach(h => {
      h.x += h.vx * dt * (0.4 + r.totalH * 0.35);
      if (h.x > 1) { h.x = 0; h.y = Math.random(); }
    });
  }

  function renderScene() {
    const r = evaluate();
    const t = L.time;
    const shakeY = L.shockCompress * 9 * Math.sin(t * 45);
    const comp = L.shockCompress * 36;
    ctx.clearRect(0, 0, W, H);

    // 2D Naval Carrier Flight Deck + Main Landing Gear Strut Cutaway (Zero AI Plastic!)
    const skyG = ctx.createLinearGradient(0, 0, 0, H);
    skyG.addColorStop(0, "#08142a"); skyG.addColorStop(0.58, "#162d50"); skyG.addColorStop(0.74, "#1e293b"); skyG.addColorStop(1, "#0f172a");
    ctx.fillStyle = skyG; ctx.fillRect(0, 0, W, H);

    // Distant ocean horizon + carrier island silhouette
    ctx.fillStyle = "#0b2239"; ctx.fillRect(0, 225, W, 115);
    ctx.fillStyle = "#1a2538";
    ctx.fillRect(72, 130, 88, 175); ctx.fillRect(98, 92, 34, 42);
    ctx.strokeStyle = "#38d6ff"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(115, 92); ctx.lineTo(115, 62); ctx.stroke();

    // Non-skid carrier flight deck + yellow foul line + arresting cable
    ctx.fillStyle = "#262d38"; ctx.fillRect(0, 336, W, H - 336);
    ctx.strokeStyle = "#eab308"; ctx.lineWidth = 4; ctx.setLineDash([28, 16]);
    ctx.beginPath(); ctx.moveTo(0, 370); ctx.lineTo(920, 370); ctx.stroke();
    ctx.setLineDash([]);
    // Arresting cable taut across deck
    ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(0, 412); ctx.lineTo(920, 412); ctx.stroke();

    // Glowing Yellow Urea + Marine Cl- Flight-Line Puddle around wheel base (clickable!)
    const puddleAlpha = L.washdown ? 0 : L.spraying ? (1 - L.sprayProg) * 0.65 : 0.62;
    if (puddleAlpha > 0.02) {
      const pudG = ctx.createRadialGradient(515, 386, 12, 515, 386, 145);
      pudG.addColorStop(0, `rgba(250,204,21,${puddleAlpha})`);
      pudG.addColorStop(0.6, `rgba(234,179,8,${puddleAlpha * 0.55})`);
      pudG.addColorStop(1, "rgba(234,179,8,0)");
      ctx.fillStyle = pudG;
      ctx.beginPath(); ctx.ellipse(515, 386, 150, 34, 0, 0, Math.PI * 2); ctx.fill();
      if (!L.spraying) {
        ctx.fillStyle = "#fef08a"; ctx.font = "bold 9.5px SF Mono, monospace"; ctx.textAlign = "center";
        ctx.fillText("⚠ UREA + Cl⁻ SPLASH PUDDLE (CLICK TO WASH DOWN)", 515, 434);
      }
    }

    // Animated Pressurized Fresh-Water Rinse Jet when spraying!
    if (L.spraying) {
      for (let i = 0; i < 16; i++) {
        const u = ((t * 4.5 + i * 0.09) % 1);
        const sx = 240 + u * 285;
        const sy = 250 + u * 136 + Math.sin(i * 2) * 8;
        ctx.fillStyle = "#38d6ff";
        ctx.beginPath(); ctx.arc(sx, sy, 4.2, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Sculpted Naval Fighter Fuselage Belly & Animated Oleo-Pneumatic Landing Gear Strut
    ctx.save();
    ctx.translate(0, shakeY);
    // Fuselage wing-root housing
    const fusG = ctx.createLinearGradient(0, 56, 0, 145);
    fusG.addColorStop(0, "#64748b"); fusG.addColorStop(1, "#334155");
    ctx.fillStyle = fusG; ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(350, 62 + comp * 0.6, 330, 64, 18); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#e2e8f0"; ctx.font = "bold 10.5px SF Mono, monospace"; ctx.textAlign = "center";
    ctx.fillText(`FONTANA LAB // ${r.st.name} MAIN STRUT`, 515, 98 + comp * 0.6);

    // 190°C Bake-Out Thermal Oven Halo when baking!
    if (L.bakingActive) {
      const ovG = ctx.createRadialGradient(515, 230, 25, 515, 230, 145);
      ovG.addColorStop(0, "rgba(255,112,56,0.55)"); ovG.addColorStop(1, "rgba(255,112,56,0)");
      ctx.fillStyle = ovG; ctx.beginPath(); ctx.arc(515, 230, 145, 0, Math.PI * 2); ctx.fill();
    }

    // Upper Outer Cylinder (plated with selected coating!)
    const coatCol = L.coat === "bare" ? "#64748b" : L.coat === "znni" ? "#38d6ff" : L.coat === "ivd" ? "#a5b4fc" : "#e2e8f0";
    ctx.fillStyle = coatCol; ctx.strokeStyle = "#0f172a"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(486, 124 + comp * 0.6, 58, 122, 6); ctx.fill(); ctx.stroke();

    // Diagonal hydraulic drag brace & torque scissors link
    ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 10; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(486, 175 + comp * 0.6); ctx.lineTo(392, 124 + comp * 0.6); ctx.stroke();
    ctx.lineWidth = 7; ctx.strokeStyle = "#cbd5e1";
    ctx.beginPath(); ctx.moveTo(544, 218 + comp * 0.6); ctx.lineTo(584, 254 + comp * 0.4); ctx.lineTo(536, 294); ctx.stroke();

    // Lower Chrome Oleo Piston
    ctx.fillStyle = "#f1f5f9"; ctx.strokeStyle = "#334155"; ctx.lineWidth = 2;
    ctx.fillRect(498, 242 + comp * 0.4, 34, 94 - comp * 0.4);
    ctx.strokeRect(498, 242 + comp * 0.4, 34, 94 - comp * 0.4);

    // Plating Scratch Hotspot on the Main Strut Cylinder!
    ctx.strokeStyle = r.safe ? "#2ee8a5" : "#ff4769"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(500, 212 + comp * 0.6); ctx.lineTo(534, 224 + comp * 0.6); ctx.stroke();
    ctx.beginPath(); ctx.arc(517, 218 + comp * 0.6, 18 + Math.sin(t * 5) * 3, 0, Math.PI * 2); ctx.stroke();

    // Heavy Carrier Rubber Tire + Magnesium Hub
    ctx.fillStyle = "#111827"; ctx.strokeStyle = "#374151"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(515, 342, 46, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#94a3b8"; ctx.beginPath(); ctx.arc(515, 342, 20, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#1e293b"; ctx.beginPath(); ctx.arc(515, 342, 8, 0, Math.PI * 2); ctx.fill();

    // Touchdown Impact Sparks during Carrier Trap Landings!
    if (L.shockCompress > 0.15) {
      for (let k = 0; k < 12; k++) {
        ctx.strokeStyle = "#fde047"; ctx.lineWidth = 2;
        const sx = 515 + (k - 6) * 18;
        ctx.beginPath(); ctx.moveTo(sx, 386); ctx.lineTo(sx + (k - 6) * 8, 368 - Math.random() * 24); ctx.stroke();
      }
    }
    ctx.restore();

    // Dashed leader line from Plating Scratch -> Atomic Hydrogen Microscope Inset!
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
    ctx.beginPath(); ctx.moveTo(536, 218); ctx.lineTo(945, 250); ctx.stroke();
    ctx.setLineDash([]);

    // LIVE ATOMIC HYDROGEN DIFFUSION INSET (bottom-right)
    const ix = 945, iy = 200, iw = 305, ih = 235;
    ctx.save();
    ctx.fillStyle = "rgba(7, 13, 32, 0.92)";
    ctx.strokeStyle = r.safe ? "#2ee8a5" : "#ff4769";
    ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(ix, iy, iw, ih, 16); ctx.fill(); ctx.stroke();

    ctx.fillStyle = "#ffd166"; ctx.font = "bold 9.5px SF Mono, monospace"; ctx.textAlign = "center";
    ctx.fillText("SCRATCH → ATOMIC H DIFFUSION INTO STEEL", ix + iw / 2, iy + 18);

    // Left electrolyte urea+Cl- band -> Plating layer -> Steel lattice
    ctx.fillStyle = L.washdown ? "rgba(56,214,255,0.22)" : "rgba(255, 200, 60, 0.32)";
    ctx.fillRect(ix + 12, iy + 28, 68, 178);
    ctx.fillStyle = "#fff"; ctx.font = "bold 9px SF Mono, monospace";
    ctx.fillText(L.washdown ? "RINSED" : "UREA+Cl⁻", ix + 46, iy + 120);

    // Plating bar with scratch gap in center
    ctx.fillStyle = L.coat === "bare" ? "#475569" : L.coat === "znni" ? "#38d6ff" : "#cbd5e1";
    ctx.fillRect(ix + 82, iy + 28, 22, 68);
    ctx.fillRect(ix + 82, iy + 138, 22, 68);
    ctx.fillStyle = "#ffaa33"; ctx.fillText("SCRATCH", ix + 93, iy + 119);

    // Steel lattice + diffusing violet H atoms!
    ctx.fillStyle = "rgba(120, 155, 205, 0.16)";
    ctx.fillRect(ix + 106, iy + 28, 185, 178);
    const activeCount = Math.min(L.hAtoms.length, Math.round(r.totalH * 7));
    for (let i = 0; i < activeCount; i++) {
      const h = L.hAtoms[i];
      ctx.fillStyle = "#c78aff";
      ctx.beginPath();
      ctx.arc(ix + 112 + h.x * 172, iy + 36 + h.y * 160, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = r.safe ? "#2ee8a5" : "#ff4769"; ctx.font = "bold 10px SF Mono, monospace";
    ctx.fillText(`C_H = ${r.totalH.toFixed(2)} ppm  |  K_IH = ${r.kIH.toFixed(0)} MPa√m`, ix + iw / 2, iy + ih - 10);
    ctx.restore();
  }

  function renderScope() {
    const sw = sCv.width, sh = sCv.height;
    sctx.clearRect(0, 0, sw, sh);
    sctx.fillStyle = "#041118"; sctx.fillRect(0, 0, sw, sh);
    const pad = { l: 44, r: 16, t: 14, b: 26 };
    const pw = sw - pad.l - pad.r, ph = sh - pad.t - pad.b;
    const r = evaluate();

    if (L.scope === "he") {
      // Exponential K_IH vs Diffusible Hydrogen C_H (0..6 ppm)
      const px = h => pad.l + (Math.min(6, h) / 6) * pw;
      const py = k => pad.t + ((120 - k) / 120) * ph;

      // Danger zone below Impact K_I = 34 MPa√m
      sctx.fillStyle = "rgba(255, 71, 105, 0.2)";
      sctx.fillRect(pad.l, py(34), pw, pad.t + ph - py(34));
      sctx.strokeStyle = "#ff4769"; sctx.setLineDash([5, 4]);
      sctx.beginPath(); sctx.moveTo(pad.l, py(34)); sctx.lineTo(pad.l + pw, py(34)); sctx.stroke();
      sctx.setLineDash([]);

      // Curve for selected steel
      sctx.strokeStyle = "#38d6ff"; sctx.lineWidth = 2.6;
      sctx.beginPath();
      for (let h = 0; h <= 6; h += 0.15) {
        const k = Math.max(12, r.st.kIc * Math.exp(-r.st.hSens * h));
        if (h === 0) sctx.moveTo(px(h), py(k)); else sctx.lineTo(px(h), py(k));
      }
      sctx.stroke();

      // Current operating point
      sctx.fillStyle = r.safe ? "#2ee8a5" : "#ff4769";
      sctx.beginPath(); sctx.arc(px(r.totalH), py(r.kIH), 6.5, 0, Math.PI * 2); sctx.fill();
      sctx.strokeStyle = "#fff"; sctx.lineWidth = 2; sctx.stroke();

      sctx.strokeStyle = "#2b695e"; sctx.strokeRect(pad.l, pad.t, pw, ph);
      sctx.fillStyle = "#ff9eb0"; sctx.font = "bold 9px SF Mono, monospace"; sctx.textAlign = "right";
      sctx.fillText("CARRIER IMPACT K_I = 34 MPa√m", pad.l + pw - 6, py(34) - 4);
      sctx.fillStyle = "#96e6d3"; sctx.textAlign = "center";
      sctx.fillText("Diffusible Hydrogen C_H (ppm) — Stay ABOVE Red Line!", pad.l + pw / 2, sh - 7);
    } else {
      sctx.fillStyle = "#38d6ff"; sctx.font = "bold 10px SF Mono, monospace"; sctx.textAlign = "left";
      sctx.fillText("SCRATCH GALVANIC POLARIZATION (COATING → STEEL)", pad.l, pad.t + 16);
      sctx.fillStyle = "#dbeafe";
      sctx.fillText(`• Coupled Scratch Potential: ${r.ct.eCouple.toFixed(2)} V SCE`, pad.l, pad.t + 46);
      sctx.fillText(`• Plating H Residual: ${r.plateH.toFixed(2)} ppm (${L.baked ? "Baked" : "UNBAKED!"})`, pad.l, pad.t + 72);
      sctx.fillText(`• Urea/Cl⁻ Service H: ${r.envH.toFixed(2)} ppm`, pad.l, pad.t + 98);
      sctx.fillStyle = r.safe ? "#2ee8a5" : "#ffaa33";
      sctx.fillText("LHE Zn-Ni (-0.68 V) protects steel WITHOUT heavy H₂ charging!", pad.l, pad.t + 128);
    }
  }

  function renderWaveform() {
    const ww = wCv.width, wh = wCv.height;
    wctx.clearRect(0, 0, ww, wh); wctx.fillStyle = "#050d1e"; wctx.fillRect(0, 0, ww, wh);
    const amp = CorrAudio.getSpeakingAmp(), isMentor = CorrAudio.getSpeaker() === "mentor";
    const bars = 28, bw = (ww - 16) / bars;
    for (let i = 0; i < bars; i++) {
      const env = Math.sin((i / (bars - 1)) * Math.PI);
      const h = 2.5 + Math.sin(L.time * 3 + i * 0.5) * 1.8 + amp * env * (12 + Math.abs(Math.sin(L.time * 18 + i)) * 18);
      wctx.fillStyle = amp > 0.08 ? (isMentor ? "#ffaa33" : "#38d6ff") : "#2ee8a5";
      wctx.fillRect(8 + i * bw, (wh - h) / 2, bw - 2.5, h);
    }
  }

  renderWorkBay();
  let last = performance.now();
  function loop(now) {
    const rawDt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!fx.update(rawDt)) update(rawDt);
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
