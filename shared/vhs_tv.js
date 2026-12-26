// =============================================================================
// CORROSION OPS // Late-90s Classroom Rolling CRT TV + VHS Explainer Cart!
// Rolls into frame on squeaky wheels, inserts VHS cassette, and runs live
// interactive Manim-style electrochemistry explainers:
//   Tape 1: Area Ratio & Log Properties (log I = log i + log A)
//   Tape 2: Positive vs. Negative CPP Hysteresis (E_pit vs. E_rp)
//   Tape 3: Mixed-Potential Theory & Log-Shift Laws
// =============================================================================

window.CorrVHSTV = (function () {
  let mounted = false;
  let open = false;
  let tape = "area"; // "area" | "hyst" | "mixed"
  let animT = 0;
  let rafId = null;

  // Interactive Tape State
  const T = {
    areaRatio: 10,     // 1 to 100 (Cathode Area / Anode Area!)
    hystMode: "pos",   // "pos" (Positive / Danger) | "neg" (Negative / Safe)
    hystSweep: 0,
    o2Level: 1.0,      // 0.1 to 2.0 (shifts vertical i_L!)
    clMult: 1.0        // 0.2 to 5.0 (shifts E_pit linearly with log[Cl-]!)
  };

  function injectStyles() {
    if (document.getElementById("vhs-tv-css")) return;
    const st = document.createElement("style");
    st.id = "vhs-tv-css";
    st.textContent = `
      .vhs-backdrop {
        position: fixed; inset: 0; background: rgba(4, 8, 22, 0.78);
        backdrop-filter: blur(6px); z-index: 9000;
        display: flex; align-items: center; justify-content: center;
        opacity: 0; pointer-events: none; transition: opacity 0.28s ease;
      }
      .vhs-backdrop.show { opacity: 1; pointer-events: auto; }

      /* 1998 ROLLING CLASSROOM AV CART */
      .av-cart {
        width: min(860px, 94vw);
        transform: translateX(115vw) rotate(2deg);
        transition: transform 0.62s cubic-bezier(0.22, 1.15, 0.36, 1);
        display: flex; flex-direction: column; align-items: center;
      }
      .vhs-backdrop.show .av-cart { transform: translateX(0) rotate(0deg); }

      /* CHUNKY 90s GRAY CRT TELEVISION CHASSIS */
      .crt-shell {
        width: 100%;
        background: linear-gradient(175deg, #4b5563 0%, #2d3440 48%, #1e232c 100%);
        border: 3px solid #6b7280;
        border-radius: 26px 26px 14px 14px;
        padding: 18px 20px 14px;
        box-shadow: 0 30px 70px rgba(0,0,0,0.85), inset 0 2px 0 rgba(255,255,255,0.22);
        position: relative;
      }
      .crt-bezel {
        background: #0c1017;
        border: 5px solid #181c24;
        border-radius: 20px;
        padding: 10px;
        box-shadow: inset 0 0 28px rgba(0,0,0,0.95);
        position: relative;
        overflow: hidden;
      }
      .crt-scanlines {
        position: absolute; inset: 0; pointer-events: none;
        background: repeating-linear-gradient(
          0deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 1px,
          transparent 1px, transparent 3px
        );
        z-index: 4;
      }
      .vhs-osd {
        position: absolute; top: 16px; left: 22px; z-index: 5;
        font-family: "SF Mono", "Courier New", monospace;
        font-size: 13px; font-weight: 900; color: #4ade80;
        text-shadow: 0 0 8px rgba(74,222,128,0.8);
        pointer-events: none;
      }
      #vhs-cv {
        width: 100%; height: 390px; display: block;
        border-radius: 12px; background: #070d19;
      }

      /* TV BRAND & POWER STRIP */
      .crt-chin {
        display: flex; justify-content: space-between; align-items: center;
        margin-top: 10px; padding: 0 6px;
        font-family: "SF Mono", monospace; font-size: 11px; color: #d1d5db;
      }
      .crt-brand {
        font-weight: 900; letter-spacing: 0.16em; color: #f3f4f6;
        background: #1f2937; padding: 3px 10px; border-radius: 4px;
        border: 1px solid #4b5563;
      }
      .crt-led {
        display: inline-block; width: 9px; height: 9px; border-radius: 50%;
        background: #22c55e; box-shadow: 0 0 10px #22c55e; margin-right: 6px;
      }

      /* VCR DECK & ROLLING CART SHELF */
      .vcr-shelf {
        width: 96%;
        background: linear-gradient(180deg, #1f242d 0%, #11141a 100%);
        border: 2.5px solid #4b5563; border-top: 4px solid #090b0f;
        border-radius: 0 0 14px 14px;
        padding: 12px 16px;
        display: flex; flex-direction: column; gap: 10px;
        box-shadow: 0 18px 36px rgba(0,0,0,0.75);
      }
      .vcr-row {
        display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap;
      }
      .vhs-slot {
        background: #06080c; border: 2px solid #374151; border-radius: 6px;
        padding: 5px 12px; font-family: "SF Mono", monospace; font-size: 10.5px;
        color: #fbbf24; font-weight: 900; display: flex; align-items: center; gap: 8px;
      }
      .tape-btns { display: flex; gap: 6px; flex-wrap: wrap; }
      .tape-btn {
        background: linear-gradient(180deg, #334155, #1e293b);
        border: 1.5px solid #64748b; color: #f1f5f9;
        border-radius: 8px; padding: 6px 11px;
        font-family: "SF Mono", monospace; font-size: 10.5px; font-weight: 900;
        cursor: pointer; transition: all 0.14s;
      }
      .tape-btn.active {
        background: linear-gradient(135deg, #ffaa33, #ee7733);
        border-color: #ffe8a3; color: #160a02;
        box-shadow: 0 0 14px rgba(255,170,51,0.5);
      }
      .vhs-controls {
        display: flex; align-items: center; justify-content: space-between; gap: 14px;
        background: rgba(8, 13, 28, 0.72); border: 1px solid rgba(148,163,184,0.28);
        border-radius: 10px; padding: 8px 12px;
        font-family: "SF Mono", monospace; font-size: 11px; color: #e2e8f0;
      }
      .cart-wheels {
        width: 84%; display: flex; justify-content: space-between; padding: 0 28px;
      }
      .wheel {
        width: 28px; height: 14px; background: #111827;
        border: 2px solid #6b7280; border-top: none; border-radius: 0 0 14px 14px;
      }
    `;
    document.head.appendChild(st);
  }

  function mount() {
    if (mounted) return;
    mounted = true;
    injectStyles();
    const wrap = document.createElement("div");
    wrap.id = "vhs-backdrop";
    wrap.className = "vhs-backdrop";
    wrap.innerHTML = `
      <div class="av-cart">
        <div class="crt-shell">
          <div class="crt-bezel">
            <div class="vhs-osd" id="vhs-osd">▶ PLAY  SP  00:14  LOCKE-LAB VHS</div>
            <canvas id="vhs-cv" width="800" height="390"></canvas>
            <div class="crt-scanlines"></div>
          </div>
          <div class="crt-chin">
            <span class="crt-brand">TRINITRON · MSE-5951 AV CART</span>
            <span><i class="crt-led"></i>CH 03 · INTERACTIVE MANIM-STYLE EQUATION EXPLAINER</span>
            <button class="tape-btn" style="background:#991b1b;border-color:#fca5a5;" onclick="CorrVHSTV.close()">⏏ EJECT &amp; ROLL OUT</button>
          </div>
        </div>
        <div class="vcr-shelf">
          <div class="vcr-row">
            <div class="vhs-slot">📼 VHS DECK · INSERT TAPE:</div>
            <div class="tape-btns">
              <button class="tape-btn active" id="tb-area" onclick="CorrVHSTV.setTape('area')">TAPE 1: AREA RATIO (log I = log i + log A)</button>
              <button class="tape-btn" id="tb-hyst" onclick="CorrVHSTV.setTape('hyst')">TAPE 2: CPP HYSTERESIS (+ vs −)</button>
              <button class="tape-btn" id="tb-mixed" onclick="CorrVHSTV.setTape('mixed')">TAPE 3: MIXED POTENTIAL &amp; LOG SHIFTS</button>
            </div>
          </div>
          <div class="vhs-controls" id="vhs-controls"></div>
        </div>
        <div class="cart-wheels"><div class="wheel"></div><div class="wheel"></div></div>
      </div>
    `;
    document.body.appendChild(wrap);
    wrap.addEventListener("click", e => { if (e.target === wrap) close(); });
    renderControls();
  }

  function renderControls() {
    const el = document.getElementById("vhs-controls");
    if (!el) return;
    if (tape === "area") {
      el.innerHTML = `
        <div style="flex:1;">
          <span>Cathode / Anode Area Ratio (<b>A_c / A_a</b>): <strong id="vhs-ar-lbl" style="color:#ffd166;">${T.areaRatio}:1 (+${Math.log10(T.areaRatio).toFixed(2)} decades!)</strong></span>
          <input type="range" min="1" max="100" step="1" value="${T.areaRatio}" style="width:100%;margin-top:4px;accent-color:#ffaa33;"
                 oninput="CorrVHSTV._set('areaRatio', +this.value)" />
        </div>
        <div style="max-width:300px;font-size:10.5px;color:#93c5fd;">
          Notice why the curve slides RIGHT: <b>log(i · A) = log(i) + log(A)</b>! A 10× cathode adds exactly <b>+1.0 decade</b> on the log I axis!
        </div>
      `;
    } else if (tape === "hyst") {
      el.innerHTML = `
        <div style="display:flex;gap:8px;align-items:center;">
          <button class="tape-btn ${T.hystMode==='pos'?'active':''}" onclick="CorrVHSTV._set('hystMode','pos')">POSITIVE HYSTERESIS (304 SS — PITS GROW!)</button>
          <button class="tape-btn ${T.hystMode==='neg'?'active':''}" onclick="CorrVHSTV._set('hystMode','neg')">NEGATIVE / TIGHT HYSTERESIS (Alloy 625 — HEALS!)</button>
          <button class="tape-btn" onclick="CorrVHSTV._resweep()">↻ RE-SWEEP</button>
        </div>
      `;
    } else {
      el.innerHTML = `
        <div style="flex:1;">
          <span>O₂ Diffusion (i_L): <strong style="color:#38d6ff;">${T.o2Level.toFixed(1)}×</strong></span>
          <input type="range" min="0.1" max="2.5" step="0.1" value="${T.o2Level}" style="width:100%;accent-color:#38d6ff;" oninput="CorrVHSTV._set('o2Level', +this.value)" />
        </div>
        <div style="flex:1;">
          <span>Chloride [Cl⁻]: <strong style="color:#ff7058;">${T.clMult.toFixed(1)}×</strong></span>
          <input type="range" min="0.2" max="5.0" step="0.2" value="${T.clMult}" style="width:100%;accent-color:#ff7058;" oninput="CorrVHSTV._set('clMult', +this.value)" />
        </div>
      `;
    }
  }

  function drawTV() {
    if (!open) return;
    animT += 0.016;
    const cv = document.getElementById("vhs-cv");
    const ctx = cv.getContext("2d");
    const W = cv.width, H = cv.height;

    ctx.fillStyle = "#080f1d";
    ctx.fillRect(0, 0, W, H);

    // Subtle Manim-style dark blueprint grid
    ctx.strokeStyle = "rgba(56, 214, 255, 0.07)";
    ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    const osd = document.getElementById("vhs-osd");
    const secs = String(Math.floor(animT) % 60).padStart(2, "0");
    if (osd) osd.textContent = `▶ PLAY  SP  00:${secs}  TAPE: ${tape.toUpperCase()}`;

    if (tape === "area") {
      // LEFT HALF: Physical Anode + Growing Cathode Plate + Live Manim Equations!
      const shiftDec = Math.log10(T.areaRatio);
      ctx.fillStyle = "#ffd166"; ctx.font = "bold 16px Avenir Next, sans-serif"; ctx.textAlign = "left";
      ctx.fillText("WHY AREA RATIO SHIFTS EVANS CURVES HORIZONTALLY", 24, 54);

      // Step-by-step Manim-style algebra box!
      ctx.fillStyle = "rgba(14, 26, 52, 0.9)";
      ctx.strokeStyle = "#38d6ff"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(24, 68, 355, 138, 12); ctx.fill(); ctx.stroke();

      ctx.font = "bold 15px SF Mono, monospace";
      ctx.fillStyle = "#ffffff";   ctx.fillText("1. Total Current:  I = i · Area", 40, 96);
      ctx.fillStyle = "#38d6ff";   ctx.fillText("2. Take log₁₀:     log(I) = log(i) + log(A)", 40, 124);
      ctx.fillStyle = "#ffd166";   ctx.fillText(`3. Multiply A_c by ${T.areaRatio}×:`, 40, 152);
      ctx.fillStyle = "#2ee8a5";   ctx.fillText(`   Δ(log I_c) = +log₁₀(${T.areaRatio}) = +${shiftDec.toFixed(2)} dec!`, 40, 180);

      // Physical plate visual (small orange Anode bolt + growing blue Cathode flange!)
      const cathW = 44 + Math.min(220, Math.sqrt(T.areaRatio) * 22);
      ctx.fillStyle = "#ee7733"; ctx.fillRect(46, 250, 32, 85);
      ctx.fillStyle = "#0099ee"; ctx.fillRect(102, 250, cathW, 85);
      ctx.fillStyle = "#fff"; ctx.font = "bold 11px SF Mono, monospace"; ctx.textAlign = "center";
      ctx.fillText("ANODE", 62, 240); ctx.fillText("A_a=1", 62, 352);
      ctx.fillText(`CATHODE (A_c = ${T.areaRatio})`, 102 + cathW / 2, 240);
      ctx.fillStyle = "#ff7058"; ctx.font = "bold 13px SF Mono, monospace"; ctx.textAlign = "left";
      ctx.fillText(`Result: Anode rate i_a = I_couple / A_a jumps ${Math.pow(10, shiftDec * 0.65).toFixed(1)}×!`, 24, 375);

      // RIGHT HALF: Live E vs log(I) Evans Diagram showing exact horizontal slide!
      const gx = 425, gy = 68, gw = 345, gh = 278;
      ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx, gy + gh); ctx.lineTo(gx + gw, gy + gh); ctx.stroke();

      const ix = dec => gx + ((dec + 6) / 5) * gw; // log I: -6 to -1
      const ey = e => gy + ((0.6 - e) / 1.4) * gh; // E: -0.8 to +0.6

      // Decade vertical guides
      ctx.font = "10px SF Mono, monospace"; ctx.textAlign = "center";
      for (let d = -6; d <= -1; d++) {
        ctx.strokeStyle = "rgba(148,163,184,0.18)";
        ctx.beginPath(); ctx.moveTo(ix(d), gy); ctx.lineTo(ix(d), gy + gh); ctx.stroke();
        ctx.fillStyle = "#94a3b8"; ctx.fillText(`10^${d}`, ix(d), gy + gh + 16);
      }
      ctx.fillStyle = "#cbd5e1"; ctx.fillText("log₁₀(Total Current I, Amps)", gx + gw / 2, gy + gh + 34);

      // Anodic line (Orange, fixed A_a = 1): E = -0.55 + 0.12*(logI + 5.5)
      ctx.strokeStyle = "#ee7733"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(ix(-5.8), ey(-0.58)); ctx.lineTo(ix(-1.5), ey(-0.06)); ctx.stroke();

      // Original 1:1 Cathodic line (faint dashed blue)
      ctx.strokeStyle = "rgba(56,214,255,0.35)"; ctx.setLineDash([5, 5]); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(ix(-5.8), ey(0.35)); ctx.lineTo(ix(-2.2), ey(-0.25)); ctx.stroke();
      ctx.setLineDash([]);

      // Shifted Cathodic line (bright blue, shifted RIGHT by +log10(AreaRatio)!)
      ctx.strokeStyle = "#38d6ff"; ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(ix(-5.8 + shiftDec), ey(0.35));
      ctx.lineTo(ix(Math.min(-1.0, -2.2 + shiftDec)), ey(0.35 - ((Math.min(-1.0, -2.2 + shiftDec) - (-5.8 + shiftDec)) / 3.6) * 0.6));
      ctx.stroke();

      // Horizontal shift arrow!
      if (shiftDec > 0.15) {
        const ay = ey(0.18);
        ctx.strokeStyle = "#2ee8a5"; ctx.lineWidth = 2.4;
        ctx.beginPath(); ctx.moveTo(ix(-4.8), ay); ctx.lineTo(ix(-4.8 + shiftDec), ay); ctx.stroke();
        ctx.fillStyle = "#2ee8a5"; ctx.font = "bold 11px SF Mono, monospace";
        ctx.fillText(`+${shiftDec.toFixed(2)} dec`, ix(-4.8 + shiftDec / 2), ay - 7);
      }

      // Intersection dot (E_couple, I_couple)
      const logIcp = -4.2 + shiftDec * 0.62;
      const eCp = -0.55 + 0.12 * (logIcp + 5.5);
      ctx.fillStyle = "#ffd166";
      ctx.beginPath(); ctx.arc(ix(logIcp), ey(eCp), 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = "#ffd166"; ctx.font = "bold 11px SF Mono, monospace"; ctx.textAlign = "left";
      ctx.fillText(`E_couple = ${eCp.toFixed(2)}V`, ix(logIcp) + 10, ey(eCp) + 4);
    } else if (tape === "hyst") {
      // TAPE 2: POSITIVE vs NEGATIVE CPP HYSTERESIS!
      T.hystSweep = Math.min(1, T.hystSweep + 0.008);
      const isPos = T.hystMode === "pos";

      ctx.fillStyle = "#ffd166"; ctx.font = "bold 16px Avenir Next, sans-serif"; ctx.textAlign = "left";
      ctx.fillText(isPos ? "POSITIVE HYSTERESIS: CLOCKWISE LOOP — PITS KEEP GROWING!" : "NEGATIVE / TIGHT HYSTERESIS: COUNTER-CLOCKWISE — SELF-HEALING!", 24, 54);

      const gx = 70, gy = 78, gw = 380, gh = 265;
      ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx, gy + gh); ctx.lineTo(gx + gw, gy + gh); ctx.stroke();

      // Forward curve (Cyan)
      ctx.strokeStyle = "#38d6ff"; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(gx + 85, gy + 240);
      ctx.lineTo(gx + 85, gy + 100); // passive vertical
      ctx.lineTo(gx + 290, gy + 45); // breakdown above E_pit!
      ctx.stroke();

      // Animated Reverse Loop (Orange if Positive, Emerald if Negative!)
      ctx.strokeStyle = isPos ? "#ff4769" : "#2ee8a5";
      ctx.lineWidth = 3.2;
      ctx.setLineDash([7, 5]);
      ctx.beginPath();
      if (isPos) {
        // Reverse scan stays at HIGH current (right of forward curve!) -> closes at low E_rp!
        ctx.moveTo(gx + 290, gy + 45);
        ctx.quadraticCurveTo(gx + 265, gy + 185, gx + 85, gy + 215);
      } else {
        // Reverse scan drops LEFT of forward curve -> repassivates immediately!
        ctx.moveTo(gx + 290, gy + 45);
        ctx.quadraticCurveTo(gx + 135, gy + 70, gx + 85, gy + 102);
      }
      ctx.stroke();
      ctx.setLineDash([]);

      // E_corr reference dashed line
      ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 1.6; ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(gx, gy + 175); ctx.lineTo(gx + gw, gy + 175); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#ffd166"; ctx.font = "bold 11px SF Mono, monospace";
      ctx.fillText("E_corr", gx + gw - 55, gy + 168);

      // Right-hand Manim explanation card
      ctx.fillStyle = "rgba(14, 26, 52, 0.92)";
      ctx.strokeStyle = isPos ? "#ff4769" : "#2ee8a5"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(475, 86, 300, 240, 14); ctx.fill(); ctx.stroke();

      ctx.fillStyle = "#fff"; ctx.font = "bold 13px SF Mono, monospace";
      ctx.fillText(isPos ? "HOW TO SPOT POSITIVE:" : "HOW TO SPOT NEGATIVE:", 495, 118);
      ctx.font = "12px Avenir Next, sans-serif"; ctx.fillStyle = "#dbeafe";
      if (isPos) {
        ctx.fillText("• Reverse scan lies to the RIGHT", 495, 148);
        ctx.fillText("  (higher current than forward scan!).", 495, 168);
        ctx.fillText("• E_rp drops BELOW E_corr.", 495, 200);
        ctx.fillStyle = "#ff9eb0";
        ctx.fillText("• WHY? Acidic Cl⁻ trapped inside", 495, 234);
        ctx.fillText("  the pit blocks passive Cr₂O₃ healing!", 495, 254);
        ctx.fillText("  → Once nucleated, pits NEVER stop!", 495, 286);
      } else {
        ctx.fillText("• Reverse scan drops to the LEFT", 495, 148);
        ctx.fillText("  (lower current than forward scan!).", 495, 168);
        ctx.fillText("• E_rp stays well ABOVE E_corr.", 495, 200);
        ctx.fillStyle = "#6ef7c7";
        ctx.fillText("• WHY? Mo-rich passive oxide", 495, 234);
        ctx.fillText("  re-forms faster than Cl⁻ attacks!", 495, 254);
        ctx.fillText("  → Alloy is immune to stable pitting!", 495, 286);
      }
    } else {
      // TAPE 3: MIXED POTENTIAL & LOG-SHIFT LAWS
      ctx.fillStyle = "#ffd166"; ctx.font = "bold 16px Avenir Next, sans-serif"; ctx.textAlign = "left";
      ctx.fillText("LOGARITHM LAWS ON POLARIZATION CURVES (O₂ DIFFUSION & Cl⁻)", 24, 54);

      const ePit = 0.65 - 0.16 * Math.log10(T.clMult);
      const iLimX = 510 + Math.log10(T.o2Level) * 75;

      ctx.fillStyle = "rgba(14, 26, 52, 0.9)";
      ctx.strokeStyle = "#c78aff"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.roundRect(24, 78, 360, 265, 14); ctx.fill(); ctx.stroke();

      ctx.font = "bold 13px SF Mono, monospace";
      ctx.fillStyle = "#38d6ff"; ctx.fillText("1. O₂ Mass Transport (i_L):", 42, 112);
      ctx.fillStyle = "#e2e8f0"; ctx.font = "12px SF Mono, monospace";
      ctx.fillText(`   i_L ∝ [O₂] · v^0.5  (${T.o2Level.toFixed(1)}×)`, 42, 134);
      ctx.fillText("   Shifts vertical cathodic wall!", 42, 154);

      ctx.font = "bold 13px SF Mono, monospace";
      ctx.fillStyle = "#ff7058"; ctx.fillText("2. Chloride Pitting Law:", 42, 198);
      ctx.fillStyle = "#e2e8f0"; ctx.font = "12px SF Mono, monospace";
      ctx.fillText("   E_pit = A − B · log₁₀[Cl⁻]", 42, 220);
      ctx.fillStyle = "#ffd166";
      ctx.fillText(`   Current E_pit = +${ePit.toFixed(2)} V SHE`, 42, 244);

      ctx.fillStyle = "#2ee8a5"; ctx.font = "bold 12px SF Mono, monospace";
      ctx.fillText("Every 10× rise in [Cl⁻] drops E_pit", 42, 286);
      ctx.fillText("linearly by ~160 mV!", 42, 306);

      // Right diagram
      const gx = 415, gy = 78, gw = 355, gh = 265;
      ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(gx, gy + gh); ctx.lineTo(gx + gw, gy + gh); ctx.stroke();

      const py = e => gy + ((1.0 - e) / 1.5) * gh;
      // Anodic passive curve + shifting E_pit knee!
      ctx.strokeStyle = "#ee7733"; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(gx + 55, gy + gh - 20);
      ctx.lineTo(gx + 55, py(ePit));
      ctx.lineTo(gx + 310, py(ePit + 0.2));
      ctx.stroke();

      // Cathodic vertical i_L wall shifting with O2!
      const cx = Math.max(gx + 35, Math.min(gx + gw - 30, iLimX));
      ctx.strokeStyle = "#38d6ff"; ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(gx + 30, py(0.85));
      ctx.lineTo(cx, py(0.35));
      ctx.lineTo(cx, gy + gh - 10);
      ctx.stroke();

      ctx.fillStyle = "#ff7058"; ctx.font = "bold 11px SF Mono, monospace";
      ctx.fillText(`E_pit = +${ePit.toFixed(2)}V`, gx + 140, py(ePit) - 8);
      ctx.fillStyle = "#38d6ff";
      ctx.fillText(`i_L (${T.o2Level.toFixed(1)}×)`, cx + 6, gy + gh - 24);
    }

    rafId = requestAnimationFrame(drawTV);
  }

  function openTV(initialTape = "area") {
    mount();
    tape = initialTape;
    T.hystSweep = 0;
    open = true;
    ["area", "hyst", "mixed"].forEach(k => {
      const b = document.getElementById("tb-" + k);
      if (b) b.classList.toggle("active", k === tape);
    });
    renderControls();
    if (window.CorrAudio) CorrAudio.sfxOpenPanel();
    document.getElementById("vhs-backdrop").classList.add("show");
    if (rafId) cancelAnimationFrame(rafId);
    drawTV();
  }

  function close() {
    open = false;
    if (rafId) cancelAnimationFrame(rafId);
    if (window.CorrAudio) CorrAudio.sfxClosePanel();
    const el = document.getElementById("vhs-backdrop");
    if (el) el.classList.remove("show");
  }

  return {
    open: openTV,
    close,
    setTape(t) {
      tape = t; T.hystSweep = 0;
      if (window.CorrAudio) CorrAudio.sfxInstall();
      ["area", "hyst", "mixed"].forEach(k => {
        const b = document.getElementById("tb-" + k);
        if (b) b.classList.toggle("active", k === t);
      });
      renderControls();
    },
    _set(k, v) {
      T[k] = v;
      renderControls();
    },
    _resweep() { T.hystSweep = 0; if (window.CorrAudio) CorrAudio.sfxScan(); }
  };
})();
