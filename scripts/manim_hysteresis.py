"""Real mechanism-first Manim explainer: Positive vs. Negative CPP Hysteresis (E_pit vs E_rp)."""
from manim import *
import numpy as np

BLUE_C = "#0077BB"
ORANGE_A = "#EE7733"
PURPLE_H = "#AA3377"
TEAL_OK = "#2EE8A5"
GOLD_HI = "#FFD166"
BG_DARK = "#070D19"

class CPPHysteresisExplainer(Scene):
    def construct(self):
        self.camera.background_color = BG_DARK

        title = Text("Cyclic Polarization: Positive vs. Negative Hysteresis", font_size=34, weight=BOLD, color=WHITE).to_edge(UP, buff=0.30)
        sub = Text("McCafferty Ch. 8  ·  Does a Pit Keep Growing, or Self-Heal?", font_size=20, color=GOLD_HI).next_to(title, DOWN, buff=0.10)
        self.play(Write(title), FadeIn(sub), run_time=1.4)

        # True Textbook L-Frame using [0, 5] x [0, 1.3] (origin strictly at bottom-left!)
        X_MIN, Y_MIN = -7.0, -0.3
        axes = Axes(
            x_range=[0, 5, 1],
            y_range=[0, 1.3, 0.2],
            x_length=6.0,
            y_length=4.5,
            tips=False,
            axis_config={"color": GREY_B, "include_numbers": False},
        ).move_to(LEFT * 2.55 + DOWN * 0.25)

        def pt(logi, E):
            return axes.c2p(logi - X_MIN, E - Y_MIN)

        x_ticks = VGroup(*[
            Text(str(val), font_size=16, color=GREY_A).next_to(pt(val, Y_MIN), DOWN, buff=0.18)
            for val in [-7, -6, -5, -4, -3, -2]
        ])
        y_ticks = VGroup(*[
            Text(f"{val:+.1f}" if val != 0 else "0.0", font_size=15, color=GREY_A).next_to(pt(X_MIN, val), LEFT, buff=0.16)
            for val in [-0.2, 0.0, 0.2, 0.4, 0.6, 0.8, 1.0]
        ])

        x_lbl = MathTex(r"\log_{10}(i\text{ [A/cm}^2\text{]})", font_size=22, color=GREY_A).next_to(axes.x_axis, DOWN, buff=0.45)
        y_lbl = MathTex(r"E\text{ (V)}", font_size=22, color=GREY_A).next_to(axes.y_axis, UP, buff=0.14)

        ecorr_line = DashedLine(pt(-7.0, 0.12), pt(-2.1, 0.12), color=GOLD_HI, stroke_width=2.5)
        ecorr_lbl = MathTex(r"E_{\text{corr}}", font_size=23, color=GOLD_HI).next_to(ecorr_line, RIGHT, buff=0.08)

        fwd_pts = [
            pt(-6.0, 0.12),
            pt(-5.8, 0.28),
            pt(-5.8, 0.55),
            pt(-4.8, 0.63),
            pt(-2.5, 0.86),
        ]
        fwd_curve = VMobject(color="#38D6FF", stroke_width=5).set_points_smoothly(fwd_pts)
        epit_dot = Dot(pt(-5.8, 0.55), color=ORANGE_A, radius=0.095)
        epit_lbl = MathTex(r"E_{\text{pit}}", font_size=24, color=ORANGE_A).next_to(epit_dot, UL, buff=0.10)

        # Synchronized to paced Anthony Qwen3-TTS beats (total ~43.59s):
        # Beat 1 (0.00 - 5.11s): Title (1.4s) + Axes & E_corr (1.8s) + pause (1.9s)
        self.play(Create(axes), FadeIn(x_ticks), FadeIn(y_ticks), Write(x_lbl), Write(y_lbl), Create(ecorr_line), Write(ecorr_lbl), run_time=1.8)
        self.wait(1.9)

        # Beat 2 (5.11 - 13.83s): Forward scan + breakdown at E_pit + absorb pause
        self.play(Create(fwd_curve), FadeIn(epit_dot), Write(epit_lbl), run_time=3.4)
        self.wait(5.3)

        # PART 1: POSITIVE HYSTERESIS (Beats 3 & 4: 13.83 - 30.19s)
        pos_pts = [
            pt(-2.5, 0.86),
            pt(-2.8, 0.48),
            pt(-3.6, 0.16),
            pt(-5.8, -0.06),
        ]
        pos_rev = DashedVMobject(VMobject(color="#FF4769", stroke_width=5).set_points_smoothly(pos_pts), num_dashes=20)
        erp_pos_dot = Dot(pt(-5.8, -0.06), color="#FF4769", radius=0.105)
        erp_pos_lbl = MathTex(r"E_{\text{rp}} < E_{\text{corr}}", font_size=24, color="#FF4769").next_to(erp_pos_dot, RIGHT, buff=0.16).shift(DOWN * 0.08)

        card_pos = VGroup(
            RoundedRectangle(width=4.8, height=3.8, corner_radius=0.22, fill_color="#1A1024", fill_opacity=0.92, stroke_color="#FF4769", stroke_width=3),
            Text("POSITIVE HYSTERESIS", font_size=22, weight=BOLD, color="#FF4769").shift(UP * 1.3),
            Text("• Reverse loop lies to the RIGHT\n  (higher i than forward scan)", font_size=17, color=WHITE).shift(UP * 0.45),
            Text("• Acidic Cl⁻ trapped inside pit\n  blocks Cr₂O₃ repassivation", font_size=17, color="#FFC2CE").shift(DOWN * 0.45),
            Text("• E_rp < E_corr  →  PITS GROW!", font_size=18, weight=BOLD, color=GOLD_HI).shift(DOWN * 1.3),
        ).move_to(RIGHT * 3.9 + DOWN * 0.25)

        self.play(Create(pos_rev), FadeIn(erp_pos_dot), Write(erp_pos_lbl), FadeIn(card_pos, shift=LEFT * 0.3), run_time=3.8)
        self.wait(12.6)

        # PART 2: MORPH TO NEGATIVE HYSTERESIS (Beat 5: 30.19 - 43.59s + quiet hold)
        neg_pts = [
            pt(-2.5, 0.86),
            pt(-4.6, 0.72),
            pt(-5.6, 0.60),
            pt(-5.8, 0.48),
        ]
        neg_rev = DashedVMobject(VMobject(color=TEAL_OK, stroke_width=5).set_points_smoothly(neg_pts), num_dashes=16)
        erp_neg_dot = Dot(pt(-5.8, 0.48), color=TEAL_OK, radius=0.105)
        erp_neg_lbl = MathTex(r"E_{\text{rp}} \gg E_{\text{corr}}", font_size=24, color=TEAL_OK).next_to(erp_neg_dot, RIGHT, buff=0.18).shift(DOWN * 0.06)

        card_neg = VGroup(
            RoundedRectangle(width=4.8, height=3.8, corner_radius=0.22, fill_color="#0A1F24", fill_opacity=0.92, stroke_color=TEAL_OK, stroke_width=3),
            Text("NEGATIVE HYSTERESIS", font_size=22, weight=BOLD, color=TEAL_OK).shift(UP * 1.3),
            Text("• Reverse loop drops to the LEFT\n  (lower i than forward scan)", font_size=17, color=WHITE).shift(UP * 0.45),
            Text("• Mo-rich oxide heals faster\n  than Cl⁻ can acidify the pit", font_size=17, color="#A8F5DC").shift(DOWN * 0.45),
            Text("• E_rp >> E_corr  →  SELF-HEALS!", font_size=18, weight=BOLD, color=GOLD_HI).shift(DOWN * 1.3),
        ).move_to(RIGHT * 3.9 + DOWN * 0.25)

        self.play(
            Transform(pos_rev, neg_rev),
            Transform(erp_pos_dot, erp_neg_dot),
            Transform(erp_pos_lbl, erp_neg_lbl),
            FadeTransform(card_pos, card_neg),
            run_time=3.8
        )
        self.wait(10.0)
