"""
Milestone 3 — Cozy Cyberpunk Loft Cutaway:
Lighting Polish, Cycles GPU 2K PBR + AO Atlas Baking, and Draco .glb Export.
"""
import bpy
import os


def export_draco_glb():
    repo_root = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), ".."))
    glb_dir = os.path.join(repo_root, "public", "models")
    os.makedirs(glb_dir, exist_ok=True)
    glb_path = os.path.join(glb_dir, "cyberpunk_loft.glb")
    bpy.ops.export_scene.gltf(
        filepath=glb_path,
        export_format='GLB',
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=6,
        export_image_format='WEBP',
        export_image_quality=85,
        export_cameras=True,
        export_lights=True,
        export_apply=True,
    )
    print("Exported:", glb_path)


if __name__ == "__main__":
    export_draco_glb()
