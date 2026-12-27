// =============================================================================
// CORROSION OPS // MISSION 01: Coastal Suspension Bridge
// McCafferty Ch. 1–3: Half-Reactions, Faraday Mass Loss, Coupled Fe/Al Pourbaix
// =============================================================================

(function () {
  const bCv = document.getElementById("bridge-cv");
  const bctx = bCv.getContext("2d");
  const sCv = document.getElementById("scope-cv");
  const sctx = sCv.getContext("2d");
  const wCv = document.getElementById("wave-cv");
  const wctx = wCv.getContext("2d");

  const W = bCv.width, H = bCv.height;
  const fx = CorrFX.create();
  window.toggleTime = () => fx.toggleTime("btn-time");
  window.addEventListener("keydown", e => {
    if (window.__CORR_MODAL_OPEN__ || (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))) return;
    if (e.key.toLowerCase() === "t") fx.toggleTime("btn-time");
  });

  const bgImg = new Image();
  let bgReady = false;
  bgImg.onload = () => { bgReady = true; };
  bgImg.src = "../assets/coastal_bridge_bg.jpg";

  // Faraday constants for Carbon Steel (Fe -> Fe2+ + 2e-)
  const EW_FE = 55.845 / 2;   // 27.92 g/eq
  const RHO_FE = 7.87;        // g/cm³
  const K_MMYR = 3.27e-3;     // CR (mm/yr) = K * i (µA/cm²) * EW / rho
  const PIER_AREA_M2 = 42;    // submerged steel piling area (m²)

  const S = {
    started: false,
    stage: 1,            // 1=Reactions, 2=Pourbaix Engineering, 3=Tidal Storm
    scope: "pourbaix",   // "pourbaix" | "faraday"
    time: 0,

    // Stage 1 picks
    anode: null,
    cathode: null,
    diagDone: false,

    // Stage 2 & 3 interactive levers
    pH: 7.4,             // Local seawater pH (3.0 .. 12.0)
    potV: -0.35,         // Rectifier / piling potential (V vs SHE: -1.30 .. +0.30)
    alIsolated: false,   // Dielectric sleeve isolates Al conduit from alkaline/CP shift
    splashCoat: false,   // Epoxy barrier reduces O2 flux by 55%

    // Storm surge dynamic drift
    stormActive: false,
    stormEnded: false,
    stormTime: 0,
    stormDur: 30,
    stormPhDrift: 0,
    stormPotDrift: 0,

    // Structural HP
    feHP: 100,
    alHP: 100,

    // Cooldowns so mentor voice hints don't spam
    lastTrapSpoken: "",
    trapCooldown: 0,

    // Particles
    rust: [],
    alFlocs: [],
    h2Bubbles: [],
    electrons: []
  };

  for (let i = 0; i < 24; i++) {
    S.electrons.push({ t: Math.random() });
  }

  // ===========================================================================
  // COUPLED FE + AMPHOTERIC AL POURBAIX + FARADAY PHYSICS ENGINE
  // ===========================================================================
  function evaluateElectrochem() {
    const effPH = Math.max(2.5, Math.min(12.5, S.pH + S.stormPhDrift));
    const effE  = Math.max(-1.40, Math.min(0.45, S.potV + S.stormPotDrift));

    // Water H2 evolution line: E_H2 = 0.00 - 0.059 * pH
    const eH2Line = -0.059 * effPH;
    const h2Overprot = effE < (eH2Line - 0.42); // significant cathodic H2 blistering/embrittlement

    // Iron (Fe) Pourbaix simplified boundaries (25 C, [Fe2+] = 1e-6 M):
    // Immunity below E_imm ≈ -0.62 V SHE (tilted slightly above pH 9)
    const eFeImm = effPH < 9.2 ? -0.62 : -0.62 - 0.059 * (effPH - 9.2);
    // Passive Fe2O3/Fe3O4 region: pH >= 8.6 and E > eFeImm (and below alkaline FeO2- > 12.5)
    let feState = "corroding";
    let iCorr_uA = 92; // µA/cm² active aerated seawater baseline
    if (S.splashCoat) iCorr_uA *= 0.45;
    if (S.stormActive) iCorr_uA *= 1.45;

    if (effE <= eFeImm) {
      feState = h2Overprot ? "h2_risk" : "immune";
      iCorr_uA = h2Overprot ? 8 : 1.5;
    } else if (effPH >= 8.6 && effPH <= 12.2) {
      feState = "passive";
      iCorr_uA = 3.2;
    } else {
      // Active corrosion: worse in acid & higher anodic potential
      const acidBoost = effPH < 5.0 ? (5.0 - effPH) * 45 : 0;
      const anodicBoost = Math.max(0, (effE - (-0.45)) * 180);
      iCorr_uA = Math.min(420, iCorr_uA + acidBoost + anodicBoost);
    }

    // Faraday's Law: CR (mm/yr) = 0.00327 * i (µA/cm²) * EW / rho
    const crMmYr = (K_MMYR * iCorr_uA * EW_FE) / RHO_FE;
    const crMpy  = crMmYr * 39.37;
    // Mass loss (kg/yr) = CR (m/yr) * Area (m²) * density (kg/m³)
    const massKgYr = (crMmYr / 1000) * PIER_AREA_M2 * (RHO_FE * 1000);

    // Amphoteric Aluminum (Al) Pourbaix region:
    // Passive Al2O3 window: pH 4.2 to 8.5!
    // Acidic dissolution (Al3+): pH < 4.2
    // Alkaline dissolution (AlO2-): pH > 8.5 (amphoteric!)
    let alState = "passive";
    let alRate = 0.02;
    if (!S.alIsolated) {
      if (effPH > 8.5) {
        alState = "alkaline_attack";
        alRate = 0.9 + (effPH - 8.5) * 1.4;
      } else if (effPH < 4.2) {
        alState = "acid_attack";
        alRate = 0.8 + (4.2 - effPH) * 1.3;
      } else if (h2Overprot) {
        // Strong cathodic H2 raises local interfacial pH -> alkaline Al attack!
        alState = "cathodic_alkali";
        alRate = 1.25;
      }
    } else {
      // Isolated from rectifier/pH dosing, still sensitive to extreme ambient pH > 10.2
      if (effPH > 10.2) { alState = "alkaline_attack"; alRate = 0.55; }
    }

    const feOk = (feState === "immune" || feState === "passive");
    const alOk = (alState === "passive");
    const bothSafe = feOk && alOk && !h2Overprot;

    return {
      effPH, effE, eH2Line, eFeImm,
      feState, iCorr_uA, crMmYr, crMpy, massKgYr,
      alState, alRate, h2Overprot, feOk, alOk, bothSafe
    };
  }

  // ===========================================================================
  // DUAL-VOICE COMMS (CORR-COMP af_alloy + ANTHONY MENTOR)
  // ===========================================================================
  function say(htmlMsg, clipId = null) {
    document.getElementById("comms-msg").innerHTML = htmlMsg;
    const isMentor = clipId && CorrAudio.isMentorClip(clipId);
    const bay = document.getElementById("comms-bay");
    const spk = document.getElementById("comms-speaker");
    const st  = document.getElementById("comms-state");
    bay.classList.toggle("mentor-active", Boolean(isMentor));
    spk.textContent = isMentor ? "ANTHONY // LEAD ENGINEER" : "CORR-COMP // LAB COMPUTER";
    st.textContent  = isMentor ? "MENTOR INTERCOM" : "af_alloy";
    st.style.color  = isMentor ? "var(--gold)" : "var(--teal)";
    if (clipId) CorrAudio.speak(clipId);
  }

  window.beginMission = function () {
    CorrAudio.sfxLCARS(true);
    S.started = true;
    document.getElementById("ov-start").classList.add("hidden");
    renderWorkBay();
    say(
      `<b>Stage 1 — Half-Reaction Diagnosis:</b> Submerged carbon steel pilings are corroding in aerated pH 7.4 seawater. Select the correct <b>anodic</b> and <b>cathodic</b> reactions to unlock the Pourbaix &amp; ICCP console.`,
      "m01_intro"
    );
  };

  window.setScope = function (m) {
    S.scope = m;
    CorrAudio.sfxView();
    document.getElementById("st-pourbaix").classList.toggle("active", m === "pourbaix");
    document.getElementById("st-faraday").classList.toggle("active", m === "faraday");
  };

  window.toggleAudio = function () {
    const n = !CorrAudio.isEnabled();
    if (!n) CorrAudio.sfxClosePanel();
    CorrAudio.setEnabled(n);
    if (n) CorrAudio.sfxWake();
    const b = document.getElementById("btn-audio");
    b.textContent = n ? "AUDIO: ON" : "AUDIO: OFF";
    b.classList.toggle("off", !n);
  };
  window.toggleVoice = function () {
    const n = !CorrAudio.isVoiceOn();
    CorrAudio.setVoice(n);
    if (n) CorrAudio.sfxOpenPanel(); else CorrAudio.sfxClosePanel();
    const b = document.getElementById("btn-voice");
    b.textContent = n ? "VOICE: ON" : "VOICE: OFF";
    b.classList.toggle("off", !n);
  };

  // Stage 1 handlers
  window.pickRxn = function (side, id) {
    if (S.diagDone) return;
    CorrAudio.sfxPick();
    if (side === "an") S.anode = id; else S.cathode = id;
    renderWorkBay();
  };

  window.verifyStage1 = function () {
    if (S.anode === "fe" && S.cathode === "orr") {
      S.diagDone = true;
      S.stage = 2;
      CorrAudio.sfxLockChime();
      document.getElementById("step-1").className = "st-chip done";
      document.getElementById("step-2").className = "st-chip active";
      say(
        `<b>Diagnosis Confirmed!</b> Fe oxidizes while dissolved O₂ reduces to OH⁻. Now balance the <b>Pourbaix (E–pH)</b> sliders so <b>both Steel and Aluminum</b> stay safe—watch out for amphoteric Al dissolution and H₂ overprotection!`,
        "m01_unlocked"
      );
      renderWorkBay();
    } else {
      CorrAudio.sfxLCARS(false);
      if (window.CorrCurriculum) CorrCurriculum.recordMisconception("anode_cathode_swap", "m01", "Bridge reaction mismatch");
      say(
        `<b>Anthony (Mentor):</b> Not quite! Carbon steel loses electrons at the anode (<b>Fe → Fe²⁺ + 2e⁻</b>), and neutral aerated seawater drives <b>Oxygen Reduction</b> at the cathode!`,
        "m04_03_mismatch"
      );
    }
  };

  // Stage 2 & 3 handlers
  window.setPH = function (v) {
    S.pH = parseFloat(v);
    document.getElementById("lbl-ph").textContent = `pH ${S.pH.toFixed(1)}`;
    checkTraps();
  };

  window.setPot = function (v) {
    S.potV = parseFloat(v);
    document.getElementById("lbl-pot").textContent = `${S.potV >= 0 ? "+" : ""}${S.potV.toFixed(2)} V`;
    checkTraps();
  };

  window.toggleLever = function (prop) {
    S[prop] = !S[prop];
    CorrAudio.sfxInstall();
    renderWorkBay();
    checkTraps();
  };

  function checkTraps() {
    const r = evaluateElectrochem();
    if (S.trapCooldown > 0) return;

    if (r.alState === "alkaline_attack" && S.lastTrapSpoken !== "al") {
      S.lastTrapSpoken = "al";
      S.trapCooldown = 6;
      CorrAudio.sfxPinhole();
      if (window.CorrCurriculum) CorrCurriculum.recordMisconception("amphoteric_al_dissolution", "m01", `pH ${r.effPH.toFixed(1)}`);
      say(
        `<b>Anthony (Mentor) — AMPHOTERIC ALUMINUM TRAP!</b> Raising pH above 8.5 passivates steel, but dissolves the aluminum conduit's Al₂O₃ film straight into soluble <b>AlO₂⁻</b>! Keep pH ≤ 8.5 and use controlled cathodic protection instead!`,
        "m01_amphoteric_trap"
      );
    } else if (r.h2Overprot && S.lastTrapSpoken !== "h2") {
      S.lastTrapSpoken = "h2";
      S.trapCooldown = 6;
      CorrAudio.sfxPinhole();
      if (window.CorrCurriculum) CorrCurriculum.recordMisconception("h2_overprotection", "m01", `E = ${r.effE.toFixed(2)} V`);
      say(
        `<b>Anthony (Mentor) — H₂ OVERPROTECTION!</b> Driving the rectifier below −0.90 V SHE triggers violent hydrogen evolution—blistering coatings and embrittling bridge bolts. Ease potential into the <b>−0.65 to −0.82 V</b> immunity sweet spot!`,
        "m01_h2_trap"
      );
    }
  }

  window.launchStorm = function () {
    const r = evaluateElectrochem();
    if (!r.bothSafe) {
      CorrAudio.sfxLCARS(false);
      say(`<b>Not Ready for Storm Surge!</b> First bring BOTH Steel Pilings and the Aluminum Conduit into their green safe zones on the Pourbaix chart.`);
      return;
    }
    S.stage = 3;
    S.stormActive = true;
    S.stormEnded = false;
    S.stormTime = 0;
    S.feHP = 100; S.alHP = 100;
    document.getElementById("step-2").className = "st-chip done";
    document.getElementById("step-3").className = "st-chip active";
    document.getElementById("storm-hud").classList.add("show");
    CorrAudio.sfxDiveStart();
    say(`<b>TIDAL STORM SURGE ACTIVE!</b> Seawater aeration &amp; stray dock currents are shifting your operating point on the Pourbaix diagram—keep BOTH Steel and Aluminum protected for 30 seconds!`);
    renderWorkBay();
  };

  function renderWorkBay() {
    const bay = document.getElementById("work-bay");
    if (S.stage === 1) {
      bay.innerHTML = `
        <div class="bay-hdr">
          <span>STAGE 1 // HALF-REACTION &amp; FARADAY DIAGNOSIS</span>
          <span style="color:var(--cyan);font-family:var(--mono);font-size:10px;">AERATED SEAWATER · pH 7.4</span>
        </div>
        <div style="font-size:11.5px;color:#d6e4fb;">Select the active <b>Anodic (Oxidation)</b> and <b>Cathodic (Reduction)</b> reactions driving submerged steel piling loss:</div>
        <div class="rxn-grid">
          <button class="rxn-btn ${S.anode==='fe'?'picked':''}" onclick="pickRxn('an','fe')">ANODE: Fe → Fe²⁺ + 2e⁻</button>
          <button class="rxn-btn ${S.cathode==='orr'?'picked':''}" onclick="pickRxn('ca','orr')">CATHODE: O₂ + 2H₂O + 4e⁻ → 4OH⁻</button>
          <button class="rxn-btn ${S.anode==='al'?'picked':''}" onclick="pickRxn('an','al')">ANODE: Cu → Cu²⁺ + 2e⁻</button>
          <button class="rxn-btn ${S.cathode==='acid'?'picked':''}" onclick="pickRxn('ca','acid')">CATHODE: 2H⁺ + 2e⁻ → H₂ (pH 1)</button>
        </div>
        <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:center;">
          <span style="font-family:var(--mono);font-size:10.5px;color:var(--gold);">Faraday: CR = 0.00327 · i<sub>corr</sub> · EW / ρ</span>
          <button class="cta-glow" onclick="verifyStage1()">VERIFY REACTIONS ▶</button>
        </div>
      `;
    } else {
      bay.innerHTML = `
        <div class="bay-hdr">
          <span>STAGE ${S.stage} // COUPLED POURBAIX &amp; ICCP PROTECTION CONSOLE</span>
          <span style="color:var(--teal);font-family:var(--mono);font-size:10px;">TARGET: FE IMMUNE/PASSIVE + AL PASSIVE</span>
        </div>
        <div class="control-grid">
          <div class="ctrl-card warm">
            <div class="ctrl-top">Local Water pH Dosing <span id="lbl-ph">pH ${S.pH.toFixed(1)}</span></div>
            <input class="lcars-slider" type="range" min="3.0" max="12.0" step="0.1" value="${S.pH}" oninput="setPH(this.value)" />
            <div style="font-family:var(--mono);font-size:9.5px;color:var(--muted);">Fe passive &gt; 8.6 · Al dissolves &gt; 8.5!</div>
          </div>

          <div class="ctrl-card">
            <div class="ctrl-top">ICCP Rectifier Potential <span id="lbl-pot">${S.potV >= 0 ? "+" : ""}${S.potV.toFixed(2)} V</span></div>
            <input class="lcars-slider" type="range" min="-1.30" max="0.20" step="0.02" value="${S.potV}" oninput="setPot(this.value)" />
            <div style="font-family:var(--mono);font-size:9.5px;color:var(--muted);">Fe immune &lt; −0.62 V · H₂ risk &lt; −0.90 V!</div>
          </div>

          <div class="ctrl-card">
            <div class="ctrl-top">Aluminum Conduit Isolation <span>${S.alIsolated ? "ISOLATED" : "EXPOSED"}</span></div>
            <button class="tactile-btn ${S.alIsolated ? 'on' : ''}" onclick="toggleLever('alIsolated')">
              ${S.alIsolated ? "✓ DIELECTRIC SLEEVE INSTALLED" : "INSTALL DIELECTRIC SLEEVE"}
            </button>
          </div>

          <div class="ctrl-card warm">
            <div class="ctrl-top">Splash-Zone Epoxy Barrier <span>${S.splashCoat ? "COATED" : "BARE STEEL"}</span></div>
            <button class="tactile-btn ${S.splashCoat ? 'on' : ''}" onclick="toggleLever('splashCoat')">
              ${S.splashCoat ? "✓ EPOXY BARRIER ACTIVE (−55% O₂)" : "APPLY SPLASH-ZONE EPOXY"}
            </button>
          </div>
        </div>
        <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:center;">
          <span style="font-family:var(--mono);font-size:10px;color:var(--cyan);">Watch the glowing crosshair live on the Pourbaix (E–pH) scope →</span>
          ${S.stage === 2
            ? `<button class="cta-glow" onclick="launchStorm()">LAUNCH 30s TIDAL STORM TEST ▶</button>`
            : `<span style="font-family:var(--mono);font-size:11px;font-weight:900;color:var(--gold);">STORM SURGE LIVE — HOLD SAFE WINDOW!</span>`
          }
        </div>
      `;
    }
  }

  function finishMission(won) {
    S.stormActive = false;
    S.stormEnded = true;
    const minHP = Math.round(Math.min(S.feHP, S.alHP));
    const score = won ? Math.round(minHP * 10 + (S.splashCoat ? 120 : 0)) : 0;
    if (window.CorrCurriculum) CorrCurriculum.recordCompletion("m01", score, 0, won);
    const ov = document.getElementById("ov-end");
    ov.classList.remove("hidden");

    if (won) {
      CorrAudio.sfxDone();
      CorrAudio.speak("m01_win");
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--teal);letter-spacing:0.12em;">MISSION 01 CERTIFIED // LOCKE LAB RECORD</div>
        <h2>COASTAL BRIDGE <span>STABILIZED!</span></h2>
        <p>You kept both the submerged carbon steel pilings and the amphoteric aluminum conduit intact through the tidal storm (<b>${minHP}% integrity</b>, Score: <b>${score}</b>) without triggering alkaline dissolution or hydrogen embrittlement.</p>
        <p style="font-size:12px;color:var(--teal);"><b>Learning Outcomes Verified:</b> Half-Reaction Identification · Faraday's Law Penetration &amp; Mass Loss · Coupled Fe + Al Pourbaix Windowing · H₂ Overprotection Threshold.</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:10px;">
          <button class="cta-glow" onclick="window.location.href='../mission04_submersible/index.html'">NEXT: M04 RV NERNST ▶</button>
          <button class="cta-glow cyan" onclick="window.location.href='../hq.html'">◀ RETURN TO HQ MAP</button>
        </div>
      `;
    } else {
      CorrAudio.sfxCritical();
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--danger);letter-spacing:0.12em;">STRUCTURAL FAILURE // FORENSIC REVIEW</div>
        <h2>BRIDGE PIER <span style="color:var(--danger)">COMPROMISED</span></h2>
        <p>Either the carbon steel pilings corroded rapidly or the amphoteric aluminum conduit dissolved during the storm drift.</p>
        <p style="font-size:12px;color:#dbe7fb;">Tip: Keep pH between 6.5 and 8.2 (safe for Al₂O₃) and tune ICCP potential between −0.65 V and −0.84 V SHE (immune for Fe, safely above H₂ evolution!).</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:10px;">
          <button class="cta-glow" onclick="location.reload()">↻ RE-ENGINEER &amp; RETRY</button>
          <button class="cta-glow cyan" onclick="window.location.href='../hq.html'">◀ RETURN TO HQ MAP</button>
        </div>
      `;
    }
  }

  // ===========================================================================
  // UPDATE LOOP
  // ===========================================================================
  function update(rawDt) {
    if (fx.update(rawDt)) return;
    const dt = fx.scaleDt(rawDt);
    S.time += dt;
    if (S.trapCooldown > 0) S.trapCooldown -= rawDt;

    if (S.stormActive && !S.stormEnded) {
      S.stormTime += dt;
      // Dynamic tidal storm shifts potential anodically and pushes pH around!
      S.stormPhDrift  = Math.sin(S.stormTime * 0.45) * 1.1;
      S.stormPotDrift = 0.14 * Math.sin(S.stormTime * 0.65) + 0.08;
      const r = evaluateElectrochem();
      if (!r.feOk) S.feHP = Math.max(0, S.feHP - dt * (3.2 + r.crMmYr * 2.4));
      if (!r.alOk) S.alHP = Math.max(0, S.alHP - dt * (3.8 + r.alRate * 2.5));
      if (r.h2Overprot) S.feHP = Math.max(0, S.feHP - dt * 4.5);

      document.getElementById("st-hp").textContent = `STEEL: ${Math.round(S.feHP)}% · AL: ${Math.round(S.alHP)}%`;
      document.getElementById("st-time").textContent = `REMAINING: ${Math.max(0, Math.ceil(S.stormDur - S.stormTime))}s`;
      if (S.feHP <= 0 || S.alHP <= 0) {
        S.stormActive = false;
        fx.trigger("bridge_collapse", 540, 310, () => finishMission(false));
        return;
      } else if (S.stormTime >= S.stormDur) finishMission(true);
    } else {
      S.stormPhDrift = 0;
      S.stormPotDrift = 0;
    }

    const r = evaluateElectrochem();

    // Update top HUD & LEDs
    document.getElementById("hud-loss").textContent = `${r.massKgYr < 10 ? r.massKgYr.toFixed(1) : Math.round(r.massKgYr)} kg/yr`;
    const bothEl = document.getElementById("hud-both");
    bothEl.textContent = r.bothSafe ? "LOCKED SAFE" : "AT RISK";
    bothEl.style.color = r.bothSafe ? "var(--teal)" : "var(--coral)";

    document.getElementById("led-fe").style.background = r.feOk ? "#2ee8a5" : "#ff4769";
    document.getElementById("led-al").style.background = r.alOk ? "#2ee8a5" : "#ffaa33";
    document.getElementById("led-h2").style.background = r.h2Overprot ? "#c78aff" : "#2ee8a5";

    document.getElementById("tl-ep").textContent = `${r.effE >= 0 ? "+" : ""}${r.effE.toFixed(2)}V · pH ${r.effPH.toFixed(1)}`;
    document.getElementById("tl-fe").textContent = `${r.crMmYr.toFixed(2)} mm/yr (${r.feState.toUpperCase()})`;
    document.getElementById("tl-fe").style.color = r.feOk ? "var(--teal)" : "var(--coral)";
    document.getElementById("tl-al").textContent = r.alState.replace("_", " ").toUpperCase();
    document.getElementById("tl-al").style.color = r.alOk ? "var(--teal)" : "var(--amber)";

    // Audio alert telemetry
    CorrAudio.updatePhysicsAudio(dt, {
      pitting: r.alOk ? 0 : 0.6,
      fizz: r.h2Overprot ? 0.8 : 0,
      stress: r.feOk ? 0 : 0.5
    });

    // Spawn live physical particles over the underwater pilings!
    if (!r.feOk && Math.random() < Math.min(0.65, r.crMmYr * 0.25)) {
      S.rust.push({
        x: 495 + (Math.random() - 0.5) * 145,
        y: 315 + Math.random() * 115,
        vx: 14 + Math.random() * 20,
        vy: -10 - Math.random() * 14,
        r: 4 + Math.random() * 7,
        life: 1.8
      });
    }
    if (!r.alOk && Math.random() < 0.45) {
      S.alFlocs.push({
        x: 745 + (Math.random() - 0.5) * 28,
        y: 280 + Math.random() * 120,
        vx: 10 + Math.random() * 14,
        vy: -16 - Math.random() * 16,
        r: 3 + Math.random() * 5,
        life: 1.6
      });
    }
    if (r.h2Overprot && Math.random() < 0.7) {
      S.h2Bubbles.push({
        x: 495 + (Math.random() - 0.5) * 160,
        y: 380 + Math.random() * 60,
        vy: -75 - Math.random() * 45,
        r: 2.2 + Math.random() * 3,
        life: 1.4
      });
    }

    for (let i = S.rust.length - 1; i >= 0; i--) {
      const p = S.rust[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      if (p.life <= 0) S.rust.splice(i, 1);
    }
    for (let i = S.alFlocs.length - 1; i >= 0; i--) {
      const p = S.alFlocs[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      if (p.life <= 0) S.alFlocs.splice(i, 1);
    }
    for (let i = S.h2Bubbles.length - 1; i >= 0; i--) {
      const p = S.h2Bubbles[i]; p.y += p.vy * dt; p.life -= dt;
      if (p.life <= 0) S.h2Bubbles.splice(i, 1);
    }
    S.electrons.forEach(e => { e.t = (e.t + dt * 0.42) % 1; });
  }

  // ===========================================================================
  // RENDERER 1: ILLUSTRATED COASTAL BRIDGE + LIVE ELECTROCHEMICAL OVERLAYS
  // ===========================================================================
  function renderBridge() {
    const sh = fx.getShake();
    bctx.save();
    bctx.translate(sh.x, sh.y);
    if (bgReady) {
      bctx.drawImage(bgImg, -16, -12, W + 32, H + 24);
    } else {
      bctx.fillStyle = "#10283d"; bctx.fillRect(0, 0, W, H);
    }

    const r = evaluateElectrochem();

    // Storm tint overlay
    if (S.stormActive) {
      bctx.fillStyle = `rgba(12, 22, 54, ${(0.18 + 0.08 * Math.sin(S.time * 4)).toFixed(2)})`;
      bctx.fillRect(0, 0, W, H);
    }

    // Glowing ICCP Protective Current Streamlines from seabed anode bed into Steel Pilings!
    if (r.effE < -0.50) {
      const strength = Math.min(1, (-0.50 - r.effE) / 0.45);
      bctx.save();
      bctx.strokeStyle = r.h2Overprot ? `rgba(199,138,255,${0.55 * strength})` : `rgba(46,232,165,${0.6 * strength})`;
      bctx.lineWidth = 2.4;
      bctx.setLineDash([8, 8]);
      bctx.lineDashOffset = -S.time * 42;
      [355, 395, 430].forEach((sy, idx) => {
        bctx.beginPath();
        bctx.moveTo(230, 415);
        bctx.quadraticCurveTo(350, sy - 28, 495 + idx * 32, sy);
        bctx.stroke();
      });
      bctx.restore();

      // Seabed ICCP Anode Sled callout
      bctx.fillStyle = "rgba(8, 16, 38, 0.85)";
      bctx.strokeStyle = r.h2Overprot ? "#c78aff" : "#2ee8a5";
      bctx.lineWidth = 2;
      bctx.beginPath(); bctx.roundRect(148, 396, 154, 34, 10); bctx.fill(); bctx.stroke();
      bctx.fillStyle = r.h2Overprot ? "#e0b3ff" : "#6ef7c7";
      bctx.font = "bold 11px SF Mono, monospace"; bctx.textAlign = "center";
      bctx.fillText("ICCP ANODE BED", 225, 417);
    }

    // Passive iridescent halo around steel pilings if protected!
    if (r.feOk) {
      const glow = bctx.createRadialGradient(520, 355, 16, 520, 355, 135);
      glow.addColorStop(0, "rgba(46, 232, 165, 0.36)");
      glow.addColorStop(1, "rgba(46, 232, 165, 0)");
      bctx.fillStyle = glow;
      bctx.fillRect(360, 220, 320, 230);
    }

    // Draw Aluminum Tidal Sensor Conduit right alongside the concrete pier
    bctx.save();
    bctx.fillStyle = r.alOk ? "#cbd5e1" : "#ffaa33";
    bctx.strokeStyle = S.alIsolated ? "#38d6ff" : (r.alOk ? "#64748b" : "#ff4769");
    bctx.lineWidth = S.alIsolated ? 4 : 2;
    bctx.beginPath(); bctx.roundRect(738, 225, 18, 195, 6); bctx.fill(); bctx.stroke();
    bctx.restore();

    // Rust plumes (orange-red Fe2O3 cloud)
    S.rust.forEach(p => {
      bctx.fillStyle = `rgba(238, 119, 51, ${(p.life / 1.8) * 0.58})`;
      bctx.beginPath(); bctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); bctx.fill();
    });
    // White/gold AlO2- dissolution plumes
    S.alFlocs.forEach(p => {
      bctx.fillStyle = `rgba(255, 235, 175, ${(p.life / 1.6) * 0.65})`;
      bctx.beginPath(); bctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); bctx.fill();
    });
    // Violent violet-white H2 gas bubbles
    S.h2Bubbles.forEach(p => {
      bctx.strokeStyle = `rgba(220, 180, 255, ${(p.life / 1.4) * 0.85})`;
      bctx.lineWidth = 1.6;
      bctx.beginPath(); bctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); bctx.stroke();
    });

    // Floating holographic callout tags on the painting!
    drawCallout(515, 295, "CARBON STEEL PILINGS", r.feOk ? `SAFE (${r.feState.toUpperCase()})` : `CORRODING: ${r.crMmYr.toFixed(2)} mm/yr`, r.feOk ? "#2ee8a5" : "#ff7058");
    drawCallout(850, 315, "ALUMINUM SENSOR CONDUIT", r.alOk ? "PASSIVE Al₂O₃ FILM" : "DISSOLVING (AlO₂⁻ / Al³⁺)!", r.alOk ? "#38d6ff" : "#ffaa33");
    bctx.restore();
    fx.drawOverlay(bctx, W, H);
  }

  function drawCallout(x, y, title, sub, col) {
    bctx.save();
    bctx.fillStyle = "rgba(7, 13, 32, 0.86)";
    bctx.strokeStyle = col;
    bctx.lineWidth = 2;
    bctx.beginPath(); bctx.roundRect(x - 102, y - 24, 204, 44, 12); bctx.fill(); bctx.stroke();
    bctx.fillStyle = "#ffffff";
    bctx.font = "bold 10.5px SF Mono, monospace"; bctx.textAlign = "center";
    bctx.fillText(title, x, y - 6);
    bctx.fillStyle = col;
    bctx.font = "bold 10px SF Mono, monospace";
    bctx.fillText(sub, x, y + 11);
    bctx.restore();
  }

  // ===========================================================================
  // RENDERER 2: LIVE COUPLED FE + AL POURBAIX (E-pH) & FARADAY SCOPE
  // ===========================================================================
  function renderScope() {
    const sw = sCv.width, sh = sCv.height;
    sctx.clearRect(0, 0, sw, sh);
    sctx.fillStyle = "#041217"; sctx.fillRect(0, 0, sw, sh);

    const pad = { l: 44, r: 16, t: 14, b: 26 };
    const pw = sw - pad.l - pad.r, ph = sh - pad.t - pad.b;
    const r = evaluateElectrochem();

    if (S.scope === "pourbaix") {
      // Map pH [2..13] -> x, E [-1.4..+0.6] -> y
      const px = v => pad.l + ((v - 2) / 11) * pw;
      const py = e => pad.t + ((0.6 - e) / 2.0) * ph;

      // 1. Iron Immunity band (bottom green-teal zone: E < -0.62)
      sctx.fillStyle = "rgba(46, 232, 165, 0.16)";
      sctx.fillRect(px(2), py(-0.62), pw, py(-1.4) - py(-0.62));

      // 2. Iron Passive zone (pH 8.6..12.2, E > -0.62)
      sctx.fillStyle = "rgba(0, 153, 238, 0.18)";
      sctx.fillRect(px(8.6), py(0.6), px(12.2) - px(8.6), py(-0.62) - py(0.6));

      // 3. Iron Active Corrosion zone (pH 2..8.6, E > -0.62)
      sctx.fillStyle = "rgba(238, 119, 51, 0.16)";
      sctx.fillRect(px(2), py(0.6), px(8.6) - px(2), py(-0.62) - py(0.6));

      // 4. Amphoteric Aluminum Safe Window overlay (vertical dashed cyan box: pH 4.2..8.5)
      sctx.strokeStyle = "rgba(56, 214, 255, 0.85)";
      sctx.lineWidth = 1.8;
      sctx.setLineDash([5, 4]);
      sctx.strokeRect(px(4.2), pad.t + 2, px(8.5) - px(4.2), ph - 4);
      sctx.setLineDash([]);

      // 5. H2 Overprotection Danger Zone (diagonal line E = -0.059*pH - 0.42)
      sctx.fillStyle = "rgba(199, 138, 255, 0.22)";
      sctx.beginPath();
      sctx.moveTo(px(2), py(-0.059 * 2 - 0.42));
      sctx.lineTo(px(13), py(-0.059 * 13 - 0.42));
      sctx.lineTo(px(13), py(-1.4));
      sctx.lineTo(px(2), py(-1.4));
      sctx.closePath(); sctx.fill();

      sctx.strokeStyle = "#c78aff"; sctx.lineWidth = 1.6;
      sctx.beginPath();
      sctx.moveTo(px(2), py(-0.059 * 2 - 0.42));
      sctx.lineTo(px(13), py(-0.059 * 13 - 0.42));
      sctx.stroke();

      // Region Labels
      sctx.font = "bold 9px SF Mono, monospace"; sctx.textAlign = "center";
      sctx.fillStyle = "#ffaa77"; sctx.fillText("Fe CORROSION", px(5.4), py(0.1));
      sctx.fillStyle = "#66ccff"; sctx.fillText("Fe PASSIVE", px(10.4), py(0.1));
      sctx.fillStyle = "#ff7058"; sctx.fillText("(AlO₂⁻!)", px(10.4), py(-0.14));
      sctx.fillStyle = "#6ef7c7"; sctx.fillText("Fe IMMUNITY", px(6.4), py(-0.75));
      sctx.fillStyle = "#d8b4fe"; sctx.fillText("H₂ EMBRITTLEMENT", px(8.5), py(-1.22));
      sctx.fillStyle = "#38d6ff"; sctx.fillText("Al₂O₃ SAFE (4.2–8.5)", px(6.35), pad.t + 12);

      // Axes & Ticks
      sctx.strokeStyle = "#2b695e"; sctx.lineWidth = 1;
      sctx.strokeRect(pad.l, pad.t, pw, ph);
      sctx.fillStyle = "#96e6d3"; sctx.font = "9px SF Mono, monospace";
      [4, 7, 10, 12].forEach(v => sctx.fillText(`pH ${v}`, px(v), sh - 8));
      sctx.textAlign = "right";
      [0.4, -0.2, -0.8, -1.2].forEach(e => sctx.fillText(e.toFixed(1), pad.l - 5, py(e) + 3));

      // LIVE GLOWING OPERATING POINT CROSSHAIR!
      const cx = px(r.effPH), cy = py(r.effE);
      sctx.strokeStyle = "rgba(255,255,255,0.45)"; sctx.lineWidth = 1;
      sctx.beginPath(); sctx.moveTo(cx, pad.t); sctx.lineTo(cx, pad.t + ph); sctx.moveTo(pad.l, cy); sctx.lineTo(pad.l + pw, cy); sctx.stroke();

      sctx.fillStyle = r.bothSafe ? "#2ee8a5" : "#ff4769";
      sctx.beginPath(); sctx.arc(cx, cy, 6.5, 0, Math.PI * 2); sctx.fill();
      sctx.strokeStyle = "#ffffff"; sctx.lineWidth = 2; sctx.stroke();
    } else {
      // FARADAY MASS LOSS VISUAL BAR CHART
      sctx.fillStyle = "#6ef7c7"; sctx.font = "bold 10.5px SF Mono, monospace"; sctx.textAlign = "left";
      sctx.fillText("FARADAY'S LAW: CR = 0.00327 × i_corr × (55.85/2) / 7.87", pad.l, pad.t + 16);
      sctx.fillStyle = "#ffd166";
      sctx.fillText(`Current Density: ${r.iCorr_uA.toFixed(1)} µA/cm²  |  ${r.crMpy.toFixed(1)} mpy`, pad.l, pad.t + 34);

      const bars = [
        { label: "Steel Rate (mm/yr)", val: r.crMmYr, max: 3.5, col: r.feOk ? "#2ee8a5" : "#ff7058" },
        { label: "Pier Loss (kg/yr)",  val: r.massKgYr, max: 900, col: r.feOk ? "#38d6ff" : "#ffaa33" },
        { label: "Al Attack (mm/yr)",  val: r.alRate, max: 3.5, col: r.alOk ? "#2ee8a5" : "#c78aff" }
      ];
      bars.forEach((b, idx) => {
        const y = pad.t + 54 + idx * 34;
        const frac = Math.min(1, b.val / b.max);
        sctx.fillStyle = "#cbe2ff"; sctx.font = "10px SF Mono, monospace";
        sctx.fillText(`${b.label}: ${b.val.toFixed(2)}`, pad.l, y);
        sctx.fillStyle = "rgba(255,255,255,0.1)";
        sctx.fillRect(pad.l, y + 5, pw, 12);
        sctx.fillStyle = b.col;
        sctx.fillRect(pad.l, y + 5, pw * frac, 12);
      });
    }
  }

  function renderWaveform() {
    const ww = wCv.width, wh = wCv.height;
    wctx.clearRect(0, 0, ww, wh);
    wctx.fillStyle = "#061022"; wctx.fillRect(0, 0, ww, wh);
    const amp = CorrAudio.getSpeakingAmp();
    const isMentor = CorrAudio.getSpeaker() === "mentor";
    const bars = 28, bw = (ww - 16) / bars;
    for (let i = 0; i < bars; i++) {
      const env = Math.sin((i / (bars - 1)) * Math.PI);
      const idle = 2.5 + Math.sin(S.time * 3 + i * 0.5) * 1.8;
      const h = idle + amp * env * (12 + Math.abs(Math.sin(S.time * 18 + i * 1.1)) * 18);
      wctx.fillStyle = amp > 0.08 ? (isMentor ? "#ffaa33" : "#38d6ff") : (isMentor ? "#c78aff" : "#2ee8a5");
      wctx.fillRect(8 + i * bw, (wh - h) / 2, bw - 2.5, h);
    }
  }

  renderWorkBay();
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    renderBridge();
    renderScope();
    renderWaveform();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
