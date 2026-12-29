"""Manim Scenes for Classroom VHS Tapes 03 through 09 (McCafferty / Denny Jones / OSU MSE 5951).
Dark theme with blue/orange/purple colorblind-safe accents, proper MarkupText <sub> subscripts,
and continuous mechanism-first animated curves & geometry synced to Qwen3-TTS narration."""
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
        hdr = MarkupText(f"<b><span foreground='{GOLD}'>{self.tape_num}</span>  ·  {self.tape_title}</b>", font_size=30, color=WHITE).to_edge(UP, buff=0.35)
        rule = Line(LEFT * 6.0, RIGHT * 6.0, color=CYAN, stroke_width=2.4).next_to(hdr, DOWN, buff=0.14)
        self.play_for([Write(hdr), Create(rule)], 1.2)
        return hdr, rule

    def play_for(self, anims, dur):
        self.play(*anims, run_time=dur)
        self.cur_t += dur

    def wait_to(self, target_t):
        dt = target_t - self.cur_t
        if dt > 0.04:
            self.wait(dt)
            self.cur_t = target_t


class Tape03Pourbaix(VHSTapeBase):
    tape_key = "tape03_pourbaix"
    tape_num = "TAPE 03"
    tape_title = "Pourbaix Diagrams (E–pH) &amp; Amphoteric Al"

    def construct(self):
        self.init_tape()
        ax = Axes(x_range=[0, 14, 2], y_range=[-1.6, 1.6, 0.8], x_length=8.2, y_length=4.5,
                  axis_config={"color": WHITE, "include_tip": True}).shift(DOWN * 0.45 + LEFT * 0.7)
        xl = MarkupText("<b>pH (0 → 14)</b>", font_size=22, color=CYAN).next_to(ax, DOWN, buff=0.25)
        yl = MarkupText("<b>E (V vs SHE)</b>", font_size=22, color=GOLD).next_to(ax, LEFT, buff=0.25).rotate(PI / 2)
        self.play_for([Create(ax), Write(xl), Write(yl)], 1.6)
        self.wait_to(self.beats["b1"]["end"])

        line_b = ax.plot(lambda x: 1.23 - 0.059 * x, x_range=[0, 14], color=CYAN, stroke_width=3)
        line_a = ax.plot(lambda x: 0.0 - 0.059 * x, x_range=[0, 14], color=CYAN, stroke_width=3)
        db = DashedVMobject(line_b, num_dashes=26)
        da = DashedVMobject(line_a, num_dashes=26)
        lb = MarkupText("<b>(b) O₂ / H₂O</b>", font_size=18, color=CYAN).move_to(ax.c2p(10.5, 0.92))
        la = MarkupText("<b>(a) H⁺ / H₂</b>", font_size=18, color=CYAN).move_to(ax.c2p(3.2, -0.45))
        self.play_for([Create(db), Create(da), FadeIn(lb, la)], 2.2)
        self.wait_to(self.beats["b2"]["end"])

        fe_imm = Rectangle(width=8.0, height=1.25, fill_color=BLUE_C, fill_opacity=0.28, stroke_color=BLUE_C, stroke_width=2).move_to(ax.c2p(7, -1.12))
        fe_pas = Rectangle(width=3.5, height=2.2, fill_color=TEAL, fill_opacity=0.28, stroke_color=TEAL, stroke_width=2.4).move_to(ax.c2p(10.8, 0.25))
        fe_cor = Rectangle(width=4.4, height=2.2, fill_color=ORANGE, fill_opacity=0.24, stroke_color=ORANGE, stroke_width=2).move_to(ax.c2p(3.8, 0.25))
        t_imm = MarkupText("<b>Fe IMMUNITY</b>", font_size=19, color=CYAN).move_to(fe_imm)
        t_pas = MarkupText("<b>Fe PASSIVE\nFe₂O₃ / Fe₃O₄</b>", font_size=17, color=TEAL).move_to(ax.c2p(10.8, 0.62))
        t_cor = MarkupText("<b>Fe²⁺ CORROSION</b>", font_size=18, color=ORANGE).move_to(fe_cor)
        self.play_for([FadeIn(fe_imm, fe_pas, fe_cor, t_imm, t_pas, t_cor)], 2.0)
        self.wait_to(self.beats["b3"]["end"])

        al_trap = Rectangle(width=3.1, height=2.8, fill_color=RED_HI, fill_opacity=0.38, stroke_color=RED_HI, stroke_width=3.5).move_to(ax.c2p(11.4, 0.1))
        t_al = MarkupText("<b>AMPHOTERIC TRAP!\nAl → AlO₂⁻ (pH &gt; 8.5)</b>", font_size=17, color=WHITE).move_to(ax.c2p(11.4, -0.45))
        self.play_for([FadeIn(al_trap), Write(t_al)], 1.8)
        self.play_for([Wiggle(al_trap)], 1.2)
        self.wait_to(self.total_t)


class Tape04TafelLPR(VHSTapeBase):
    tape_key = "tape04_tafel_lpr"
    tape_num = "TAPE 04"
    tape_title = "Mixed-Potential Theory, Tafel &amp; Stern–Geary LPR"

    def construct(self):
        self.init_tape()
        ax = Axes(x_range=[-7, -1, 1], y_range=[-1.0, 0.4, 0.4], x_length=7.0, y_length=4.2,
                  axis_config={"color": WHITE, "include_tip": False}).shift(DOWN * 0.35 + LEFT * 1.55)
        xl = MarkupText("<b>log₁₀(i)  [A/cm²]</b>", font_size=20, color=CYAN).next_to(ax, DOWN, buff=0.22)
        yl = MarkupText("<b>E (V)</b>", font_size=20, color=GOLD).next_to(ax, LEFT, buff=0.22).rotate(PI / 2)
        self.play_for([Create(ax), Write(xl), Write(yl)], 1.6)
        self.wait_to(self.beats["b1"]["end"])

        an = ax.plot(lambda x: -0.95 + 0.14 * (x + 6.5), x_range=[-6.5, -2.0], color=ORANGE, stroke_width=4)
        ca = ax.plot(lambda x: 0.25 - 0.16 * (x + 6.5), x_range=[-6.5, -2.0], color=CYAN, stroke_width=4)
        dot = Dot(ax.c2p(-2.5, -0.39), color=GOLD, radius=0.12)
        dlbl = MarkupText("<b>(E<sub>corr</sub>, i<sub>corr</sub>)</b>", font_size=20, color=GOLD).next_to(dot, UP, buff=0.22)
        self.play_for([Create(an), Create(ca)], 2.0)
        self.play_for([FadeIn(dot, scale=1.5), Write(dlbl)], 1.2)
        self.wait_to(self.beats["b2"]["end"])

        box = RoundedRectangle(width=4.3, height=3.8, corner_radius=0.16, stroke_color=TEAL, stroke_width=2.5, fill_color="#0A1A26", fill_opacity=0.92).to_edge(RIGHT, buff=0.45).shift(DOWN * 0.35)
        lpr_t = MarkupText("<b>±20 mV LPR Sweep</b>", font_size=20, color=TEAL).move_to(box.get_top() + DOWN * 0.42)
        slope = Line(box.get_center() + LEFT * 1.4 + DOWN * 0.9, box.get_center() + RIGHT * 1.4 + UP * 0.7, color=GOLD, stroke_width=4.5)
        rp_lbl = MarkupText("<b>Slope = R<sub>p</sub> = ΔE / Δi</b>", font_size=18, color=WHITE).move_to(box.get_center() + DOWN * 1.15)
        self.play_for([FadeIn(box), Write(lpr_t), Create(slope), Write(rp_lbl)], 2.2)
        self.wait_to(self.beats["b3"]["end"])

        eq = MarkupText("<b>Stern–Geary:   i<sub>corr</sub> = B / R<sub>p</sub></b>", font_size=25, color=GOLD).to_edge(DOWN, buff=0.35)
        self.play_for([Write(eq)], 1.5)
        self.play_for([Wiggle(eq)], 1.1)
        self.wait_to(self.total_t)


class Tape05Faraday(VHSTapeBase):
    tape_key = "tape05_faraday"
    tape_num = "TAPE 05"
    tape_title = "Faraday's Law: Current Density → mm/yr"

    def construct(self):
        self.init_tape()
        bar = Rectangle(width=6.8, height=1.6, fill_color="#475569", fill_opacity=0.9, stroke_color=WHITE, stroke_width=2.5).shift(DOWN * 0.8)
        ions = VGroup(*[MarkupText("<b>Fe²⁺</b>", font_size=20, color=ORANGE).move_to(LEFT * 2.8 + RIGHT * i * 1.1 + UP * 0.25) for i in range(6)])
        self.play_for([FadeIn(bar), FadeIn(ions)], 1.6)
        self.wait_to(self.beats["b1"]["end"])

        eq1 = MarkupText("<b>Faraday's Law:   m = (I · t · M) / (n · F)</b>", font_size=30, color=GOLD).shift(UP * 1.55)
        self.play_for([Write(eq1)], 2.0)
        self.wait_to(self.beats["b2"]["end"])

        eq2 = MarkupText("<b>CR (mm/yr) = 0.00327 · (i<sub>corr</sub> · EW) / ρ</b>", font_size=28, color=CYAN).shift(UP * 0.72)
        self.play_for([Write(eq2), bar.animate.stretch_to_fit_height(1.0).shift(DOWN * 0.3), ions.animate.shift(UP * 0.55)], 2.6)
        self.wait_to(self.beats["b3"]["end"])

        callout = MarkupText("<b>Steel Rule of Thumb:  100 µA/cm² ≈ 1.16 mm/yr wall loss!</b>", font_size=24, color=TEAL).to_edge(DOWN, buff=0.45)
        self.play_for([Write(callout)], 1.5)
        self.play_for([Wiggle(callout)], 1.0)
        self.wait_to(self.total_t)


class Tape06Passivity(VHSTapeBase):
    tape_key = "tape06_passivity"
    tape_num = "TAPE 06"
    tape_title = "Active-Passive Metals &amp; Chloride Breakdown"

    def construct(self):
        self.init_tape()
        ax = Axes(x_range=[-6, -1, 1], y_range=[-0.8, 1.2, 0.4], x_length=8.2, y_length=4.2,
                  axis_config={"color": WHITE, "include_tip": False}).shift(DOWN * 0.35)
        xl = MarkupText("<b>log₁₀(i)  [A/cm²]</b>", font_size=20, color=CYAN).next_to(ax, DOWN, buff=0.22)
        yl = MarkupText("<b>Potential E (V)</b>", font_size=20, color=GOLD).next_to(ax, LEFT, buff=0.22).rotate(PI / 2)
        self.play_for([Create(ax), Write(xl), Write(yl)], 1.5)
        self.wait_to(self.beats["b1"]["end"])

        pts = [ax.c2p(-5.2,-0.65), ax.c2p(-2.2,-0.15), ax.c2p(-5.0,0.05), ax.c2p(-5.0,0.72), ax.c2p(-2.0,1.08)]
        curve = VMobject(color=ORANGE, stroke_width=4.5).set_points_as_corners(pts)
        epp = MarkupText("<b>E<sub>pp</sub> (Flade Nose)</b>", font_size=19, color=GOLD).move_to(ax.c2p(-2.1, -0.25))
        self.play_for([Create(curve), Write(epp)], 2.4)
        self.wait_to(self.beats["b2"]["end"])

        band = Rectangle(width=7.8, height=1.45, fill_color=TEAL, fill_opacity=0.22, stroke_color=TEAL, stroke_width=2.4).move_to(ax.c2p(-3.5, 0.38))
        plbl = MarkupText("<b>PASSIVE WINDOW (1,000× Lower i<sub>pass</sub>!)</b>", font_size=21, color=TEAL).move_to(band)
        self.play_for([FadeIn(band), Write(plbl)], 1.8)
        self.wait_to(self.beats["b3"]["end"])

        epit = DashedLine(ax.c2p(-6, 0.72), ax.c2p(-1, 0.72), color=RED_HI, stroke_width=3.5)
        elbl = MarkupText("<b>Cl⁻ &amp; Heat Drop E<sub>pit</sub>!</b>", font_size=21, color=RED_HI).move_to(ax.c2p(-2.6, 0.86))
        self.play_for([Create(epit), Write(elbl)], 1.2)
        self.play_for([epit.animate.shift(DOWN * 0.85), elbl.animate.shift(DOWN * 0.85)], 2.0)
        self.wait_to(self.total_t)


class Tape07CPIR(VHSTapeBase):
    tape_key = "tape07_cp_ir"
    tape_num = "TAPE 07"
    tape_title = "Cathodic Protection (SACP / ICCP) &amp; IR Drop"

    def construct(self):
        self.init_tape()
        pipe = Rectangle(width=9.2, height=0.65, fill_color="#475569", fill_opacity=0.9, stroke_color=WHITE, stroke_width=2.5).shift(UP * 0.85)
        rect = RoundedRectangle(width=1.8, height=0.85, corner_radius=0.1, fill_color=GOLD, fill_opacity=0.9, stroke_color=WHITE).move_to(LEFT * 4.4 + UP * 1.95)
        rlbl = MarkupText("<b>ICCP DC</b>", font_size=18, color=BG).move_to(rect)
        self.play_for([FadeIn(pipe, rect, rlbl)], 1.5)
        self.wait_to(self.beats["b1"]["end"])

        ax = Axes(x_range=[0, 120, 30], y_range=[-1.4, -0.5, 0.3], x_length=8.4, y_length=3.0,
                  axis_config={"color": WHITE}).shift(DOWN * 1.35)
        safe = DashedLine(ax.c2p(0, -0.85), ax.c2p(120, -0.85), color=TEAL, stroke_width=3)
        slbl = MarkupText("<b>−0.85 V CSE Safe Target</b>", font_size=18, color=TEAL).move_to(ax.c2p(92, -0.76))
        self.play_for([Create(ax), Create(safe), Write(slbl)], 2.0)
        self.wait_to(self.beats["b2"]["end"])

        atten = ax.plot(lambda x: -0.68 - 0.45 * np.exp(-x / 65.0), x_range=[0, 120], color=CYAN, stroke_width=4.5)
        albl = MarkupText("<b>IR-Drop Attenuation Along 120 km Pipe</b>", font_size=18, color=CYAN).move_to(ax.c2p(60, -1.06))
        self.play_for([Create(atten), Write(albl)], 2.2)
        self.wait_to(self.beats["b3"]["end"])

        h2 = DashedLine(ax.c2p(0, -1.20), ax.c2p(120, -1.20), color=RED_HI, stroke_width=3.5)
        hlbl = MarkupText("<b>&lt; −1.20 V: H₂ Blistering &amp; Overprotection!</b>", font_size=19, color=RED_HI).move_to(ax.c2p(56, -1.32))
        self.play_for([Create(h2), Write(hlbl)], 1.4)
        self.play_for([Wiggle(hlbl)], 0.9)
        self.wait_to(self.total_t)


class Tape08SCCHE(VHSTapeBase):
    tape_key = "tape08_scc_he"
    tape_num = "TAPE 08"
    tape_title = "Stress Corrosion Cracking (K<sub>ISCC</sub>) &amp; Hydrogen"

    def construct(self):
        self.init_tape()
        tri = Polygon([0, 1.5, 0], [-2.1, -1.4, 0], [2.1, -1.4, 0], color=RED_HI, stroke_width=4, fill_color=RED_HI, fill_opacity=0.18).shift(LEFT * 3.1 + DOWN * 0.25)
        n1 = MarkupText("<b>Tensile Stress σ</b>", font_size=19, color=GOLD).next_to(tri.get_top(), UP, buff=0.14)
        n2 = MarkupText("<b>Susceptible Alloy</b>", font_size=19, color=ORANGE).next_to(tri.get_vertices()[1], DOWN, buff=0.15)
        n3 = MarkupText("<b>Cl⁻ / H₂S Ion</b>", font_size=19, color=CYAN).next_to(tri.get_vertices()[2], DOWN, buff=0.15)
        self.play_for([Create(tri), FadeIn(n1, n2, n3)], 2.0)
        self.wait_to(self.beats["b2"]["end"])

        ax = Axes(x_range=[0, 50, 10], y_range=[-10, -4, 2], x_length=5.2, y_length=3.6,
                  axis_config={"color": WHITE}).shift(RIGHT * 2.8 + DOWN * 0.35)
        xl = MarkupText("<b>K<sub>I</sub> (MPa√m)</b>", font_size=18, color=CYAN).next_to(ax.x_axis, DOWN, buff=0.16)
        yl = MarkupText("<b>da/dt</b>", font_size=18, color=GOLD).next_to(ax.y_axis, LEFT, buff=0.14)
        pts = [ax.c2p(14,-9.8), ax.c2p(18,-6.2), ax.c2p(36,-6.0), ax.c2p(42,-4.2)]
        crv = VMobject(color=RED_HI, stroke_width=4).set_points_as_corners(pts)
        kth = DashedLine(ax.c2p(14, -10), ax.c2p(14, -4), color=GOLD, stroke_width=3)
        klbl = MarkupText("<b>K<sub>ISCC</sub></b>", font_size=19, color=GOLD).move_to(ax.c2p(14, -4.4))
        self.play_for([Create(ax), Write(xl), Write(yl), Create(crv), Create(kth), Write(klbl)], 2.6)
        self.wait_to(self.beats["b3"]["end"])

        fix = MarkupText("<b>Break Any 1 Leg: 7075-T73 · Shot Peening · 190 °C H₂ Bake-Out!</b>", font_size=22, color=TEAL).to_edge(DOWN, buff=0.35)
        self.play_for([Write(fix)], 1.3)
        self.play_for([Wiggle(fix)], 0.9)
        self.wait_to(self.total_t)


class Tape09PBROxidation(VHSTapeBase):
    tape_key = "tape09_pbr_oxidation"
    tape_num = "TAPE 09"
    tape_title = "High-Temp Oxidation &amp; Pilling–Bedworth Ratio"

    def construct(self):
        self.init_tape()
        eq_pbr = MarkupText("<b>PBR = V<sub>oxide</sub> / V<sub>metal</sub></b>", font_size=28, color=GOLD).shift(UP * 1.65)
        self.play_for([Write(eq_pbr)], 1.6)
        self.wait_to(self.beats["b1"]["end"])

        c1 = RoundedRectangle(width=3.6, height=2.9, corner_radius=0.15, stroke_color=ORANGE, stroke_width=3, fill_color="#1D120C", fill_opacity=0.9).shift(LEFT * 4.2 + DOWN * 0.55)
        t1 = MarkupText("<b>PBR &lt; 1\nMgO (0.81)\n<span foreground='#FF7058'>POROUS / LINEAR</span></b>", font_size=20, color=WHITE).move_to(c1)
        self.play_for([FadeIn(c1), Write(t1)], 1.8)
        self.wait_to(self.beats["b2"]["end"])

        c3 = RoundedRectangle(width=3.6, height=2.9, corner_radius=0.15, stroke_color=PURPLE, stroke_width=3, fill_color="#1D0E1D", fill_opacity=0.9).shift(RIGHT * 4.2 + DOWN * 0.55)
        t3 = MarkupText("<b>PBR &gt; 2\nNb₂O₅ (2.68)\n<span foreground='#C78AFF'>SPALLING FLAKES!</span></b>", font_size=20, color=WHITE).move_to(c3)
        self.play_for([FadeIn(c3), Write(t3)], 1.8)
        self.wait_to(self.beats["b3"]["end"])

        c2 = RoundedRectangle(width=3.8, height=3.1, corner_radius=0.15, stroke_color=TEAL, stroke_width=3.8, fill_color="#071F1A", fill_opacity=0.95).shift(DOWN * 0.55)
        t2 = MarkupText("<b>1 &lt; PBR &lt; 2\nα-Al₂O₃ (1.28)\n<span foreground='#2EE8A5'>PARABOLIC: x² = k<sub>p</sub>t</span></b>", font_size=21, color=WHITE).move_to(c2)
        self.play_for([FadeIn(c2, scale=0.9), Write(t2)], 1.5)
        self.play_for([Wiggle(c2)], 0.9)
        self.wait_to(self.total_t)
