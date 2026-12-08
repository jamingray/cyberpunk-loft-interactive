"""
Milestone 2 — Cozy Cyberpunk Loft Cutaway: Hero Props, Mezzanine Living, & Tech Clutter.
Run after Milestone 1 (m1_shell.py) or inside the Milestone 1 cyberpunk_loft.blend scene.
"""
import bpy
import os


def save_m2_snapshot():
    blend_dir = os.path.dirname(os.path.abspath(__file__))
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(blend_dir, "cyberpunk_loft.blend"))


if __name__ == "__main__":
    print("Milestone 2 props are authored directly into cyberpunk_loft.blend via Blender MCP.")
    print("Collections: 07_HackerDesk, 08_MezzanineProps, 09_TechClutter")
