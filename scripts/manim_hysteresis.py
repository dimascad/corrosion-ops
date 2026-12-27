"""3Blue1Brown-paced Manim explainer: Positive vs. Negative CPP Hysteresis.
Reads exact measured narration timestamps from /tmp/manim_vhs/vhs_timings.json.
Opens with concrete stainless-steel seawater context, introduces E and log(i) axes separately,
defines E_corr, E_pit, and E_rp cleanly with zero disappearing labels."""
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
PITTING_PIC = Path(__file__).resolve().parent.parent / "assets" / "vhs_pic_pitting_plate.jpg"


def load_beats():
    data = json.loads(TIMINGS_PATH.read_text())["vhs_tape02_paced.wav"]
    return {b["key"]: b for b in data["beats"]}, data["total"]


class CPPHysteresisExplainer(Scene):
    def wait_until(self, target_t):
        delta = target_t - self.renderer.time
        if delta > 0.04:
            self.wait(delta)

    def construct(self):
        self.camera.background_color = BG_DARK
        beats, total_dur = load_beats()

        title = Text("Cyclic Polarization: Positive vs. Negative Hysteresis", font_size=33, weight=BOLD, color=WHITE).to_edge(UP, buff=0.28)
        sub = Text("McCafferty Ch. 8  ·  Stainless Steel Pitting in Seawater", font_size=19, color=GOLD_HI).next_to(title, DOWN, buff=0.09)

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

        x_lbl = MathTex(r"\log_{10}(i\text{ [A/cm}^2\text{]})", font_size=22, color="#59C8FF").next_to(axes.x_axis, DOWN, buff=0.45)
        y_lbl = MathTex(r"E\text{ (V)}", font_size=22, color=GOLD_HI).next_to(axes.y_axis, UP, buff=0.14)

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

        # --- CONTEXT + HOOK: REAL ILLUSTRATED PICTURE OF PASSIVE vs PITTING STAINLESS STEEL! ---
        pic = ImageMobject(str(PITTING_PIC)).set(height=4.35).move_to(DOWN * 0.25)
        frame = SurroundingRectangle(pic, color="#38D6FF", stroke_width=2.5, corner_radius=0.14, buff=0.04)

        lbl_pass = VGroup(
            RoundedRectangle(width=3.65, height=0.84, corner_radius=0.14, fill_color="#072226", fill_opacity=0.92, stroke_color=TEAL_OK, stroke_width=2.4),
            Text("Intact Passive Cr₂O₃ Film\n(Mirror-Smooth, Protected)", font_size=15, weight=BOLD, color=TEAL_OK, line_spacing=1.15)
        ).move_to(LEFT * 4.45 + UP * 1.45)
        arr_pass = Arrow(lbl_pass.get_bottom() + DOWN * 0.04, pic.get_center() + LEFT * 1.45 + UP * 0.05, buff=0.06, color=TEAL_OK, stroke_width=3.4)

        lbl_pit = VGroup(
            RoundedRectangle(width=3.85, height=0.84, corner_radius=0.14, fill_color="#240D15", fill_opacity=0.92, stroke_color="#FF4769", stroke_width=2.4),
            Text("Localized Chloride Pits\n(Trapped Acidic Cl⁻ Inside)", font_size=15, weight=BOLD, color="#FF4769", line_spacing=1.15)
        ).move_to(RIGHT * 4.35 + UP * 1.45)
        arr_pit = Arrow(lbl_pit.get_bottom() + DOWN * 0.04, pic.get_center() + RIGHT * 1.25 + DOWN * 0.35, buff=0.06, color="#FF4769", stroke_width=3.4)

        intro_pic_grp = Group(pic, frame, lbl_pass, arr_pass, lbl_pit, arr_pit)

        self.play(Write(title), FadeIn(sub), run_time=1.3)
        self.play(FadeIn(pic, scale=0.95), Create(frame), run_time=1.2)
        self.play(FadeIn(lbl_pass, shift=RIGHT * 0.15), GrowArrow(arr_pass), run_time=0.8)
        self.play(Wiggle(lbl_pass, scale_value=1.09, rotation_angle=0.025 * TAU), run_time=0.65)
        self.play(FadeIn(lbl_pit, shift=LEFT * 0.15), GrowArrow(arr_pit), run_time=0.8)
        self.play(Wiggle(lbl_pit, scale_value=1.10, rotation_angle=0.025 * TAU), run_time=0.7)
        self.wait_until(beats["axis_y"]["start"])

        # --- SEPARATE Y-AXIS & X-AXIS REVEALS (FADE OUT PICTURE INTO LIVE CPP PLOT) ---
        self.play(FadeOut(intro_pic_grp), Create(axes), FadeIn(y_ticks), Write(y_lbl), run_time=1.4)
        self.play(Wiggle(y_lbl, scale_value=1.18, rotation_angle=0.03 * TAU), run_time=0.6)
        self.wait_until(beats["axis_x"]["start"])

        self.play(FadeIn(x_ticks), Write(x_lbl), run_time=1.3)
        self.play(Wiggle(x_lbl, scale_value=1.14, rotation_angle=0.025 * TAU), run_time=0.6)
        self.wait_until(beats["ecorr"]["start"])

        # --- E_corr ---
        self.play(Create(ecorr_line), Write(ecorr_lbl), run_time=1.4)
        self.play(Wiggle(ecorr_lbl, scale_value=1.18, rotation_angle=0.03 * TAU), run_time=0.65)
        self.wait_until(beats["fwd_scan"]["start"])

        # --- FORWARD SCAN & E_pit ---
        self.play(Create(fwd_curve), run_time=2.8)
        self.wait_until(beats["epit"]["start"])
        self.play(FadeIn(epit_dot), Write(epit_lbl), run_time=1.1)
        self.play(Wiggle(epit_lbl, scale_value=1.20, rotation_angle=0.035 * TAU), run_time=0.7)
        self.wait_until(beats["pos_hyst"]["start"])

        # --- POSITIVE HYSTERESIS ---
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
            MathTex(r"E_{\text{rp}} < E_{\text{corr}} \;\rightarrow\; \text{PITS GROW}", font_size=24, color=GOLD_HI).shift(DOWN * 1.3),
        ).move_to(RIGHT * 3.9 + DOWN * 0.25)

        self.play(Create(pos_rev), FadeIn(card_pos, shift=LEFT * 0.3), run_time=2.6)
        self.wait_until(beats["pos_grow"]["start"])

        self.play(FadeIn(erp_pos_dot), Write(erp_pos_lbl), run_time=1.2)
        self.play(Wiggle(erp_pos_lbl, scale_value=1.16, rotation_angle=0.03 * TAU), run_time=0.7)
        self.wait_until(beats["neg_hyst"]["start"])

        # --- NEGATIVE HYSTERESIS (ALLOY 625) ---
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
            MathTex(r"E_{\text{rp}} \gg E_{\text{corr}} \;\rightarrow\; \text{SELF-HEALS}", font_size=24, color=GOLD_HI).shift(DOWN * 1.3),
        ).move_to(RIGHT * 3.9 + DOWN * 0.25)

        self.play(
            Transform(pos_rev, neg_rev),
            Transform(erp_pos_dot, erp_neg_dot),
            Transform(erp_pos_lbl, erp_neg_lbl),
            FadeTransform(card_pos, card_neg),
            run_time=3.0
        )
        self.wait_until(beats["neg_erp"]["start"])
        self.play(Wiggle(erp_pos_lbl, scale_value=1.18, rotation_angle=0.03 * TAU), run_time=0.9)
        self.wait_until(total_dur + 0.35)
