// =============================================================================
// CORROSION OPS // Animated Public-Domain & Original Character Reaction Stage
// 100% Copyright-Safe Cast:
//   - glenn    : Sen. / Astronaut John Glenn (Cambridge, OH — Act III NASA Glenn)
//   - faraday  : Michael Faraday (1791–1867 — Electrolysis & Faraday's Law)
//   - sherlock : Sherlock Holmes (Public Domain — Forensic Failure Autopsies)
//   - leo      : Leo the Lion Scientist (Original Mascot — "OIL RIG / LEO says GER!")
//   - gremlin  : Ferrous the Rust Gremlin (Original Villain — taunts on corrosion!)
// =============================================================================

window.CorrChars = (function () {
  const isSubdir = /\/(mission|bonus|fontana)[a-z0-9_]*\//i.test(window.location.pathname);
  const BASE = isSubdir ? ".." : ".";

  const CAST = {
    anthony:  { name: "Anthony DiMascio",      role: "OSU MSE Classroom Host",          color: "#38d6ff", img: `${BASE}/assets/chars/anthony.jpg` },
    fontana:  { name: "Dr. Mars G. Fontana",   role: "OSU Fontana Corrosion Center",    color: "#ffd166", img: `${BASE}/assets/chars/fontana.jpg` },
    easley:   { name: "Dr. Annie Easley",      role: "NASA Glenn Rocket & Battery Lab", color: "#2ee8a5", img: `${BASE}/assets/chars/easley.jpg` },
    sato:     { name: "Dr. Norio Sato",        role: "Passive Films & Pitting Pioneer", color: "#59c8ff", img: `${BASE}/assets/chars/sato.jpg` },
    franklin: { name: "Dr. Ursula Franklin",   role: "Metallurgist & Materials Ethicist", color: "#c78aff", img: `${BASE}/assets/chars/franklin.jpg` },
    blodgett: { name: "Dr. Katharine Blodgett",role: "Monomolecular Thin-Film Pioneer", color: "#f472b6", img: `${BASE}/assets/chars/blodgett.jpg` },
    hawkins:  { name: "Dr. Walter L. Hawkins", role: "Bell Labs Degradation Pioneer",   color: "#ffaa33", img: `${BASE}/assets/chars/hawkins.jpg` },
    pourbaix: { name: "Dr. Marcel Pourbaix",   role: "Creator of E–pH Diagrams",        color: "#60a5fa", img: `${BASE}/assets/chars/pourbaix.jpg` },
    glenn:    { name: "John Glenn",            role: "Ohio Astronaut & NASA Glenn",     color: "#38d6ff", img: `${BASE}/assets/chars/glenn.jpg` },
    faraday:  { name: "Michael Faraday",       role: "Electrochemistry Pioneer",        color: "#ffd166", img: `${BASE}/assets/chars/faraday.jpg` },
    sherlock: { name: "Sherlock Holmes",       role: "Forensic Failure Detective",      color: "#c78aff", img: `${BASE}/assets/chars/sherlock.jpg` },
    leo:      { name: "Leo the Lion",          role: "LEO says GER · OIL RIG!",         color: "#2ee8a5", img: `${BASE}/assets/chars/leo.jpg` },
    gremlin:  { name: "Ferrous Gremlin",       role: "Iron-Oxide Saboteur",             color: "#ff7058", img: `${BASE}/assets/chars/gremlin.jpg` }
  };

  let mounted = false;
  let hideTimer = null;

  function mount() {
    if (mounted) return;
    mounted = true;
    const style = document.createElement("style");
    style.textContent = `
      .corr-char-toast {
        position: fixed; left: 16px; bottom: 16px; z-index: 80;
        display: flex; align-items: center; gap: 11px;
        max-width: min(440px, 90vw);
        background: linear-gradient(155deg, rgba(16, 26, 54, 0.96), rgba(7, 12, 28, 0.98));
        border: 2px solid var(--char-col, #ffd166);
        border-left: 7px solid var(--char-col, #ffd166);
        border-radius: 18px 14px 18px 10px;
        padding: 9px 13px 9px 10px;
        box-shadow: 0 18px 46px rgba(0, 0, 0, 0.78);
        backdrop-filter: blur(8px);
        transform: translateY(130%); opacity: 0; pointer-events: none;
        transition: transform 0.36s cubic-bezier(0.22, 1.25, 0.36, 1), opacity 0.25s ease;
      }
      .corr-char-toast.show { transform: translateY(0); opacity: 1; pointer-events: auto; }
      .corr-char-avatar {
        width: 66px; height: 66px; border-radius: 50%; flex-shrink: 0;
        border: 2.5px solid var(--char-col, #ffd166);
        object-fit: cover; background: #0d1630;
        box-shadow: 0 0 16px rgba(0,0,0,0.65);
        animation: corrCharBob 1.9s ease-in-out infinite;
      }
      .corr-char-toast.mood-panic .corr-char-avatar { animation: corrCharShake 0.32s ease-in-out infinite; }
      .corr-char-toast.mood-cheer .corr-char-avatar { animation: corrCharBounce 0.65s ease-in-out infinite; }
      @keyframes corrCharBob    { 0%,100% { transform: translateY(0) rotate(-1.5deg); } 50% { transform: translateY(-4px) rotate(2deg); } }
      @keyframes corrCharShake  { 0%,100% { transform: translateX(0) rotate(-3deg); } 50% { transform: translateX(3px) rotate(3deg); } }
      @keyframes corrCharBounce { 0%,100% { transform: translateY(0) scale(1); } 50% { transform: translateY(-7px) scale(1.06); } }
      .corr-char-body { flex: 1; min-width: 0; font-family: "Avenir Next", -apple-system, sans-serif; }
      .corr-char-top { display: flex; justify-content: space-between; align-items: center; gap: 6px; margin-bottom: 3px; }
      .corr-char-name { font-family: "SF Mono", Menlo, monospace; font-size: 10.5px; font-weight: 900; color: var(--char-col, #ffd166); letter-spacing: 0.04em; text-transform: uppercase; }
      .corr-char-role { font-size: 9.5px; color: #9eb4d6; font-weight: 700; }
      .corr-char-msg { font-size: 12px; line-height: 1.38; color: #eef5ff; }
      .corr-char-msg b { color: #ffd166; }
      .corr-char-x { background: none; border: none; color: #94a3b8; font-size: 16px; cursor: pointer; padding: 0 2px; line-height: 1; }
      .corr-char-x:hover { color: #fff; }
      .corr-char-ack {
        margin-top: 7px; display: none; align-items: center; gap: 6px;
        background: linear-gradient(135deg, rgba(199,138,255,0.22), rgba(56,214,255,0.18));
        border: 1.5px solid var(--char-col, #c78aff); color: #f8fafc;
        border-radius: 99px; padding: 4px 11px;
        font-family: "SF Mono", Menlo, monospace; font-size: 10px; font-weight: 900;
        cursor: pointer;
      }
      .corr-char-ack:hover { filter: brightness(1.18); }
      .corr-char-toast.is-sticky .corr-char-ack { display: inline-flex; }
      .corr-badge-inline {
        display: flex; align-items: center; gap: 11px; text-align: left;
        background: rgba(8, 15, 34, 0.88); border: 1.5px solid var(--char-col, #ffd166);
        border-left: 5px solid var(--char-col, #ffd166); border-radius: 14px;
        padding: 9px 12px; margin: 10px 0;
      }
      .corr-badge-inline img {
        width: 58px; height: 58px; border-radius: 50%; object-fit: cover;
        border: 2px solid var(--char-col, #ffd166); flex-shrink: 0;
        animation: corrCharBob 2.2s ease-in-out infinite;
      }
      @media (max-width: 980px) {
        .corr-char-toast { left: 8px; right: 8px; bottom: 58px; max-width: none; }
        .corr-char-avatar { width: 52px; height: 52px; }
      }
    `;
    document.head.appendChild(style);
    const el = document.createElement("div");
    el.id = "corr-char-toast";
    el.className = "corr-char-toast";
    el.innerHTML = `
      <img class="corr-char-avatar" id="corr-char-img" alt="Character Host" />
      <div class="corr-char-body">
        <div class="corr-char-top">
          <div><span class="corr-char-name" id="corr-char-name"></span> <span class="corr-char-role" id="corr-char-role"></span></div>
          <button class="corr-char-x" onclick="CorrChars.hide()" title="Dismiss">✕</button>
        </div>
        <div class="corr-char-msg" id="corr-char-msg"></div>
        <button class="corr-char-ack" id="corr-char-ack" onclick="CorrChars.hide()">✓ GOT IT — DISMISS</button>
      </div>
    `;
    document.body.appendChild(el);
  }

  function show(charId, htmlMsg, mood = "idle", durationMs = 7500, voiceKey = null) {
    mount();
    const ch = CAST[charId] || CAST.faraday;
    const isSticky = charId === "sherlock" || durationMs === 0;
    const el = document.getElementById("corr-char-toast");
    el.style.setProperty("--char-col", ch.color);
    el.className = `corr-char-toast show mood-${mood}${isSticky ? " is-sticky" : ""}`;
    document.getElementById("corr-char-img").src = ch.img;
    document.getElementById("corr-char-name").textContent = ch.name;
    document.getElementById("corr-char-role").textContent = `· ${ch.role}`;
    document.getElementById("corr-char-msg").innerHTML = htmlMsg;
    if (hideTimer) clearTimeout(hideTimer);
    if (!isSticky && durationMs > 0) hideTimer = setTimeout(() => hide(), durationMs);
    if (voiceKey && window.CorrAudio) {
      CorrAudio.speak(voiceKey);
    }
  }

  function hide() {
    const el = document.getElementById("corr-char-toast");
    if (el) el.classList.remove("show");
  }

  function inlineCard(charId, htmlMsg) {
    mount();
    const ch = CAST[charId] || CAST.sherlock;
    return `
      <div class="corr-badge-inline" style="--char-col:${ch.color};">
        <img src="${ch.img}" alt="${ch.name}" />
        <div style="font-size:12px;line-height:1.42;color:#e6f0ff;">
          <div style="font-family:'SF Mono',monospace;font-size:10px;font-weight:900;color:${ch.color};margin-bottom:2px;">${ch.name.toUpperCase()} · ${ch.role.toUpperCase()}</div>
          ${htmlMsg}
        </div>
      </div>
    `;
  }

  return { CAST, show, hide, inlineCard };
})();
