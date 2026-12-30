"""Manim Scenes for Classroom VHS Tapes 03 through 09 (McCafferty / Denny Jones / OSU MSE 5951).
Upgraded to strict zero-overlap L-shaped scientific axes (bottom-left origin!), explicit tick
labels, smooth active-passive/CPP curves, animated thickness/oxide mechanisms, and clean spacing."""
import json
from pathlib import Path
from manim import *
import numpy as np

BG     = "#070D19"
BLUE_C = "#0077BB"
CYAN   = "#38D6FF"
ORANGE = "#EE7733"
PURPLE = "#AA3377"
TEAL   = "#2EE8A5"
GOLD   = "#FFD166"
RED_HI = "#FF4769"
TIMINGS = Path("/tmp/manim_vhs/vhs_tapes_3_to_9_timings.json")


def make_l_axes(x_min, x_max, x_ticks, y_min, y_max, y_ticks, x_len, y_len, origin_pt,
                x_fmt=str, y_fmt=str):
    """Builds a true scientific bottom-left L-shaped coordinate box (never slices through data!)."""
    ox, oy = origin_pt[0], origin_pt[1]

    def c2p(xv, yv):
        fx = (xv - x_min) / float(x_max - x_min)
        fy = (yv - y_min) / float(y_max - y_min)
        return np.array([ox + fx * x_len, oy + fy * y_len, 0.0])

    grp = VGroup()
    # Faint scientific gridlines
    for xt in x_ticks:
        grp.add(Line(c2p(xt, y_min), c2p(xt, y_max), color="#6AA8D8", stroke_width=0.9, stroke_opacity=0.20))
    for yt in y_ticks:
        grp.add(Line(c2p(x_min, yt), c2p(x_max, yt), color="#6AA8D8", stroke_width=0.9, stroke_opacity=0.20))

    # Crisp bottom & left axes (no top/right box clutter!)
    x_axis = Line(c2p(x_min, y_min), c2p(x_max, y_min), color=WHITE, stroke_width=2.4)
    y_axis = Line(c2p(x_min, y_min), c2p(x_min, y_max), color=WHITE, stroke_width=2.4)
    grp.add(x_axis, y_axis)

    # Tick marks & readable labels
    for xt in x_ticks:
        p = c2p(xt, y_min)
        grp.add(Line(p + DOWN * 0.07, p + UP * 0.04, color=WHITE, stroke_width=1.8))
        lbl = MarkupText(f"<b>{x_fmt(xt)}</b>", font_size=15, color="#B8DAF8").move_to(p + DOWN * 0.25)
        grp.add(lbl)
    for yt in y_ticks:
        p = c2p(x_min, yt)
        grp.add(Line(p + LEFT * 0.07, p + RIGHT * 0.04, color=WHITE, stroke_width=1.8))
        lbl = MarkupText(f"<b>{y_fmt(yt)}</b>", font_size=15, color="#B8DAF8").next_to(p, LEFT, buff=0.14)
        grp.add(lbl)

    return grp, c2p


def make_pill(markup_str, font_size, text_color, bg_color="#071022", border_color=None, pad_x=0.22, pad_y=0.12):
    txt = MarkupText(markup_str, font_size=font_size, color=text_color)
    box = RoundedRectangle(
        width=txt.width + pad_x * 2, height=txt.height + pad_y * 2,
        corner_radius=0.1, fill_color=bg_color, fill_opacity=0.92,
        stroke_color=border_color or text_color, stroke_width=1.6
    ).move_to(txt)
    return VGroup(box, txt)


class VHSTapeBase(Scene):
    tape_key = ""
    tape_num = ""
    tape_title = ""

    def init_tape(self):
        self.camera.background_color = BG
        data = json.loads(TIMINGS.read_text())[self.tape_key]
        self.beats = {b["key"]: b for b in data["beats"]}
        self.total_t = data["total"]
        self.cur_t = 0.0
        hdr = MarkupText(
            f"<b><span foreground='{GOLD}'>{self.tape_num}</span>  ·  {self.tape_title}</b>",
            font_size=29, color=WHITE
        ).to_edge(UP, buff=0.32)
        rule = Line(LEFT * 6.1, RIGHT * 6.1, color=CYAN, stroke_width=2.2).next_to(hdr, DOWN, buff=0.12)
        self.play_for([Write(hdr), Create(rule)], 1.1)
        return hdr, rule

    def play_for(self, anims, dur):
        self.play(*anims, run_time=dur)
        self.cur_t += dur

    def wait_to(self, target_t):
        dt = target_t - self.cur_t
        if dt > 0.04:
            self.wait(dt)
            self.cur_t = target_t

    def hold_beat(self, key, show_hint=True):
        """Hold completed visuals across the quiet teaching pause with a subtle non-overlapping cue."""
        b = self.beats[key]
        self.wait_to(b["speech_end"])
        hold_dt = b["end"] - self.cur_t
        if show_hint and hold_dt >= 2.6:
            hint = make_pill(
                "<b>·  Quiet hold — absorb  ·</b>",
                12, "#CBD5E1", bg_color="#0A1628", border_color="#38BDF8",
                pad_x=0.16, pad_y=0.07
            ).move_to((4.95, 2.64, 0))
            self.wait_to(self.cur_t + 0.30)
            self.play_for([FadeIn(hint)], 0.35)
            self.wait_to(b["end"] - 0.45)
            self.play_for([FadeOut(hint)], 0.35)
            self.wait_to(b["end"])
        else:
            self.wait_to(b["end"])


class Tape03Pourbaix(VHSTapeBase):
    tape_key = "tape03_pourbaix"
    tape_num = "TAPE 03"
    tape_title = "Pourbaix Diagrams (E–pH) &amp; Amphoteric Al"

    def construct(self):
        self.init_tape()
        ax, c2p = make_l_axes(
            0, 14, [0, 2, 4, 6, 8, 10, 12, 14],
            -1.6, 1.6, [-1.6, -0.8, 0.0, 0.8, 1.6],
            8.8, 4.5, (-4.1, -2.55),
            x_fmt=lambda v: str(int(v)),
            y_fmt=lambda v: f"{v:+.1f}" if v != 0 else "0.0"
        )
        xl = MarkupText("<b>pH  (0 → 14)</b>", font_size=20, color=CYAN).move_to((0.3, -3.15, 0))
        yl = MarkupText("<b>E (V vs SHE)</b>", font_size=20, color=GOLD).move_to((-5.35, -0.3, 0)).rotate(PI / 2)
        self.play_for([FadeIn(ax), Write(xl), Write(yl)], 1.5)
        self.hold_beat("b1", show_hint=False)

        # Water stability lines (b) O2/H2O and (a) H+/H2
        db = DashedLine(c2p(0, 1.23), c2p(14, 1.23 - 0.059 * 14), color=GOLD, stroke_width=3.0, dash_length=0.16)
        da = DashedLine(c2p(0, 0.0), c2p(14, -0.059 * 14), color=CYAN, stroke_width=3.0, dash_length=0.16)
        lb = make_pill("<b>(b) O₂ / H₂O  (−59 mV/pH)</b>", 15, GOLD, border_color=GOLD).move_to(c2p(10.6, 1.28))
        la = make_pill("<b>(a) H⁺ / H₂</b>", 15, CYAN, border_color=CYAN).move_to(c2p(3.0, -0.42))
        self.play_for([Create(db), Create(da), FadeIn(lb, la)], 2.0)
        self.hold_beat("b2")

        # Iron thermodynamic regions — clean non-overlapping boxes!
        def rect_box(x0, x1, y0, y1, col, op):
            p0, p1 = c2p(x0, y0), c2p(x1, y1)
            return Rectangle(
                width=abs(p1[0] - p0[0]), height=abs(p1[1] - p0[1]),
                fill_color=col, fill_opacity=op, stroke_color=col, stroke_width=2.0
            ).move_to((p0 + p1) / 2)

        fe_imm = rect_box(0, 14, -1.6, -0.65, BLUE_C, 0.28)
        fe_cor = rect_box(0, 7.6, -0.65, 1.55, ORANGE, 0.22)
        fe_pas = rect_box(7.6, 14, -0.65, 1.55, TEAL, 0.24)
        t_imm = MarkupText("<b>Fe IMMUNITY  (Cathodic Protection Zone)</b>", font_size=18, color="#A8E8FF").move_to(c2p(7.0, -1.16))
        t_cor = MarkupText("<b>Fe²⁺ CORROSION</b>", font_size=19, color=ORANGE).move_to(c2p(3.8, 0.48))
        t_pas = MarkupText("<b>Fe PASSIVE\nFe₂O₃ / Fe₃O₄</b>", font_size=18, color=TEAL).move_to(c2p(10.8, 0.28))
        self.play_for([FadeIn(fe_imm, fe_cor, fe_pas, t_imm, t_cor, t_pas)], 2.0)
        self.hold_beat("b3")

        # Amphoteric Al Trap at pH > 8.5: smoothly fade out Fe PASSIVE text so ZERO overlap occurs!
        al_trap = rect_box(8.5, 14, -0.65, 1.55, RED_HI, 0.36)
        al_trap.set_stroke(RED_HI, width=3.4)
        t_al = make_pill("<b>AMPHOTERIC TRAP!\nAl → AlO₂⁻  (pH &gt; 8.5)</b>", 16, WHITE, bg_color="#3A0B18", border_color=RED_HI).move_to(c2p(11.25, 0.15))
        self.play_for([FadeOut(t_pas), fe_pas.animate.set_opacity(0.08), FadeIn(al_trap), FadeIn(t_al)], 1.8)
        self.play_for([Wiggle(t_al)], 1.1)
        self.hold_beat("b4")


class Tape04TafelLPR(VHSTapeBase):
    tape_key = "tape04_tafel_lpr"
    tape_num = "TAPE 04"
    tape_title = "Mixed-Potential Theory, Tafel &amp; Stern–Geary LPR"

    def construct(self):
        self.init_tape()
        sup_map = {-7: "10⁻⁷", -6: "10⁻⁶", -5: "10⁻⁵", -4: "10⁻⁴", -3: "10⁻³", -2: "10⁻²", -1: "10⁻¹"}
        ax, c2p = make_l_axes(
            -7, -1, [-7, -6, -5, -4, -3, -2, -1],
            -1.0, 0.4, [-1.0, -0.6, -0.2, 0.2],
            6.5, 4.1, (-5.55, -2.15),
            x_fmt=lambda v: sup_map[int(v)],
            y_fmt=lambda v: f"{v:+.1f}"
        )
        xl = MarkupText("<b>Current Density i  (A/cm²)</b>", font_size=18, color=CYAN).move_to((-2.3, -2.78, 0))
        yl = MarkupText("<b>E (V vs SHE)</b>", font_size=18, color=GOLD).move_to((-6.52, -0.1, 0)).rotate(PI / 2)
        self.play_for([FadeIn(ax), Write(xl), Write(yl)], 1.5)
        self.hold_beat("b1", show_hint=False)

        # Anodic & Cathodic Tafel straight lines meeting cleanly at (-3.8, -0.42)
        an = Line(c2p(-6.4, -0.84), c2p(-1.6, -0.07), color=ORANGE, stroke_width=4.2)
        ca = Line(c2p(-6.4, 0.14), c2p(-1.6, -0.90), color=CYAN, stroke_width=4.2)
        an_lbl = MarkupText("<b>Anodic (M → M²⁺ + 2e⁻)</b>", font_size=15, color=ORANGE).move_to(c2p(-2.5, 0.08))
        ca_lbl = MarkupText("<b>Cathodic (O₂ / H⁺)</b>", font_size=15, color=CYAN).move_to(c2p(-5.1, 0.22))
        dot = Dot(c2p(-3.82, -0.42), color=GOLD, radius=0.11)
        d_x = DashedLine(c2p(-3.82, -0.42), c2p(-3.82, -1.0), color=GOLD, stroke_width=1.8)
        d_y = DashedLine(c2p(-3.82, -0.42), c2p(-7.0, -0.42), color=GOLD, stroke_width=1.8)
        dlbl = make_pill("<b>(E<sub>corr</sub>, i<sub>corr</sub>)</b>", 16, GOLD, border_color=GOLD).move_to(c2p(-2.45, -0.42))
        self.play_for([Create(an), Create(ca), FadeIn(an_lbl, ca_lbl)], 2.0)
        self.play_for([Create(d_x), Create(d_y), FadeIn(dot, scale=1.5), FadeIn(dlbl)], 1.2)
        self.hold_beat("b2")

        # Right-hand ±20 mV LPR inset card (completely clear of main plot!)
        box = RoundedRectangle(
            width=4.4, height=3.85, corner_radius=0.16,
            stroke_color=TEAL, stroke_width=2.5, fill_color="#0A1A26", fill_opacity=0.94
        ).move_to((4.15, -0.1, 0))
        lpr_t = MarkupText("<b>±20 mV LPR Linear Sweep</b>", font_size=19, color=TEAL).move_to((4.15, 1.38, 0))
        lpr_ax_x = Line((2.45, -0.15, 0), (5.85, -0.15, 0), color="#64748B", stroke_width=1.4)
        lpr_ax_y = Line((4.15, -1.15, 0), (4.15, 0.85, 0), color="#64748B", stroke_width=1.4)
        slope = Line((2.75, -0.92, 0), (5.55, 0.62, 0), color=GOLD, stroke_width=4.4)
        rp_lbl = MarkupText("<b>Slope = R<sub>p</sub> = ΔE / Δi</b>", font_size=18, color=WHITE).move_to((4.15, -1.48, 0))
        self.play_for([FadeIn(box, lpr_ax_x, lpr_ax_y), Write(lpr_t), Create(slope), Write(rp_lbl)], 2.2)
        self.hold_beat("b3")

        eq = make_pill("<b>Stern–Geary:   i<sub>corr</sub> = B / R<sub>p</sub>    (Higher R<sub>p</sub> → Slower Rust!)</b>", 21, GOLD, border_color=GOLD).to_edge(DOWN, buff=0.22)
        self.play_for([FadeIn(eq)], 1.4)
        self.play_for([Wiggle(eq)], 1.0)
        self.hold_beat("b4")


class Tape05Faraday(VHSTapeBase):
    tape_key = "tape05_faraday"
    tape_num = "TAPE 05"
    tape_title = "Faraday's Law: Current Density → mm/yr"

    def construct(self):
        self.init_tape()
        # Keep corroding steel plate + Fe2+ ions strictly in the LOWER HALF (y = -2.35 .. -0.55)
        bar = Rectangle(
            width=7.2, height=1.35, fill_color="#475569", fill_opacity=0.92,
            stroke_color=WHITE, stroke_width=2.5
        ).move_to((0.0, -1.70, 0))
        bar_lbl = MarkupText("<b>CARBON STEEL WALL (Fe)</b>", font_size=18, color="#E2E8F0").move_to(bar)
        ions = VGroup(*[
            MarkupText("<b>Fe²⁺</b>", font_size=19, color=ORANGE).move_to((-2.75 + i * 1.1, -0.82, 0))
            for i in range(6)
        ])
        self.play_for([FadeIn(bar, bar_lbl), FadeIn(ions)], 1.5)
        self.hold_beat("b1", show_hint=False)

        # Equations cleanly stacked in the UPPER HALF (y = +1.85 and y = +0.75) -> ZERO OVERLAP!
        eq1 = make_pill("<b>Faraday's Law:   m = (I · t · M) / (n · F)</b>", 26, GOLD, border_color=GOLD).move_to((0.0, 1.82, 0))
        self.play_for([FadeIn(eq1)], 2.2)
        self.hold_beat("b2")

        eq2 = make_pill("<b>CR (mm/yr) = 0.00327 · (i<sub>corr</sub> · EW) / ρ</b>", 25, CYAN, border_color=CYAN).move_to((0.0, 0.72, 0))
        # Steel wall visibly thins downward while Fe2+ ions drift upward cleanly BELOW y = -0.35!
        caliper = MarkupText("<b>−1.16 mm/yr</b>", font_size=19, color=RED_HI).move_to((4.65, -1.72, 0))
        self.play_for([
            FadeIn(eq2),
            bar.animate.stretch_to_fit_height(0.82).move_to((0.0, -1.96, 0)),
            bar_lbl.animate.move_to((0.0, -1.96, 0)),
            ions.animate.shift(UP * 0.36),
            FadeIn(caliper)
        ], 2.5)
        self.hold_beat("b3")

        callout = make_pill("<b>Steel Rule of Thumb:   100 µA/cm²  ≈  1.16 mm/yr wall loss!</b>", 21, TEAL, border_color=TEAL).to_edge(DOWN, buff=0.28)
        self.play_for([FadeIn(callout)], 1.4)
        self.play_for([Wiggle(callout)], 0.9)
        self.hold_beat("b4")


class Tape06Passivity(VHSTapeBase):
    tape_key = "tape06_passivity"
    tape_num = "TAPE 06"
    tape_title = "Active-Passive Metals &amp; Chloride Breakdown"

    def construct(self):
        self.init_tape()
        sup_map = {-6: "10⁻⁶", -5: "10⁻⁵", -4: "10⁻⁴", -3: "10⁻³", -2: "10⁻²", -1: "10⁻¹"}
        ax, c2p = make_l_axes(
            -6, -1, [-6, -5, -4, -3, -2, -1],
            -0.8, 1.2, [-0.8, -0.4, 0.0, 0.4, 0.8, 1.2],
            8.4, 4.4, (-4.0, -2.45),
            x_fmt=lambda v: sup_map[int(v)],
            y_fmt=lambda v: f"{v:+.1f}"
        )
        xl = MarkupText("<b>Current Density i  (A/cm²)</b>", font_size=19, color=CYAN).move_to((0.2, -3.10, 0))
        yl = MarkupText("<b>Potential E (V vs SHE)</b>", font_size=19, color=GOLD).move_to((-5.32, -0.25, 0)).rotate(PI / 2)
        self.play_for([FadeIn(ax), Write(xl), Write(yl)], 1.5)
        self.hold_beat("b1", show_hint=False)

        # Smooth S-shaped active-passive anodic curve!
        es = np.linspace(-0.70, 1.12, 90)
        pts = []
        for e in es:
            if e < -0.15:
                li = -2.2 - (-0.15 - e) * 5.6
            elif e < 0.05:
                t = (e + 0.15) / 0.20
                li = -2.2 * (1 - t) + (-5.1) * t
            elif e < 0.78:
                li = -5.1
            else:
                li = min(-1.3, -5.1 + (e - 0.78) * 10.5)
            pts.append(c2p(max(-5.8, li), e))
        curve = VMobject(color=ORANGE, stroke_width=4.4).set_points_smoothly(pts)
        epp = make_pill("<b>E<sub>pp</sub> (Flade Nose)</b>", 16, GOLD, border_color=GOLD).move_to(c2p(-1.95, -0.35))
        self.play_for([Create(curve), FadeIn(epp)], 2.2)
        self.hold_beat("b2")

        # Dynamic green passive window between E=0.05 and E_pit (starts at 0.78, shrinks to 0.34!)
        p0, p1 = c2p(-5.95, 0.05), c2p(-1.05, 0.78)
        band = Rectangle(
            width=abs(p1[0] - p0[0]), height=abs(p1[1] - p0[1]),
            fill_color=TEAL, fill_opacity=0.20, stroke_color=TEAL, stroke_width=2.2
        ).move_to((p0 + p1) / 2)
        plbl = MarkupText("<b>PASSIVE WINDOW  (1,000× Lower i<sub>pass</sub>!)</b>", font_size=19, color=TEAL).move_to(c2p(-3.2, 0.42))
        self.play_for([FadeIn(band), Write(plbl)], 1.7)
        self.hold_beat("b3")

        epit = DashedLine(c2p(-6.0, 0.78), c2p(-1.0, 0.78), color=RED_HI, stroke_width=3.5)
        elbl = make_pill("<b>Cl⁻ &amp; Heat Drop E<sub>pit</sub>!</b>", 17, RED_HI, bg_color="#280914", border_color=RED_HI).move_to(c2p(-2.55, 1.00))
        self.play_for([Create(epit), FadeIn(elbl)], 1.1)

        # Smoothly drop E_pit down to 0.36 V while shrinking band & recentering plbl INSIDE -> ZERO OVERLAP!
        p1_new = c2p(-1.05, 0.36)
        new_h = abs(p1_new[1] - p0[1])
        new_center = (p0 + p1_new) / 2
        dy_drop = c2p(0, 0.36)[1] - c2p(0, 0.78)[1]
        self.play_for([
            epit.animate.shift(UP * dy_drop),
            elbl.animate.move_to(c2p(-2.55, 0.62)),
            band.animate.stretch_to_fit_height(new_h).move_to(new_center),
            plbl.animate.scale(0.84).move_to(c2p(-3.1, 0.20))
        ], 2.0)
        self.hold_beat("b4")


class Tape07CPIR(VHSTapeBase):
    tape_key = "tape07_cp_ir"
    tape_num = "TAPE 07"
    tape_title = "Cathodic Protection (SACP / ICCP) &amp; IR Drop"

    def construct(self):
        self.init_tape()
        # Top schematic: ICCP DC Rectifier feeding buried 120 km steel pipeline
        pipe = Rectangle(width=8.6, height=0.52, fill_color="#475569", fill_opacity=0.92, stroke_color=WHITE, stroke_width=2.2).move_to((0.2, 1.38, 0))
        plbl = MarkupText("<b>120 km BURIED STEEL PIPELINE</b>", font_size=16, color="#E2E8F0").move_to(pipe)
        rect = RoundedRectangle(width=1.85, height=0.66, corner_radius=0.1, fill_color=GOLD, fill_opacity=0.95, stroke_color=WHITE).move_to((-3.6, 2.22, 0))
        rlbl = MarkupText("<b>ICCP DC</b>", font_size=17, color=BG).move_to(rect)
        lead = Line((-3.6, 1.88, 0), (-3.6, 1.64, 0), color=GOLD, stroke_width=3.5)
        self.play_for([FadeIn(pipe, plbl, rect, rlbl, lead)], 1.5)
        self.hold_beat("b1", show_hint=False)

        # True bottom-left L-axes below pipe!
        ax, c2p = make_l_axes(
            0, 120, [0, 30, 60, 90, 120],
            -1.4, -0.5, [-1.4, -1.2, -1.0, -0.8, -0.6],
            8.6, 3.15, (-4.1, -2.55),
            x_fmt=lambda v: f"{int(v)} km",
            y_fmt=lambda v: f"{v:.1f}V"
        )
        yl = MarkupText("<b>E (V vs CSE)</b>", font_size=17, color=GOLD).move_to((-5.45, -1.0, 0)).rotate(PI / 2)
        safe = DashedLine(c2p(0, -0.85), c2p(120, -0.85), color=TEAL, stroke_width=3.0)
        slbl = make_pill("<b>−0.85 V CSE Safe Target</b>", 15, TEAL, border_color=TEAL).move_to(c2p(26, -0.70))
        self.play_for([FadeIn(ax), Write(yl), Create(safe), FadeIn(slbl)], 2.0)
        self.hold_beat("b2")

        # IR-drop attenuation curve along 120 km pipe
        xs = np.linspace(0, 120, 60)
        atten = VMobject(color=CYAN, stroke_width=4.4).set_points_smoothly([c2p(x, -0.68 - 0.44 * np.exp(-x / 62.0)) for x in xs])
        albl = make_pill("<b>IR-Drop Attenuation Along Pipe</b>", 15, CYAN, border_color=CYAN).move_to(c2p(84, -1.02))
        self.play_for([Create(atten), FadeIn(albl)], 2.1)
        self.hold_beat("b3")

        h2 = DashedLine(c2p(0, -1.20), c2p(120, -1.20), color=RED_HI, stroke_width=3.2)
        hlbl = make_pill("<b>&lt; −1.20 V: H₂ Blistering &amp; Overprotection!</b>", 15, RED_HI, bg_color="#280914", border_color=RED_HI).move_to(c2p(62, -1.32))
        self.play_for([Create(h2), FadeIn(hlbl)], 1.4)
        self.play_for([Wiggle(hlbl)], 0.9)
        self.hold_beat("b4")


class Tape08SCCHE(VHSTapeBase):
    tape_key = "tape08_scc_he"
    tape_num = "TAPE 08"
    tape_title = "Stress Corrosion Cracking (K<sub>ISCC</sub>) &amp; Hydrogen"

    def construct(self):
        self.init_tape()
        # Beat 1 Hook: Stressed metal strut snapping with almost zero visible rust!
        strut = Rectangle(width=6.6, height=1.15, fill_color="#64748B", fill_opacity=0.92, stroke_color="#E2E8F0", stroke_width=2.4).move_to((0.0, 0.1, 0))
        s_lbl = MarkupText("<b>7075-T6 WING SPAR / LANDING GEAR STRUT</b>", font_size=17, color="#F8FAFC").move_to((0.0, 0.1, 0))
        arr_l = Arrow((-4.7, 0.1, 0), (-3.45, 0.1, 0), buff=0, color=GOLD, stroke_width=5)
        arr_r = Arrow((4.7, 0.1, 0), (3.45, 0.1, 0), buff=0, color=GOLD, stroke_width=5)
        arr_l.rotate(PI)
        arr_r.rotate(PI)
        crack = VMobject(color=RED_HI, stroke_width=4.2).set_points_as_corners([
            (0.0, 0.68, 0), (-0.12, 0.35, 0), (0.14, 0.05, 0), (-0.08, -0.25, 0), (0.06, -0.52, 0)
        ])
        hook_pill = make_pill("<b>Gleaming Surface · Sudden Brittle Fracture!</b>", 18, RED_HI, bg_color="#280914", border_color=RED_HI).move_to((0.0, -1.25, 0))
        self.play_for([FadeIn(strut, s_lbl), Create(arr_l), Create(arr_r)], 1.4)
        self.play_for([Create(crack), FadeIn(hook_pill)], 1.3)
        self.hold_beat("b1", show_hint=False)

        # Beat 2: Clear hook smoothly and draw SCC Triad on the left
        self.play_for([FadeOut(strut, s_lbl, arr_l, arr_r, crack, hook_pill)], 0.7)
        tri = Polygon(
            [-3.5, 1.35, 0], [-5.45, -1.35, 0], [-1.55, -1.35, 0],
            color=RED_HI, stroke_width=4, fill_color=RED_HI, fill_opacity=0.18
        )
        t_mid = MarkupText("<b>SCC\nTRIAD</b>", font_size=20, color=WHITE).move_to((-3.5, -0.35, 0))
        n1 = MarkupText("<b>Tensile Stress σ</b>", font_size=18, color=GOLD).next_to(tri.get_top(), UP, buff=0.16)
        n2 = MarkupText("<b>Susceptible Alloy</b>", font_size=17, color=ORANGE).next_to(tri.get_vertices()[1], DOWN, buff=0.18)
        n3 = MarkupText("<b>Cl⁻ / H₂S Ion</b>", font_size=17, color=CYAN).next_to(tri.get_vertices()[2], DOWN, buff=0.18)
        self.play_for([Create(tri), FadeIn(t_mid, n1, n2, n3)], 2.0)
        self.hold_beat("b2")

        # Right: True bottom-left L-axes for 3-Stage da/dt vs K_I!
        sup_y = {-10: "10⁻¹⁰", -8: "10⁻⁸", -6: "10⁻⁶", -4: "10⁻⁴"}
        ax, c2p = make_l_axes(
            0, 50, [0, 10, 20, 30, 40, 50],
            -10, -4, [-10, -8, -6, -4],
            5.2, 3.6, (0.75, -1.75),
            x_fmt=lambda v: str(int(v)),
            y_fmt=lambda v: sup_y[int(v)]
        )
        xl = MarkupText("<b>K<sub>I</sub>  (MPa√m)</b>", font_size=17, color=CYAN).move_to((3.35, -2.35, 0))
        yl = MarkupText("<b>da/dt (m/s)</b>", font_size=17, color=GOLD).move_to((-0.38, 0.05, 0)).rotate(PI / 2)
        pts = [c2p(14, -9.8), c2p(17, -6.3), c2p(36, -6.1), c2p(43, -4.15)]
        crv = VMobject(color=RED_HI, stroke_width=4.2).set_points_as_corners(pts)
        kth = DashedLine(c2p(14, -10), c2p(14, -4), color=GOLD, stroke_width=2.8)
        klbl = make_pill("<b>K<sub>ISCC</sub></b>", 15, GOLD, border_color=GOLD).move_to(c2p(7.5, -5.2))
        s2_lbl = MarkupText("<b>Stage II Plateau</b>", font_size=14, color=CYAN).move_to(c2p(27, -5.45))
        self.play_for([FadeIn(ax), Write(xl), Write(yl), Create(crv), Create(kth), FadeIn(klbl, s2_lbl)], 2.5)
        self.hold_beat("b3")

        fix = make_pill("<b>Break Any 1 Leg:  7075-T73  ·  Shot Peening  ·  190 °C H₂ Bake-Out!</b>", 20, TEAL, border_color=TEAL).to_edge(DOWN, buff=0.24)
        self.play_for([FadeIn(fix)], 1.3)
        self.play_for([Wiggle(fix)], 0.9)
        self.hold_beat("b4")


class Tape09PBROxidation(VHSTapeBase):
    tape_key = "tape09_pbr_oxidation"
    tape_num = "TAPE 09"
    tape_title = "High-Temp Oxidation &amp; Pilling–Bedworth Ratio"

    def construct(self):
        self.init_tape()
        eq_pbr = make_pill("<b>PBR  =  V<sub>oxide</sub> / V<sub>metal</sub></b>", 27, GOLD, border_color=GOLD).move_to((0.0, 2.02, 0))
        self.play_for([FadeIn(eq_pbr)], 1.6)
        self.hold_beat("b1", show_hint=False)

        def make_card(cx, col, fill_c, title, eq_s):
            box = RoundedRectangle(width=3.85, height=3.65, corner_radius=0.16, stroke_color=col, stroke_width=3, fill_color=fill_c, fill_opacity=0.92).move_to((cx, -0.58, 0))
            hdr = MarkupText(title, font_size=18, color=WHITE).move_to((cx, 0.72, 0))
            ftr = MarkupText(eq_s, font_size=17, color=col).move_to((cx, -2.02, 0))
            metal = Rectangle(width=3.1, height=0.62, fill_color="#64748B", fill_opacity=0.95, stroke_color=WHITE, stroke_width=1.4).move_to((cx, -1.20, 0))
            return box, hdr, ftr, metal

        # Card 1: PBR < 1 (Porous MgO islands letting O2 hit bare metal!)
        b1, h1, f1, m1 = make_card(-4.3, ORANGE, "#1D120C", "<b>PBR &lt; 1  ·  MgO (0.81)</b>", "<b>POROUS / LINEAR</b>")
        islands = VGroup(*[
            Rectangle(width=0.65, height=0.34, fill_color=ORANGE, fill_opacity=0.85, stroke_color="#FDBA74", stroke_width=1.2)
            .move_to((-5.45 + i * 1.15, -0.72, 0)) for i in range(3)
        ])
        o2_1 = VGroup(*[Arrow((-4.87 + i * 1.15, -0.05, 0), (-4.87 + i * 1.15, -0.88, 0), buff=0, color=RED_HI, stroke_width=3) for i in range(2)])
        self.play_for([FadeIn(b1, h1, f1, m1), FadeIn(islands), Create(o2_1)], 1.8)
        self.hold_beat("b2")

        # Card 3: PBR > 2 (Buckled spalling Nb2O5 flakes lifting off!)
        b3, h3, f3, m3 = make_card(4.3, PURPLE, "#1D0E1D", "<b>PBR &gt; 2  ·  Nb₂O₅ (2.68)</b>", "<b>SPALLING FLAKES!</b>")
        flakes = VGroup(
            Rectangle(width=0.95, height=0.36, fill_color=PURPLE, fill_opacity=0.88, stroke_color="#F0ABFC", stroke_width=1.3).move_to((3.4, -0.68, 0)).rotate(0.24),
            Rectangle(width=1.05, height=0.38, fill_color=PURPLE, fill_opacity=0.88, stroke_color="#F0ABFC", stroke_width=1.3).move_to((4.4, -0.52, 0)).rotate(-0.22),
            Rectangle(width=0.92, height=0.34, fill_color=PURPLE, fill_opacity=0.88, stroke_color="#F0ABFC", stroke_width=1.3).move_to((5.3, -0.70, 0)).rotate(0.18),
        )
        self.play_for([FadeIn(b3, h3, f3, m3), FadeIn(flakes)], 1.4)
        self.play_for([flakes.animate.shift(UP * 0.24)], 0.7)
        self.hold_beat("b3")

        # Card 2: 1 < PBR < 2 (Dense protective α-Al2O3 film thickening parabolically!)
        b2, h2, f2, m2 = make_card(0.0, TEAL, "#071F1A", "<b>1 &lt; PBR &lt; 2  ·  α-Al₂O₃ (1.28)</b>", "<b>PARABOLIC: x² = k<sub>p</sub>t</b>")
        film = Rectangle(width=3.1, height=0.16, fill_color=TEAL, fill_opacity=0.82, stroke_color="#A7F3D0", stroke_width=1.5).move_to((0.0, -0.80, 0))
        o2_2 = Arrow((0.0, 0.12, 0), (0.0, -0.45, 0), buff=0, color=CYAN, stroke_width=3.2)
        self.play_for([FadeIn(b2, h2, f2, m2, film), Create(o2_2)], 1.3)
        self.play_for([film.animate.stretch_to_fit_height(0.46).move_to((0.0, -0.66, 0)), Wiggle(b2)], 1.1)
        self.hold_beat("b4")
