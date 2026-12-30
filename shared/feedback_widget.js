// =============================================================================
// CORROSION OPS // Built-In Per-Mission Feedback Portal Widget (Firestore Live!)
// Auto-mounts on every page so family, testers & Prof. Locke can send pinpoint
// critique straight into Anthony's Cloud Firestore inbox (zero login needed!),
// plus automatic one-time sync of any locally saved critiques from localStorage!
// =============================================================================

(function () {
  const REPO_URL = "https://github.com/dimascad/corrosion-ops";
  const FEEDBACK_EMAIL = "anthony.d.dimascio.jr@gmail.com";
  const STORE_KEY = "corrosion_ops_feedback_log_v1";
  const SYNCED_KEY = "corrosion_ops_feedback_synced_v1";

  const ALLOWED_PARTS = [
    "Art & Animation",
    "Electrochemistry Plots",
    "Voices & Audio",
    "Gameplay & Controls",
    "Layout / Bug",
    "New Mission Idea"
  ];

  // Official Firebase Web App config (corrosion-ops-feedback / corrosion-feedback)
  const FIREBASE_CONFIG = {
    projectId: "corrosion-ops-feedback",
    appId: "1:695370506710:web:e6c03260ff23eefa4ac477",
    storageBucket: "corrosion-ops-feedback.firebasestorage.app",
    apiKey: "AIzaSyBNkYQlcXjww19V6ZZrkOsQ03vtajtNogE",
    authDomain: "corrosion-ops-feedback.firebaseapp.com",
    messagingSenderId: "695370506710",
    measurementId: "G-ER9WN25NRP"
  };
  const FIRESTORE_DB_ID = "feedback-db";

  let fsClientPromise = null;
  function getFirestoreClient() {
    if (fsClientPromise) return fsClientPromise;
    fsClientPromise = (async () => {
      const [{ initializeApp, getApps }, { getFirestore, collection, addDoc, serverTimestamp }] = await Promise.all([
        import("https://www.gstatic.com/firebasejs/11.6.0/firebase-app.js"),
        import("https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js")
      ]);
      const app = getApps().length ? getApps()[0] : initializeApp(FIREBASE_CONFIG);
      const db = getFirestore(app, FIRESTORE_DB_ID);
      return { db, collection, addDoc, serverTimestamp };
    })();
    return fsClientPromise;
  }

  function detectSection() {
    const p = window.location.pathname;
    if (p.includes("fontana_labs")) return "Fontana Virtual Labs (OSU MSE 5951 Labs 1–5)";
    if (p.includes("mission01")) return "M01 — Coastal Suspension Bridge";
    if (p.includes("mission02")) return "M02 — Chemical Heat Exchanger";
    if (p.includes("mission03")) return "M03 — Offshore Oil Rig";
    if (p.includes("mission04")) return "M04 — RV Nernst Submersible";
    if (p.includes("mission05")) return "M05 — Buried Pipeline CP";
    if (p.includes("mission06")) return "M06 — Aircraft Wing Spar (SCC)";
    if (p.includes("mission07")) return "M07 — Spacecraft Heat Shield";
    if (p.includes("mission08")) return "M08/M13 — Europa & Enceladus Cryobot";
    if (p.includes("mission09")) return "M09 — Electrochemical Jailbreak";
    if (p.includes("mission10")) return "M10 — Jet Landing Gear (Urea HE)";
    if (p.includes("mission11")) return "M11 — RMS Titanic Hull & Rivets";
    if (p.includes("mission12")) return "M12 — Roller Coaster Coatings";
    if (p.includes("mission14")) return "M14 — Venus Cloud Probe";
    if (p.includes("mission15")) return "M15 — Flint Water Pipes (Pb)";
    if (p.includes("bonus01")) return "Bonus 01 — Tooth Enamel Biofilm MIC";
    return "HQ — Prof. Locke Lab & World Map";
  }

  let rating = 4;
  let part = "Gameplay & Controls";

  function injectCSS() {
    if (document.getElementById("fb-widget-css")) return;
    const s = document.createElement("style");
    s.id = "fb-widget-css";
    s.textContent = `
      .fb-fab {
        position: fixed; bottom: 14px; right: 16px; z-index: 8500;
        background: linear-gradient(135deg, #ffd166 0%, #ff7058 100%);
        color: #160902; border: 2px solid #fff0c2; border-radius: 99px;
        padding: 7px 14px; font-family: "SF Mono", Menlo, monospace;
        font-size: 11px; font-weight: 900; letter-spacing: 0.05em;
        cursor: pointer; box-shadow: 0 8px 24px rgba(0,0,0,0.55);
        transition: transform 0.14s, filter 0.14s;
      }
      .fb-fab:hover { transform: translateY(-2px); filter: brightness(1.08); }

      .fb-backdrop {
        position: fixed; inset: 0; z-index: 9500;
        background: rgba(4, 9, 24, 0.78); backdrop-filter: blur(6px);
        display: none; align-items: center; justify-content: center;
      }
      .fb-backdrop.show { display: flex; }

      .fb-card {
        width: min(520px, 92vw);
        background: linear-gradient(165deg, #192852 0%, #0b132b 100%);
        border: 2.5px solid #ffaa33; border-left: 9px solid #38d6ff;
        border-radius: 22px 12px 22px 12px; padding: 20px 22px;
        color: #f1f5f9; font-family: "Avenir Next", -apple-system, sans-serif;
        box-shadow: 0 26px 70px rgba(0,0,0,0.85);
        display: flex; flex-direction: column; gap: 11px;
      }
      .fb-title { display: flex; justify-content: space-between; align-items: center; }
      .fb-title h3 { font-size: 19px; font-weight: 900; color: #fff; margin: 0; }
      .fb-sec { font-family: "SF Mono", monospace; font-size: 10.5px; color: #38d6ff; font-weight: 800; }
      .fb-chips { display: flex; flex-wrap: wrap; gap: 5px; }
      .fb-chip {
        background: #132040; border: 1.5px solid rgba(110,165,255,0.35);
        color: #cbd5e1; border-radius: 99px; padding: 5px 10px;
        font-family: "SF Mono", monospace; font-size: 10px; font-weight: 800; cursor: pointer;
      }
      .fb-chip.active { background: linear-gradient(135deg, #38d6ff, #0088ee); color: #031524; border-color: #aef0ff; }
      .fb-stars { display: flex; gap: 6px; align-items: center; font-size: 22px; cursor: pointer; }
      .fb-star { opacity: 0.3; transition: opacity 0.12s, transform 0.12s; }
      .fb-star.on { opacity: 1; color: #ffd166; }
      .fb-input, .fb-area {
        width: 100%; background: rgba(6,12,28,0.9);
        border: 1.5px solid rgba(110,165,255,0.4); border-radius: 10px;
        color: #f8fafc; padding: 9px 11px; font-family: inherit; font-size: 13px;
        outline: none; user-select: text;
      }
      .fb-area { min-height: 92px; resize: vertical; }
      .fb-send-primary {
        width: 100%; border: 1.5px solid #ffe8a3; border-radius: 99px; padding: 11px 14px;
        background: linear-gradient(135deg, #2ee8a5 0%, #0f9e6e 100%);
        color: #032217; font-family: "SF Mono", monospace; font-size: 12px; font-weight: 900;
        cursor: pointer; letter-spacing: 0.05em;
        box-shadow: 0 6px 20px rgba(46, 232, 165, 0.4);
      }
      .fb-send-primary:hover { filter: brightness(1.08); }
      .fb-send-primary:disabled { opacity: 0.65; cursor: wait; }
      .fb-actions { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 7px; }
      .fb-btn {
        border: none; border-radius: 99px; padding: 9px 10px;
        font-family: "SF Mono", monospace; font-size: 10px; font-weight: 900;
        cursor: pointer; text-align: center;
      }
      .fb-btn.copy  { background: linear-gradient(135deg, #2ee8a5, #0f9e6e); color: #032217; }
      .fb-btn.mail  { background: linear-gradient(135deg, #ffd166, #ffaa33); color: #160a02; }
      .fb-btn.gh    { background: linear-gradient(135deg, #c78aff, #8b5cf6); color: #140526; }
      .fb-toast { font-family: "SF Mono", monospace; font-size: 10.5px; color: #2ee8a5; min-height: 15px; }
    `;
    document.head.appendChild(s);
  }

  function buildPayload() {
    const sec = detectSection();
    const who = (document.getElementById("fb-name").value || "Family / Tester").trim();
    const msg = (document.getElementById("fb-text").value || "").trim();
    const stars = "★".repeat(rating) + "☆".repeat(5 - rating);
    return {
      section: sec,
      part,
      rating,
      stars,
      who,
      msg,
      url: window.location.href,
      time: new Date().toLocaleString()
    };
  }

  function entryFingerprint(p) {
    return `${p.time || ""}|${p.section || ""}|${(p.msg || "").slice(0, 80)}`;
  }

  function getSyncedSet() {
    try { return new Set(JSON.parse(localStorage.getItem(SYNCED_KEY) || "[]")); }
    catch (_) { return new Set(); }
  }

  function markSynced(fp) {
    try {
      const s = getSyncedSet();
      s.add(fp);
      localStorage.setItem(SYNCED_KEY, JSON.stringify([...s].slice(-100)));
    } catch (_) {}
  }

  function saveLocal(p) {
    try {
      const arr = JSON.parse(localStorage.getItem(STORE_KEY) || "[]");
      arr.unshift(p);
      localStorage.setItem(STORE_KEY, JSON.stringify(arr.slice(0, 50)));
    } catch (_) {}
  }

  async function submitToFirestore(p, source = "widget") {
    const msg = String(p.msg || "").trim().slice(0, 4000);
    if (!msg) return false;
    const { db, collection, addDoc, serverTimestamp } = await getFirestoreClient();
    const docData = {
      section: String(p.section || detectSection()).trim().slice(0, 120) || "Corrosion Ops",
      part: ALLOWED_PARTS.includes(p.part) ? p.part : "Gameplay & Controls",
      rating: Math.max(1, Math.min(5, Math.round(Number(p.rating) || 4))),
      who: String(p.who || "Family / Tester").trim().slice(0, 80) || "Family / Tester",
      msg,
      url: String(p.url || window.location.href).slice(0, 500),
      clientTime: String(p.time || new Date().toLocaleString()).slice(0, 64),
      createdAt: serverTimestamp(),
      status: "new",
      source: source === "local_sync" ? "local_sync" : "widget"
    };
    await addDoc(collection(db, "feedback"), docData);
    markSynced(entryFingerprint(p));
    return true;
  }

  // Auto-upload any earlier locally-saved critiques from before Firestore went live!
  async function syncPendingLocalFeedback(fabEl) {
    try {
      const arr = JSON.parse(localStorage.getItem(STORE_KEY) || "[]");
      if (!Array.isArray(arr) || !arr.length) return;
      const synced = getSyncedSet();
      let count = 0;
      for (const item of arr) {
        if (!item || !String(item.msg || "").trim()) continue;
        const fp = entryFingerprint(item);
        if (synced.has(fp)) continue;
        try {
          await submitToFirestore(item, "local_sync");
          count++;
        } catch (_) {
          // Will retry on next page load if offline
          break;
        }
      }
      if (count > 0 && fabEl) {
        fabEl.textContent = `💬 FEEDBACK (✓ ${count} SYNCED)`;
        setTimeout(() => { fabEl.textContent = "💬 FEEDBACK"; }, 5000);
      }
    } catch (_) {}
  }

  function formatText(p) {
    return [
      `CORROSION OPS FEEDBACK`,
      `Section: ${p.section}`,
      `Focus Part: ${p.part}`,
      `Rating: ${p.stars} (${p.rating}/5)`,
      `From: ${p.who}`,
      `Notes: ${p.msg || "(no comment)"}`,
      `Page: ${p.url}`
    ].join("\n");
  }

  function init() {
    injectCSS();
    const fab = document.createElement("button");
    fab.className = "fb-fab";
    fab.textContent = "💬 FEEDBACK";
    fab.title = "Share critique or ideas on this specific part of Corrosion Ops";
    document.body.appendChild(fab);

    // Gently sync any previously-saved localStorage critiques right into Firestore!
    setTimeout(() => syncPendingLocalFeedback(fab), 900);

    const bd = document.createElement("div");
    bd.className = "fb-backdrop";
    bd.id = "fb-backdrop";

    bd.innerHTML = `
      <div class="fb-card">
        <div class="fb-title">
          <div>
            <div class="fb-sec" id="fb-sec-lbl">${detectSection()}</div>
            <h3>Share Feedback on This Part</h3>
          </div>
          <button style="background:none;border:none;color:#94a3b8;font-size:20px;cursor:pointer;" id="fb-close">✕</button>
        </div>

        <div class="fb-chips" id="fb-chips">
          ${ALLOWED_PARTS.map(p => `<button class="fb-chip ${p === part ? 'active' : ''}" data-p="${p}">${p}</button>`).join("")}
        </div>

        <div class="fb-stars" id="fb-stars">
          <span style="font-size:11px;font-family:'SF Mono',monospace;color:#94a3b8;margin-right:4px;">RATING:</span>
          ${[1,2,3,4,5].map(n => `<span class="fb-star ${n <= rating ? 'on' : ''}" data-n="${n}">★</span>`).join("")}
        </div>

        <input class="fb-input" id="fb-name" placeholder="Your name (optional — e.g. Mom, Dad, Prof. Locke)" />
        <textarea class="fb-area" id="fb-text" placeholder="What felt fun, confusing, mispronounced, hard to see, or awesome on this screen?"></textarea>

        <button class="fb-send-primary" id="fb-direct">🚀 SEND DIRECTLY TO ANTHONY (INSTANT CLOUD INBOX)</button>
        <div class="fb-actions">
          <button class="fb-btn mail" id="fb-mail">✉ MAIL APP</button>
          <button class="fb-btn gh"   id="fb-gh">🐙 GITHUB ISSUE</button>
          <button class="fb-btn copy" id="fb-copy">📋 COPY TEXT</button>
        </div>
        <div class="fb-toast" id="fb-toast"></div>
      </div>
    `;
    document.body.appendChild(bd);

    fab.onclick = () => {
      document.getElementById("fb-sec-lbl").textContent = detectSection();
      bd.classList.add("show");
      window.__CORR_MODAL_OPEN__ = true;
      if (window.CorrAudio) CorrAudio.sfxOpenPanel();
    };
    const closeFn = () => {
      bd.classList.remove("show");
      window.__CORR_MODAL_OPEN__ = false;
      if (window.CorrAudio) CorrAudio.sfxClosePanel();
    };
    document.getElementById("fb-close").onclick = closeFn;
    bd.addEventListener("click", e => { if (e.target === bd) closeFn(); });
    // Prevent Spacebar, T, WASD, Q/E typing inside the feedback box from firing ANY game shortcut or beep!
    ["keydown", "keyup", "keypress"].forEach(evName => {
      bd.addEventListener(evName, e => {
        if (evName === "keydown" && e.key === "Escape") { closeFn(); return; }
        e.stopPropagation();
      });
    });

    bd.querySelectorAll(".fb-chip").forEach(btn => {
      btn.onclick = () => {
        part = btn.dataset.p;
        bd.querySelectorAll(".fb-chip").forEach(b => b.classList.toggle("active", b === btn));
        if (window.CorrAudio) CorrAudio.sfxPick(1);
      };
    });
    bd.querySelectorAll(".fb-star").forEach(st => {
      st.onclick = () => {
        rating = parseInt(st.dataset.n, 10);
        bd.querySelectorAll(".fb-star").forEach(s => s.classList.toggle("on", parseInt(s.dataset.n, 10) <= rating));
        if (window.CorrAudio) CorrAudio.sfxPick(rating);
      };
    });

    document.getElementById("fb-direct").onclick = async () => {
      const p = buildPayload();
      const toast = document.getElementById("fb-toast");
      if (!p.msg) {
        toast.style.color = "#ffaa33";
        toast.textContent = "Type a quick note first so Anthony knows what to adjust!";
        return;
      }
      saveLocal(p);
      const btn = document.getElementById("fb-direct");
      btn.disabled = true;
      btn.textContent = "SAVING TO CLOUD INBOX...";
      try {
        await submitToFirestore(p, "widget");
        toast.style.color = "#2ee8a5";
        toast.textContent = "✓ Saved straight to Anthony's live Firebase inbox! Thank you!";
        document.getElementById("fb-text").value = "";
        if (window.CorrAudio) CorrAudio.sfxDone();
      } catch (err) {
        // Fallback to FormSubmit email if Firestore unreachable
        try {
          const res = await fetch(`https://formsubmit.co/ajax/${FEEDBACK_EMAIL}`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Accept": "application/json" },
            body: JSON.stringify({
              _subject: `[Corrosion Ops Feedback] ${p.section} — ${p.part} (${p.stars})`,
              Section: p.section, Part: p.part, Rating: `${p.stars} (${p.rating}/5)`,
              From: p.who, Notes: p.msg, Page: p.url
            })
          });
          if (!res.ok) throw new Error("HTTP " + res.status);
          toast.style.color = "#2ee8a5";
          toast.textContent = "✓ Sent via backup email! Thank you!";
          document.getElementById("fb-text").value = "";
          if (window.CorrAudio) CorrAudio.sfxDone();
        } catch (_) {
          toast.style.color = "#ffd166";
          toast.textContent = "Saved locally — will auto-sync when online (or use Copy Text below)!";
        }
      } finally {
        btn.disabled = false;
        btn.textContent = "🚀 SEND DIRECTLY TO ANTHONY (INSTANT CLOUD INBOX)";
      }
    };

    document.getElementById("fb-copy").onclick = () => {
      const p = buildPayload(); saveLocal(p);
      const txt = formatText(p);
      if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(() => {});
      document.getElementById("fb-toast").textContent = "✓ Copied! Paste right into a text message to Anthony!";
      if (window.CorrAudio) CorrAudio.sfxLockChime();
    };

    document.getElementById("fb-mail").onclick = () => {
      const p = buildPayload(); saveLocal(p);
      const subj = encodeURIComponent(`[Corrosion Ops Feedback] ${p.section} — ${p.part} (${p.stars})`);
      const body = encodeURIComponent(formatText(p));
      window.location.href = `mailto:${FEEDBACK_EMAIL}?subject=${subj}&body=${body}`;
      document.getElementById("fb-toast").textContent = "✓ Opening your Mail app with feedback pre-filled!";
      if (window.CorrAudio) CorrAudio.sfxLockChime();
    };

    document.getElementById("fb-gh").onclick = () => {
      const p = buildPayload(); saveLocal(p);
      const title = encodeURIComponent(`[Feedback] ${p.section} — ${p.part}`);
      const body = encodeURIComponent(formatText(p));
      window.open(`${REPO_URL}/issues/new?title=${title}&body=${body}`, "_blank", "noopener");
      document.getElementById("fb-toast").textContent = "✓ Opened pre-filled GitHub Issue!";
      if (window.CorrAudio) CorrAudio.sfxLockChime();
    };
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
