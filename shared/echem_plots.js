// =============================================================================
// CORROSION OPS // Textbook-Accurate High-DPI Electrochemistry Plot Library
// Standards: McCafferty / Denny Jones / Pourbaix Atlas + Colorblind Palette
//   Blue #0099EE (Cathodic / Water) | Orange #EE7733 (Anodic) | Purple #CC66CC (H2/SSC) | Teal #2EE8A5 (Passive)
// =============================================================================

window.EchemPlots = (function () {
  const SUP = { "-": "⁻", "0": "⁰", "1": "¹", "2": "²", "3": "³", "4": "⁴", "5": "⁵", "6": "⁶", "7": "⁷", "8": "⁸", "9": "⁹" };
  function sup(n) { return String(n).split("").map(c => SUP[c] || c).join(""); }

  // Renders rich chemical/electrochemical notation with real subscripts (_{...}) & superscripts (^{...})
  function drawRichText(ctx, text, x, y, align) {
    const tokens = [];
    const re = /([_^])\{([^}]+)\}/g;
    let lastIdx = 0, m;
    while ((m = re.exec(text)) !== null) {
      if (m.index > lastIdx) tokens.push({ type: "n", text: text.slice(lastIdx, m.index) });
      tokens.push({ type: m[1] === "_" ? "sub" : "sup", text: m[2] });
      lastIdx = re.lastIndex;
    }
    if (lastIdx < text.length) tokens.push({ type: "n", text: text.slice(lastIdx) });

    const baseFont = ctx.font;
    const fm = baseFont.match(/(\d+(?:\.\d+)?)px/);
    const basePx = fm ? parseFloat(fm[1]) : 11;
    const smallFont = baseFont.replace(/(\d+(?:\.\d+)?)px/, `${(basePx * 0.72).toFixed(1)}px`);

    let totalW = 0;
    const widths = tokens.map(t => {
      ctx.font = t.type === "n" ? baseFont : smallFont;
      const w = ctx.measureText(t.text).width;
      totalW += w;
      return w;
    });
    const useAlign = align || ctx.textAlign || "left";
    let cx = useAlign === "center" ? x - totalW / 2 : (useAlign === "right" ? x - totalW : x);
    ctx.save();
    ctx.textAlign = "left";
    tokens.forEach((t, idx) => {
      ctx.font = t.type === "n" ? baseFont : smallFont;
      const dy = t.type === "sub" ? basePx * 0.27 : (t.type === "sup" ? -basePx * 0.36 : 0);
      ctx.fillText(t.text, cx, y + dy);
      cx += widths[idx];
    });
    ctx.restore();
  }

  function setupHiDPI(canvas) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const box = canvas.parentElement || canvas;
    const rect = box.getBoundingClientRect();
    const w = Math.max(240, Math.round(rect.width || 460));
    const h = Math.max(160, Math.round(rect.height || 360));
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    }
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  // ---------------------------------------------------------------------------
  // 1. TRUE POURBAIX (E vs pH) DIAGRAM — WITH BOTH WATER LINES (a) & (b)
  // ---------------------------------------------------------------------------
  function drawPourbaix(canvas, cfg) {
    const { ctx, w, h } = setupHiDPI(canvas);
    const compact = w < 520;
    const pad = compact
      ? { l: 46, r: 16, t: 22, b: 30 }
      : { l: 68, r: 28, t: 34, b: 46 };
    const pw = w - pad.l - pad.r;
    const ph = h - pad.t - pad.b;

    const pHMin = 0, pHMax = 14;
    const eMin = -1.6, eMax = 1.8;
    const px = v => pad.l + ((v - pHMin) / (pHMax - pHMin)) * pw;
    const py = e => pad.t + ((eMax - e) / (eMax - eMin)) * ph;
    const yToE = y => eMax - ((y - pad.t) / ph) * (eMax - eMin);

    // Background
    ctx.fillStyle = "#06111c";
    ctx.fillRect(0, 0, w, h);

    // Clip plot region for fills & lines
    ctx.save();
    ctx.beginPath();
    ctx.rect(pad.l, pad.t, pw, ph);
    ctx.clip();

    // Minor & Major Gridlines (clean IEEE scientific style)
    ctx.strokeStyle = "rgba(140, 200, 255, 0.08)";
    ctx.lineWidth = 1;
    for (let p = 1; p < 14; p++) {
      ctx.beginPath(); ctx.moveTo(px(p), pad.t); ctx.lineTo(px(p), pad.t + ph); ctx.stroke();
    }
    for (let e = -1.4; e <= 1.6; e += 0.2) {
      ctx.beginPath(); ctx.moveTo(pad.l, py(e)); ctx.lineTo(pad.l + pw, py(e)); ctx.stroke();
    }
    ctx.strokeStyle = "rgba(140, 200, 255, 0.20)";
    for (let p = 2; p <= 12; p += 2) {
      ctx.beginPath(); ctx.moveTo(px(p), pad.t); ctx.lineTo(px(p), pad.t + ph); ctx.stroke();
    }
    for (let e = -1.2; e <= 1.6; e += 0.4) {
      ctx.beginPath(); ctx.moveTo(pad.l, py(e)); ctx.lineTo(pad.l + pw, py(e)); ctx.stroke();
    }

    const alloy = cfg.alloyId || "ti12";
    const ePit = cfg.ePit != null ? cfg.ePit : 0.95;

    // ALLOY-SPECIFIC TRUE THERMODYNAMIC REGIONS
    if (alloy === "al7075") {
      // Amphoteric Aluminum: Passive Al2O3 only between pH 4.0 and 8.5!
      ctx.fillStyle = "rgba(238, 119, 51, 0.22)"; // Acidic Al3+
      ctx.fillRect(px(0), py(1.8), px(4.0) - px(0), py(-1.6) - py(1.8));
      ctx.fillStyle = "rgba(46, 232, 165, 0.22)"; // Passive Al2O3
      ctx.fillRect(px(4.0), py(1.8), px(8.5) - px(4.0), py(-1.6) - py(1.8));
      ctx.fillStyle = "rgba(255, 71, 105, 0.25)"; // Alkaline AlO2- amphoteric dissolution!
      ctx.fillRect(px(8.5), py(1.8), px(14.0) - px(8.5), py(-1.6) - py(1.8));

      // Crisp region boundary lines
      ctx.strokeStyle = "#2ee8a5"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(px(4.0), py(1.8)); ctx.lineTo(px(4.0), py(-1.6)); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px(8.5), py(1.8)); ctx.lineTo(px(8.5), py(-1.6)); ctx.stroke();
    } else if (alloy === "ss316") {
      // Fe-Cr-Ni Stainless: Immunity bottom, Sloped Fe2+/Fe2O3 acid boundary, Passive Cr2O3, Pitting/Transpassive top
      ctx.fillStyle = "rgba(46, 232, 165, 0.14)"; // Immunity
      ctx.fillRect(px(0), py(-0.62), pw, py(-1.6) - py(-0.62));

      // Acid corrosion left polygon (sloped boundary from pH 3.8 @ 0.4V to pH 6.8 @ -0.62V)
      ctx.fillStyle = "rgba(238, 119, 51, 0.24)";
      ctx.beginPath();
      ctx.moveTo(px(0), py(ePit)); ctx.lineTo(px(3.6), py(ePit));
      ctx.lineTo(px(5.2), py(-0.62)); ctx.lineTo(px(0), py(-0.62));
      ctx.closePath(); ctx.fill();

      // Passive Cr2O3 polygon
      ctx.fillStyle = "rgba(46, 232, 165, 0.24)";
      ctx.beginPath();
      ctx.moveTo(px(3.6), py(ePit)); ctx.lineTo(px(13.0), py(Math.min(ePit, 0.9 - 0.059 * (13 - 8))));
      ctx.lineTo(px(13.0), py(-0.62)); ctx.lineTo(px(5.2), py(-0.62));
      ctx.closePath(); ctx.fill();

      // Pitting / Transpassive CrO4(2-) top band
      ctx.fillStyle = "rgba(255, 71, 105, 0.24)";
      ctx.beginPath();
      ctx.moveTo(px(0), py(1.8)); ctx.lineTo(px(14), py(1.8));
      ctx.lineTo(px(14), py(Math.min(ePit, 0.9 - 0.059 * 6)));
      ctx.lineTo(px(8), py(ePit)); ctx.lineTo(px(0), py(ePit));
      ctx.closePath(); ctx.fill();

      ctx.strokeStyle = "#ee7733"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(px(3.6), py(ePit)); ctx.lineTo(px(5.2), py(-0.62)); ctx.stroke();
      ctx.strokeStyle = "#ff4769";
      ctx.beginPath(); ctx.moveTo(px(0), py(ePit)); ctx.lineTo(px(8), py(ePit)); ctx.lineTo(px(14), py(Math.min(ePit, 0.9 - 0.059 * 6))); ctx.stroke();
    } else {
      // Ti-6Al-4V / Ti-Gr12 / Hastelloy C-276: Ultra-wide passive oxide window + Acidic H2S hydride risk bottom-left
      const pHAcid = alloy === "ti64" ? 3.2 : alloy === "ti12" ? 1.8 : 1.0;
      const eHyd = alloy === "c276" ? -0.95 : -0.58;
      // Passive TiO2 / Cr2O3-MoO3
      ctx.fillStyle = "rgba(46, 232, 165, 0.22)";
      ctx.beginPath();
      ctx.moveTo(px(pHAcid), py(ePit));
      ctx.lineTo(px(13.6), py(ePit));
      ctx.lineTo(px(13.6), py(eHyd - 0.059 * 10));
      ctx.lineTo(px(pHAcid), py(eHyd));
      ctx.closePath(); ctx.fill();

      // Acidic dissolution far left
      ctx.fillStyle = "rgba(238, 119, 51, 0.24)";
      ctx.fillRect(px(0), py(ePit), px(pHAcid) - px(0), py(eHyd) - py(ePit));

      // Hydride / H2S embrittlement zone below sloped line
      ctx.fillStyle = "rgba(199, 138, 255, 0.22)";
      ctx.beginPath();
      ctx.moveTo(px(0), py(eHyd + 0.059 * 2));
      ctx.lineTo(px(14), py(eHyd - 0.059 * 10));
      ctx.lineTo(px(14), py(-1.6)); ctx.lineTo(px(0), py(-1.6));
      ctx.closePath(); ctx.fill();

      // Transpassive / Pitting top
      ctx.fillStyle = "rgba(255, 71, 105, 0.22)";
      ctx.fillRect(px(0), py(1.8), pw, Math.max(2, py(ePit) - py(1.8)));

      ctx.strokeStyle = "#2ee8a5"; ctx.lineWidth = 1.6;
      ctx.beginPath(); ctx.moveTo(px(pHAcid), py(ePit)); ctx.lineTo(px(pHAcid), py(eHyd)); ctx.stroke();
      ctx.strokeStyle = "#ff4769";
      ctx.beginPath(); ctx.moveTo(px(0), py(ePit)); ctx.lineTo(px(14), py(ePit)); ctx.stroke();
      ctx.strokeStyle = "#c78aff";
      ctx.beginPath(); ctx.moveTo(px(0), py(eHyd + 0.059 * 2)); ctx.lineTo(px(14), py(eHyd - 0.059 * 10)); ctx.stroke();
    }

    // WATER STABILITY LINES (a) H+/H2 and (b) O2/H2O — EXACT NERNST -0.0591 V/pH!
    ctx.save();
    ctx.setLineDash([6, 5]);
    ctx.lineWidth = compact ? 1.5 : 2.0;

    // Line (b): E = 1.229 - 0.0591 * pH
    ctx.strokeStyle = "#ffd166";
    ctx.beginPath(); ctx.moveTo(px(0), py(1.229)); ctx.lineTo(px(14), py(1.229 - 0.0591 * 14)); ctx.stroke();

    // Line (a): E = 0.000 - 0.0591 * pH
    ctx.strokeStyle = "#38d6ff";
    ctx.beginPath(); ctx.moveTo(px(0), py(0.0)); ctx.lineTo(px(14), py(-0.0591 * 14)); ctx.stroke();
    ctx.restore();

    // Water line labels
    ctx.font = `bold ${compact ? 9 : 11}px SF Mono, monospace`;
    ctx.fillStyle = "#ffd166"; ctx.textAlign = "right";
    ctx.fillText("(b) O₂/H₂O", px(13.7), py(1.229 - 0.0591 * 13.7) - 5);
    ctx.fillStyle = "#38d6ff";
    ctx.fillText("(a) H⁺/H₂", px(13.7), py(-0.0591 * 13.7) - 5);

    // Region text annotations
    ctx.font = `bold ${compact ? 9 : 11.5}px SF Mono, monospace`;
    ctx.textAlign = "center";
    if (alloy === "al7075") {
      ctx.fillStyle = "#ffaa77"; ctx.fillText("Al³⁺ CORROSION", px(2.0), py(0.3));
      ctx.fillStyle = "#6ef7c7"; ctx.fillText("PASSIVE Al₂O₃", px(6.25), py(0.3));
      ctx.fillStyle = "#ff9eb0"; ctx.fillText("AlO₂⁻ ALKALINE ATTACK!", px(11.2), py(0.3));
    } else if (alloy === "ss316") {
      ctx.fillStyle = "#ff9eb0"; ctx.fillText("PITTING / TRANSPASSIVE", px(7.0), py(Math.min(1.55, ePit + 0.35)));
      ctx.fillStyle = "#6ef7c7"; ctx.fillText("PASSIVE Cr₂O₃", px(8.8), py(0.05));
      ctx.fillStyle = "#ffaa77"; ctx.fillText("Fe²⁺", px(2.0), py(-0.1));
      ctx.fillStyle = "#9bf7d7"; ctx.fillText("IMMUNITY", px(7.0), py(-1.1));
    } else {
      ctx.fillStyle = "#ff9eb0"; drawRichText(ctx, "TRANSPASSIVE / E_{pit}", px(7.0), py(Math.min(1.55, ePit + 0.30)), "center");
      ctx.fillStyle = "#6ef7c7"; ctx.fillText(alloy === "c276" ? "PASSIVE Cr₂O₃·MoO₃" : "PASSIVE TiO₂ FILM", px(7.6), py(0.28));
      ctx.fillStyle = "#d8b4fe"; ctx.fillText("HYDRIDE / H₂ EMBRITTLEMENT", px(6.5), py(-1.25));
    }

    // Cryobot live depth trajectory trail (breadcrumb curve!)
    if (cfg.trail && cfg.trail.length > 1) {
      ctx.strokeStyle = "rgba(56, 214, 255, 0.72)";
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      cfg.trail.forEach((pt, idx) => {
        if (idx === 0) ctx.moveTo(px(pt.pH), py(pt.E));
        else ctx.lineTo(px(pt.pH), py(pt.E));
      });
      ctx.stroke();
    }

    // Current Operating Point + Vertical Draggable Bias Guide!
    const ox = px(cfg.pH), oy = py(cfg.E);
    ctx.strokeStyle = "rgba(255, 209, 102, 0.45)";
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(ox, pad.t); ctx.lineTo(ox, pad.t + ph); ctx.stroke();

    // Glowing handle
    ctx.fillStyle = cfg.safe ? "#2ee8a5" : "#ff4769";
    ctx.shadowColor = cfg.safe ? "#2ee8a5" : "#ff4769";
    ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(ox, oy, compact ? 6.5 : 8.5, 0, Math.PI * 2); ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = "#ffffff"; ctx.lineWidth = 2.2; ctx.stroke();

    // Drag cue arrows above/below dot
    ctx.fillStyle = "#ffd166"; ctx.font = "bold 9px SF Mono, monospace";
    ctx.fillText("▲", ox, oy - (compact ? 10 : 13));
    ctx.fillText("▼", ox, oy + (compact ? 16 : 19));

    // Hover crosshair in expanded view
    if (cfg.hover && cfg.hover.x >= pad.l && cfg.hover.x <= pad.l + pw && cfg.hover.y >= pad.t && cfg.hover.y <= pad.t + ph) {
      const hpH = pHMin + ((cfg.hover.x - pad.l) / pw) * (pHMax - pHMin);
      const hE = yToE(cfg.hover.y);
      ctx.strokeStyle = "rgba(255,255,255,0.35)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(cfg.hover.x, pad.t); ctx.lineTo(cfg.hover.x, pad.t + ph); ctx.moveTo(pad.l, cfg.hover.y); ctx.lineTo(pad.l + pw, cfg.hover.y); ctx.stroke();
      ctx.fillStyle = "rgba(6, 15, 32, 0.92)";
      ctx.strokeStyle = "#38d6ff"; ctx.lineWidth = 1;
      const bx = Math.min(pad.l + pw - 148, cfg.hover.x + 10);
      const by = Math.max(pad.t + 6, cfg.hover.y - 34);
      ctx.fillRect(bx, by, 144, 28); ctx.strokeRect(bx, by, 144, 28);
      ctx.fillStyle = "#e8f6ff"; ctx.font = "bold 10px SF Mono, monospace"; ctx.textAlign = "left";
      ctx.fillText(`pH ${hpH.toFixed(1)} | ${hE >= 0 ? "+" : ""}${hE.toFixed(2)}V SHE`, bx + 6, by + 18);
    }
    ctx.restore();

    // Crisp outer axes & tick labels (no box clutter on top/right!)
    ctx.strokeStyle = "#6aa8d8"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(pad.l, pad.t); ctx.lineTo(pad.l, pad.t + ph); ctx.lineTo(pad.l + pw, pad.t + ph); ctx.stroke();

    ctx.fillStyle = "#b8daf8"; ctx.font = `bold ${compact ? 9.5 : 11}px SF Mono, monospace`;
    ctx.textAlign = "center";
    for (let p = 0; p <= 14; p += 2) ctx.fillText(String(p), px(p), pad.t + ph + (compact ? 13 : 17));
    ctx.fillText("pH (Drag Glowing Dot Up/Down to Tune Bias E)", pad.l + pw / 2, h - (compact ? 4 : 8));

    ctx.textAlign = "right";
    for (let e = -1.2; e <= 1.61; e += 0.4) {
      ctx.fillText(`${e >= 0 ? "+" : ""}${e.toFixed(1)}`, pad.l - 6, py(e) + 3.5);
    }
    ctx.save();
    ctx.translate(compact ? 11 : 16, pad.t + ph / 2); ctx.rotate(-Math.PI / 2);
    ctx.textAlign = "center"; ctx.fillText("E (V vs SHE)", 0, 0);
    ctx.restore();

    // Title
    ctx.fillStyle = "#ffd166"; ctx.textAlign = "left";
    ctx.font = `bold ${compact ? 10 : 12}px SF Mono, monospace`;
    ctx.fillText(`POURBAIX (E–pH): ${cfg.alloyName}`, pad.l + 4, pad.t - (compact ? 7 : 10));

    return { pad, pw, ph, eMin, eMax, yToE };
  }

  // ---------------------------------------------------------------------------
  // 2. TRUE S-SHAPED ACTIVE-PASSIVE & CATHODIC POLARIZATION (E vs log i)
  // ---------------------------------------------------------------------------
  function drawPolarization(canvas, cfg) {
    const { ctx, w, h } = setupHiDPI(canvas);
    const compact = w < 520;
    const pad = compact
      ? { l: 48, r: 16, t: 22, b: 30 }
      : { l: 68, r: 28, t: 34, b: 46 };
    const pw = w - pad.l - pad.r;
    const ph = h - pad.t - pad.b;

    const logMin = -8, logMax = -1;
    const eMin = -1.0, eMax = 1.4;
    const ix = li => pad.l + ((li - logMin) / (logMax - logMin)) * pw;
    const py = e => pad.t + ((eMax - e) / (eMax - eMin)) * ph;
    const yToE = y => eMax - ((y - pad.t) / ph) * (eMax - eMin);

    ctx.fillStyle = "#061218"; ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.beginPath(); ctx.rect(pad.l, pad.t, pw, ph); ctx.clip();

    // Log decade gridlines!
    for (let d = logMin; d <= logMax; d++) {
      ctx.strokeStyle = "rgba(130, 220, 195, 0.20)"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(ix(d), pad.t); ctx.lineTo(ix(d), pad.t + ph); ctx.stroke();
    }
    for (let e = -0.8; e <= 1.21; e += 0.4) {
      ctx.strokeStyle = "rgba(130, 220, 195, 0.18)";
      ctx.beginPath(); ctx.moveTo(pad.l, py(e)); ctx.lineTo(pad.l + pw, py(e)); ctx.stroke();
    }

    const ePP = cfg.ePP != null ? cfg.ePP : -0.22;
    const ePit = cfg.ePit != null ? cfg.ePit : 0.90;
    const eRp = cfg.eRp != null ? cfg.eRp : ePit - 0.18;
    const iPassLog = cfg.iPassLog != null ? cfg.iPassLog : -6.1;
    const iCritLog = cfg.iCritLog != null ? cfg.iCritLog : -3.2;

    // Shaded Green SAFE PASSIVE WINDOW band (between E_pp and E_pit!)
    ctx.fillStyle = "rgba(46, 232, 165, 0.14)";
    ctx.fillRect(pad.l, py(ePit), pw, Math.max(4, py(ePP) - py(ePit)));

    // ANODIC S-SHAPED ACTIVE-PASSIVE CURVE (Orange #EE7733, colorblind-safe!)
    ctx.strokeStyle = "#ee7733"; ctx.lineWidth = compact ? 2.4 : 3.0;
    ctx.beginPath();
    for (let e = -0.85; e <= 1.35; e += 0.02) {
      let li;
      if (e < ePP - 0.05) {
        // Active Tafel rise toward active nose!
        li = iCritLog - (ePP - e) * 6.5;
      } else if (e < ePP + 0.12) {
        // Smooth nose -> passivation drop!
        const t = (e - (ePP - 0.05)) / 0.17;
        const nose = Math.sin(Math.min(1, t * 1.4) * Math.PI * 0.5);
        li = iCritLog * (1 - t) + iPassLog * t + (t < 0.35 ? 0.25 * nose : 0);
      } else if (e < ePit) {
        // Stable low passive current plateau!
        li = iPassLog + 0.12 * Math.sin((e - ePP) * 3);
      } else {
        // Sharp pitting / transpassive breakdown!
        li = Math.min(-1.2, iPassLog + (e - ePit) * 10.5);
      }
      li = Math.max(-7.9, Math.min(-1.1, li));
      if (e === -0.85) ctx.moveTo(ix(li), py(e)); else ctx.lineTo(ix(li), py(e));
    }
    ctx.stroke();

    // Dashed CPP Reverse Repassivation Loop back to E_rp!
    ctx.strokeStyle = "#ffaa33"; ctx.lineWidth = 1.6; ctx.setLineDash([5, 4]);
    ctx.beginPath();
    ctx.moveTo(ix(-2.2), py(Math.min(1.3, ePit + 0.35)));
    ctx.quadraticCurveTo(ix(-3.6), py(ePit), ix(iPassLog), py(eRp));
    ctx.stroke();
    ctx.setLineDash([]);

    // CATHODIC CURVE (Blue #38d6ff): Oxidant ORR/H2O2 diffusion limit + HER branch!
    const iLimLog = cfg.iLimLog != null ? cfg.iLimLog : -4.4;
    const eRedox = cfg.eRedox != null ? cfg.eRedox : 0.45;
    const eHer = -0.059 * (cfg.pH || 7);
    ctx.strokeStyle = "#38d6ff"; ctx.lineWidth = compact ? 2.2 : 2.8;
    ctx.beginPath();
    for (let e = eRedox + 0.15; e >= -0.95; e -= 0.025) {
      // Butler-Volmer cathodic activation + diffusion limit + HER
      const iAct = Math.pow(10, -7.2 + (eRedox - e) / 0.14);
      const iLim = Math.pow(10, iLimLog);
      const iOrr = (iAct * iLim) / (iAct + iLim);
      const iHer = e < eHer ? Math.pow(10, -6.4 + (eHer - e) / 0.12) : 0;
      const li = Math.max(-7.9, Math.min(-1.1, Math.log10(iOrr + iHer + 1e-9)));
      if (e === eRedox + 0.15) ctx.moveTo(ix(li), py(e)); else ctx.lineTo(ix(li), py(e));
    }
    ctx.stroke();

    // E_pp, E_pit, E_rp annotations
    ctx.font = `bold ${compact ? 9 : 11}px SF Mono, monospace`;
    ctx.fillStyle = "#ff9eb0";
    drawRichText(ctx, `E_{pit} = ${ePit >= 0 ? "+" : ""}${ePit.toFixed(2)}V`, pad.l + pw - 6, py(ePit) - 4, "right");
    ctx.fillStyle = "#ffd166";
    drawRichText(ctx, `E_{rp} = ${eRp >= 0 ? "+" : ""}${eRp.toFixed(2)}V`, pad.l + pw - 6, py(eRp) + 12, "right");
    ctx.fillStyle = "#6ef7c7"; ctx.textAlign = "left";
    ctx.fillText("PASSIVE WINDOW", pad.l + 8, py((ePit + ePP) / 2) + 3);

    // LIVE DRAGGABLE OPERATING POTENTIAL LINE!
    const oy = py(cfg.E);
    ctx.strokeStyle = cfg.safe ? "#2ee8a5" : "#ff4769";
    ctx.lineWidth = 2.0;
    ctx.beginPath(); ctx.moveTo(pad.l, oy); ctx.lineTo(pad.l + pw, oy); ctx.stroke();

    const curLog = Math.max(-7.8, Math.min(-1.2, cfg.curLogI != null ? cfg.curLogI : iPassLog));
    ctx.fillStyle = cfg.safe ? "#2ee8a5" : "#ff4769";
    ctx.beginPath(); ctx.arc(ix(curLog), oy, compact ? 6 : 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke();

    ctx.restore();

    // Axes & decade labels
    ctx.strokeStyle = "#52b89a"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(pad.l, pad.t); ctx.lineTo(pad.l, pad.t + ph); ctx.lineTo(pad.l + pw, pad.t + ph); ctx.stroke();

    ctx.fillStyle = "#a8ebd6"; ctx.font = `bold ${compact ? 9 : 11}px SF Mono, monospace`;
    ctx.textAlign = "center";
    for (let d = logMin; d <= logMax; d++) {
      ctx.fillText(`10${sup(d)}`, ix(d), pad.t + ph + (compact ? 13 : 17));
    }
    drawRichText(ctx, "Current Density i (A/cm²) — Drag Vertically to Move E_{op}", pad.l + pw / 2, h - (compact ? 4 : 8), "center");

    ctx.textAlign = "right";
    for (let e = -0.8; e <= 1.21; e += 0.4) ctx.fillText(`${e >= 0 ? "+" : ""}${e.toFixed(1)}`, pad.l - 6, py(e) + 3.5);
    ctx.save();
    ctx.translate(compact ? 11 : 16, pad.t + ph / 2); ctx.rotate(-Math.PI / 2);
    ctx.textAlign = "center"; ctx.fillText("E (V vs SHE)", 0, 0);
    ctx.restore();

    ctx.fillStyle = "#ffd166"; ctx.textAlign = "left";
    ctx.font = `bold ${compact ? 10 : 11.5}px SF Mono, monospace`;
    ctx.fillText(`ACTIVE-PASSIVE (ORANGE=ANODIC, BLUE=CATHODIC)`, pad.l + 4, pad.t - (compact ? 7 : 10));

    return { pad, pw, ph, eMin, eMax, yToE };
  }

  // ---------------------------------------------------------------------------
  // 3. TRUE 3-STAGE FRACTURE MECHANICS (log da/dt vs K_I)
  // ---------------------------------------------------------------------------
  function drawFracture(canvas, cfg) {
    const { ctx, w, h } = setupHiDPI(canvas);
    const compact = w < 520;
    const pad = compact
      ? { l: 50, r: 16, t: 22, b: 30 }
      : { l: 70, r: 28, t: 34, b: 46 };
    const pw = w - pad.l - pad.r;
    const ph = h - pad.t - pad.b;

    const kMax = 90;
    const lMin = -11, lMax = -3;
    const kx = k => pad.l + (Math.min(kMax, Math.max(0, k)) / kMax) * pw;
    const ly = l => pad.t + ((lMax - l) / (lMax - lMin)) * ph;

    ctx.fillStyle = "#080f1d"; ctx.fillRect(0, 0, w, h);

    ctx.save();
    ctx.beginPath(); ctx.rect(pad.l, pad.t, pw, ph); ctx.clip();

    for (let k = 15; k < kMax; k += 15) {
      ctx.strokeStyle = "rgba(199,138,255,0.16)";
      ctx.beginPath(); ctx.moveTo(kx(k), pad.t); ctx.lineTo(kx(k), pad.t + ph); ctx.stroke();
    }
    for (let l = -10; l <= -4; l += 2) {
      ctx.strokeStyle = "rgba(199,138,255,0.16)";
      ctx.beginPath(); ctx.moveTo(pad.l, ly(l)); ctx.lineTo(pad.l + pw, ly(l)); ctx.stroke();
    }

    const kIscc = cfg.kIscc || 45;
    const kIc = cfg.kIc || 80;
    const s2 = cfg.stage2Log || -6.2;

    // Safe immunity band left of K_ISCC
    ctx.fillStyle = "rgba(46, 232, 165, 0.16)";
    ctx.fillRect(pad.l, pad.t, kx(kIscc) - pad.l, ph);
    // Stage III fast fracture band right of K_IC
    ctx.fillStyle = "rgba(255, 71, 105, 0.22)";
    ctx.fillRect(kx(kIc), pad.t, pad.l + pw - kx(kIc), ph);

    // 3-Stage Curve (Purple/Cyan)
    ctx.strokeStyle = "#38d6ff"; ctx.lineWidth = compact ? 2.5 : 3.2;
    ctx.beginPath();
    ctx.moveTo(kx(kIscc), ly(-10.8));
    ctx.quadraticCurveTo(kx(kIscc + 4), ly(s2), kx(kIscc + 12), ly(s2));
    ctx.lineTo(kx(Math.max(kIscc + 13, kIc - 5)), ly(s2));
    ctx.quadraticCurveTo(kx(kIc - 1), ly(s2), kx(kIc), ly(-3.1));
    ctx.stroke();

    // Dashed K_ISCC & K_IC
    ctx.setLineDash([5, 4]);
    ctx.strokeStyle = "#2ee8a5"; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(kx(kIscc), pad.t); ctx.lineTo(kx(kIscc), pad.t + ph); ctx.stroke();
    ctx.strokeStyle = "#ff4769";
    ctx.beginPath(); ctx.moveTo(kx(kIc), pad.t); ctx.lineTo(kx(kIc), pad.t + ph); ctx.stroke();
    ctx.setLineDash([]);

    // Stage labels
    ctx.font = `bold ${compact ? 9 : 11}px SF Mono, monospace`;
    ctx.fillStyle = "#6ef7c7"; ctx.textAlign = "center";
    ctx.fillText("IMMUNE", kx(kIscc * 0.5), ly(-8.2));
    drawRichText(ctx, `K_{ISCC}=${kIscc.toFixed(0)}`, kx(kIscc), pad.t + 12, "center");
    ctx.fillStyle = "#38d6ff";
    ctx.fillText("STAGE II PLATEAU", kx((kIscc + kIc) * 0.5), ly(s2) - 7);
    ctx.fillStyle = "#ff9eb0";
    drawRichText(ctx, `K_{IC}=${kIc.toFixed(0)}`, kx(kIc), pad.t + 12, "center");

    // Live operating dot
    const curK = cfg.kApplied || 25;
    const curLog = curK < kIscc ? -10.5 : (curK >= kIc ? -3.3 : s2);
    ctx.fillStyle = curK < kIscc ? "#2ee8a5" : "#ff4769";
    ctx.beginPath(); ctx.arc(kx(curK), ly(curLog), compact ? 6.5 : 8.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.stroke();

    ctx.restore();

    ctx.strokeStyle = "#a78bfa"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(pad.l, pad.t); ctx.lineTo(pad.l, pad.t + ph); ctx.lineTo(pad.l + pw, pad.t + ph); ctx.stroke();

    ctx.fillStyle = "#d8c4ff"; ctx.font = `bold ${compact ? 8.8 : 11}px SF Mono, monospace`;
    ctx.textAlign = "center";
    for (let k = 0; k <= kMax; k += 15) ctx.fillText(String(k), kx(k), pad.t + ph + (compact ? 12 : 17));
    drawRichText(
      ctx,
      compact ? "K_{I} = Mode-I Stress Intensity (MPa√m)" : "K_{I} = Mode-I Crack-Tip Stress Intensity Factor (MPa√m) · Keep K_{I} < K_{ISCC}",
      pad.l + pw / 2, h - (compact ? 4 : 8), "center"
    );

    ctx.textAlign = "right";
    for (let l = -10; l <= -4; l += 2) ctx.fillText(`10${sup(l)}`, pad.l - 5, ly(l) + 3.5);
    ctx.save();
    ctx.translate(compact ? 11 : 16, pad.t + ph / 2); ctx.rotate(-Math.PI / 2);
    ctx.textAlign = "center"; ctx.fillText("da/dt (m/s)", 0, 0);
    ctx.restore();

    ctx.fillStyle = "#ffd166";
    ctx.font = `bold ${compact ? 9.2 : 12}px SF Mono, monospace`;
    drawRichText(
      ctx,
      compact ? "SCC (STRESS CORROSION CRACKING): K_{I} vs K_{ISCC}" : "STRESS CORROSION CRACKING (SCC): Crack-Tip Stress K_{I} vs Threshold K_{ISCC}",
      pad.l + 4, pad.t - (compact ? 7 : 11), "left"
    );
  }

  return { drawPourbaix, drawPolarization, drawFracture };
})();
