"""3Blue1Brown-paced Manim explainer: Why Area Ratio Shifts Evans Curves.
Reads exact measured narration timestamps from /tmp/manim_vhs/vhs_timings.json.
Opens with concrete steel-bolt + bronze seawater flange context, defines I, i, A,
explicitly introduces the Product Rule of Logarithms (log(a*b) = log(a) + log(b)),
and morphs the bronze cathode 1x -> 10x -> 100x."""
import json
from pathlib import Path
from manim import *
import numpy as np

BLUE_C = "#0077BB"
ORANGE_A = "#EE7733"
TEAL_OK = "#2EE8A5"
GOLD_HI = "#FFD166"
BG_DARK = "#070D19"

TIMINGS_PATH = Path("/tmp/manim_vhs/vhs_timings.json")


def load_beats():
    data = json.loads(TIMINGS_PATH.read_text())["vhs_tape01_paced.wav"]
    return {b["key"]: b for b in data["beats"]}, data["total"]


class AreaRatioLogShift(Scene):
    def wait_until(self, target_t):
        delta = target_t - self.renderer.time
        if delta > 0.04:
            self.wait(delta)

    def construct(self):
        self.camera.background_color = BG_DARK
        beats, total_dur = load_beats()

        title = Text("Why Area Ratio Shifts Evans Curves", font_size=35, weight=BOLD, color=WHITE).to_edge(UP, buff=0.28)
        sub = Text("McCafferty Ch. 6  ·  Steel Bolt in a Bronze Seawater Flange", font_size=19, color=GOLD_HI).next_to(title, DOWN, buff=0.09)

        ratio_tracker = ValueTracker(1.0)

        # True L-Frame Evans Diagram on the right
        X_MIN, Y_MIN = -6.0, -0.8
        axes = Axes(
            x_range=[0, 5, 1],
            y_range=[0, 1.2, 0.2],
            x_length=5.5,
            y_length=4.4,
            tips=False,
            axis_config={"color": GREY_B, "include_numbers": False},
        ).move_to(RIGHT * 3.25 + DOWN * 0.22)

        x_ticks = VGroup(*[
            Text(str(val), font_size=16, color=GREY_A).next_to(axes.c2p(val - X_MIN, 0), DOWN, buff=0.18)
            for val in [-6, -5, -4, -3, -2, -1]
        ])
        y_ticks = VGroup(*[
            Text(f"{val:+.1f}" if val != 0 else "0.0", font_size=15, color=GREY_A).next_to(axes.c2p(0, val - Y_MIN), LEFT, buff=0.16)
            for val in [-0.6, -0.4, -0.2, 0.0, 0.2, 0.4]
        ])

        x_lbl = MathTex(r"\log_{10}(I\text{ [A]})", font_size=22, color=GREY_A).next_to(axes.x_axis, DOWN, buff=0.45)
        y_lbl = MathTex(r"E\text{ (V)}", font_size=22, color=GREY_A).next_to(axes.y_axis, UP, buff=0.14)

        def pt(logI, E):
            return axes.c2p(logI - X_MIN, E - Y_MIN)

        def anodic_fn(x):
            return -0.60 + 0.14 * (x + 5.5)

        def cathodic_fn(x, shift):
            return -0.10 - 0.16 * ((x - shift) + 5.5)

        def inter_coords():
            shift = np.log10(max(1.0, ratio_tracker.get_value()))
            xc = -5.5 + (0.50 + 0.16 * shift) / 0.30
            yc = anodic_fn(xc)
            return xc, yc

        anodic_line = Line(pt(-5.7, anodic_fn(-5.7)), pt(-1.2, anodic_fn(-1.2)), color=ORANGE_A, stroke_width=4.5)
        anodic_tag = Text("Anode (Fe Bolt)", font_size=15, color=ORANGE_A).move_to(pt(-2.05, 0.10))

        cath_ref = DashedLine(
            pt(-5.7, cathodic_fn(-5.7, 0.0)),
            pt(-2.7, cathodic_fn(-2.7, 0.0)),
            color=BLUE_C, stroke_width=2.5, dash_length=0.12
        ).set_opacity(0.45)

        def make_cath_line():
            shift = np.log10(max(1.0, ratio_tracker.get_value()))
            x_lo = max(-5.7, -5.7 + shift)
            x_hi = min(-1.15, -2.7 + shift)
            return Line(pt(x_lo, cathodic_fn(x_lo, shift)), pt(x_hi, cathodic_fn(x_hi, shift)), color="#38D6FF", stroke_width=5)

        cath_live = always_redraw(make_cath_line)
        cath_tag = always_redraw(
            lambda: Text("Cathode (Bronze O₂)", font_size=15, color="#59C8FF").move_to(
                pt(min(-2.15, -4.7 + np.log10(max(1.0, ratio_tracker.get_value()))), 0.25)
            )
        )
        inter_dot = always_redraw(
            lambda: Dot(pt(*inter_coords()), radius=0.11, color=GOLD_HI, stroke_color=WHITE, stroke_width=2)
        )

        def make_inter_tag():
            t = MathTex(
                rf"E_{{\text{{couple}}}} = {inter_coords()[1]:+.2f}\text{{ V}}",
                font_size=23, color=GOLD_HI
            ).next_to(pt(*inter_coords()), DOWN, buff=0.34)
            t.add_background_rectangle(color=BG_DARK, opacity=0.90, buff=0.07)
            return t

        inter_tag = always_redraw(make_inter_tag)

        def make_arrow():
            shift = np.log10(max(1.0, ratio_tracker.get_value()))
            if shift < 0.08:
                return VGroup()
            p1 = pt(-5.1, -0.02)
            p2 = pt(-5.1 + shift, -0.02)
            arr = Arrow(p1, p2, buff=0, color=TEAL_OK, stroke_width=4, max_tip_length_to_length_ratio=0.22)
            lbl = MathTex(rf"+{shift:.1f}\text{{ dec}}", font_size=21, color=TEAL_OK).next_to(arr, UP, buff=0.07)
            return VGroup(arr, lbl)

        shift_arrow = always_redraw(make_arrow)

        # Left physical geometry (steel bolt + bronze seawater flange)
        seawater_box = RoundedRectangle(width=5.4, height=2.25, corner_radius=0.18, fill_color="#0A2338", fill_opacity=0.65, stroke_color="#38D6FF", stroke_width=1.5)
        seawater_box.move_to(LEFT * 3.7 + DOWN * 0.95)
        seawater_lbl = Text("SEAWATER ELECTROLYTE (NaCl + O₂)", font_size=13, color="#7BE6FF").next_to(seawater_box, UP, buff=0.08)

        anode_box = Rectangle(width=0.60, height=1.35, fill_color=ORANGE_A, fill_opacity=0.90, stroke_color=WHITE, stroke_width=2)
        anode_box.move_to(LEFT * 5.60 + DOWN * 0.85)
        anode_lbl = VGroup(
            Text("Steel Bolt", font_size=14, color=ORANGE_A),
            MathTex(r"A_a = 1", font_size=20, color=ORANGE_A)
        ).arrange(DOWN, buff=0.04).next_to(anode_box, DOWN, buff=0.10)

        def make_cathode():
            r = ratio_tracker.get_value()
            w = 0.65 + np.log10(max(1.0, r)) * 1.25
            rect = Rectangle(width=w, height=1.35, fill_color=BLUE_C, fill_opacity=0.90, stroke_color=WHITE, stroke_width=2)
            rect.align_to(anode_box.get_right() + RIGHT * 0.75, LEFT)
            rect.set_y(anode_box.get_y())
            return rect

        cathode_box = always_redraw(make_cathode)
        cathode_lbl = always_redraw(
            lambda: VGroup(
                Text("Bronze Flange", font_size=14, color="#59C8FF"),
                MathTex(rf"A_c = {int(round(ratio_tracker.get_value()))}\times", font_size=20, color="#59C8FF")
            ).arrange(DOWN, buff=0.04).next_to(cathode_box, DOWN, buff=0.10)
        )

        # Explicit 3Blue1Brown Variable Key (I, i, A)
        key_I = VGroup(MathTex(r"I", font_size=28, color=GOLD_HI), Text("= Total Current  (A)", font_size=17, color=WHITE)).arrange(RIGHT, buff=0.16)
        key_i = VGroup(MathTex(r"i", font_size=28, color="#59C8FF"), Text("= Current Density  (A/cm²)", font_size=17, color=WHITE)).arrange(RIGHT, buff=0.16)
        key_A = VGroup(MathTex(r"A", font_size=28, color=TEAL_OK), Text("= Surface Area  (cm²)", font_size=17, color=WHITE)).arrange(RIGHT, buff=0.16)
        key_group = VGroup(key_I, key_i, key_A).arrange(DOWN, aligned_edge=LEFT, buff=0.14).move_to(LEFT * 3.7 + UP * 1.45)

        # Equations + Explicit Product Rule of Logarithms box!
        eq1 = MathTex(r"I_c", r"=", r"i_c", r"\cdot", r"A_c", font_size=34)
        eq1[0].set_color(GOLD_HI); eq1[2].set_color("#59C8FF"); eq1[4].set_color(TEAL_OK)
        eq1.move_to(LEFT * 3.75 + UP * 1.95)

        log_rule_box = VGroup(
            Text("Product Rule of Logarithms:", font_size=16, weight=BOLD, color=GOLD_HI),
            MathTex(r"\log_{10}(a \cdot b) = \log_{10}(a) + \log_{10}(b)", font_size=23, color="#CFE2FF")
        ).arrange(DOWN, buff=0.08).move_to(LEFT * 3.75 + UP * 1.15)

        eq2 = MathTex(r"\log_{10}(I_c)", r"=", r"\log_{10}(i_c)", r"+", r"\log_{10}(A_c)", font_size=27)
        eq2[0].set_color(GOLD_HI); eq2[2].set_color("#59C8FF"); eq2[4].set_color(TEAL_OK)
        eq2.move_to(LEFT * 3.75 + UP * 1.12)

        shift_readout = always_redraw(
            lambda: MathTex(
                rf"\Delta(\log I_c) = +\log_{{10}}({int(round(ratio_tracker.get_value()))}) = +{np.log10(max(1.0, ratio_tracker.get_value())):.2f}\text{{ dec}}",
                font_size=24, color=TEAL_OK
            ).move_to(LEFT * 3.75 + DOWN * 2.75)
        )

        # --- CONTEXT BEATS: STEEL BOLT + BRONZE SEAWATER FLANGE ---
        self.play(Write(title), FadeIn(sub, shift=UP * 0.15), run_time=1.4)
        self.play(FadeIn(seawater_box), FadeIn(seawater_lbl), FadeIn(anode_box), FadeIn(anode_lbl), FadeIn(cathode_box), FadeIn(cathode_lbl), run_time=1.6)
        self.wait_until(beats["ctx3"]["start"])

        self.play(Create(axes), FadeIn(x_ticks), FadeIn(y_ticks), Write(x_lbl), Write(y_lbl), run_time=1.6)
        self.play(Create(anodic_line), FadeIn(anodic_tag), Create(cath_ref), Create(cath_live), FadeIn(cath_tag), FadeIn(inter_dot), FadeIn(inter_tag), run_time=1.6)
        self.wait_until(beats["def_I"]["start"])

        # --- EXPLICIT VARIABLE KEY (I, i, A) ---
        self.play(FadeIn(key_I, shift=RIGHT * 0.2), run_time=1.1)
        self.wait_until(beats["def_i"]["start"])

        self.play(FadeIn(key_i, shift=RIGHT * 0.2), run_time=1.1)
        self.wait_until(beats["def_A"]["start"])

        self.play(FadeIn(key_A, shift=RIGHT * 0.2), run_time=1.1)
        self.wait_until(beats["eq1"]["start"])

        # --- I_c = i_c * A_c ---
        self.play(FadeOut(key_group, shift=UP * 0.2), Write(eq1), run_time=1.5)
        self.wait_until(beats["prop2"]["start"])

        # --- PRODUCT RULE OF LOGARITHMS ---
        self.play(FadeIn(log_rule_box, shift=DOWN * 0.15), run_time=1.4)
        self.wait_until(beats["eq2"]["start"])

        self.play(FadeOut(log_rule_box), TransformFromCopy(eq1, eq2), FadeIn(shift_readout), FadeIn(shift_arrow), run_time=1.8)
        self.wait_until(beats["morph_10"]["start"])

        # --- 10x CATHODE MORPH (+1 DECADE) ---
        self.play(ratio_tracker.animate.set_value(10.0), run_time=3.6, rate_func=smooth)
        self.wait_until(beats["morph_100"]["start"])

        # --- 100x CATHODE MORPH (+2 DECADES) ---
        self.play(ratio_tracker.animate.set_value(100.0), run_time=3.5, rate_func=smooth)
        self.wait_until(beats["takeaway"]["start"])

        takeaway = Text("100× Cathode Area  →  +2.0 Decades Right  →  ~12× Faster Bolt Dissolution", font_size=20, weight=BOLD, color=ORANGE_A).to_edge(DOWN, buff=0.18)
        self.play(FadeIn(takeaway, shift=UP * 0.2), run_time=1.2)
        self.wait_until(total_dur + 0.35)
