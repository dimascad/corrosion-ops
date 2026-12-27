"""Real mechanism-first Manim explainer: Why Area Ratio Shifts Evans Curves (log I = log i + log A)."""
from manim import *
import numpy as np

BLUE_C = "#0077BB"
ORANGE_A = "#EE7733"
PURPLE_H = "#AA3377"
TEAL_OK = "#2EE8A5"
GOLD_HI = "#FFD166"
BG_DARK = "#070D19"

class AreaRatioLogShift(Scene):
    def construct(self):
        self.camera.background_color = BG_DARK

        title = Text("Why Area Ratio Shifts Evans Curves", font_size=36, weight=BOLD, color=WHITE).to_edge(UP, buff=0.30)
        sub = Text("McCafferty Ch. 6  ·  Logarithm Law of Galvanic Couples", font_size=20, color=GOLD_HI).next_to(title, DOWN, buff=0.10)
        self.play(Write(title), FadeIn(sub, shift=UP * 0.2), run_time=1.3)

        # LEFT SIDE: Physical Anode bolt (fixed A_a = 1) + Growing Cathode flange (A_c = 1 -> 10 -> 100)
        ratio_tracker = ValueTracker(1.0)

        anode_box = Rectangle(width=0.60, height=1.55, fill_color=ORANGE_A, fill_opacity=0.88, stroke_color=WHITE, stroke_width=2)
        anode_box.move_to(LEFT * 5.65 + DOWN * 0.55)
        anode_lbl = Text("Steel Bolt\n(Anode)\nA_a = 1", font_size=16, color=ORANGE_A).next_to(anode_box, DOWN, buff=0.18)

        def make_cathode():
            r = ratio_tracker.get_value()
            w = 0.65 + np.log10(max(1.0, r)) * 1.25
            rect = Rectangle(width=w, height=1.55, fill_color=BLUE_C, fill_opacity=0.88, stroke_color=WHITE, stroke_width=2)
            rect.align_to(anode_box.get_right() + RIGHT * 0.85, LEFT)
            rect.set_y(anode_box.get_y())
            return rect

        cathode_box = always_redraw(make_cathode)
        cathode_lbl = always_redraw(
            lambda: Text(
                f"Bronze Flange\n(Cathode)\nA_c = {int(round(ratio_tracker.get_value()))}x",
                font_size=16, color="#59C8FF"
            ).next_to(cathode_box, DOWN, buff=0.18)
        )

        # Equation block above physical plates
        eq1 = MathTex(r"I_c = i_c \cdot A_c", font_size=34, color=WHITE).move_to(LEFT * 3.8 + UP * 1.65)
        eq2 = MathTex(r"\log_{10}(I_c) = \log_{10}(i_c) + \log_{10}(A_c)", font_size=28, color="#59C8FF").next_to(eq1, DOWN, buff=0.22)

        shift_readout = always_redraw(
            lambda: MathTex(
                rf"\Delta(\log I_c) = +\log_{{10}}({int(round(ratio_tracker.get_value()))}) = +{np.log10(max(1.0, ratio_tracker.get_value())):.2f}\text{{ dec}}",
                font_size=26, color=TEAL_OK
            ).move_to(LEFT * 3.8 + DOWN * 2.68)
        )

        # RIGHT SIDE: True Textbook L-Frame Evans Diagram using [0, 5] x [0, 1.2] (origin at bottom-left!)
        # Mapping: u = logI - (-6.0) in [0, 5],  v = E - (-0.8) in [0, 1.2]
        X_MIN, Y_MIN = -6.0, -0.8
        axes = Axes(
            x_range=[0, 5, 1],
            y_range=[0, 1.2, 0.2],
            x_length=5.5,
            y_length=4.4,
            tips=False,
            axis_config={"color": GREY_B, "include_numbers": False},
        ).move_to(RIGHT * 3.25 + DOWN * 0.22)

        # Clean textbook tick labels along bottom & left axes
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
        anodic_tag = Text("Anode (Fe)", font_size=16, color=ORANGE_A).move_to(pt(-1.95, 0.09))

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
            lambda: Text("Cathode (O₂)", font_size=16, color="#59C8FF").move_to(
                pt(min(-2.1, -4.9 + np.log10(max(1.0, ratio_tracker.get_value()))), 0.24)
            )
        )

        inter_dot = always_redraw(
            lambda: Dot(pt(*inter_coords()), radius=0.11, color=GOLD_HI, stroke_color=WHITE, stroke_width=2)
        )
        inter_tag = always_redraw(
            lambda: Text(
                f"E_couple = {inter_coords()[1]:+.2f}V",
                font_size=17, weight=BOLD, color=GOLD_HI
            ).next_to(pt(*inter_coords()), DOWN, buff=0.22)
        )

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

        # Synchronized to paced Anthony Qwen3-TTS beats (total ~39.74s):
        # Beat 1 (0.0 - 5.83s): Intro title + axes + plates + initial 1:1 Evans curves
        self.play(Create(axes), FadeIn(x_ticks), FadeIn(y_ticks), Write(x_lbl), Write(y_lbl), run_time=1.4)
        self.play(FadeIn(anode_box), FadeIn(anode_lbl), FadeIn(cathode_box), FadeIn(cathode_lbl), run_time=1.1)
        self.play(Create(anodic_line), FadeIn(anodic_tag), Create(cath_ref), Create(cath_live), FadeIn(cath_tag), FadeIn(inter_dot), FadeIn(inter_tag), run_time=1.6)
        self.wait(0.45)

        # Beat 2 (5.83 - 12.27s): Total current I_c = i_c * A_c + quiet absorb hold
        self.play(Write(eq1), run_time=1.6)
        self.wait(4.8)

        # Beat 3 (12.27 - 20.80s): Logarithm law log10(I_c) = log10(i_c) + log10(A_c) + quiet hold
        self.play(FadeIn(eq2, shift=DOWN * 0.18), FadeIn(shift_readout), FadeIn(shift_arrow), run_time=1.8)
        self.wait(6.7)

        # Beat 4 (20.80 - 30.18s): Bronze flange grows 1x -> 10x (+1.0 decade right!) + hold
        self.play(ratio_tracker.animate.set_value(10.0), run_time=4.4, rate_func=smooth)
        self.wait(5.0)

        # Beat 5 (30.18 - 39.74s): Scale to 100x (+2.0 decades right -> ~12x faster dissolution!) + teaching hold
        self.play(ratio_tracker.animate.set_value(100.0), run_time=4.2, rate_func=smooth)
        takeaway = Text("100× Cathode Area  →  +2.0 Decades Right  →  ~12× Faster Bolt Dissolution!", font_size=21, weight=BOLD, color=ORANGE_A).to_edge(DOWN, buff=0.20)
        self.play(FadeIn(takeaway, shift=UP * 0.2), run_time=1.1)
        self.wait(4.6)
