// =============================================================================
// CORROSION OPS // MISSION 09: Electrochemical Escape (Tactile Workbench Rebuild)
// - Hand-crafted 2D coastal fortress window & contraband stone workbench (zero AI art)
// - Direct canvas drag-and-drop:
//     1) Drag Red (+) & Black (−) alligator clips onto Steel Bar & Copper Mesh
//     2) Drag insulating tape collars on the steel bar to narrow the kerf (100 -> 2 mm)
//     3) Drag the copper counter-electrode mesh closer/farther to slash IR drop
//     4) Click/pour Salt, Vinegar, and Hot Tea into the poultice sponge
// - Active overnight escape (10:00 PM -> 6:00 AM):
//     * Re-wet drying poultice sponge [W] to keep electrolyte resistance low
//     * Hold Kill Switch [SPACE] when the guard's flashlight sweeps the window
//     * Animated steel bar snap & recoil when 12.0 mm dissolves through!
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

  // Illustrated coastal fortress jail cell art (hybrid background + live interactive workbench!)
  const jailBg = new Image();
  let jailBgReady = false;
  jailBg.onload = () => { jailBgReady = true; };
  jailBg.src = "../assets/jail_bar_bg.jpg";

  // Key geometry anchors on the 1280x460 canvas
  const BAR_X = 512, BAR_W = 54, BAR_TOP = 64, BAR_BOT = 372, BAR_MID = 218;
  const BATT_X = 122, BATT_Y = 236, BATT_W = 148, BATT_H = 124;
  const BATT_POS_TERM = { x: BATT_X + 42, y: BATT_Y - 14 };
  const BATT_NEG_TERM = { x: BATT_X + 106, y: BATT_Y - 14 };
  const BAR_LUG = { x: BAR_X + BAR_W / 2, y: 112 };

  // Stars & coastal backdrop constants
  const STARS = Array.from({ length: 42 }, (_, i) => ({
    x: 310 + ((i * 197) % 520),
    y: 44 + ((i * 89) % 190),
    r: 0.9 + (i % 3) * 0.55,
    ph: i * 0.7
  }));

  const J = {
    started: false,
    running: false,
    ended: false,
    wonAnim: false,
    wonTimer: 0,
    scope: "faraday",
    flowConv: "electrons", // "electrons" (e⁻: Anode→Batt+→Batt−→Cathode) | "conventional" (I: Batt+→Anode→Electrolyte→Cathode→Batt−)
    time: 0,
    simHours: 0,        // 0 -> 8.0 hours (10:00 PM -> 6:00 AM)
    barRemaining: 12.0, // mm steel bar diameter

    // Direct physical rig state!
    redTarget: "free",    // "free" | "bar" | "mesh"
    blackTarget: "free",  // "free" | "bar" | "mesh"
    redPos: { x: 235, y: 170 },
    blackPos: { x: 295, y: 205 },

    kerfMm: 80,           // Continuous 2..100 mm via dragging tape collars!
    gapCm: 5.2,           // Continuous 0.4..6.0 cm via dragging copper mesh!

    // Electrolyte poultice ingredients
    hasSalt: false,
    hasVinegar: false,
    hasWarm: false,
    moisture: 100,        // Drops during overnight run due to I²R heating; re-wet with [W] or click!

    // Overnight guard patrol mechanics
    killSwitch: false,    // Hold SPACE or button during flashlight sweep
    guardPhase: "idle",   // "idle" | "warn" | "sweep"
    guardTimer: 0,
    guardX: -120,
    patrol1Done: false,
    patrol2Done: false,
    suspicion: 0,         // 0..100 (caught at 100!)

    // Interactive dragging state
    dragItem: null,       // "red" | "black" | "tape_top" | "tape_bot" | "mesh"
    hoverItem: null,

    trapSpoken: false,
    bubbles: [],
    rustDrops: [],
    sparks: [],
    pourDrops: []
  };

  function getMeshX() {
    // Map gapCm (0.4 .. 6.0) -> pixel X (BAR_X + BAR_W + 20 .. BAR_X + BAR_W + 175)
    const t = (J.gapCm - 0.4) / (6.0 - 0.4);
    return Math.round(BAR_X + BAR_W + 22 + t * 150);
  }

  function getMeshLug() {
    return { x: getMeshX() + 12, y: 122 };
  }

  function getKerfPx() {
    // Visual kerf height on main bar (12px at 2mm .. 150px at 100mm)
    return 12 + ((J.kerfMm - 2) / 98) * 138;
  }

  function getBrewInfo() {
    let cond = 0.09, mult = 1.0, name = "Tap Water", pH = 7.0;
    if (J.hasSalt)    { cond += 7.4;  mult *= 1.15; name = "Salt Brine (NaCl)"; pH = 6.8; }
    if (J.hasVinegar) { cond += 3.2;  mult *= 1.22; name = J.hasSalt ? "Salt + Vinegar" : "Vinegar (H⁺)"; pH = 2.5; }
    if (J.hasWarm)    { cond *= 1.38; mult *= 1.22; name += " · 45 °C"; }
    // Moisture factor during overnight run (drying sponge spikes resistance!)
    const moistFactor = 0.28 + 0.72 * (J.moisture / 100);
    return { cond: cond * moistFactor, mult, name, pH, moistFactor };
  }

  function evaluate() {
    const br = getBrewInfo();
    // Exposed steel bar area: circumference (π * 1.2 cm = 3.77 cm) × kerf length (kerfMm / 10 cm)
    const areaCm2 = Math.PI * 1.2 * (J.kerfMm / 10);
    // Ohm's law cell resistance R = L / (σ * A_eff)
    const rOhm = Math.max(1.7, (J.gapCm * 17.5) / (br.cond * Math.max(0.42, Math.sqrt(areaCm2))));

    const wiredAnode = (J.redTarget === "bar" && J.blackTarget === "mesh");
    const wiredBackwards = (J.redTarget === "mesh" && J.blackTarget === "bar");
    const circuitClosed = wiredAnode || wiredBackwards;

    let currentA = 0;
    if (circuitClosed && !J.killSwitch) {
      if (wiredAnode) {
        currentA = Math.min(2.65, (9.0 - 1.6) / rOhm) * br.mult * 0.72;
      } else {
        // Backwards! Current flows INTO steel bar (cathodic protection!)
        currentA = Math.min(2.2, (9.0 - 1.6) / rOhm) * 0.65;
      }
    }

    const iAcm2 = currentA / areaCm2;
    // Faraday's Law for Fe -> Fe²⁺ + 2e⁻: 1 A/cm² = 1.324 mm/hr
    const rateMmHr = (wiredAnode && !J.killSwitch) ? iAcm2 * 1.324 : 0;
    const etaHrs = rateMmHr > 1e-4 ? (J.barRemaining / rateMmHr) : 99999;
    const canEscape = wiredAnode && etaHrs <= 7.6;

    return {
      br, areaCm2, rOhm, wiredAnode, wiredBackwards, circuitClosed,
      currentA, iAcm2, rateMmHr, etaHrs, canEscape
    };
  }

  function say(html, clipId = null) {
    document.getElementById("comms-msg").innerHTML = html;
    const isMentor = clipId && CorrAudio.isMentorClip(clipId);
    const bay = document.getElementById("comms-bay");
    bay.classList.toggle("mentor-active", Boolean(isMentor));
    document.getElementById("comms-speaker").textContent = isMentor ? "ANTHONY // LEAD ENGINEER" : "CORR-COMP // LAB COMPUTER";
    document.getElementById("comms-state").textContent = isMentor ? "MENTOR INTERCOM" : "LAB VOICE";
    document.getElementById("comms-state").style.color = isMentor ? "var(--gold)" : "var(--teal)";
    if (clipId) CorrAudio.speak(clipId);
  }

  function checkPolarityFeedback() {
    const r = evaluate();
    if (r.wiredBackwards) {
      CorrAudio.sfxPinhole();
      if (window.CorrCurriculum) CorrCurriculum.recordMisconception("cathodic_jailbar_trap", "m09", "Dragged black (-) clip to steel bar");
      say(
        `<b>Anthony — POLARITY BACKWARDS!</b> You clipped <b>Black (−)</b> to the steel bar and <b>Red (+)</b> to the copper mesh! That drives electrons <i>into</i> the bar, cathodically protecting it forever while dissolving your copper mesh. Swap the clips so the bar is the <b>ANODE (+)</b>!`,
        "m09_backwards_trap"
      );
    } else if (r.wiredAnode) {
      CorrAudio.sfxLockChime();
      say(
        `<b>Anodic Polarity Locked!</b> Steel bar is the <b>ANODE (+)</b> (Fe → Fe²⁺ + 2e⁻). Now squeeze the <b>insulating tape collars</b> down to a narrow kerf (i = I / A), slide the <b>copper mesh</b> close, and boost conductivity with salt + vinegar!`
      );
    }
  }

  // Accessible button controls (mirror canvas drag actions for trackpads/phones)
  window.beginMission = function () {
    CorrAudio.sfxWake();
    J.started = true;
    document.getElementById("ov-start").classList.add("hidden");
    renderWorkBay();
    say(
      `<b>10:00 PM — Cell Lockdown!</b> Drag the <b>Red (+)</b> and <b>Black (−)</b> alligator clips onto the steel bar and copper mesh, squeeze the black tape collars to narrow the kerf, and mix your poultice so Faraday's Law cuts <b>12.0 mm</b> before 6:00 AM!`,
      "m09_intro"
    );
  };

  window.setScope = function (m) {
    J.scope = m;
    CorrAudio.sfxView();
    document.getElementById("st-faraday").classList.toggle("active", m === "faraday");
    document.getElementById("st-circuit").classList.toggle("active", m === "circuit");
  };

  window.toggleFlowConv = function () {
    J.flowConv = J.flowConv === "electrons" ? "conventional" : "electrons";
    CorrAudio.sfxView();
    renderWorkBay();
  };

  window.quickWire = function (mode) {
    if (mode === "anode") {
      J.redTarget = "bar"; J.blackTarget = "mesh";
      checkPolarityFeedback();
    } else if (mode === "cathode") {
      J.redTarget = "mesh"; J.blackTarget = "bar";
      checkPolarityFeedback();
    } else {
      J.redTarget = "free"; J.blackTarget = "free";
      J.redPos = { x: 235, y: 170 }; J.blackPos = { x: 295, y: 205 };
      CorrAudio.sfxPick();
    }
    renderWorkBay();
  };

  window.toggleIngred = function (which) {
    if (which === "salt") J.hasSalt = !J.hasSalt;
    if (which === "vinegar") J.hasVinegar = !J.hasVinegar;
    if (which === "warm") J.hasWarm = !J.hasWarm;
    CorrAudio.sfxInstall();
    // Spawn splash particles onto the poultice!
    const col = which === "salt" ? "#ffffff" : which === "vinegar" ? "#ffd166" : "#ff7058";
    for (let i = 0; i < 14; i++) {
      J.pourDrops.push({
        x: BAR_X + BAR_W + 6 + Math.random() * 44,
        y: BAR_MID - 65 - Math.random() * 35,
        vy: 95 + Math.random() * 60,
        col, life: 0.75 + Math.random() * 0.3
      });
    }
    if (J.hasSalt && J.hasVinegar) {
      document.getElementById("step-2").className = "st-chip done";
    }
    renderWorkBay();
  };

  window.setKerfSlider = function (v) {
    J.kerfMm = parseFloat(v);
    const el = document.getElementById("lbl-kerf");
    if (el) el.textContent = `${Math.round(J.kerfMm)} mm`;
  };

  window.setGapSlider = function (v) {
    J.gapCm = parseFloat(v);
    const el = document.getElementById("lbl-gap");
    if (el) el.textContent = `${J.gapCm.toFixed(1)} cm`;
  };

  window.rewetPoultice = function () {
    J.moisture = 100;
    CorrAudio.sfxInstall();
    for (let i = 0; i < 18; i++) {
      J.pourDrops.push({
        x: BAR_X + BAR_W + Math.random() * 36,
        y: BAR_MID - 75 - Math.random() * 25,
        vy: 110 + Math.random() * 50,
        col: "#38d6ff", life: 0.8
      });
    }
    if (J.running) say(`<b>Poultice Re-Wetted (100%)!</b> Electrolyte resistance dropped right back down — Faraday dissolution is running at full speed!`);
  };

  window.setKillSwitch = function (on) {
    if (!J.running) return;
    if (on !== J.killSwitch) {
      J.killSwitch = on;
      if (on) CorrAudio.sfxClosePanel(); else CorrAudio.sfxOpenPanel();
      renderWorkBay();
    }
  };

  window.startEscape = function () {
    const r = evaluate();
    if (!r.circuitClosed) {
      CorrAudio.sfxDeny();
      say(`<b>Circuit Open!</b> Drag the <b>Red (+)</b> clip to the steel bar and the <b>Black (−)</b> clip to the copper mesh before starting the overnight run!`);
      return;
    }
    J.running = true;
    J.ended = false;
    J.wonAnim = false;
    J.simHours = 0;
    J.barRemaining = 12.0;
    J.moisture = 100;
    J.suspicion = 0;
    J.guardPhase = "idle";
    J.patrol1Done = false;
    J.patrol2Done = false;
    J.killSwitch = false;
    document.getElementById("step-1").className = "st-chip done";
    document.getElementById("step-2").className = "st-chip done";
    document.getElementById("step-3").className = "st-chip active";
    document.getElementById("drag-hint").innerHTML =
      `<b>OVERNIGHT CUT LIVE:</b> Press <b>[W]</b> (or click sponge) to re-wet drying poultice · Hold <b>[SPACE]</b> when the guard's flashlight sweeps past!`;
    CorrAudio.sfxDiveStart();
    say(`<b>10:00 PM — Electrolysis Engaged!</b> Watch the 12.0 mm steel bar dissolve in real time. Re-wet the sponge when it dries out, and hold <b>SPACE</b> to hide sparks during guard patrols!`);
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

  // Keyboard shortcuts for active escape (modal-safe!)
  window.addEventListener("keydown", e => {
    if (window.__CORR_MODAL_OPEN__ || (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))) return;
    if (e.code === "Space" && J.running) { e.preventDefault(); setKillSwitch(true); }
    if (e.key.toLowerCase() === "w" && J.running) rewetPoultice();
  });
  window.addEventListener("keyup", e => {
    if (window.__CORR_MODAL_OPEN__) return;
    if (e.code === "Space" && J.running) setKillSwitch(false);
  });

  // ---------------------------------------------------------------------------
  // DIRECT CANVAS DRAG-AND-DROP INTERACTION
  // ---------------------------------------------------------------------------
  function canvasCoords(ev) {
    const rect = cv.getBoundingClientRect();
    return {
      x: (ev.clientX - rect.left) * (W / rect.width),
      y: (ev.clientY - rect.top) * (H / rect.height)
    };
  }

  function getClipCoords(which) {
    const ml = getMeshLug();
    if (which === "red") {
      if (J.redTarget === "bar") return { x: BAR_LUG.x - 10, y: BAR_LUG.y };
      if (J.redTarget === "mesh") return { x: ml.x, y: ml.y };
      return J.redPos;
    } else {
      if (J.blackTarget === "bar") return { x: BAR_LUG.x + 10, y: BAR_LUG.y };
      if (J.blackTarget === "mesh") return { x: ml.x, y: ml.y };
      return J.blackPos;
    }
  }

  function hitTest(p) {
    // 1. Alligator clips (when not running)
    if (!J.running) {
      const rp = getClipCoords("red");
      if (Math.hypot(p.x - rp.x, p.y - rp.y) < 28) return "red";
      const bp = getClipCoords("black");
      if (Math.hypot(p.x - bp.x, p.y - bp.y) < 28) return "black";

      // 2. Tape collars on steel bar (top & bottom drag handles)
      const kh = getKerfPx();
      const topY = BAR_MID - kh / 2;
      const botY = BAR_MID + kh / 2;
      if (p.x >= BAR_X - 28 && p.x <= BAR_X + BAR_W + 28) {
        if (Math.abs(p.y - topY) < 22) return "tape_top";
        if (Math.abs(p.y - botY) < 22) return "tape_bot";
      }

      // 3. Copper counter-electrode mesh (slide horizontally!)
      const mx = getMeshX();
      if (p.x >= mx - 18 && p.x <= mx + 44 && p.y >= 115 && p.y <= 345) return "mesh";

      // 4. Contraband ingredient bottles on the stone sill (x = 760..920, y = 290..390)
      if (p.x >= 748 && p.x <= 804 && p.y >= 285 && p.y <= 395) return "btn_salt";
      if (p.x >= 810 && p.x <= 866 && p.y >= 285 && p.y <= 395) return "btn_vinegar";
      if (p.x >= 872 && p.x <= 930 && p.y >= 285 && p.y <= 395) return "btn_warm";
    } else {
      // During overnight run: clicking the sponge poultice re-wets it!
      if (p.x >= BAR_X - 15 && p.x <= getMeshX() + 30 && p.y >= BAR_MID - 80 && p.y <= BAR_MID + 80) {
        return "rewet_sponge";
      }
    }
    return null;
  }

  cv.addEventListener("pointerdown", ev => {
    if (!J.started || J.ended) return;
    const p = canvasCoords(ev);
    const hit = hitTest(p);
    if (!hit) return;
    if (hit === "btn_salt") { toggleIngred("salt"); return; }
    if (hit === "btn_vinegar") { toggleIngred("vinegar"); return; }
    if (hit === "btn_warm") { toggleIngred("warm"); return; }
    if (hit === "rewet_sponge") { rewetPoultice(); return; }

    J.dragItem = hit;
    if (hit === "red") { J.redTarget = "free"; J.redPos = p; }
    if (hit === "black") { J.blackTarget = "free"; J.blackPos = p; }
    cv.classList.add("dragging");
    cv.setPointerCapture(ev.pointerId);
    CorrAudio.sfxPick();
  });

  cv.addEventListener("pointermove", ev => {
    if (!J.started || J.ended) return;
    const p = canvasCoords(ev);
    if (!J.dragItem) {
      J.hoverItem = hitTest(p);
      cv.style.cursor = J.hoverItem ? "pointer" : "default";
      return;
    }
    if (J.dragItem === "red") {
      J.redPos = { x: Math.max(80, Math.min(910, p.x)), y: Math.max(50, Math.min(410, p.y)) };
    } else if (J.dragItem === "black") {
      J.blackPos = { x: Math.max(80, Math.min(910, p.x)), y: Math.max(50, Math.min(410, p.y)) };
    } else if (J.dragItem === "tape_top" || J.dragItem === "tape_bot") {
      const dist = Math.abs(p.y - BAR_MID);
      const halfPx = Math.max(6, Math.min(75, dist));
      J.kerfMm = Math.round(2 + ((halfPx * 2 - 12) / 138) * 98);
      J.kerfMm = Math.max(2, Math.min(100, J.kerfMm));
      const sl = document.getElementById("sl-kerf");
      if (sl) sl.value = J.kerfMm;
      const lbl = document.getElementById("lbl-kerf");
      if (lbl) lbl.textContent = `${Math.round(J.kerfMm)} mm`;
    } else if (J.dragItem === "mesh") {
      const minX = BAR_X + BAR_W + 22, maxX = BAR_X + BAR_W + 172;
      const clamped = Math.max(minX, Math.min(maxX, p.x));
      J.gapCm = +(0.4 + ((clamped - minX) / (maxX - minX)) * 5.6).toFixed(1);
      const sl = document.getElementById("sl-gap");
      if (sl) sl.value = J.gapCm;
      const lbl = document.getElementById("lbl-gap");
      if (lbl) lbl.textContent = `${J.gapCm.toFixed(1)} cm`;
    }
  });

  function finishDrag() {
    if (!J.dragItem) return;
    const item = J.dragItem;
    J.dragItem = null;
    cv.classList.remove("dragging");

    if (item === "red" || item === "black") {
      const pos = item === "red" ? J.redPos : J.blackPos;
      const ml = getMeshLug();
      const dBar = Math.hypot(pos.x - BAR_LUG.x, pos.y - BAR_LUG.y);
      const dMesh = Math.hypot(pos.x - ml.x, pos.y - ml.y);
      const nearBar = dBar < 68 || (pos.x >= BAR_X - 24 && pos.x <= BAR_X + BAR_W + 24 && pos.y >= 70 && pos.y <= 350);
      const nearMesh = dMesh < 68 || (pos.x >= getMeshX() - 25 && pos.x <= getMeshX() + 50 && pos.y >= 95 && pos.y <= 350);

      if (nearBar) {
        if (item === "red") {
          if (J.blackTarget === "bar") J.blackTarget = "free";
          J.redTarget = "bar";
        } else {
          if (J.redTarget === "bar") J.redTarget = "free";
          J.blackTarget = "bar";
        }
        checkPolarityFeedback();
      } else if (nearMesh) {
        if (item === "red") {
          if (J.blackTarget === "mesh") J.blackTarget = "free";
          J.redTarget = "mesh";
        } else {
          if (J.redTarget === "mesh") J.redTarget = "free";
          J.blackTarget = "mesh";
        }
        checkPolarityFeedback();
      }
    } else if (item === "tape_top" || item === "tape_bot") {
      if (J.kerfMm <= 5) {
        J.kerfMm = 2; // Snap cleanly to razor 2mm notch!
        CorrAudio.sfxLockChime();
      }
    } else if (item === "mesh") {
      if (J.gapCm <= 0.7) {
        J.gapCm = 0.4; // Snap tight to sponge!
        CorrAudio.sfxLockChime();
      }
    }
    renderWorkBay();
  }

  cv.addEventListener("pointerup", finishDrag);
  cv.addEventListener("pointercancel", finishDrag);

  function renderWorkBay() {
    const r = evaluate();
    const wb = document.getElementById("work-bay");
    if (J.running) {
      const warnGuard = J.guardPhase !== "idle";
      wb.innerHTML = `
        <div class="bay-hdr">
          <span>OVERNIGHT ESCAPE ACTIVE // MANAGE POULTICE &amp; GUARD PATROL</span>
          <span style="font-family:var(--mono);font-size:10px;color:${warnGuard ? 'var(--danger)' : 'var(--teal)'};">
            ${warnGuard ? "⚠ GUARD IN CORRIDOR!" : "CORRIDOR CLEAR"}
          </span>
        </div>
        <div class="run-bar">
          <div style="display:flex;flex-direction:column;gap:6px;">
            <div style="display:flex;justify-content:space-between;font-family:var(--mono);font-size:10.5px;color:#fff;">
              <span>POULTICE MOISTURE</span>
              <strong id="rb-moist" style="color:${J.moisture > 55 ? 'var(--teal)' : 'var(--coral)'};">${Math.round(J.moisture)}%</strong>
            </div>
            <div style="height:10px;border-radius:99px;background:#080e20;overflow:hidden;border:1px solid rgba(56,214,255,0.35);">
              <div id="rb-moist-fill" style="height:100%;width:${J.moisture}%;background:linear-gradient(90deg,#ff7058,#38d6ff);transition:width 0.1s;"></div>
            </div>
            <button class="tactile-btn good" onclick="rewetPoultice()">💧 RE-WET SPONGE [W]</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            <div style="display:flex;justify-content:space-between;font-family:var(--mono);font-size:10.5px;color:#fff;">
              <span>GUARD SUSPICION</span>
              <strong id="rb-susp" style="color:${J.suspicion > 50 ? 'var(--danger)' : 'var(--gold)'};">${Math.round(J.suspicion)}%</strong>
            </div>
            <div style="height:10px;border-radius:99px;background:#080e20;overflow:hidden;border:1px solid rgba(255,170,51,0.35);">
              <div id="rb-susp-fill" style="height:100%;width:${J.suspicion}%;background:linear-gradient(90deg,#ffd166,#ff4769);transition:width 0.1s;"></div>
            </div>
            <button class="tactile-btn ${J.killSwitch ? 'trap' : 'on'}"
                    onmousedown="setKillSwitch(true)" onmouseup="setKillSwitch(false)" onmouseleave="setKillSwitch(false)">
              ${J.killSwitch ? "🕶 POWER CUT (HIDDEN!)" : "HOLD: KILL SWITCH [SPACE]"}
            </button>
          </div>
        </div>
        <div style="font-family:var(--mono);font-size:10.5px;color:#cfe2ff;display:flex;justify-content:space-between;align-items:center;">
          <span>I²R heating evaporates brine — keep sponge wet so R<sub>sol</sub> stays low!</span>
          <strong id="rb-bar" style="color:var(--gold);">${J.barRemaining.toFixed(1)} mm left</strong>
        </div>
      `;
      return;
    }

    const wireStatus = r.wiredAnode ? "Bar = ANODE (+)" : r.wiredBackwards ? "BACKWARDS (Bar −!)" : "Drag clips above";
    wb.innerHTML = `
      <div class="bay-hdr">
        <span>CONTRABAND BENCH // DRAG ON CANVAS OR TUNE BELOW</span>
        <span style="font-family:var(--mono);font-size:10px;color:${r.canEscape ? 'var(--teal)' : 'var(--gold)'};">
          ${r.canEscape ? "✓ ESCAPE READY (< 8h)" : "GOAL: ETA < 8.0 HRS"}
        </span>
      </div>
      <div class="ctrl-grid">
        <div class="ctrl-card">
          <div class="ctrl-top">Alligator Clip Polarity <span>${wireStatus}</span></div>
          <div class="btn-row">
            <button class="tactile-btn ${r.wiredAnode?'good':''}" style="flex:1;" onclick="quickWire('anode')">Red (+) → Bar</button>
            <button class="tactile-btn ${r.wiredBackwards?'trap':''}" style="flex:1;" onclick="quickWire('cathode')">Black (−) → Bar</button>
            <button class="tactile-btn" onclick="quickWire('clear')">Clear</button>
            <button class="tactile-btn on" onclick="toggleFlowConv()" title="Toggle external wire arrow convention: Electron Flow (e⁻) vs Conventional Current (I)">${J.flowConv === "electrons" ? "Wire: e⁻" : "Wire: I"}</button>
          </div>
        </div>
        <div class="ctrl-card cool">
          <div class="ctrl-top">Poultice Mix <span>${r.br.name}</span></div>
          <div class="btn-row">
            <button class="tactile-btn ${J.hasSalt?'good':''}" style="flex:1;" onclick="toggleIngred('salt')">${J.hasSalt ? "✓ Salt" : "+ Salt"}</button>
            <button class="tactile-btn ${J.hasVinegar?'good':''}" style="flex:1;" onclick="toggleIngred('vinegar')">${J.hasVinegar ? "✓ Vinegar" : "+ Vinegar"}</button>
            <button class="tactile-btn ${J.hasWarm?'good':''}" style="flex:1;" onclick="toggleIngred('warm')">${J.hasWarm ? "✓ 45 °C" : "+ Warm"}</button>
          </div>
        </div>
        <div class="ctrl-card">
          <div class="ctrl-top">Tape Kerf Width (i = I / A) <span id="lbl-kerf">${Math.round(J.kerfMm)} mm</span></div>
          <input id="sl-kerf" class="lcars-range" type="range" min="2" max="100" step="1" value="${J.kerfMm}" oninput="setKerfSlider(this.value)" />
        </div>
        <div class="ctrl-card cool">
          <div class="ctrl-top">Cathode Mesh Gap (IR Drop) <span id="lbl-gap">${J.gapCm.toFixed(1)} cm</span></div>
          <input id="sl-gap" class="lcars-range" type="range" min="0.4" max="6.0" step="0.1" value="${J.gapCm}" oninput="setGapSlider(this.value)" />
        </div>
      </div>
      <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:center;gap:10px;">
        <span style="font-family:var(--mono);font-size:10px;color:${r.canEscape ? 'var(--teal)' : 'var(--gold)'};">
          ${r.wiredBackwards ? "⚠ Swapping polarity protects the bar — wire Red (+) to Bar!" : r.canEscape ? "✓ Kerf density & low IR locked — ready to run overnight!" : "Squeeze tape kerf to ~2 mm, push mesh close & mix salt+vinegar"}
        </span>
        <button class="cta-glow" style="white-space:nowrap;flex-shrink:0;" onclick="startEscape()">▶ ENGAGE CELL TO 6:00 AM</button>
      </div>
    `;
  }

  function finish(won, reason = "dawn") {
    J.running = false;
    J.ended = true;
    const score = won ? Math.round(1000 + Math.max(0, 8.0 - J.simHours) * 140 - J.suspicion * 3) : 0;
    if (window.CorrCurriculum) CorrCurriculum.recordCompletion("m09", score, 0, won);
    const ov = document.getElementById("ov-end");
    ov.classList.remove("hidden");
    if (won) {
      CorrAudio.sfxDone();
      CorrAudio.speak("m09_win");
      const faradayNote = window.CorrChars ? CorrChars.inlineCard("faraday", `<b>"Splendid electrolysis!"</b> Look at what you just engineered from scavenged contraband (maintenance-cart 9V lantern battery, copper drain mesh, mess-hall salt, kitchen vinegar, and electrical tape):<br>1) Wiring <b>Red (+) to the steel bar</b> forced it to be the <b>ANODE</b> (Fe → Fe²⁺ + 2e⁻ dissolves iron!).<br>2) Squeezing insulating tape to a <b>2 mm kerf</b> forced all current <b>I</b> through a tiny exposed area <b>A</b> so current density <b>i = I / A</b> skyrocketed at one razor slice!<br>3) Pushing the copper mesh close in warm salty vinegar crushed electrolyte resistance <b>R = L / (σA)</b>!`) : "";
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--teal);letter-spacing:0.12em;">BREAKOUT COMPLETE // FARADAY'S LAW MASTERED</div>
        <h2>FREEDOM BY <span>FARADAY!</span></h2>
        <p>The 12.0 mm steel window bar snapped in two after <b>${J.simHours.toFixed(1)} hours</b> — with <b>${(8.0 - J.simHours).toFixed(1)} hours</b> to spare before the 6:00 AM inspection (Score: <b>${score}</b>)!</p>
        ${faradayNote}
        <div style="display:flex;gap:10px;justify-content:center;margin-top:10px;">
          <button class="cta-glow" onclick="window.location.href='../mission10_landing_gear/index.html'">NEXT: M10 JET LANDING GEAR ▶</button>
          <button class="cta-glow cyan" onclick="window.location.href='../hq.html'">◀ RETURN TO HQ MAP</button>
        </div>
      `;
    } else {
      CorrAudio.sfxCritical();
      const title = reason === "guard" ? `SPOTTED BY THE <span style="color:var(--danger)">GUARD!</span>` : `CAUGHT AT <span style="color:var(--danger)">DAWN!</span>`;
      const desc = reason === "guard"
        ? `The corridor guard's flashlight caught your fizzing sparks! Hold <b>SPACE</b> (Kill Switch) for 2 seconds whenever the guard warning flashes.`
        : `You still had <b>${J.barRemaining.toFixed(1)} mm</b> of steel left at 6:00 AM! Clip <b>Red (+)</b> to the bar, mix <b>Salt + Vinegar + Warm</b>, slide the mesh tight (<b>0.4 cm</b>), squeeze the tape kerf to <b>2 mm</b>, and keep the sponge wet!`;
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--danger);letter-spacing:0.12em;">FORTRESS SECURITY ALERT // FORENSIC REVIEW</div>
        <h2>${title}</h2>
        <p>${desc}</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:10px;">
          <button class="cta-glow" onclick="location.reload()">↻ RE-RIG &amp; TRY AGAIN</button>
          <button class="cta-glow cyan" onclick="window.location.href='../hq.html'">◀ RETURN TO HQ MAP</button>
        </div>
      `;
    }
  }

  function update(dt) {
    J.time += dt;
    const r = evaluate();

    if (J.wonAnim) {
      J.wonTimer += dt;
      if (J.wonTimer > 1.55 && !J.ended) finish(true);
    }

    if (J.running && !J.ended && !J.wonAnim) {
      const hrsStep = dt * 0.48; // 8.0 hours ≈ 16.5 s of active gameplay
      J.simHours = Math.min(8.0, J.simHours + hrsStep);
      J.barRemaining = Math.max(0, J.barRemaining - r.rateMmHr * hrsStep);

      // I²R heating dries out the poultice sponge slowly
      if (!J.killSwitch && r.currentA > 0.2) {
        J.moisture = Math.max(22, J.moisture - (4.8 + r.currentA * 2.1) * dt);
      }

      // Guard patrol schedule (11:06 PM = 1.1h, 1:48 AM = 3.8h)
      if (!J.patrol1Done && J.simHours >= 1.1) {
        J.patrol1Done = true; J.guardPhase = "warn"; J.guardTimer = 1.8;
        CorrAudio.sfxAlert();
        say(`<b>Footsteps in the Corridor!</b> Guard flashlight coming past the cell window — hold <b>SPACE</b> (Kill Switch) until the beam passes!`);
        renderWorkBay();
      } else if (!J.patrol2Done && J.simHours >= 3.8) {
        J.patrol2Done = true; J.guardPhase = "warn"; J.guardTimer = 1.8;
        CorrAudio.sfxAlert();
        say(`<b>Second Guard Patrol!</b> Hold <b>SPACE</b> to hide the fizzing battery while the flashlight sweeps across the window!`);
        renderWorkBay();
      }

      if (J.guardPhase === "warn") {
        J.guardTimer -= dt;
        if (J.guardTimer <= 0) {
          J.guardPhase = "sweep";
          J.guardTimer = 2.6;
          J.guardX = 240;
        }
      } else if (J.guardPhase === "sweep") {
        J.guardTimer -= dt;
        J.guardX = 240 + (1 - J.guardTimer / 2.6) * 690;
        // If guard beam crosses the active sparking bar (x=450..620) and killSwitch is OFF!
        if (J.guardX > 430 && J.guardX < 640 && !J.killSwitch && r.currentA > 0.25) {
          J.suspicion = Math.min(100, J.suspicion + 72 * dt);
        }
        if (J.guardTimer <= 0) {
          J.guardPhase = "idle";
          renderWorkBay();
          if (J.suspicion < 100) say(`<b>Guard Passed!</b> Release <b>SPACE</b> and keep dissolving — check your poultice moisture!`);
        }
      }

      // Live update run-bar readouts without re-rendering DOM buttons
      const mEl = document.getElementById("rb-moist");
      if (mEl) {
        mEl.textContent = `${Math.round(J.moisture)}%`;
        mEl.style.color = J.moisture > 55 ? "var(--teal)" : "var(--coral)";
        document.getElementById("rb-moist-fill").style.width = `${J.moisture}%`;
        document.getElementById("rb-susp").textContent = `${Math.round(J.suspicion)}%`;
        document.getElementById("rb-susp-fill").style.width = `${J.suspicion}%`;
        const bEl = document.getElementById("rb-bar");
        if (bEl) bEl.textContent = `${J.barRemaining.toFixed(1)} mm left`;
      }

      if (J.suspicion >= 100) {
        J.running = false;
        fx.trigger("jail_spotlight", BAR_X + BAR_W / 2, BAR_MID, () => finish(false, "guard"), 1.9);
        return;
      }
      if (J.barRemaining <= 0.05) {
        J.barRemaining = 0;
        J.wonAnim = true;
        J.wonTimer = 0;
        CorrAudio.sfxSnap();
        for (let i = 0; i < 28; i++) {
          J.sparks.push({
            x: BAR_X + BAR_W / 2, y: BAR_MID,
            vx: (Math.random() - 0.5) * 260, vy: (Math.random() - 0.6) * 220,
            life: 0.9 + Math.random() * 0.5, col: i % 2 ? "#ffd166" : "#38d6ff"
          });
        }
        return;
      }
      if (J.simHours >= 8.0) {
        J.running = false;
        fx.trigger("jail_spotlight", W / 2, H / 2, () => finish(false, "dawn"), 1.9);
        return;
      }
    }

    // HUD updates
    document.getElementById("hud-bar").textContent = `${J.barRemaining.toFixed(1)} mm`;
    document.getElementById("hud-eta").textContent = r.wiredBackwards ? "∞ (SAFE)" : (r.etaHrs > 999 ? ">999h" : `${r.etaHrs.toFixed(1)}h`);
    document.getElementById("hud-eta").style.color = r.canEscape ? "var(--teal)" : "var(--coral)";

    const hr = (22 + Math.floor(J.simHours)) % 24;
    const min = Math.floor((J.simHours % 1) * 60);
    const ampm = hr >= 12 ? "PM" : "AM";
    const h12 = hr % 12 === 0 ? 12 : hr % 12;
    document.getElementById("ch-clock").textContent = `CELL CLOCK: ${h12}:${String(min).padStart(2, "0")} ${ampm} (${Math.max(0, 8 - J.simHours).toFixed(1)}h left)`;
    document.getElementById("ch-rate").textContent = `Cut Rate: ${r.rateMmHr.toFixed(2)} mm/hr · I = ${r.currentA.toFixed(2)} A`;
    document.getElementById("ch-i").textContent = `Kerf Density i: ${(r.iAcm2 * 1000).toFixed(0)} mA/cm²`;

    document.getElementById("led-pol").style.background = r.wiredAnode ? "#2ee8a5" : r.wiredBackwards ? "#ff4769" : "#ffaa33";
    document.getElementById("led-ir").style.background = (J.gapCm <= 1.0 && J.hasSalt) ? "#2ee8a5" : "#ff7058";
    document.getElementById("led-kerf").style.background = J.kerfMm <= 5 ? "#2ee8a5" : "#ff7058";

    document.getElementById("tl-I").textContent = `${r.currentA.toFixed(2)} A`;
    document.getElementById("tl-i").textContent = `${(r.iAcm2 * 1000).toFixed(0)} mA/cm²`;
    document.getElementById("tl-t").textContent = r.wiredBackwards ? "INFINITE!" : (r.etaHrs > 999 ? ">999 h" : `${r.etaHrs.toFixed(1)} h`);
    document.getElementById("tl-t").style.color = r.canEscape ? "var(--teal)" : "var(--coral)";

    // Spawn active electrochemistry particles!
    const mx = getMeshX();
    if (r.wiredAnode && !J.killSwitch && r.rateMmHr > 0.12 && Math.random() < Math.min(0.85, 0.25 + r.rateMmHr * 0.28)) {
      J.rustDrops.push({ x: BAR_X + BAR_W - 2 + (Math.random() - 0.5) * 12, y: BAR_MID + (Math.random() - 0.5) * 14, vy: 28 + Math.random() * 34, r: 2.5 + Math.random() * 3.2, life: 1.4 });
      J.bubbles.push({ x: mx + 10 + (Math.random() - 0.5) * 16, y: BAR_MID + 25 + (Math.random() - 0.5) * 35, vy: -42 - Math.random() * 38, r: 1.8 + Math.random() * 2.4, life: 1.2 });
    } else if (r.wiredBackwards && !J.killSwitch && Math.random() < 0.55) {
      // Backwards: H2 bubbles on steel bar & green Cu2+ from copper mesh!
      J.bubbles.push({ x: BAR_X + BAR_W / 2 + (Math.random() - 0.5) * 30, y: BAR_MID + (Math.random() - 0.5) * 30, vy: -48, r: 2.2, life: 1.0 });
      J.rustDrops.push({ x: mx + 12, y: BAR_MID, vy: 26, r: 3.0, life: 1.3, col: "rgba(46,232,165," });
    }
    for (let i = J.rustDrops.length - 1; i >= 0; i--) { const p = J.rustDrops[i]; p.y += p.vy * dt; p.life -= dt; if (p.life <= 0) J.rustDrops.splice(i, 1); }
    for (let i = J.bubbles.length - 1; i >= 0; i--) { const p = J.bubbles[i]; p.y += p.vy * dt; p.life -= dt; if (p.life <= 0) J.bubbles.splice(i, 1); }
    for (let i = J.sparks.length - 1; i >= 0; i--) { const p = J.sparks[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 320 * dt; p.life -= dt; if (p.life <= 0) J.sparks.splice(i, 1); }
    for (let i = J.pourDrops.length - 1; i >= 0; i--) { const p = J.pourDrops[i]; p.y += p.vy * dt; p.life -= dt; if (p.life <= 0) J.pourDrops.splice(i, 1); }
  }

  // ---------------------------------------------------------------------------
  // RENDER: HAND-CRAFTED 2D COASTAL FORTRESS WINDOW + INTERACTIVE BENCH
  // ---------------------------------------------------------------------------
  function drawWire(p1, p2, col, flowDir, active, badgeTxt) {
    const midX = (p1.x + p2.x) / 2;
    const midY = Math.max(p1.y, p2.y) + 46;
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = 4.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(p1.x, p1.y);
    ctx.quadraticCurveTo(midX, midY, p2.x, p2.y);
    ctx.stroke();

    // Animated directional chevrons along the wire (physically locked to battery polarity!)
    if (active) {
      const sign = flowDir < 0 ? -1 : 1;
      for (let i = 0; i < 4; i++) {
        let t = ((J.time * 0.45 + i * 0.25) % 1);
        if (sign < 0) t = 1 - t;
        const x = (1 - t) * (1 - t) * p1.x + 2 * (1 - t) * t * midX + t * t * p2.x;
        const y = (1 - t) * (1 - t) * p1.y + 2 * (1 - t) * t * midY + t * t * p2.y;
        // Exact tangent along quadratic Bezier
        const tx = (2 * (1 - t) * (midX - p1.x) + 2 * t * (p2.x - midX)) * sign;
        const ty = (2 * (1 - t) * (midY - p1.y) + 2 * t * (p2.y - midY)) * sign;
        const ang = Math.atan2(ty, tx);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(ang);
        ctx.fillStyle = J.flowConv === "electrons" ? "#fff6b3" : "#6ef7c7";
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(7, 0); ctx.lineTo(-5, -4.5); ctx.lineTo(-2.5, 0); ctx.lineTo(-5, 4.5);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.restore();
      }
      // Clear convention badge right at curve apex so flow convention is never ambiguous!
      const ax = 0.25 * p1.x + 0.5 * midX + 0.25 * p2.x;
      const ay = 0.25 * p1.y + 0.5 * midY + 0.25 * p2.y;
      ctx.fillStyle = "rgba(8, 13, 30, 0.90)";
      ctx.strokeStyle = J.flowConv === "electrons" ? "#ffd166" : "#2ee8a5";
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.roundRect(ax - 17, ay - 9, 34, 18, 9); ctx.fill(); ctx.stroke();
      ctx.fillStyle = J.flowConv === "electrons" ? "#ffd166" : "#6ef7c7";
      ctx.font = "bold 10px SF Mono, monospace"; ctx.textAlign = "center";
      ctx.fillText(badgeTxt, ax, ay + 3.5);
    }
    ctx.restore();
  }

  function drawClip(pos, col, label, isHover) {
    ctx.save();
    ctx.translate(pos.x, pos.y);
    if (isHover) {
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(0, 0, 21, 0, Math.PI * 2); ctx.stroke();
    }
    // Insulated rubber boot + toothed metal alligator jaws
    ctx.fillStyle = col;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(-16, -11, 22, 22, 6); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#cbd5e1";
    ctx.beginPath(); ctx.moveTo(6, -7); ctx.lineTo(19, -3); ctx.lineTo(19, 3); ctx.lineTo(6, 7); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 12px SF Mono, monospace";
    ctx.textAlign = "center";
    ctx.fillText(label, -5, 4);
    ctx.restore();
  }

  function renderScene() {
    const r = evaluate();
    ctx.clearRect(0, 0, W, H);

    // 1. Rich Illustrated Fortress Jail Cell Backdrop (brightened so cell & bars are unmistakably clear!)
    if (jailBgReady) {
      ctx.save();
      ctx.filter = "brightness(1.18) contrast(1.06) saturate(1.08)";
      ctx.drawImage(jailBg, 0, 0, W, H);
      ctx.restore();
      // Gentle vignette so foreground alligator clips, tape & bottles pop crisply
      const vig = ctx.createLinearGradient(0, 0, W, 0);
      vig.addColorStop(0, "rgba(8,12,24,0.48)");
      vig.addColorStop(0.28, "rgba(8,12,24,0.16)");
      vig.addColorStop(0.72, "rgba(8,12,24,0.16)");
      vig.addColorStop(1, "rgba(8,12,24,0.52)");
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, W, H);
    } else {
      const wallG = ctx.createLinearGradient(0, 0, 0, H);
      wallG.addColorStop(0, "#1d253b");
      wallG.addColorStop(1, "#0f1526");
      ctx.fillStyle = wallG;
      ctx.fillRect(0, 0, W, H);
    }

    // 2. Arched Coastal Window Opening (only paint procedural sky/arch when illustrated jailBg isn't loaded!)
    const dawn = J.simHours / 8.0;
    if (jailBgReady) {
      if (dawn > 0.05) {
        ctx.fillStyle = `rgba(${Math.round(80 + dawn * 110)}, ${Math.round(62 + dawn * 55)}, ${Math.round(105 + dawn * 40)}, ${(dawn * 0.22).toFixed(2)})`;
        ctx.fillRect(0, 0, W, H);
      }
    } else {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(310, 372);
      ctx.lineTo(310, 150);
      ctx.quadraticCurveTo(310, 36, 575, 36);
      ctx.quadraticCurveTo(840, 36, 840, 150);
      ctx.lineTo(840, 372);
      ctx.closePath();
      ctx.clip();

      const skyG = ctx.createLinearGradient(0, 36, 0, 372);
      skyG.addColorStop(0, "#091329");
      skyG.addColorStop(0.62, `rgb(${Math.round(18 + dawn * 46)}, ${Math.round(32 + dawn * 28)}, ${Math.round(68 + dawn * 30)})`);
      skyG.addColorStop(1, "#0f2942");
      ctx.fillStyle = skyG;
      ctx.fillRect(300, 34, 550, 340);

      STARS.forEach(s => {
        const a = 0.4 + 0.5 * Math.sin(J.time * 2.1 + s.ph);
        ctx.fillStyle = `rgba(226, 240, 255, ${a.toFixed(2)})`;
        ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
      });

      const moonX = 390 + dawn * 330, moonY = 148 - Math.sin(dawn * Math.PI) * 58;
      ctx.fillStyle = "#fff5d1";
      ctx.beginPath(); ctx.arc(moonX, moonY, 22, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#102040";
      ctx.beginPath(); ctx.arc(moonX + 8, moonY - 4, 19, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = "#081c30";
      ctx.fillRect(300, 286, 550, 90);
      ctx.fillStyle = "#1b2538";
      ctx.fillRect(374, 40, 18, 335);
      ctx.fillRect(758, 40, 18, 335);
      ctx.restore();

      ctx.strokeStyle = "#334155"; ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(310, 372); ctx.lineTo(310, 150);
      ctx.quadraticCurveTo(310, 36, 575, 36);
      ctx.quadraticCurveTo(840, 36, 840, 150);
      ctx.lineTo(840, 372);
      ctx.stroke();
    }

    const sillG = ctx.createLinearGradient(0, 366, 0, H);
    sillG.addColorStop(0, "#2b354a");
    sillG.addColorStop(1, "#141a29");
    ctx.fillStyle = sillG;
    ctx.fillRect(0, 366, W, H - 366);
    ctx.strokeStyle = "#475569"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 366); ctx.lineTo(W, 366); ctx.stroke();

    // 3. WET ELECTROLYTE POULTICE SPONGE BRIDGE (between Steel Bar & Copper Mesh!)
    const mx = getMeshX();
    const kh = getKerfPx();
    const spongeL = BAR_X + BAR_W - 2;
    const spongeW = Math.max(18, mx - spongeL + 6);
    const spongeTop = BAR_MID - Math.max(44, kh / 2 + 12);
    const spongeH = Math.max(88, kh + 24);
    const spCol = J.hasVinegar && J.hasSalt
      ? `rgba(255, 198, 72, ${(0.22 + 0.35 * (J.moisture / 100)).toFixed(2)})`
      : J.hasSalt
        ? `rgba(56, 214, 255, ${(0.22 + 0.32 * (J.moisture / 100)).toFixed(2)})`
        : `rgba(148, 163, 184, ${(0.18 + 0.22 * (J.moisture / 100)).toFixed(2)})`;
    ctx.fillStyle = spCol;
    ctx.strokeStyle = J.moisture < 50 ? "#ff7058" : "rgba(56, 214, 255, 0.55)";
    ctx.lineWidth = 2;
    ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.roundRect(spongeL, spongeTop, spongeW, spongeH, 10); ctx.fill(); ctx.stroke();
    ctx.setLineDash([]);

    // Ionic & Conventional Current field lines inside the wet poultice (ALWAYS Anode -> Cathode!)
    if (r.circuitClosed && !J.killSwitch) {
      const nLines = 5;
      const forward = r.wiredAnode; // true: Bar(+) -> Mesh(-); false: Mesh(+) -> Bar(-)
      ctx.strokeStyle = forward ? "rgba(255, 209, 102, 0.78)" : "rgba(46, 232, 165, 0.78)";
      ctx.fillStyle = forward ? "#ffd166" : "#2ee8a5";
      ctx.lineWidth = J.kerfMm <= 8 ? 2.2 : 1.5;
      const xStart = BAR_X + BAR_W + 2;
      const xEnd = mx;
      for (let i = 0; i < nLines; i++) {
        const y0 = BAR_MID - kh * 0.42 + (kh * 0.84) * (i / (nLines - 1));
        const y1 = BAR_MID - 42 + 84 * (i / (nLines - 1));
        ctx.beginPath(); ctx.moveTo(xStart, y0); ctx.lineTo(xEnd, y1); ctx.stroke();
        // Moving directional cation/conventional-current arrowhead inside the sponge!
        let f = ((J.time * 0.6 + i * 0.17) % 1);
        if (!forward) f = 1 - f;
        const ax = xStart + (xEnd - xStart) * f;
        const ay = y0 + (y1 - y0) * f;
        const ang = Math.atan2((y1 - y0) * (forward ? 1 : -1), (xEnd - xStart) * (forward ? 1 : -1));
        ctx.save(); ctx.translate(ax, ay); ctx.rotate(ang);
        ctx.beginPath(); ctx.moveTo(5.5, 0); ctx.lineTo(-4, -3.5); ctx.lineTo(-4, 3.5); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      ctx.fillStyle = forward ? "#ffd166" : "#6ef7c7";
      ctx.font = "bold 9px SF Mono, monospace"; ctx.textAlign = "center";
      ctx.fillText(forward ? "Fe²⁺ / I →" : "← Cu²⁺ / I", (xStart + xEnd) / 2, spongeTop - 6);
    }

    // 4. MAIN INTERACTIVE 12.0 mm CARBON STEEL WINDOW BAR
    const cutFrac = (12.0 - J.barRemaining) / 12.0;
    const cutPx = cutFrac * (BAR_W / 2);

    ctx.save();
    if (J.wonAnim) {
      // Top half snaps & tilts open!
      const tilt = Math.min(0.32, J.wonTimer * 0.35);
      ctx.save();
      ctx.translate(BAR_X + BAR_W / 2, BAR_TOP);
      ctx.rotate(-tilt);
      ctx.fillStyle = "#8a9cb5";
      ctx.fillRect(-BAR_W / 2, 0, BAR_W, BAR_MID - BAR_TOP - 8);
      ctx.restore();
      // Bottom half tilts opposite!
      ctx.save();
      ctx.translate(BAR_X + BAR_W / 2, BAR_BOT);
      ctx.rotate(tilt * 0.8);
      ctx.fillStyle = "#6c7f99";
      ctx.fillRect(-BAR_W / 2, -(BAR_BOT - BAR_MID) + 8, BAR_W, BAR_BOT - BAR_MID - 8);
      ctx.restore();
    } else {
      // Metallic steel cylinder shading
      const barG = ctx.createLinearGradient(BAR_X, 0, BAR_X + BAR_W, 0);
      barG.addColorStop(0, "#475569");
      barG.addColorStop(0.35, r.wiredBackwards ? "#7ef7d4" : "#9fb2c9");
      barG.addColorStop(0.75, "#64748b");
      barG.addColorStop(1, "#334155");
      ctx.fillStyle = barG;
      ctx.fillRect(BAR_X, BAR_TOP, BAR_W, BAR_BOT - BAR_TOP);

      // Cathodic protection glow if wired backwards!
      if (r.wiredBackwards) {
        ctx.strokeStyle = "#2ee8a5"; ctx.lineWidth = 3.5;
        ctx.strokeRect(BAR_X - 2, BAR_TOP, BAR_W + 4, BAR_BOT - BAR_TOP);
      }

      // Live dissolving kerf notch cut inward from both sides!
      if (cutPx > 0.5) {
        ctx.fillStyle = "#0b1529";
        ctx.fillRect(BAR_X - 1, BAR_MID - kh / 2, cutPx + 1, kh);
        ctx.fillRect(BAR_X + BAR_W - cutPx, BAR_MID - kh / 2, cutPx + 1, kh);
      }

      // Insulating Black Electrical Tape Collars (draggable top & bottom handles!)
      const topTapeBot = BAR_MID - kh / 2;
      const botTapeTop = BAR_MID + kh / 2;
      if (J.kerfMm < 96) {
        ctx.fillStyle = "#1e293b";
        ctx.strokeStyle = "#475569"; ctx.lineWidth = 1.5;
        ctx.fillRect(BAR_X - 5, BAR_TOP + 62, BAR_W + 10, Math.max(8, topTapeBot - (BAR_TOP + 62)));
        ctx.strokeRect(BAR_X - 5, BAR_TOP + 62, BAR_W + 10, Math.max(8, topTapeBot - (BAR_TOP + 62)));
        ctx.fillRect(BAR_X - 5, botTapeTop, BAR_W + 10, Math.max(8, (BAR_BOT - 14) - botTapeTop));
        ctx.strokeRect(BAR_X - 5, botTapeTop, BAR_W + 10, Math.max(8, (BAR_BOT - 14) - botTapeTop));
      }

      // Drag handles on the tape edges!
      if (!J.running) {
        [topTapeBot, botTapeTop].forEach((ty, idx) => {
          const isH = J.hoverItem === (idx === 0 ? "tape_top" : "tape_bot") || J.dragItem === (idx === 0 ? "tape_top" : "tape_bot");
          ctx.fillStyle = isH ? "#ffffff" : "#ffd166";
          ctx.beginPath(); ctx.roundRect(BAR_X - 14, ty - 5, BAR_W + 28, 10, 5); ctx.fill();
          ctx.fillStyle = "#0f172a"; ctx.font = "bold 8px SF Mono, monospace"; ctx.textAlign = "center";
          ctx.fillText(idx === 0 ? "▲ TAPE ▼" : `KERF ${Math.round(J.kerfMm)}mm`, BAR_X + BAR_W / 2, ty + 3);
        });
      }
    }

    // Steel Bar Alligator Attachment Lug
    ctx.fillStyle = r.wiredAnode ? "#ff7058" : r.wiredBackwards ? "#2ee8a5" : "#ffd166";
    ctx.beginPath(); ctx.arc(BAR_LUG.x, BAR_LUG.y, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ffffff"; ctx.font = "bold 10px SF Mono, monospace"; ctx.textAlign = "center";
    ctx.fillText(r.wiredAnode ? "STEEL BAR: ANODE (+)" : r.wiredBackwards ? "PROTECTED CATHODE (−)!" : "12mm STEEL BAR", BAR_X + BAR_W / 2, BAR_TOP - 8);
    ctx.restore();

    // 5. SLIDABLE COPPER COUNTER-ELECTRODE MESH
    ctx.save();
    const isMeshH = J.hoverItem === "mesh" || J.dragItem === "mesh";
    ctx.fillStyle = r.wiredBackwards ? "rgba(46,232,165,0.28)" : "rgba(238,119,51,0.22)";
    ctx.strokeStyle = isMeshH ? "#ffffff" : "#ee7733";
    ctx.lineWidth = isMeshH ? 3 : 2.2;
    ctx.beginPath(); ctx.roundRect(mx, 128, 24, 184, 6); ctx.fill(); ctx.stroke();
    // Cross-hatch copper mesh grid
    ctx.strokeStyle = "rgba(255, 170, 51, 0.7)"; ctx.lineWidth = 1.2;
    for (let y = 138; y < 306; y += 12) {
      ctx.beginPath(); ctx.moveTo(mx + 2, y); ctx.lineTo(mx + 22, y + 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(mx + 22, y); ctx.lineTo(mx + 2, y + 8); ctx.stroke();
    }
    const ml = getMeshLug();
    ctx.fillStyle = "#38d6ff";
    ctx.beginPath(); ctx.arc(ml.x, ml.y, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#38d6ff"; ctx.font = "bold 9.5px SF Mono, monospace"; ctx.textAlign = "center";
    ctx.fillText(r.wiredBackwards ? "ANODE (+)" : "Cu MESH", ml.x, 110);
    ctx.fillStyle = "#ffd166";
    ctx.fillText(`◀ ${J.gapCm.toFixed(1)} cm ▶`, ml.x, 330);
    ctx.restore();

    // 6. CONTRABAND 9V LANTERN BATTERY ON LEFT STONE LEDGE
    ctx.save();
    const bg = ctx.createLinearGradient(BATT_X, BATT_Y, BATT_X, BATT_Y + BATT_H);
    bg.addColorStop(0, "#d97706");
    bg.addColorStop(0.28, "#b45309");
    bg.addColorStop(0.29, "#1e293b");
    bg.addColorStop(1, "#0f172a");
    ctx.fillStyle = bg;
    ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(BATT_X, BATT_Y, BATT_W, BATT_H, 12); ctx.fill(); ctx.stroke();

    // Brass spring terminals
    ctx.fillStyle = "#ff4769"; ctx.fillRect(BATT_POS_TERM.x - 10, BATT_POS_TERM.y, 20, 16);
    ctx.fillStyle = "#38d6ff"; ctx.fillRect(BATT_NEG_TERM.x - 10, BATT_NEG_TERM.y, 20, 16);
    ctx.fillStyle = "#fff"; ctx.font = "bold 14px SF Mono, monospace"; ctx.textAlign = "center";
    ctx.fillText("+", BATT_POS_TERM.x, BATT_POS_TERM.y + 13);
    ctx.fillText("−", BATT_NEG_TERM.x, BATT_NEG_TERM.y + 13);

    ctx.fillStyle = "#ffd166"; ctx.font = "bold 12px SF Mono, monospace";
    ctx.fillText("9V LANTERN", BATT_X + BATT_W / 2, BATT_Y + 62);
    ctx.fillStyle = "#94a3b8"; ctx.font = "bold 10px SF Mono, monospace";
    ctx.fillText(J.killSwitch ? "KILL SWITCH: OFF" : `OUTPUT: ${r.currentA.toFixed(2)} A`, BATT_X + BATT_W / 2, BATT_Y + 82);
    ctx.fillStyle = "#38d6ff";
    ctx.fillText(`R(sol) = ${r.rOhm.toFixed(1)} Ω`, BATT_X + BATT_W / 2, BATT_Y + 102);
    ctx.fillStyle = J.flowConv === "electrons" ? "#ffd166" : "#6ef7c7";
    ctx.font = "bold 8.5px SF Mono, monospace";
    ctx.fillText(J.flowConv === "electrons" ? "e⁻: (−) OUT · (+) IN" : "I: (+) OUT · (−) IN", BATT_X + BATT_W / 2, BATT_Y + 116);
    ctx.restore();

    // 7. CLICKABLE INGREDIENT BOTTLES ON RIGHT STONE SILL (Salt, Vinegar, Hot Tea)
    const props = [
      { x: 750, lbl: "SALT", sub: "NaCl", on: J.hasSalt, col: "#e2e8f0", k: "btn_salt" },
      { x: 812, lbl: "ACID", sub: "Vinegar", on: J.hasVinegar, col: "#fbbf24", k: "btn_vinegar" },
      { x: 874, lbl: "HEAT", sub: "45 °C", on: J.hasWarm, col: "#ff7058", k: "btn_warm" }
    ];
    props.forEach(pr => {
      const hov = J.hoverItem === pr.k;
      ctx.save();
      ctx.fillStyle = pr.on ? "rgba(46,232,165,0.22)" : "rgba(15,23,42,0.88)";
      ctx.strokeStyle = hov ? "#ffffff" : pr.on ? "#2ee8a5" : pr.col;
      ctx.lineWidth = hov ? 2.6 : 1.8;
      ctx.beginPath(); ctx.roundRect(pr.x, 294, 54, 82, 10); ctx.fill(); ctx.stroke();
      ctx.fillStyle = pr.col;
      ctx.fillRect(pr.x + 17, 284, 20, 12);
      ctx.fillStyle = "#ffffff"; ctx.font = "bold 10px SF Mono, monospace"; ctx.textAlign = "center";
      ctx.fillText(pr.lbl, pr.x + 27, 326);
      ctx.fillStyle = pr.on ? "#6ef7c7" : "#94a3b8"; ctx.font = "bold 9px SF Mono, monospace";
      ctx.fillText(pr.on ? "ADDED ✓" : pr.sub, pr.x + 27, 348);
      ctx.restore();
    });

    // 8. FLEXIBLE ALLIGATOR CABLES & DRAGGABLE CLIPS
    // TEXTBOOK ELECTROCHEMISTRY LOCK (DC Battery NEVER reverses its own polarity when clips move!):
    //   • Electron Flow (e⁻): ALWAYS leaves Anode (Red + clip) -> into Battery (+), and leaves Battery (−) -> into Cathode (Black − clip)!
    //   • Conventional Current (I): ALWAYS leaves Battery (+) -> into Anode (Red + clip), and leaves Cathode (Black − clip) -> into Battery (−)!
    const rp = getClipCoords("red");
    const bp = getClipCoords("black");
    const activeFlow = r.circuitClosed && !J.killSwitch;
    const isElec = J.flowConv === "electrons";
    const redDir = isElec ? -1 : 1;   // p1=BATT_POS -> p2=RedClip: e⁻ goes clip->BATT_POS (-1); I goes BATT_POS->clip (+1)
    const blkDir = isElec ? 1 : -1;   // p1=BATT_NEG -> p2=BlkClip: e⁻ goes BATT_NEG->clip (+1); I goes clip->BATT_NEG (-1)
    const badge = isElec ? "e⁻" : "I";
    drawWire(BATT_POS_TERM, rp, "#ff4769", redDir, activeFlow, badge);
    drawWire(BATT_NEG_TERM, bp, "#38d6ff", blkDir, activeFlow, badge);
    drawClip(rp, "#e11d48", "+", J.hoverItem === "red" || J.dragItem === "red");
    drawClip(bp, "#1e293b", "−", J.hoverItem === "black" || J.dragItem === "black");

    // 9. PARTICLES (Fe²⁺ rust plumes, H₂ bubbles, pour drops, snap sparks)
    J.rustDrops.forEach(p => {
      ctx.fillStyle = (p.col || "rgba(238,119,51,") + `${Math.max(0, p.life / 1.4).toFixed(2)})`;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    });
    J.bubbles.forEach(p => {
      ctx.strokeStyle = `rgba(56,214,255,${Math.max(0, p.life / 1.2).toFixed(2)})`;
      ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.stroke();
    });
    J.pourDrops.forEach(p => {
      ctx.fillStyle = p.col;
      ctx.beginPath(); ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2); ctx.fill();
    });
    J.sparks.forEach(p => {
      ctx.fillStyle = p.col;
      ctx.globalAlpha = Math.max(0, p.life);
      ctx.beginPath(); ctx.arc(p.x, p.y, 3.2, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
    });

    // 10. GUARD FLASHLIGHT SWEEP OVERLAY (during overnight run!)
    if (J.guardPhase === "warn") {
      ctx.fillStyle = `rgba(255, 71, 105, ${(0.18 + 0.14 * Math.sin(J.time * 14)).toFixed(2)})`;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = "#ff4769";
      ctx.font = "bold 18px SF Mono, monospace"; ctx.textAlign = "center";
      ctx.fillText("⚠ GUARD FOOTSTEPS — HOLD [SPACE] KILL SWITCH! ⚠", W * 0.44, 92);
    } else if (J.guardPhase === "sweep") {
      const beamG = ctx.createRadialGradient(J.guardX, 210, 12, J.guardX, 210, 155);
      beamG.addColorStop(0, "rgba(255, 240, 170, 0.55)");
      beamG.addColorStop(0.55, "rgba(255, 200, 90, 0.22)");
      beamG.addColorStop(1, "rgba(255, 200, 90, 0)");
      ctx.fillStyle = beamG;
      ctx.beginPath(); ctx.arc(J.guardX, 210, 155, 0, Math.PI * 2); ctx.fill();
    }

    // 11. LIVE 10x ZOOMED KERF CROSS-SECTION INSET (right panel)
    const ix = 956, iy = 128, iw = 304, ih = 270;
    ctx.save();
    ctx.fillStyle = "rgba(8, 13, 30, 0.94)";
    ctx.strokeStyle = r.wiredBackwards ? "#ff4769" : r.canEscape ? "#2ee8a5" : "#ffaa33";
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.roundRect(ix, iy, iw, ih, 16); ctx.fill(); ctx.stroke();

    ctx.fillStyle = "#ffd166"; ctx.font = "bold 10.5px SF Mono, monospace"; ctx.textAlign = "center";
    ctx.fillText("10× BAR KERF CROSS-SECTION", ix + iw / 2, iy + 22);

    const bX = ix + 112, bW = 76;
    const zCut = cutFrac * (bW / 2);
    ctx.fillStyle = "#7c8ea6";
    ctx.fillRect(bX, iy + 38, bW, 186);

    const zKerfH = 16 + ((J.kerfMm - 2) / 98) * 116;
    if (J.kerfMm < 96) {
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(bX - 6, iy + 38, bW + 12, (iy + 131 - zKerfH / 2) - (iy + 38));
      ctx.fillRect(bX - 6, iy + 131 + zKerfH / 2, bW + 12, (iy + 224) - (iy + 131 + zKerfH / 2));
      ctx.fillStyle = "#94a3b8"; ctx.font = "bold 9px SF Mono, monospace";
      ctx.fillText("TAPE MASK", bX + bW / 2, iy + 62);
    }

    // Dissolving pits eating inward from left & right!
    ctx.fillStyle = r.wiredBackwards ? "#2ee8a5" : "#070c1a";
    ctx.fillRect(bX - 1, iy + 131 - zKerfH / 2, zCut + 1, zKerfH);
    ctx.fillRect(bX + bW - zCut, iy + 131 - zKerfH / 2, zCut + 1, zKerfH);

    // Live dimension callout
    ctx.fillStyle = r.wiredBackwards ? "#ff4769" : "#2ee8a5";
    ctx.font = "bold 10.5px SF Mono, monospace";
    ctx.fillText(
      r.wiredBackwards ? "⚠ CATHODICALLY PROTECTED!" : `SOLID STEEL LEFT: ${J.barRemaining.toFixed(1)} mm`,
      ix + iw / 2, iy + ih - 24
    );
    ctx.fillStyle = "#94a3b8"; ctx.font = "bold 9.5px SF Mono, monospace";
    ctx.fillText(`Exposed Area A = ${r.areaCm2.toFixed(2)} cm²`, ix + iw / 2, iy + ih - 9);
    ctx.restore();
  }

  function renderScope() {
    const sw = sCv.width, sh = sCv.height;
    sctx.clearRect(0, 0, sw, sh);
    sctx.fillStyle = "#041214"; sctx.fillRect(0, 0, sw, sh);
    const pad = { l: 22, r: 16, t: 12, b: 18 };
    const pw = sw - pad.l - pad.r;
    const r = evaluate();

    if (J.scope === "faraday") {
      sctx.fillStyle = "#ffd166"; sctx.font = "bold 10px SF Mono, monospace"; sctx.textAlign = "left";
      sctx.fillText("FARADAY DISSOLUTION: Rate = 1.323 × (I / A) mm/hr", pad.l, pad.t + 12);
      const bars = [
        { lbl: `Penetration Rate (${r.rateMmHr.toFixed(2)} mm/hr — Need ≥ 1.6!)`, val: r.rateMmHr, max: 3.6, col: r.rateMmHr >= 1.6 ? "#2ee8a5" : "#ff7058" },
        { lbl: `Cell Current I (${r.currentA.toFixed(2)} A)`, val: r.currentA, max: 2.8, col: "#38d6ff" },
        { lbl: `Bar Dissolved (${Math.round(((12 - J.barRemaining) / 12) * 100)}%)`, val: 12 - J.barRemaining, max: 12, col: "#ffaa33" }
      ];
      bars.forEach((b, i) => {
        const y = pad.t + 34 + i * 38;
        sctx.fillStyle = "#dbeafe"; sctx.font = "bold 9.5px SF Mono, monospace";
        sctx.fillText(b.lbl, pad.l, y);
        sctx.fillStyle = "#0b1a28"; sctx.fillRect(pad.l, y + 5, pw, 14);
        sctx.fillStyle = b.col; sctx.fillRect(pad.l, y + 5, Math.min(pw, (b.val / b.max) * pw), 14);
        sctx.strokeStyle = "rgba(110,165,255,0.35)"; sctx.strokeRect(pad.l, y + 5, pw, 14);
      });
    } else {
      // Ohm's Law IR-Drop Voltage Budget Bar
      sctx.fillStyle = "#ffd166"; sctx.font = "bold 10px SF Mono, monospace"; sctx.textAlign = "left";
      sctx.fillText(`OHM'S LAW CIRCUIT: V(batt) = 9.0 V  ·  R(sol) = ${r.rOhm.toFixed(1)} Ω`, pad.l, pad.t + 12);
      const vDecomp = 1.6;
      const vIR = Math.min(7.4, r.currentA * r.rOhm);
      const y = pad.t + 46;
      sctx.fillStyle = "#0b1a28"; sctx.fillRect(pad.l, y, pw, 26);
      const wD = (vDecomp / 9.0) * pw;
      const wI = (vIR / 9.0) * pw;
      sctx.fillStyle = "#c78aff"; sctx.fillRect(pad.l, y, wD, 26);
      sctx.fillStyle = "#ff7058"; sctx.fillRect(pad.l + wD, y, wI, 26);
      sctx.fillStyle = "#2ee8a5"; sctx.fillRect(pad.l + wD + wI, y, Math.max(0, pw - wD - wI), 26);
      sctx.fillStyle = "#fff"; sctx.font = "bold 9.5px SF Mono, monospace";
      sctx.fillText(`Decomp (1.6V)  |  IR Drop (${vIR.toFixed(1)}V)  |  Drive (${Math.max(0, 9 - vDecomp - vIR).toFixed(1)}V)`, pad.l, y + 44);
      sctx.fillStyle = "#96e6d3";
      sctx.fillText(`Lower R(sol) (salt + vinegar + 0.4 cm gap) = higher current I!`, pad.l, y + 66);
      sctx.fillText(`Smaller kerf area A (2 mm notch) = 60× higher i = I / A!`, pad.l, y + 84);
    }
  }

  function renderWave() {
    const ww = wCv.width, wh = wCv.height;
    wctx.clearRect(0, 0, ww, wh); wctx.fillStyle = "#080d1d"; wctx.fillRect(0, 0, ww, wh);
    const speaking = CorrAudio.isSpeaking();
    for (let i = 0; i < 24; i++) {
      const amp = speaking ? (6 + Math.abs(Math.sin(J.time * 12 + i * 0.6)) * 18) : 2.5;
      wctx.fillStyle = speaking ? "#ffd166" : "#2ee8a5";
      wctx.fillRect(8 + i * 10.6, wh / 2 - amp / 2, 6, amp);
    }
  }

  let lastT = performance.now();
  function loop(now) {
    const rawDt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    fx.update(rawDt);
    const dt = fx.scaleDt(rawDt);
    if (J.started && !window.__CORR_MODAL_OPEN__) update(dt);
    const sh = fx.getShake();
    ctx.save(); ctx.translate(sh.x, sh.y); renderScene(); ctx.restore();
    fx.drawOverlay(ctx, W, H);
    renderScope(); renderWave();
    requestAnimationFrame(loop);
  }
  renderWorkBay();
  requestAnimationFrame(loop);
})();
