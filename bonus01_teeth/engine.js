// =============================================================================
// CORROSION OPS // BONUS B01: Buckeye Candy, Chocolate & Teeth
// Teaches Ceramic Dissolution (Hydroxyapatite -> Fluorapatite) vs. Metallic MIC!
// - Hand-crafted animated 2D dual-molar & interdental crevice cutaway
// - Interactive draggable Dental Floss string physically scrubbing the crevice!
// - Fluoride Remineralizer (converts pH_crit 5.5 -> 4.5) + Saliva Bicarbonate Buffer
// - Live Stephan Curve (pH vs Time) + Ceramic vs. Metal MIC Mechanism Scope
// - 3-Wave Sugar Rush (Coffee/Donut -> Buckeye Chocolates -> Sour Candy)
// =============================================================================

(function () {
  const cv = document.getElementById("tooth-cv");
  const ctx = cv.getContext("2d");
  const sCv = document.getElementById("scope-cv");
  const sctx = sCv.getContext("2d");
  const wCv = document.getElementById("wave-cv");
  const wctx = wCv.getContext("2d");
  const W = cv.width, H = cv.height;
  const fx = CorrFX.create();

  // Interdental crevice geometry on 1280x460 canvas
  const GAP_X = 528; // center of tight gap between Molar 1 (left) and Molar 2 (right)
  const GAP_W = 36;

  const WAVES = [
    { name: "WAVE 1 // MORNING DONUT & COFFEE", sugarCount: 14, acidRate: 1.0, dur: 11 },
    { name: "WAVE 2 // GAME-DAY BUCKEYE CHOCOLATES!", sugarCount: 22, acidRate: 1.35, dur: 13 },
    { name: "WAVE 3 // LATE-NIGHT SOUR CANDY CRUSH!", sugarCount: 26, acidRate: 1.65, dur: 14 }
  ];

  const T = {
    started: false,
    stage: 1,          // 1 = Ceramic vs Metal check, 2 = Active 3-Wave defense
    running: false,
    ended: false,
    scope: "stephan",
    time: 0,
    waveIdx: 0,
    waveTimer: 0,

    // Chemical state inside the interdental crevice
    enamelHP: 100,       // 0..100%
    crevicePH: 6.8,      // 3.8..7.2
    fluorPct: 0,         // 0..100% conversion of Hydroxyapatite -> Fluorapatite
    bufferTimer: 0,      // active saliva/xylitol bicarbonate boost
    fluorCooldown: 0,
    bufferCooldown: 0,
    flossEnergy: 0,

    // Interactive Dental Floss tool (drag directly inside the gap!)
    flossActive: false,
    flossY: 110,
    flossX: GAP_X,
    lastFlossY: 110,

    // Visual entities
    sugars: [],          // sticky Buckeye chocolate/candy bits lodged in crevice
    bacteria: [],        // Streptococcus mutans biofilm dots
    acidBubbles: [],     // H+ lactic acid ions excreted by bacteria
    caIons: [],          // leached Ca2+ ions drifting out when pH < pH_crit
    fIons: [],           // F- ions bonding to enamel lattice
    phHistory: []        // Stephan Curve trace!
  };

  // Seed initial Stephan curve history at resting pH 6.8
  for (let i = 0; i < 90; i++) T.phHistory.push(6.8);

  function spawnSugarWave(count) {
    const colors = ["#5c3317", "#c68642", "#ff7058", "#ffd166", "#c78aff"]; // chocolate, peanut butter, candy!
    for (let i = 0; i < count; i++) {
      const inGap = i < count * 0.72;
      T.sugars.push({
        x: inGap ? (GAP_X + (Math.random() - 0.5) * 28) : (325 + Math.random() * 410),
        y: inGap ? (122 + Math.random() * 195) : (104 + Math.random() * 34),
        r: 4.5 + Math.random() * 4.5,
        col: colors[i % colors.length],
        inGap,
        hp: 1.0
      });
    }
    // Oral bacteria multiply on fresh sucrose!
    for (let i = 0; i < Math.round(count * 0.6); i++) {
      T.bacteria.push({
        x: GAP_X + (Math.random() - 0.5) * 30,
        y: 135 + Math.random() * 180,
        r: 3.2 + Math.random() * 2.2,
        ph: Math.random() * 6.28
      });
    }
  }

  function getPHCrit() {
    // Pure hydroxyapatite dissolves below pH 5.5; 100% fluorapatite holds down to pH 4.5!
    return 5.5 - (T.fluorPct / 100) * 1.0;
  }

  function say(html) {
    document.getElementById("comms-msg").innerHTML = html;
  }

  window.beginMission = function () {
    CorrAudio.sfxWake();
    T.started = true;
    document.getElementById("ov-start").classList.add("hidden");
    renderWorkBay();
    say(`<b>Ceramic Bio-Lab Ready.</b> Before the Buckeye chocolates arrive, diagnose how ceramic tooth enamel corrodes compared to metallic MIC.`);
  };

  window.setScope = function (m) {
    T.scope = m;
    CorrAudio.sfxView();
    document.getElementById("st-stephan").classList.toggle("active", m === "stephan");
    document.getElementById("st-compare").classList.toggle("active", m === "compare");
  };

  window.answerQuiz = function (choice) {
    if (choice === "ceramic") {
      T.stage = 2;
      document.getElementById("step-1").className = "st-chip done";
      document.getElementById("step-2").className = "st-chip active";
      CorrAudio.sfxLockChime();
      spawnSugarWave(10); // give a starter crevice of candy so player can test flossing & fluoride immediately!
      renderWorkBay();
      say(`<b>Spot On!</b> Enamel is an electrically insulating <b>ceramic</b> — no electron current flows through it. Instead, biofilm bacteria excrete lactic acid that chemically leaches Ca<sup>2+</sup> once pH drops below <b>pH<sub>crit</sub> = 5.5</b>. Test <b>Flossing</b> (drag in the gap!) and <b>Fluoride</b>, then start the 3 Sugar Waves!`);
    } else {
      CorrAudio.sfxDeny();
      say(`<b>Not Quite!</b> Tooth enamel (Ca<sub>10</sub>(PO<sub>4</sub>)<sub>6</sub>(OH)<sub>2</sub>) is a <b>non-conductive ceramic</b>, not a metal — it cannot conduct electrons like galvanic steel corrosion. Try the direct acid-leaching answer!`);
    }
  };

  window.applyFluoride = function () {
    if (T.fluorCooldown > 0) return;
    T.fluorPct = Math.min(100, T.fluorPct + 45);
    T.enamelHP = Math.min(100, T.enamelHP + 4.5); // Remineralization of early lesions!
    T.fluorCooldown = 3.5;
    CorrAudio.sfxInstall();
    for (let i = 0; i < 22; i++) {
      T.fIons.push({
        x: GAP_X + (Math.random() - 0.5) * 190,
        y: 80 + Math.random() * 190,
        vy: 35 + Math.random() * 35,
        life: 1.1
      });
    }
    say(`<b>Fluoride Rinse Applied!</b> F<sup>−</sup> ions replaced OH<sup>−</sup> in the enamel lattice — <b>Fluorapatite</b> is now ${Math.round(T.fluorPct)}% formed, lowering pH<sub>crit</sub> to <b>${getPHCrit().toFixed(2)}</b> and remineralizing micro-pits!`);
  };

  window.applyBuffer = function () {
    if (T.bufferCooldown > 0) return;
    T.bufferTimer = 4.5;
    T.bufferCooldown = 5.0;
    T.crevicePH = Math.min(7.0, T.crevicePH + 0.85);
    CorrAudio.sfxLockChime();
    say(`<b>Saliva + Xylitol Buffer Active!</b> Bicarbonate (HCO<sub>3</sub><sup>−</sup>) neutralizes lactic acid in the crevice, pulling pH back above pH<sub>crit</sub>.`);
  };

  window.quickFloss = function () {
    // Accessible button sweep that mirrors dragging floss through the crevice!
    T.flossActive = true;
    T.flossEnergy = 1.1;
    scrubCrevice(GAP_X, 210, 120);
    CorrAudio.sfxPick();
    setTimeout(() => { T.flossActive = false; }, 450);
  };

  window.startWaves = function () {
    T.running = true;
    T.ended = false;
    T.waveIdx = 0;
    T.waveTimer = WAVES[0].dur;
    T.sugars = [];
    T.bacteria = [];
    T.enamelHP = 100;
    T.crevicePH = 6.8;
    spawnSugarWave(WAVES[0].sugarCount);
    document.getElementById("step-2").className = "st-chip done";
    document.getElementById("step-3").className = "st-chip active";
    CorrAudio.sfxDiveStart();
    say(`<b>${WAVES[0].name}</b> Sugar just packed into the molar crevice! Drag <b>Dental Floss</b> up and down inside the gap to strip out bacteria, apply <b>Fluoride</b> for pH 4.5 armor, and buffer acid spikes!`);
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

  // Direct Canvas Dental Floss Scrubbing inside the Interdental Crevice!
  function scrubCrevice(x, y, radius) {
    let removed = 0;
    for (let i = T.sugars.length - 1; i >= 0; i--) {
      const s = T.sugars[i];
      if (Math.hypot(s.x - x, s.y - y) < radius) {
        T.sugars.splice(i, 1);
        removed++;
      }
    }
    for (let i = T.bacteria.length - 1; i >= 0; i--) {
      const b = T.bacteria[i];
      if (Math.hypot(b.x - x, b.y - y) < radius * 0.9) {
        T.bacteria.splice(i, 1);
        removed++;
      }
    }
    if (removed > 0) {
      T.crevicePH = Math.min(6.9, T.crevicePH + removed * 0.06);
    }
  }

  function canvasPt(ev) {
    const r = cv.getBoundingClientRect();
    return { x: (ev.clientX - r.left) * (W / r.width), y: (ev.clientY - r.top) * (H / r.height) };
  }

  cv.addEventListener("pointerdown", ev => {
    if (!T.started || T.stage < 2 || T.ended) return;
    const p = canvasPt(ev);
    T.flossActive = true;
    T.flossX = p.x;
    T.flossY = p.y;
    T.lastFlossY = p.y;
    cv.setPointerCapture(ev.pointerId);
    scrubCrevice(p.x, p.y, 44);
    CorrAudio.sfxPick();
  });

  cv.addEventListener("pointermove", ev => {
    if (!T.flossActive) return;
    const p = canvasPt(ev);
    const move = Math.hypot(p.x - T.flossX, p.y - T.flossY);
    T.flossX = p.x;
    T.flossY = p.y;
    if (move > 4) {
      T.flossEnergy = Math.min(1.0, T.flossEnergy + 0.12);
      scrubCrevice(p.x, p.y, 46);
    }
  });

  cv.addEventListener("pointerup", () => { T.flossActive = false; });
  cv.addEventListener("pointercancel", () => { T.flossActive = false; });

  function renderWorkBay() {
    const wb = document.getElementById("work-bay");
    if (T.stage === 1) {
      wb.innerHTML = `
        <div class="bay-hdr">
          <span>STEP 1 // DOES CORROSION ONLY HAPPEN TO METALS?</span>
          <span style="font-family:var(--mono);font-size:10px;color:var(--cyan);">CERAMICS vs. METALS</span>
        </div>
        <div style="background:rgba(8,14,34,0.88);border:1.5px solid rgba(255,153,204,0.45);border-radius:12px;padding:12px;display:flex;flex-direction:column;gap:9px;">
          <div style="font-size:12.5px;color:#fff;font-weight:700;line-height:1.45;">
            Tooth enamel (hydroxyapatite, Ca<sub>10</sub>(PO<sub>4</sub>)<sub>6</sub>(OH)<sub>2</sub>) is a <b>ceramic</b>, not a metal. How do oral bacteria &amp; Buckeye chocolate candy cause cavities inside a molar crevice?
          </div>
          <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;">
            <button class="tactile-btn" style="padding:10px;text-align:left;line-height:1.35;" onclick="answerQuiz('galvanic')">
              <b>A. Galvanic Electron Flow</b><br/><span style="font-size:10px;color:#b8cce8;">Enamel conducts electrons between two molars like steel and bronze.</span>
            </button>
            <button class="tactile-btn good" style="padding:10px;text-align:left;line-height:1.35;" onclick="answerQuiz('ceramic')">
              <b>B. Direct Acid Ion Leaching</b><br/><span style="font-size:10px;color:#b8cce8;">Biofilm ferments sugar into lactic acid, dissolving ceramic Ca<sup>2+</sup> below pH 5.5 (no e<sup>−</sup> conduction).</span>
            </button>
            <button class="tactile-btn" style="padding:10px;text-align:left;line-height:1.35;" onclick="answerQuiz('oxide')">
              <b>C. High-Temp Oxidation</b><br/><span style="font-size:10px;color:#b8cce8;">Enamel spalls from a Pilling-Bedworth ratio mismatch in warm chocolate.</span>
            </button>
          </div>
        </div>
      `;
      return;
    }

    wb.innerHTML = `
      <div class="bay-hdr">
        <span>ORAL BIOFILM DEFENSE // FLOSS CREVICE + FLUORIDE + BUFFER</span>
        <span style="font-family:var(--mono);font-size:10px;color:var(--teal);">
          ${T.running ? WAVES[T.waveIdx].name : "PRACTICE TOOLS, THEN START 3 SUGAR WAVES"}
        </span>
      </div>
      <div class="tool-grid">
        <div class="tool-card pink">
          <strong>🧵 Dental Floss (Drag in Gap!)</strong>
          <small>Physically sweeps trapped Buckeye sugar &amp; <i>S. mutans</i> biofilm out of the narrow crevice.</small>
          <button class="tactile-btn" onclick="quickFloss()">Quick-Scrub Crevice</button>
        </div>
        <div class="tool-card teal">
          <strong>💎 Fluoride Remineralizer</strong>
          <small>Replaces OH<sup>−</sup> with F<sup>−</sup> → <b>Fluorapatite</b> (drops pH<sub>crit</sub> from 5.5 → 4.5!).</small>
          <button class="tactile-btn good" id="btn-fluor" onclick="applyFluoride()">Apply Fluoride (F<sup>−</sup>)</button>
        </div>
        <div class="tool-card">
          <strong>💧 Saliva / Xylitol Buffer</strong>
          <small>Boosts HCO<sub>3</sub><sup>−</sup> buffering to pull crevice pH back toward neutral 6.8.</small>
          <button class="tactile-btn on" id="btn-buf" onclick="applyBuffer()">Trigger Buffer Rinse</button>
        </div>
      </div>
      <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:center;gap:10px;">
        <span style="font-family:var(--mono);font-size:10px;color:#fbe7f3;">
          Keep Enamel ≥ 70% through all 3 waves to earn your <b>B01 Buckeye Mastery Sticker</b>!
        </span>
        ${T.running
          ? `<span id="wb-wave-t" style="font-family:var(--mono);font-size:11px;font-weight:900;color:var(--gold);">WAVE ${T.waveIdx + 1}/3 · ${Math.ceil(T.waveTimer)}s</span>`
          : `<button class="cta-glow" style="white-space:nowrap;flex-shrink:0;" onclick="startWaves()">▶ START 3 SUGAR WAVES</button>`
        }
      </div>
    `;
  }

  function finish(won) {
    T.running = false;
    T.ended = true;
    const score = won ? Math.round(T.enamelHP * 10 + T.fluorPct * 2) : 0;
    if (window.CorrCurriculum) CorrCurriculum.recordCompletion("b01", score, 0, won);
    const ov = document.getElementById("ov-end");
    ov.classList.remove("hidden");
    if (won) {
      CorrAudio.sfxDone();
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--teal);letter-spacing:0.12em;">BONUS B01 CERTIFIED // BUCKEYE MASTERY STICKER EARNED!</div>
        <h2>ENAMEL <span style="color:var(--teal)">PROTECTED!</span></h2>
        <p>You survived all three Buckeye chocolate &amp; sour-candy waves with <b>${Math.round(T.enamelHP)}% enamel integrity</b> and <b>${Math.round(T.fluorPct)}% fluorapatite</b> shielding (Score: <b>${score}</b>)!</p>
        <p style="font-size:12px;color:#fbe7f3;"><b>Key Takeaway:</b> Chemical degradation isn't limited to metals! Ceramic enamel dissolves by acid leaching without electron conduction, and crevice geometry + fluoride lattice chemistry control the attack rate.</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:10px;">
          <button class="cta-glow" onclick="window.location.href='../hq.html'">◀ RETURN TO HQ MAP</button>
          <button class="cta-glow cyan" onclick="location.reload()">↻ PLAY AGAIN</button>
        </div>
      `;
    } else {
      CorrAudio.sfxCritical();
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--danger);letter-spacing:0.12em;">CAVITY BREACH INTO DENTIN // FORENSIC REVIEW</div>
        <h2>ENAMEL <span style="color:var(--danger)">CAVITY!</span></h2>
        <p>Lactic acid from trapped Buckeye sugar dropped crevice pH below <b>pH<sub>crit</sub> (${getPHCrit().toFixed(1)})</b> for too long! Apply <b>Fluoride</b> right at the start to drop pH<sub>crit</sub> to 4.5, and drag the <b>Dental Floss</b> down the gap every time a new sugar wave lands.</p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:10px;">
          <button class="cta-glow" onclick="location.reload()">↻ RETRY BONUS B01</button>
          <button class="cta-glow cyan" onclick="window.location.href='../hq.html'">◀ RETURN TO HQ MAP</button>
        </div>
      `;
    }
  }

  function update(dt) {
    T.time += dt;
    T.fluorCooldown = Math.max(0, T.fluorCooldown - dt);
    T.bufferCooldown = Math.max(0, T.bufferCooldown - dt);
    T.bufferTimer = Math.max(0, T.bufferTimer - dt);
    T.flossEnergy = Math.max(0, T.flossEnergy - dt * 2.2);

    const pHCrit = getPHCrit();
    const sugarLoad = T.sugars.length;
    const bioLoad = T.bacteria.length;

    // Lactic acid production by bacteria feeding on trapped sugar in the crevice!
    const waveMult = T.running ? WAVES[T.waveIdx].acidRate : 0.65;
    const acidPush = (sugarLoad * 0.022 + bioLoad * 0.015) * waveMult;
    const naturalBuffer = (T.bufferTimer > 0 ? 0.58 : 0.16) * (6.8 - T.crevicePH);
    T.crevicePH = Math.max(3.85, Math.min(7.05, T.crevicePH - acidPush * dt + naturalBuffer * dt));

    // Record Stephan Curve trace every ~0.18s
    if (Math.floor(T.time * 5.5) !== Math.floor((T.time - dt) * 5.5)) {
      T.phHistory.push(T.crevicePH);
      if (T.phHistory.length > 90) T.phHistory.shift();
    }

    // Acid leaching of ceramic enamel when crevice pH < pH_crit!
    const leaching = T.crevicePH < pHCrit;
    if (leaching && T.running) {
      const severity = (pHCrit - T.crevicePH);
      T.enamelHP = Math.max(0, T.enamelHP - severity * 6.8 * dt);
      if (Math.random() < 0.65) {
        T.caIons.push({
          x: GAP_X + (Math.random() < 0.5 ? -20 : 20),
          y: 165 + Math.random() * 145,
          vx: (Math.random() - 0.5) * 32,
          vy: -24 - Math.random() * 25,
          life: 1.2
        });
      }
    } else if (T.crevicePH > 6.3 && T.fluorPct > 30 && T.enamelHP < 100) {
      // Gentle natural remineralization when saliva + fluoride are high!
      T.enamelHP = Math.min(100, T.enamelHP + 1.1 * dt);
    }

    // Spawn lactic acid H+ bubbles from active biofilm
    if (bioLoad > 2 && sugarLoad > 1 && Math.random() < 0.55) {
      const b = T.bacteria[Math.floor(Math.random() * bioLoad)];
      T.acidBubbles.push({ x: b.x, y: b.y, vy: -22 - Math.random() * 20, life: 1.1 });
    }

    // Update particles
    for (let i = T.acidBubbles.length - 1; i >= 0; i--) { const p = T.acidBubbles[i]; p.y += p.vy * dt; p.life -= dt; if (p.life <= 0) T.acidBubbles.splice(i, 1); }
    for (let i = T.caIons.length - 1; i >= 0; i--) { const p = T.caIons[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt; if (p.life <= 0) T.caIons.splice(i, 1); }
    for (let i = T.fIons.length - 1; i >= 0; i--) { const p = T.fIons[i]; p.y += p.vy * dt; p.life -= dt; if (p.life <= 0) T.fIons.splice(i, 1); }

    // Advance 3 Sugar Waves
    if (T.running && !T.ended) {
      T.waveTimer -= dt;
      if (T.enamelHP <= 0) {
        finish(false);
        return;
      }
      if (T.waveTimer <= 0) {
        if (T.waveIdx < WAVES.length - 1) {
          T.waveIdx++;
          T.waveTimer = WAVES[T.waveIdx].dur;
          spawnSugarWave(WAVES[T.waveIdx].sugarCount);
          CorrAudio.sfxAlert();
          say(`<b>${WAVES[T.waveIdx].name}</b> Fresh sticky sugar landed in the crevice! Drag your dental floss down the gap and watch the Stephan pH curve!`);
          renderWorkBay();
        } else {
          finish(T.enamelHP >= 70);
          return;
        }
      }
      const wt = document.getElementById("wb-wave-t");
      if (wt) wt.textContent = `WAVE ${T.waveIdx + 1}/3 · ${Math.ceil(T.waveTimer)}s`;
    }

    // HUD updates
    document.getElementById("hud-enamel").textContent = `${Math.round(T.enamelHP)}%`;
    document.getElementById("hud-enamel").style.color = T.enamelHP >= 70 ? "var(--teal)" : "var(--danger)";
    document.getElementById("hud-ph").textContent = T.crevicePH.toFixed(2);
    document.getElementById("hud-ph").style.color = leaching ? "var(--danger)" : "var(--cyan)";
    document.getElementById("hud-crit").textContent = pHCrit.toFixed(1);

    document.getElementById("th-wave").textContent = T.running ? WAVES[T.waveIdx].name : (T.stage === 1 ? "STEP 1 // MECHANISM CHECK" : "PRACTICE FLOSS & FLUORIDE");
    document.getElementById("th-chem").innerHTML = `Mineral: ${T.fluorPct >= 50 ? "Fluorapatite" : "Hydroxyapatite"} (pH<sub>crit</sub> = ${pHCrit.toFixed(2)})`;
    document.getElementById("th-bio").textContent = `Crevice Sugar: ${sugarLoad} · Biofilm: ${bioLoad}`;

    document.getElementById("led-ph").style.background = leaching ? "#ff4769" : "#2ee8a5";
    document.getElementById("led-bio").style.background = sugarLoad > 6 ? "#ff7058" : "#2ee8a5";
    document.getElementById("led-fl").style.background = T.fluorPct >= 50 ? "#2ee8a5" : "#ffaa33";

    document.getElementById("tl-ph").textContent = T.crevicePH.toFixed(2);
    document.getElementById("tl-ph").style.color = leaching ? "var(--danger)" : "var(--teal)";
    document.getElementById("tl-fl").textContent = `${Math.round(T.fluorPct)}%`;
    document.getElementById("tl-flux").textContent = leaching ? "LEACHING Ca²⁺!" : "STABLE";
    document.getElementById("tl-flux").style.color = leaching ? "var(--danger)" : "var(--teal)";
  }

  // ---------------------------------------------------------------------------
  // RENDER: HAND-CRAFTED 2D DUAL-MOLAR & INTERDENTAL CREVICE CUTAWAY
  // ---------------------------------------------------------------------------
  function drawMolar(cx, flip) {
    const damage = (100 - T.enamelHP) / 100;
    ctx.save();
    ctx.translate(cx, 0);
    if (flip) ctx.scale(-1, 1);

    // Outer Ceramic Enamel Crown (shifts slightly pearlescent cyan as Fluorapatite increases!)
    const fl = T.fluorPct / 100;
    const enG = ctx.createLinearGradient(-130, 95, 130, 340);
    enG.addColorStop(0, fl > 0.4 ? "#e6fcff" : "#fffcf2");
    enG.addColorStop(0.6, fl > 0.4 ? "#b8eef5" : "#efe6d0");
    enG.addColorStop(1, "#d8ccb2");

    ctx.fillStyle = enG;
    ctx.strokeStyle = fl > 0.4 ? "#38d6ff" : "#cbd5e1";
    ctx.lineWidth = fl > 0.4 ? 3.5 : 2.5;
    ctx.beginPath();
    ctx.moveTo(-115, 345);
    ctx.quadraticCurveTo(-138, 220, -116, 130);
    ctx.quadraticCurveTo(-95, 86, -40, 108);   // Left cusp
    ctx.quadraticCurveTo(0, 132, 42, 106);     // Occlusal fissure valley
    ctx.quadraticCurveTo(100, 86, 118, 135);   // Crevice-facing cusp
    ctx.quadraticCurveTo(132, 225, 112, 345);
    ctx.closePath();
    ctx.fill(); ctx.stroke();

    // Inner Golden Dentin Layer
    ctx.fillStyle = "#e3c58e";
    ctx.beginPath();
    ctx.moveTo(-88, 345);
    ctx.quadraticCurveTo(-102, 225, -84, 152);
    ctx.quadraticCurveTo(0, 134, 86, 154);
    ctx.quadraticCurveTo(100, 225, 86, 345);
    ctx.closePath();
    ctx.fill();

    // Inner Pink Pulp Chamber
    ctx.fillStyle = "#d95b7a";
    ctx.beginPath();
    ctx.moveTo(-42, 345);
    ctx.quadraticCurveTo(-48, 250, -34, 215);
    ctx.quadraticCurveTo(0, 198, 34, 215);
    ctx.quadraticCurveTo(48, 250, 42, 345);
    ctx.closePath();
    ctx.fill();

    // Visible Acid-Etched Crevice Cavity eating inward on the crevice-facing enamel wall!
    if (damage > 0.03) {
      const etchDepth = damage * 56;
      ctx.fillStyle = "#451a2b";
      ctx.beginPath();
      ctx.ellipse(118, 224, etchDepth, 32 + damage * 22, 0, Math.PI * 0.5, Math.PI * 1.5);
      ctx.fill();
    }
    ctx.restore();
  }

  function renderScene() {
    ctx.clearRect(0, 0, W, H);
    const pHCrit = getPHCrit();
    const leaching = T.crevicePH < pHCrit;

    // Warm oral-cavity background
    const bgG = ctx.createLinearGradient(0, 0, 0, H);
    bgG.addColorStop(0, "#1d1226");
    bgG.addColorStop(0.75, "#36182c");
    bgG.addColorStop(1, "#5c223c");
    ctx.fillStyle = bgG;
    ctx.fillRect(0, 0, W, H);

    // Acidic crevice glow in the narrow gap between molars!
    const gapGlow = ctx.createLinearGradient(GAP_X - 28, 110, GAP_X + 28, 330);
    gapGlow.addColorStop(0, leaching ? "rgba(255, 71, 105, 0.36)" : "rgba(56, 214, 255, 0.14)");
    gapGlow.addColorStop(1, leaching ? "rgba(255, 112, 88, 0.52)" : "rgba(46, 232, 165, 0.12)");
    ctx.fillStyle = gapGlow;
    ctx.fillRect(GAP_X - 30, 110, 60, 235);

    // Draw Left & Right Human Molars framing the Interdental Crevice!
    drawMolar(GAP_X - 138, false);
    drawMolar(GAP_X + 138, true);

    // Pink Gingiva (Gumline) along bottom
    const gumG = ctx.createLinearGradient(0, 322, 0, H);
    gumG.addColorStop(0, "#e67399");
    gumG.addColorStop(0.35, "#b8446c");
    gumG.addColorStop(1, "#6b1f3c");
    ctx.fillStyle = gumG;
    ctx.beginPath();
    ctx.moveTo(0, 342);
    ctx.quadraticCurveTo(GAP_X - 138, 362, GAP_X, 316); // Interdental papilla rising into gap!
    ctx.quadraticCurveTo(GAP_X + 138, 362, W, 342);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
    ctx.fill();

    // Anatomical cutaway labels
    ctx.font = "bold 10px SF Mono, monospace"; ctx.textAlign = "center";
    ctx.fillStyle = "#1e293b";
    ctx.fillText("CERAMIC ENAMEL", GAP_X - 138, 134);
    ctx.fillStyle = "#5c3b0e";
    ctx.fillText("DENTIN", GAP_X - 138, 182);
    ctx.fillStyle = "#ffe4ec";
    ctx.fillText("PULP", GAP_X - 138, 275);
    ctx.fillStyle = "#ffd166";
    ctx.fillText("INTERDENTAL CREVICE", GAP_X, 92);

    // Sticky Buckeye Chocolate & Candy bits
    T.sugars.forEach(s => {
      ctx.fillStyle = s.col;
      ctx.strokeStyle = "rgba(255,255,255,0.45)"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    });

    // Oral Bacteria (*S. mutans*) wiggling in the biofilm
    T.bacteria.forEach(b => {
      const wx = b.x + Math.sin(T.time * 4 + b.ph) * 2.2;
      const wy = b.y + Math.cos(T.time * 3.5 + b.ph) * 1.8;
      ctx.fillStyle = "#4ade80";
      ctx.strokeStyle = "#14532d"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(wx, wy, b.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    });

    // Red H+ lactic acid ions, white leached Ca2+ ions, cyan F- remineralizer ions
    T.acidBubbles.forEach(p => {
      ctx.fillStyle = `rgba(255,71,105,${Math.max(0, p.life).toFixed(2)})`;
      ctx.font = "bold 9.5px SF Mono, monospace";
      ctx.fillText("H⁺", p.x, p.y);
    });
    T.caIons.forEach(p => {
      ctx.fillStyle = `rgba(255,250,220,${Math.max(0, p.life).toFixed(2)})`;
      ctx.font = "bold 9.5px SF Mono, monospace";
      ctx.fillText("Ca²⁺", p.x, p.y);
    });
    T.fIons.forEach(p => {
      ctx.fillStyle = `rgba(56,214,255,${Math.max(0, p.life).toFixed(2)})`;
      ctx.font = "bold 10px SF Mono, monospace";
      ctx.fillText("F⁻", p.x, p.y);
    });

    // Interactive Glowing Dental Floss String when dragging or scrubbing!
    if (T.flossActive || T.flossEnergy > 0.05) {
      ctx.save();
      ctx.strokeStyle = "#ffffff";
      ctx.shadowColor = "#38d6ff";
      ctx.shadowBlur = 12;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(T.flossX - 95, T.flossY - 22);
      ctx.quadraticCurveTo(T.flossX, T.flossY + 10, T.flossX + 95, T.flossY - 22);
      ctx.stroke();
      ctx.restore();
    }

    // 500x ENAMEL CRYSTAL LATTICE INSET (right side: x=865..1245)
    const ix = 865, iy = 126, iw = 385, ih = 258;
    ctx.save();
    ctx.fillStyle = "rgba(8, 13, 30, 0.94)";
    ctx.strokeStyle = leaching ? "#ff4769" : (T.fluorPct >= 50 ? "#38d6ff" : "#ff99cc");
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.roundRect(ix, iy, iw, ih, 16); ctx.fill(); ctx.stroke();

    ctx.fillStyle = "#ffd166"; ctx.font = "bold 11px SF Mono, monospace"; ctx.textAlign = "left";
    ctx.fillText("500× ENAMEL CERAMIC LATTICE", ix + 14, iy + 22);

    // Draw hexagonal mineral crystal prisms (white = OH-, cyan = F-, missing/dark = leached pit!)
    const cols = 10, rows = 4;
    const missingCount = Math.floor(((100 - T.enamelHP) / 100) * cols * rows);
    const flCount = Math.floor((T.fluorPct / 100) * cols * rows);
    let idx = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const px = ix + 24 + c * 34 + (r % 2) * 14;
        const py = iy + 54 + r * 38;
        const etched = idx < missingCount;
        const fluor = !etched && ((c * 7 + r * 3) % (cols * rows)) < flCount;
        ctx.fillStyle = etched ? "rgba(255,71,105,0.22)" : (fluor ? "#38d6ff" : "#f5ebd6");
        ctx.strokeStyle = etched ? "#ff4769" : "#64748b";
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.roundRect(px, py, 24, 26, 6); ctx.fill(); ctx.stroke();
        ctx.fillStyle = etched ? "#ff9eb0" : "#0f172a";
        ctx.font = "bold 9px SF Mono, monospace"; ctx.textAlign = "center";
        ctx.fillText(etched ? "PIT" : (fluor ? "F⁻" : "OH⁻"), px + 12, py + 16);
        idx++;
      }
    }

    ctx.textAlign = "left";
    ctx.fillStyle = leaching ? "#ff9eb0" : "#6ef7c7";
    ctx.font = "bold 10.5px SF Mono, monospace";
    ctx.fillText(
      leaching ? `⚠ ACID LEACHING (pH ${T.crevicePH.toFixed(2)} < ${pHCrit.toFixed(2)})` : `✓ CRYSTAL STABLE (pH ${T.crevicePH.toFixed(2)} ≥ ${pHCrit.toFixed(2)})`,
      ix + 14, iy + ih - 32
    );
    ctx.fillStyle = "#b8cce8"; ctx.font = "bold 9.5px SF Mono, monospace";
    ctx.fillText("Insulating ceramic: NO electron flow — pure H⁺ leaching!", ix + 14, iy + ih - 14);
    ctx.restore();
  }

  function renderScope() {
    const sw = sCv.width, sh = sCv.height;
    sctx.clearRect(0, 0, sw, sh);
    sctx.fillStyle = "#041214"; sctx.fillRect(0, 0, sw, sh);
    const pad = { l: 42, r: 14, t: 18, b: 22 };
    const pw = sw - pad.l - pad.r, ph = sh - pad.t - pad.b;

    if (T.scope === "stephan") {
      const py = pH => pad.t + ((7.4 - pH) / (7.4 - 3.6)) * ph;
      const pHCrit = getPHCrit();

      // Danger acid dissolution zone below pH_crit!
      sctx.fillStyle = "rgba(255, 71, 105, 0.22)";
      sctx.fillRect(pad.l, py(pHCrit), pw, pad.t + ph - py(pHCrit));

      // Hydroxyapatite (5.5) and Fluorapatite (4.5) reference lines
      sctx.setLineDash([5, 4]);
      sctx.strokeStyle = "#ffd166"; sctx.lineWidth = 1.5;
      sctx.beginPath(); sctx.moveTo(pad.l, py(5.5)); sctx.lineTo(pad.l + pw, py(5.5)); sctx.stroke();
      sctx.strokeStyle = "#38d6ff";
      sctx.beginPath(); sctx.moveTo(pad.l, py(4.5)); sctx.lineTo(pad.l + pw, py(4.5)); sctx.stroke();
      sctx.setLineDash([]);

      // Live Stephan Curve trace!
      sctx.strokeStyle = T.crevicePH < pHCrit ? "#ff4769" : "#2ee8a5";
      sctx.lineWidth = 2.6;
      sctx.beginPath();
      T.phHistory.forEach((v, i) => {
        const x = pad.l + (i / (T.phHistory.length - 1)) * pw;
        const y = py(v);
        if (i === 0) sctx.moveTo(x, y); else sctx.lineTo(x, y);
      });
      sctx.stroke();

      // Axes & labels
      sctx.strokeStyle = "#52b89a"; sctx.lineWidth = 1.2;
      sctx.beginPath(); sctx.moveTo(pad.l, pad.t); sctx.lineTo(pad.l, pad.t + ph); sctx.lineTo(pad.l + pw, pad.t + ph); sctx.stroke();

      sctx.fillStyle = "#a8ebd6"; sctx.font = "bold 9px SF Mono, monospace"; sctx.textAlign = "right";
      [7.0, 6.0, 5.5, 4.5, 4.0].forEach(v => sctx.fillText(v.toFixed(1), pad.l - 5, py(v) + 3));
      sctx.textAlign = "right";
      sctx.fillStyle = "#ffd166"; sctx.fillText("Hydroxyapatite (5.5)", pad.l + pw - 4, py(5.5) - 4);
      sctx.fillStyle = "#38d6ff"; sctx.fillText("Fluorapatite (4.5)", pad.l + pw - 4, py(4.5) - 4);
      sctx.textAlign = "left"; sctx.fillStyle = "#ff99cc";
      sctx.fillText("LIVE STEPHAN CURVE: Crevice pH vs Time", pad.l + 4, pad.t - 5);
    } else {
      // Side-by-side Ceramic Enamel Leaching vs Metallic MIC comparison table!
      sctx.fillStyle = "#ffd166"; sctx.font = "bold 10px SF Mono, monospace"; sctx.textAlign = "left";
      sctx.fillText("CERAMIC DISSOLUTION (TEETH)   vs.   METALLIC MIC (STEEL)", 14, 18);
      const rows = [
        ["Conductivity:", "Insulator (No e⁻ flow)", "Conductor (Anode/Cathode e⁻)"],
        ["Driving Step:", "Biofilm lactic acid (H⁺)", "Anodic Fe → Fe²⁺ + 2e⁻"],
        ["Crevice Effect:", "Traps sugar & pools H⁺", "Traps Cl⁻ & O₂ depletion"],
        ["Protection:", "Floss + Fluoride (F⁻)", "Biocide + CP + Alloys"]
      ];
      rows.forEach((r, i) => {
        const y = 44 + i * 31;
        sctx.fillStyle = "#94a3b8"; sctx.font = "bold 9.5px SF Mono, monospace";
        sctx.fillText(r[0], 14, y);
        sctx.fillStyle = "#ff99cc"; sctx.fillText(r[1], 112, y);
        sctx.fillStyle = "#38d6ff"; sctx.fillText(r[2], 266, y);
      });
    }
  }

  function renderWave() {
    const ww = wCv.width, wh = wCv.height;
    wctx.clearRect(0, 0, ww, wh); wctx.fillStyle = "#080d1d"; wctx.fillRect(0, 0, ww, wh);
    const sp = CorrAudio.isSpeaking();
    for (let i = 0; i < 24; i++) {
      const a = sp ? (6 + Math.abs(Math.sin(T.time * 12 + i * 0.6)) * 18) : 2.5;
      wctx.fillStyle = sp ? "#ff99cc" : "#2ee8a5";
      wctx.fillRect(8 + i * 10.6, wh / 2 - a / 2, 6, a);
    }
  }

  let lastT = performance.now();
  function loop(now) {
    const rawDt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
    fx.update(rawDt);
    const dt = fx.scaleDt(rawDt);
    if (T.started && !window.__CORR_MODAL_OPEN__) update(dt);
    renderScene();
    fx.drawOverlay(ctx, W, H);
    renderScope();
    renderWave();
    requestAnimationFrame(loop);
  }
  renderWorkBay();
  requestAnimationFrame(loop);
})();
