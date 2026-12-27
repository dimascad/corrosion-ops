// =============================================================================
// CORROSION OPS // MISSION 07: NASA Glenn Orbital Thermal Shield (DEEP REBUILD)
// - ZERO SPOILERS: 6 candidate metals start UNTESTED; fire 2.5s Arc-Jet Coupon
//   burns to experimentally measure PBR (V_ox/V_m) and oxide failure mode!
// - REAL MULTI-VARIABLE TRADE-OFFS: 420 kg Payload Mass Cap, Wall Thickness
//   (2–6 mm), YSZ Ceramic TBC Thickness (0–450 µm), MCrAlY Bond Coat, Yttrium!
// - UNRESTRICTED LAUNCH: Launch ANY build (even terrible ones!) into Mach-22
//   re-entry, steer Pitch Angle (W/S) through Mach-16 peak heating, witness 5
//   distinct physical failure animations, and diagnose via Forensic Autopsy!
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

  const bgImg = new Image(); let bgReady = false;
  bgImg.onload = () => { bgReady = true; };
  bgImg.src = "../assets/m07_orbital_bg.jpg";

  window.toggleTime = () => fx.toggleTime("btn-time");

  // 6 real candidate high-temperature engineering materials (real physics & trade-offs!)
  const ALLOYS = {
    mg: {
      name: "AZ31 Magnesium", short: "Mg Alloy", oxide: "MgO", pbr: 0.81,
      density: 1.74, baseKgPerMm: 22, kpRef: 2.6, volTemp: 9999, meltC: 650,
      col: "#94a3b8", mode: "porous",
      summary: "Ultra-lightweight, but PBR = 0.81 (< 1) creates a porous, cracked MgO film that lets O₂ rush straight to bare metal (linear burn-through!)."
    },
    nb: {
      name: "C-103 Niobium", short: "Nb Refractory", oxide: "Nb₂O₅", pbr: 2.68,
      density: 8.57, baseKgPerMm: 88, kpRef: 2.2, volTemp: 9999, meltC: 2470,
      col: "#c084fc", mode: "spalling",
      summary: "High melting point, but PBR = 2.68 (> 2) swells violently in volume — compressive stress buckles and pops glowing Nb₂O₅ flakes straight off!"
    },
    w: {
      name: "Pure Tungsten", short: "Tungsten (W)", oxide: "WO₃", pbr: 3.35,
      density: 19.3, baseKgPerMm: 160, kpRef: 2.8, volTemp: 820, meltC: 3422,
      col: "#64748b", mode: "volatile",
      summary: "Highest melting point of any metal — BUT massive density breaks payload mass AND WO₃ sublimes into yellow toxic gas above 820 °C!"
    },
    ss304: {
      name: "304 Stainless", short: "304 SS", oxide: "FeCr₂O₄", pbr: 2.02,
      density: 8.00, baseKgPerMm: 82, kpRef: 0.95, volTemp: 1080, meltC: 1400,
      col: "#cbd5e1", mode: "breakaway",
      summary: "Cheap and familiar, but PBR = 2.02 sits on the spallation cliff — above 960 °C chromium depletes and breakaway iron oxidation tears through!"
    },
    nicr: {
      name: "Ni-20Cr (Nichrome)", short: "Ni-20Cr", oxide: "Cr₂O₃", pbr: 2.07,
      density: 8.40, baseKgPerMm: 84, kpRef: 0.42, volTemp: 1030, meltC: 1400,
      col: "#38d6ff", mode: "chromia",
      summary: "Strong parabolic Cr₂O₃ former up to ~1,000 °C — BUT above 1,030 °C in fast oxidizing plasma, Cr₂O₃ converts to volatile CrO₃(g) vapor unless cooled with thick TBC!"
    },
    nicral: {
      name: "Ni-Cr-Al Superalloy", short: "Ni-Cr-Al", oxide: "α-Al₂O₃", pbr: 1.28,
      density: 8.10, baseKgPerMm: 80, kpRef: 0.14, volTemp: 1450, meltC: 1380,
      col: "#2ee8a5", mode: "parabolic",
      summary: "Dense, slow-growing parabolic α-Al₂O₃ (PBR = 1.28, right in the 1–2 golden zone!). Pair with YSZ Thermal Barrier + Bond Coat/Yttrium to survive Mach-16 thermal shock."
    }
  };

  const O = {
    started: false,
    mode: "bench",      // "bench" | "arcjet" | "flight" | "failing" | "ended"
    scope: "kinetics",
    time: 0,

    // Discovery Lab Notebook (starts empty — players learn by testing!)
    tested: {},         // { [alloyId]: true }
    arcTimer: 0,
    arcDur: 2.4,

    // Player Engineering Configuration (Real trade-offs!)
    alloy: "mg",
    wallMm: 3.5,        // 2.0 .. 5.5 mm
    tbcUm: 0,           // 0 .. 450 µm YSZ ceramic thermal barrier
    bondCoat: false,    // MCrAlY bond coat (+20 kg) — absorbs CTE mismatch for TBC >= 180 µm
    yttrium: false,     // 0.1 wt% Reactive Yttrium pegging (+4 kg) — stops cyclic oxide spallation

    // Live Re-Entry Flight State
    flightT: 0,
    flightDur: 24,
    pitchDeg: 0,        // -15 (steep/hot/fast) .. +15 (shallow/cool/long)
    targetPitch: 0,     // Dynamic corridor target shifting during Mach-22 -> Mach-4 glide!
    mach: 22.0,
    metalLossMm: 0,
    tbcIntact: true,
    tbcShockDone: false,
    metalTempC: 25,
    flightLog: [],      // [{ t, lossMm, tempC, mach }] for Forensic Autopsy plot!
    failMode: null,     // "porous" | "spall" | "volatile" | "tbc_delam" | "overweight"
    failTimer: 0,
    debris: [],
    vapors: []
  };

  const MASS_CAP = 420; // kg orbital shroud payload budget!

  function calcMassKg() {
    const al = ALLOYS[O.alloy];
    const metalKg = al.baseKgPerMm * O.wallMm;
    const tbcKg = (O.tbcUm / 100) * 14.5;
    const extraKg = (O.bondCoat ? 20 : 0) + (O.yttrium ? 4 : 0);
    return Math.round(metalKg + tbcKg + extraKg);
  }

  function calcMetalTempC(plasmaTempC) {
    // YSZ TBC drops substrate temp proportionally to thickness (up to -265 °C at 400 µm) if intact!
    const tbcDrop = O.tbcIntact ? Math.min(280, O.tbcUm * 0.68) : 0;
    return Math.max(25, Math.round(plasmaTempC - tbcDrop));
  }

  function evaluateInstant(plasmaTempC = 1140) {
    const al = ALLOYS[O.alloy];
    const massKg = calcMassKg();
    const overweight = massKg > MASS_CAP;
    const tempC = calcMetalTempC(plasmaTempC);
    // Arrhenius kinetics factor: k_p(T) rises steeply above 900 °C!
    const arrh = Math.exp(0.0085 * (tempC - 920));
    const isVolatile = tempC >= al.volTemp;
    const isPorous = al.mode === "porous";
    const isSpalling = al.mode === "spalling" || (al.mode === "breakaway" && tempC > 970);
    const isParabolic = (al.mode === "parabolic" || (al.mode === "chromia" && !isVolatile)) && !isSpalling;
    return { al, massKg, overweight, tempC, arrh, isVolatile, isPorous, isSpalling, isParabolic };
  }

  function say(html) { document.getElementById("comms-msg").innerHTML = html; }

  window.beginMission = function () {
    CorrAudio.sfxWake();
    O.started = true;
    document.getElementById("ov-start").classList.add("hidden");
    renderWorkBay();
    say(`<b>NASA Glenn Arc-Jet Bench Online.</b> Pick any candidate metal below and fire a <b>2.5s Arc-Jet Coupon Test</b> to measure its real PBR &amp; oxide behavior — or launch any build straight into orbital re-entry!`);
    if (window.CorrChars) {
      CorrChars.show("glenn", "<b>Welcome to NASA Glenn in Cleveland, Ohio!</b> Before we fly off Earth, test these six candidate metals in the Arc-Jet torch to discover their real Pilling-Bedworth Ratios — or launch any build and see what happens!", "cheer", 8500);
    }
  };

  window.setScope = function (m) {
    O.scope = m; CorrAudio.sfxView();
    ["kinetics", "pbr", "arrhenius"].forEach(k => document.getElementById("st-" + k).classList.toggle("active", k === m));
  };

  window.pickAlloy = function (id) {
    if (O.mode === "flight" || O.mode === "failing") return;
    O.alloy = id; O.mode = "bench"; O.metalLossMm = 0; O.tbcIntact = true;
    CorrAudio.sfxPick();
    renderWorkBay();
    const al = ALLOYS[id];
    if (O.tested[id]) {
      say(`<b>${al.name}</b> (Lab Record: Oxide <b>${al.oxide}</b>, PBR = <b>${al.pbr}</b>). ${al.summary}`);
    } else {
      say(`<b>${al.name}</b> mounted (${calcMassKg()} kg total). Oxide behavior is <b>unknown</b> — fire the <b>Arc-Jet Coupon Torch</b> to measure its Pilling-Bedworth Ratio, or launch and see what happens!`);
    }
  };

  window.setWall = function (v) {
    if (O.mode === "flight" || O.mode === "failing") return;
    O.wallMm = parseFloat(v);
    document.getElementById("lbl-wall").textContent = `${O.wallMm.toFixed(1)} mm`;
    updateMassHud();
  };

  window.setTbc = function (v) {
    if (O.mode === "flight" || O.mode === "failing") return;
    O.tbcUm = parseInt(v, 10);
    document.getElementById("lbl-tbc").textContent = `${O.tbcUm} µm`;
    updateMassHud();
  };

  window.toggleExtra = function (prop) {
    if (O.mode === "flight" || O.mode === "failing") return;
    O[prop] = !O[prop];
    CorrAudio.sfxInstall();
    renderWorkBay();
  };

  window.fireArcJet = function () {
    if (O.mode === "flight" || O.mode === "failing") return;
    O.mode = "arcjet";
    O.arcTimer = 0;
    O.metalLossMm = 0;
    O.tbcIntact = true;
    O.debris = []; O.vapors = [];
    CorrAudio.sfxScan();
    say(`<b>🔥 ARC-JET COUPON BURN ACTIVE (1,120 °C O₂ Plasma)!</b> Watch the 500× oxide microscope on the right to see how <b>${ALLOYS[O.alloy].name}</b> responds!`);
    renderWorkBay();
  };

  window.trimPitch = function (delta) {
    O.pitchDeg = Math.max(-15, Math.min(15, O.pitchDeg + delta));
    const el = document.getElementById("lbl-pitch");
    if (el) el.textContent = `${O.pitchDeg >= 0 ? "+" : ""}${O.pitchDeg}°`;
  };

  window.launchReentry = function () {
    // NEVER BLOCK A BAD DESIGN! Let ANY build launch and fail spectacularly so players learn!
    O.mode = "flight";
    O.flightT = 0;
    O.pitchDeg = 0;
    O.mach = 22.0;
    O.metalLossMm = 0;
    O.tbcIntact = true;
    O.tbcShockDone = false;
    O.failMode = null;
    O.flightLog = [];
    O.debris = []; O.vapors = [];
    document.getElementById("step-1").className = "st-chip done";
    document.getElementById("step-2").className = "st-chip done";
    document.getElementById("step-3").className = "st-chip active";
    document.getElementById("pitch-overlay").classList.add("show");
    document.getElementById("lbl-pitch").textContent = "0°";
    CorrAudio.sfxDiveStart();
    renderWorkBay();

    const massKg = calcMassKg();
    if (massKg > MASS_CAP) {
      say(`<b>⚠ OVERWEIGHT LAUNCH (${massKg} kg > ${MASS_CAP} kg)!</b> Heavy shroud is plunging steeply into scorching Mach-22 plasma — hold on!`);
    } else {
      say(`<b>🚀 MACH-22 ORBITAL RE-ENTRY ACTIVE!</b> Use <b>W / S</b> (or Nose Up/Down) to hold the green glide corridor through Mach-16 peak heating!`);
    }
  };

  window.returnToBench = function () {
    document.getElementById("ov-end").classList.add("hidden");
    document.getElementById("pitch-overlay").classList.remove("show");
    O.mode = "bench";
    O.metalLossMm = 0;
    O.tbcIntact = true;
    O.debris = []; O.vapors = [];
    document.getElementById("step-3").className = "st-chip";
    document.getElementById("step-2").className = "st-chip active";
    renderWorkBay();
  };

  window.toggleAudio = function () {
    const n = !CorrAudio.isEnabled(); if (!n) CorrAudio.sfxClosePanel();
    CorrAudio.setEnabled(n); if (n) CorrAudio.sfxWake();
    const b = document.getElementById("btn-audio"); b.textContent = n ? "AUDIO: ON" : "AUDIO: OFF"; b.classList.toggle("off", !n);
  };
  window.toggleVoice = function () {
    const n = !CorrAudio.isVoiceOn(); CorrAudio.setVoice(n);
    const b = document.getElementById("btn-voice"); b.textContent = n ? "VOICE: ON" : "VOICE: OFF"; b.classList.toggle("off", !n);
  };

  window.addEventListener("keydown", e => {
    if (!O.started || window.__CORR_MODAL_OPEN__ || (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))) return;
    const k = e.key.toLowerCase();
    if (k === "t") toggleTime();
    if (O.mode === "flight") {
      if (k === "w" || e.key === "ArrowUp")   trimPitch(+3);
      if (k === "s" || e.key === "ArrowDown") trimPitch(-3);
    }
  });

  function updateMassHud() {
    const kg = calcMassKg();
    const el = document.getElementById("hud-mass");
    if (el) { el.textContent = `${kg} / ${MASS_CAP} kg`; el.style.color = kg > MASS_CAP ? "var(--danger)" : "var(--teal)"; }
    const led = document.getElementById("led-mass");
    if (led) led.style.background = kg > MASS_CAP ? "#ff4769" : "#2ee8a5";
  }

  function renderWorkBay() {
    const al = ALLOYS[O.alloy];
    const kg = calcMassKg();
    updateMassHud();
    const inFlight = O.mode === "flight" || O.mode === "failing";

    document.getElementById("work-bay").innerHTML = `
      <div class="bay-hdr">
        <span>NASA GLENN SHROUD DESIGN BENCH // ${Object.keys(O.tested).length}/6 COUPONS TESTED</span>
        <span style="font-family:var(--mono);font-size:10px;color:${kg > MASS_CAP ? 'var(--danger)' : 'var(--teal)'};">MASS: ${kg} / ${MASS_CAP} kg</span>
      </div>
      <div class="ctrl-grid">
        <div class="ctrl-card">
          <div class="ctrl-top">Candidate High-Temp Alloys <span>${O.tested[O.alloy] ? `${al.oxide} · PBR ${al.pbr}` : "UNTESTED"}</span></div>
          <div class="alloy-grid">
            ${Object.keys(ALLOYS).map(k => {
              const a = ALLOYS[k];
              const known = O.tested[k];
              const good = a.pbr >= 1.0 && a.pbr <= 2.0;
              const tagCls = !known ? "unk" : good ? "ok" : "bad";
              const tagTxt = !known ? "? TEST ME" : `PBR ${a.pbr} (${a.oxide})`;
              return `<button class="alloy-btn ${O.alloy===k?'sel':''}" ${inFlight?'disabled':''} onclick="pickAlloy('${k}')">${a.short}<span class="tag ${tagCls}">${tagTxt}</span></button>`;
            }).join("")}
          </div>
          <div style="display:flex;gap:5px;margin-top:3px;">
            <button class="tactile-btn" style="flex:1;padding:5px 7px;border-color:var(--gold);color:var(--gold);" ${inFlight?'disabled':''} onclick="fireArcJet()">
              ${O.mode === "arcjet" ? "🔥 ARC-JET BURNING..." : "🔥 FIRE 2.5s ARC-JET COUPON TEST"}
            </button>
          </div>
        </div>

        <div class="ctrl-card cool">
          <div class="ctrl-top">Wall Thickness &amp; YSZ Ceramic TBC <span>Mass vs. Heat</span></div>
          <div style="display:flex;justify-content:space-between;font-family:var(--mono);font-size:9.2px;color:#cfe2ff;">
            <span>Alloy Wall Thickness</span><strong id="lbl-wall" style="color:var(--gold);">${O.wallMm.toFixed(1)} mm</strong>
          </div>
          <input class="lcars-range" type="range" min="2.0" max="5.5" step="0.1" value="${O.wallMm}" ${inFlight?'disabled':''} oninput="setWall(this.value)" />
          <div style="display:flex;justify-content:space-between;font-family:var(--mono);font-size:9.2px;color:#cfe2ff;margin-top:2px;">
            <span>YSZ Ceramic TBC (Thermal Drop)</span><strong id="lbl-tbc" style="color:var(--cyan);">${O.tbcUm} µm</strong>
          </div>
          <input class="lcars-range" type="range" min="0" max="450" step="25" value="${O.tbcUm}" ${inFlight?'disabled':''} oninput="setTbc(this.value)" />
          <div style="display:flex;gap:4px;margin-top:3px;">
            <button class="tactile-btn ${O.bondCoat?'good':''}" style="flex:1;padding:4px 5px;font-size:9.2px;" ${inFlight?'disabled':''} onclick="toggleExtra('bondCoat')">${O.bondCoat?'✓ ':''}MCrAlY Bond (+20kg)</button>
            <button class="tactile-btn ${O.yttrium?'good':''}" style="flex:1;padding:4px 5px;font-size:9.2px;" ${inFlight?'disabled':''} onclick="toggleExtra('yttrium')">${O.yttrium?'✓ ':''}Yttrium Peg (+4kg)</button>
          </div>
        </div>
      </div>

      <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <span style="font-family:var(--mono);font-size:9.8px;color:${kg > MASS_CAP ? 'var(--danger)' : '#cfe2ff'};">
          ${inFlight ? "RE-ENTRY LIVE — Steer Pitch [W/S] to hold green corridor!" : kg > MASS_CAP ? "⚠ Over 420 kg payload cap — launch will plunge steeply into peak plasma!" : "You can launch ANY build right now — test coupons first or fly & learn from failure!"}
        </span>
        ${inFlight
          ? `<span style="font-family:var(--mono);font-size:11px;font-weight:900;color:var(--gold);">MACH ${O.mach.toFixed(1)} · ${Math.max(0, Math.ceil(O.flightDur - O.flightT))}s</span>`
          : `<button class="cta-glow" style="white-space:nowrap;" onclick="launchReentry()">🚀 LAUNCH ORBITAL RE-ENTRY</button>`
        }
      </div>
    `;
  }

  function triggerFailure(reason) {
    if (O.mode === "failing" || O.mode === "ended") return;
    O.mode = "failing";
    O.failMode = reason;
    O.failTimer = 0;
    O.tested[O.alloy] = true; // You definitely learned how this alloy behaves!
    CorrAudio.sfxCritical();
    if (window.CorrChars) {
      CorrChars.show("gremlin", "<b>MWAHAHA!</b> Hot plasma ate right through that shroud! Let's see Sherlock Holmes piece together THAT wreckage!", "panic", 5500);
    }

    // Spawn bespoke physical failure debris burst!
    for (let i = 0; i < 45; i++) {
      const ang = (Math.random() - 0.5) * Math.PI * 1.4;
      const spd = 120 + Math.random() * 340;
      O.debris.push({
        x: 330 + Math.random() * 240, y: 170 + Math.random() * 120,
        vx: Math.cos(ang) * spd + 140, vy: Math.sin(ang) * spd,
        w: 6 + Math.random() * 14, h: 3 + Math.random() * 7,
        rot: Math.random() * 6, vr: (Math.random() - 0.5) * 14,
        col: reason === "tbc_delam" ? "#fef3c7" : reason === "volatile" ? "#bef264" : reason === "spall" ? "#e879f9" : "#ff6b35",
        life: 2.3
      });
    }
  }

  function showEndModal(won) {
    O.mode = "ended";
    document.getElementById("pitch-overlay").classList.remove("show");
    const al = ALLOYS[O.alloy];
    const kg = calcMassKg();
    const wallLeft = Math.max(0, O.wallMm - O.metalLossMm);
    const score = won ? Math.round(900 + wallLeft * 120 + (MASS_CAP - kg) * 2) : 0;
    if (window.CorrCurriculum) CorrCurriculum.recordCompletion("m07", score, kg, won);

    const ov = document.getElementById("ov-end");
    ov.classList.remove("hidden");

    if (won) {
      CorrAudio.sfxDone();
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--teal);letter-spacing:0.12em;">FLIGHT HARDWARE QUALIFIED // MODULE ADDED TO SPACECRAFT HANGAR!</div>
        <h2>RE-ENTRY SHROUD <span>CERTIFIED!</span></h2>
        ${window.CorrChars ? CorrChars.inlineCard("glenn", "<b>Zero-G salute from Ohio!</b> Dense parabolic α-Al₂O₃ + ceramic thermal barrier held Mach-22 re-entry without spalling — this spacecraft is cleared for the outer solar system!") : ""}
        <p>Your <b>${al.name}</b> shroud (${O.wallMm.toFixed(1)} mm wall + ${O.tbcUm} µm YSZ TBC, <b>${kg} kg / ${MASS_CAP} kg</b>) rode Mach-22 down to Mach-4 with <b>${wallLeft.toFixed(2)} mm intact structural wall</b> (Score: <b>${score}</b>)!</p>
        <div class="autopsy-grid">
          <div class="autopsy-box" style="border-color:rgba(46,232,165,0.5);">
            <strong style="color:var(--teal);display:block;margin-bottom:4px;">WHY IT SURVIVED</strong>
            Dense parabolic <b>${al.oxide} (PBR = ${al.pbr})</b> self-limited O₂ diffusion (<b>dx/dt ∝ 1/x</b>), while the YSZ ceramic barrier cut metal temperature into the safe Arrhenius band and ${O.yttrium ? "Yttrium pegging + " : ""}Bond Coat resisted Mach-16 thermal shock!
          </div>
          <div class="autopsy-box eq">
            <strong style="color:var(--gold);display:block;margin-bottom:4px;">OFF-EARTH HARDWARE UNLOCKED</strong>
            ✓ Thermal Re-Entry Shroud Certified<br>
            ✓ PBR = V<sub>ox</sub> / V<sub>m</sub> = ${al.pbr} (1 &lt; PBR &lt; 2)<br>
            ✓ Metal Lost: ${O.metalLossMm.toFixed(2)} mm / ${O.wallMm.toFixed(1)} mm
          </div>
        </div>
        <div style="display:flex;gap:10px;justify-content:center;">
          <button class="cta-glow" onclick="window.location.href='../hq.html'">◀ INSTALL IN HQ HANGAR</button>
          <button class="cta-glow cyan" onclick="returnToBench()">↻ TEST ANOTHER ALLOY</button>
        </div>
      `;
      return;
    }

    // FORENSIC FAILURE AUTOPSY — teaches the EXACT physical & mathematical cause!
    const AUTOPSIES = {
      porous: {
        title: "POROUS BURN-THROUGH",
        cause: `<b>${al.name}</b> formed <b>${al.oxide}</b> with <b>PBR = ${al.pbr} (&lt; 1.0)</b>. Because the oxide occupies <i>less</i> volume than the metal it replaced, the scale cracked open in tension — oxygen streamed straight to bare metal at linear speed until the nosecone burned through!`,
        eq: `PBR = V<sub>ox</sub> / V<sub>m</sub> = ${al.pbr} &lt; 1<br>Kinetics: x = k<sub>L</sub>·t (LINEAR!)<br>Fix: Pick an alloy with 1 &lt; PBR &lt; 2.`
      },
      spall: {
        title: "COMPRESSIVE OXIDE SPALLATION",
        cause: `<b>${al.name}</b> grew <b>${al.oxide}</b> with <b>PBR = ${al.pbr} (&gt; 2.0)</b>! Massive volume expansion created huge compressive stress that buckled and exploded glowing flakes right off the shroud, constantly exposing fresh bare metal to 1,100 °C plasma!`,
        eq: `PBR = V<sub>ox</sub> / V<sub>m</sub> = ${al.pbr} &gt; 2<br>Scale spalled repeatedly → LINEAR loss!<br>Fix: Use α-Al₂O₃ former (1 &lt; PBR &lt; 2) + Yttrium pegging.`
      },
      volatile: {
        title: "OXIDE VOLATILIZATION (SUBLIMED AWAY!)",
        cause: `At <b>${O.metalTempC} °C</b>, <b>${al.name}</b>'s protective oxide (${al.oxide}) converted straight into gas (<b>WO₃(g)</b> or <b>CrO₃(g)</b>) and boiled away into the hypersonic slipstream — leaving zero diffusion barrier behind!`,
        eq: `T<sub>metal</sub> = ${O.metalTempC} °C &gt; T<sub>volatile</sub> (${al.volTemp} °C)<br>Fix: Cool substrate with thicker YSZ TBC OR switch to non-volatile α-Al₂O₃ (Ni-Cr-Al)!`
      },
      tbc_delam: {
        title: "MACH-16 TBC THERMAL-SHOCK DELAMINATION",
        cause: `Your thick <b>${O.tbcUm} µm YSZ ceramic barrier</b> shattered off during the Mach-16 peak heating pulse! Without an <b>MCrAlY Bond Coat</b> (to bridge thermal-expansion mismatch Δα·ΔT) and <b>Yttrium pegging</b>, thermal shock strips bare ceramic straight off the metal.`,
        eq: `Thermal Stress σ ∝ E·Δα·ΔT<br>Bare TBC sheared at Mach 16 → instant overheat!<br>Fix: Add MCrAlY Bond Coat + Reactive Yttrium Pegging.`
      },
      overweight: {
        title: "OVERWEIGHT PLUNGE & ARRHENIUS MELTDOWN",
        cause: `At <b>${kg} kg</b> (over the <b>${MASS_CAP} kg</b> payload cap — or too steep a nose-down pitch), your capsule plunged steeply into <b>${O.metalTempC} °C</b> plasma! Because parabolic rate constant <b>k<sub>p</sub>(T) = k₀·e<sup>−Q/RT</sup></b> explodes exponentially with temperature, the wall dissolved before Mach 8.`,
        eq: `Mass = ${kg} kg (Cap ${MASS_CAP} kg)<br>k<sub>p</sub>(T) = k₀·exp(−Q/RT)<br>Fix: Keep mass ≤ 420 kg, trim pitch [W/S], &amp; balance wall + YSZ TBC.`
      }
    };
    const info = AUTOPSIES[O.failMode] || AUTOPSIES.overweight;
    document.getElementById("end-modal-body").innerHTML = `
      <div style="font-family:var(--mono);font-size:11px;color:var(--danger);letter-spacing:0.12em;">FORENSIC FAILURE AUTOPSY // MACH ${O.mach.toFixed(1)} LOSS OF VEHICLE</div>
      <h2><span style="color:var(--danger)">${info.title}</span></h2>
      ${window.CorrChars ? CorrChars.inlineCard("sherlock", `<b>Elementary, Engineer!</b> I examined the scorched debris under the lens — <b>${al.name} (${al.oxide}, PBR = ${al.pbr})</b> tells the entire story below!`) : ""}
      <div class="autopsy-grid">
        <div class="autopsy-box">
          <strong style="color:#ff9eb0;display:block;margin-bottom:4px;">WHAT HAPPENED TO YOUR SHROUD</strong>
          ${info.cause}
        </div>
        <div class="autopsy-box eq">
          <strong style="color:var(--cyan);display:block;margin-bottom:4px;">MEASURED FLIGHT FORENSICS</strong>
          ${info.eq}<br>
          Peak T<sub>metal</sub>: ${O.metalTempC} °C · Wall Lost: ${O.metalLossMm.toFixed(2)} mm
        </div>
      </div>
      <p style="font-size:11.5px;color:#9eb4d6;margin-bottom:10px;">Your Arc-Jet Lab Notebook recorded <b>${al.name} (PBR ${al.pbr})</b>. Return to the bench and redesign!</p>
      <div style="display:flex;gap:10px;justify-content:center;">
        <button class="cta-glow" onclick="returnToBench()">← RETURN TO NASA GLENN BENCH &amp; REDESIGN</button>
      </div>
    `;
  }

  function update(dt) {
    O.time += dt;

    // MODE 1: 2.5s ARC-JET COUPON BURN (DISCOVERY LAB!)
    if (O.mode === "arcjet") {
      O.arcTimer += dt;
      const ev = evaluateInstant(1120);
      O.metalTempC = ev.tempC;
      O.metalLossMm = Math.min(O.wallMm, O.metalLossMm + dt * (ev.isParabolic ? 0.06 : 0.45));
      if (ev.isVolatile && Math.random() < 0.7) {
        O.vapors.push({ x: 460 + Math.random() * 90, y: 205 + Math.random() * 55, vx: 120 + Math.random() * 90, vy: -30 + Math.random() * 60, life: 0.9 });
      }
      if (O.arcTimer >= O.arcDur) {
        O.mode = "bench";
        O.tested[O.alloy] = true;
        CorrAudio.sfxLockChime();
        const al = ALLOYS[O.alloy];
        say(`<b>Arc-Jet Lab Result — ${al.name}:</b> Oxide <b>${al.oxide}</b> · Measured <b>PBR = ${al.pbr}</b>! ${al.summary}`);
        renderWorkBay();
      }
    }

    // MODE 2: ACTIVE MACH-22 ORBITAL RE-ENTRY FLIGHT!
    if (O.mode === "flight") {
      O.flightT += dt;
      const frac = Math.min(1, O.flightT / O.flightDur);
      O.mach = 22.0 - frac * 18.0;

      // Dynamic corridor target pitch gently shifts so player actively flies re-entry!
      O.targetPitch = Math.round(Math.sin(O.flightT * 0.42) * 8);
      const massKg = calcMassKg();
      const overweightPenalty = massKg > MASS_CAP ? (massKg - MASS_CAP) * 2.4 : 0;

      // Steep nose-down (-15°) spikes plasma heat; smooth 2.2s atmospheric entry ramp so you watch it heat & burn through!
      const entryRamp = Math.min(1, O.flightT / 2.2);
      const shockPulse = Math.exp(-Math.pow((frac - 0.48) / 0.11, 2)) * 195;
      const targetPlasmaC = 1040 + shockPulse - O.pitchDeg * 13 + overweightPenalty;
      const plasmaTempC = 25 + (targetPlasmaC - 25) * entryRamp;
      const ev = evaluateInstant(plasmaTempC);
      O.metalTempC = ev.tempC;

      // Mach-16 TBC Thermal Shock check! Thick TBC without Bond Coat shears off spectacularly!
      if (!O.tbcShockDone && frac >= 0.46) {
        O.tbcShockDone = true;
        if (O.tbcUm >= 175 && (!O.bondCoat || (!O.yttrium && O.tbcUm >= 275))) {
          O.tbcIntact = false;
          triggerFailure("tbc_delam");
          return;
        }
      }

      // Compute real wall thickness loss rate (mm/s scaled to 24s orbital entry)
      let rate = 0;
      if (ev.isPorous) {
        rate = 0.46 * ev.arrh; // Linear burn-through!
      } else if (ev.isSpalling) {
        rate = 0.42 * ev.arrh; // Repeated spallation!
      } else if (ev.isVolatile) {
        rate = 0.40 * ev.arrh; // Oxide boils away!
      } else {
        // True Wagner Parabolic Growth: dx/dt = k_p / (2 * x) -> slows down over time!
        const effectiveKp = ev.al.kpRef * ev.arrh * (O.yttrium ? 0.65 : 1.0);
        rate = (effectiveKp * 0.24) / Math.max(0.18, O.metalLossMm + 0.15);
        // Pitching way too nose-up skips hot plasma longer; nose-down burns hotter!
        if (Math.abs(O.pitchDeg - O.targetPitch) > 9) rate *= 1.9;
      }

      O.metalLossMm += rate * dt;
      O.flightLog.push({ t: O.flightT, lossMm: O.metalLossMm, tempC: O.metalTempC });
      if (O.flightLog.length > 160) O.flightLog.shift();

      // Spawn volatile vapor or spall sparks during flight!
      if (ev.isVolatile && Math.random() < 0.75) {
        O.vapors.push({ x: 320 + Math.random() * 240, y: 165 + Math.random() * 130, vx: 180 + Math.random() * 120, vy: (Math.random() - 0.5) * 60, life: 0.85 });
      }

      // Update corridor indicator
      const cor = document.getElementById("lbl-corridor");
      if (cor) {
        const diff = O.pitchDeg - O.targetPitch;
        if (Math.abs(diff) <= 6) { cor.textContent = `CORRIDOR: OPTIMAL GLIDE (Target ${O.targetPitch >= 0 ? "+" : ""}${O.targetPitch}°)`; cor.style.color = "var(--teal)"; }
        else if (diff < -6) { cor.textContent = `⚠ TOO STEEP! PULL NOSE UP [W] (Target ${O.targetPitch}°)`; cor.style.color = "var(--danger)"; }
        else { cor.textContent = `⚠ TOO SHALLOW! TRIM NOSE DOWN [S] (Target ${O.targetPitch}°)`; cor.style.color = "var(--gold)"; }
      }

      // Check melt / wall burn-through failure!
      if (O.metalLossMm >= O.wallMm || O.metalTempC >= ev.al.meltC) {
        if (massKg > MASS_CAP) triggerFailure("overweight");
        else if (ev.isPorous) triggerFailure("porous");
        else if (ev.isVolatile) triggerFailure("volatile");
        else if (ev.isSpalling) triggerFailure("spall");
        else triggerFailure("overweight");
        return;
      }
      if (O.flightT >= O.flightDur) {
        O.tested[O.alloy] = true;
        showEndModal(true);
        return;
      }
    }

    // MODE 3: SPECTACULAR FAILURE ANIMATION (2.2 seconds before Forensic Autopsy!)
    if (O.mode === "failing") {
      O.failTimer += dt;
      if (O.failTimer >= 2.2) { showEndModal(false); return; }
    }

    // Update particles
    for (let i = O.debris.length - 1; i >= 0; i--) {
      const d = O.debris[i]; d.x += d.vx * dt; d.y += d.vy * dt; d.rot += d.vr * dt; d.life -= dt;
      if (d.life <= 0) O.debris.splice(i, 1);
    }
    for (let i = O.vapors.length - 1; i >= 0; i--) {
      const v = O.vapors[i]; v.x += v.vx * dt; v.y += v.vy * dt; v.life -= dt;
      if (v.life <= 0) O.vapors.splice(i, 1);
    }

    // Update HUD readouts (ZERO spoilers before testing!)
    const al = ALLOYS[O.alloy];
    const known = Boolean(O.tested[O.alloy]);
    const wallLeft = Math.max(0, O.wallMm - O.metalLossMm);
    document.getElementById("hud-wall").textContent = `${wallLeft.toFixed(2)} mm`;
    document.getElementById("hud-wall").style.color = wallLeft > O.wallMm * 0.5 ? "var(--teal)" : "var(--danger)";
    document.getElementById("oh-mode").textContent = O.mode === "flight" ? `MACH ${O.mach.toFixed(1)} ORBITAL RE-ENTRY` : O.mode === "arcjet" ? "🔥 ARC-JET COUPON BURN (1,120 °C)" : "NASA GLENN ARC-JET BENCH (CLEVELAND, OH)";
    document.getElementById("oh-temp").textContent = `Metal Temp: ${O.mode === "bench" ? 25 : O.metalTempC} °C · Oxide: ${known ? al.oxide : "UNTESTED"}`;
    document.getElementById("oh-scale").textContent = O.mode === "flight" ? `Mach-16 Shock ${O.tbcShockDone ? "CLEARED" : "AHEAD"} · Pitch ${O.pitchDeg >= 0 ? "+" : ""}${O.pitchDeg}°` : known ? `Lab Record: PBR = ${al.pbr} (${al.oxide})` : "Unverified Alloy — Test Coupon or Launch!";
    document.getElementById("tl-pbr").textContent = known ? `${al.pbr} (${al.oxide})` : "UNTESTED";
    document.getElementById("tl-x").textContent = `${O.metalLossMm.toFixed(2)} mm`;
    document.getElementById("tl-t").textContent = `${O.mode === "bench" ? 25 : O.metalTempC} °C`;
  }

  function renderScene() {
    const t = O.time;
    const ev = evaluateInstant(O.mode === "bench" ? 1120 : O.metalTempC + (O.tbcIntact ? O.tbcUm * 0.68 : 0));
    const known = Boolean(O.tested[O.alloy]) || O.mode === "arcjet" || O.mode === "flight" || O.mode === "failing";
    ctx.clearRect(0, 0, W, H);

    // Hybrid Studio Ink-and-Gouache Earth Limb & Plasma Backdrop
    const shakeX = O.mode === "failing" ? Math.sin(t * 70) * 10 : (O.mode === "flight" ? Math.sin(t * 36) * 2.2 : 0);
    const shakeY = O.mode === "failing" ? Math.cos(t * 64) * 9 : 0;
    ctx.save();
    ctx.translate(shakeX, shakeY);
    if (bgReady) {
      ctx.drawImage(bgImg, -12, -10, W + 24, H + 20);
      ctx.fillStyle = "rgba(4, 8, 20, 0.24)";
      ctx.fillRect(0, 0, W, H);
    } else {
      ctx.fillStyle = "#060a17"; ctx.fillRect(0, 0, W, H);
    }

    // Plasma Bow Shock / Arc-Jet Torch Flame
    const hot = O.mode === "flight" || O.mode === "arcjet" || O.mode === "failing";
    const shockG = ctx.createRadialGradient(250, 232, 16, 355, 232, hot ? 275 : 175);
    shockG.addColorStop(0, hot ? "rgba(255,248,195,0.95)" : "rgba(255,170,64,0.35)");
    shockG.addColorStop(0.32, hot ? "rgba(255,112,32,0.78)" : "rgba(255,112,64,0.16)");
    shockG.addColorStop(0.7, hot ? "rgba(225,45,115,0.34)" : "rgba(0,0,0,0)");
    shockG.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = shockG;
    ctx.beginPath(); ctx.ellipse(390, 232, 300, 155, 0, 0, Math.PI * 2); ctx.fill();

    // Streaming high-speed plasma streaks
    const spd = hot ? 520 : 140;
    for (let i = 0; i < 28; i++) {
      const p = ((t * spd + i * 47) % 540) / 540;
      const side = i % 2 === 0 ? -1 : 1;
      const px = 205 + p * 520;
      const py = 232 + side * (16 + p * 124 + (i % 4) * 14);
      ctx.strokeStyle = i % 3 === 0 ? `rgba(255,248,200,${0.8 * (1 - p)})` : `rgba(255,105,52,${0.8 * (1 - p)})`;
      ctx.lineWidth = hot ? 2.4 : 1.5;
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + 22 + p * 34, py + side * 4); ctx.stroke();
    }

    // Sculpted Reusable Orbital Re-Entry Shroud (tilts live with Pitch Trim!)
    ctx.save();
    ctx.translate(440, 232 + Math.sin(t * 2.6) * (hot ? 4 : 2));
    ctx.rotate((-O.pitchDeg * Math.PI) / 180);

    // Thruster ring + RCS jet
    ctx.fillStyle = "#1e293b"; ctx.strokeStyle = "#475569"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(174, -66, 36, 132, 6); ctx.fill(); ctx.stroke();

    // Main Shroud Hull
    const hullG = ctx.createLinearGradient(0, -100, 0, 100);
    hullG.addColorStop(0, "#e2e8f0");
    hullG.addColorStop(0.32, ev.al.col);
    hullG.addColorStop(0.75, "#334155");
    hullG.addColorStop(1, "#0f172a");
    ctx.fillStyle = hullG;
    ctx.beginPath();
    ctx.moveTo(-192, 0);
    ctx.bezierCurveTo(-145, -84, -5, -98, 180, -88);
    ctx.lineTo(180, 88);
    ctx.bezierCurveTo(-5, 98, -145, 84, -192, 0);
    ctx.closePath();
    ctx.fill();

    // YSZ Ceramic TBC Outer Jacket (shatters off if tbcIntact becomes false!)
    if (O.tbcUm > 0 && O.tbcIntact) {
      ctx.strokeStyle = "#fef9c3"; ctx.lineWidth = 3 + (O.tbcUm / 100) * 1.4;
      ctx.shadowColor = "#fde047"; ctx.shadowBlur = 12;
      ctx.stroke(); ctx.shadowBlur = 0;
    } else {
      ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 2.4; ctx.stroke();
    }

    // Glowing nosecone burn-through hole during failure!
    if (O.mode === "failing") {
      const holeR = 14 + O.failTimer * 48;
      const burnG = ctx.createRadialGradient(-135, 0, 4, -135, 0, holeR);
      burnG.addColorStop(0, "#ffffff");
      burnG.addColorStop(0.35, "#ffaa00");
      burnG.addColorStop(0.7, "#ff2244");
      burnG.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = burnG;
      ctx.beginPath(); ctx.arc(-135, 0, holeR, 0, Math.PI * 2); ctx.fill();
    }

    // Shroud Callout Plate
    ctx.fillStyle = "rgba(7,12,26,0.84)";
    ctx.beginPath(); ctx.roundRect(-84, -28, 226, 56, 10); ctx.fill();
    ctx.strokeStyle = O.tbcUm > 0 && O.tbcIntact ? "#fde047" : "#64748b"; ctx.lineWidth = 1.4; ctx.stroke();
    ctx.fillStyle = "#f8fafc"; ctx.font = "bold 11px SF Mono, monospace"; ctx.textAlign = "center";
    ctx.fillText(ev.al.name.toUpperCase(), 29, -6);
    ctx.fillStyle = O.tbcUm > 0 && O.tbcIntact ? "#fde047" : "#fb923c"; ctx.font = "bold 9.5px SF Mono, monospace";
    ctx.fillText(O.tbcUm > 0 ? (O.tbcIntact ? `YSZ ${O.tbcUm}µm · ${O.wallMm.toFixed(1)}mm Wall` : "⚠ TBC SHATTERED OFF!") : `UNCOATED · ${O.wallMm.toFixed(1)}mm Wall`, 29, 14);
    ctx.restore();

    // Volatile yellow-green oxide vapor plumes (WO3 / hot CrO3)!
    O.vapors.forEach(v => {
      ctx.fillStyle = `rgba(190, 242, 100, ${(v.life * 0.65).toFixed(2)})`;
      ctx.beginPath(); ctx.arc(v.x, v.y, 12 + (1 - v.life) * 20, 0, Math.PI * 2); ctx.fill();
    });

    // Spectacular Failure Shrapnel / Delaminating TBC Tiles!
    O.debris.forEach(d => {
      ctx.save();
      ctx.translate(d.x, d.y); ctx.rotate(d.rot);
      ctx.fillStyle = d.col; ctx.fillRect(-d.w / 2, -d.h / 2, d.w, d.h);
      ctx.restore();
    });

    // RIGHT INSET: 500x OXIDE SCALE MICROSCOPE (Only reveals true PBR physics when Tested / Burning!)
    const ix = 876, iy = 114, iw = 384, ih = 288;
    ctx.save();
    ctx.fillStyle = "rgba(8,13,30,0.95)";
    ctx.strokeStyle = !known ? "#ffd166" : ev.isParabolic ? "#2ee8a5" : "#ff4769";
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.roundRect(ix, iy, iw, ih, 16); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#ffd166"; ctx.font = "bold 10px SF Mono, monospace"; ctx.textAlign = "left";
    ctx.fillText(known ? `500× OXIDE (${ev.al.oxide} · PBR = ${ev.al.pbr})` : `500× COUPON SPECIMEN (UNTESTED)`, ix + 14, iy + 22);

    const subY = iy + 198;
    const lossPx = Math.min(44, (O.metalLossMm / Math.max(2, O.wallMm)) * 44);
    ctx.fillStyle = "#475569"; ctx.fillRect(ix + 16, subY + lossPx, iw - 32, Math.max(6, 48 - lossPx));
    ctx.fillStyle = "#f8fafc"; ctx.font = "bold 10px SF Mono, monospace";
    ctx.fillText(`SUBSTRATE: ${ev.al.short} (${Math.max(0, O.wallMm - O.metalLossMm).toFixed(2)} mm left)`, ix + 24, subY + 34);

    if (!known) {
      ctx.fillStyle = "#9eb4d6"; ctx.font = "bold 11px SF Mono, monospace"; ctx.textAlign = "center";
      ctx.fillText("FIRE ARC-JET COUPON TEST", ix + iw / 2, iy + 115);
      ctx.fillStyle = "#ffd166"; ctx.font = "bold 10px SF Mono, monospace";
      ctx.fillText("to measure oxide PBR & growth law!", ix + iw / 2, iy + 136);
    } else {
      const oxH = 26;
      const oxTop = subY + lossPx - oxH;
      ctx.fillStyle = ev.isParabolic ? "#2ee8a5" : ev.isVolatile ? "#bef264" : ev.isPorous ? "#94a3b8" : "#e879f9";
      ctx.fillRect(ix + 16, oxTop, iw - 32, oxH);

      if (O.tbcUm > 0 && O.tbcIntact) {
        const th = Math.min(34, 8 + (O.tbcUm / 450) * 26);
        ctx.fillStyle = "#fef3c7"; ctx.fillRect(ix + 16, oxTop - th, iw - 32, th);
        ctx.fillStyle = "#78350f"; ctx.font = "bold 8.5px SF Mono, monospace";
        ctx.fillText(`YSZ TBC (${O.tbcUm} µm)${O.bondCoat ? " + MCrAlY" : ""}`, ix + 24, oxTop - th + 12);
      }
      if (O.yttrium) {
        ctx.fillStyle = "#38d6ff";
        for (let px = ix + 54; px < ix + iw - 30; px += 58) {
          ctx.beginPath(); ctx.moveTo(px - 6, subY + lossPx); ctx.lineTo(px + 6, subY + lossPx); ctx.lineTo(px, subY + lossPx + 16); ctx.closePath(); ctx.fill();
        }
      }
      if (ev.isPorous) {
        ctx.strokeStyle = "#070b18"; ctx.lineWidth = 4.5;
        for (let k = 0; k < 6; k++) {
          const cx = ix + 48 + k * 56;
          ctx.beginPath(); ctx.moveTo(cx, oxTop); ctx.lineTo(cx, subY + lossPx); ctx.stroke();
          const oy = iy + 48 + ((t * 78 + k * 27) % (subY - iy - 48));
          ctx.fillStyle = "#ff4769"; ctx.beginPath(); ctx.arc(cx, oy, 4, 0, Math.PI * 2); ctx.fill();
        }
      } else if (ev.isSpalling) {
        for (let k = 0; k < 4; k++) {
          const lift = 14 + Math.abs(Math.sin(t * 4.5 + k)) * 26;
          ctx.fillStyle = "#ff4769"; ctx.fillRect(ix + 44 + k * 82, oxTop - lift, 42, 10);
        }
      } else if (ev.isVolatile) {
        for (let k = 0; k < 6; k++) {
          const uy = ((t * 50 + k * 19) % 70);
          ctx.fillStyle = `rgba(190,242,100,${(1 - uy / 70).toFixed(2)})`;
          ctx.beginPath(); ctx.arc(ix + 54 + k * 54, oxTop - uy, 6, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.fillStyle = ev.isParabolic ? "#6ef7c7" : "#ff9eb0"; ctx.font = "bold 9.5px SF Mono, monospace";
      ctx.fillText(
        ev.isParabolic ? "✓ ADHERENT PARABOLIC SCALE — DIFFUSION SELF-LIMITS!" :
        ev.isVolatile  ? "⚠ OXIDE SUBLIMING INTO GAS AT HIGH TEMP!" :
        ev.isPorous    ? "⚠ POROUS SCALE (PBR < 1) — LINEAR O₂ BURN-THROUGH!" :
                         "⚠ COMPRESSIVE SPALLATION (PBR > 2) — FLAKES POP OFF!",
        ix + 14, iy + ih - 12
      );
    }
    ctx.restore();
    ctx.restore();
  }

  function renderScope() {
    const sw = sCv.width, sh = sCv.height;
    sctx.clearRect(0, 0, sw, sh); sctx.fillStyle = "#041214"; sctx.fillRect(0, 0, sw, sh);
    const pad = { l: 42, r: 14, t: 14, b: 22 }, pw = sw - pad.l - pad.r, ph = sh - pad.t - pad.b;

    if (O.scope === "kinetics") {
      // Live recorded metal-loss curve x(t) vs Wall Failure Line!
      sctx.strokeStyle = "rgba(255,71,105,0.65)"; sctx.setLineDash([5, 4]);
      sctx.beginPath(); sctx.moveTo(pad.l, pad.t + 12); sctx.lineTo(pad.l + pw, pad.t + 12); sctx.stroke();
      sctx.setLineDash([]);
      sctx.fillStyle = "#ff9eb0"; sctx.font = "bold 8.5px SF Mono, monospace";
      sctx.fillText(`WALL BURN-THROUGH (${O.wallMm.toFixed(1)} mm)`, pad.l + 8, pad.t + 10);

      if (O.flightLog.length > 1) {
        sctx.strokeStyle = "#38d6ff"; sctx.lineWidth = 2.6;
        sctx.beginPath();
        O.flightLog.forEach((pt, i) => {
          const x = pad.l + (pt.t / O.flightDur) * pw;
          const y = pad.t + ph - Math.min(1, pt.lossMm / O.wallMm) * (ph - 12);
          if (i === 0) sctx.moveTo(x, y); else sctx.lineTo(x, y);
        });
        sctx.stroke();
      } else {
        // Reference parabolic vs linear curves
        sctx.strokeStyle = "rgba(255,71,105,0.5)"; sctx.lineWidth = 1.6;
        sctx.beginPath(); sctx.moveTo(pad.l, pad.t + ph); sctx.lineTo(pad.l + pw, pad.t + 14); sctx.stroke();
        sctx.strokeStyle = "rgba(46,232,165,0.6)"; sctx.lineWidth = 2;
        sctx.beginPath();
        for (let i = 0; i <= 30; i++) {
          const u = i / 30; const x = pad.l + u * pw, y = pad.t + ph - Math.sqrt(u) * (ph * 0.42);
          if (i === 0) sctx.moveTo(x, y); else sctx.lineTo(x, y);
        }
        sctx.stroke();
        sctx.fillStyle = "#6ef7c7"; sctx.fillText("Parabolic x = √(k_p t) slows down!", pad.l + pw * 0.36, pad.t + ph * 0.56);
      }
    } else if (O.scope === "pbr") {
      // Lab Notebook PBR Map (0..3.6) plotting ONLY alloys you have tested!
      const px = p => pad.l + (Math.min(3.6, p) / 3.6) * pw;
      sctx.fillStyle = "rgba(46,232,165,0.18)"; sctx.fillRect(px(1.0), pad.t, px(2.0) - px(1.0), ph);
      sctx.fillStyle = "#6ef7c7"; sctx.font = "bold 8.5px SF Mono, monospace"; sctx.fillText("1 < PBR < 2", px(1.06), pad.t + 12);
      Object.keys(ALLOYS).forEach((k, idx) => {
        if (!O.tested[k]) return;
        const a = ALLOYS[k];
        const cx = px(a.pbr), cy = pad.t + 26 + idx * 18;
        sctx.fillStyle = a.col; sctx.beginPath(); sctx.arc(cx, cy, 5, 0, Math.PI * 2); sctx.fill();
        sctx.fillStyle = "#e2e8f0"; sctx.fillText(`${a.short} (${a.pbr})`, Math.min(pad.l + pw - 92, cx + 8), cy + 3);
      });
      if (!Object.keys(O.tested).length) {
        sctx.fillStyle = "#ffd166"; sctx.font = "bold 10px SF Mono, monospace";
        sctx.fillText("Fire Arc-Jet Coupon Tests to populate PBR Lab Log!", pad.l + 18, pad.t + ph / 2);
      }
    } else {
      // Arrhenius k_p(T) exponential curve (600..1350 °C)
      const px = T => pad.l + ((Math.max(600, Math.min(1350, T)) - 600) / 750) * pw;
      sctx.strokeStyle = "#ffaa33"; sctx.lineWidth = 2.4;
      sctx.beginPath();
      for (let i = 0; i <= 35; i++) {
        const T = 600 + (i / 35) * 750;
        const y = pad.t + ph - Math.min(1, Math.exp(0.0065 * (T - 1220))) * (ph - 10);
        if (i === 0) sctx.moveTo(px(T), y); else sctx.lineTo(px(T), y);
      }
      sctx.stroke();
      const curT = O.mode === "bench" ? 950 : O.metalTempC;
      const cy = pad.t + ph - Math.min(1, Math.exp(0.0065 * (curT - 1220))) * (ph - 10);
      sctx.fillStyle = "#38d6ff"; sctx.beginPath(); sctx.arc(px(curT), cy, 6, 0, Math.PI * 2); sctx.fill();
      sctx.fillStyle = "#ffd166"; sctx.font = "bold 9px SF Mono, monospace";
      sctx.fillText("Arrhenius: k_p(T) = k_0·exp(−Q/RT) — TBC drops T!", pad.l + 8, pad.t + 14);
    }

    sctx.strokeStyle = "#52b89a"; sctx.beginPath(); sctx.moveTo(pad.l, pad.t); sctx.lineTo(pad.l, pad.t + ph); sctx.lineTo(pad.l + pw, pad.t + ph); sctx.stroke();
  }

  function renderWave() {
    const ww = wCv.width, wh = wCv.height;
    wctx.clearRect(0, 0, ww, wh); wctx.fillStyle = "#070c1b"; wctx.fillRect(0, 0, ww, wh);
    const active = O.mode === "flight" || O.mode === "arcjet";
    for (let i = 0; i < 24; i++) {
      const h = active ? 3 + Math.abs(Math.sin(O.time * 14 + i * 0.7)) * 16 : 3;
      wctx.fillStyle = O.mode === "failing" ? "#ff4769" : "#ffd166";
      wctx.fillRect(8 + i * 10.4, (wh - h) / 2, 6, h);
    }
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
