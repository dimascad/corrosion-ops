"""Manim Overhead-Projector Acetate Animation: Fontana's 8 Forms of Corrosion.
Designed specifically to look like a real late-90s / early-2000s classroom overhead
transparency projected onto a pull-down white screen (warm ivory acetate background,
bold Vis-a-Vis wet-erase royal blue / crimson / emerald / charcoal ink, corner registration
marks, and genuine mechanism-first changing geometry for all 8 Forms!)."""
import json
from pathlib import Path
from manim import *
import numpy as np

ACETATE_BG = "#FBF8EE"
INK_BLUE   = "#1E3A8A"
INK_RED    = "#B91C1C"
INK_GREEN  = "#15803D"
INK_AMBER  = "#B45309"
INK_DARK   = "#1E293B"
TIMINGS_PATH = Path("/tmp/manim_vhs/ovh_8forms_timings.json")


class FontanaEightFormsOverhead(Scene):
    def construct(self):
        self.camera.background_color = ACETATE_BG
        data = json.loads(TIMINGS_PATH.read_text())
        beats = {b["key"]: b for b in data["beats"]}
        cur_t = 0.0

        def wait_to(target_t):
            nonlocal cur_t
            dt = target_t - cur_t
            if dt > 0.04:
                self.wait(dt)
                cur_t = target_t

        def play_for(anims, dur):
            nonlocal cur_t
            self.play(*anims, run_time=dur)
            cur_t += dur

        # Persistent overhead acetate registration frame + header rule
        border = Rectangle(width=13.3, height=7.1, color=INK_DARK, stroke_width=2.2, stroke_opacity=0.35)
        reg_lbl = Text("OSU MSE 5951 · OVERHEAD ACETATE #01", font_size=15, color=INK_DARK).move_to(LEFT * 4.35 + UP * 3.22)
        rule = Line(LEFT * 6.2, RIGHT * 6.2, color=INK_BLUE, stroke_width=3).shift(UP * 2.55)
        title = Text("Fontana's 8 Forms of Corrosion", font_size=40, weight=BOLD, color=INK_BLUE).shift(UP * 2.98)

        play_for([Create(border), FadeIn(reg_lbl), Write(title), Create(rule)], 1.6)

        # Quick 2x4 icon overview during intro
        grid_labels = ["1. Uniform", "2. Galvanic", "3. Crevice", "4. Pitting",
                       "5. Intergranular", "6. Dealloying", "7. Erosion-Corr", "8. SCC"]
        badges = VGroup()
        for i, txt in enumerate(grid_labels):
            box = RoundedRectangle(width=2.85, height=1.15, corner_radius=0.14,
                                   stroke_color=INK_BLUE if i % 2 == 0 else INK_RED, stroke_width=2.8,
                                   fill_color="#EFF6FF" if i % 2 == 0 else "#FEF2F2", fill_opacity=0.85)
            lbl = Text(txt, font_size=21, weight=BOLD, color=INK_DARK).move_to(box.get_center())
            badges.add(VGroup(box, lbl))
        badges.arrange_in_grid(rows=2, cols=4, buff=0.32).shift(DOWN * 0.35)
        play_for([LaggedStart(*[FadeIn(b, scale=0.88) for b in badges], lag_ratio=0.12)], 2.4)
        wait_to(beats["intro"]["end"] - 0.5)
        play_for([FadeOut(badges)], 0.5)

        def swap_stage(form_title, sub_eq, build_fn, beat_key):
            nonlocal cur_t
            ft = Text(form_title, font_size=34, weight=BOLD, color=INK_BLUE).shift(UP * 2.02)
            eq = MarkupText(f"<b>{sub_eq}</b>", font_size=21, color=INK_RED).to_edge(DOWN, buff=0.52)
            grp = build_fn(ft, eq)
            wait_to(beats[beat_key]["end"] - 0.45)
            play_for([FadeOut(grp), FadeOut(ft), FadeOut(eq)], 0.45)

        # FORM 1: UNIFORM ATTACK (even metal recession + rising Fe2+ ions)
        def form1(ft, eq):
            slab = Rectangle(width=8.6, height=1.8, fill_color="#CBD5E1", fill_opacity=0.8, stroke_color=INK_DARK, stroke_width=3).shift(DOWN * 0.7)
            orig = DashedLine(LEFT * 4.3 + UP * 0.2, RIGHT * 4.3 + UP * 0.2, color=INK_RED, stroke_width=3)
            ions = VGroup(*[Text("Fe²⁺", font_size=20, weight=BOLD, color=INK_RED).move_to(LEFT * 3.4 + RIGHT * i * 1.13 + UP * 0.45) for i in range(7)])
            play_for([Write(ft), FadeIn(slab), Create(orig), FadeIn(eq)], 1.2)
            play_for([slab.animate.stretch_to_fit_height(1.15).shift(DOWN * 0.32), ions.animate.shift(UP * 0.85)], 2.6)
            return VGroup(slab, orig, ions)
        swap_stage("1. Uniform (General) Attack", "Even surface loss:  CR = 0.00327 · (i<sub>corr</sub> · EW) / ρ", form1, "f1")

        # FORM 2: GALVANIC (small steel anode -> huge bronze cathode electron flow!)
        def form2(ft, eq):
            an = Rectangle(width=1.4, height=1.7, fill_color="#FCA5A5", fill_opacity=0.85, stroke_color=INK_RED, stroke_width=3).move_to(LEFT * 3.2 + DOWN * 0.65)
            an_t = Text("Small Steel\nANODE", font_size=18, weight=BOLD, color=INK_RED).next_to(an, DOWN, buff=0.18)
            ca = Rectangle(width=5.4, height=1.9, fill_color="#FDE68A", fill_opacity=0.85, stroke_color=INK_AMBER, stroke_width=3).move_to(RIGHT * 1.5 + DOWN * 0.55)
            ca_t = Text("Huge Bronze CATHODE (O₂ + 2H₂O + 4e⁻ → 4OH⁻)", font_size=18, weight=BOLD, color=INK_AMBER).next_to(ca, DOWN, buff=0.18)
            arc = CurvedArrow(an.get_top() + UP * 0.1, ca.get_top() + UP * 0.1, angle=-0.55, color=INK_BLUE, stroke_width=5)
            elbl = MarkupText("<b>e⁻ flow driven by A<sub>c</sub> / A<sub>a</sub>!</b>", font_size=20, color=INK_BLUE).next_to(arc, UP, buff=0.12)
            play_for([Write(ft), FadeIn(an, an_t, ca, ca_t), FadeIn(eq)], 1.2)
            play_for([Create(arc), Write(elbl), an.animate.stretch_to_fit_width(0.85)], 2.4)
            return VGroup(an, an_t, ca, ca_t, arc, elbl)
        swap_stage("2. Galvanic (Two-Metal) Corrosion", "log I<sub>c</sub> = log i<sub>c</sub> + log A<sub>c</sub>  →  Coat cathode or insulate!", form2, "f2")

        # FORM 3: CREVICE (gasket traps stagnant acidic Cl-!)
        def form3(ft, eq):
            metal = Rectangle(width=8.6, height=1.35, fill_color="#CBD5E1", fill_opacity=0.85, stroke_color=INK_DARK, stroke_width=3).shift(DOWN * 1.05)
            gasket = Rectangle(width=4.6, height=0.85, fill_color="#64748B", fill_opacity=0.85, stroke_color=INK_DARK, stroke_width=3).shift(UP * 0.25)
            gt = Text("Tight Gasket (O₂ Depleted Under Gap)", font_size=19, weight=BOLD, color=WHITE).move_to(gasket)
            acid = Rectangle(width=4.4, height=0.32, fill_color="#EF4444", fill_opacity=0.0, stroke_width=0).shift(DOWN * 0.28)
            albl = Text("Cl⁻ + H⁺ (pH < 2!)", font_size=19, weight=BOLD, color=INK_RED).move_to(acid)
            play_for([Write(ft), FadeIn(metal, gasket, gt), FadeIn(eq)], 1.2)
            play_for([acid.animate.set_fill(opacity=0.45), Write(albl)], 2.2)
            return VGroup(metal, gasket, gt, acid, albl)
        swap_stage("3. Crevice Corrosion (Occluded Cell)", "O₂ runs out → Cl⁻ migrates in → M⁺ + H₂O → MOH + H⁺", form3, "f3")

        # FORM 4: PITTING (Cl- punches through green Cr2O3 into deep cavity)
        def form4(ft, eq):
            metal = Rectangle(width=8.6, height=1.8, fill_color="#CBD5E1", fill_opacity=0.85, stroke_color=INK_DARK, stroke_width=3).shift(DOWN * 0.85)
            filmL = Rectangle(width=3.8, height=0.25, fill_color="#86EFAC", fill_opacity=0.95, stroke_color=INK_GREEN, stroke_width=2.4).move_to(LEFT * 2.4 + UP * 0.18)
            filmR = Rectangle(width=3.8, height=0.25, fill_color="#86EFAC", fill_opacity=0.95, stroke_color=INK_GREEN, stroke_width=2.4).move_to(RIGHT * 2.4 + UP * 0.18)
            pit = Ellipse(width=0.35, height=0.25, fill_color=ACETATE_BG, fill_opacity=1.0, stroke_color=INK_RED, stroke_width=3.5).move_to(DOWN * 0.1)
            cl = MarkupText("<b>Cl⁻ breakdown &gt; E<sub>pit</sub></b>", font_size=21, color=INK_RED).shift(UP * 0.88)
            play_for([Write(ft), FadeIn(metal, filmL, filmR), FadeIn(eq)], 1.2)
            play_for([Write(cl), pit.animate.scale([4.2, 5.2, 1]).shift(DOWN * 0.65)], 2.4)
            return VGroup(metal, filmL, filmR, pit, cl)
        swap_stage("4. Pitting Corrosion", "Deep localized perforation with tiny mass loss  →  Add Mo (316L / 625)!", form4, "f4")

        # FORM 5: INTERGRANULAR (Cr23C6 carbides along polygonal grain boundaries)
        def form5(ft, eq):
            g1 = Polygon([-3.8,0.8,0],[-1.1,1.0,0],[-0.8,-0.5,0],[-3.5,-0.6,0], fill_color="#DBEAFE", fill_opacity=0.7, stroke_color=INK_DARK, stroke_width=3)
            g2 = Polygon([-1.1,1.0,0],[1.4,0.9,0],[1.1,-0.6,0],[-0.8,-0.5,0], fill_color="#E0E7FF", fill_opacity=0.7, stroke_color=INK_DARK, stroke_width=3)
            g3 = Polygon([1.4,0.9,0],[3.8,0.7,0],[3.5,-0.7,0],[1.1,-0.6,0], fill_color="#DBEAFE", fill_opacity=0.7, stroke_color=INK_DARK, stroke_width=3)
            bnd = VGroup(Line([-1.1,1.0,0],[-0.8,-0.5,0], color=INK_RED, stroke_width=8),
                         Line([1.4,0.9,0],[1.1,-0.6,0], color=INK_RED, stroke_width=8))
            dots = VGroup(*[Dot([x, y, 0], radius=0.11, color=INK_DARK) for x, y in [(-1.05,0.6),(-0.92,0.1),(-0.84,-0.3),(1.32,0.55),(1.22,0.05),(1.14,-0.35)]])
            lbl = Text("Cr₂₃C₆ carbides starve boundaries (<11% Cr)!", font_size=21, weight=BOLD, color=INK_RED).shift(DOWN * 1.15)
            play_for([Write(ft), FadeIn(g1, g2, g3), FadeIn(eq)], 1.2)
            play_for([Create(bnd), FadeIn(dots), Write(lbl)], 2.2)
            return VGroup(g1, g2, g3, bnd, dots, lbl)
        swap_stage("5. Intergranular Corrosion (IGC)", "Fix: Low-carbon 304L/316L, Ti/Nb stabilization, or Alclad 2024!", form5, "f5")

        # FORM 6: SELECTIVE LEACHING (Yellow brass -> porous red Cu sponge!)
        def form6(ft, eq):
            brass = Rectangle(width=4.0, height=2.1, fill_color="#FDE047", fill_opacity=0.8, stroke_color=INK_AMBER, stroke_width=3).shift(LEFT * 2.0 + DOWN * 0.45)
            cu = Rectangle(width=4.0, height=2.1, fill_color="#FDE047", fill_opacity=0.8, stroke_color=INK_RED, stroke_width=3).shift(RIGHT * 2.0 + DOWN * 0.45)
            pores = VGroup(*[Circle(radius=0.16, fill_color=ACETATE_BG, fill_opacity=1, stroke_color=INK_RED, stroke_width=2).move_to([0.6 + (i%4)*0.95, 0.25 - (i//4)*0.65, 0]) for i in range(12)])
            zn = VGroup(*[Text("Zn²⁺", font_size=19, weight=BOLD, color=INK_BLUE).move_to([0.8 + i*1.1, 0.85, 0]) for i in range(3)])
            play_for([Write(ft), FadeIn(brass, cu), FadeIn(eq)], 1.2)
            play_for([cu.animate.set_fill("#FCA5A5", opacity=0.85), FadeIn(pores), zn.animate.shift(UP * 0.65)], 2.4)
            return VGroup(brass, cu, pores, zn)
        swap_stage("6. Selective Leaching (Dealloying)", "Yellow Brass (Cu-30%Zn) → Zn²⁺ dissolves → Weak porous Cu sponge!", form6, "f6")

        # FORM 7: EROSION-CORROSION (fast fluid tears protective film off!)
        def form7(ft, eq):
            wall = Rectangle(width=8.6, height=1.2, fill_color="#FED7AA", fill_opacity=0.9, stroke_color=INK_AMBER, stroke_width=3).shift(DOWN * 1.15)
            film = Rectangle(width=4.6, height=0.28, fill_color="#86EFAC", fill_opacity=0.95, stroke_color=INK_GREEN, stroke_width=2.5).shift(LEFT * 0.2 + DOWN * 0.42)
            fl = VGroup(*[Arrow(LEFT * 4.2 + UP * (0.4 + i*0.42), RIGHT * 4.0 + UP * (0.4 + i*0.42), color=INK_BLUE, stroke_width=4) for i in range(3)])
            flakes = VGroup(*[Rectangle(width=0.42, height=0.14, fill_color=INK_RED, fill_opacity=0.9, stroke_width=0).move_to([1.6 + i*0.55, -0.35, 0]) for i in range(4)])
            play_for([Write(ft), FadeIn(wall, film, fl), FadeIn(eq)], 1.2)
            play_for([film.animate.stretch_to_fit_width(2.2).shift(LEFT * 1.2), flakes.animate.shift(RIGHT * 2.1 + UP * 0.85)], 2.4)
            return VGroup(wall, film, fl, flakes)
        swap_stage("7. Erosion-Corrosion", "Fluid velocity v &gt; v<sub>crit</sub> strips protective Cu₂O / inhibitor film!", form7, "f7")

        # FORM 8: SCC (tensile arrows + branching crack!)
        def form8(ft, eq):
            bar = Rectangle(width=5.4, height=1.8, fill_color="#CBD5E1", fill_opacity=0.85, stroke_color=INK_DARK, stroke_width=3).shift(DOWN * 0.55)
            aL = Arrow(LEFT * 2.8 + DOWN * 0.55, LEFT * 4.9 + DOWN * 0.55, color=INK_RED, stroke_width=6)
            aR = Arrow(RIGHT * 2.8 + DOWN * 0.55, RIGHT * 4.9 + DOWN * 0.55, color=INK_RED, stroke_width=6)
            sL = Text("σ", font_size=30, weight=BOLD, color=INK_RED).next_to(aL, UP, buff=0.1)
            sR = Text("σ", font_size=30, weight=BOLD, color=INK_RED).next_to(aR, UP, buff=0.1)
            crack = VGroup(
                VMobject(color=INK_RED, stroke_width=5).set_points_as_corners([[0,0.35,0],[-0.15,-0.25,0],[0.2,-0.8,0],[-0.05,-1.35,0]]),
                VMobject(color=INK_RED, stroke_width=4).set_points_as_corners([[-0.15,-0.25,0],[-0.75,-0.85,0]]),
                VMobject(color=INK_RED, stroke_width=4).set_points_as_corners([[0.2,-0.8,0],[0.78,-1.25,0]])
            )
            play_for([Write(ft), FadeIn(bar, aL, aR, sL, sR), FadeIn(eq)], 1.2)
            play_for([Create(crack)], 2.4)
            return VGroup(bar, aL, aR, sL, sR, crack)
        swap_stage("8. Stress Corrosion Cracking (SCC)", "Triad: Tensile Stress + Susceptible Alloy + Ion (Cl⁻/H₂S) → K<sub>I</sub> &gt; K<sub>ISCC</sub>", form8, "f8")

        # Outro
        out_txt = Text("Explore all 8 Acetate Sheets & Vis-à-Vis Pens Below!", font_size=32, weight=BOLD, color=INK_BLUE).shift(DOWN * 0.1)
        play_for([Write(out_txt)], 1.4)
        wait_to(data["total"])
