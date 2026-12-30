// =============================================================================
// CORROSION OPS // MISSION 03: Offshore Oil Rig & Deep Wellbore Extraction
// Deep Engineering Mechanics:
//   1. OIL RIG / LEO says GER quick interactive redox verify (with Leo the Lion!)
//   2. Offshore Splash Zone (CP stops working at waterline -> Monel-400 Sheathing!)
//   3. Matrix Acidizing (12% HCl + 3% HF dissolves silicate rock to unlock crude,
//      but eats steel tubing violently unless organic Acidizing Inhibitor is dosed!)
//   4. Heavy Kill Brine (CaBr2/ZnBr2 balances reservoir kick vs seawater blowout!)
//   5. Sweet CO2 vs Sour H2S Production Tubing (L80 vs 13Cr vs Alloy 825 CRA)
//   6. UNRESTRICTED PUMPING: Run ANY build -> watch real failure animation +
//      Ferrous Gremlin taunt + Sherlock Holmes Forensic Autopsy!
// =============================================================================

(function () {
  const cv = document.getElementById("rig-cv");
  const ctx = cv.getContext("2d");
  const sCv = document.getElementById("scope-cv");
  const sctx = sCv.getContext("2d");
  const wCv = document.getElementById("wave-cv");
  const wctx = wCv.getContext("2d");
  const W = cv.width, H = cv.height;
  const fx = CorrFX.create();

  const S = {
    started: false,
    stage: 1,         // 1: OIL RIG Redox Check, 2: Rig & Downhole Engineer, 3: 20s Extraction Run
    scope: "splash",
    time: 0,
    voiceOn: true,

    // Stage 1: OIL RIG / LEO says GER verification
    redoxSolved: false,
    redoxPicked: null,

    // Stage 2: Engineering controls
    splashProt: "cp_only",   // "cp_only" | "paint" | "monel"
    acidFluid: "none",       // "none" | "hcl_only" | "mud_hf" (12% HCl + 3% HF)
    acidInhibPct: 0.0,       // 0.0 .. 1.5% Propargyl/Amine organic inhibitor
    killBrine: "seawater",   // "seawater" (1.03 SG -> blowout!) | "nacl" (1.18 SG) | "cabr2" (1.65 SG heavy kill brine!)
    tubing: "l80",           // "l80" (carbon steel) | "cr13" (13Cr martensitic -> cracks in H2S!) | "a825" (Alloy 825 Ni-Cr-Mo CRA)
    cpAnodes: 1,             // 0..4 submerged Al-Zn-In sacrificial bracelet anodes

    // Live Extraction State
    running: false,
    runT: 0,
    runDur: 20,
    rigHP: 100,
    splashHP: 100,
    tubingHP: 100,
    bopHP: 100,
    oilFlow: 0,
    rockDissolved: 0,        // 0..100% mineral plug dissolved by HF
    failMode: null,
    failing: false,
    failT: 0,
    ended: false,
    particles: [],
    bubbles: []
  };

  function say(html) { document.getElementById("comms-msg").innerHTML = html; }

  function calcMetrics() {
    // 1. Offshore Splash Zone Corrosion Rate (mm/yr)
    // Submerged Zn CP CANNOT protect the splash zone because air/spray breaks the electrolyte circuit!
    const splashCR = S.splashProt === "monel" ? 0.04 : S.splashProt === "paint" ? 1.15 : 3.85;

    // 2. Submerged Jacket / BOP CP Potential (V vs Ag/AgCl)
    const subE = -0.62 - S.cpAnodes * 0.085; // Need <= -0.80 V (at least 3 anodes)
    const subCR = subE <= -0.80 ? 0.03 : 1.25;

    // 3. Matrix Acidizing (12% HCl + 3% HF) Rock Unlock vs Tubing Corrosion
    const rockRate = S.acidFluid === "mud_hf" ? 14.0 : S.acidFluid === "hcl_only" ? 3.5 : 0.0;
    const inhibFactor = Math.exp(-S.acidInhibPct * 3.1); // 0% -> 1.0, 1.0% -> 0.045, 1.2% -> 0.024
    const rawAcidCR = S.acidFluid === "mud_hf" ? 68.0 : S.acidFluid === "hcl_only" ? 34.0 : 0.4;
    const tubingAcidCR = rawAcidCR * inhibFactor * (S.tubing === "a825" ? 0.45 : S.tubing === "cr13" ? 0.85 : 1.0);

    // 4. Downhole Sour H2S + Sweet CO2 Production Corrosion
    // Reservoir has 4% CO2 + 120 ppm H2S at 135 °C!
    const sourSSC = (S.tubing === "l80" || S.tubing === "cr13");
    const prodCR = S.tubing === "a825" ? 0.06 : S.tubing === "cr13" ? 4.8 : 6.2;

    // 5. Kill Brine Hydrostatic Pressure Balance (need >= 1.55 SG to hold 3,000 m kick!)
    const sg = S.killBrine === "cabr2" ? 1.65 : S.killBrine === "nacl" ? 1.18 : 1.03;
    const kickMargin = sg - 1.48; // positive = well controlled, negative = blowout!

    const totalTubingCR = Math.max(tubingAcidCR, prodCR);
    return { splashCR, subE, subCR, rockRate, tubingAcidCR, prodCR, totalTubingCR, sourSSC, sg, kickMargin };
  }

  function setStage(n) {
    S.stage = n;
    for (let i = 1; i <= 3; i++) {
      const el = document.getElementById("step-" + i);
      if (el) el.className = "st-chip" + (i < n ? " done" : i === n ? " active" : "");
    }
    renderWorkBay();
  }

  window.setScope = function (sc) {
    S.scope = sc;
    CorrAudio.sfxView();
    ["splash", "acid", "evans"].forEach(k => {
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
    S.voiceOn = !S.voiceOn;
    CorrAudio.setVoiceEnabled(S.voiceOn);
    const b = document.getElementById("btn-voice");
    b.textContent = S.voiceOn ? "VOICE: ON" : "VOICE: OFF";
    b.classList.toggle("off", !S.voiceOn);
  };

  window.beginMission = function () {
    document.getElementById("ov-start").classList.add("hidden");
    S.started = true;
    CorrAudio.init();
    CorrAudio.sfxWake();
    setStage(1);
    if (window.CorrChars) {
      CorrChars.show("leo", "<b>ROAR! Welcome aboard Platform OIL RIG!</b> Quick warmup: remember <b>OIL RIG</b> &amp; <b>LEO says GER</b> — which reaction is happening when our steel rig legs corrode into Fe<sup>2+</sup>?", "cheer", 8500);
    }
  };

  window.pickRedox = function (ans) {
    S.redoxPicked = ans;
    if (ans === "ox_loss") {
      S.redoxSolved = true;
      CorrAudio.sfxLockChime();
      say("<b>ROAR — Nailed it!</b> <b>OIL RIG</b> (Oxidation Is Loss) &amp; <b>LEO says GER</b> (Lose Electrons = Oxidation at the Anode: <b>Fe → Fe<sup>2+</sup> + 2e<sup>−</sup></b>; Gain Electrons = Reduction at the Cathode: <b>O<sub>2</sub> + 2H<sub>2</sub>O + 4e<sup>−</sup> → 4OH<sup>−</sup></b>). Now configure the Splash Zone, HF Mud-Acid, Kill Brine &amp; Sour Tubing!");
      if (window.CorrChars) {
        CorrChars.show("leo", "<b>YES! LEO says GER!</b> Steel loses electrons at the anode (Fe → Fe<sup>2+</sup> + 2e<sup>−</sup>) while O<sub>2</sub> or acid H<sup>+</sup> gains electrons at the cathode! Now let's protect this rig!", "cheer", 7000);
      }
      setStage(2);
    } else {
      CorrAudio.sfxDeny();
      say("<b>Careful!</b> Remember <b>OIL RIG</b>: <i>Oxidation Is Loss</i> of electrons (Fe loses 2e<sup>−</sup> to become Fe<sup>2+</sup> at the <b>Anode</b>), and <i>Reduction Is Gain</i> at the <b>Cathode</b>! Try again!");
      if (window.CorrChars) {
        CorrChars.show("gremlin", "<b>Hehehe!</b> Mix up anode and cathode and I'll chew every bolt on this platform before lunch!", "panic", 5000);
      }
      renderWorkBay();
    }
  };

  window.setCtrl = function (key, val) {
    if (S.running) return;
    S[key] = val;
    CorrAudio.sfxPick();
    const m = calcMetrics();
    if (key === "splashProt" && val === "monel") {
      say("<b>Monel-400 Sheathing installed in Splash Zone!</b> Because air breaks the underwater cathodic-protection circuit in the wave zone, Ni-Cu Monel sheathing drops splash corrosion from 3.85 to <b>0.04 mm/yr</b>!");
    } else if (key === "acidFluid" && val === "mud_hf") {
      say("<b>12% HCl + 3% HF Mud Acid staged!</b> HF dissolves silica clay locking the oil pores — <i>WARNING:</i> uninhibited HF+HCl attacks steel at <b>68 mm/yr</b> unless you dose Organic Acidizing Inhibitor (≥ 1.0%)!");
    } else if (key === "killBrine" && val === "cabr2") {
      say("<b>Heavy CaBr<sub>2</sub>/ZnBr<sub>2</sub> Kill Brine (1.65 SG) loaded!</b> Dense solids-free brine exerts enough hydrostatic head to plug formation kick pressure safely without damaging reservoir pores.");
    } else if (key === "tubing" && val === "a825") {
      say("<b>Alloy 825 (Ni-Cr-Mo CRA) tubing selected!</b> Resists both sweet CO<sub>2</sub> carbonic acid and sour H<sub>2</sub>S Sulfide Stress Cracking (SSC) at 135 °C.");
    } else if (key === "tubing" && val === "cr13") {
      say("<b>13Cr Stainless selected.</b> Great for sweet CO<sub>2</sub> alone — watch out if this formation contains sour H<sub>2</sub>S!");
    }
    renderWorkBay();
  };

  window.setInhib = function (v) {
    if (S.running) return;
    S.acidInhibPct = parseFloat(v);
    renderWorkBay();
  };

  window.launchExtraction = function () {
    if (S.running) return;
    S.running = true;
    S.failing = false;
    S.failMode = null;
    S.runT = 0;
    S.rigHP = 100;
    S.splashHP = 100;
    S.tubingHP = 100;
    S.bopHP = 100;
    S.rockDissolved = 0;
    S.oilFlow = 0;
    S.particles = [];
    setStage(3);
    CorrAudio.sfxProcess();
    say("<b>PUMPS ENGAGED!</b> Injecting completion fluid into the 3,000 m sandstone reservoir, holding splash-zone waves, and producing hot CO<sub>2</sub>/H<sub>2</sub>S crude! Watch every zone live!");
  };

  window.returnToBench = function () {
    document.getElementById("ov-end").classList.add("hidden");
    S.running = false;
    S.failing = false;
    S.ended = false;
    S.failMode = null;
    S.rigHP = 100; S.splashHP = 100; S.tubingHP = 100; S.bopHP = 100;
    setStage(2);
  };

  function triggerFailure(reason) {
    if (S.failing || S.ended) return;
    S.failing = true;
    S.running = false;
    S.failMode = reason;
    S.failT = 0;
    CorrAudio.sfxCritical();
    if (window.CorrChars) {
      CorrChars.show("gremlin", "<b>KABOOM! MWAHAHA!</b> Another offshore oil rig falls to electrochemistry! Wait till Sherlock Holmes examines this corrosion crime scene!", "panic", 5200);
    }
    for (let i = 0; i < 60; i++) {
      const ang = -Math.PI * Math.random();
      const spd = 90 + Math.random() * 280;
      S.particles.push({
        x: reason === "splash_collapse" ? 310 : reason === "blowout" ? 495 : 510,
        y: reason === "splash_collapse" ? 195 : reason === "blowout" ? 120 : 350,
        vx: Math.cos(ang) * spd + (Math.random() - 0.5) * 90,
        vy: Math.sin(ang) * spd - 40,
        r: 3 + Math.random() * 7,
        col: reason === "blowout" ? "#1e293b" : reason === "acid_eat" ? "#a3e635" : "#ff6b35",
        life: 2.2
      });
    }
  }

  function showEndModal(won) {
    S.ended = true;
    S.running = false;
    const m = calcMetrics();
    const score = won ? Math.round(920 + S.rigHP * 2.5 + S.oilFlow * 0.04) : 0;
    if (window.CorrCurriculum) CorrCurriculum.recordCompletion("m03", score, 0, won);
    const ov = document.getElementById("ov-end");
    ov.classList.remove("hidden");

    if (won) {
      CorrAudio.sfxDone();
      document.getElementById("end-modal-body").innerHTML = `
        <div style="font-family:var(--mono);font-size:11px;color:var(--teal);letter-spacing:0.12em;">OFFSHORE EXTRACTION CERTIFIED // PLATFORM LEO-1</div>
        <h2>OIL RIG &amp; WELLBORE <span>SECURED!</span></h2>
        ${window.CorrChars ? CorrChars.inlineCard("leo", "<b>ROAR — Outstanding Corrosion Engineering!</b> You remembered <b>OIL RIG / LEO says GER</b>, armored the wave-battered Splash Zone with Monel-400, inhibited 12% HCl + 3% HF mud acid to unlock the sandstone pores, balanced formation pressure with heavy CaBr<sub>2</sub> kill brine, and stopped sour H<sub>2</sub>S cracking with Alloy 825!") : ""}
        <div class="autopsy-grid">
          <div class="autopsy-box" style="border-color:rgba(46,232,165,0.55);">
            <strong style="color:var(--teal);display:block;margin-bottom:4px;">ALL 4 OILFIELD ZONES PROTECTED</strong>
            • <b>Splash Zone:</b> Monel-400 sheathing (0.04 mm/yr)<br>
            • <b>Matrix Acidizing:</b> 12% HCl + 3% HF + ${S.acidInhibPct.toFixed(1)}% organic inhibitor dissolved 100% mineral plug!<br>
            • <b>Kill Brine:</b> 1.65 SG CaBr<sub>2</sub> held wellhead kick<br>
            • <b>Tubing:</b> Alloy 825 survived hot CO<sub>2</sub> + sour H<sub>2</sub>S!
          </div>
          <div class="autopsy-box eq">
            <strong style="color:var(--gold);display:block;margin-bottom:4px;">PRODUCTION TELEMETRY</strong>
            Oil Unlocked: <b>${Math.round(S.oilFlow)} bbl/day</b><br>
            Rig Integrity: <b>${Math.round(S.rigHP)}%</b><br>
            Subsea CP: <b>${m.subE.toFixed(2)} V vs Ag/AgCl</b><br>
            Mission Score: <b>${score} PTS</b>
          </div>
        </div>
        <div style="display:flex;gap:10px;justify-content:center;">
          <button class="cta-glow" onclick="window.location.href='../hq.html'">◀ RETURN TO HQ MAP</button>
          <button class="cta-glow cyan" onclick="returnToBench()">↻ TEST FAILURE MODES</button>
        </div>
      `;
      return;
    }

    const AUTOPSIES = {
      blowout: {
        title: "FORMATION KICK & WELLHEAD BLOWOUT!",
        cause: `You pumped <b>${S.killBrine === "seawater" ? "Seawater (1.03 SG)" : "Light NaCl Brine (1.18 SG)"}</b> downhole — hydrostatic pressure was too low to hold back the 3,000 m reservoir pressure! Gas &amp; brine erupted up the BOP stack (and aerated seawater oxygenated the downhole casing!).`,
        eq: `P<sub>hydrostatic</sub> = ρ·g·h<br>Need Heavy Kill Brine (<b>CaBr<sub>2</sub> / ZnBr<sub>2</sub>, 1.65 SG</b>) to overbalance the kick!`
      },
      acid_eat: {
        title: "UNINHIBITED HCl + HF TUBING DISSOLUTION!",
        cause: `You pumped live <b>${S.acidFluid === "mud_hf" ? "12% HCl + 3% HF Mud Acid" : "15% HCl"}</b> with only <b>${S.acidInhibPct.toFixed(1)}% inhibitor</b>! While HF dissolves silicate mineral rock (SiO<sub>2</sub> + 6HF → H<sub>2</sub>SiF<sub>6</sub> + 2H<sub>2</sub>O), uninhibited acid accelerates cathodic H<sup>+</sup> reduction (2H<sup>+</sup> + 2e<sup>−</sup> → H<sub>2</sub>) so fast it ate straight through the steel tubing wall!`,
        eq: `Acid Tubing CR = ${m.tubingAcidCR.toFixed(1)} mm/yr!<br>Fix: Dose <b>≥ 1.0% Organic Acidizing Inhibitor</b> (adsorbs as a monolayer film on steel!).`
      },
      splash_collapse: {
        title: "OFFSHORE SPLASH-ZONE LEG COLLAPSE!",
        cause: `Wave spray drenched the rig legs in oxygenated seawater mist at <b>${m.splashCR.toFixed(2)} mm/yr</b>! Your submerged sacrificial Zn anodes only protect steel <i>underwater</i> — in the splash zone there is no continuous liquid electrolyte path from the anode to the steel leg!`,
        eq: `Submerged CP fails above waterline!<br>Fix: Armor the Splash Zone with <b>Monel-400 (Ni-Cu) Sheathing</b>.`
      },
      sour_ssc: {
        title: "SOUR H₂S SULFIDE STRESS CRACKING (SSC)!",
        cause: `This reservoir produces hot <b>CO<sub>2</sub> + 120 ppm sour H<sub>2</sub>S</b>! On <b>${S.tubing === "cr13" ? "13Cr Stainless" : "L80 Carbon Steel"}</b>, H<sub>2</sub>S poisons H-atom recombination (2H<sub>ads</sub> → H<sub>2</sub>), pumping atomic H straight into the stressed tubing until brittle sulfide cracks split the pipe!`,
        eq: `Fe + H<sub>2</sub>S → FeS + 2H<sub>ads</sub> (diffuses into steel!)<br>Fix: Upgrade tubing to <b>Alloy 825 (Ni-Cr-Mo CRA)</b>.`
      },
      no_flow: {
        title: "DRY HOLE — RESERVOIR PORES STAYED LOCKED!",
        cause: `Your rig survived intact, but the tight silicate mineral formation stayed plugged! Without <b>12% HCl + 3% HF Mud Acid</b> (paired with acidizing inhibitor), oil cannot flow out of the reservoir rock.`,
        eq: `SiO<sub>2</sub> + 6HF → H<sub>2</sub>SiF<sub>6</sub>(aq) + 2H<sub>2</sub>O<br>Fix: Pump <b>12% HCl + 3% HF Mud Acid</b> + ≥ 1.0% Inhibitor!`
      },
      bop_cp: {
        title: "SUBSEA BOP GALVANIC FAILURE (LOW CP)!",
        cause: `With only <b>${S.cpAnodes} sacrificial Zn bracelet anode(s)</b>, the submerged BOP stayed at <b>${m.subE.toFixed(2)} V vs Ag/AgCl</b> — too noble to reach the <b>−0.80 V</b> cathodic protection criterion!`,
        eq: `Target E<sub>CP</sub> ≤ −0.80 V vs Ag/AgCl<br>Fix: Install at least <b>3 sacrificial Al-Zn-In anodes</b> subsea.`
      }
    };
    const info = AUTOPSIES[S.failMode] || AUTOPSIES.acid_eat;
    if (window.CorrAudio) CorrAudio.speak("sherlock_oilrig_fail");
    document.getElementById("end-modal-body").innerHTML = `
      <div style="font-family:var(--mono);font-size:11px;color:var(--danger);letter-spacing:0.12em;">FORENSIC FAILURE AUTOPSY // PLATFORM LEO-1</div>
      <h2><span style="color:var(--danger)">${info.title}</span></h2>
      ${window.CorrChars ? CorrChars.inlineCard("sherlock", `<b>Elementary, my dear Engineer!</b> One glance at the fractured coupon and downhole log reveals the exact electrochemical culprit below!`) : ""}
      <div class="autopsy-grid">
        <div class="autopsy-box"><strong style="color:#ff9eb0;display:block;margin-bottom:4px;">WHAT FAILED</strong>${info.cause}</div>
        <div class="autopsy-box eq"><strong style="color:var(--cyan);display:block;margin-bottom:4px;">ELECTROCHEMISTRY &amp; FIX</strong>${info.eq}</div>
      </div>
      <div style="display:flex;gap:10px;justify-content:center;">
        <button class="cta-glow" onclick="returnToBench()">← RE-ENGINEER PLATFORM &amp; RETRY</button>
      </div>
    `;
  }

  function renderWorkBay() {
    const wb = document.getElementById("work-bay");
    const m = calcMetrics();
    if (S.stage === 1) {
      wb.innerHTML = `
        <div class="bay-hdr">
          <span>STEP 1 · LEO'S OIL RIG / LEO SAYS GER REDOX CHECK</span>
          <span style="color:var(--teal);font-family:var(--mono);font-size:10px;">ANODE vs CATHODE</span>
        </div>
        <div style="background:rgba(46,232,165,0.10);border:1.5px solid rgba(46,232,165,0.45);border-radius:10px;padding:9px 11px;font-size:12px;color:#e6f6ff;line-height:1.45;">
          <b>🦁 Leo the Lion asks:</b> When an offshore steel leg or downhole pipe corrodes in seawater/acid (<b>Fe → Fe<sup>2+</sup> + 2e<sup>−</sup></b>), which half-reaction &amp; electrode is that?
        </div>
        <div class="ctrl-grid">
          <button class="tactile-btn ${S.redoxPicked==='ox_loss'?'good':''}" style="padding:11px;text-align:left;line-height:1.35;" onclick="pickRedox('ox_loss')">
            <b style="color:var(--gold);">A. ANODIC OXIDATION (OIL / LEO)</b><br>
            <span style="font-size:10px;color:#cbd5e1;">Iron LOSES electrons (Fe → Fe<sup>2+</sup> + 2e<sup>−</sup>) at the Anode; O<sub>2</sub> / H<sup>+</sup> GAINS them at the Cathode (RIG / GER).</span>
          </button>
          <button class="tactile-btn ${S.redoxPicked==='red_gain'?'bad':''}" style="padding:11px;text-align:left;line-height:1.35;" onclick="pickRedox('red_gain')">
            <b style="color:var(--coral);">B. CATHODIC REDUCTION</b><br>
            <span style="font-size:10px;color:#cbd5e1;">Iron GAINS electrons at the Cathode while seawater oxidizes at the Anode.</span>
          </button>
        </div>
        <div style="margin-top:auto;display:flex;justify-content:flex-end;">
          <button class="tactile-btn" onclick="setStage(2)" style="font-size:10px;">Skip Straight to Engineering Bench →</button>
        </div>
      `;
      return;
    }

    const dis = S.running ? "disabled" : "";
    wb.innerHTML = `
      <div class="bay-hdr">
        <span>STEP ${S.stage} · OFFSHORE SPLASH ZONE &amp; DOWNHOLE EXTRACTION BENCH</span>
        <span style="font-family:var(--mono);font-size:10px;color:${S.running ? 'var(--gold)' : 'var(--cyan)'};">
          ${S.running ? `PUMPING LIVE · ${Math.max(0, Math.ceil(S.runDur - S.runT))}s` : "CONFIGURE ALL 4 ZONES & PUMP!"}
        </span>
      </div>
      <div class="ctrl-grid">
        <div class="ctrl-card">
          <div class="ctrl-top"><span>1. OFFSHORE SPLASH ZONE</span><span>CR: ${m.splashCR.toFixed(2)} mm/yr</span></div>
          <div style="display:flex;gap:4px;">
            <button class="tactile-btn ${S.splashProt==='cp_only'?'active':''}" style="flex:1;padding:4px;font-size:9.2px;" ${dis} onclick="setCtrl('splashProt','cp_only')">Subsea CP Only</button>
            <button class="tactile-btn ${S.splashProt==='paint'?'active':''}" style="flex:1;padding:4px;font-size:9.2px;" ${dis} onclick="setCtrl('splashProt','paint')">Thin Paint</button>
            <button class="tactile-btn ${S.splashProt==='monel'?'good':''}" style="flex:1;padding:4px;font-size:9.2px;" ${dis} onclick="setCtrl('splashProt','monel')">Monel-400 Sheath</button>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;font-family:var(--mono);font-size:9.5px;color:#cfe2ff;">
            <span>Subsea Zn Anodes: <b style="color:var(--gold);">${S.cpAnodes}</b> (${m.subE.toFixed(2)} V)</span>
            <div style="display:flex;gap:3px;">
              <button class="tactile-btn" style="padding:2px 7px;" ${dis} onclick="setCtrl('cpAnodes',Math.max(0,S.cpAnodes-1))">−</button>
              <button class="tactile-btn" style="padding:2px 7px;" ${dis} onclick="setCtrl('cpAnodes',Math.min(4,S.cpAnodes+1))">+</button>
            </div>
          </div>
        </div>

        <div class="ctrl-card warm">
          <div class="ctrl-top"><span>2. MATRIX ACIDIZING (UNLOCK OIL)</span><span>CR: ${m.tubingAcidCR.toFixed(1)} mm/yr</span></div>
          <div style="display:flex;gap:4px;">
            <button class="tactile-btn ${S.acidFluid==='none'?'active':''}" style="flex:1;padding:4px;font-size:9.2px;" ${dis} onclick="setCtrl('acidFluid','none')">No Acid</button>
            <button class="tactile-btn ${S.acidFluid==='hcl_only'?'active':''}" style="flex:1;padding:4px;font-size:9.2px;" ${dis} onclick="setCtrl('acidFluid','hcl_only')">15% HCl</button>
            <button class="tactile-btn ${S.acidFluid==='mud_hf'?'good':''}" style="flex:1;padding:4px;font-size:9.2px;" ${dis} onclick="setCtrl('acidFluid','mud_hf')">12% HCl + 3% HF</button>
          </div>
          <div style="display:flex;align-items:center;gap:6px;font-family:var(--mono);font-size:9.5px;color:#cfe2ff;">
            <span>Inhibitor: <b style="color:var(--teal);">${S.acidInhibPct.toFixed(1)}%</b></span>
            <input type="range" min="0" max="1.5" step="0.1" value="${S.acidInhibPct}" ${dis} oninput="setInhib(this.value)" style="flex:1;accent-color:#2ee8a5;" />
          </div>
        </div>

        <div class="ctrl-card teal">
          <div class="ctrl-top"><span>3. KILL BRINE (HOLD KICK PRESSURE)</span><span>${m.sg.toFixed(2)} SG</span></div>
          <div style="display:flex;gap:4px;">
            <button class="tactile-btn ${S.killBrine==='seawater'?'active':''}" style="flex:1;padding:4px;font-size:9.2px;" ${dis} onclick="setCtrl('killBrine','seawater')">Seawater (1.03)</button>
            <button class="tactile-btn ${S.killBrine==='nacl'?'active':''}" style="flex:1;padding:4px;font-size:9.2px;" ${dis} onclick="setCtrl('killBrine','nacl')">NaCl (1.18)</button>
            <button class="tactile-btn ${S.killBrine==='cabr2'?'good':''}" style="flex:1;padding:4px;font-size:9.2px;" ${dis} onclick="setCtrl('killBrine','cabr2')">CaBr₂ Brine (1.65)</button>
          </div>
        </div>

        <div class="ctrl-card coral">
          <div class="ctrl-top"><span>4. DOWNHOLE TUBING (CO₂ + H₂S)</span><span>${S.tubing==='a825'?'CRA SAFE':'H₂S RISK'}</span></div>
          <div style="display:flex;gap:4px;">
            <button class="tactile-btn ${S.tubing==='l80'?'active':''}" style="flex:1;padding:4px;font-size:9.2px;" ${dis} onclick="setCtrl('tubing','l80')">L80 Steel</button>
            <button class="tactile-btn ${S.tubing==='cr13'?'active':''}" style="flex:1;padding:4px;font-size:9.2px;" ${dis} onclick="setCtrl('tubing','cr13')">13Cr SS</button>
            <button class="tactile-btn ${S.tubing==='a825'?'good':''}" style="flex:1;padding:4px;font-size:9.2px;" ${dis} onclick="setCtrl('tubing','a825')">Alloy 825 CRA</button>
          </div>
        </div>
      </div>

      <div style="margin-top:auto;display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <span style="font-family:var(--mono);font-size:9.5px;color:#cfe2ff;">Unrestricted test: pump ANY recipe — failures trigger real blowouts/dissolution + Sherlock Autopsy!</span>
        ${S.running
          ? `<span style="font-family:var(--mono);font-size:11px;font-weight:900;color:var(--gold);">ROCK UNLOCKED: ${Math.round(S.rockDissolved)}%</span>`
          : `<button class="cta-glow" style="white-space:nowrap;" onclick="launchExtraction()">⛽ ENGAGE EXTRACTION PUMPS (20s)</button>`
        }
      </div>
    `;
  }

  function update(dt) {
    S.time += dt;
    const m = calcMetrics();

    // Update particles
    for (let i = S.particles.length - 1; i >= 0; i--) {
      const p = S.particles[i];
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 190 * dt; p.life -= dt;
      if (p.life <= 0) S.particles.splice(i, 1);
    }

    // Bubbles in water
    if (Math.random() < 0.35) {
      S.bubbles.push({ x: 250 + Math.random() * 520, y: 290, vy: -22 - Math.random() * 35, r: 1.5 + Math.random() * 3 });
    }
    for (let i = S.bubbles.length - 1; i >= 0; i--) {
      S.bubbles[i].y += S.bubbles[i].vy * dt;
      if (S.bubbles[i].y < 185) S.bubbles.splice(i, 1);
    }

    if (S.failing) {
      S.failT += dt;
      if (S.failT > 2.2 && !S.ended) showEndModal(false);
      return;
    }

    if (S.running) {
      S.runT += dt;

      // 1. Check Kill Brine hydrostatic blowout at t = 4s
      if (m.kickMargin < 0 && S.runT > 3.6) {
        triggerFailure("blowout"); return;
      }

      // 2. Dissolve silicate mineral plug if acidizing
      if (m.rockRate > 0) {
        S.rockDissolved = Math.min(100, S.rockDissolved + m.rockRate * dt);
      }
      if (S.rockDissolved > 25) {
        S.oilFlow = Math.min(6400, (S.rockDissolved / 100) * 6400);
      }

      // 3. Acid corrosion on tubing (during first 9s of acid squeeze)
      if (S.runT < 10 && m.tubingAcidCR > 3.5) {
        S.tubingHP = Math.max(0, S.tubingHP - m.tubingAcidCR * 0.75 * dt);
        if (S.tubingHP <= 0) { triggerFailure("acid_eat"); return; }
      }

      // 4. Splash zone attack
      if (m.splashCR > 0.5) {
        S.splashHP = Math.max(0, S.splashHP - m.splashCR * 4.2 * dt);
        if (S.splashHP <= 0) { triggerFailure("splash_collapse"); return; }
      }

      // 5. Sour H2S cracking during production phase (t > 9s)
      if (S.runT > 9 && m.sourSSC && S.oilFlow > 500) {
        S.tubingHP = Math.max(0, S.tubingHP - 16 * dt);
        if (S.tubingHP <= 0) { triggerFailure("sour_ssc"); return; }
      }

      // 6. Subsea BOP CP degradation
      if (m.subCR > 0.5) {
        S.bopHP = Math.max(0, S.bopHP - 7.5 * dt);
        if (S.bopHP <= 0) { triggerFailure("bop_cp"); return; }
      }

      S.rigHP = Math.min(S.splashHP, S.tubingHP, S.bopHP);

      if (S.runT >= S.runDur) {
        if (S.rockDissolved < 65) { triggerFailure("no_flow"); return; }
        showEndModal(true);
      }
      renderWorkBay();
    }

    // Update HUD pills & LEDs
    document.getElementById("hud-hp").textContent = Math.round(S.rigHP) + "%";
    document.getElementById("hud-flow").textContent = Math.round(S.oilFlow) + " bbl/d";
    document.getElementById("rh-splash").textContent = `Splash Zone CR: ${m.splashCR.toFixed(2)} mm/yr (${S.splashProt === "monel" ? "MONEL-400 OK" : "UNPROTECTED!"})`;
    document.getElementById("rh-acid").textContent = `Well Tubing CR: ${m.totalTubingCR.toFixed(2)} mm/yr · Rock Plug: ${Math.round(100 - S.rockDissolved)}%`;
    document.getElementById("tl-sp").textContent = m.splashCR.toFixed(2) + " mm/yr";
    document.getElementById("tl-ac").textContent = m.totalTubingCR.toFixed(2) + " mm/yr";
    document.getElementById("tl-fl").textContent = S.oilFlow > 100 ? Math.round(S.oilFlow) + " bbl/d" : "LOCKED";

    const setLed = (id, ok) => {
      const el = document.getElementById(id);
      if (el) { el.style.background = ok ? "#2ee8a5" : "#ff4769"; el.style.color = ok ? "#2ee8a5" : "#ff4769"; }
    };
    setLed("led-splash", S.splashProt === "monel");
    setLed("led-acid", S.acidFluid === "mud_hf" && S.acidInhibPct >= 0.9);
    setLed("led-well", S.killBrine === "cabr2" && S.tubing === "a825" && S.cpAnodes >= 3);
  }

  function drawRigScene() {
    ctx.clearRect(0, 0, W, H);
    const m = calcMetrics();

    // 1. Sky -> Ocean -> Seabed Rock Strata gradient
    const skyG = ctx.createLinearGradient(0, 0, 0, 195);
    skyG.addColorStop(0, "#0b1a38"); skyG.addColorStop(0.65, "#1e3a5f"); skyG.addColorStop(1, "#f59e0b");
    ctx.fillStyle = skyG; ctx.fillRect(0, 0, W, 195);

    // Sun glow on horizon
    const sunG = ctx.createRadialGradient(960, 175, 10, 960, 175, 190);
    sunG.addColorStop(0, "rgba(255,232,163,0.75)"); sunG.addColorStop(1, "rgba(245,158,11,0)");
    ctx.fillStyle = sunG; ctx.fillRect(720, 0, 560, 195);

    // Ocean column (y = 195 .. 300)
    const seaG = ctx.createLinearGradient(0, 195, 0, 305);
    seaG.addColorStop(0, "#0c5a8a"); seaG.addColorStop(1, "#05223d");
    ctx.fillStyle = seaG; ctx.fillRect(0, 195, W, 110);

    // Rock Strata + Tight Sandstone Oil Reservoir (y = 305 .. H)
    const rockG = ctx.createLinearGradient(0, 305, 0, H);
    rockG.addColorStop(0, "#3b2f26"); rockG.addColorStop(0.52, "#29201a"); rockG.addColorStop(1, "#16110e");
    ctx.fillStyle = rockG; ctx.fillRect(0, 305, W, H - 305);

    // Tight oil-bearing reservoir band at bottom (y = 385..445)
    ctx.fillStyle = "#1a1410";
    ctx.fillRect(0, 385, W, 65);
    // Oil droplets trapped in sandstone pores
    for (let x = 40; x < W - 40; x += 28) {
      const unlocked = Math.abs(x - 500) < 160 && S.rockDissolved > 20;
      ctx.fillStyle = unlocked ? "rgba(250, 204, 21, 0.55)" : "rgba(120, 92, 68, 0.45)";
      ctx.beginPath();
      ctx.arc(x + Math.sin(x) * 6, 412 + Math.cos(x * 0.7) * 14, unlocked ? 5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // 2. Animated Ocean Waves (Splash Zone!)
    ctx.fillStyle = "rgba(56, 214, 255, 0.32)";
    ctx.beginPath();
    ctx.moveTo(0, 202);
    for (let x = 0; x <= W; x += 18) {
      const y = 195 + Math.sin(x * 0.025 + S.time * 3.4) * 7 + Math.cos(x * 0.06 - S.time * 2.1) * 3;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, 216); ctx.lineTo(0, 216); ctx.closePath(); ctx.fill();

    // 3. Offshore Platform Legs (Jacket Structure)
    const legXs = [310, 690];
    legXs.forEach((lx) => {
      // Main steel column from deck (y=120) to seabed (y=310)
      ctx.fillStyle = "#475569";
      ctx.fillRect(lx - 14, 120, 28, 195);

      // SPLASH ZONE SLEEVE (y = 172 .. 220)
      if (S.splashProt === "monel") {
        ctx.fillStyle = "#38d6ff";
        ctx.fillRect(lx - 17, 172, 34, 48);
        ctx.strokeStyle = "#e0f2fe"; ctx.lineWidth = 2;
        ctx.strokeRect(lx - 17, 172, 34, 48);
      } else {
        // Active rust blisters in splash zone!
        const rustAmt = S.splashProt === "paint" ? 0.55 : 1.0;
        ctx.fillStyle = `rgba(217, 72, 15, ${0.45 + 0.45 * rustAmt})`;
        ctx.fillRect(lx - 16, 174, 32, 44);
        for (let b = 0; b < 6; b++) {
          ctx.fillStyle = "#ff7058";
          ctx.beginPath();
          ctx.arc(lx - 10 + (b % 3) * 10, 182 + Math.floor(b / 3) * 20 + Math.sin(S.time * 5 + b) * 2, 4, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Submerged Zn bracelet anodes
      for (let a = 0; a < S.cpAnodes; a++) {
        ctx.fillStyle = "#cbd5e1";
        ctx.fillRect(lx - 18, 232 + a * 16, 36, 9);
      }
    });

    // Cross-bracing underwater
    ctx.strokeStyle = "#64748b"; ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(310, 215); ctx.lineTo(690, 295);
    ctx.moveTo(690, 215); ctx.lineTo(310, 295);
    ctx.stroke();

    // Platform Deck & Derrick Tower
    ctx.fillStyle = "#1e293b"; ctx.fillRect(250, 92, 500, 32);
    ctx.strokeStyle = "#ffd166"; ctx.lineWidth = 2.5; ctx.strokeRect(250, 92, 500, 32);
    // Derrick truss
    ctx.strokeStyle = "#e2e8f0"; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(465, 92); ctx.lineTo(490, 22); ctx.lineTo(510, 22); ctx.lineTo(535, 92);
    ctx.moveTo(475, 68); ctx.lineTo(525, 68);
    ctx.moveTo(483, 44); ctx.lineTo(517, 44);
    ctx.stroke();
    // Flare boom on right
    ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(750, 102); ctx.lineTo(815, 68); ctx.stroke();
    if (S.oilFlow > 300 || S.running) {
      const fSize = 10 + Math.sin(S.time * 16) * 4;
      const fg = ctx.createRadialGradient(820, 62, 2, 820, 62, fSize * 2.2);
      fg.addColorStop(0, "#fff7ed"); fg.addColorStop(0.5, "#f97316"); fg.addColorStop(1, "rgba(239,68,68,0)");
      ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(820, 62, fSize * 2.2, 0, Math.PI * 2); ctx.fill();
    }

    // 4. Center Wellbore Casing + Subsea BOP + Downhole Tubing (x = 500)
    // Outer casing
    ctx.fillStyle = "#334155"; ctx.fillRect(482, 124, 36, 310);
    // Inner production tubing colored by alloy!
    const tubeCol = S.tubing === "a825" ? "#2ee8a5" : S.tubing === "cr13" ? "#38d6ff" : "#94a3b8";
    ctx.fillStyle = tubeCol; ctx.fillRect(491, 124, 18, 300);

    // Animated fluid flow inside tubing!
    if (S.running) {
      const isAcid = S.runT < 9 && S.acidFluid !== "none";
      const fluidCol = isAcid ? (S.acidFluid === "mud_hf" ? "#a3e635" : "#facc15") : S.oilFlow > 100 ? "#111827" : "#38bdf8";
      ctx.fillStyle = fluidCol;
      ctx.fillRect(495, 124, 10, 298);
      // Flow chevrons
      ctx.fillStyle = isAcid ? "#ecfccb" : "#ffd166";
      const dir = isAcid ? 1 : -1;
      for (let k = 0; k < 7; k++) {
        const yy = 140 + ((k * 44 + (dir * S.time * 90) % 44 + 44) % 270);
        ctx.fillRect(497, yy, 6, 8);
      }
    }

    // Subsea BOP Stack at seabed (y = 282..314)
    ctx.fillStyle = "#f59e0b"; ctx.fillRect(466, 282, 68, 30);
    ctx.strokeStyle = "#fef3c7"; ctx.lineWidth = 2; ctx.strokeRect(466, 282, 68, 30);
    ctx.fillStyle = "#111827"; ctx.font = "bold 10px 'SF Mono', monospace"; ctx.textAlign = "center";
    ctx.fillText("SUBSEA BOP", 500, 301);

    // Perforation / Acidized rock pocket at y = 415
    const cavR = 16 + (S.rockDissolved / 100) * 44;
    const cavG = ctx.createRadialGradient(500, 415, 4, 500, 415, cavR);
    cavG.addColorStop(0, S.acidFluid === "mud_hf" && S.running ? "rgba(163,230,53,0.78)" : "rgba(255,209,102,0.55)");
    cavG.addColorStop(1, "rgba(15,23,42,0)");
    ctx.fillStyle = cavG; ctx.beginPath(); ctx.arc(500, 415, cavR, 0, Math.PI * 2); ctx.fill();

    // 5. Right-Side Educational Callout Panel ("OIL RIG / LEO says GER" Live Electron Diagram!)
    const px = 860, py = 122, pw = 398, ph = 315;
    ctx.fillStyle = "rgba(8, 15, 34, 0.88)";
    ctx.strokeStyle = "rgba(56, 214, 255, 0.6)"; ctx.lineWidth = 1.8;
    ctx.beginPath(); ctx.roundRect(px, py, pw, ph, 14); ctx.fill(); ctx.stroke();

    ctx.fillStyle = "#ffd166"; ctx.font = "bold 12px 'SF Mono', monospace"; ctx.textAlign = "left";
    ctx.fillText("LIVE ELECTROCHEMISTRY // OIL RIG & 4 ZONES", px + 14, py + 24);

    // Anode vs Cathode animated electron flow bar
    ctx.fillStyle = "#ff7058"; ctx.font = "bold 11px 'SF Mono', monospace";
    ctx.fillText("ANODE (OIL / LEO):  Fe → Fe²⁺ + 2e⁻", px + 14, py + 48);
    ctx.fillStyle = "#38d6ff";
    ctx.fillText("CATHODE (RIG / GER): O₂ + 2H₂O + 4e⁻ → 4OH⁻", px + 14, py + 66);
    ctx.fillStyle = "#a3e635";
    ctx.fillText("ACIDIZING: SiO₂ + 6HF → H₂SiF₆ + 2H₂O", px + 14, py + 84);

    // 4-Zone Health Bars
    const bars = [
      { lbl: "1. SPLASH ZONE (Air/Wave)", hp: S.splashHP, note: S.splashProt === "monel" ? "Monel-400 OK" : "CP CANNOT REACH AIR!" },
      { lbl: "2. SUBSEA BOP (CP)", hp: S.bopHP, note: `E = ${m.subE.toFixed(2)} V (Target ≤ -0.80V)` },
      { lbl: "3. DOWNHOLE TUBING", hp: S.tubingHP, note: `${S.tubing.toUpperCase()} · Inhib ${S.acidInhibPct.toFixed(1)}%` },
      { lbl: "4. RESERVOIR UNLOCK", hp: S.rockDissolved, note: S.acidFluid === "mud_hf" ? "12% HCl + 3% HF Active" : "Needs HF Mud Acid!" }
    ];
    bars.forEach((b, idx) => {
      const by = py + 106 + idx * 50;
      ctx.fillStyle = "#e2e8f0"; ctx.font = "bold 10.5px 'SF Mono', monospace";
      ctx.fillText(b.lbl, px + 14, by);
      ctx.fillStyle = "#94a3b8"; ctx.font = "10px 'SF Mono', monospace"; ctx.textAlign = "right";
      ctx.fillText(b.note, px + pw - 14, by); ctx.textAlign = "left";
      ctx.fillStyle = "#0f172a"; ctx.fillRect(px + 14, by + 7, pw - 28, 12);
      const col = idx === 3 ? "#ffd166" : b.hp > 60 ? "#2ee8a5" : b.hp > 30 ? "#ffaa33" : "#ff4769";
      ctx.fillStyle = col; ctx.fillRect(px + 14, by + 7, (pw - 28) * Math.max(0, Math.min(1, b.hp / 100)), 12);
    });

    // Zone callout tags on rig (Directly Clickable Tactile Hotspots!)
    ctx.font = "bold 9.5px 'SF Mono', monospace"; ctx.textAlign = "left";
    ctx.fillStyle = S.splashProt === "monel" ? "#2ee8a5" : "#ff7058";
    ctx.fillText(S.splashProt === "monel" ? "◀ MONEL-400 ✓" : "◀ SPLASH [CLICK]", 332, 198);
    ctx.fillStyle = S.cpAnodes >= 3 ? "#2ee8a5" : "#ffd166";
    ctx.fillText(`◀ ANODES: ${S.cpAnodes}/4`, 332, 260);
    ctx.fillStyle = S.tubing === "a825" ? "#2ee8a5" : "#38d6ff";
    ctx.fillText(`◀ TUBING: ${S.tubing.toUpperCase()} [CLICK]`, 528, 348);
    ctx.fillStyle = "#a3e635";
    ctx.fillText(S.acidFluid === "mud_hf" ? "◀ ROCK: HCl+HF ✓ [CLICK]" : "◀ SILICATE ROCK [CLICK HF]", 535, 420);

    // Underwater bubbles
    ctx.fillStyle = "rgba(186, 230, 253, 0.5)";
    S.bubbles.forEach(b => { ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill(); });

    // Failure explosion / acid spray particles
    S.particles.forEach(p => {
      ctx.fillStyle = p.col;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
    });
  }

  function drawScope() {
    const sw = sCv.width, sh = sCv.height;
    sctx.clearRect(0, 0, sw, sh);
    sctx.fillStyle = "#041214"; sctx.fillRect(0, 0, sw, sh);
    const pad = { l: 48, r: 18, t: 22, b: 28 };
    const pw = sw - pad.l - pad.r, ph = sh - pad.t - pad.b;

    // Grid
    sctx.strokeStyle = "rgba(46,232,165,0.14)"; sctx.lineWidth = 1;
    for (let i = 0; i <= 4; i++) {
      const y = pad.t + (ph / 4) * i;
      sctx.beginPath(); sctx.moveTo(pad.l, y); sctx.lineTo(sw - pad.r, y); sctx.stroke();
    }

    const m = calcMetrics();
    if (S.scope === "splash") {
      // Classic Offshore Height vs Corrosion Rate Profile showing the Splash Zone Peak!
      sctx.fillStyle = "#ffd166"; sctx.font = "bold 10px 'SF Mono', monospace";
      sctx.fillText("OFFSHORE HEIGHT vs CORROSION RATE (SPLASH PEAK!)", pad.l, 14);
      const pts = [
        { z: 0.95, cr: 0.4, lbl: "Marine Air" },
        { z: 0.72, cr: S.splashProt === "monel" ? 0.15 : 3.85, lbl: "SPLASH ZONE" },
        { z: 0.52, cr: 0.65, lbl: "Tidal" },
        { z: 0.28, cr: m.subCR, lbl: "Submerged (CP)" },
        { z: 0.08, cr: 0.12, lbl: "Mud Zone" }
      ];
      sctx.strokeStyle = S.splashProt === "monel" ? "#2ee8a5" : "#ff7058"; sctx.lineWidth = 2.8;
      sctx.beginPath();
      pts.forEach((p, idx) => {
        const x = pad.l + (p.cr / 4.2) * pw;
        const y = pad.t + (1 - p.z) * ph;
        if (idx === 0) sctx.moveTo(x, y); else sctx.lineTo(x, y);
      });
      sctx.stroke();
      pts.forEach(p => {
        const x = pad.l + (p.cr / 4.2) * pw;
        const y = pad.t + (1 - p.z) * ph;
        sctx.fillStyle = "#fff"; sctx.beginPath(); sctx.arc(x, y, 3.5, 0, Math.PI * 2); sctx.fill();
        sctx.fillStyle = "#cfe2ff"; sctx.font = "9px 'SF Mono', monospace";
        sctx.fillText(p.lbl, Math.min(sw - 85, x + 7), y + 3);
      });
      sctx.fillStyle = "#94a3b8"; sctx.fillText("Corrosion Rate (mm/yr) →", pad.l + pw * 0.35, sh - 8);
    } else if (S.scope === "acid") {
      // Exponential Acidizing Inhibitor Curve
      sctx.fillStyle = "#ffd166"; sctx.font = "bold 10px 'SF Mono', monospace";
      sctx.fillText("12% HCl + 3% HF CORROSION vs INHIBITOR DOSE", pad.l, 14);
      sctx.strokeStyle = "#38d6ff"; sctx.lineWidth = 2.5;
      sctx.beginPath();
      for (let i = 0; i <= 30; i++) {
        const pct = (i / 30) * 1.5;
        const cr = 68 * Math.exp(-pct * 3.1);
        const x = pad.l + (pct / 1.5) * pw;
        const y = pad.t + ph - (cr / 72) * ph;
        if (i === 0) sctx.moveTo(x, y); else sctx.lineTo(x, y);
      }
      sctx.stroke();
      const cx = pad.l + (S.acidInhibPct / 1.5) * pw;
      const cy = pad.t + ph - (Math.min(70, m.tubingAcidCR) / 72) * ph;
      sctx.fillStyle = "#ffd166"; sctx.beginPath(); sctx.arc(cx, cy, 5.5, 0, Math.PI * 2); sctx.fill();
      sctx.fillStyle = "#fff"; sctx.font = "9.5px 'SF Mono', monospace";
      sctx.fillText(`Now: ${S.acidInhibPct.toFixed(1)}% -> ${m.tubingAcidCR.toFixed(1)} mm/yr`, Math.min(sw - 165, cx + 8), Math.max(28, cy - 6));
      sctx.fillStyle = "#94a3b8"; sctx.fillText("Organic Acidizing Inhibitor (0 → 1.5 wt%)", pad.l + pw * 0.22, sh - 8);
    } else {
      // OIL RIG Mixed-Potential Evans Diagram
      sctx.fillStyle = "#ffd166"; sctx.font = "bold 10px 'SF Mono', monospace";
      sctx.fillText("MIXED-POTENTIAL EVANS (OIL: Fe→Fe²⁺ vs RIG: H⁺/O₂)", pad.l, 14);
      sctx.strokeStyle = "#ff7058"; sctx.lineWidth = 2.4;
      sctx.beginPath(); sctx.moveTo(pad.l + 15, pad.t + ph - 12); sctx.lineTo(pad.l + pw - 20, pad.t + 18); sctx.stroke();
      sctx.strokeStyle = "#38d6ff";
      sctx.beginPath(); sctx.moveTo(pad.l + 20, pad.t + 16); sctx.lineTo(pad.l + pw - 15, pad.t + ph - 16); sctx.stroke();
      sctx.fillStyle = "#ff7058"; sctx.font = "9.5px 'SF Mono', monospace";
      sctx.fillText("ANODE (OIL): Fe → Fe²⁺ + 2e⁻", pad.l + 16, pad.t + ph - 20);
      sctx.fillStyle = "#38d6ff";
      sctx.fillText("CATHODE (RIG): O₂ / 2H⁺ + 2e⁻", pad.l + pw - 175, pad.t + 26);
      sctx.fillStyle = "#2ee8a5";
      sctx.beginPath(); sctx.arc(pad.l + pw * 0.49, pad.t + ph * 0.51, 5, 0, Math.PI * 2); sctx.fill();
      sctx.fillText("Ecorr, icorr", pad.l + pw * 0.52, pad.t + ph * 0.53);
    }
  }

  // M09-Style Direct Canvas Tactile Rig Controls!
  cv.addEventListener("pointerdown", e => {
    if (!S.started || S.running) return;
    if (S.stage === 1) setStage(2);
    const r = cv.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W;
    const y = ((e.clientY - r.top) / r.height) * H;
    // Splash Zone on either rig leg (y: 165..225)
    if ((Math.abs(x - 310) < 42 || Math.abs(x - 690) < 42) && y >= 165 && y <= 225) {
      const next = S.splashProt === "cp_only" ? "paint" : (S.splashProt === "paint" ? "monel" : "cp_only");
      setCtrl("splashProt", next);
    } else if ((Math.abs(x - 310) < 42 || Math.abs(x - 690) < 42) && y > 225 && y <= 310) {
      setCtrl("cpAnodes", (S.cpAnodes + 1) % 5);
    } else if (Math.abs(x - 500) < 36 && y >= 125 && y <= 380) {
      const next = S.tubing === "l80" ? "cr13" : (S.tubing === "cr13" ? "a825" : "l80");
      setCtrl("tubing", next);
    } else if (Math.abs(x - 500) < 160 && y > 380) {
      const next = S.acidFluid === "none" ? "hcl_only" : (S.acidFluid === "hcl_only" ? "mud_hf" : "none");
      setCtrl("acidFluid", next);
    }
  });
  cv.addEventListener("pointermove", e => {
    if (!S.started || S.running) { cv.style.cursor = "default"; return; }
    const r = cv.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * W;
    const y = ((e.clientY - r.top) / r.height) * H;
    const hit = ((Math.abs(x - 310) < 42 || Math.abs(x - 690) < 42) && y >= 165 && y <= 310) ||
                (Math.abs(x - 500) < 36 && y >= 125 && y <= 380) ||
                (Math.abs(x - 500) < 160 && y > 380);
    cv.style.cursor = hit ? "pointer" : "default";
  });

  function drawWave() {
    wctx.clearRect(0, 0, wCv.width, wCv.height);
    wctx.strokeStyle = "#38d6ff"; wctx.lineWidth = 1.6;
    wctx.beginPath();
    for (let x = 0; x < wCv.width; x += 4) {
      const amp = S.running ? 8 : 3;
      const y = wCv.height / 2 + Math.sin(x * 0.08 + S.time * 7) * amp;
      if (x === 0) wctx.moveTo(x, y); else wctx.lineTo(x, y);
    }
    wctx.stroke();
  }

  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    drawRigScene();
    drawScope();
    drawWave();
    requestAnimationFrame(loop);
  }
  renderWorkBay();
  requestAnimationFrame(loop);
})();
