// =============================================================================
// CORROSION OPS // Piloted Ocean-World Expedition: EUROPA & ENCELADUS
// True hands-on Cryobot piloting, animated multi-layer underwater art,
// interactive vent sampling, and live draggable textbook electrochemistry plots!
// =============================================================================

(function () {
  const cv = document.getElementById("ocean-cv");
  const ctx = cv.getContext("2d");
  const scopeCv = document.getElementById("scope-cv");
  const bigScopeCv = document.getElementById("big-scope-cv");
  const wCv = document.getElementById("wave-cv");
  const wctx = wCv.getContext("2d");

  const imgEuropa = new Image();
  const imgEnceladus = new Image();
  let euReady = false, enReady = false;
  imgEuropa.onload = () => { euReady = true; };
  imgEnceladus.onload = () => { enReady = true; };
  imgEuropa.src = "../assets/europa_ocean_env.jpg";
  imgEnceladus.src = "../assets/enceladus_ocean_env.jpg";

  const ALLOYS = {
    al7075: { name: "Al-7075 (Amphoteric!)", ePitBase: 0.18, ePP: -0.95, iPass: -5.8, iCrit: -3.2, kIc: 36, kIscc: 24, h2sSens: 0.35, alkTrap: true },
    ss316:  { name: "316L Stainless",        ePitBase: 0.44, ePP: -0.22, iPass: -5.9, iCrit: -3.1, kIc: 78, kIscc: 52, h2sSens: 0.68, alkTrap: false },
    ti64:   { name: "Ti-6Al-4V",             ePitBase: 0.96, ePP: -0.35, iPass: -6.4, iCrit: -3.5, kIc: 74, kIscc: 56, h2sSens: 0.56, alkTrap: false },
    ti12:   { name: "Ti-Gr12 (Mo/Ni)",       ePitBase: 1.08, ePP: -0.40, iPass: -6.7, iCrit: -3.7, kIc: 82, kIscc: 72, h2sSens: 0.20, alkTrap: false },
    c276:   { name: "Hastelloy C-276",       ePitBase: 1.18, ePP: -0.32, iPass: -6.8, iCrit: -3.8, kIc: 90, kIscc: 84, h2sSens: 0.12, alkTrap: false }
  };

  const WORLDS = {
    europa: {
      name: "EUROPA // JOVIAN SUBSURFACE OCEAN",
      accent: "#38d6ff",
      plumeCol: "255, 145, 62",
      causticCol: "56, 214, 255",
      sites: [
        { id: "ice",   name: "Radiolytic O₂ Ice Pocket", nx: 0.52, ny: 0.24, prog: 0, col: "#38d6ff" },
        { id: "ventL", name: "West H₂S Black Smoker",    nx: 0.19, ny: 0.72, prog: 0, col: "#ffaa33" },
        { id: "ventR", name: "East Hydrothermal Vent",   nx: 0.82, ny: 0.72, prog: 0, col: "#ff7058" }
      ],
      vents: [{ nx: 0.19, ny: 0.85 }, { nx: 0.82, ny: 0.85 }]
    },
    enceladus: {
      name: "ENCELADUS // SATURNIAN ALKALINE OCEAN",
      accent: "#c78aff",
      plumeCol: "205, 250, 255",
      causticCol: "205, 160, 255",
      sites: [
        { id: "tiger", name: "Tiger-Stripe Cryo-Fissure", nx: 0.48, ny: 0.23, prog: 0, col: "#e0aaff" },
        { id: "carbL", name: "Alkaline Carbonate Spire",  nx: 0.20, ny: 0.68, prog: 0, col: "#6ef7c7" },
        { id: "silR",  name: "Silicate Plume Chimney",    nx: 0.79, ny: 0.70, prog: 0, col: "#38d6ff" }
      ],
      vents: [{ nx: 0.20, ny: 0.84 }, { nx: 0.79, ny: 0.84 }]
    }
  };

  // State
  const G = {
    started: false,
    ended: false,
    world: "europa",
    scope: "pourbaix",
    bigPlotOpen: false,
    time: 0,

    // Cryobot physics (normalized 0..1 coordinates so resize is seamless!)
    bot: { nx: 0.50, ny: 0.36, vx: 0, vy: 0, facing: 1, tilt: 0, armExt: 0 },
    waypoint: null,
    keys: {},
    holdScan: false,
    scanningSite: null,

    // Hardware & Potentiostat
    alloy: "ti64",
    biasV: 0.24,       // Draggable right on the plot!
    ceramic: false,
    hp: 100,
    probed: false,     // Blind Ocean Chemistry Discovery!
    probeRing: 0,      // Expanding Raman/pH sonar ring (0..1)

    // Environmental bursts (dodgeable thermal plumes!)
    bursts: [],
    bubbles: [],
    motes: [],
    sparks: [],
    debris: [],
    trail: [],         // Pourbaix breadcrumb trail!
    trailTimer: 0,
    trapCooldown: 0,
    lastTrap: "",
    timeDilated: false,
    exploding: false,
    explodeTimer: 0,
    plotHover: null,
    draggingPlot: false,
    lastPlotMeta: null
  };

  for (let i = 0; i < 65; i++) {
    G.motes.push({ x: Math.random(), y: Math.random(), r: 0.9 + Math.random() * 2.2, vy: 0.01 + Math.random() * 0.02, a: 0.18 + Math.random() * 0.48 });
  }

  // Check URL hash (#enceladus) so HQ can launch straight into Enceladus too!
  if (window.location.hash === "#enceladus") G.world = "enceladus";

  function resizeOcean() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const rect = cv.parentElement.getBoundingClientRect();
    const w = Math.max(400, Math.round(rect.width));
    const h = Math.max(220, Math.round(rect.height));
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) {
      cv.width = Math.round(w * dpr);
      cv.height = Math.round(h * dpr);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { w, h };
  }

  // ---------------------------------------------------------------------------
  // SPATIAL ELECTROCHEMISTRY FIELD (Changes live as you PILOT around the ocean!)
  // ---------------------------------------------------------------------------
  function localChemistry() {
    const wd = WORLDS[G.world];
    // Proximity to nearest erupting seafloor vent (0..1)
    let ventProx = 0;
    wd.vents.forEach(v => {
      const d = Math.hypot((G.bot.nx - v.nx) * 1.4, (G.bot.ny - v.ny));
      ventProx = Math.max(ventProx, Math.max(0, 1 - d / 0.42));
    });
    // Proximity to any rising thermal plume burst!
    let burstHit = 0;
    G.bursts.forEach(b => {
      const d = Math.hypot((G.bot.nx - b.nx) * 1.6, (G.bot.ny - b.ny));
      if (d < b.r) burstHit = Math.max(burstHit, 1 - d / b.r);
    });

    const depthKm = 0.2 + G.bot.ny * 3.8; // 0.2 km at ice ceiling -> 4.0 km at seafloor
    const hot = Math.min(1, ventProx * 0.85 + burstHit * 0.65);

    if (G.world === "europa") {
      // Europa: Ice ceiling = pH 7.8, 2°C, radiolytic O2/H2O2 (+0.55V)
      // Vent plume = acidic pH 3.1, 145°C, 680 ppm H2S (-0.28V)
      const pH = 7.8 - hot * 4.7 - G.bot.ny * 0.5;
      const tempC = 2 + hot * 140;
      const h2sPpm = hot * 680;
      const redoxV = 0.54 - hot * 0.82;
      const clPpm = 22000 + hot * 26000;
      return { depthKm, pH: Math.max(2.6, pH), tempC, h2sPpm, redoxV, clPpm, hot, burstHit };
    } else {
      // Enceladus: Ice ceiling = pH 9.1, 1°C, carbonate brine (+0.18V)
      // Alkaline Chimney = pH 11.4, 92°C, Na2CO3 + H2/CH4 reducing (-0.38V)!
      const pH = 8.8 + G.bot.ny * 0.8 + hot * 1.9;
      const tempC = 1 + hot * 92;
      const h2sPpm = hot * 90;
      const redoxV = 0.22 - hot * 0.58;
      const clPpm = 14000 + hot * 12000;
      return { depthKm, pH: Math.min(11.6, pH), tempC, h2sPpm, redoxV, clPpm, hot, burstHit };
    }
  }

  function evaluate() {
    const env = localChemistry();
    const al = ALLOYS[G.alloy];

    // Operating potential E = blend of local redox + player's draggable potentiostat bias!
    const E = Math.max(-1.4, Math.min(1.6, env.redoxV * 0.25 + G.biasV * 0.75));
    const ePit = al.ePitBase - 0.0038 * Math.max(0, env.tempC - 15) - 0.08 * Math.log10(env.clPpm / 19000);
    const eRp = ePit - (G.alloy === "ti12" || G.alloy === "c276" ? 0.08 : 0.26);
    const eHyd = G.alloy === "c276" ? -0.95 : -0.58 - 0.059 * Math.max(0, env.pH - 4);

    // Amphoteric Al dissolution on Enceladus (pH > 8.5 -> AlO2-!)
    const alkDissolve = al.alkTrap && env.pH > 8.5 && (!G.ceramic || env.pH > 10.2);
    const acidDissolve = (G.alloy === "al7075" && env.pH < 4.0) || (G.alloy === "ss316" && env.pH < 4.1 && E > -0.55) || (G.alloy === "ti64" && env.pH < 3.2);
    const pitting = E > ePit;
    const hydrideRisk = E < eHyd;

    // Fracture Mechanics K_I vs K_ISCC
    const kApplied = 16 + env.depthKm * 4.8 + env.burstHit * 8;
    const hCharge = (env.h2sPpm / 680) * (G.ceramic ? 0.35 : 1.0) + (hydrideRisk ? 0.45 : 0);
    const kIscc = Math.max(14, al.kIscc * (1 - al.h2sSens * Math.min(1.1, hCharge)));
    const scc = kApplied >= kIscc;

    let curLogI = al.iPass;
    let cr = 0.02;
    let stateText = `PASSIVE ${G.alloy === "al7075" ? "Al₂O₃" : G.alloy === "ss316" ? "Cr₂O₃" : G.alloy === "c276" ? "Cr₂O₃·MoO₃" : "TiO₂"} LOCKED`;

    if (alkDissolve) {
      curLogI = -3.1; cr = 2.4 + (env.pH - 8.5) * 1.1; stateText = "⚠ AMPHOTERIC AlO₂⁻ DISSOLUTION!";
    } else if (pitting) {
      curLogI = Math.min(-1.5, al.iPass + (E - ePit) * 8); cr = 1.6 + (E - ePit) * 4.2; stateText = "⚠ PITTING / TRANSPASSIVE (E > E_pit)!";
    } else if (acidDissolve) {
      curLogI = -3.4; cr = 1.8; stateText = "⚠ ACIDIC ACTIVE DISSOLUTION!";
    } else if (scc) {
      curLogI = -4.2; cr = 1.9; stateText = "⚠ H₂S STRESS CORROSION CRACKING (K<sub>I</sub> ≥ K<sub>ISCC</sub>)!";
    } else if (hydrideRisk) {
      curLogI = -4.0; cr = 0.9; stateText = "⚠ CATHODIC HYDRIDE CHARGING!";
    }

    const safe = !alkDissolve && !pitting && !acidDissolve && !scc && !hydrideRisk;
    return { env, al, E, ePit, eRp, eHyd, kApplied, kIscc, curLogI, cr, alkDissolve, pitting, acidDissolve, hydrideRisk, scc, safe, stateText };
  }

  // ---------------------------------------------------------------------------
  // DUAL-VOICE COMMS & CONTROLS
  // ---------------------------------------------------------------------------
  function say(html, clipId = null) {
    document.getElementById("comms-msg").innerHTML = html;
    const isMentor = clipId && CorrAudio.isMentorClip(clipId);
    const bay = document.getElementById("comms-bay");
    bay.classList.toggle("mentor-active", Boolean(isMentor));
    document.getElementById("comms-speaker").textContent = isMentor ? "ANTHONY // LEAD ENGINEER" : "CORR-COMP // CRYOBOT AI";
    document.getElementById("comms-state").textContent = isMentor ? "MENTOR INTERCOM" : "LAB VOICE";
    document.getElementById("comms-state").style.color = isMentor ? "var(--gold)" : "var(--teal)";
    if (clipId) CorrAudio.speak(clipId);
  }

  window.beginWorld = function (wId) {
    G.started = true;
    document.getElementById("ov-start").classList.add("hidden");
    switchWorld(wId, true);
  };

  window.switchWorld = function (wId, speakIntro = false) {
    G.world = wId;
    G.ended = false;
    G.hp = 100;
    G.bot = { nx: 0.50, ny: 0.34, vx: 0, vy: 0, facing: 1, tilt: 0, armExt: 0 };
    G.waypoint = null;
    G.bursts = [];
    G.trail = [];
    G.lastTrap = "";
    G.probed = false;
    G.probeRing = 0;
    WORLDS[wId].sites.forEach(s => { s.prog = 0; });
    document.getElementById("ov-end").classList.add("hidden");

    document.getElementById("wp-europa").classList.toggle("active", wId === "europa");
    document.getElementById("wp-enceladus").classList.toggle("active", wId === "enceladus");
    CorrAudio.sfxBeacon(wId === "europa" ? 7 : 5);
    renderAlloyBay();
    if (speakIntro || G.started) {
      if (wId === "europa") {
        say(`<b>Europa Ocean Deployed!</b> Ocean chemistry is <b>unverified</b> — press <b>P</b> (or click <b>DROP PROBE</b>) to identify the brine, then fly with <b>WASD / Click</b> to all 3 sites and hold <b>SPACE</b> to sample!`, "m08_intro");
      } else {
        say(`<b>Enceladus Ocean Deployed!</b> Drop your chemistry probe (<b>P</b>) to measure the tiger-stripe geyser brine, watch out for upward cryo-plume jets, and inspect the Pourbaix diagram before trusting Al-7075!`, "m13_intro");
      }
    }
  };

  window.deployProbe = function () {
    if (!G.started) return;
    G.probed = true;
    G.probeRing = 0.01;
    CorrAudio.sfxScan();
    const env = localChemistry();
    renderAlloyBay();
    if (G.world === "europa") {
      say(`<b>Chemistry Probe Locked (EUROPA):</b> Radiolytic O<sub>2</sub> meltwater at the ice ceiling transitioning to <b>acidic pH 3.1, 680 ppm H<sub>2</sub>S</b> hydrothermal smokers! Watch K<sub>I</sub> vs K<sub>ISCC</sub>!`);
    } else {
      say(`<b>Chemistry Probe Locked (ENCELADUS):</b> Hot <b>alkaline pH ${env.pH.toFixed(1)} Na<sub>2</sub>CO<sub>3</sub></b> geyser brine! Amphoteric Al-7075 dissolves as AlO<sub>2</sub>⁻ here — select Ti-Gr12 or C-276!`);
    }
  };

  window.pickAlloy = function (id) {
    G.alloy = id;
    CorrAudio.sfxInstall();
    renderAlloyBay();
  };

  window.toggleOpt = function (prop) {
    G[prop] = !G[prop];
    CorrAudio.sfxInstall();
    renderAlloyBay();
  };

  window.setHoldScan = function (v) { G.holdScan = v; };

  window.setScope = function (m) {
    G.scope = m;
    CorrAudio.sfxView();
    ["pourbaix", "pol", "frac"].forEach(k => {
      const el = document.getElementById("st-" + k);
      if (el) el.classList.toggle("active", k === m);
    });
    const gloss = document.getElementById("scope-glossary");
    if (gloss) {
      if (m === "frac") {
        gloss.style.display = "block";
        gloss.innerHTML = `<b style="color:var(--gold);">K<sub>I</sub></b> = Mode-I Stress Intensity (MPa√m, tension opening a crack tip) · <b style="color:var(--teal);">SCC</b> = Stress Corrosion Cracking · Keep <b style="color:#fff;">K<sub>I</sub> &lt; K<sub>ISCC</sub></b>!`;
      } else if (m === "pol") {
        gloss.style.display = "block";
        gloss.innerHTML = `<b style="color:var(--gold);">E<sub>pp</sub></b> = Passivation Potential · <b style="color:var(--danger);">E<sub>pit</sub></b> = Pitting Breakdown · <b style="color:var(--teal);">E<sub>rp</sub></b> = Repassivation`;
      } else {
        gloss.style.display = "none";
      }
    }
  };

  window.toggleBigPlot = function () {
    G.bigPlotOpen = !G.bigPlotOpen;
    if (G.bigPlotOpen) CorrAudio.sfxOpenPanel(); else CorrAudio.sfxClosePanel();
    document.getElementById("plot-modal").classList.toggle("show", G.bigPlotOpen);
  };

  window.toggleTimeDilation = function () {
    G.timeDilated = !G.timeDilated;
    const b = document.getElementById("btn-time");
    if (b) {
      b.textContent = G.timeDilated ? "⏱ TIME: 0.1×" : "⏱ TIME: 1.0×";
      b.className = G.timeDilated ? "lcars-btn cyan" : "lcars-btn coral";
    }
    if (G.timeDilated) CorrAudio.sfxScan(); else CorrAudio.sfxWake();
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

  function renderAlloyBay() {
    const grid = document.getElementById("alloy-grid");
    grid.innerHTML = Object.keys(ALLOYS).map(k => {
      const a = ALLOYS[k];
      const cls = G.alloy === k ? (k === "al7075" && G.world === "enceladus" ? "warn" : "on") : "";
      return `<button class="mini-btn ${cls}" onclick="pickAlloy('${k}')">${a.name}</button>`;
    }).join("");
    const cb = document.getElementById("btn-ceramic");
    cb.className = `mini-btn ${G.ceramic ? "good" : ""}`;
    cb.textContent = G.ceramic ? "✓ Ceramic Barrier ON" : "Ceramic Barrier";
    const pb = document.getElementById("btn-probe");
    if (pb) {
      pb.className = `mini-btn ${G.probed ? "good" : ""}`;
      pb.textContent = G.probed ? "✓ BRINE PROBED" : "DROP PROBE [P]";
    }
  }

  // ---------------------------------------------------------------------------
  // INPUT HANDLERS: WASD / CLICK-TO-FLY / DRAG DIRECTLY ON PLOTS!
  // ---------------------------------------------------------------------------
  window.addEventListener("keydown", e => {
    if (window.__CORR_MODAL_OPEN__ || (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))) return;
    const k = e.key.toLowerCase();
    G.keys[k] = true;
    if (k === " ") { G.holdScan = true; e.preventDefault(); }
    if (k === "p") deployProbe();
    if (k === "t") toggleTimeDilation();
    if (k === "q") G.biasV = Math.max(-1.2, G.biasV - 0.05);
    if (k === "e") G.biasV = Math.min(1.4, G.biasV + 0.05);
  });
  window.addEventListener("keyup", e => {
    if (window.__CORR_MODAL_OPEN__ || (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))) return;
    const k = e.key.toLowerCase();
    G.keys[k] = false;
    if (k === " ") G.holdScan = false;
  });

  // Click or drag directly inside the ocean to fly there!
  let oceanDrag = false;
  function setOceanTarget(ev) {
    const rect = cv.getBoundingClientRect();
    const nx = Math.max(0.06, Math.min(0.94, (ev.clientX - rect.left) / rect.width));
    const ny = Math.max(0.14, Math.min(0.88, (ev.clientY - rect.top) / rect.height));
    G.waypoint = { nx, ny };
  }
  cv.addEventListener("mousedown", e => { oceanDrag = true; setOceanTarget(e); CorrAudio.sfxPick(1); });
  window.addEventListener("mousemove", e => { if (oceanDrag) setOceanTarget(e); });
  window.addEventListener("mouseup", () => { oceanDrag = false; G.draggingPlot = false; });

  // DRAG DIRECTLY ON THE POURBAIX OR ACTIVE-PASSIVE PLOT TO TUNE POTENTIAL E!
  function bindInteractivePlot(canvasEl) {
    function applyDrag(ev) {
      if (!G.lastPlotMeta || !G.lastPlotMeta.yToE) return;
      const rect = canvasEl.getBoundingClientRect();
      const y = ev.clientY - rect.top;
      const targetE = Math.max(-1.3, Math.min(1.5, G.lastPlotMeta.yToE(y)));
      const env = localChemistry();
      // Invert E = 0.25*redox + 0.75*biasV -> biasV = (E - 0.25*redox)/0.75
      G.biasV = Math.max(-1.5, Math.min(1.6, (targetE - 0.25 * env.redoxV) / 0.75));
    }
    canvasEl.addEventListener("mousedown", e => { G.draggingPlot = true; applyDrag(e); });
    canvasEl.addEventListener("mousemove", e => {
      const rect = canvasEl.getBoundingClientRect();
      G.plotHover = { x: e.clientX - rect.left, y: e.clientY - rect.top, target: canvasEl };
      if (G.draggingPlot) applyDrag(e);
    });
    canvasEl.addEventListener("mouseleave", () => { G.plotHover = null; });
  }
  bindInteractivePlot(scopeCv);
  bindInteractivePlot(bigScopeCv);

  function finish(won) {
    G.ended = true;
    const score = won ? Math.round(G.hp * 14) : 0;
    if (window.CorrCurriculum) CorrCurriculum.recordCompletion(G.world === "europa" ? "m08" : "m13", score, 0, won);
    const ov = document.getElementById("ov-end");
    ov.classList.remove("hidden");
    if (won) {
      CorrAudio.sfxDone();
      CorrAudio.speak("m08_win");
      const other = G.world === "europa" ? "enceladus" : "europa";
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--teal);letter-spacing:0.12em;">${G.world.toUpperCase()} EXPEDITION COMPLETE // ALL 3 BIO-SAMPLES SECURED</div>
        <h2>OCEAN WORLD <span>CONQUERED!</span></h2>
        <p>You piloted your <b>${ALLOYS[G.alloy].name}</b> Cryobot across every chemical zone on <b>${G.world.toUpperCase()}</b> and sampled all 3 sites with <b>${Math.round(G.hp)}% hull integrity</b> (Score: <b>${score}</b>)!</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:12px;">
          <button class="cta-glow" onclick="switchWorld('${other}', true)">FLY TO ${other.toUpperCase()} NEXT ▶</button>
          <button class="cta-glow cyan" onclick="window.location.href='../hq.html'">◀ RETURN TO HQ MAP</button>
        </div>
      `;
    } else {
      CorrAudio.sfxCritical();
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--danger);letter-spacing:0.12em;">CRYOBOT HULL BREACH // FORENSIC REVIEW</div>
        <h2>HULL <span style="color:var(--danger)">LOST!</span></h2>
        <p>Your hull failed inside ${G.world === "europa" ? "Europa's acidic H₂S hydrothermal plume" : "Enceladus's alkaline pH 11 carbonate chimney"}! Switch to <b>Ti-Gr12 (Mo/Ni)</b> or <b>Hastelloy C-276 + Ceramic Barrier</b>, drag the glowing dot on the Pourbaix plot into the green passive window, and dodge rising vent bursts!</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:12px;">
          <button class="cta-glow" onclick="switchWorld('${G.world}', true)">↻ RE-DEPLOY CRYOBOT</button>
          <button class="cta-glow cyan" onclick="window.location.href='../hq.html'">◀ RETURN TO HQ MAP</button>
        </div>
      `;
    }
  }

  // ---------------------------------------------------------------------------
  // 60 FPS SIMULATION UPDATE
  // ---------------------------------------------------------------------------
  function triggerExplosion() {
    G.exploding = true;
    G.explodeTimer = 0;
    G.debris = [];
    CorrAudio.sfxCritical();
    for (let i = 0; i < 42; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 0.08 + Math.random() * 0.32;
      G.debris.push({
        nx: G.bot.nx, ny: G.bot.ny,
        vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
        r: 2.5 + Math.random() * 5.5,
        col: i % 3 === 0 ? "#ffaa33" : i % 3 === 1 ? "#ff4769" : "#38d6ff",
        life: 2.4
      });
    }
  }

  function update(rawDt) {
    // Pause Cryobot simulation cleanly whenever Feedback modal or VHS Classroom is open!
    if (window.__CORR_MODAL_OPEN__) return;
    // ⏱ TIME DILATION: 0.1× slow-mo lets students pause & think calmly on the plots!
    const dt = (G.timeDilated && !G.exploding) ? rawDt * 0.1 : rawDt;
    G.time += dt;
    if (G.trapCooldown > 0) G.trapCooldown -= rawDt;
    const wd = WORLDS[G.world];

    if (G.exploding) {
      G.explodeTimer += rawDt;
      G.bot.ny = Math.min(0.92, G.bot.ny + rawDt * 0.08);
      G.bot.tilt += rawDt * 1.4;
      G.debris.forEach(d => { d.nx += d.vx * rawDt; d.ny += d.vy * rawDt; d.vy += rawDt * 0.06; d.life -= rawDt; });
      if (G.explodeTimer >= 2.3) {
        G.exploding = false;
        finish(false);
      }
      return;
    }

    // 1. Cryobot Piloting Physics (WASD/Arrows or Waypoint)
    let ax = 0, ay = 0;
    if (G.keys["a"] || G.keys["arrowleft"])  { ax -= 1; G.waypoint = null; }
    if (G.keys["d"] || G.keys["arrowright"]) { ax += 1; G.waypoint = null; }
    if (G.keys["w"] || G.keys["arrowup"])    { ay -= 1; G.waypoint = null; }
    if (G.keys["s"] || G.keys["arrowdown"])  { ay += 1; G.waypoint = null; }

    if (G.waypoint && ax === 0 && ay === 0) {
      const dx = G.waypoint.nx - G.bot.nx;
      const dy = G.waypoint.ny - G.bot.ny;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.015) { ax = dx / dist; ay = dy / dist; }
      else G.waypoint = null;
    }

    const thrust = 0.58;
    G.bot.vx = G.bot.vx * Math.pow(0.08, dt) + ax * thrust * dt;
    G.bot.vy = G.bot.vy * Math.pow(0.08, dt) + ay * thrust * dt;
    G.bot.nx = Math.max(0.06, Math.min(0.94, G.bot.nx + G.bot.vx * dt));
    G.bot.ny = Math.max(0.14, Math.min(0.87, G.bot.ny + G.bot.vy * dt));
    if (Math.abs(G.bot.vx) > 0.01) G.bot.facing = G.bot.vx >= 0 ? 1 : -1;
    G.bot.tilt = Math.max(-0.32, Math.min(0.32, G.bot.vy * 1.4 * G.bot.facing));

    // Thruster bubbles
    if (Math.hypot(G.bot.vx, G.bot.vy) > 0.03 && Math.random() < 0.65) {
      G.bubbles.push({
        nx: G.bot.nx - G.bot.facing * 0.042,
        ny: G.bot.ny + (Math.random() - 0.5) * 0.02,
        vx: -G.bot.facing * 0.04, vy: -0.04 - Math.random() * 0.04,
        r: 2 + Math.random() * 3, life: 1.1
      });
    }

    // 2. Spawn rising thermal / alkaline plume bursts from seafloor chimneys!
    if (G.started && !G.ended && Math.random() < dt * 1.25) {
      const v = wd.vents[Math.floor(Math.random() * wd.vents.length)];
      G.bursts.push({
        nx: v.nx + (Math.random() - 0.5) * 0.05,
        ny: v.ny,
        vx: (Math.random() - 0.5) * 0.03,
        vy: -0.11 - Math.random() * 0.07,
        r: 0.055 + Math.random() * 0.045,
        life: 5.5
      });
    }
    for (let i = G.bursts.length - 1; i >= 0; i--) {
      const b = G.bursts[i];
      b.nx += b.vx * dt; b.ny += b.vy * dt; b.r += dt * 0.012; b.life -= dt;
      // Enceladus tiger-stripe geyser plumes physically push the Cryobot upward!
      if (G.world === "enceladus" && Math.hypot((G.bot.nx - b.nx) * 1.5, G.bot.ny - b.ny) < b.r) {
        G.bot.vy -= 0.75 * dt;
      }
      if (b.life <= 0 || b.ny < 0.05) G.bursts.splice(i, 1);
    }
    if (G.probeRing > 0 && G.probeRing < 1.2) {
      G.probeRing += dt * 1.35;
      if (G.probeRing >= 1.2) G.probeRing = 0;
    }

    // 3. Sampling Beam Interaction (Hold SPACE or button near any site!)
    G.scanningSite = null;
    let doneCount = 0;
    wd.sites.forEach(s => {
      if (s.prog >= 100) { doneCount++; return; }
      const d = Math.hypot((G.bot.nx - s.nx) * 1.5, G.bot.ny - s.ny);
      if (G.started && !G.ended && d < 0.16 && (G.holdScan || d < 0.095)) {
        G.scanningSite = s;
        s.prog = Math.min(100, s.prog + dt * 26);
        if (s.prog >= 100) {
          CorrAudio.sfxLockChime();
          say(`<b>Sample Acquired: ${s.name}!</b> Chemistry logged to Locke Lab database—pilot to the remaining beacons!`);
        }
      }
    });
    G.bot.armExt += ((G.scanningSite ? 1 : 0) - G.bot.armExt) * Math.min(1, dt * 8);

    // 4. Electrochemistry Evaluation + Damage + Mentor Hints
    const r = evaluate();
    if (G.started && !G.ended) {
      G.trailTimer += dt;
      if (G.trailTimer > 0.25) {
        G.trailTimer = 0;
        G.trail.push({ pH: r.env.pH, E: r.E });
        if (G.trail.length > 48) G.trail.shift();
      }
      if (!r.safe) {
        G.hp = Math.max(0, G.hp - dt * (3.2 + r.cr * 2.4));
        if (Math.random() < 0.45) {
          G.sparks.push({
            nx: G.bot.nx + (Math.random() - 0.5) * 0.05,
            ny: G.bot.ny + (Math.random() - 0.5) * 0.04,
            vx: (Math.random() - 0.5) * 0.06, vy: -0.05 - Math.random() * 0.05,
            col: r.alkDissolve ? "#ffffff" : r.scc ? "#c78aff" : "#ffaa33",
            life: 0.9
          });
        }
        if (G.trapCooldown <= 0) {
          if (r.alkDissolve && G.lastTrap !== "alk") {
            G.lastTrap = "alk"; G.trapCooldown = 8;
            CorrAudio.sfxPinhole();
            say(`<b>Anthony (Mentor) — AMPHOTERIC ALUMINUM ON ENCELADUS!</b> Enceladus's pH ${r.env.pH.toFixed(1)} carbonate ocean dissolves Al₂O₃ straight into soluble AlO₂⁻! Check the Pourbaix chart and switch to Ti-Gr12 or C-276!`, "m01_amphoteric_trap");
          } else if (r.scc && G.lastTrap !== "scc") {
            G.lastTrap = "scc"; G.trapCooldown = 8;
            CorrAudio.sfxPinhole();
            say(`<b>Anthony — STRESS CORROSION CRACKING (SCC)!</b> Hot hydrothermal H₂S pumps atomic hydrogen into the hull, dropping the cracking threshold <b>K<sub>ISCC</sub></b> below the crack-tip stress intensity <b>K<sub>I</sub></b> (${r.kApplied.toFixed(0)} MPa√m)! Switch to Ti-Gr12 + Ceramic Barrier, or pull clear of the plume!`, "m08_h2s_trap");
          }
        }
      }
      if (G.hp <= 0 && !G.exploding) triggerExplosion();
      else if (doneCount === wd.sites.length) finish(true);
    }

    // 5. Update HUD & Particles
    document.getElementById("hud-hp").textContent = `${Math.round(G.hp)}%`;
    document.getElementById("hud-hp").style.color = G.hp > 60 ? "var(--teal)" : G.hp > 30 ? "var(--amber)" : "var(--danger)";
    document.getElementById("hud-samp").textContent = `${doneCount} / ${wd.sites.length}`;
    document.getElementById("wh-title").textContent = wd.name;
    document.getElementById("wh-chem").textContent = G.probed
      ? `Depth: ${r.env.depthKm.toFixed(1)} km · pH ${r.env.pH.toFixed(1)} · ${Math.round(r.env.tempC)} °C · ${G.world === "europa" ? "H₂S: " + Math.round(r.env.h2sPpm) + " ppm" : "Na₂CO₃ Brine"}`
      : `Depth: ${r.env.depthKm.toFixed(1)} km · CHEMISTRY: UNKNOWN — PRESS [P] TO DROP PROBE!`;
    const stEl = document.getElementById("wh-state");
    stEl.innerHTML = r.stateText;
    stEl.style.color = r.safe ? "var(--teal)" : "var(--danger)";

    document.getElementById("rig-bias-lbl").innerHTML = `E<sub>op</sub>: ${r.E >= 0 ? "+" : ""}${r.E.toFixed(2)} V SHE`;
    document.getElementById("rig-cr").textContent = `CR: ${r.cr.toFixed(2)} mm/yr`;
    document.getElementById("rig-k").innerHTML = `K<sub>I</sub> / K<sub>ISCC</sub>: ${r.kApplied.toFixed(0)} / ${r.kIscc.toFixed(0)} MPa√m`;
    document.getElementById("pm-summary").textContent = `${ALLOYS[G.alloy].name} on ${G.world.toUpperCase()} — pH ${r.env.pH.toFixed(1)}, E = ${r.E >= 0 ? "+" : ""}${r.E.toFixed(2)} V SHE, CR = ${r.cr.toFixed(2)} mm/yr`;

    document.getElementById("sample-hud").innerHTML = wd.sites.map(s => `
      <div class="s-row">
        <span style="color:${s.prog >= 100 ? 'var(--teal)' : '#dbeafe'}">${s.prog >= 100 ? '★ ' : '◎ '}${s.name}</span>
        <strong style="color:${s.prog >= 100 ? 'var(--teal)' : 'var(--gold)'}">${Math.round(s.prog)}%</strong>
      </div>
    `).join("");

    CorrAudio.updatePhysicsAudio(dt, { pitting: r.pitting || r.scc || r.alkDissolve ? 0.55 : 0, fizz: r.hydrideRisk ? 0.6 : 0, stress: 0 });

    G.motes.forEach(m => { m.y += m.vy * dt; if (m.y > 1) { m.y = 0; m.x = Math.random(); } });
    for (let i = G.bubbles.length - 1; i >= 0; i--) { const b = G.bubbles[i]; b.nx += b.vx * dt; b.ny += b.vy * dt; b.life -= dt; if (b.life <= 0) G.bubbles.splice(i, 1); }
    for (let i = G.sparks.length - 1; i >= 0; i--) { const s = G.sparks[i]; s.nx += s.vx * dt; s.ny += s.vy * dt; s.life -= dt; if (s.life <= 0) G.sparks.splice(i, 1); }
  }

  // ---------------------------------------------------------------------------
  // RENDER 1: MULTI-LAYER ANIMATED OCEAN WORLD + ARTICULATED PILOTED CRYOBOT!
  // ---------------------------------------------------------------------------
  function renderOcean() {
    const { w, h } = resizeOcean();
    const wd = WORLDS[G.world];
    const r = evaluate();

    // 1. Painterly pure-environment backdrop with gentle parallax + explosion camera shake!
    const shakeX = G.exploding ? Math.sin(G.explodeTimer * 58) * Math.max(0, 14 * (1 - G.explodeTimer / 1.5)) : 0;
    const shakeY = G.exploding ? Math.cos(G.explodeTimer * 52) * Math.max(0, 12 * (1 - G.explodeTimer / 1.5)) : 0;
    const bg = G.world === "europa" ? (euReady ? imgEuropa : null) : (enReady ? imgEnceladus : null);
    if (bg) {
      const parX = (G.bot.nx - 0.5) * -18 + shakeX;
      const parY = (G.bot.ny - 0.5) * -10 + shakeY;
      ctx.drawImage(bg, parX - 18, parY - 12, w + 36, h + 24);
    } else {
      ctx.fillStyle = "#061124"; ctx.fillRect(0, 0, w, h);
    }

    // Time-Dilation 0.1× glowing warp frame!
    if (G.timeDilated) {
      ctx.save();
      ctx.strokeStyle = "rgba(56, 214, 255, 0.72)";
      ctx.lineWidth = 8;
      ctx.strokeRect(4, 4, w - 8, h - 8);
      ctx.fillStyle = "rgba(10, 28, 65, 0.22)";
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
    }

    // 2. Animated shimmering underwater caustic light beams from the ice ceiling!
    ctx.save();
    for (let i = 0; i < 5; i++) {
      const bx = (0.14 + i * 0.19 + Math.sin(G.time * 0.35 + i) * 0.03) * w;
      const grad = ctx.createLinearGradient(bx, 0, bx + 40, h * 0.78);
      grad.addColorStop(0, `rgba(${wd.causticCol}, 0.14)`);
      grad.addColorStop(1, `rgba(${wd.causticCol}, 0)`);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(bx - 28, 0); ctx.lineTo(bx + 28, 0);
      ctx.lineTo(bx + 95, h * 0.78); ctx.lineTo(bx - 55, h * 0.78);
      ctx.closePath(); ctx.fill();
    }
    ctx.restore();

    // 3. Rising eruptive thermal / alkaline plume bursts (dodgeable hazards!)
    G.bursts.forEach(b => {
      const bx = b.nx * w, by = b.ny * h, br = b.r * h;
      const g = ctx.createRadialGradient(bx, by, br * 0.15, bx, by, br);
      g.addColorStop(0, `rgba(${wd.plumeCol}, ${(Math.min(1, b.life / 2) * 0.52).toFixed(2)})`);
      g.addColorStop(1, `rgba(${wd.plumeCol}, 0)`);
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(bx, by, br, 0, Math.PI * 2); ctx.fill();
      if (G.world === "enceladus") {
        // Icy geyser jet streaks shooting upward!
        ctx.strokeStyle = `rgba(224,242,254,${Math.min(0.65, b.life / 3).toFixed(2)})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(bx - br * 0.3, by + br * 0.5); ctx.lineTo(bx - br * 0.3, by - br * 0.6);
        ctx.moveTo(bx + br * 0.25, by + br * 0.4); ctx.lineTo(bx + br * 0.25, by - br * 0.7); ctx.stroke();
      }
    });
    // Expanding Blind Chemistry Probe Sonar Ring!
    if (G.probeRing > 0) {
      ctx.save();
      ctx.strokeStyle = G.world === "europa" ? `rgba(56,214,255,${Math.max(0, 1 - G.probeRing)})` : `rgba(199,138,255,${Math.max(0, 1 - G.probeRing)})`;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(G.bot.nx * w, G.bot.ny * h, G.probeRing * Math.min(w, h) * 0.55, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Drifting luminescent ice/mineral motes & bubbles
    G.motes.forEach(m => {
      ctx.fillStyle = `rgba(${wd.causticCol}, ${m.a})`;
      ctx.beginPath(); ctx.arc(m.x * w, m.y * h, m.r, 0, Math.PI * 2); ctx.fill();
    });
    G.bubbles.forEach(b => {
      ctx.strokeStyle = `rgba(180, 240, 255, ${(b.life * 0.75).toFixed(2)})`;
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(b.nx * w, b.ny * h, b.r, 0, Math.PI * 2); ctx.stroke();
    });

    // 5. Three Glowing Interactive Ocean Sampling Beacons!
    wd.sites.forEach(s => {
      const sx = s.nx * w, sy = s.ny * h;
      const pulse = 1 + Math.sin(G.time * 4) * 0.14;
      const done = s.prog >= 100;
      const col = done ? "#2ee8a5" : s.col;

      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.4;
      ctx.beginPath(); ctx.arc(sx, sy, 22 * pulse, 0, Math.PI * 2); ctx.stroke();

      // Progress arc right around the sampling target!
      if (s.prog > 0) {
        ctx.strokeStyle = "#2ee8a5"; ctx.lineWidth = 4.5;
        ctx.beginPath();
        ctx.arc(sx, sy, 28, -Math.PI / 2, -Math.PI / 2 + (s.prog / 100) * Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = "rgba(6, 13, 30, 0.84)";
      ctx.beginPath(); ctx.roundRect(sx - 86, sy - 44, 172, 20, 99); ctx.fill();
      ctx.fillStyle = col; ctx.font = "bold 9.5px SF Mono, monospace"; ctx.textAlign = "center";
      ctx.fillText(done ? `★ ${s.name}` : `◎ ${s.name}`, sx, sy - 31);
      ctx.restore();
    });

    // Waypoint marker if player clicked to fly
    if (G.waypoint) {
      const wx = G.waypoint.nx * w, wy = G.waypoint.ny * h;
      ctx.strokeStyle = "rgba(255, 209, 102, 0.7)"; ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.arc(wx, wy, 12, 0, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
    }

    // 6. ARTICULATED PLAYER-PILOTED CRYOBOT!
    const cx = G.bot.nx * w;
    const cy = G.bot.ny * h + Math.sin(G.time * 3.1) * 3.5;

    // Raman / Electrochemical Sampling Laser Beam when scanning!
    if (G.scanningSite) {
      const tx = G.scanningSite.nx * w, ty = G.scanningSite.ny * h;
      ctx.save();
      ctx.strokeStyle = "rgba(46, 232, 165, 0.9)"; ctx.lineWidth = 3.5;
      ctx.shadowColor = "#2ee8a5"; ctx.shadowBlur = 16;
      ctx.beginPath(); ctx.moveTo(cx + G.bot.facing * 36, cy + 12); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(cx + G.bot.facing * 36, cy + 12); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(G.bot.facing, 1);
    ctx.rotate(G.bot.tilt);

    // Dynamic volumetric headlights!
    const beam = ctx.createRadialGradient(38, 2, 4, 150, 10, 145);
    beam.addColorStop(0, "rgba(255, 232, 160, 0.44)");
    beam.addColorStop(1, "rgba(255, 232, 160, 0)");
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.moveTo(34, -8); ctx.lineTo(220, -65); ctx.lineTo(220, 72); ctx.lineTo(34, 10); ctx.closePath(); ctx.fill();

    // Iridescent electrochemical passive film aura (green/cyan when safe, pulsing crimson/violet when compromised!)
    const aura = ctx.createRadialGradient(0, 0, 22, 0, 0, 62);
    aura.addColorStop(0, r.safe ? "rgba(46, 232, 165, 0.34)" : r.alkDissolve ? "rgba(255,255,255,0.42)" : "rgba(255, 71, 105, 0.45)");
    aura.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = aura; ctx.beginPath(); ctx.arc(0, 0, 62, 0, Math.PI * 2); ctx.fill();

    // Tail fins & glowing thruster ring
    ctx.fillStyle = "#d9982b";
    ctx.beginPath(); ctx.moveTo(-42, -4); ctx.lineTo(-56, -20); ctx.lineTo(-32, -10); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-42, 6); ctx.lineTo(-54, 18); ctx.lineTo(-32, 10); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#38d6ff";
    ctx.beginPath(); ctx.ellipse(-45, 1, 5, 9, 0, 0, Math.PI * 2); ctx.fill();

    // Articulated Titanium-Silver Pressure Hull
    const hullG = ctx.createLinearGradient(0, -22, 0, 22);
    hullG.addColorStop(0, "#eef6ff");
    hullG.addColorStop(0.5, G.alloy === "al7075" ? "#a6bdd6" : G.alloy === "c276" ? "#98a6c4" : "#b8cbe0");
    hullG.addColorStop(1, "#334766");
    ctx.fillStyle = hullG;
    ctx.strokeStyle = r.safe ? "#2ee8a5" : "#ff4769";
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.ellipse(0, 0, 44, 19, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

    // Ceramic white/cyan barrier stripe if installed
    if (G.ceramic) {
      ctx.strokeStyle = "#7be6ff"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-24, -15); ctx.lineTo(14, -15); ctx.stroke();
    }

    // Golden-Amber Quartz Nose Dome!
    const domeG = ctx.createRadialGradient(26, -5, 3, 24, 0, 20);
    domeG.addColorStop(0, "#fff4c2");
    domeG.addColorStop(0.55, "#ffaa33");
    domeG.addColorStop(1, "#9a4a0c");
    ctx.fillStyle = domeG;
    ctx.beginPath(); ctx.arc(24, 0, 15, -Math.PI * 0.55, Math.PI * 0.55); ctx.fill();

    // Articulated robotic sampling arm under belly!
    const armLen = 12 + G.bot.armExt * 20;
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(8, 16); ctx.lineTo(18 + armLen * 0.5, 22 + G.bot.armExt * 4); ctx.lineTo(22 + armLen, 14); ctx.stroke();
    ctx.fillStyle = "#38d6ff";
    ctx.beginPath(); ctx.arc(22 + armLen, 14, 3.5, 0, Math.PI * 2); ctx.fill();

    ctx.restore();

    // Corrosion sparks / aluminate dissolution clouds / EXPLOSION SHOCKWAVE & DEBRIS!
    G.sparks.forEach(s => {
      ctx.fillStyle = s.col;
      ctx.globalAlpha = Math.max(0, s.life);
      ctx.beginPath(); ctx.arc(s.nx * w, s.ny * h, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    });
    if (G.exploding) {
      const ex = G.bot.nx * w, ey = G.bot.ny * h;
      const ringR = G.explodeTimer * 185;
      ctx.save();
      ctx.strokeStyle = `rgba(255, 170, 51, ${Math.max(0, 1 - G.explodeTimer / 1.4).toFixed(2)})`;
      ctx.lineWidth = 7;
      ctx.beginPath(); ctx.arc(ex, ey, ringR, 0, Math.PI * 2); ctx.stroke();
      const flash = ctx.createRadialGradient(ex, ey, 6, ex, ey, Math.max(20, 120 * (1 - G.explodeTimer / 1.6)));
      flash.addColorStop(0, `rgba(255, 245, 200, ${Math.max(0, 0.9 - G.explodeTimer * 0.7).toFixed(2)})`);
      flash.addColorStop(0.5, `rgba(255, 95, 55, ${Math.max(0, 0.7 - G.explodeTimer * 0.5).toFixed(2)})`);
      flash.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = flash; ctx.beginPath(); ctx.arc(ex, ey, 140, 0, Math.PI * 2); ctx.fill();
      G.debris.forEach(d => {
        ctx.fillStyle = d.col;
        ctx.globalAlpha = Math.max(0, d.life / 2.4);
        ctx.beginPath(); ctx.arc(d.nx * w, d.ny * h, d.r, 0, Math.PI * 2); ctx.fill();
      });
      ctx.globalAlpha = 1;
      ctx.restore();
    }
  }

  // ---------------------------------------------------------------------------
  // RENDER 2: HIGH-DPI TEXTBOOK ELECTROCHEMISTRY PLOTS (MINI + EXPANDED!)
  // ---------------------------------------------------------------------------
  function renderPlots() {
    const r = evaluate();
    const targets = G.bigPlotOpen ? [scopeCv, bigScopeCv] : [scopeCv];
    targets.forEach(c => {
      const hov = (G.plotHover && G.plotHover.target === c) ? G.plotHover : null;
      if (G.scope === "pourbaix") {
        G.lastPlotMeta = EchemPlots.drawPourbaix(c, {
          alloyId: G.alloy,
          alloyName: r.al.name,
          pH: r.env.pH,
          E: r.E,
          ePit: r.ePit,
          safe: r.safe,
          trail: G.trail,
          hover: hov
        });
      } else if (G.scope === "pol") {
        G.lastPlotMeta = EchemPlots.drawPolarization(c, {
          ePP: r.al.ePP,
          ePit: r.ePit,
          eRp: r.eRp,
          iPassLog: r.al.iPass,
          iCritLog: r.al.iCrit,
          iLimLog: G.world === "europa" ? (-4.2 - r.env.hot * 0.8) : -4.8,
          eRedox: r.env.redoxV,
          pH: r.env.pH,
          E: r.E,
          curLogI: r.curLogI,
          safe: r.safe
        });
      } else {
        EchemPlots.drawFracture(c, {
          kApplied: r.kApplied,
          kIscc: r.kIscc,
          kIc: r.al.kIc,
          stage2Log: -6.2
        });
        G.lastPlotMeta = null;
      }
    });
  }

  function renderWaveform() {
    const ww = wCv.width, wh = wCv.height;
    wctx.clearRect(0, 0, ww, wh); wctx.fillStyle = "#040d1d"; wctx.fillRect(0, 0, ww, wh);
    const amp = CorrAudio.getSpeakingAmp(), isMentor = CorrAudio.getSpeaker() === "mentor";
    const bars = 26, bw = (ww - 12) / bars;
    for (let i = 0; i < bars; i++) {
      const env = Math.sin((i / (bars - 1)) * Math.PI);
      const h = 2 + Math.sin(G.time * 3 + i * 0.5) * 1.6 + amp * env * (10 + Math.abs(Math.sin(G.time * 18 + i)) * 14);
      wctx.fillStyle = amp > 0.08 ? (isMentor ? "#ffaa33" : "#38d6ff") : (isMentor ? "#c78aff" : "#2ee8a5");
      wctx.fillRect(6 + i * bw, (wh - h) / 2, bw - 2, h);
    }
  }

  renderAlloyBay();
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    renderOcean();
    renderPlots();
    renderWaveform();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
