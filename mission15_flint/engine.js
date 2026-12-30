// =============================================================================
// CORROSION OPS // MISSION 15: Flint, Michigan Lead Service-Line Crisis
// Real-world municipal water electrochemistry:
//   - Detroit Lake Huron vs. Flint River source water (8x Cl- spike!)
//   - Ferric Chloride (FeCl3) vs. Alum (Al2(SO4)3) coagulant -> CSMR = [Cl-]/[SO4^2-]
//   - Orthophosphate (PO4^3-) dosing -> insoluble hydroxylpyromorphite Pb5(PO4)3OH
//   - pH control (6.8..8.4) -> Lead Pourbaix solubility minimum (~7.5-7.8)
//   - Partial Cu-to-Pb Replacement Galvanic Trap (Cu cathode accelerates Pb anode!)
//   - Unrestricted audit: run ANY chemistry -> see 300x scale dissolve & Pb2+ spike
//     past 100+ ppb, with Ferrous Gremlin + Sherlock Holmes Forensic Autopsy!
// =============================================================================

(function () {
  const cv = document.getElementById("flint-cv");
  const ctx = cv.getContext("2d");
  const sCv = document.getElementById("scope-cv");
  const sctx = sCv.getContext("2d");
  const wCv = document.getElementById("wave-cv");
  const wctx = wCv.getContext("2d");
  const W = cv.width, H = cv.height;

  const F = {
    started: false,
    scope: "pourbaix",
    time: 0,
    voiceOn: true,
    drag: null,

    // Controls (starts at the REAL April 2014 Flint Water Crisis baseline!)
    source: "flint_river",    // "flint_river" | "lake_huron"
    coagulant: "fecl3",       // "fecl3" (adds Cl-, spikes CSMR!) | "alum" (adds SO4^2-, lowers CSMR!)
    po4MgL: 0.0,              // 0.0 .. 4.0 mg/L orthophosphate (need >= 2.5 mg/L!)
    pH: 7.0,                  // 6.6 .. 8.4 (ideal 7.4 .. 7.9 for pyromorphite!)
    pipeMode: "old_pb",       // "old_pb" | "partial_cu" (GALVANIC TRAP!) | "full_cu_diel"

    // Live Audit State
    running: false,
    runT: 0,
    runDur: 18,
    scalePct: 22,             // 0..100% protective Pb5(PO4)3OH passivation layer
    pbPpb: 132,               // Dissolved lead in tap water (EPA Action Level = 15 ppb!)
    ironRust: 0.85,           // 0..1 red-water iron main turbidity
    pbLog: [],
    ions: [],
    ended: false,
    failMode: null
  };

  function say(html) { document.getElementById("comms-msg").innerHTML = html; }

  function calcChemistry() {
    // Chloride & Sulfate concentrations (mg/L) -> Chloride-to-Sulfate Mass Ratio (CSMR)
    let cl = F.source === "flint_river" ? 86 : 11;
    let so4 = F.source === "flint_river" ? 36 : 26;
    if (F.coagulant === "fecl3") { cl += 26; }
    else { so4 += 24; }
    const csmr = cl / Math.max(1, so4);

    // Target equilibrium scale health (%)
    let targetScale = 15;
    if (F.po4MgL >= 2.4 && F.pH >= 7.3 && F.pH <= 8.0) {
      targetScale = 94 - Math.max(0, csmr - 0.5) * 18;
    } else if (F.po4MgL >= 1.2) {
      targetScale = 52 - Math.max(0, csmr - 0.5) * 16;
    } else {
      targetScale = Math.max(4, 24 - csmr * 11);
    }
    if (F.pH < 7.0 || F.pH > 8.2) targetScale -= 25;
    targetScale = Math.max(4, Math.min(98, targetScale));

    // Steady-state tap water Pb2+ concentration (ppb)
    let targetPb = 4.0;
    if (F.pipeMode === "full_cu_diel") {
      // Full replacement removes all Pb source! Still check iron red-water if CSMR high.
      targetPb = 1.5;
    } else {
      const bareFactor = Math.max(0.05, (100 - targetScale) / 100);
      const csmrMult = csmr > 0.5 ? (1 + (csmr - 0.5) * 1.45) : 0.72;
      const phMult = (F.pH < 7.2 || F.pH > 8.1) ? 1.65 : 1.0;
      const galvMult = F.pipeMode === "partial_cu" ? 2.45 : 1.0; // Direct Cu-Pb galvanic spike!
      targetPb = Math.min(260, Math.max(2.0, 68 * bareFactor * csmrMult * phMult * galvMult));
    }

    const redWater = (csmr > 0.7 && F.po4MgL < 2.0) ? Math.min(1, 0.4 + csmr * 0.3) : 0.05;
    return { cl, so4, csmr, targetScale, targetPb, redWater };
  }

  function setStep(n) {
    for (let i = 1; i <= 3; i++) {
      const el = document.getElementById("step-" + i);
      if (el) el.className = "st-chip" + (i < n ? " done" : i === n ? " active" : "");
    }
  }

  window.setScope = function (sc) {
    F.scope = sc;
    CorrAudio.sfxView();
    ["pb_time", "pourbaix", "csmr"].forEach(k => {
      const b = document.getElementById("st-" + k);
      if (b) b.classList.toggle("active", k === sc);
    });
  };
  window.toggleAudio = function () {
    const next = !CorrAudio.isEnabled();
    CorrAudio.setEnabled(next);
    const b = document.getElementById("btn-audio");
    b.textContent = next ? "AUDIO: ON" : "AUDIO: OFF";
    b.classList.toggle("off", !next);
  };
  window.toggleVoice = function () {
    F.voiceOn = !F.voiceOn;
    CorrAudio.setVoiceEnabled(F.voiceOn);
    const b = document.getElementById("btn-voice");
    b.textContent = F.voiceOn ? "VOICE: ON" : "VOICE: OFF";
    b.classList.toggle("off", !F.voiceOn);
  };

  window.beginMission = function () {
    document.getElementById("ov-start").classList.add("hidden");
    F.started = true;
    CorrAudio.init();
    CorrAudio.sfxWake();
    setStep(1);
    if (window.CorrChars) {
      CorrChars.show(
        "sherlock",
        "<b>Elementary, my dear engineer! Case File: Flint, Michigan (2014).</b> Skipping a $140/day orthophosphate dose and adding FeCl<sub>3</sub> spiked CSMR past 1.5 — stripping the protective mineral scale! <b>Click valves/drums directly on the plant diagram</b> or use the controls below to stabilize tap water under <b>15 ppb Pb<sup>2+</sup></b>!",
        "idle",
        0,
        "sherlock_flint_intro"
      );
    }
    renderWorkBay();
  };

  window.setVal = function (k, v) {
    if (F.running) return;
    F[k] = (k === "po4MgL" || k === "pH") ? parseFloat(v) : v;
    CorrAudio.sfxPick();
    setStep(2);
    if (k === "pipeMode" && v === "partial_cu") {
      say("<b>⚠ PARTIAL COPPER-TO-LEAD REPLACEMENT WARNING!</b> Splicing new Copper directly onto an old Lead service line creates a galvanic cell (<b>Cu cathode / Pb anode</b>) that can <i>double</i> localized lead leaching unless dielectrically isolated or fully replaced!");
      if (window.CorrChars) {
        CorrChars.show("gremlin", "<b>OOH, shiny Copper bolted straight to Lead!</b> That's a classic galvanic battery — watch me pump Pb<sup>2+</sup> straight into the kitchen tap!", "panic", 5500);
      }
    } else if (k === "pH") {
      if (F.pH < 7.2) {
        say(`<b>pH lowered to ${F.pH.toFixed(1)} (Acidic Dissolution!):</b> Extra H<sup>+</sup> ions attack &amp; dissolve lead scale (<b>Pb<sub>5</sub>(PO<sub>4</sub>)<sub>3</sub>OH + 7H<sup>+</sup> → 5Pb<sup>2+</sup> + 3H<sub>2</sub>PO<sub>4</sub><sup>−</sup> + H<sub>2</sub>O</b>), spiking toxic Pb<sup>2+</sup>! Raise pH to <b>7.4–7.8</b>!`);
      } else if (F.pH > 8.1) {
        say(`<b>pH raised to ${F.pH.toFixed(1)} (Over-Alkaline!):</b> Too much OH<sup>−</sup> begins forming soluble plumbite complexes (HPbO<sub>2</sub><sup>−</sup>). Sweet spot for insoluble pyromorphite scale is <b>pH 7.4–7.8</b>!`);
      } else {
        say(`<b>pH tuned into the Minimum-Solubility Sweet Spot (${F.pH.toFixed(1)})!</b> Neutralizing excess H<sup>+</sup> lets PO<sub>4</sub><sup>3−</sup> + OH<sup>−</sup> lock Pb<sup>2+</sup> into ultra-insoluble <b>Pb<sub>5</sub>(PO<sub>4</sub>)<sub>3</sub>OH(s)</b> (K<sub>sp</sub> ≈ 10<sup>−76</sup>)!`);
      }
    } else if (k === "po4MgL" && F.po4MgL >= 2.5) {
      say(`<b>Orthophosphate dosed to ${F.po4MgL.toFixed(1)} mg/L!</b> PO<sub>4</sub><sup>3−</sup> ions are nucleating an ultra-insoluble <b>Pb<sub>5</sub>(PO<sub>4</sub>)<sub>3</sub>OH</b> (hydroxylpyromorphite) passivation barrier on the inner pipe wall!`);
    } else if (k === "coagulant" && v === "alum") {
      say("<b>Switched coagulant to Alum (Al<sub>2</sub>(SO<sub>4</sub>)<sub>3</sub>)!</b> Adding sulfate instead of chloride slashes the Larson–Skold Chloride-to-Sulfate Mass Ratio (CSMR)!");
    } else if (k === "source" && v === "lake_huron") {
      say("<b>Switched back to Detroit / Lake Huron water!</b> Chloride drops 8× (86 → 11 mg/L), slashing corrosive attack on both iron mains and lead service lines.");
    }
    renderWorkBay();
  };

  window.startAudit = function () {
    if (F.running) return;
    F.running = true;
    F.ended = false;
    F.runT = 0;
    F.pbLog = [];
    setStep(3);
    CorrAudio.sfxProcess();
    say("<b>18-SECOND CITY-WIDE EPA WATER AUDIT RUNNING!</b> Sampling 100 residential taps across Flint — watch the 300× lead pipe scale and live Pb<sup>2+</sup> ppb meter!");
    renderWorkBay();
  };

  window.returnToBench = function () {
    document.getElementById("ov-end").classList.add("hidden");
    F.running = false; F.ended = false;
    setStep(2);
    renderWorkBay();
  };

  function finishAudit() {
    F.running = false;
    F.ended = true;
    const ch = calcChemistry();
    const passed = F.pbPpb <= 15.0 && ch.redWater < 0.3;
    const score = passed ? Math.round(950 + (15 - F.pbPpb) * 20) : 0;
    if (window.CorrCurriculum) CorrCurriculum.recordCompletion("m15", score, 0, passed);

    const ov = document.getElementById("ov-end");
    ov.classList.remove("hidden");
    if (passed) {
      CorrAudio.sfxDone();
      if (window.CorrAudio) CorrAudio.speak("sherlock_flint_win");
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--teal);letter-spacing:0.12em;">EPA LEAD &amp; COPPER RULE PASSED // FLINT WATER STABILIZED</div>
        <h2>MUNICIPAL WATER <span>SAFE &amp; PASSIVATED!</span></h2>
        ${window.CorrChars ? CorrChars.inlineCard("sherlock", `<b>Splendid electrochemistry!</b> You kept residential tap water at <b>${F.pbPpb.toFixed(1)} ppb Pb<sup>2+</sup></b> (well under EPA's 15 ppb action level), cut CSMR to <b>${ch.csmr.toFixed(2)}</b>, and sealed the pipe wall with insoluble hydroxylpyromorphite scale!`) : ""}
        <div class="autopsy-grid">
          <div class="autopsy-box" style="border-color:rgba(46,232,165,0.55);">
            <strong style="color:var(--teal);display:block;margin-bottom:4px;">HOW YOU STOPPED LEAD LEACHING</strong>
            • <b>Water Source:</b> ${F.source === "lake_huron" ? "Lake Huron (low Cl⁻)" : "Treated Flint River"}<br>
            • <b>Orthophosphate:</b> ${F.po4MgL.toFixed(1)} mg/L PO<sub>4</sub><sup>3−</sup> at pH ${F.pH.toFixed(1)} formed dense <b>Pb<sub>5</sub>(PO<sub>4</sub>)<sub>3</sub>OH</b>!<br>
            • <b>CSMR:</b> [Cl<sup>−</sup>]/[SO<sub>4</sub><sup>2−</sup>] = <b>${ch.csmr.toFixed(2)}</b> (Alum vs FeCl<sub>3</sub>!)
          </div>
          <div class="autopsy-box eq">
            <strong style="color:var(--gold);display:block;margin-bottom:4px;">AUDIT TELEMETRY</strong>
            Final Tap Pb²⁺: <b>${F.pbPpb.toFixed(1)} ppb</b> (Limit 15)<br>
            Scale Integrity: <b>${Math.round(F.scalePct)}%</b><br>
            Mission Score: <b>${score} PTS</b>
          </div>
        </div>
        <div style="display:flex;gap:10px;justify-content:center;">
          <button class="cta-glow" onclick="window.location.href='../hq.html'">◀ RETURN TO HQ MAP</button>
          <button class="cta-glow cyan" onclick="returnToBench()">↻ TEST PARTIAL Cu-Pb TRAP</button>
        </div>
      `;
    } else {
      CorrAudio.sfxCritical();
      let causeTitle = "EPA ACTION LEVEL EXCEEDED — LEAD LEACHING CRISIS!";
      let causeText = "";
      let fixEq = "";
      if (F.pipeMode === "partial_cu") {
        causeTitle = "PARTIAL Cu-TO-Pb GALVANIC ACCELERATION!";
        causeText = `Splicing new <b>Copper</b> directly onto the old <b>Lead</b> service line created a direct galvanic couple (<b>Cu is +0.47 V nobler than Pb</b>)! Electrons streamed from the lead pipe into the copper splice, spiking tap water to <b>${F.pbPpb.toFixed(0)} ppb Pb<sup>2+</sup></b>!`;
        fixEq = `Anode: Pb → Pb²⁺ + 2e⁻ (accelerated!)<br>Fix: Full service-line replacement OR dielectric union + ≥ 2.5 mg/L PO₄³⁻!`;
      } else if (F.po4MgL < 2.2) {
        causeTitle = "UNINHIBITED SCALE STRIPPING (2014 FLINT FAILURE)!";
        causeText = `With only <b>${F.po4MgL.toFixed(1)} mg/L orthophosphate</b> and CSMR = <b>${ch.csmr.toFixed(2)}</b>, chloride ions stripped the protective mineral crust off the lead service lines, leaching <b>${F.pbPpb.toFixed(0)} ppb Pb<sup>2+</sup></b> (EPA limit: 15 ppb) and turning iron mains rust-brown!`;
        fixEq = `5Pb²⁺ + 3PO₄³⁻ + OH⁻ → Pb₅(PO₄)₃OH(s)<br>Fix: Dose <b>2.5–3.5 mg/L PO₄³⁻</b> at pH 7.4–7.8 + switch FeCl₃ → Alum!`;
      } else {
        causeTitle = "HIGH CSMR / WRONG pH WINDOW — CORROSIVE WATER!";
        causeText = `Even with orthophosphate, <b>CSMR = ${ch.csmr.toFixed(2)}</b> (target &lt; 0.5) or <b>pH ${F.pH.toFixed(1)}</b> (target 7.4–7.8) destabilized the protective scale, leaving tap water at <b>${F.pbPpb.toFixed(0)} ppb Pb<sup>2+</sup></b>!`;
        fixEq = `CSMR = [Cl⁻]/[SO₄²⁻] = ${ch.csmr.toFixed(2)}<br>Fix: Lake Huron + Alum coagulant + pH 7.5 + ≥ 2.5 mg/L PO₄³⁻!`;
      }
      if (window.CorrAudio) CorrAudio.speak("sherlock_flint_fail");
      if (window.CorrChars) {
        CorrChars.show("sherlock", "<b>A preventable tragedy of electrochemistry!</b> Look at the Solubility Curve in the bottom-right scope: below pH 7.2, H<sup>+</sup> dissolves lead scale; without ≥ 2.5 mg/L PO<sub>4</sub><sup>3−</sup>, bare Pb leaches straight into the tap!", "idle", 0);
      }
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--danger);letter-spacing:0.12em;">FORENSIC WATER AUDIT FAILURE // TAP Pb²⁺ = ${F.pbPpb.toFixed(0)} ppb (EPA LIMIT 15 ppb)</div>
        <h2><span style="color:var(--danger)">${causeTitle}</span></h2>
        ${window.CorrChars ? CorrChars.inlineCard("sherlock", "<b>A preventable tragedy of electrochemistry!</b> Look at the dissolved Pb<sup>2+</sup> ions and stripped inner scale below — one $140/day inhibitor would have prevented this!") : ""}
        <div class="autopsy-grid">
          <div class="autopsy-box"><strong style="color:#ff9eb0;display:block;margin-bottom:4px;">WHAT HAPPENED IN THE PIPES</strong>${causeText}</div>
          <div class="autopsy-box eq"><strong style="color:var(--cyan);display:block;margin-bottom:4px;">PASSIVATION CHEMISTRY &amp; FIX</strong>${fixEq}</div>
        </div>
        <div style="display:flex;gap:10px;justify-content:center;">
          <button class="cta-glow" onclick="returnToBench()">← ADJUST WATER TREATMENT &amp; RE-AUDIT</button>
        </div>
      `;
    }
  }

  function renderWorkBay() {
    const wb = document.getElementById("work-bay");
    const ch = calcChemistry();
    const dis = F.running ? "disabled" : "";
    wb.innerHTML = `
      <div class="bay-hdr">
        <span>FLINT MUNICIPAL TREATMENT &amp; SERVICE-LINE CONTROLS</span>
        <span style="font-family:var(--mono);font-size:10px;color:${ch.csmr > 0.5 ? 'var(--coral)' : 'var(--teal)'};">
          Cl⁻: ${ch.cl} mg/L · SO₄²⁻: ${ch.so4} mg/L · CSMR = ${ch.csmr.toFixed(2)}
        </span>
      </div>
      <div class="ctrl-grid">
        <div class="ctrl-card">
          <div class="ctrl-top"><span>1. WATER SOURCE</span><span>${F.source==='lake_huron'?'LOW Cl⁻':'8× Cl⁻ RIVER'}</span></div>
          <div style="display:flex;gap:4px;">
            <button class="tactile-btn ${F.source==='flint_river'?'active':''}" style="flex:1;padding:4px;font-size:9.3px;" ${dis} onclick="setVal('source','flint_river')">Flint River (86 Cl⁻)</button>
            <button class="tactile-btn ${F.source==='lake_huron'?'good':''}" style="flex:1;padding:4px;font-size:9.3px;" ${dis} onclick="setVal('source','lake_huron')">Lake Huron (11 Cl⁻)</button>
          </div>
        </div>

        <div class="ctrl-card warm">
          <div class="ctrl-top"><span>2. COAGULANT (CSMR)</span><span>${F.coagulant==='alum'?'ADDS SO₄²⁻':'ADDS Cl⁻!'}</span></div>
          <div style="display:flex;gap:4px;">
            <button class="tactile-btn ${F.coagulant==='fecl3'?'active':''}" style="flex:1;padding:4px;font-size:9.3px;" ${dis} onclick="setVal('coagulant','fecl3')">FeCl₃ (High Cl⁻)</button>
            <button class="tactile-btn ${F.coagulant==='alum'?'good':''}" style="flex:1;padding:4px;font-size:9.3px;" ${dis} onclick="setVal('coagulant','alum')">Alum Al₂(SO₄)₃</button>
          </div>
        </div>

        <div class="ctrl-card teal">
          <div class="ctrl-top"><span>3. ORTHOPHOSPHATE &amp; pH</span><span>PO₄: ${F.po4MgL.toFixed(1)} · pH ${F.pH.toFixed(1)}</span></div>
          <div style="display:flex;align-items:center;gap:6px;font-family:var(--mono);font-size:9.2px;color:#cfe2ff;">
            <span>PO₄³⁻</span>
            <input type="range" min="0" max="4.0" step="0.2" value="${F.po4MgL}" ${dis} oninput="setVal('po4MgL',this.value)" style="flex:1;accent-color:#2ee8a5;" />
            <span>pH</span>
            <input type="range" min="6.6" max="8.4" step="0.1" value="${F.pH}" ${dis} oninput="setVal('pH',this.value)" style="flex:1;accent-color:#38d6ff;" />
          </div>
        </div>

        <div class="ctrl-card coral">
          <div class="ctrl-top"><span>4. SERVICE LINE HARDWARE</span><span>${F.pipeMode==='partial_cu'?'GALVANIC TRAP!':F.pipeMode==='full_cu_diel'?'LEAD-FREE':'LEAD PIPE'}</span></div>
          <div style="display:flex;gap:4px;">
            <button class="tactile-btn ${F.pipeMode==='old_pb'?'active':''}" style="flex:1;padding:4px;font-size:9px;" ${dis} onclick="setVal('pipeMode','old_pb')">Existing Pb</button>
            <button class="tactile-btn ${F.pipeMode==='partial_cu'?'bad':''}" style="flex:1;padding:4px;font-size:9px;" ${dis} onclick="setVal('pipeMode','partial_cu')">Partial Cu Splice</button>
            <button class="tactile-btn ${F.pipeMode==='full_cu_diel'?'good':''}" style="flex:1;padding:4px;font-size:9px;" ${dis} onclick="setVal('pipeMode','full_cu_diel')">Full Cu + Diel.</button>
          </div>
        </div>
      </div>

      <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <span style="font-family:var(--mono);font-size:9.5px;color:#cfe2ff;">Test ANY chemistry — including the real 2014 Flint failure or the Partial Cu-Pb Galvanic Trap!</span>
        ${F.running
          ? `<span style="font-family:var(--mono);font-size:11px;font-weight:900;color:var(--gold);">AUDITING... ${Math.max(0, Math.ceil(F.runDur - F.runT))}s</span>`
          : `<button class="cta-glow" style="white-space:nowrap;" onclick="startAudit()">🚰 RUN 18s CITY-WIDE EPA AUDIT</button>`
        }
      </div>
    `;
  }

  function update(dt) {
    F.time += dt;
    const ch = calcChemistry();

    // Smoothly move scale health & Pb2+ concentration toward chemistry equilibrium
    const rate = F.running ? 0.55 : 0.35;
    F.scalePct += (ch.targetScale - F.scalePct) * Math.min(1, dt * rate);
    F.pbPpb += (ch.targetPb - F.pbPpb) * Math.min(1, dt * (rate * 1.15));
    F.ironRust += (ch.redWater - F.ironRust) * Math.min(1, dt * 0.7);

    // Spawn animated ions inside 300x pipe view!
    if (Math.random() < (F.pbPpb > 20 ? 0.65 : 0.25)) {
      const isPb = Math.random() < Math.min(0.85, F.pbPpb / 90);
      const isPO4 = !isPb && F.po4MgL > 1.2;
      F.ions.push({
        x: 685 + Math.random() * 540,
        y: isPb ? 166 : 210 + Math.random() * 90,
        vx: 45 + Math.random() * 60,
        vy: isPb ? 18 + Math.random() * 28 : (isPO4 ? -22 : (Math.random() - 0.5) * 18),
        type: isPb ? "Pb2+" : isPO4 ? "PO4" : "Cl-",
        life: 3.4
      });
    }
    for (let i = F.ions.length - 1; i >= 0; i--) {
      const p = F.ions[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt;
      if (p.x > 1245 || p.y < 145 || p.y > 350 || p.life <= 0) F.ions.splice(i, 1);
    }

    if (F.running) {
      F.runT += dt;
      F.pbLog.push({ t: F.runT, pb: F.pbPpb });
      if (F.pbLog.length > 140) F.pbLog.shift();
      if (F.runT >= F.runDur) finishAudit();
      renderWorkBay();
    }

    // Update HUD
    document.getElementById("hud-pb").textContent = Math.round(F.pbPpb) + " ppb";
    document.getElementById("hud-pb").style.color = F.pbPpb <= 15 ? "var(--teal)" : "var(--coral)";
    document.getElementById("hud-csmr").textContent = ch.csmr.toFixed(2);
    document.getElementById("fh-pb").textContent = `Tap Water Pb²⁺: ${F.pbPpb.toFixed(1)} ppb (EPA LIMIT: 15 ppb)`;
    document.getElementById("fh-pb").style.color = F.pbPpb <= 15 ? "var(--teal)" : "var(--coral)";
    document.getElementById("fh-scale").textContent = `Protective Pb₅(PO₄)₃OH Scale: ${Math.round(F.scalePct)}% (${F.scalePct > 70 ? "PASSIVATED!" : "STRIPPING!"})`;
    document.getElementById("tl-pb").textContent = F.pbPpb.toFixed(1) + " ppb";
    document.getElementById("tl-csmr").textContent = ch.csmr.toFixed(2);
    document.getElementById("tl-sc").textContent = Math.round(F.scalePct) + "%";

    const setLed = (id, ok) => {
      const el = document.getElementById(id);
      if (el) { el.style.background = ok ? "#2ee8a5" : "#ff4769"; el.style.color = ok ? "#2ee8a5" : "#ff4769"; }
    };
    setLed("led-po4", F.po4MgL >= 2.4 && F.pH >= 7.3 && F.pH <= 8.0);
    setLed("led-csmr", ch.csmr < 0.55);
    setLed("led-galv", F.pipeMode !== "partial_cu");
  }

  function drawScene() {
    ctx.clearRect(0, 0, W, H);
    const ch = calcChemistry();

    // Dark atmospheric Michigan skyline background
    const bgG = ctx.createLinearGradient(0, 0, 0, H);
    bgG.addColorStop(0, "#0b162e"); bgG.addColorStop(1, "#070c18");
    ctx.fillStyle = bgG; ctx.fillRect(0, 0, W, H);

    // ── LEFT PANEL: MUNICIPAL WATER PLANT -> IRON MAIN -> HOME TAP ──
    ctx.fillStyle = "rgba(12, 22, 46, 0.85)";
    ctx.strokeStyle = "rgba(56, 214, 255, 0.45)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(18, 62, 610, 382, 16); ctx.fill(); ctx.stroke();

    ctx.fillStyle = "#ffd166"; ctx.font = "bold 12px 'SF Mono', monospace"; ctx.textAlign = "left";
    ctx.fillText("FLINT DISTRIBUTION NETWORK // PLANT → IRON MAIN → HOME TAP", 36, 86);

    // Water color shifts from crystal blue (safe) to turbid rust-brown (high redWater / Pb)
    const rCol = Math.round(28 + F.ironRust * 165);
    const gCol = Math.round(168 - F.ironRust * 98);
    const bCol = Math.round(235 - F.ironRust * 195);
    const waterCol = `rgb(${rCol},${gCol},${bCol})`;

    // Source Tank (Directly Clickable Valve!)
    ctx.fillStyle = "#1e293b"; ctx.fillRect(42, 118, 134, 102);
    ctx.fillStyle = waterCol; ctx.fillRect(48, 146, 122, 68);
    ctx.strokeStyle = F.source === "lake_huron" ? "#2ee8a5" : "#38d6ff"; ctx.lineWidth = 2.4; ctx.strokeRect(42, 118, 134, 102);
    ctx.fillStyle = "#fff"; ctx.font = "bold 10.5px 'SF Mono', monospace"; ctx.textAlign = "center";
    ctx.fillText(F.source === "lake_huron" ? "LAKE HURON" : "FLINT RIVER", 109, 137);
    ctx.fillStyle = "#081224"; ctx.font = "bold 10.5px 'SF Mono', monospace"; ctx.fillText(`Cl⁻: ${ch.cl} mg/L`, 109, 178);
    ctx.fillStyle = "#ffd166"; ctx.font = "bold 8.5px 'SF Mono', monospace"; ctx.fillText("[CLICK TO SWAP]", 109, 206);

    // Coagulant & Orthophosphate Injector Box (Clickable Coagulant + Visual Dosing Bars!)
    ctx.fillStyle = "#162444"; ctx.fillRect(212, 118, 184, 102);
    ctx.strokeStyle = F.po4MgL >= 2.4 ? "#2ee8a5" : "#ff7058"; ctx.lineWidth = 2.2; ctx.strokeRect(212, 118, 184, 102);
    ctx.fillStyle = "#ffd166"; ctx.font = "bold 10.5px 'SF Mono', monospace"; ctx.fillText("TREATMENT PLANT", 304, 136);
    ctx.fillStyle = "#e2e8f0"; ctx.font = "bold 9.8px 'SF Mono', monospace";
    ctx.fillText(`Coag: ${F.coagulant === "alum" ? "Alum (SO₄²⁻)" : "FeCl₃ (Cl⁻!)"} ↻`, 304, 156);
    ctx.fillStyle = F.po4MgL >= 2.4 ? "#2ee8a5" : "#ff4769";
    ctx.fillText(`PO₄³⁻: ${F.po4MgL.toFixed(1)} mg/L · pH ${F.pH.toFixed(1)}`, 304, 176);
    ctx.fillStyle = ch.csmr > 0.55 ? "#ff7058" : "#2ee8a5";
    ctx.fillText(`CSMR = ${ch.csmr.toFixed(2)} (${ch.csmr < 0.55 ? "SAFE" : "HIGH!"})`, 304, 196);
    ctx.fillStyle = "#94a3b8"; ctx.font = "bold 8.5px 'SF Mono', monospace";
    ctx.fillText("[CLICK TO SWAP COAGULANT]", 304, 213);

    // Connecting pipes
    ctx.fillStyle = waterCol;
    ctx.fillRect(176, 160, 36, 16);
    ctx.fillRect(396, 160, 54, 16);

    // Residential Home & Drinking Glass!
    ctx.fillStyle = "#1e293b"; ctx.fillRect(450, 118, 158, 152);
    ctx.strokeStyle = F.pbPpb <= 15 ? "#2ee8a5" : "#ff4769"; ctx.lineWidth = 2.5;
    ctx.strokeRect(450, 118, 158, 152);
    ctx.fillStyle = "#fff"; ctx.font = "bold 11px 'SF Mono', monospace";
    ctx.fillText("RESIDENTIAL TAP", 529, 138);

    // Glass of water
    ctx.fillStyle = waterCol;
    ctx.fillRect(496, 168, 66, 68);
    ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 2.5;
    ctx.strokeRect(496, 155, 66, 82);
    ctx.fillStyle = F.pbPpb <= 15 ? "#2ee8a5" : "#ff4769";
    ctx.font = "bold 12px 'SF Mono', monospace";
    ctx.fillText(`${F.pbPpb.toFixed(1)} ppb Pb²⁺`, 529, 258);

    // Underground Service Line schematic showing Partial Cu-Pb Galvanic Couple!
    ctx.fillStyle = "#2b211a"; ctx.fillRect(42, 290, 566, 134);
    ctx.fillStyle = "#94a3b8"; ctx.font = "bold 10px 'SF Mono', monospace"; ctx.textAlign = "left";
    ctx.fillText("UNDERGROUND SERVICE LINE (CITY MAIN → HOUSE):", 56, 312);

    if (F.pipeMode === "old_pb") {
      ctx.fillStyle = "#64748b"; ctx.fillRect(58, 336, 530, 32);
      ctx.fillStyle = "#fff"; ctx.textAlign = "center";
      ctx.fillText("1920s LEAD SERVICE LINE (Pb) — relies on Pb₅(PO₄)₃OH passivation scale!", 323, 356);
    } else if (F.pipeMode === "partial_cu") {
      // Left half Copper, Right half Lead -> flashing Galvanic Spark!
      ctx.fillStyle = "#d97706"; ctx.fillRect(58, 336, 265, 32);
      ctx.fillStyle = "#64748b"; ctx.fillRect(323, 336, 265, 32);
      ctx.fillStyle = "#fff"; ctx.textAlign = "center";
      ctx.fillText("NEW COPPER (CATHODE +)", 190, 356);
      ctx.fillText("OLD LEAD (ANODE − DISSOLVING!)", 455, 356);
      // Flashing galvanic junction spark!
      ctx.strokeStyle = "#ff4769"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.arc(323, 352, 16 + Math.sin(F.time * 14) * 5, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = "#ff9eb0"; ctx.font = "bold 10.5px 'SF Mono', monospace";
      ctx.fillText("⚡ GALVANIC COUPLE (Cu/Pb): e⁻ flows Pb → Cu, DOUBLING Pb²⁺ leaching!", 323, 398);
    } else {
      ctx.fillStyle = "#d97706"; ctx.fillRect(58, 336, 530, 32);
      ctx.fillStyle = "#2ee8a5"; ctx.fillRect(318, 332, 12, 40);
      ctx.fillStyle = "#fff"; ctx.textAlign = "center";
      ctx.fillText("FULL COPPER REPLACEMENT + PTFE DIELECTRIC UNION (ZERO LEAD!)", 323, 356);
    }

    // ── RIGHT PANEL: 300× ZOOMED LEAD PIPE INNER SCALE CROSS-SECTION! ──
    const rx = 648, ry = 62, rw = 612, rh = 382;
    ctx.fillStyle = "rgba(8, 16, 36, 0.94)";
    ctx.strokeStyle = F.scalePct > 70 ? "rgba(46, 232, 165, 0.7)" : "rgba(255, 71, 105, 0.75)";
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.roundRect(rx, ry, rw, rh, 16); ctx.fill(); ctx.stroke();

    ctx.fillStyle = "#ffd166"; ctx.font = "bold 11.5px 'SF Mono', monospace"; ctx.textAlign = "left";
    ctx.fillText("300× PIPE MICROSCOPE // Pb₅(PO₄)₃OH SCALE", rx + 18, ry + 24);

    // Top Lead Metal Pipe Wall (y = 104 .. 148)
    ctx.fillStyle = F.pipeMode === "full_cu_diel" ? "#b45309" : "#475569";
    ctx.fillRect(rx + 18, 104, rw - 36, 44);
    ctx.fillStyle = "#f8fafc"; ctx.font = "bold 11px 'SF Mono', monospace";
    ctx.fillText(F.pipeMode === "full_cu_diel" ? "COPPER PIPE WALL (Cu — Lead Removed)" : "LEAD SERVICE PIPE METAL WALL — Pb(s)", rx + 32, 130);

    // Protective Mineral Scale Layer (y = 148 .. 176) — fractures and disappears as scalePct drops!
    const scaleH = 26 * (F.scalePct / 100);
    const segs = 24;
    const segW = (rw - 36) / segs;
    for (let i = 0; i < segs; i++) {
      const intact = ((i * 37 + 13) % 100) < F.scalePct;
      if (intact) {
        ctx.fillStyle = F.po4MgL >= 2.0 ? "#2ee8a5" : "#d4a373";
        ctx.fillRect(rx + 18 + i * segW + 1, 148, segW - 2, Math.max(6, scaleH));
      } else {
        // Exposed pit crater on bare Pb wall!
        ctx.fillStyle = "#ff4769";
        ctx.beginPath(); ctx.arc(rx + 18 + i * segW + segW / 2, 148, 5, 0, Math.PI); ctx.fill();
      }
    }

    // Flowing water channel inside pipe (y = 174 .. 356)
    ctx.fillStyle = waterCol; ctx.globalAlpha = 0.28;
    ctx.fillRect(rx + 18, 174, rw - 36, 182);
    ctx.globalAlpha = 1;

    // Bottom Lead Wall (y = 356 .. 400)
    ctx.fillStyle = F.pipeMode === "full_cu_diel" ? "#b45309" : "#475569";
    ctx.fillRect(rx + 18, 356, rw - 36, 44);
    ctx.fillStyle = "#f8fafc";
    ctx.fillText(F.scalePct > 70 ? "INTACT HYDROXYLPYROMORPHITE BARRIER: Pb₅(PO₄)₃OH(s)" : "SCALE STRIPPED! Cl⁻ ATTACKING BARE Pb → Pb²⁺(aq)!", rx + 32, 382);

    // Animated Pb2+, PO4^3-, Cl- ions inside the pipe!
    F.ions.forEach(p => {
      const col = p.type === "Pb2+" ? "#ff4769" : p.type === "PO4" ? "#2ee8a5" : "#ffd166";
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.type === "Pb2+" ? 9 : 7, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#04101c"; ctx.font = "bold 8px 'SF Mono', monospace"; ctx.textAlign = "center";
      ctx.fillText(p.type === "Pb2+" ? "Pb²⁺" : p.type === "PO4" ? "PO₄" : "Cl⁻", p.x, p.y + 3);
    });

    // Legend + live pH/PO4 chemistry explanation inside pipe footer!
    ctx.textAlign = "left"; ctx.font = "bold 9.8px 'SF Mono', monospace";
    ctx.fillStyle = "#ff4769"; ctx.fillText("● Pb²⁺ Lead", rx + 20, 418);
    ctx.fillStyle = "#2ee8a5"; ctx.fillText("● PO₄³⁻ Healer", rx + 126, 418);
    ctx.fillStyle = "#ffd166"; ctx.fillText("● Cl⁻ Chloride", rx + 252, 418);
    ctx.fillStyle = (F.pH >= 7.3 && F.pH <= 8.0 && F.po4MgL >= 2.4) ? "#6ef7c7" : "#ff9eb0";
    ctx.fillText(
      (F.pH < 7.2) ? "WHY pH MATTERS: Acid H⁺ dissolves Pb scale!" :
      (F.po4MgL < 2.4) ? "NEED PO₄³⁻: Precipitates Pb₅(PO₄)₃OH barrier!" :
      "✓ pH 7.4–7.8 + PO₄³⁻ locks Pb²⁺ into solid scale!",
      rx + 20, 436
    );
  }

  // Direct Canvas Clicks on Flint Plant Valves, Coagulant Drum & Underground Service Line!
  cv.addEventListener("pointerdown", e => {
    if (!F.started || F.running) return;
    const r = cv.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W;
    const y = ((e.clientY - r.top) / r.height) * H;
    if (x >= 42 && x <= 176 && y >= 118 && y <= 220) {
      setVal("source", F.source === "flint_river" ? "lake_huron" : "flint_river");
    } else if (x >= 212 && x <= 396 && y >= 118 && y <= 220) {
      setVal("coagulant", F.coagulant === "fecl3" ? "alum" : "fecl3");
    } else if (x >= 42 && x <= 608 && y >= 290 && y <= 424) {
      const next = F.pipeMode === "old_pb" ? "partial_cu" : (F.pipeMode === "partial_cu" ? "full_cu_diel" : "old_pb");
      setVal("pipeMode", next);
    }
  });
  cv.addEventListener("pointermove", e => {
    if (!F.started || F.running) { cv.style.cursor = "default"; return; }
    const r = cv.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W;
    const y = ((e.clientY - r.top) / r.height) * H;
    const hit = (x >= 42 && x <= 176 && y >= 118 && y <= 220) ||
                (x >= 212 && x <= 396 && y >= 118 && y <= 220) ||
                (x >= 42 && x <= 608 && y >= 290 && y <= 424);
    cv.style.cursor = hit ? "pointer" : "default";
  });

  function drawScope() {
    const sw = sCv.width, sh = sCv.height;
    sctx.clearRect(0, 0, sw, sh);
    sctx.fillStyle = "#041214"; sctx.fillRect(0, 0, sw, sh);
    const pad = { l: 48, r: 16, t: 24, b: 28 };
    const pw = sw - pad.l - pad.r, ph = sh - pad.t - pad.b;
    const ch = calcChemistry();

    if (F.scope === "pb_time") {
      // Grid & Y-axis ticks (0..180 ppb)
      for (let ppb = 0; ppb <= 180; ppb += 60) {
        const yy = pad.t + ph - (ppb / 180) * ph;
        sctx.strokeStyle = "rgba(130,220,195,0.14)";
        sctx.beginPath(); sctx.moveTo(pad.l, yy); sctx.lineTo(sw - pad.r, yy); sctx.stroke();
        sctx.fillStyle = "#9bd4c8"; sctx.font = "bold 9px 'SF Mono', monospace"; sctx.textAlign = "right";
        sctx.fillText(String(ppb), pad.l - 5, yy + 3);
      }
      sctx.strokeStyle = "#52b89a"; sctx.lineWidth = 1.4;
      sctx.beginPath(); sctx.moveTo(pad.l, pad.t); sctx.lineTo(pad.l, pad.t + ph); sctx.lineTo(pad.l + pw, pad.t + ph); sctx.stroke();

      sctx.fillStyle = "#ffd166"; sctx.font = "bold 10px 'SF Mono', monospace"; sctx.textAlign = "left";
      sctx.fillText("RESIDENTIAL TAP Pb²⁺ (ppb) vs EPA 15 ppb ACTION LEVEL", pad.l, 15);
      // EPA 15 ppb dashed line
      const y15 = pad.t + ph - (15 / 180) * ph;
      sctx.strokeStyle = "#2ee8a5"; sctx.setLineDash([5, 4]); sctx.lineWidth = 1.8;
      sctx.beginPath(); sctx.moveTo(pad.l, y15); sctx.lineTo(sw - pad.r, y15); sctx.stroke();
      sctx.setLineDash([]);
      sctx.fillStyle = "#2ee8a5"; sctx.font = "bold 9.5px 'SF Mono', monospace"; sctx.textAlign = "right";
      sctx.fillText("EPA SAFE LIMIT: 15 ppb", sw - pad.r - 4, y15 - 5);

      if (F.pbLog.length > 1) {
        sctx.strokeStyle = F.pbPpb <= 15 ? "#2ee8a5" : "#ff4769"; sctx.lineWidth = 2.6;
        sctx.beginPath();
        F.pbLog.forEach((pt, idx) => {
          const x = pad.l + (pt.t / F.runDur) * pw;
          const y = pad.t + ph - (Math.min(180, pt.pb) / 180) * ph;
          if (idx === 0) sctx.moveTo(x, y); else sctx.lineTo(x, y);
        });
        sctx.stroke();
      } else {
        const yNow = pad.t + ph - (Math.min(180, F.pbPpb) / 180) * ph;
        sctx.fillStyle = F.pbPpb <= 15 ? "rgba(46,232,165,0.45)" : "rgba(255,71,105,0.45)";
        sctx.fillRect(pad.l + 18, yNow, pw - 36, pad.t + ph - yNow);
        sctx.fillStyle = "#fff"; sctx.font = "bold 11px 'SF Mono', monospace"; sctx.textAlign = "center";
        sctx.fillText(`Current Equilibrium: ${F.pbPpb.toFixed(1)} ppb Pb²⁺`, pad.l + pw / 2, Math.max(pad.t + 16, yNow - 6));
      }
      sctx.fillStyle = "#9bd4c8"; sctx.font = "bold 9px 'SF Mono', monospace"; sctx.textAlign = "center";
      sctx.fillText("City-Wide EPA Audit Time (0 → 18 s)", pad.l + pw / 2, sh - 6);

    } else if (F.scope === "pourbaix") {
      // ULTRA-READABLE LEAD SOLUBILITY vs pH CURVE (Shows WHY pH 7.4–7.8 + PO4^3- stops Pb leaching!)
      const phMin = 6.4, phMax = 8.6;
      const px = v => pad.l + ((v - phMin) / (phMax - phMin)) * pw;
      const py = ppb => pad.t + ph - (Math.min(180, Math.max(0, ppb)) / 180) * ph;

      // Grid & ticks
      for (let v = 6.5; v <= 8.51; v += 0.5) {
        sctx.strokeStyle = "rgba(130,220,195,0.14)";
        sctx.beginPath(); sctx.moveTo(px(v), pad.t); sctx.lineTo(px(v), pad.t + ph); sctx.stroke();
        sctx.fillStyle = "#9bd4c8"; sctx.font = "bold 9px 'SF Mono', monospace"; sctx.textAlign = "center";
        sctx.fillText(v.toFixed(1), px(v), pad.t + ph + 12);
      }
      for (let ppb = 0; ppb <= 180; ppb += 60) {
        sctx.strokeStyle = "rgba(130,220,195,0.14)";
        sctx.beginPath(); sctx.moveTo(pad.l, py(ppb)); sctx.lineTo(sw - pad.r, py(ppb)); sctx.stroke();
        sctx.fillStyle = "#9bd4c8"; sctx.textAlign = "right";
        sctx.fillText(String(ppb), pad.l - 5, py(ppb) + 3);
      }

      // Highlighted Green Sweet-Spot Passivation Trough (pH 7.4..7.8)
      sctx.fillStyle = "rgba(46,232,165,0.16)";
      sctx.fillRect(px(7.35), pad.t, px(7.95) - px(7.35), ph);

      // EPA 15 ppb safe threshold line
      sctx.strokeStyle = "#2ee8a5"; sctx.setLineDash([4, 3]); sctx.lineWidth = 1.5;
      sctx.beginPath(); sctx.moveTo(pad.l, py(15)); sctx.lineTo(sw - pad.r, py(15)); sctx.stroke();
      sctx.setLineDash([]);

      // Curve 1 (Dashed Coral): NO Orthophosphate (high Pb2+ everywhere!)
      const solNoPO4 = v => Math.min(176, 52 + Math.pow(Math.max(0, 7.6 - v), 2) * 145 + Math.pow(Math.max(0, v - 7.8), 2) * 75);
      // Curve 2 (Solid Teal): WITH >= 2.5 mg/L PO4^3- (drops Pb2+ into insoluble Pb5(PO4)3OH trough < 15 ppb!)
      const solWithPO4 = v => Math.min(165, 7.5 + Math.pow(Math.max(0, 7.45 - v), 2) * 135 + Math.pow(Math.max(0, v - 7.95), 2) * 95);

      sctx.strokeStyle = "#ff7058"; sctx.lineWidth = 2.0; sctx.setLineDash([5, 4]);
      sctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const v = phMin + (i / 40) * (phMax - phMin);
        if (i === 0) sctx.moveTo(px(v), py(solNoPO4(v))); else sctx.lineTo(px(v), py(solNoPO4(v)));
      }
      sctx.stroke(); sctx.setLineDash([]);

      sctx.strokeStyle = "#2ee8a5"; sctx.lineWidth = 2.4;
      sctx.beginPath();
      for (let i = 0; i <= 40; i++) {
        const v = phMin + (i / 40) * (phMax - phMin);
        if (i === 0) sctx.moveTo(px(v), py(solWithPO4(v))); else sctx.lineTo(px(v), py(solWithPO4(v)));
      }
      sctx.stroke();

      // Current operating point dot!
      const ox = px(Math.max(phMin, Math.min(phMax, F.pH)));
      const oy = py(F.pbPpb);
      sctx.fillStyle = F.pbPpb <= 15 ? "#2ee8a5" : "#ffd166";
      sctx.beginPath(); sctx.arc(ox, oy, 6, 0, Math.PI * 2); sctx.fill();
      sctx.strokeStyle = "#fff"; sctx.lineWidth = 2; sctx.stroke();

      // Crisp labels explaining WHY pH 7.4-7.8 works!
      sctx.strokeStyle = "#52b89a"; sctx.lineWidth = 1.4;
      sctx.beginPath(); sctx.moveTo(pad.l, pad.t); sctx.lineTo(pad.l, pad.t + ph); sctx.lineTo(pad.l + pw, pad.t + ph); sctx.stroke();
      sctx.fillStyle = "#ffd166"; sctx.font = "bold 9.8px 'SF Mono', monospace"; sctx.textAlign = "left";
      sctx.fillText("WHY pH 7.4–7.8 + PO₄³⁻ WORKS (Pb SOLUBILITY vs pH)", pad.l, 15);
      sctx.fillStyle = "#ff9eb0"; sctx.font = "bold 8.8px 'SF Mono', monospace";
      sctx.fillText("Acid H⁺ eats scale!", pad.l + 6, pad.t + 14);
      sctx.fillStyle = "#ff7058"; sctx.textAlign = "right";
      sctx.fillText("No PO₄³⁻ (dashed)", sw - pad.r - 4, pad.t + 26);
      sctx.fillStyle = "#6ef7c7"; sctx.textAlign = "center";
      sctx.fillText("Pb₅(PO₄)₃OH", px(7.65), pad.t + ph - 22);
      sctx.fillStyle = "#9bd4c8"; sctx.fillText("Water pH (Sweet Spot = 7.4–7.8)", pad.l + pw / 2, sh - 4);
    } else {
      sctx.strokeStyle = "#52b89a"; sctx.lineWidth = 1.4;
      sctx.beginPath(); sctx.moveTo(pad.l, pad.t); sctx.lineTo(pad.l, pad.t + ph); sctx.lineTo(pad.l + pw, pad.t + ph); sctx.stroke();
      sctx.fillStyle = "#ffd166"; sctx.font = "bold 10px 'SF Mono', monospace"; sctx.textAlign = "left";
      sctx.fillText("LARSON-SKOLD CSMR ([Cl⁻]/[SO₄²⁻]) — SAFE < 0.50", pad.l, 15);
      const ySafe = pad.t + ph - (0.5 / 2.2) * (ph - 12);
      sctx.strokeStyle = "#2ee8a5"; sctx.setLineDash([4, 3]);
      sctx.beginPath(); sctx.moveTo(pad.l, ySafe); sctx.lineTo(sw - pad.r, ySafe); sctx.stroke();
      sctx.setLineDash([]);
      const bars = [
        { lbl: "Lake Huron", val: 0.42, col: "#2ee8a5" },
        { lbl: "Your Mix", val: ch.csmr, col: ch.csmr < 0.55 ? "#38d6ff" : "#ff4769" },
        { lbl: "2014 Flint", val: 1.60, col: "#ff7058" }
      ];
      bars.forEach((b, i) => {
        const bx = pad.l + 32 + i * 124;
        const bh = Math.min(ph - 14, (b.val / 2.2) * (ph - 14));
        sctx.fillStyle = b.col; sctx.fillRect(bx, pad.t + ph - bh, 60, bh);
        sctx.fillStyle = "#fff"; sctx.font = "bold 10px 'SF Mono', monospace"; sctx.textAlign = "center";
        sctx.fillText(b.val.toFixed(2), bx + 30, pad.t + ph - bh - 5);
        sctx.fillStyle = "#cfe2ff"; sctx.fillText(b.lbl, bx + 30, sh - 7);
      });
    }
  }

  function drawWave() {
    wctx.clearRect(0, 0, wCv.width, wCv.height);
    wctx.strokeStyle = F.pbPpb <= 15 ? "#2ee8a5" : "#ff7058"; wctx.lineWidth = 1.6;
    wctx.beginPath();
    for (let x = 0; x < wCv.width; x += 4) {
      const y = wCv.height / 2 + Math.sin(x * 0.09 + F.time * 6) * (F.running ? 7 : 3);
      if (x === 0) wctx.moveTo(x, y); else wctx.lineTo(x, y);
    }
    wctx.stroke();
  }

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    drawScene();
    drawScope();
    drawWave();
    requestAnimationFrame(loop);
  }
  renderWorkBay();
  requestAnimationFrame(loop);
})();
