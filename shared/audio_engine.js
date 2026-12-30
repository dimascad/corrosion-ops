// =============================================================================
// CORROSION OPS // Shared Authentic TrekCore + Dual-Voice Audio Engine
// Every interaction & every mission sector has its OWN distinct clean sound!
// Voices:
//   - CORR-COMP (Ship / Lab Computer): Kokoro af_alloy
//   - ANTHONY   (Lead Engineer / Mentor Hints): Anthony's Oct 18 Qwen3-TTS clone
// =============================================================================

window.CorrAudio = (function () {
  let enabled = true;
  let voiceOn = true;
  let currentVoice = null;
  let currentSfx = null;
  let isSpeaking = false;
  let currentSpeaker = "computer"; // "computer" | "mentor"
  let speakingAmp = 0;
  let warnCooldown = 0;
  let viewFlip = false;

  const isSubdir = /\/(mission|bonus|fontana)[a-z0-9_]*\//i.test(window.location.pathname);
  const BASE = isSubdir ? ".." : ".";

  const SOUNDS = {
    wake:     `${BASE}/audition_trek/computerbeep_54.mp3`,                  // Voyager computer wake / init
    viewA:    `${BASE}/audition_trek/computerbeep_50.mp3`,                  // Clean short display chirp A
    viewB:    `${BASE}/audition_trek/computerbeep_51.mp3`,                  // Clean short display chirp B
    pick:     `${BASE}/audition_trek/computerbeep_17.mp3`,                  // Crisp light selection tap
    zone:     `${BASE}/audition_trek/computer_work_beep.mp3`,               // Station / hull zone focus shift
    open:     `${BASE}/audition_trek/communications_start_transmission.mp3`,// Deep-space / panel open chime
    close:    `${BASE}/audition_trek/computer_screen_off_button_push.mp3`,  // Close panel / toggle off
    process:  `${BASE}/audition_trek/computerbeep_56.mp3`,                  // Hardware install / active process
    scan:     `${BASE}/audition_trek/alert15.mp3`,                          // Alert D: sensor probe / CPP scan
    confirm:  `${BASE}/audition_trek/alert13.mp3`,                          // Alert C (10/10): confirm / lock
    deny:     `${BASE}/audition_trek/alert20.mp3`,                          // Alert E: command denied / mismatch
    engWarn:  `${BASE}/audition_trek/alert08.mp3`,                          // Alert A: approaching out of bounds
    medWarn:  `${BASE}/audition_trek/alert24.mp3`,                          // Alert F: milder caution
    highWarn: `${BASE}/audition_trek/alert09.mp3`,                          // Alert B: severe / trap triggered
    comms:    `${BASE}/audition_trek/ds9intercom.mp3`,                      // Incoming Anthony Mentor intercom
    critical: `${BASE}/audition_trek/critical.mp3`,                         // Escalated critical failure / breach
    done:     `${BASE}/audition_trek/done.wav`                              // Mission certified chime
  };

  // Distinct, clean, short audio signature per HQ mission beacon (Earth -> Europa!)
  const BEACON_PALETTE = [
    { key: "viewA",   rate: 0.94, vol: 0.44 }, // M01 Shoreline Bridge
    { key: "viewB",   rate: 0.98, vol: 0.44 }, // M02 Chemical Exchanger
    { key: "pick",    rate: 0.95, vol: 0.44 }, // M03 Offshore Rig
    { key: "zone",    rate: 1.00, vol: 0.46 }, // M04 RV Nernst Submersible
    { key: "viewA",   rate: 1.06, vol: 0.44 }, // M05 Subsea Pipeline
    { key: "viewB",   rate: 1.10, vol: 0.45 }, // M06 Aircraft Wing Spar
    { key: "wake",    rate: 1.04, vol: 0.44 }, // M07 Orbital Thermal Shield
    { key: "open",    rate: 1.08, vol: 0.46 }  // M08 Europa Cryobot
  ];

  const MENTOR_CLIPS = new Set([
    "m04_03_mismatch", "m04_04_pinhole", "m04_07_overbudget",
    "m04_09_win", "m04_10_fail",
    "m01_amphoteric_trap", "m01_h2_trap", "m01_win",
    "m02_lpr_done", "m02_erosion_trap", "m02_win",
    "m06_scc_trap", "m06_win",
    "m08_h2s_trap", "m08_win",
    "m09_backwards_trap", "m09_win",
    "m10_he_trap", "m10_win"
  ]);

  function playCue(key, vol = 0.48, rate = 1.0, interruptPrev = false) {
    if (!enabled) return;
    const src = SOUNDS[key];
    if (!src) return;
    try {
      if (interruptPrev && currentSfx) {
        currentSfx.pause();
        currentSfx.currentTime = 0;
      }
      const a = new Audio(src);
      a.volume = vol;
      if (rate !== 1.0) {
        a.preservesPitch = false;
        a.playbackRate = rate;
      }
      if (interruptPrev) currentSfx = a;
      a.play().catch(() => {});
    } catch (_) {}
  }

  let audioCtx = null;
  function getAudioCtx() {
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx && audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    return audioCtx;
  }
  function init() { return getAudioCtx(); }

  function updatePhysicsAudio(dt, tel) {
    if (warnCooldown > 0) warnCooldown -= dt;
    if (isSpeaking) speakingAmp = 0.35 + Math.random() * 0.65;
    else speakingAmp *= 0.82;

    if (!enabled || warnCooldown > 0 || !tel || window.__CORR_MODAL_OPEN__) return;
    if (tel.pitting > 0.45) {
      playCue("highWarn", 0.46);
      warnCooldown = 4.2;
    } else if (tel.pitting > 0.05 || tel.fizz > 0.55) {
      playCue("engWarn", 0.42);
      warnCooldown = 4.0;
    } else if (tel.stress > 0.4) {
      playCue("medWarn", 0.40);
      warnCooldown = 4.5;
    }
  }

  function speak(clipId, forceSpeaker = null) {
    if (!enabled || !voiceOn || !clipId) return;
    const speaker = forceSpeaker || (MENTOR_CLIPS.has(clipId) ? "mentor" : "computer");
    currentSpeaker = speaker;

    if (speaker === "mentor") {
      playCue("comms", 0.44);
    }

    const delayMs = speaker === "mentor" ? 380 : 40;
    try {
      if (currentVoice) {
        currentVoice.pause();
        currentVoice.currentTime = 0;
      }
      const a = new Audio(`${BASE}/voices/${clipId}.mp3?v=20261229k`);
      a.volume = speaker === "mentor" ? 0.94 : (clipId.startsWith("sherlock_") ? 0.92 : 0.84);
      a.onplay = () => { isSpeaking = true; };
      a.onended = () => { isSpeaking = false; };
      a.onerror = () => {
        // Fallback to local .wav if .mp3 not yet built
        if (!a.dataset.triedWav) {
          a.dataset.triedWav = "1";
          a.src = `${BASE}/voices/${clipId}.wav`;
          a.play().catch(() => { isSpeaking = false; });
        } else {
          isSpeaking = false;
        }
      };
      currentVoice = a;
      setTimeout(() => {
        if (currentVoice === a && enabled && voiceOn) {
          a.play().catch(() => { isSpeaking = false; });
        }
      }, delayMs);
    } catch (_) {
      isSpeaking = false;
    }
  }

  function stopVoice() {
    if (currentVoice) {
      currentVoice.pause();
      currentVoice.currentTime = 0;
    }
    isSpeaking = false;
  }

  return {
    init,
    playCue,
    updatePhysicsAudio,
    sfxWake()             { playCue("wake", 0.48, 1.0, true); },
    sfxBeacon(idx = 0)    {
      const p = BEACON_PALETTE[idx % BEACON_PALETTE.length];
      playCue(p.key, p.vol, p.rate, true);
    },
    sfxZone(idx = 0)      { playCue("zone", 0.46, 0.96 + (idx % 3) * 0.06, true); },
    sfxPick(idx = 0)      { playCue("pick", 0.42, 0.96 + (idx % 4) * 0.04, true); },
    sfxView()             { viewFlip = !viewFlip; playCue(viewFlip ? "viewA" : "viewB", 0.44, 1.0, true); },
    sfxOpenPanel()        { playCue("open", 0.46, 1.0, true); },
    sfxClosePanel()       { playCue("close", 0.46, 1.0, true); },
    sfxInstall()          { playCue("process", 0.48, 1.0, false); },
    sfxLockChime()        { playCue("confirm", 0.52, 1.0, false); },
    sfxDeny()             { playCue("deny", 0.50, 1.0, false); },
    sfxLCARS(good = true) { playCue(good ? "wake" : "deny", 0.46, 1.0, true); },
    sfxKnob()             { /* silent clean drag */ },
    sfxScan()             { playCue("scan", 0.48, 1.0, false); },
    sfxDiveStart()        { playCue("process", 0.54, 1.05, true); },
    sfxPinhole()          { playCue("highWarn", 0.54, 1.0, false); },
    sfxComms()            { playCue("comms", 0.46, 1.0, false); },
    sfxDone()             { playCue("done", 0.50, 1.0, false); this.sfxBuckeyeFanfare(); },
    sfxBuckeyeFanfare() {
      // Short 1.6s original celebratory brass + snare stinger (zero copyrighted melodies, never loops!)
      if (!enabled) return;
      try {
        const ctx = init();
        const now = ctx.currentTime + 0.04;
        const notes = [
          { f: 392.0, t: 0.00, d: 0.14 }, // G4
          { f: 523.3, t: 0.15, d: 0.14 }, // C5
          { f: 659.3, t: 0.30, d: 0.16 }, // E5
          { f: 784.0, t: 0.48, d: 0.45 }, // G5 (punch!)
          { f: 659.3, t: 0.96, d: 0.14 }, // E5
          { f: 1046.5, t: 1.12, d: 0.52 } // C6 triumphant finish
        ];
        notes.forEach(n => {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = "triangle";
          osc.frequency.setValueAtTime(n.f, now + n.t);
          g.gain.setValueAtTime(0.0001, now + n.t);
          g.gain.linearRampToValueAtTime(0.11, now + n.t + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.d);
          osc.connect(g); g.connect(ctx.destination);
          osc.start(now + n.t); osc.stop(now + n.t + n.d + 0.03);
        });
      } catch (_) {}
    },
    sfxCritical()         { playCue("critical", 0.56, 1.0, false); },
    sfxAlert()            { playCue("highWarn", 0.56, 1.05, false); },
    sfxSnap()             { playCue("confirm", 0.58, 1.15, false); },
    speak,
    stopVoice,
    getSpeakingAmp()      { return speakingAmp; },
    getSpeaker()          { return currentSpeaker; },
    isCurrentlySpeaking() { return isSpeaking; },
    isSpeaking()          { return isSpeaking; },
    isMentorClip(id)      { return MENTOR_CLIPS.has(id); },
    setEnabled(v)         { enabled = v; if (!v) stopVoice(); },
    setVoice(v)           { voiceOn = v; if (!v) stopVoice(); },
    isEnabled()           { return enabled; },
    isVoiceOn()           { return voiceOn; }
  };
})();

// Universal Canvas 2D electrochemistry subscript renderer: automatically turns
// E_pit, E_rp, E_corr, E_couple, E_op, i_L, K_ISCC, K_IC, K_IH, K_I, C_H into
// real lowered subscripts instead of ugly literal "_" underscores on every plot.
(function () {
  if (typeof CanvasRenderingContext2D === "undefined") return;
  const proto = CanvasRenderingContext2D.prototype;
  if (proto.__corrSubPatched) return;
  proto.__corrSubPatched = true;
  const origFillText = proto.fillText;
  const SUB_RE = /\b(E|i|I|K|C|A|R|V|v|k|pH|β)_(pit|rp|corr|couple|op|pass|pp|L|0|c|a|ISCC|IC|IH|I|H|diff|p|crit|sol|kerf|batt|th|max|min|b|prot)\b/g;

  proto.fillText = function (text, x, y, maxWidth) {
    const str = String(text);
    if (!str.includes("_") || !SUB_RE.test(str)) {
      return maxWidth !== undefined ? origFillText.call(this, str, x, y, maxWidth) : origFillText.call(this, str, x, y);
    }
    SUB_RE.lastIndex = 0;
    const runs = [];
    let last = 0, m;
    while ((m = SUB_RE.exec(str)) !== null) {
      if (m.index > last) runs.push({ t: str.slice(last, m.index), sub: false });
      runs.push({ t: m[1], sub: false });
      runs.push({ t: m[2], sub: true });
      last = m.index + m[0].length;
    }
    if (last < str.length) runs.push({ t: str.slice(last), sub: false });

    const baseFont = this.font;
    const sizeMatch = baseFont.match(/(\d+(?:\.\d+)?)px/);
    const basePx = sizeMatch ? parseFloat(sizeMatch[1]) : 12;
    const subPx = Math.max(7, Math.round(basePx * 0.72));
    const subFont = sizeMatch ? baseFont.replace(/(\d+(?:\.\d+)?)px/, `${subPx}px`) : baseFont;
    const dy = Math.round(basePx * 0.28);

    this.save();
    let totalW = 0;
    for (const r of runs) {
      this.font = r.sub ? subFont : baseFont;
      r.w = this.measureText(r.t).width;
      totalW += r.w;
    }
    const align = this.textAlign;
    let cx = x;
    if (align === "center") cx = x - totalW / 2;
    else if (align === "right" || align === "end") cx = x - totalW;
    this.textAlign = "left";

    for (const r of runs) {
      this.font = r.sub ? subFont : baseFont;
      origFillText.call(this, r.t, cx, r.sub ? y + dy : y);
      cx += r.w;
    }
    this.restore();
  };
})();

// =============================================================================
// GLOBAL BROWSER / MOBILE RESPONSIVE BRIDGE + CHROME ARROW-KEY SCROLL GUARD
// - Prevents ArrowUp/Down/Left/Right & Spacebar from scrolling the browser window
//   in Chrome while playing missions (unless typing in an input/textarea or modal).
// - Bridges single-finger touch gestures on every <canvas> to mousedown/move/up
//   so every draggable probe, alligator clip, floss & Cryobot works on mobile!
// =============================================================================
(function () {
  if (typeof window === "undefined") return;
  const ua = navigator.userAgent || "";
  const isTouch = ("ontouchstart" in window) || (navigator.maxTouchPoints > 0) || (window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
  const isMobile = window.innerWidth <= 980 || /iPhone|iPad|iPod|Android/i.test(ua);
  window.CorrDevice = {
    isTouch,
    isMobile,
    isChrome: /Chrome/i.test(ua) && !/Edg|OPR|DuckDuckGo/i.test(ua),
    isSafari: /Safari/i.test(ua) && !/Chrome/i.test(ua)
  };
  if (document.body) {
    if (isTouch) document.body.classList.add("corr-touch");
    if (isMobile) document.body.classList.add("corr-mobile");
  }

  // Stop Chrome/Firefox/Safari from scrolling the page when piloting with Arrow keys or Space!
  window.addEventListener("keydown", function (e) {
    if (window.__CORR_MODAL_OPEN__) return;
    if (e.target && /^(INPUT|TEXTAREA|SELECT|BUTTON)$/.test(e.target.tagName)) return;
    if (e.key === "ArrowUp" || e.key === "ArrowDown" || e.key === "ArrowLeft" || e.key === "ArrowRight" || e.key === " ") {
      e.preventDefault();
    }
  }, { passive: false });

  // Universal Touch -> Mouse bridge for interactive <canvas> widgets on iOS/Android!
  let activeTouchCanvas = null;
  function fireMouse(target, type, touch) {
    const ev = new MouseEvent(type, {
      bubbles: true, cancelable: true, view: window,
      clientX: touch.clientX, clientY: touch.clientY,
      screenX: touch.screenX, screenY: touch.screenY,
      button: 0, buttons: type === "mouseup" ? 0 : 1
    });
    target.dispatchEvent(ev);
  }
  document.addEventListener("touchstart", function (e) {
    if (window.__CORR_MODAL_OPEN__ || e.touches.length !== 1) return;
    const cv = e.target && e.target.closest ? e.target.closest("canvas") : null;
    if (!cv || cv.id === "wave-cv" || cv.id === "dust-cv") return;
    activeTouchCanvas = cv;
    e.preventDefault();
    fireMouse(cv, "mousedown", e.touches[0]);
  }, { passive: false });

  document.addEventListener("touchmove", function (e) {
    if (!activeTouchCanvas || e.touches.length !== 1) return;
    e.preventDefault();
    fireMouse(window, "mousemove", e.touches[0]);
    fireMouse(activeTouchCanvas, "mousemove", e.touches[0]);
  }, { passive: false });

  document.addEventListener("touchend", function (e) {
    if (!activeTouchCanvas) return;
    const t = (e.changedTouches && e.changedTouches[0]) || { clientX: 0, clientY: 0, screenX: 0, screenY: 0 };
    fireMouse(window, "mouseup", t);
    fireMouse(activeTouchCanvas, "mouseup", t);
    activeTouchCanvas = null;
  }, { passive: true });
})();
