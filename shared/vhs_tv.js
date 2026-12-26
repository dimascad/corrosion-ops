// =============================================================================
// CORROSION OPS // Real 1990s Classroom Rolling CRT TV + Manim VHS Experience!
// - Warm painterly 1990s classroom with drifting sunbeam dust motes
// - Real illustrated steel AV cart physically rolling across linoleum floor
//   on spinning caster wheels with suspension settle rock
// - Real animated VHS cassette sliding into the VCR slot + CRT static flicker
// - Plays REAL Manim-rendered MP4 videos (Anthony Qwen3-TTS narration!) right
//   inside the curved CRT glass, with smooth camera zoom-in & interactive lab!
// =============================================================================

window.CorrVHSTV = (function () {
  const isSubdir = /\/mission\d+[^/]*\//i.test(window.location.pathname);
  const BASE = isSubdir ? ".." : ".";

  let mounted = false;
  let open = false;
  let mode = "video";       // "video" (Real Manim MP4) | "lab" (Hands-on Interactive)
  let tape = "area";        // "area" | "hyst"
  let zoomed = false;
  let rafId = null;
  let dustMotes = [];
  let cartX = 120;          // vw offset (120 -> 0 rolling in!)
  let cartTargetX = 0;
  let cartVel = 0;
  let rollDelay = 0;
  let wheelAngle = 0;
  let staticTimer = 0;
  let animT = 0;

  // Interactive Lab state (when user flips from Manim VHS to Hands-On Lab)
  const L = {
    areaRatio: 10,
    hystMode: "pos",
    hystQuizGuess: null
  };

  const TAPES = {
    area: {
      code: "TAPE 01",
      label: "AREA RATIO & LOG SHIFT",
      sub: "log I = log i + log A",
      mp4: `${BASE}/assets/vhs_tape01_area_ratio.mp4`,
      color: "#ffaa33"
    },
    hyst: {
      code: "TAPE 02",
      label: "CPP HYSTERESIS (+ vs −)",
      sub: "E_pit vs E_rp Self-Healing",
      mp4: `${BASE}/assets/vhs_tape02_hysteresis.mp4`,
      color: "#38d6ff"
    }
  };

  for (let i = 0; i < 34; i++) {
    dustMotes.push({
      x: Math.random() * 100, y: Math.random() * 100,
      r: 1 + Math.random() * 2.2, vx: 0.4 + Math.random() * 0.7, vy: 0.2 + Math.random() * 0.4,
      a: 0.15 + Math.random() * 0.4
    });
  }

  function injectStyles() {
    if (document.getElementById("vhs-classroom-css")) return;
    const st = document.createElement("style");
    st.id = "vhs-classroom-css";
    st.textContent = `
      .vhs-stage {
        position: fixed; inset: 0; z-index: 9200;
        background: #120d08;
        opacity: 0; pointer-events: none;
        transition: opacity 0.32s ease;
        overflow: hidden;
        font-family: "Avenir Next", -apple-system, sans-serif;
      }
      .vhs-stage.show { opacity: 1; pointer-events: auto; }

      /* CAMERA LAYER (zooms smoothly into CRT screen when user clicks ZOOM!) */
      .vhs-camera {
        position: absolute; inset: 0;
        transform-origin: 50% 24%;
        transition: transform 0.65s cubic-bezier(0.22, 1, 0.36, 1);
      }
      .vhs-camera.zoomed {
        transform: scale(2.15) translateY(5.5%);
      }

      /* WARM PAINTERLY 1990s CLASSROOM BACKDROP */
      .classroom-bg {
        position: absolute; inset: 0;
        width: 100%; height: 100%; object-fit: cover;
        filter: saturate(1.06) contrast(1.02);
      }
      #dust-cv {
        position: absolute; inset: 0; width: 100%; height: 100%;
        pointer-events: none; z-index: 2;
      }

      /* ROLLING 90s AV CART CONTAINER */
      .rolling-cart {
        position: absolute;
        bottom: 9.8%; left: 50%;
        height: min(76vh, 665px);
        aspect-ratio: 532 / 864;
        z-index: 5;
        will-change: transform;
        transform-origin: 50% 96%;
      }
      .cart-floor-shadow {
        position: absolute;
        bottom: -2.2%; left: 4%; width: 92%; height: 5.5%;
        background: radial-gradient(ellipse at 50% 50%, rgba(28, 18, 8, 0.62) 0%, rgba(28, 18, 8, 0) 74%);
        z-index: 0; pointer-events: none;
      }

      /* REAL VIDEO & INTERACTIVE LAB SITTING EXACTLY BEHIND TRANSPARENT CRT GLASS HOLE! */
      /* Measured pixel-exact cutout: left=21.24% top=3.36% width=57.52% height=27.08% */
      .crt-window {
        position: absolute;
        left: 20.6%; top: 3.0%; width: 58.8%; height: 27.8%;
        background: #060b14;
        border-radius: 9% / 14%;
        overflow: hidden;
        z-index: 2;
      }
      #vhs-video {
        width: 100%; height: 100%; object-fit: contain; display: block;
        background: #070d19;
      }
      #vhs-lab-cv {
        position: absolute; inset: 0; width: 100%; height: 100%;
        display: none; background: #070d19;
      }
      #vhs-static-cv {
        position: absolute; inset: 0; width: 100%; height: 100%;
        pointer-events: none; z-index: 4; opacity: 0; transition: opacity 0.15s;
      }
      .crt-glass-fx {
        position: absolute; inset: 0; pointer-events: none; z-index: 5;
        background:
          radial-gradient(ellipse at 28% 22%, rgba(255,255,255,0.14), transparent 52%),
          repeating-linear-gradient(0deg, rgba(0,0,0,0.11) 0px, rgba(0,0,0,0.11) 1px, transparent 1px, transparent 3px);
        box-shadow: inset 0 0 18px rgba(0,0,0,0.75);
      }
      .crt-osd {
        position: absolute; top: 6%; left: 6%; z-index: 6;
        font-family: "SF Mono", "Courier New", monospace;
        font-size: clamp(8px, 1.15vh, 12px); font-weight: 900;
        color: #4ade80; text-shadow: 0 0 6px rgba(74,222,128,0.85);
        pointer-events: none;
      }

      /* TRANSPARENT PAINTED AV CART OVERLAY (BEZEL + SHELVES + VCR + TAPES + WHEELS!) */
      .cart-art {
        position: relative; width: 100%; height: 100%;
        display: block; z-index: 6; pointer-events: none;
        filter: drop-shadow(0 14px 22px rgba(20, 12, 5, 0.42));
      }

      /* ANIMATED SPINNING WHEEL SPOKE HUBS OVER CASTER WHEELS */
      .wheel-hub {
        position: absolute; bottom: 1.5%; width: 7.4%; aspect-ratio: 1;
        border-radius: 50%; z-index: 7; pointer-events: none;
        border: 2.5px dashed rgba(226, 232, 240, 0.72);
        box-shadow: inset 0 0 0 2px rgba(15, 23, 42, 0.55);
      }
      .wheel-hub::after {
        content: ""; position: absolute; left: 50%; top: 14%; bottom: 14%;
        width: 2px; margin-left: -1px; background: rgba(226, 232, 240, 0.7);
      }
      .wheel-hub.left  { left: 6.4%; }
      .wheel-hub.right { right: 6.4%; }

      /* REAL ANIMATED VHS CASSETTE INSERTION INTO VCR SLOT! */
      .vhs-cassette {
        position: absolute;
        left: 33%; top: 72%; width: 34%; height: 7.2%;
        background: linear-gradient(180deg, #27272a 0%, #09090b 100%);
        border: 2px solid #52525b; border-radius: 5px;
        z-index: 9; pointer-events: none; opacity: 0;
        display: flex; align-items: center; justify-content: center; gap: 8px;
        box-shadow: 0 10px 24px rgba(0,0,0,0.7);
      }
      .vhs-cassette-label {
        background: #fef3c7; color: #18181b;
        font-family: "SF Mono", monospace; font-size: 9px; font-weight: 900;
        padding: 2px 8px; border-radius: 2px; border-left: 5px solid #ee7733;
      }
      @keyframes vhsInsertAnim {
        0%   { opacity: 0; transform: translate(55%, 80%) scale(1.16) rotate(7deg); }
        24%  { opacity: 1; transform: translate(0, 10%) scale(1.08) rotate(0deg); }
        62%  { opacity: 1; transform: translate(0, -238%) scale(0.90); }
        90%  { opacity: 0.95; transform: translate(0, -252%) scale(0.70, 0.42); }
        100% { opacity: 0; transform: translate(0, -256%) scale(0.50, 0.14); }
      }
      .vhs-cassette.inserting {
        animation: vhsInsertAnim 1.05s cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }

      /* FLOATING NOSTALGIC CLASSROOM REMOTE / CONTROL DECK (STAYS UNZOOMED!) */
      .vhs-hud-top {
        position: fixed; top: 14px; left: 16px; right: 16px; z-index: 20;
        display: flex; justify-content: space-between; align-items: center; gap: 10px;
        pointer-events: none;
      }
      .vhs-hud-top > * { pointer-events: auto; }
      .vhs-badge {
        background: rgba(18, 22, 34, 0.88);
        border: 2px solid #ffaa33; border-left: 7px solid #ee7733;
        border-radius: 14px; padding: 8px 14px; color: #fff;
        backdrop-filter: blur(8px); box-shadow: 0 10px 26px rgba(0,0,0,0.5);
      }
      .vhs-badge strong { display: block; font-size: 13.5px; color: #ffd166; letter-spacing: 0.04em; }
      .vhs-badge span { font-family: "SF Mono", monospace; font-size: 10px; color: #cbd5e1; }

      .vhs-dock {
        position: fixed; bottom: 10px; left: 50%; transform: translateX(-50%);
        z-index: 20;
        background: rgba(14, 20, 38, 0.92);
        border: 2px solid rgba(255, 170, 51, 0.72);
        border-radius: 18px; padding: 8px 14px;
        display: flex; flex-direction: column; gap: 7px;
        width: min(890px, 95vw);
        backdrop-filter: blur(10px);
        box-shadow: 0 18px 46px rgba(0,0,0,0.72);
      }
      .vhs-dock-row {
        display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
      }
      .v-btn {
        border: 1.5px solid rgba(148,163,184,0.45);
        background: linear-gradient(180deg, #273558, #17213a);
        color: #f1f5f9; border-radius: 99px;
        padding: 6px 13px; font-family: "SF Mono", monospace;
        font-size: 10.5px; font-weight: 900; cursor: pointer; transition: all 0.14s;
      }
      .v-btn:hover { border-color: #38d6ff; transform: translateY(-1px); }
      .v-btn.active {
        background: linear-gradient(135deg, #ffd166, #ee7733);
        border-color: #fff0c2; color: #160902;
        box-shadow: 0 0 14px rgba(255,170,51,0.5);
      }
      .v-btn.cyan {
        background: linear-gradient(135deg, #7be6ff, #0099ee);
        border-color: #c2f4ff; color: #031524;
      }
      .v-btn.teal {
        background: linear-gradient(135deg, #6ef7c7, #0f9e6e);
        border-color: #b5ffe4; color: #032217;
      }
      .v-btn.red {
        background: linear-gradient(135deg, #ff7058, #b91c1c);
        border-color: #fecaca; color: #fff;
      }
      .vhs-lab-bar {
        display: none; align-items: center; justify-content: space-between; gap: 12px;
        padding-top: 6px; border-top: 1px solid rgba(148,163,184,0.28);
        font-family: "SF Mono", monospace; font-size: 10.5px; color: #e2e8f0;
      }
      .vhs-lab-bar.show { display: flex; }
    `;
    document.head.appendChild(st);
  }

  function mount() {
    if (mounted) return;
    mounted = true;
    injectStyles();
    const el = document.createElement("div");
    el.id = "vhs-stage";
    el.className = "vhs-stage";
    el.innerHTML = `
      <div class="vhs-camera" id="vhs-camera">
        <img class="classroom-bg" src="${BASE}/assets/classroom_90s_bg.jpg" alt="1990s Sunlit Classroom" />
        <canvas id="dust-cv" width="1280" height="720"></canvas>

        <!-- REAL ROLLING 90s AV CART -->
        <div class="rolling-cart" id="rolling-cart">
          <div class="cart-floor-shadow"></div>

          <!-- REAL MANIM MP4 + INTERACTIVE LAB RIGHT BEHIND CURVED CRT GLASS -->
          <div class="crt-window">
            <video id="vhs-video" playsinline controls></video>
            <canvas id="vhs-lab-cv" width="760" height="440"></canvas>
            <canvas id="vhs-static-cv" width="320" height="180"></canvas>
            <div class="crt-osd" id="crt-osd">▶ PLAY  SP  TAPE 01</div>
            <div class="crt-glass-fx"></div>
          </div>

          <!-- TRANSPARENT PAINTERLY CRT + AV CART + VCR + VHS STACK + WHEELS -->
          <img class="cart-art" src="${BASE}/assets/av_cart_crt.png" alt="1990s Rolling AV Cart and CRT TV" />

          <!-- SPINNING CASTER WHEEL HUBS -->
          <div class="wheel-hub left" id="wh-left"></div>
          <div class="wheel-hub right" id="wh-right"></div>

          <!-- ANIMATED VHS CASSETTE THAT SLIDES INTO THE VCR SLOT -->
          <div class="vhs-cassette" id="vhs-cassette">
            <span class="vhs-cassette-label" id="vhs-cass-lbl">MSE 5951 · TAPE 01</span>
          </div>
        </div>
      </div>

      <!-- FLOATING TOP BAR -->
      <div class="vhs-hud-top">
        <div class="vhs-badge">
          <strong>📺 LOCKE LAB 1998 AV CART — REAL MANIM VHS + INTERACTIVE TV</strong>
          <span id="vhs-now-playing">Loaded: TAPE 01 — Why Area Ratio Shifts Evans Curves (log I = log i + log A)</span>
        </div>
        <div style="display:flex;gap:8px;">
          <button class="v-btn cyan" id="btn-vhs-zoom" onclick="CorrVHSTV.toggleZoom()">⤢ ZOOM INTO TV SCREEN</button>
          <button class="v-btn red" onclick="CorrVHSTV.close()">⏏ ROLL CART OUT</button>
        </div>
      </div>

      <!-- FLOATING BOTTOM VHS REMOTE & INTERACTIVE LEARNING BAR -->
      <div class="vhs-dock">
        <div class="vhs-dock-row">
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="v-btn active" id="vt-area" onclick="CorrVHSTV.insertTape('area')">📼 TAPE 1: AREA RATIO (log I = log i + log A)</button>
            <button class="v-btn" id="vt-hyst" onclick="CorrVHSTV.insertTape('hyst')">📼 TAPE 2: CPP HYSTERESIS (+ vs −)</button>
          </div>
          <div style="display:flex;gap:6px;">
            <button class="v-btn teal" id="vm-video" onclick="CorrVHSTV.setMode('video')">▶ MANIM VIDEO</button>
            <button class="v-btn" id="vm-lab" onclick="CorrVHSTV.setMode('lab')">🧪 TRY IT LIVE</button>
          </div>
        </div>
        <div class="vhs-lab-bar" id="vhs-lab-bar"></div>
      </div>
    `;
    document.body.appendChild(el);
  }

  function renderLabControls() {
    const bar = document.getElementById("vhs-lab-bar");
    if (!bar) return;
    bar.classList.toggle("show", mode === "lab");
    if (mode !== "lab") return;

    if (tape === "area") {
      bar.innerHTML = `
        <div style="flex:1;">
          <span>Drag Cathode/Anode Area Ratio (<b>A_c / A_a</b>): <strong style="color:#ffd166;">${L.areaRatio}:1 (+${Math.log10(L.areaRatio).toFixed(2)} decades!)</strong></span>
          <input type="range" min="1" max="100" step="1" value="${L.areaRatio}" style="width:100%;accent-color:#ffaa33;"
                 oninput="CorrVHSTV._labSet('areaRatio', +this.value)" />
        </div>
        <div style="max-width:255px;color:#7be6ff;font-size:10px;">
          log(I_c) = log(i_c) + log(${L.areaRatio}) → curve slides right by <b>+${Math.log10(L.areaRatio).toFixed(2)}</b> decades!
        </div>
      `;
    } else {
      bar.innerHTML = `
        <div style="display:flex;gap:7px;align-items:center;flex-wrap:wrap;">
          <span>Test Loop:</span>
          <button class="v-btn ${L.hystMode==='pos'?'active':''}" onclick="CorrVHSTV._labSet('hystMode','pos')">304L (Positive — Pits Grow!)</button>
          <button class="v-btn ${L.hystMode==='neg'?'active':''}" onclick="CorrVHSTV._labSet('hystMode','neg')">Alloy 625 (Negative — Self-Heals!)</button>
          <span style="color:#6ef7c7;font-size:10px;">${L.hystMode==='pos' ? 'Reverse scan RIGHT of forward → E_rp < E_corr!' : 'Reverse scan LEFT of forward → E_rp >> E_corr!'}</span>
        </div>
      `;
    }
  }

  function triggerTapeInsertAnimation(tapeId) {
    const cass = document.getElementById("vhs-cassette");
    const lbl = document.getElementById("vhs-cass-lbl");
    const info = TAPES[tapeId] || TAPES.area;
    if (lbl) lbl.textContent = `MSE 5951 · ${info.code}`;
    if (cass) {
      cass.classList.remove("inserting");
      void cass.offsetWidth; // restart CSS keyframe!
      cass.classList.add("inserting");
    }
    if (window.CorrAudio) CorrAudio.sfxInstall();

    // Brief authentic CRT snow static right as VHS clicks in!
    setTimeout(() => {
      staticTimer = 0.55;
      if (window.CorrAudio) CorrAudio.sfxScan();
      const vid = document.getElementById("vhs-video");
      if (vid) {
        vid.src = info.mp4;
        vid.currentTime = 0;
        if (mode === "video") vid.play().catch(() => {});
      }
      const osd = document.getElementById("crt-osd");
      if (osd) osd.textContent = `▶ PLAY  SP  ${info.code}`;
      const np = document.getElementById("vhs-now-playing");
      if (np) np.textContent = `Loaded: ${info.code} — ${info.label} (${info.sub})`;
    }, 680);
  }

  function drawInteractiveLab() {
    const cv = document.getElementById("vhs-lab-cv");
    if (!cv || mode !== "lab") return;
    const ctx = cv.getContext("2d");
    const W = cv.width, H = cv.height;
    ctx.fillStyle = "#070d19"; ctx.fillRect(0, 0, W, H);

    // Subtle grid
    ctx.strokeStyle = "rgba(56,214,255,0.08)";
    for (let x = 0; x < W; x += 38) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 38) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    if (tape === "area") {
      const shift = Math.log10(Math.max(1, L.areaRatio));
      ctx.fillStyle = "#ffd166"; ctx.font = "bold 20px Avenir Next, sans-serif"; ctx.textAlign = "left";
      ctx.fillText(`INTERACTIVE LAB: A_c / A_a = ${L.areaRatio}:1  (Δ log I = +${shift.toFixed(2)} dec)`, 24, 44);

      // Growing physical plates on left
      ctx.fillStyle = "#ee7733"; ctx.fillRect(34, 150, 44, 145);
      const cw = 44 + shift * 105;
      ctx.fillStyle = "#0077bb"; ctx.fillRect(104, 150, cw, 145);
      ctx.fillStyle = "#fff"; ctx.font = "bold 13px SF Mono, monospace"; ctx.textAlign = "center";
      ctx.fillText("Fe (1)", 56, 138);
      ctx.fillText(`Bronze (${L.areaRatio}×)`, 104 + cw / 2, 138);

      ctx.textAlign = "left"; ctx.fillStyle = "#2ee8a5"; ctx.font = "bold 16px SF Mono, monospace";
      ctx.fillText(`log(I_c) = log(i_c) + ${shift.toFixed(2)}`, 28, 345);
      ctx.fillStyle = "#ff7058";
      ctx.fillText(`Bolt Rate Boost: ~${Math.pow(10, shift * 0.57).toFixed(1)}×`, 28, 378);

      // Right live Evans plot (exact same equations as Manim Tape 01!)
      const gx = 395, gy = 78, gw = 335, gh = 285;
      ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx, gy + gh); ctx.lineTo(gx + gw, gy + gh); ctx.stroke();
      const ix = d => gx + ((d + 6) / 5) * gw;
      const ey = e => gy + ((0.4 - e) / 1.2) * gh;
      const anodicFn = x => -0.60 + 0.14 * (x + 5.5);
      const cathodicFn = (x, s) => -0.10 - 0.16 * ((x - s) + 5.5);

      ctx.fillStyle = "#cbd5e1"; ctx.font = "bold 12px SF Mono, monospace";
      ctx.textAlign = "right"; ctx.fillText("E (V)", gx - 6, gy + 10);
      ctx.textAlign = "center"; ctx.fillText("log₁₀(I [A])", gx + gw / 2, gy + gh + 26);

      // Anodic Fe line
      ctx.strokeStyle = "#ee7733"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(ix(-5.7), ey(anodicFn(-5.7))); ctx.lineTo(ix(-1.2), ey(anodicFn(-1.2))); ctx.stroke();

      // Original 1:1 cathodic (dashed)
      ctx.strokeStyle = "rgba(56,214,255,0.4)"; ctx.setLineDash([6, 6]); ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(ix(-5.7), ey(cathodicFn(-5.7, 0))); ctx.lineTo(ix(-2.7), ey(cathodicFn(-2.7, 0))); ctx.stroke();
      ctx.setLineDash([]);

      // Shifted live cathodic line!
      const xLo = Math.max(-5.7, -5.7 + shift), xHi = Math.min(-1.15, -2.7 + shift);
      ctx.strokeStyle = "#38d6ff"; ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(ix(xLo), ey(cathodicFn(xLo, shift)));
      ctx.lineTo(ix(xHi), ey(cathodicFn(xHi, shift)));
      ctx.stroke();

      // Exact intersection dot!
      const xc = -5.5 + (0.50 + 0.16 * shift) / 0.30;
      const yc = anodicFn(xc);
      ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(ix(xc), ey(yc), 9, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.fillStyle = "#ffd166"; ctx.font = "bold 13px SF Mono, monospace"; ctx.textAlign = "center";
      ctx.fillText(`E_couple = ${yc >= 0 ? "+" : ""}${yc.toFixed(2)}V`, ix(xc), ey(yc) + 24);
    } else {
      const pos = L.hystMode === "pos";
      ctx.fillStyle = pos ? "#ff4769" : "#2ee8a5";
      ctx.font = "bold 22px Avenir Next, sans-serif"; ctx.textAlign = "left";
      ctx.fillText(pos ? "POSITIVE HYSTERESIS: PITS KEEP GROWING!" : "NEGATIVE HYSTERESIS: SELF-HEALING PASSIVE FILM!", 26, 46);

      const gx = 78, gy = 78, gw = 615, gh = 290;
      ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx, gy + gh); ctx.lineTo(gx + gw, gy + gh); ctx.stroke();

      ctx.fillStyle = "#cbd5e1"; ctx.font = "bold 13px SF Mono, monospace";
      ctx.textAlign = "right"; ctx.fillText("E (V)", gx - 8, gy + 12);
      ctx.textAlign = "center"; ctx.fillText("log₁₀(i [A/cm²])", gx + gw / 2, gy + gh + 28);

      // E_corr line
      ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2.2; ctx.setLineDash([6, 5]);
      ctx.beginPath(); ctx.moveTo(gx, gy + 195); ctx.lineTo(gx + gw, gy + 195); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#ffd166"; ctx.font = "bold 15px SF Mono, monospace"; ctx.textAlign = "left";
      ctx.fillText("E_corr", gx + gw - 74, gy + 186);

      // Forward curve
      ctx.strokeStyle = "#38d6ff"; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(gx + 130, gy + 195); ctx.lineTo(gx + 130, gy + 110); ctx.lineTo(gx + 465, gy + 45); ctx.stroke();

      // Reverse loop
      ctx.strokeStyle = pos ? "#ff4769" : "#2ee8a5"; ctx.lineWidth = 5; ctx.setLineDash([10, 7]);
      ctx.beginPath();
      if (pos) { ctx.moveTo(gx + 465, gy + 45); ctx.quadraticCurveTo(gx + 430, gy + 220, gx + 130, gy + 245); }
      else     { ctx.moveTo(gx + 465, gy + 45); ctx.quadraticCurveTo(gx + 220, gy + 66, gx + 130, gy + 126); }
      ctx.stroke(); ctx.setLineDash([]);

      // E_pit dot & label
      ctx.fillStyle = "#ee7733"; ctx.beginPath(); ctx.arc(gx + 130, gy + 110, 8, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ee7733"; ctx.font = "bold 15px SF Mono, monospace"; ctx.textAlign = "right";
      ctx.fillText("E_pit", gx + 116, gy + 106);

      // E_rp dot & label
      const erpY = pos ? gy + 245 : gy + 126;
      ctx.fillStyle = pos ? "#ff4769" : "#2ee8a5";
      ctx.beginPath(); ctx.arc(gx + 130, erpY, 9, 0, Math.PI * 2); ctx.fill();
      ctx.textAlign = "left";
      ctx.fillText(pos ? "E_rp < E_corr (PITS GROW!)" : "E_rp >> E_corr (SELF-HEALS!)", gx + 148, erpY + 5);
    }
  }

  function loop() {
    if (!open) return;
    animT += 0.016;

    // 1. REAL WEIGHTED SPRING-PHYSICS ROLLING CART ON SPINNING WHEELS!
    if (rollDelay > 0) {
      rollDelay -= 0.016;
    } else {
      const force = (cartTargetX - cartX) * 0.032;
      cartVel = cartVel * 0.80 + force;
      cartX += cartVel;
      wheelAngle += cartVel * 18.0; // visible spinning caster wheels proportional to floor travel!
    }
    const rockDeg = Math.max(-3.0, Math.min(3.0, -cartVel * 0.55));

    const cartEl = document.getElementById("rolling-cart");
    if (cartEl) {
      cartEl.style.transform = `translateX(calc(-50% + ${cartX.toFixed(2)}vw)) rotate(${rockDeg.toFixed(2)}deg)`;
    }
    const wl = document.getElementById("wh-left"), wr = document.getElementById("wh-right");
    if (wl) wl.style.transform = `rotate(${wheelAngle.toFixed(1)}deg)`;
    if (wr) wr.style.transform = `rotate(${wheelAngle.toFixed(1)}deg)`;

    // 2. Floating golden classroom dust motes in afternoon sunbeams!
    const dcv = document.getElementById("dust-cv");
    if (dcv) {
      const dctx = dcv.getContext("2d");
      dctx.clearRect(0, 0, dcv.width, dcv.height);
      dustMotes.forEach(m => {
        m.x = (m.x + m.vx * 0.06) % 100;
        m.y = (m.y + m.vy * 0.04) % 100;
        dctx.fillStyle = `rgba(255, 240, 195, ${m.a})`;
        dctx.beginPath();
        dctx.arc(m.x / 100 * dcv.width, m.y / 100 * dcv.height, m.r, 0, Math.PI * 2);
        dctx.fill();
      });
    }

    // 3. CRT Snow Static flicker on VHS tape insert!
    const scv = document.getElementById("vhs-static-cv");
    if (scv) {
      if (staticTimer > 0) {
        staticTimer -= 0.016;
        scv.style.opacity = Math.min(1, staticTimer * 2.2).toFixed(2);
        const sctx = scv.getContext("2d");
        const img = sctx.createImageData(scv.width, scv.height);
        for (let i = 0; i < img.data.length; i += 4) {
          const v = Math.random() * 255;
          img.data[i] = v; img.data[i + 1] = v; img.data[i + 2] = v; img.data[i + 3] = 235;
        }
        sctx.putImageData(img, 0, 0);
      } else {
        scv.style.opacity = "0";
      }
    }

    drawInteractiveLab();
    rafId = requestAnimationFrame(loop);
  }

  function openTV(initialTape = "area") {
    mount();
    tape = TAPES[initialTape] ? initialTape : "area";
    mode = "video";
    zoomed = false;
    open = true;

    // Start cart off-screen RIGHT; let empty sunlit classroom appear for 0.28s, THEN roll in on spinning wheels!
    cartX = 88;
    cartTargetX = 0;
    cartVel = 0;
    rollDelay = 0.28;

    document.getElementById("vhs-camera").classList.remove("zoomed");
    document.getElementById("btn-vhs-zoom").textContent = "⤢ ZOOM INTO TV SCREEN";
    document.getElementById("vhs-stage").classList.add("show");
    if (window.CorrAudio) CorrAudio.stopVoice();

    updateModeUI();
    updateTapeButtons();
    // Wait until cart finishes rolling in & settles (~1.45s), then slide VHS cassette into VCR & play real Manim MP4!
    setTimeout(() => { if (open) triggerTapeInsertAnimation(tape); }, 1450);

    if (rafId) cancelAnimationFrame(rafId);
    loop();
  }

  function updateTapeButtons() {
    ["area", "hyst"].forEach(k => {
      const b = document.getElementById("vt-" + k);
      if (b) b.classList.toggle("active", k === tape);
    });
  }

  function updateModeUI() {
    const vid = document.getElementById("vhs-video");
    const lab = document.getElementById("vhs-lab-cv");
    const osd = document.getElementById("crt-osd");
    if (vid && lab) {
      vid.style.display = mode === "video" ? "block" : "none";
      lab.style.display = mode === "lab" ? "block" : "none";
      if (mode === "lab") vid.pause();
      else vid.play().catch(() => {});
    }
    if (osd) osd.textContent = mode === "video" ? `▶ PLAY  SP  ${TAPES[tape].code}` : `🧪 LIVE LAB  ${TAPES[tape].code}`;
    document.getElementById("vm-video").className = `v-btn ${mode === "video" ? "teal" : ""}`;
    document.getElementById("vm-lab").className = `v-btn ${mode === "lab" ? "active" : ""}`;
    renderLabControls();
  }

  function close() {
    const vid = document.getElementById("vhs-video");
    if (vid) vid.pause();
    zoomed = false;
    document.getElementById("vhs-camera").classList.remove("zoomed");
    // Physically ROLL the AV cart back off-screen!
    rollDelay = 0;
    cartTargetX = 115;
    if (window.CorrAudio) CorrAudio.sfxClosePanel();
    setTimeout(() => {
      open = false;
      if (rafId) cancelAnimationFrame(rafId);
      const st = document.getElementById("vhs-stage");
      if (st) st.classList.remove("show");
    }, 620);
  }

  // Deep-link support (?vhs=area or ?vhs=hyst) so Prof. Locke can share a VHS lesson directly!
  window.addEventListener("DOMContentLoaded", () => {
    const q = new URLSearchParams(window.location.search).get("vhs");
    if (q && TAPES[q]) setTimeout(() => openTV(q), 120);
  });

  return {
    open: openTV,
    close,
    insertTape(t) {
      tape = TAPES[t] ? t : "area";
      updateTapeButtons();
      renderLabControls();
      triggerTapeInsertAnimation(tape);
    },
    setMode(m) {
      mode = m;
      if (window.CorrAudio) CorrAudio.sfxView();
      updateModeUI();
    },
    toggleZoom() {
      zoomed = !zoomed;
      document.getElementById("vhs-camera").classList.toggle("zoomed", zoomed);
      document.getElementById("btn-vhs-zoom").textContent = zoomed ? "⤡ FULL CLASSROOM VIEW" : "⤢ ZOOM INTO TV SCREEN";
      if (window.CorrAudio) CorrAudio.sfxView();
    },
    _labSet(k, v) {
      L[k] = v;
      renderLabControls();
    }
  };
})();
