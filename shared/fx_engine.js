// =============================================================================
// CORROSION OPS // Shared Animated Failure VFX & 0.1× Time-Dilation Engine
// Gives every mission dramatic camera shake, shockwaves, sparks, steam blowouts,
// brittle fracture lightning, spotlight alarms, and bullet-time study mode!
// =============================================================================

window.CorrFX = (function () {
  function create() {
    return {
      active: false,
      type: "sub_implosion",
      t: 0,
      dur: 2.2,
      cx: 640,
      cy: 230,
      particles: [],
      onDone: null,
      dilated: false,

      toggleTime(btnId = "btn-time") {
        this.dilated = !this.dilated;
        const b = document.getElementById(btnId);
        if (b) {
          b.textContent = this.dilated ? "⏱ TIME: 0.1×" : "⏱ TIME: 1.0×";
          b.className = this.dilated ? "lcars-btn cyan" : "lcars-btn coral";
        }
        if (window.CorrAudio) {
          if (this.dilated) CorrAudio.sfxScan(); else CorrAudio.sfxWake();
        }
        return this.dilated;
      },

      scaleDt(rawDt) {
        return (this.dilated && !this.active) ? rawDt * 0.1 : rawDt;
      },

      trigger(type, cx, cy, onDone, dur = 2.2) {
        if (this.active) return;
        this.active = true;
        this.dilated = false;
        this.type = type;
        this.t = 0;
        this.dur = dur;
        this.cx = cx;
        this.cy = cy;
        this.onDone = onDone;
        this.particles = [];
        if (window.CorrAudio) CorrAudio.sfxCritical();

        const count = type === "jail_spotlight" ? 18 : 65;
        for (let i = 0; i < count; i++) {
          const ang = Math.random() * Math.PI * 2;
          const spd = 70 + Math.random() * 340;
          let col = "#ffaa33";
          if (type === "bridge_collapse") col = i % 3 === 0 ? "#38d6ff" : i % 3 === 1 ? "#ee7733" : "#cbd5e1";
          else if (type === "exchanger_blowout") col = i % 3 === 0 ? "#ffaa33" : i % 3 === 1 ? "#7be6ff" : "#ff4769";
          else if (type === "sub_implosion") col = i % 3 === 0 ? "#38d6ff" : i % 3 === 1 ? "#ff7058" : "#ffd166";
          else if (type === "wing_snap") col = i % 3 === 0 ? "#ffffff" : i % 3 === 1 ? "#ff4769" : "#ffd166";
          else if (type === "strut_snap") col = i % 3 === 0 ? "#c78aff" : i % 3 === 1 ? "#ffffff" : "#ffaa33";
          else if (type === "jail_spotlight") col = "#ff4769";

          this.particles.push({
            x: cx + (Math.random() - 0.5) * 40,
            y: cy + (Math.random() - 0.5) * 30,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - (type === "bridge_collapse" || type === "exchanger_blowout" ? 110 : 30),
            r: 2.5 + Math.random() * (type === "exchanger_blowout" ? 14 : 6),
            col,
            life: dur * (0.65 + Math.random() * 0.4),
            maxLife: dur
          });
        }
      },

      update(rawDt) {
        if (!this.active) return false;
        this.t += rawDt;
        this.particles.forEach(p => {
          p.x += p.vx * rawDt;
          p.y += p.vy * rawDt;
          p.vy += (this.type === "sub_implosion" ? -35 : 220) * rawDt;
          p.life -= rawDt;
        });
        if (this.t >= this.dur) {
          this.active = false;
          const cb = this.onDone;
          this.onDone = null;
          if (cb) cb();
        }
        return true;
      },

      getShake() {
        if (!this.active || this.type === "jail_spotlight") return { x: 0, y: 0 };
        const decay = Math.max(0, 1 - this.t / 1.5);
        return {
          x: Math.sin(this.t * 64) * 14 * decay,
          y: Math.cos(this.t * 55) * 11 * decay
        };
      },

      drawOverlay(ctx, W, H) {
        // 1. Time Dilation 0.1x glowing bullet-time frame!
        if (this.dilated && !this.active) {
          ctx.save();
          ctx.fillStyle = "rgba(8, 26, 62, 0.22)";
          ctx.fillRect(0, 0, W, H);
          ctx.strokeStyle = "rgba(56, 214, 255, 0.78)";
          ctx.lineWidth = 8;
          ctx.strokeRect(4, 4, W - 8, H - 8);
          ctx.fillStyle = "rgba(6, 15, 34, 0.88)";
          ctx.beginPath(); ctx.roundRect(W / 2 - 175, 12, 350, 26, 99); ctx.fill();
          ctx.strokeStyle = "#38d6ff"; ctx.lineWidth = 1.5; ctx.stroke();
          ctx.fillStyle = "#7be6ff"; ctx.font = "bold 11px SF Mono, monospace"; ctx.textAlign = "center";
          ctx.fillText("⏱ TIME DILATION (0.1×) — INSPECT CURVES & ADJUST", W / 2, 29);
          ctx.restore();
        }

        if (!this.active) return;

        ctx.save();
        const prog = this.t / this.dur;

        if (this.type === "jail_spotlight") {
          // Dramatic sweeping 6:00 AM guard searchlight + red alarm strobe!
          const sx = W * (0.2 + 0.6 * (0.5 + 0.5 * Math.sin(this.t * 4.5)));
          const beam = ctx.createRadialGradient(sx, H * 0.5, 18, sx, H * 0.5, 290);
          beam.addColorStop(0, "rgba(255, 248, 200, 0.82)");
          beam.addColorStop(0.6, "rgba(255, 210, 100, 0.25)");
          beam.addColorStop(1, "rgba(0,0,0,0)");
          ctx.fillStyle = beam;
          ctx.fillRect(0, 0, W, H);

          const strobe = Math.max(0, Math.sin(this.t * 16));
          ctx.fillStyle = `rgba(255, 45, 75, ${(strobe * 0.34).toFixed(2)})`;
          ctx.fillRect(0, 0, W, H);
          ctx.fillStyle = "#fff"; ctx.font = "bold 24px SF Mono, monospace"; ctx.textAlign = "center";
          ctx.fillText("⚠ 6:00 AM GUARD INSPECTION — BAR STILL INTACT!", W / 2, H * 0.45);
        } else {
          // Expanding shockwave ring
          const ringR = this.t * 270;
          ctx.strokeStyle = `rgba(255, 180, 75, ${Math.max(0, 1 - prog * 1.4).toFixed(2)})`;
          ctx.lineWidth = 8;
          ctx.beginPath(); ctx.arc(this.cx, this.cy, ringR, 0, Math.PI * 2); ctx.stroke();

          // Core blast flash
          const flashA = Math.max(0, 0.92 - this.t * 0.72);
          if (flashA > 0) {
            const g = ctx.createRadialGradient(this.cx, this.cy, 8, this.cx, this.cy, 190);
            g.addColorStop(0, `rgba(255, 250, 220, ${flashA.toFixed(2)})`);
            g.addColorStop(0.45, `rgba(255, 95, 55, ${(flashA * 0.75).toFixed(2)})`);
            g.addColorStop(1, "rgba(0,0,0,0)");
            ctx.fillStyle = g;
            ctx.beginPath(); ctx.arc(this.cx, this.cy, 190, 0, Math.PI * 2); ctx.fill();
          }

          // Jagged brittle fracture lightning rays (for wing_snap, strut_snap, sub_implosion, bridge_collapse)
          if (this.t < 1.2) {
            ctx.strokeStyle = this.type === "strut_snap" ? "#e0b3ff" : "#ffffff";
            ctx.lineWidth = 3.2;
            ctx.shadowColor = "#ff4769"; ctx.shadowBlur = 14;
            for (let k = 0; k < 5; k++) {
              const a = (k / 5) * Math.PI * 2 + 0.4;
              ctx.beginPath();
              ctx.moveTo(this.cx, this.cy);
              const mx = this.cx + Math.cos(a) * 65 + Math.sin(k * 9) * 18;
              const my = this.cy + Math.sin(a) * 55 + Math.cos(k * 7) * 18;
              ctx.lineTo(mx, my);
              ctx.lineTo(this.cx + Math.cos(a) * 155, this.cy + Math.sin(a) * 125);
              ctx.stroke();
            }
            ctx.shadowBlur = 0;
          }

          // Flying glowing sparks / steam / debris
          this.particles.forEach(p => {
            if (p.life <= 0) return;
            ctx.fillStyle = p.col;
            ctx.globalAlpha = Math.max(0, Math.min(1, p.life / (p.maxLife * 0.7)));
            ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
          });
          ctx.globalAlpha = 1;
        }
        ctx.restore();
      }
    };
  }
  return { create };
})();
