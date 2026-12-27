// =============================================================================
// CORROSION OPS // Fontana Virtual Labs — All 5 Real OSU MSE 5951 Labs!
//   Lab 1: OCP (E_corr vs SCE) & Galvanic Series (3.5% NaCl vs ASTM Sea Salt)
//   Lab 2: ASTM G110 Intergranular Corrosion (2024-T3 vs Alclad 2024-T3,
//          Wayne's Modified Keller's w/ HF + Weck's Stain Metallography)
//   Lab 3: H-Cell Polarization & Real Gamry Lead Wiring (Blue/Green WE,
//          White SCE RE, Red/Orange Pt CE) in 0.5M H2SO4 / 0.1M Na2SO4 / 1M NaOH
//   Lab 4: Galvanic Corrosion & Cathode/Anode Area Ratio ZRA Bench
//   Lab 5: ASTM G61 Syringe Pitting Cell (316 SS / AA7075 / Hastelloy,
//          0.6M/0.01M NaCl + 4mM NaVO3 Inhibitor + Crevice Corrosion Trap!)
// =============================================================================

(function () {
  const cv = document.getElementById("lab-cv");
  const ctx = cv.getContext("2d");
  const sCv = document.getElementById("scope-cv");
  const sctx = sCv.getContext("2d");
  const W = cv.width, H = cv.height;

  const METALS_L1 = [
    { id: "mg",  name: "Magnesium",    nacl: -1.61, sea: -1.58, col: "#94a3b8" },
    { id: "al",  name: "AA2024-T3",    nacl: -0.62, sea: -0.65, col: "#cbd5e1" },
    { id: "fe",  name: "Carbon Steel", nacl: -0.58, sea: -0.61, col: "#f97316" },
    { id: "ss",  name: "316 Stainless",nacl: -0.14, sea: -0.11, col: "#38d6ff" },
    { id: "cu",  name: "Copper",       nacl: -0.21, sea: -0.24, col: "#d97706" },
    { id: "pt",  name: "Platinum",     nacl: +0.26, sea: +0.24, col: "#e879f9" }
  ];

  const L = {
    lab: 1,
    time: 0,
    done: {},

    // Lab 1: OCP
    l1Metal: "fe",
    l1Sol: "nacl",       // "nacl" | "sea"
    l1Measured: {},      // { id: E_sce }

    // Lab 2: ASTM G110 IGC
    l2Alloy: "bare",     // "bare" (2024-T3) | "alclad" (Alclad 2024-T3)
    l2Etched: false,     // Modified Keller's w/ HF + Weck's color stain
    l2Mag: 200,          // 100..500x microscope zoom

    // Lab 3: H-Cell + Gamry Lead Wiring
    l3Wires: { we: false, re: false, ce: false },
    l3Sol: "h2so4",      // "h2so4" | "na2so4" | "naoh"
    l3Sweeping: false,
    l3SweepPct: 0,       // 0..1 (-0.8 V -> +1.8 V SCE)

    // Lab 4: Galvanic Area Ratio ZRA
    l4Anode: "fe",       // "fe" | "al"
    l4Cathode: "cu",     // "cu" | "ss"
    l4Ratio: 1,          // 1..10 (Ac/Aa)

    // Lab 5: ASTM G61 Syringe Pitting Cell
    l5Alloy: "ss316",    // "ss316" | "aa7075" | "hast"
    l5Sol: "06m",        // "06m" | "001m" | "vanadate" (0.6M NaCl + 4mM NaVO3)
    l5TipMm: 1.0,        // 0.0 .. 2.0 mm (<= 0.25 mm triggers Crevice Trap: -150 mV Epit!)
    l5Scanning: false,
    l5ScanPct: 0
  };

  function say(html) { document.getElementById("comms-msg").innerHTML = html; }
  function markDone(n) {
    L.done[n] = true;
    document.getElementById("lab-done-count").textContent = `${Object.keys(L.done).length} / 5`;
  }

  window.toggleAudio = function () {
    const next = !CorrAudio.isEnabled();
    CorrAudio.setEnabled(next);
    const b = document.getElementById("btn-audio");
    b.textContent = next ? "AUDIO: ON" : "AUDIO: OFF";
    b.classList.toggle("off", !next);
  };

  window.selectLab = function (n) {
    L.lab = n;
    CorrAudio.sfxView();
    for (let i = 1; i <= 5; i++) {
      document.getElementById("lt-" + i).classList.toggle("active", i === n);
    }
    const msgs = {
      1: "<b>Lab 1 — Open-Circuit Potential (OCP) &amp; Galvanic Series:</b> Dip coupons into the two-beaker Luggin salt bridge against an SCE reference electrode to measure real <b>E<sub>corr</sub></b> in 3.5% NaCl vs. ASTM Sea Salt!",
      2: "<b>Lab 2 — ASTM G110 Intergranular Corrosion:</b> Compare bare <b>AA2024-T3</b> against <b>Alclad 2024-T3</b>. Swab Wayne's Modified Keller's (HF) + Weck's color stain and zoom the optical microscope to 500×!",
      3: "<b>Lab 3 — H-Cell Polarization &amp; Gamry Wiring:</b> Connect the real color-coded Gamry leads (<b>Blue+Green → Fe WE</b>, <b>White → SCE RE</b>, <b>Red+Orange → Pt CE</b>), pick an electrolyte, and sweep to <b>+1.8 V SCE</b>!",
      4: "<b>Lab 4 — Galvanic Couple &amp; Area Ratio ZRA:</b> Couple an active anode to a noble cathode and slide <b>A<sub>c</sub>/A<sub>a</sub></b> from 1:1 to 10:1 to watch the Zero-Resistance Ammeter current spike via <b>log I = log i + log A</b>!",
      5: "<b>Lab 5 — ASTM G61 Syringe Pitting Cell:</b> Test <b>316 SS</b>, <b>AA7075</b>, or <b>Hastelloy</b> with or without <b>4 mM NaVO<sub>3</sub></b> vanadate inhibitor. <i>CAREFUL:</i> Lowering the syringe tip ≤ 0.25 mm triggers the Fontana <b>Crevice Corrosion Trap</b> (−150 mV E<sub>pit</sub>)!"
    };
    say(msgs[n]);
    renderWorkBay();
  };

  // ── LAB 1 ACTIONS ──
  window.l1Dip = function (id) {
    L.l1Metal = id;
    const m = METALS_L1.find(x => x.id === id);
    const e = L.l1Sol === "nacl" ? m.nacl : m.sea;
    L.l1Measured[id] = e;
    CorrAudio.sfxPick();
    say(`<b>Measured ${m.name} in ${L.l1Sol === "nacl" ? "3.5% NaCl" : "ASTM Sea Salt"}:</b> Stabilized <b>E<sub>ocp</sub> = ${e >= 0 ? "+" : ""}${e.toFixed(2)} V vs SCE</b>! Measure at least 4 metals to complete your Galvanic Series.`);
    if (Object.keys(L.l1Measured).length >= 4) {
      markDone(1);
      if (window.CorrChars && Object.keys(L.l1Measured).length === 4) {
        CorrChars.show("faraday", "<b>Splendid bench work!</b> Your Galvanic Series spans Magnesium (−1.61 V) to Platinum (+0.26 V SCE) — remember, the more negative metal becomes the sacrificial anode!", "cheer", 6000);
      }
    }
    renderWorkBay();
  };
  window.l1SetSol = function (s) { L.l1Sol = s; CorrAudio.sfxPick(); renderWorkBay(); };

  // ── LAB 2 ACTIONS ──
  window.l2SetAlloy = function (a) { L.l2Alloy = a; CorrAudio.sfxPick(); renderWorkBay(); };
  window.l2Etch = function () {
    L.l2Etched = true;
    CorrAudio.sfxLockChime();
    markDone(2);
    say(L.l2Alloy === "bare"
      ? "<b>Modified Keller's (HF) + Weck's Stain applied!</b> Zoom to 400×–500×: dark intergranular corrosion fissures race right along Cu-depleted pancake grain boundaries in bare 2024-T3!"
      : "<b>Alclad 2024-T3 Etched &amp; Stained!</b> Look at the cladding boundary: pure Al cladding (<b>−0.76 V SCE</b>) sacrificially protects the 2024-T3 core (<b>−0.60 V SCE</b>), arresting every pit horizontally at the interface!");
    renderWorkBay();
  };
  window.l2SetMag = function (v) { L.l2Mag = parseInt(v, 10); renderWorkBay(); };

  // ── LAB 3 ACTIONS ──
  window.l3Connect = function (pin) {
    L.l3Wires[pin] = !L.l3Wires[pin];
    CorrAudio.sfxPick();
    const ok = L.l3Wires.we && L.l3Wires.re && L.l3Wires.ce;
    if (ok) {
      CorrAudio.sfxLockChime();
      say("<b>Gamry Potentiostat Wired Correctly!</b> Blue+Green → Fe WE, White → SCE RE, Red+Orange → Pt Mesh CE. Pick <b>0.5 M H<sub>2</sub>SO<sub>4</sub></b> and hit <b>▶ Sweep Potential</b> to watch the active → passive → transpassive transition!");
    }
    renderWorkBay();
  };
  window.l3SetSol = function (s) { L.l3Sol = s; L.l3SweepPct = 0; L.l3Sweeping = false; CorrAudio.sfxPick(); renderWorkBay(); };
  window.l3Sweep = function () {
    if (!(L.l3Wires.we && L.l3Wires.re && L.l3Wires.ce)) {
      CorrAudio.sfxDeny();
      say("<b>Open Circuit Fault!</b> Connect ALL THREE Gamry leads first (Blue+Green WE, White SCE RE, Red+Orange Pt CE)!");
      return;
    }
    L.l3Sweeping = true; L.l3SweepPct = 0;
    CorrAudio.sfxProcess();
    markDone(3);
    say(`<b>Scanning Fe in ${L.l3Sol === "h2so4" ? "0.5 M H₂SO₄" : L.l3Sol === "naoh" ? "1.0 M NaOH" : "0.1 M Na₂SO₄"} (−0.8 → +1.8 V SCE)!</b> Watch the active nose, mass-transport limit, sudden passive drop, and transpassive O₂ bubbles!`);
    renderWorkBay();
  };

  // ── LAB 4 ACTIONS ──
  window.l4Set = function (k, v) {
    L[k] = k === "l4Ratio" ? parseInt(v, 10) : v;
    CorrAudio.sfxPick();
    if (L.l4Ratio >= 6) markDone(4);
    renderWorkBay();
  };

  // ── LAB 5 ACTIONS ──
  window.l5Set = function (k, v) {
    L[k] = k === "l5TipMm" ? parseFloat(v) : v;
    L.l5Scanning = false; L.l5ScanPct = 0;
    CorrAudio.sfxPick();
    if (k === "l5TipMm" && L.l5TipMm <= 0.25) {
      CorrAudio.sfxDeny();
      say("<b>⚠ FONTANA SYRINGE CREVICE TRAP!</b> Pressing the syringe tip ≤ 0.25 mm onto the metal traps stagnant acidic Cl⁻ under the silicone rim — <b>dropping E<sub>pit</sub> by −150 mV!</b>");
      if (window.CorrChars) {
        CorrChars.show("gremlin", "<b>HEHEHE! You squished the syringe tip onto the coupon!</b> Welcome to the Crevice Corrosion Trap — E<sub>pit</sub> just plunged 150 mV!", "panic", 5200);
      }
    }
    renderWorkBay();
  };
  window.l5RunCPP = function () {
    L.l5Scanning = true; L.l5ScanPct = 0;
    CorrAudio.sfxProcess();
    markDone(5);
    say(`<b>Running ASTM G61 Cyclic Potentiodynamic Polarization (CPP)</b> on <b>${L.l5Alloy.toUpperCase()}</b>! Forward scan hunts E<sub>pit</sub>, reverse scan measures E<sub>rp</sub> hysteresis!`);
    renderWorkBay();
  };

  function getL5Epit() {
    let base = L.l5Alloy === "hast" ? 0.92 : L.l5Alloy === "ss316" ? 0.34 : -0.68;
    if (L.l5Sol === "001m") base += 0.22;
    if (L.l5Sol === "vanadate") base += 0.31; // 4 mM NaVO3 vanadate inhibitor raises Epit!
    if (L.l5TipMm <= 0.25) base -= 0.15;      // Crevice trap!
    return base;
  }

  function renderWorkBay() {
    const wb = document.getElementById("work-bay");
    if (L.lab === 1) {
      wb.innerHTML = `
        <div class="bay-hdr"><span>LAB 1 · DIP COUPONS INTO TWO-BEAKER LUGGIN SALT BRIDGE</span><span>${Object.keys(L.l1Measured).length}/6 MEASURED</span></div>
        <div class="ctrl-grid">
          <div class="ctrl-card">
            <div class="ctrl-top"><span>1. ELECTROLYTE BEAKER</span><span>${L.l1Sol==='nacl'?'3.5% NaCl':'ASTM Sea Salt'}</span></div>
            <div style="display:flex;gap:5px;">
              <button class="tactile-btn ${L.l1Sol==='nacl'?'good':''}" style="flex:1;padding:5px;font-size:9.5px;" onclick="l1SetSol('nacl')">3.5% NaCl</button>
              <button class="tactile-btn ${L.l1Sol==='sea'?'good':''}" style="flex:1;padding:5px;font-size:9.5px;" onclick="l1SetSol('sea')">ASTM Sea Salt</button>
            </div>
          </div>
          <div class="ctrl-card cyan">
            <div class="ctrl-top"><span>2. REFERENCE ELECTRODE</span><span>SCE (+0.242 V SHE)</span></div>
            <div style="font-size:10px;color:#cfe2ff;font-family:var(--mono);">Saturated Calomel Electrode linked via KCl agar Luggin capillary bridge.</div>
          </div>
        </div>
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:4px;">
          ${METALS_L1.map(m => {
            const meas = L.l1Measured[m.id];
            return `<button class="tactile-btn ${L.l1Metal===m.id?'active':''} ${meas!==undefined?'good':''}" style="padding:7px 5px;font-size:10px;" onclick="l1Dip('${m.id}')">
              <b>${m.name}</b><br><span style="font-size:9px;color:${meas!==undefined?'#ffd166':'#94a3b8'};">${meas!==undefined ? (meas>=0?'+':'')+meas.toFixed(2)+' V' : 'Click to Dip'}</span>
            </button>`;
          }).join("")}
        </div>
      `;
    } else if (L.lab === 2) {
      wb.innerHTML = `
        <div class="bay-hdr"><span>LAB 2 · ASTM G110 INTERGRANULAR CORROSION METALLOGRAPHY</span><span>MAG: ${L.l2Mag}×</span></div>
        <div class="ctrl-grid">
          <div class="ctrl-card">
            <div class="ctrl-top"><span>1. ALUMINUM COUPON</span><span>${L.l2Alloy==='alclad'?'SACRIFICIAL CLAD':'UNCLAD CORE'}</span></div>
            <div style="display:flex;gap:5px;">
              <button class="tactile-btn ${L.l2Alloy==='bare'?'active':''}" style="flex:1;padding:6px;font-size:9.5px;" onclick="l2SetAlloy('bare')">Bare 2024-T3</button>
              <button class="tactile-btn ${L.l2Alloy==='alclad'?'good':''}" style="flex:1;padding:6px;font-size:9.5px;" onclick="l2SetAlloy('alclad')">Alclad 2024-T3</button>
            </div>
          </div>
          <div class="ctrl-card warm">
            <div class="ctrl-top"><span>2. METALLOGRAPHIC ETCH</span><span>${L.l2Etched?'STAINED!':'AS-POLISHED'}</span></div>
            <button class="cta-glow" style="padding:7px;font-size:10.5px;" onclick="l2Etch()">🧪 Swab Keller's (HF) + Weck's Stain</button>
          </div>
        </div>
        <div class="ctrl-card cyan" style="margin-top:4px;">
          <div class="ctrl-top"><span>3. OPTICAL MICROSCOPE OBJECTIVE ZOOM</span><span>${L.l2Mag}× MAGNIFICATION</span></div>
          <input type="range" min="100" max="500" step="25" value="${L.l2Mag}" oninput="l2SetMag(this.value)" style="width:100%;accent-color:#38d6ff;" />
          <div style="font-size:10px;color:#cfe2ff;font-family:var(--mono);">Pure Al cladding (−0.76 V SCE) is 160 mV more active than the 2024-T3 core (−0.60 V SCE), halting intergranular fissures right at the interface!</div>
        </div>
      `;
    } else if (L.lab === 3) {
      wb.innerHTML = `
        <div class="bay-hdr"><span>LAB 3 · GAMRY H-CELL LEAD WIRING &amp; POTENTIODYNAMIC SCAN</span><span>${L.l3Sweeping?Math.round(L.l3SweepPct*100)+'%':'READY'}</span></div>
        <div class="ctrl-grid">
          <div class="ctrl-card">
            <div class="ctrl-top"><span>1. WIRE GAMRY LEADS</span><span>${(L.l3Wires.we&&L.l3Wires.re&&L.l3Wires.ce)?'3/3 LOCKED':'CLICK ALL 3'}</span></div>
            <div style="display:flex;gap:4px;flex-wrap:wrap;">
              <button class="tactile-btn ${L.l3Wires.we?'good':''}" style="flex:1;padding:5px;font-size:9px;" onclick="l3Connect('we')">${L.l3Wires.we?'✓ ':''}Blue+Grn→Fe WE</button>
              <button class="tactile-btn ${L.l3Wires.re?'good':''}" style="flex:1;padding:5px;font-size:9px;" onclick="l3Connect('re')">${L.l3Wires.re?'✓ ':''}White→SCE RE</button>
              <button class="tactile-btn ${L.l3Wires.ce?'good':''}" style="flex:1;padding:5px;font-size:9px;" onclick="l3Connect('ce')">${L.l3Wires.ce?'✓ ':''}Red+Org→Pt CE</button>
            </div>
          </div>
          <div class="ctrl-card cyan">
            <div class="ctrl-top"><span>2. H-CELL ELECTROLYTE</span><span>${L.l3Sol.toUpperCase()}</span></div>
            <div style="display:flex;gap:4px;">
              <button class="tactile-btn ${L.l3Sol==='h2so4'?'active':''}" style="flex:1;padding:5px;font-size:9.2px;" onclick="l3SetSol('h2so4')">0.5M H₂SO₄</button>
              <button class="tactile-btn ${L.l3Sol==='na2so4'?'active':''}" style="flex:1;padding:5px;font-size:9.2px;" onclick="l3SetSol('na2so4')">0.1M Na₂SO₄</button>
              <button class="tactile-btn ${L.l3Sol==='naoh'?'active':''}" style="flex:1;padding:5px;font-size:9.2px;" onclick="l3SetSol('naoh')">1.0M NaOH</button>
            </div>
          </div>
        </div>
        <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:center;">
          <span style="font-family:var(--mono);font-size:9.6px;color:#cfe2ff;">Scan −0.8 → +1.8 V SCE to observe Active Nose → Mass-Transport → Passivity → Transpassive O₂!</span>
          <button class="cta-glow" onclick="l3Sweep()">▶ SWEEP H-CELL POTENTIAL</button>
        </div>
      `;
    } else if (L.lab === 4) {
      wb.innerHTML = `
        <div class="bay-hdr"><span>LAB 4 · GALVANIC CORROSION &amp; CATHODE/ANODE AREA RATIO ZRA</span><span>A<sub>c</sub>/A<sub>a</sub> = ${L.l4Ratio}:1</span></div>
        <div class="ctrl-grid">
          <div class="ctrl-card">
            <div class="ctrl-top"><span>1. COUPLED ANODE / CATHODE</span><span>ZRA MODE</span></div>
            <div style="display:flex;gap:4px;">
              <button class="tactile-btn ${L.l4Anode==='fe'?'active':''}" style="flex:1;padding:5px;font-size:9.3px;" onclick="l4Set('l4Anode','fe')">Anode: Carbon Steel</button>
              <button class="tactile-btn ${L.l4Anode==='al'?'active':''}" style="flex:1;padding:5px;font-size:9.3px;" onclick="l4Set('l4Anode','al')">Anode: AA2024 Al</button>
            </div>
            <div style="display:flex;gap:4px;">
              <button class="tactile-btn ${L.l4Cathode==='cu'?'active':''}" style="flex:1;padding:5px;font-size:9.3px;" onclick="l4Set('l4Cathode','cu')">Cathode: Copper</button>
              <button class="tactile-btn ${L.l4Cathode==='ss'?'active':''}" style="flex:1;padding:5px;font-size:9.3px;" onclick="l4Set('l4Cathode','ss')">Cathode: 316 SS</button>
            </div>
          </div>
          <div class="ctrl-card warm">
            <div class="ctrl-top"><span>2. CATHODE AREA MULTIPLIER</span><span>${L.l4Ratio}:1 RATIO</span></div>
            <input type="range" min="1" max="10" step="1" value="${L.l4Ratio}" oninput="l4Set('l4Ratio',this.value)" style="width:100%;accent-color:#ffaa33;" />
            <div style="font-size:10px;color:#cfe2ff;font-family:var(--mono);">log I<sub>c</sub> = log i<sub>c</sub> + log(${L.l4Ratio}) → shifts cathodic line right by <b>+${Math.log10(L.l4Ratio).toFixed(2)} decades</b>!</div>
          </div>
        </div>
      `;
    } else {
      const epit = getL5Epit();
      const crev = L.l5TipMm <= 0.25;
      wb.innerHTML = `
        <div class="bay-hdr"><span>LAB 5 · ASTM G61 SYRINGE PITTING CELL &amp; VANADATE INHIBITOR</span><span style="color:${crev?'var(--danger)':'var(--teal)'};">${crev?'⚠ CREVICE TRAP!':'DROPLET CLEAR'}</span></div>
        <div class="ctrl-grid">
          <div class="ctrl-card">
            <div class="ctrl-top"><span>1. TEST ALLOY</span><span>E<sub>pit</sub> = ${epit>=0?'+':''}${epit.toFixed(2)} V</span></div>
            <div style="display:flex;gap:4px;">
              <button class="tactile-btn ${L.l5Alloy==='ss316'?'active':''}" style="flex:1;padding:5px;font-size:9.2px;" onclick="l5Set('l5Alloy','ss316')">316 SS</button>
              <button class="tactile-btn ${L.l5Alloy==='aa7075'?'active':''}" style="flex:1;padding:5px;font-size:9.2px;" onclick="l5Set('l5Alloy','aa7075')">AA7075</button>
              <button class="tactile-btn ${L.l5Alloy==='hast'?'good':''}" style="flex:1;padding:5px;font-size:9.2px;" onclick="l5Set('l5Alloy','hast')">Hastelloy</button>
            </div>
          </div>
          <div class="ctrl-card cyan">
            <div class="ctrl-top"><span>2. SYRINGE ELECTROLYTE</span><span>Cl⁻ / NaVO₃</span></div>
            <div style="display:flex;gap:4px;">
              <button class="tactile-btn ${L.l5Sol==='06m'?'active':''}" style="flex:1;padding:5px;font-size:8.8px;" onclick="l5Set('l5Sol','06m')">0.6M NaCl</button>
              <button class="tactile-btn ${L.l5Sol==='001m'?'active':''}" style="flex:1;padding:5px;font-size:8.8px;" onclick="l5Set('l5Sol','001m')">0.01M NaCl</button>
              <button class="tactile-btn ${L.l5Sol==='vanadate'?'good':''}" style="flex:1;padding:5px;font-size:8.8px;" onclick="l5Set('l5Sol','vanadate')">+4mM NaVO₃</button>
            </div>
          </div>
        </div>
        <div style="display:flex;align-items:center;gap:10px;margin-top:2px;">
          <div style="flex:1;font-family:var(--mono);font-size:9.8px;color:${crev?'var(--danger)':'#cfe2ff'};">
            Syringe Tip Gap: <b>${L.l5TipMm.toFixed(2)} mm</b> ${crev ? "(CREVICE TRAP: −150 mV E_pit!)" : "(Safe hanging droplet)"}
            <input type="range" min="0.05" max="2.0" step="0.05" value="${L.l5TipMm}" oninput="l5Set('l5TipMm',this.value)" style="width:100%;accent-color:${crev?'#ff4769':'#2ee8a5'};" />
          </div>
          <button class="cta-glow" style="white-space:nowrap;" onclick="l5RunCPP()">▶ RUN ASTM G61 CPP</button>
        </div>
      `;
    }
  }

  function drawMainCanvas() {
    ctx.clearRect(0, 0, W, H);
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, "#0b1830"); bg.addColorStop(1, "#060d1c");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    // Lab bench tabletop
    ctx.fillStyle = "#1a2338"; ctx.fillRect(0, 388, W, 72);
    ctx.strokeStyle = "rgba(46,232,165,0.45)"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, 388); ctx.lineTo(W, 388); ctx.stroke();

    if (L.lab === 1) {
      // LAB 1: TWO-BEAKER OCP + LUGGIN SALT BRIDGE + GAMRY VOLTMETER
      const m = METALS_L1.find(x => x.id === L.l1Metal);
      const e = L.l1Sol === "nacl" ? m.nacl : m.sea;

      // Left Beaker (Test Electrolyte + Metal Coupon)
      ctx.fillStyle = "rgba(56, 214, 255, 0.22)"; ctx.fillRect(210, 210, 220, 174);
      ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 3; ctx.strokeRect(210, 175, 220, 212);
      ctx.fillStyle = m.col; ctx.fillRect(262, 148, 34, 175);
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 1.5; ctx.strokeRect(262, 148, 34, 175);
      ctx.fillStyle = "#fff"; ctx.font = "bold 12px 'SF Mono', monospace"; ctx.textAlign = "center";
      ctx.fillText(m.name.toUpperCase(), 279, 138);
      ctx.fillStyle = "#38d6ff"; ctx.fillText(L.l1Sol === "nacl" ? "3.5% NaCl" : "ASTM Sea Salt", 320, 368);

      // Right Beaker (Saturated KCl + SCE Reference Electrode)
      ctx.fillStyle = "rgba(199, 138, 255, 0.2)"; ctx.fillRect(540, 210, 200, 174);
      ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 3; ctx.strokeRect(540, 175, 200, 212);
      ctx.fillStyle = "#e2e8f0"; ctx.fillRect(630, 130, 22, 190);
      ctx.fillStyle = "#ffd166"; ctx.fillText("SCE REFERENCE", 641, 120);
      ctx.fillStyle = "#c78aff"; ctx.fillText("Sat. KCl", 640, 368);

      // Glass U-Tube KCl Agar Salt Bridge!
      ctx.strokeStyle = "rgba(226, 232, 240, 0.85)"; ctx.lineWidth = 14; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(370, 290); ctx.lineTo(370, 148); ctx.quadraticCurveTo(475, 118, 578, 148); ctx.lineTo(578, 290);
      ctx.stroke();
      ctx.strokeStyle = "rgba(46, 232, 165, 0.45)"; ctx.lineWidth = 6; ctx.stroke();
      ctx.fillStyle = "#2ee8a5"; ctx.fillText("KCl AGAR SALT BRIDGE", 475, 112);

      // High-Impedance Voltmeter Box
      ctx.fillStyle = "#0e172a"; ctx.fillRect(830, 145, 360, 195);
      ctx.strokeStyle = "#2ee8a5"; ctx.lineWidth = 2.5; ctx.strokeRect(830, 145, 360, 195);
      ctx.fillStyle = "#ffd166"; ctx.font = "bold 12px 'SF Mono', monospace";
      ctx.fillText("HIGH-Z DIGITAL VOLTMETER (>10¹⁰ Ω)", 1010, 174);
      ctx.fillStyle = "#2ee8a5"; ctx.font = "bold 46px 'SF Mono', monospace";
      ctx.fillText(`${e >= 0 ? "+" : ""}${e.toFixed(2)} V`, 1010, 244);
      ctx.fillStyle = "#cfe2ff"; ctx.font = "bold 12px 'SF Mono', monospace";
      ctx.fillText(`vs. SCE  (${(e + 0.242 >= 0 ? "+" : "")}${(e + 0.242).toFixed(2)} V vs SHE)`, 1010, 282);
      ctx.fillStyle = e < -0.5 ? "#ff7058" : "#38d6ff";
      ctx.fillText(e < -0.5 ? "ACTIVE / ANODIC END OF SERIES" : "NOBLE / CATHODIC END OF SERIES", 1010, 314);

      document.getElementById("lh-title").textContent = "MSE 5951 LAB 1 // OCP & GALVANIC SERIES";
      document.getElementById("lh-v1").textContent = `E_ocp = ${e >= 0 ? "+" : ""}${e.toFixed(2)} V vs SCE`;
      document.getElementById("lh-v2").textContent = `Electrolyte: ${L.l1Sol === "nacl" ? "3.5% NaCl" : "ASTM Sea Salt"} · Luggin Bridge`;
      document.getElementById("t1-lbl").textContent = "COUPON"; document.getElementById("t1-val").textContent = m.name;
      document.getElementById("t2-lbl").textContent = "E vs SCE"; document.getElementById("t2-val").textContent = `${e>=0?'+':''}${e.toFixed(2)} V`;
      document.getElementById("t3-lbl").textContent = "SERIES"; document.getElementById("t3-val").textContent = `${Object.keys(L.l1Measured).length}/6`;
    } else if (L.lab === 2) {
      // LAB 2: ASTM G110 INTERGRANULAR CORROSION MICROSCOPE VIEWPORT!
      const cx = 440, cy = 230, r = 178;
      ctx.save();
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.clip();
      // Background metallography field (color-tinted by Weck's stain when etched!)
      ctx.fillStyle = L.l2Etched ? "#1e293b" : "#94a3b8";
      ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

      // Draw rolled "pancake" aluminum grains scaled by L.l2Mag!
      const scale = L.l2Mag / 200;
      const rowH = 18 * scale;
      for (let row = -12; row <= 12; row++) {
        const y = cy + row * rowH;
        const inClad = L.l2Alloy === "alclad" && y < cy - 55;
        if (L.l2Etched) {
          ctx.fillStyle = inClad ? "#bae6fd" : (row % 2 === 0 ? "#c084fc" : "#60a5fa");
          ctx.globalAlpha = 0.55;
          ctx.fillRect(cx - r, y, r * 2, rowH - 1.5);
          ctx.globalAlpha = 1;
        }
        ctx.strokeStyle = L.l2Etched ? "#0f172a" : "rgba(30,41,59,0.22)";
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(cx - r, y); ctx.lineTo(cx + r, y); ctx.stroke();
      }

      // Cladding interface line if Alclad!
      if (L.l2Alloy === "alclad") {
        ctx.strokeStyle = "#2ee8a5"; ctx.lineWidth = 3; ctx.setLineDash([7, 5]);
        ctx.beginPath(); ctx.moveTo(cx - r, cy - 55); ctx.lineTo(cx + r, cy - 55); ctx.stroke();
        ctx.setLineDash([]);
        // Wide shallow sacrificial pit arrested at interface!
        ctx.fillStyle = "#090d16";
        ctx.beginPath(); ctx.ellipse(cx, cy - 78, 85, 22, 0, 0, Math.PI * 2); ctx.fill();
      } else {
        // Deep branching Intergranular Corrosion (IGC) fissures penetrating bare 2024-T3!
        ctx.strokeStyle = "#020617"; ctx.lineWidth = 4 * scale;
        ctx.beginPath();
        ctx.moveTo(cx - 25, cy - r);
        ctx.lineTo(cx - 18, cy - 60); ctx.lineTo(cx + 28, cy - 30); ctx.lineTo(cx + 15, cy + 40); ctx.lineTo(cx + 55, cy + 95);
        ctx.moveTo(cx - 18, cy - 60); ctx.lineTo(cx - 75, cy - 10); ctx.lineTo(cx - 60, cy + 75);
        ctx.stroke();
      }
      ctx.restore();

      ctx.strokeStyle = "#2ee8a5"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();

      // Right side explanation card
      ctx.fillStyle = "rgba(10,20,42,0.9)"; ctx.strokeStyle = "rgba(56,214,255,0.55)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.roundRect(675, 115, 560, 240, 14); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#ffd166"; ctx.font = "bold 13px 'SF Mono', monospace"; ctx.textAlign = "left";
      ctx.fillText(`ASTM G110 METALLOGRAPHY // ${L.l2Alloy === "alclad" ? "ALCLAD 2024-T3" : "BARE 2024-T3"} (${L.l2Mag}×)`, 695, 145);
      ctx.fillStyle = "#e2e8f0"; ctx.font = "12px 'Avenir Next', sans-serif";
      const lines = L.l2Alloy === "alclad"
        ? [
            "• Pure Al cladding layer E_corr = −0.76 V SCE (anodic / sacrificial)",
            "• AA2024-T3 core alloy E_corr = −0.60 V SCE (cathodically protected!)",
            "• When a pit reaches the 160 mV interface, attack spreads sideways",
            "  in the cladding instead of cracking down grain boundaries!"
          ]
        : [
            "• θ-phase (Al₂Cu) precipitates along pancake grain boundaries",
            "• Adjacent Cu-depleted zone becomes strongly anodic vs. grain interior",
            "• In NaCl + H₂O₂ (ASTM G110), deep dark IGC fissures race inward,",
            "  destroying fatigue strength even with tiny surface weight loss!"
          ];
      lines.forEach((ln, i) => ctx.fillText(ln, 695, 185 + i * 32));

      document.getElementById("lh-title").textContent = "MSE 5951 LAB 2 // ASTM G110 IGC";
      document.getElementById("lh-v1").textContent = L.l2Alloy === "alclad" ? "ALCLAD: ARRESTED AT CLAD" : "BARE 2024-T3: DEEP IGC!";
      document.getElementById("lh-v2").textContent = `Zoom: ${L.l2Mag}× · ${L.l2Etched ? "Keller's (HF) + Weck's Stained" : "As-Polished"}`;
      document.getElementById("t1-lbl").textContent = "SPECIMEN"; document.getElementById("t1-val").textContent = L.l2Alloy === "alclad" ? "Alclad 2024" : "Bare 2024";
      document.getElementById("t2-lbl").textContent = "ZOOM"; document.getElementById("t2-val").textContent = L.l2Mag + "×";
      document.getElementById("t3-lbl").textContent = "ETCH"; document.getElementById("t3-val").textContent = L.l2Etched ? "Keller+Weck" : "Polished";
    } else if (L.lab === 3) {
      // LAB 3: H-CELL + GAMRY POTENTIOSTAT COLOR-CODED LEAD WIRING!
      // H-Cell glass chambers
      ctx.fillStyle = "rgba(56,214,255,0.22)";
      ctx.fillRect(210, 200, 170, 184); ctx.fillRect(460, 200, 170, 184); ctx.fillRect(380, 265, 80, 44);
      ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 3;
      ctx.strokeRect(210, 170, 170, 216); ctx.strokeRect(460, 170, 170, 216);

      // 3 Electrodes: Fe WE (left), SCE RE (mid-left), Pt CE (right)
      ctx.fillStyle = "#f97316"; ctx.fillRect(255, 130, 24, 195);
      ctx.fillStyle = "#f8fafc"; ctx.fillRect(325, 130, 18, 185);
      ctx.fillStyle = "#e879f9"; ctx.fillRect(535, 130, 22, 195);

      ctx.font = "bold 11px 'SF Mono', monospace"; ctx.textAlign = "center";
      ctx.fillStyle = "#ffaa33"; ctx.fillText("Fe WE", 267, 122);
      ctx.fillStyle = "#ffffff"; ctx.fillText("SCE RE", 334, 122);
      ctx.fillStyle = "#e879f9"; ctx.fillText("Pt CE", 546, 122);

      // Gamry Potentiostat Chassis on Right
      ctx.fillStyle = "#111c36"; ctx.fillRect(790, 145, 360, 205);
      ctx.strokeStyle = "#38d6ff"; ctx.lineWidth = 2.5; ctx.strokeRect(790, 145, 360, 205);
      ctx.fillStyle = "#ffd166"; ctx.fillText("GAMRY INTERFACE 1010E POTENTIOSTAT", 970, 174);

      // Animated Color-Coded Gamry Wires when connected!
      const drawWire = (on, x1, y1, x2, y2, col, lbl) => {
        ctx.strokeStyle = on ? col : "rgba(148,163,184,0.22)";
        ctx.lineWidth = on ? 4 : 2;
        ctx.setLineDash(on ? [] : [5, 5]);
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo((x1 + x2) / 2, 60, x2, y2); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = on ? col : "#64748b"; ctx.fillText(lbl, x2 + 62, y2 + 4);
      };
      drawWire(L.l3Wires.we, 267, 130, 810, 212, "#2ee8a5", "BLUE+GRN (WE)");
      drawWire(L.l3Wires.re, 334, 130, 810, 254, "#ffffff", "WHITE (RE)");
      drawWire(L.l3Wires.ce, 546, 130, 810, 296, "#ff7058", "RED+ORG (CE)");

      // Transpassive O2 bubbles at high potential!
      if (L.l3SweepPct > 0.72) {
        ctx.fillStyle = "rgba(186,230,253,0.75)";
        for (let b = 0; b < 10; b++) {
          ctx.beginPath();
          ctx.arc(267 + Math.sin(L.time * 8 + b) * 14, 310 - ((L.time * 90 + b * 25) % 130), 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      const curE = -0.8 + L.l3SweepPct * 2.6;
      document.getElementById("lh-title").textContent = "MSE 5951 LAB 3 // H-CELL POLARIZATION";
      document.getElementById("lh-v1").textContent = `Applied E = ${curE >= 0 ? "+" : ""}${curE.toFixed(2)} V vs SCE`;
      document.getElementById("lh-v2").textContent = `Electrolyte: ${L.l3Sol.toUpperCase()} · Gamry 3-Electrode`;
      document.getElementById("t1-lbl").textContent = "WIRING"; document.getElementById("t1-val").textContent = `${(L.l3Wires.we?1:0)+(L.l3Wires.re?1:0)+(L.l3Wires.ce?1:0)}/3 OK`;
      document.getElementById("t2-lbl").textContent = "E APPLIED"; document.getElementById("t2-val").textContent = `${curE>=0?'+':''}${curE.toFixed(2)} V`;
      document.getElementById("t3-lbl").textContent = "REGIME";
      document.getElementById("t3-val").textContent = curE < 0.0 ? "ACTIVE" : curE < 1.15 ? "PASSIVE!" : "TRANSPASS.";
    } else if (L.lab === 4) {
      // LAB 4: GALVANIC COUPLE + AREA RATIO ZRA BENCH
      const anodeW = 46;
      const cathW = 36 + L.l4Ratio * 14;
      ctx.fillStyle = "rgba(56,214,255,0.2)"; ctx.fillRect(190, 200, 520, 185);
      ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 3; ctx.strokeRect(190, 165, 520, 222);

      // Anode coupon (fixed area 1x)
      ctx.fillStyle = "#ff7058"; ctx.fillRect(250, 130, anodeW, 195);
      ctx.fillStyle = "#fff"; ctx.font = "bold 11px 'SF Mono', monospace"; ctx.textAlign = "center";
      ctx.fillText(`ANODE (${L.l4Anode.toUpperCase()}) 1×`, 250 + anodeW / 2, 120);

      // Cathode coupon (scales physically with Area Ratio 1x..10x!)
      ctx.fillStyle = L.l4Cathode === "cu" ? "#d97706" : "#38d6ff";
      ctx.fillRect(430, 130, cathW, 195);
      ctx.fillStyle = "#fff";
      ctx.fillText(`CATHODE (${L.l4Cathode.toUpperCase()}) ${L.l4Ratio}× AREA`, 430 + cathW / 2, 120);

      // Animated electron arrows flowing Anode -> ZRA -> Cathode!
      ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.moveTo(273, 130); ctx.lineTo(273, 72); ctx.lineTo(430 + cathW / 2, 72); ctx.lineTo(430 + cathW / 2, 130); ctx.stroke();
      for (let e = 0; e < 5; e++) {
        const ex = 273 + ((L.time * 95 + e * 55) % (157 + cathW / 2));
        ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(ex, 72, 4.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = "#0e172a"; ctx.fillRect(350, 54, 96, 36);
      ctx.strokeStyle = "#2ee8a5"; ctx.strokeRect(350, 54, 96, 36);
      ctx.fillStyle = "#2ee8a5"; ctx.fillText("ZRA", 398, 76);

      // Live ZRA Readout Box
      const iGalv = (0.14 * Math.pow(L.l4Ratio, 0.88)).toFixed(2);
      const cr = (iGalv * 11.6).toFixed(2);
      ctx.fillStyle = "#0e172a"; ctx.fillRect(790, 150, 420, 195);
      ctx.strokeStyle = "#ffaa33"; ctx.lineWidth = 2.5; ctx.strokeRect(790, 150, 420, 195);
      ctx.fillStyle = "#ffd166"; ctx.font = "bold 12px 'SF Mono', monospace";
      ctx.fillText("ZERO-RESISTANCE AMMETER (ZRA)", 1000, 180);
      ctx.fillStyle = L.l4Ratio >= 6 ? "#ff4769" : "#2ee8a5"; ctx.font = "bold 36px 'SF Mono', monospace";
      ctx.fillText(`${iGalv} mA/cm²`, 1000, 238);
      ctx.fillStyle = "#e2e8f0"; ctx.font = "bold 12px 'SF Mono', monospace";
      ctx.fillText(`Anode Penetration Rate: ${cr} mm/yr`, 1000, 276);
      ctx.fillStyle = "#38d6ff";
      ctx.fillText(`Area Shift: +${Math.log10(L.l4Ratio).toFixed(2)} decades (log I = log i + log A)`, 1000, 310);

      document.getElementById("lh-title").textContent = "MSE 5951 LAB 4 // GALVANIC AREA RATIO";
      document.getElementById("lh-v1").textContent = `I_galv = ${iGalv} mA/cm² (${L.l4Ratio}:1)`;
      document.getElementById("lh-v2").textContent = `Couple: ${L.l4Anode.toUpperCase()} Anode / ${L.l4Cathode.toUpperCase()} Cathode (ZRA)`;
      document.getElementById("t1-lbl").textContent = "AREA RATIO"; document.getElementById("t1-val").textContent = `${L.l4Ratio}:1`;
      document.getElementById("t2-lbl").textContent = "i_galv"; document.getElementById("t2-val").textContent = `${iGalv} mA/cm²`;
      document.getElementById("t3-lbl").textContent = "ANODE CR"; document.getElementById("t3-val").textContent = `${cr} mm/yr`;
    } else {
      // LAB 5: ASTM G61 SYRINGE PITTING CELL + CREVICE TRAP!
      const epit = getL5Epit();
      const crev = L.l5TipMm <= 0.25;
      const tipY = 278 - L.l5TipMm * 28;

      // Metal coupon on stage
      ctx.fillStyle = L.l5Alloy === "hast" ? "#2ee8a5" : L.l5Alloy === "ss316" ? "#94a3b8" : "#cbd5e1";
      ctx.fillRect(260, 290, 320, 46);
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 2; ctx.strokeRect(260, 290, 320, 46);
      ctx.fillStyle = "#081224"; ctx.font = "bold 13px 'SF Mono', monospace"; ctx.textAlign = "center";
      ctx.fillText(`${L.l5Alloy.toUpperCase()} WORKING ELECTRODE COUPON`, 420, 318);

      // Syringe body + electrolyte droplet!
      ctx.fillStyle = "rgba(226, 232, 240, 0.85)"; ctx.fillRect(398, tipY - 145, 44, 125);
      ctx.fillStyle = L.l5Sol === "vanadate" ? "#facc15" : "#38d6ff";
      ctx.fillRect(403, tipY - 95, 34, 70);
      // Syringe tip nozzle
      ctx.fillStyle = "#e2e8f0"; ctx.fillRect(414, tipY - 20, 12, 22);
      // Hanging meniscus droplet (or crushed crevice rim!)
      ctx.fillStyle = crev ? "rgba(255, 71, 105, 0.65)" : (L.l5Sol === "vanadate" ? "rgba(250, 204, 21, 0.65)" : "rgba(56, 214, 255, 0.6)");
      ctx.beginPath();
      ctx.ellipse(420, 286, crev ? 34 : 18, crev ? 6 : Math.max(8, (290 - tipY) * 0.55), 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = crev ? "#ff4769" : "#2ee8a5"; ctx.font = "bold 12px 'SF Mono', monospace";
      ctx.fillText(crev ? "⚠ TIP TOUCHING METAL -> OCCLUDED CREVICE (−150 mV Epit!)" : "✓ CLEAN HANGING DROPLET (NO CREVICE)", 420, 366);

      // Right info panel
      ctx.fillStyle = "#0e172a"; ctx.fillRect(720, 135, 500, 215);
      ctx.strokeStyle = crev ? "#ff4769" : "#2ee8a5"; ctx.lineWidth = 2.5; ctx.strokeRect(720, 135, 500, 215);
      ctx.fillStyle = "#ffd166"; ctx.textAlign = "left";
      ctx.fillText("ASTM G61 SYRINGE CELL TELEMETRY", 742, 166);
      ctx.fillStyle = "#e2e8f0"; ctx.font = "12px 'SF Mono', monospace";
      ctx.fillText(`Measured E_pit:   ${epit >= 0 ? "+" : ""}${epit.toFixed(2)} V vs SCE`, 742, 202);
      ctx.fillText(`Electrolyte:      ${L.l5Sol === "vanadate" ? "0.6M NaCl + 4mM NaVO₃ (INHIBITED!)" : L.l5Sol === "001m" ? "0.01M NaCl (Low Cl⁻)" : "0.6M NaCl (Seawater Cl⁻)"}`, 742, 232);
      ctx.fillText(`Tip Clearance:    ${L.l5TipMm.toFixed(2)} mm ${crev ? "[CREVICE ARTIFACT!]" : "[VALID]"}`, 742, 262);
      ctx.fillStyle = "#38d6ff";
      ctx.fillText("4 mM NaVO₃ vanadate inhibitor boosts E_pit by +310 mV!", 742, 304);

      document.getElementById("lh-title").textContent = "MSE 5951 LAB 5 // ASTM G61 SYRINGE CELL";
      document.getElementById("lh-v1").textContent = `E_pit = ${epit >= 0 ? "+" : ""}${epit.toFixed(2)} V vs SCE`;
      document.getElementById("lh-v2").textContent = `Tip Gap: ${L.l5TipMm.toFixed(2)} mm · ${crev ? "CREVICE TRAP!" : "Droplet Clear"}`;
      document.getElementById("t1-lbl").textContent = "ALLOY"; document.getElementById("t1-val").textContent = L.l5Alloy.toUpperCase();
      document.getElementById("t2-lbl").textContent = "E_pit"; document.getElementById("t2-val").textContent = `${epit>=0?'+':''}${epit.toFixed(2)} V`;
      document.getElementById("t3-lbl").textContent = "DROPLET"; document.getElementById("t3-val").textContent = crev ? "CREVICE!" : "CLEAN";
    }
  }

  function drawScope() {
    const sw = sCv.width, sh = sCv.height;
    sctx.clearRect(0, 0, sw, sh);
    sctx.fillStyle = "#041214"; sctx.fillRect(0, 0, sw, sh);
    const pad = { l: 42, r: 16, t: 22, b: 24 };
    const pw = sw - pad.l - pad.r, ph = sh - pad.t - pad.b;

    if (L.lab === 1) {
      sctx.fillStyle = "#ffd166"; sctx.font = "bold 9.8px 'SF Mono', monospace";
      sctx.fillText("MEASURED GALVANIC SERIES (E_ocp vs SCE)", pad.l, 14);
      METALS_L1.forEach((m, idx) => {
        const y = pad.t + idx * (ph / 6) + 2;
        const val = L.l1Measured[m.id];
        sctx.fillStyle = "#94a3b8"; sctx.font = "9px 'SF Mono', monospace";
        sctx.fillText(m.id.toUpperCase(), 8, y + 12);
        if (val !== undefined) {
          const w = Math.max(8, ((val + 1.75) / 2.15) * pw);
          sctx.fillStyle = m.col; sctx.fillRect(pad.l, y + 3, w, 11);
          sctx.fillStyle = "#fff"; sctx.fillText(`${val>=0?'+':''}${val.toFixed(2)}V`, pad.l + w + 5, y + 12);
        }
      });
    } else if (L.lab === 3) {
      sctx.fillStyle = "#ffd166"; sctx.font = "bold 9.8px 'SF Mono', monospace";
      sctx.fillText(`FE H-CELL POLARIZATION (${L.l3Sol.toUpperCase()})`, pad.l, 14);
      sctx.strokeStyle = "#2ee8a5"; sctx.lineWidth = 2.2;
      sctx.beginPath();
      const maxSteps = Math.max(2, Math.floor(L.l3SweepPct * 80));
      for (let i = 0; i <= maxSteps; i++) {
        const frac = i / 80;
        const E = -0.8 + frac * 2.6;
        // Classic Flade active-passive S-curve in H2SO4!
        let logI = -4;
        if (L.l3Sol === "h2so4") {
          if (E < -0.1) logI = -4.5 + (E + 0.8) * 4.5;
          else if (E < 0.25) logI = -1.35 + Math.sin(E * 28) * 0.15; // mass transport oscillation!
          else if (E < 1.15) logI = -4.2; // passive!
          else logI = -4.2 + (E - 1.15) * 4.6; // transpassive O2!
        } else if (L.l3Sol === "naoh") {
          logI = E < 0.9 ? -4.8 : -4.8 + (E - 0.9) * 3.8; // spontaneously passive in 1M NaOH!
        } else {
          logI = -3.8 + (E + 0.8) * 1.4;
        }
        const x = pad.l + ((logI + 5.5) / 5.5) * pw;
        const y = pad.t + ph - ((E + 0.8) / 2.6) * ph;
        if (i === 0) sctx.moveTo(x, y); else sctx.lineTo(x, y);
      }
      sctx.stroke();
    } else if (L.lab === 5) {
      const epit = getL5Epit();
      sctx.fillStyle = "#ffd166"; sctx.font = "bold 9.8px 'SF Mono', monospace";
      sctx.fillText(`ASTM G61 CPP LOOP (E_pit = ${epit>=0?'+':''}${epit.toFixed(2)} V)`, pad.l, 14);
      sctx.strokeStyle = "#38d6ff"; sctx.lineWidth = 2.2;
      sctx.beginPath();
      const steps = Math.max(2, Math.floor(L.l5ScanPct * 60));
      for (let i = 0; i <= steps; i++) {
        const f = i / 60;
        const E = f < 0.5 ? -0.6 + (f * 2) * (epit + 0.85) : (epit + 0.25) - ((f - 0.5) * 2) * (epit + 0.75);
        const logI = f < 0.5
          ? (E < epit ? -4.8 : -4.8 + (E - epit) * 10)
          : (L.l5Alloy === "hast" ? -5.0 : -2.6 - (epit - E) * 1.8);
        const x = pad.l + Math.max(0, Math.min(1, (logI + 5.8) / 5.2)) * pw;
        const y = pad.t + ph - Math.max(0, Math.min(1, (E + 0.9) / 2.1)) * ph;
        if (i === 0) sctx.moveTo(x, y); else sctx.lineTo(x, y);
      }
      sctx.stroke();
    } else {
      // Lab 2 / Lab 4 Evans summary plot
      sctx.fillStyle = "#ffd166"; sctx.font = "bold 9.8px 'SF Mono', monospace";
      sctx.fillText(L.lab === 2 ? "ALCLAD (−0.76V) vs CORE (−0.60V) COUPLE" : `EVANS SHIFT (+${Math.log10(L.l4Ratio).toFixed(2)} DECADES)`, pad.l, 14);
      const shift = L.lab === 4 ? Math.log10(L.l4Ratio) * 85 : 35;
      sctx.strokeStyle = "#ff7058"; sctx.lineWidth = 2.2;
      sctx.beginPath(); sctx.moveTo(pad.l + 18, pad.t + ph - 12); sctx.lineTo(pad.l + pw - 35, pad.t + 16); sctx.stroke();
      sctx.strokeStyle = "#38d6ff";
      sctx.beginPath(); sctx.moveTo(pad.l + 30 + shift, pad.t + 16); sctx.lineTo(pad.l + pw - 80 + shift, pad.t + ph - 12); sctx.stroke();
    }
  }

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    L.time += dt;
    if (L.l3Sweeping) {
      L.l3SweepPct = Math.min(1, L.l3SweepPct + dt * 0.22);
      if (L.l3SweepPct >= 1) L.l3Sweeping = false;
    }
    if (L.l5Scanning) {
      L.l5ScanPct = Math.min(1, L.l5ScanPct + dt * 0.25);
      if (L.l5ScanPct >= 1) L.l5Scanning = false;
    }
    drawMainCanvas();
    drawScope();
    requestAnimationFrame(loop);
  }
  renderWorkBay();
  requestAnimationFrame(loop);
})();
