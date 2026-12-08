"""
Milestone 1 — Cozy Cyberpunk Loft Cutaway: Architectural Shell, Rain Window & Mezzanine.
Reproducible Blender 5.3+ bpy build script.
"""
import bpy
import bmesh
import math
import os
from mathutils import Vector, Matrix


def build_milestone_1():
    # 1. Reset scene
    bpy.ops.object.select_all(action='SELECT')
    bpy.ops.object.delete(use_global=False)
    for col in list(bpy.data.collections):
        bpy.data.collections.remove(col)
    for block in (bpy.data.meshes, bpy.data.materials, bpy.data.lights, bpy.data.cameras, bpy.data.images):
        for item in list(block):
            if item.users == 0:
                block.remove(item)

    scene = bpy.context.scene
    scene.unit_settings.system = 'METRIC'
    scene.unit_settings.scale_length = 1.0

    try:
        scene.render.engine = 'CYCLES'
    except TypeError:
        pass

    try:
        cprefs = bpy.context.preferences.addons['cycles'].preferences
        cprefs.refresh_devices()
        for dev_type in ('OPTIX', 'CUDA'):
            try:
                cprefs.compute_device_type = dev_type
                cprefs.refresh_devices()
                gpu_used = False
                for d in cprefs.devices:
                    if d.type == dev_type:
                        d.use = True
                        gpu_used = True
                    else:
                        d.use = False
                if gpu_used:
                    scene.cycles.device = 'GPU'
                    break
            except Exception:
                continue
        scene.cycles.use_denoising = True
        scene.cycles.use_preview_denoising = True
        scene.cycles.samples = 64
        scene.cycles.preview_samples = 24
    except Exception:
        pass

    # 2. Collections
    col_names = ["01_Architecture", "02_Window", "03_Mezzanine", "04_Animated", "05_Cameras", "06_Lighting"]
    collections = {}
    for cname in col_names:
        c = bpy.data.collections.new(cname)
        scene.collection.children.link(c)
        collections[cname] = c

    def link_obj(obj, col_name):
        for c in list(obj.users_collection):
            c.objects.unlink(obj)
        collections[col_name].objects.link(obj)

    def apply_hard_edge_finish(obj, width=0.004, segments=3):
        if obj.type != 'MESH':
            return
        for poly in obj.data.polygons:
            poly.use_smooth = True
        for m in list(obj.modifiers):
            if m.type in ('BEVEL', 'WEIGHTED_NORMAL'):
                obj.modifiers.remove(m)
        bev = obj.modifiers.new(name="Bevel", type='BEVEL')
        bev.width = width
        bev.segments = segments
        bev.limit_method = 'ANGLE'
        bev.angle_limit = math.radians(30.0)
        wn = obj.modifiers.new(name="WeightedNormal", type='WEIGHTED_NORMAL')
        wn.keep_sharp = True

    def box_uv_project(bm, scale=1.0):
        uv_layer = bm.loops.layers.uv.verify()
        for face in bm.faces:
            n = face.normal
            ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
            for loop in face.loops:
                co = loop.vert.co
                if az >= ax and az >= ay:
                    u, v = co.x * scale, co.y * scale
                elif ax >= ay and ax >= az:
                    u, v = co.y * scale, co.z * scale
                else:
                    u, v = co.x * scale, co.z * scale
                loop[uv_layer].uv = (u, v)

    def add_bm_box(bm, cx, cy, cz, sx, sy, sz, rot_matrix=None):
        ret = bmesh.ops.create_cube(bm, size=1.0)
        verts = ret["verts"]
        bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=verts)
        if rot_matrix is not None:
            bmesh.ops.rotate(bm, cent=(0, 0, 0), matrix=rot_matrix, verts=verts)
        bmesh.ops.translate(bm, vec=(cx, cy, cz), verts=verts)

    def make_box(name, loc, dim, mat, col_name, bevel=True, uv_scale=1.0):
        mesh = bpy.data.meshes.new(name + "_Mesh")
        bm = bmesh.new()
        add_bm_box(bm, 0, 0, 0, dim[0], dim[1], dim[2])
        bm.normal_update()
        box_uv_project(bm, scale=uv_scale)
        bm.to_mesh(mesh)
        bm.free()
        obj = bpy.data.objects.new(name, mesh)
        obj.location = Vector(loc)
        if mat:
            obj.data.materials.append(mat)
        link_obj(obj, col_name)
        if bevel:
            apply_hard_edge_finish(obj)
        return obj

    def new_pbr_mat(name):
        mat = bpy.data.materials.new(name=name)
        mat.use_nodes = True
        nt = mat.node_tree
        bsdf = next(n for n in nt.nodes if n.type == "BSDF_PRINCIPLED")
        out = next(n for n in nt.nodes if n.type == "OUTPUT_MATERIAL")
        return mat, nt, bsdf, out

    # 3. Materials
    mat_conc, nt, bsdf, _ = new_pbr_mat("MAT_WeatheredConcrete")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.noise_type = 'MULTIFRACTAL'
    noise.inputs["Scale"].default_value = 4.5
    noise.inputs["Detail"].default_value = 10.0
    noise.inputs["Roughness"].default_value = 0.65
    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])
    ramp_c = nt.nodes.new("ShaderNodeValToRGB")
    ramp_c.color_ramp.elements[0].position = 0.25
    ramp_c.color_ramp.elements[0].color = (0.065, 0.072, 0.082, 1.0)
    ramp_c.color_ramp.elements[1].position = 0.78
    ramp_c.color_ramp.elements[1].color = (0.145, 0.155, 0.168, 1.0)
    nt.links.new(noise.outputs["Fac"], ramp_c.inputs["Fac"])
    nt.links.new(ramp_c.outputs["Color"], bsdf.inputs["Base Color"])
    ramp_r = nt.nodes.new("ShaderNodeValToRGB")
    ramp_r.color_ramp.elements[0].position = 0.2
    ramp_r.color_ramp.elements[0].color = (0.55, 0.55, 0.55, 1.0)
    ramp_r.color_ramp.elements[1].position = 0.8
    ramp_r.color_ramp.elements[1].color = (0.85, 0.85, 0.85, 1.0)
    nt.links.new(noise.outputs["Fac"], ramp_r.inputs["Fac"])
    nt.links.new(ramp_r.outputs["Color"], bsdf.inputs["Roughness"])
    bump = nt.nodes.new("ShaderNodeBump")
    bump.inputs["Strength"].default_value = 0.18
    bump.inputs["Distance"].default_value = 0.008
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    mat_brick, nt, bsdf, _ = new_pbr_mat("MAT_DampBrick")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    nt.links.new(tc.outputs["UV"], mp.inputs["Vector"])
    brick = nt.nodes.new("ShaderNodeTexBrick")
    brick.offset = 0.5
    brick.inputs["Scale"].default_value = 4.2
    brick.inputs["Mortar Size"].default_value = 0.022
    brick.inputs["Mortar Smooth"].default_value = 0.15
    brick.inputs["Color1"].default_value = (0.14, 0.048, 0.036, 1.0)
    brick.inputs["Color2"].default_value = (0.065, 0.032, 0.028, 1.0)
    brick.inputs["Mortar"].default_value = (0.045, 0.045, 0.048, 1.0)
    nt.links.new(mp.outputs["Vector"], brick.inputs["Vector"])
    nt.links.new(brick.outputs["Color"], bsdf.inputs["Base Color"])
    damp_noise = nt.nodes.new("ShaderNodeTexNoise")
    damp_noise.noise_type = 'FBM'
    damp_noise.inputs["Scale"].default_value = 1.6
    damp_noise.inputs["Detail"].default_value = 6.0
    nt.links.new(tc.outputs["Object"], damp_noise.inputs["Vector"])
    ramp_br = nt.nodes.new("ShaderNodeValToRGB")
    ramp_br.color_ramp.elements[0].position = 0.35
    ramp_br.color_ramp.elements[0].color = (0.24, 0.24, 0.24, 1.0)
    ramp_br.color_ramp.elements[1].position = 0.72
    ramp_br.color_ramp.elements[1].color = (0.86, 0.86, 0.86, 1.0)
    nt.links.new(damp_noise.outputs["Fac"], ramp_br.inputs["Fac"])
    nt.links.new(ramp_br.outputs["Color"], bsdf.inputs["Roughness"])
    bump_b = nt.nodes.new("ShaderNodeBump")
    bump_b.inputs["Strength"].default_value = 0.45
    bump_b.inputs["Distance"].default_value = 0.012
    nt.links.new(brick.outputs["Fac"], bump_b.inputs["Height"])
    nt.links.new(bump_b.outputs["Normal"], bsdf.inputs["Normal"])

    mat_steel, nt, bsdf, _ = new_pbr_mat("MAT_DarkSteel")
    bsdf.inputs["Metallic"].default_value = 0.92
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (8.0, 1.2, 8.0)
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    sn = nt.nodes.new("ShaderNodeTexNoise")
    sn.inputs["Scale"].default_value = 12.0
    sn.inputs["Detail"].default_value = 8.0
    nt.links.new(mp.outputs["Vector"], sn.inputs["Vector"])
    rc_s = nt.nodes.new("ShaderNodeValToRGB")
    rc_s.color_ramp.elements[0].color = (0.045, 0.052, 0.062, 1.0)
    rc_s.color_ramp.elements[1].color = (0.095, 0.105, 0.120, 1.0)
    nt.links.new(sn.outputs["Fac"], rc_s.inputs["Fac"])
    nt.links.new(rc_s.outputs["Color"], bsdf.inputs["Base Color"])
    rr_s = nt.nodes.new("ShaderNodeValToRGB")
    rr_s.color_ramp.elements[0].color = (0.26, 0.26, 0.26, 1.0)
    rr_s.color_ramp.elements[1].color = (0.48, 0.48, 0.48, 1.0)
    nt.links.new(sn.outputs["Fac"], rr_s.inputs["Fac"])
    nt.links.new(rr_s.outputs["Color"], bsdf.inputs["Roughness"])

    mat_walnut, nt, bsdf, _ = new_pbr_mat("MAT_DarkWalnut")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.inputs["Scale"].default_value = (1.0, 12.0, 12.0)
    nt.links.new(tc.outputs["Object"], mp.inputs["Vector"])
    wn_tex = nt.nodes.new("ShaderNodeTexNoise")
    wn_tex.noise_type = 'FBM'
    wn_tex.inputs["Scale"].default_value = 5.5
    wn_tex.inputs["Detail"].default_value = 10.0
    wn_tex.inputs["Distortion"].default_value = 1.4
    nt.links.new(mp.outputs["Vector"], wn_tex.inputs["Vector"])
    rc_w = nt.nodes.new("ShaderNodeValToRGB")
    rc_w.color_ramp.elements[0].position = 0.25
    rc_w.color_ramp.elements[0].color = (0.048, 0.025, 0.014, 1.0)
    rc_w.color_ramp.elements[1].position = 0.78
    rc_w.color_ramp.elements[1].color = (0.145, 0.075, 0.038, 1.0)
    nt.links.new(wn_tex.outputs["Fac"], rc_w.inputs["Fac"])
    nt.links.new(rc_w.outputs["Color"], bsdf.inputs["Base Color"])
    rr_w = nt.nodes.new("ShaderNodeValToRGB")
    rr_w.color_ramp.elements[0].color = (0.32, 0.32, 0.32, 1.0)
    rr_w.color_ramp.elements[1].color = (0.52, 0.52, 0.52, 1.0)
    nt.links.new(wn_tex.outputs["Fac"], rr_w.inputs["Fac"])
    nt.links.new(rr_w.outputs["Color"], bsdf.inputs["Roughness"])
    bump_w = nt.nodes.new("ShaderNodeBump")
    bump_w.inputs["Strength"].default_value = 0.12
    bump_w.inputs["Distance"].default_value = 0.004
    nt.links.new(wn_tex.outputs["Fac"], bump_w.inputs["Height"])
    nt.links.new(bump_w.outputs["Normal"], bsdf.inputs["Normal"])

    mat_cap, nt, bsdf, _ = new_pbr_mat("MAT_CutawayCap")
    bsdf.inputs["Base Color"].default_value = (0.018, 0.020, 0.026, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.88
    if "Specular IOR Level" in bsdf.inputs:
        bsdf.inputs["Specular IOR Level"].default_value = 0.15

    mat_copper, nt, bsdf, _ = new_pbr_mat("MAT_CopperConduit")
    bsdf.inputs["Base Color"].default_value = (0.48, 0.22, 0.11, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.90
    bsdf.inputs["Roughness"].default_value = 0.34

    mat_glass, nt, bsdf, _ = new_pbr_mat("MAT_RainWindowGlass")
    bsdf.inputs["Base Color"].default_value = (0.82, 0.92, 0.98, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.08
    bsdf.inputs["IOR"].default_value = 1.45
    if "Transmission Weight" in bsdf.inputs:
        bsdf.inputs["Transmission Weight"].default_value = 0.92

    # 4. Architectural Shell
    make_box("ARCH_FloorSlab", (-0.10, 0.10, -0.13), (5.56, 4.96, 0.26), mat_cap, "01_Architecture")
    tile_w, tile_d, gap = 5.20 / 4.0, 4.60 / 4.0, 0.005
    for ix in range(4):
        for iy in range(4):
            cx = -2.60 + (ix + 0.5) * tile_w
            cy = -2.30 + (iy + 0.5) * tile_d
            make_box(f"ARCH_FloorTile_{ix}_{iy}", (cx, cy, -0.004), (tile_w - gap, tile_d - gap, 0.008), mat_conc, "01_Architecture")

    make_box("ARCH_BackWall_Brick", (0.0, 2.42, 2.10), (5.20, 0.24, 4.20), mat_brick, "01_Architecture")
    make_box("ARCH_BackWall_Cap", (-0.10, 2.57, 2.10), (5.56, 0.06, 4.46), mat_cap, "01_Architecture")
    make_box("ARCH_BackWall_CutCap", (2.64, 2.44, 2.10), (0.08, 0.32, 4.46), mat_cap, "01_Architecture")

    for idx, px in enumerate((-2.46, 0.25, 2.46)):
        make_box(f"ARCH_Pilaster_{idx+1:02d}", (px, 2.22, 2.10), (0.28, 0.18, 4.20), mat_conc, "01_Architecture")

    make_box("ARCH_Baseboard_Back", (0.0, 2.285, 0.055), (5.16, 0.03, 0.11), mat_steel, "01_Architecture")
    make_box("ARCH_Baseboard_Left", (-2.585, 0.0, 0.055), (0.03, 4.56, 0.11), mat_steel, "01_Architecture")
    make_box("ARCH_CeilingBack", (-0.10, 1.575, 4.28), (5.56, 2.05, 0.16), mat_cap, "01_Architecture")
    make_box("ARCH_CeilingLeft", (-2.115, -0.915, 4.28), (1.53, 2.93, 0.16), mat_cap, "01_Architecture")

    def make_ibeam(name, cx, cy, cz, length, height, flange_w, flange_t, web_t, axis, mat, col_name):
        mesh = bpy.data.meshes.new(name + "_Mesh")
        bm = bmesh.new()
        parts = [
            (0, 0, -height / 2 + flange_t / 2, length, flange_w, flange_t),
            (0, 0, 0, length, web_t, height - 2 * flange_t),
            (0, 0, height / 2 - flange_t / 2, length, flange_w, flange_t),
        ]
        for px, py, pz, sx, sy, sz in parts:
            if axis == 'X':
                add_bm_box(bm, px, py, pz, sx, sy, sz)
            else:
                add_bm_box(bm, py, px, pz, sy, sx, sz)
        bm.normal_update()
        box_uv_project(bm, scale=1.0)
        bm.to_mesh(mesh)
        bm.free()
        obj = bpy.data.objects.new(name, mesh)
        obj.location = Vector((cx, cy, cz))
        obj.data.materials.append(mat)
        link_obj(obj, col_name)
        apply_hard_edge_finish(obj)
        return obj

    for idx, iy in enumerate((1.85, 0.20, -1.45)):
        make_ibeam(f"ARCH_IBeam_{idx+1:02d}", 0.0, iy, 4.08, 5.24, 0.24, 0.15, 0.022, 0.018, 'X', mat_steel, "01_Architecture")

    def make_pipe(name, p1, p2, radius, mat, col_name):
        v1, v2 = Vector(p1), Vector(p2)
        vec = v2 - v1
        mesh = bpy.data.meshes.new(name + "_Mesh")
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=16, radius1=radius, radius2=radius, depth=vec.length)
        bm.normal_update()
        box_uv_project(bm, scale=2.0)
        bm.to_mesh(mesh)
        bm.free()
        obj = bpy.data.objects.new(name, mesh)
        obj.location = (v1 + v2) * 0.5
        obj.rotation_mode = 'QUATERNION'
        obj.rotation_quaternion = vec.normalized().to_track_quat('Z', 'Y')
        obj.data.materials.append(mat)
        link_obj(obj, col_name)
        apply_hard_edge_finish(obj)
        return obj

    make_pipe("ARCH_Conduit_Upper1", (-2.48, 2.26, 3.35), (2.48, 2.26, 3.35), 0.022, mat_copper, "01_Architecture")
    make_pipe("ARCH_Conduit_Upper2", (-2.48, 2.26, 3.44), (2.48, 2.26, 3.44), 0.018, mat_steel, "01_Architecture")
    make_pipe("ARCH_Conduit_Vert1", (-2.28, 2.26, 0.12), (-2.28, 2.26, 3.35), 0.022, mat_copper, "01_Architecture")
    make_pipe("ARCH_Conduit_Vert2", (0.10, 2.26, 0.12), (0.10, 2.26, 3.44), 0.018, mat_steel, "01_Architecture")
    for cx in (-1.8, -0.6, 0.8, 1.9):
        make_box(f"ARCH_ConduitClamp_{cx:.1f}", (cx, 2.27, 3.395), (0.04, 0.05, 0.15), mat_steel, "01_Architecture")
    make_box("ARCH_VentHousing", (-1.65, 2.22, 3.68), (0.76, 0.16, 0.34), mat_steel, "01_Architecture")
    for lz in range(4):
        make_box(f"ARCH_VentLouver_{lz}", (-1.65, 2.135, 3.58 + lz * 0.065), (0.66, 0.02, 0.028), mat_cap, "01_Architecture")

    # 5. Industrial Floor-to-Ceiling Rain Window
    make_box("ARCH_LeftPier_Front", (-2.74, -2.11, 2.10), (0.28, 0.38, 4.20), mat_brick, "02_Window")
    make_box("ARCH_LeftPier_Back", (-2.74, 2.11, 2.10), (0.28, 0.38, 4.20), mat_brick, "02_Window")
    make_box("ARCH_WindowKneeWall", (-2.74, 0.0, 0.19), (0.28, 3.84, 0.38), mat_conc, "02_Window")
    make_box("ARCH_WindowHeader", (-2.74, 0.0, 4.02), (0.28, 3.84, 0.36), mat_conc, "02_Window")
    make_box("ARCH_LeftWall_CutCap", (-2.74, -2.34, 2.18), (0.28, 0.08, 4.36), mat_cap, "02_Window")
    make_box("ARCH_WindowSill", (-2.68, 0.0, 0.385), (0.36, 3.88, 0.05), mat_steel, "02_Window")
    make_box("ARCH_WindowDripLip", (-2.51, 0.0, 0.365), (0.025, 3.86, 0.02), mat_steel, "02_Window")

    mull_mesh = bpy.data.meshes.new("ARCH_WindowFrame_Mesh")
    bm = bmesh.new()
    add_bm_box(bm, -2.72, -1.89, 2.125, 0.09, 0.06, 3.43)
    add_bm_box(bm, -2.72,  1.89, 2.125, 0.09, 0.06, 3.43)
    add_bm_box(bm, -2.72,  0.00, 0.435, 0.09, 3.84, 0.05)
    add_bm_box(bm, -2.72,  0.00, 3.815, 0.09, 3.84, 0.05)
    for my in (-0.96, 0.00, 0.96):
        add_bm_box(bm, -2.72, my, 2.125, 0.09, 0.055, 3.40)
    for mz in (1.10, 1.80, 2.50, 3.20):
        add_bm_box(bm, -2.72, 0.00, mz, 0.075, 3.80, 0.045)
    bm.normal_update()
    box_uv_project(bm, scale=1.0)
    bm.to_mesh(mull_mesh)
    bm.free()
    mull_obj = bpy.data.objects.new("ARCH_WindowFrame", mull_mesh)
    mull_obj.data.materials.append(mat_steel)
    link_obj(mull_obj, "02_Window")
    apply_hard_edge_finish(mull_obj)

    rad_mesh = bpy.data.meshes.new("ARCH_Radiator_Mesh")
    bm_r = bmesh.new()
    for i in range(12):
        fy = -0.50 + i * (1.00 / 11.0)
        add_bm_box(bm_r, -2.46, fy, 0.20, 0.13, 0.032, 0.26)
    add_bm_box(bm_r, -2.46, 0.0, 0.295, 0.05, 1.08, 0.04)
    add_bm_box(bm_r, -2.46, 0.0, 0.105, 0.05, 1.08, 0.04)
    add_bm_box(bm_r, -2.46, -0.46, 0.035, 0.11, 0.04, 0.07)
    add_bm_box(bm_r, -2.46,  0.46, 0.035, 0.11, 0.04, 0.07)
    bm_r.normal_update()
    box_uv_project(bm_r, scale=2.0)
    bm_r.to_mesh(rad_mesh)
    bm_r.free()
    rad_obj = bpy.data.objects.new("ARCH_Radiator", rad_mesh)
    rad_obj.data.materials.append(mat_steel)
    link_obj(rad_obj, "02_Window")
    apply_hard_edge_finish(rad_obj)
    make_box("ARCH_RadiatorValve", (-2.46, -0.58, 0.105), (0.04, 0.09, 0.04), mat_copper, "02_Window")

    glass_mesh = bpy.data.meshes.new("GLASS_RainWindow_Mesh")
    bm_g = bmesh.new()
    v0 = bm_g.verts.new((-2.72, -1.90, 0.42))
    v1 = bm_g.verts.new((-2.72,  1.90, 0.42))
    v2 = bm_g.verts.new((-2.72,  1.90, 3.82))
    v3 = bm_g.verts.new((-2.72, -1.90, 3.82))
    face = bm_g.faces.new((v0, v1, v2, v3))
    uv_layer = bm_g.loops.layers.uv.verify()
    for loop, uv in zip(face.loops, [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]):
        loop[uv_layer].uv = uv
    bm_g.normal_update()
    bm_g.to_mesh(glass_mesh)
    bm_g.free()
    glass_obj = bpy.data.objects.new("GLASS_RainWindow", glass_mesh)
    glass_obj.data.materials.append(mat_glass)
    link_obj(glass_obj, "02_Window")

    # 6. Mezzanine Loft, Railing, Stairs & Ceiling Fan
    frame_mesh = bpy.data.meshes.new("ARCH_Mezz_Frame_Mesh")
    bm_f = bmesh.new()
    for dz, w, h in [(-0.07, 0.12, 0.02), (0.0, 0.018, 0.12), (0.07, 0.12, 0.02)]:
        add_bm_box(bm_f, 1.15, 0.25, 2.12 + dz, 2.80, w, h)
    add_bm_box(bm_f, 1.15, 2.23, 2.12, 2.80, 0.09, 0.16)
    add_bm_box(bm_f, -0.20, 1.24, 2.12, 0.09, 2.08, 0.16)
    add_bm_box(bm_f,  2.50, 1.24, 2.12, 0.09, 2.08, 0.16)
    for jx in (0.35, 0.90, 1.45, 2.00):
        add_bm_box(bm_f, jx, 1.24, 2.12, 0.05, 1.90, 0.13)
    bm_f.normal_update()
    box_uv_project(bm_f, scale=1.0)
    bm_f.to_mesh(frame_mesh)
    bm_f.free()
    frame_obj = bpy.data.objects.new("ARCH_Mezz_Frame", frame_mesh)
    frame_obj.data.materials.append(mat_steel)
    link_obj(frame_obj, "03_Mezzanine")
    apply_hard_edge_finish(frame_obj)

    col_mesh = bpy.data.meshes.new("ARCH_Mezz_Column_Mesh")
    bm_c = bmesh.new()
    add_bm_box(bm_c, -0.18, 0.27 - 0.055, 1.03, 0.12, 0.018, 2.01)
    add_bm_box(bm_c, -0.18, 0.27 + 0.055, 1.03, 0.12, 0.018, 2.01)
    add_bm_box(bm_c, -0.18, 0.27,         1.03, 0.018, 0.10, 2.01)
    add_bm_box(bm_c, -0.18, 0.27, 0.0125, 0.22, 0.22, 0.025)
    for bx in (-0.255, -0.105):
        for by in (0.195, 0.345):
            add_bm_box(bm_c, bx, by, 0.032, 0.02, 0.02, 0.015)
    bm_c.normal_update()
    box_uv_project(bm_c, scale=1.0)
    bm_c.to_mesh(col_mesh)
    bm_c.free()
    col_obj = bpy.data.objects.new("ARCH_Mezz_Column", col_mesh)
    col_obj.data.materials.append(mat_steel)
    link_obj(col_obj, "03_Mezzanine")
    apply_hard_edge_finish(col_obj)

    make_box("ARCH_Mezz_LightChannel", (1.20, 0.38, 2.025), (2.40, 0.05, 0.03), mat_steel, "03_Mezzanine")

    num_planks, plank_span_y = 16, 2.08
    plank_pitch = plank_span_y / num_planks
    for i in range(num_planks):
        py = 0.20 + (i + 0.5) * plank_pitch
        z_jitter = ((i % 3) - 1) * 0.0008
        make_box(f"ARCH_Mezz_Plank_{i+1:02d}", (1.15, py, 2.229 + z_jitter), (2.78, plank_pitch - 0.004, 0.042), mat_walnut, "03_Mezzanine", uv_scale=0.8)

    rail_mesh = bpy.data.meshes.new("ARCH_Mezz_Railing_Mesh")
    bm_rl = bmesh.new()
    for rx in (0.56, 1.05, 1.54, 2.03, 2.50):
        add_bm_box(bm_rl, rx, 0.24, 2.69, 0.035, 0.035, 0.88)
    for rz in (2.44, 2.62, 2.80, 2.98):
        add_bm_box(bm_rl, 1.53, 0.24, rz, 1.98, 0.018, 0.018)
    add_bm_box(bm_rl, 1.53, 0.24, 2.30, 1.98, 0.016, 0.10)
    bm_rl.normal_update()
    box_uv_project(bm_rl, scale=1.0)
    bm_rl.to_mesh(rail_mesh)
    bm_rl.free()
    rail_obj = bpy.data.objects.new("ARCH_Mezz_Railing", rail_mesh)
    rail_obj.data.materials.append(mat_steel)
    link_obj(rail_obj, "03_Mezzanine")
    apply_hard_edge_finish(rail_obj)
    make_box("ARCH_Mezz_Handrail", (1.53, 0.24, 3.15), (2.02, 0.06, 0.04), mat_walnut, "03_Mezzanine")

    stair_dy, stair_dz = 1.70, 2.25
    stair_len = math.hypot(stair_dy, stair_dz)
    rot_x = Matrix.Rotation(math.atan2(stair_dz, stair_dy), 3, 'X')
    str_mesh = bpy.data.meshes.new("ARCH_Mezz_StairStringers_Mesh")
    bm_st = bmesh.new()
    mid_y, mid_z = -0.65, 1.045
    for sx in (-0.04, 0.52):
        add_bm_box(bm_st, sx, mid_y, mid_z, 0.036, stair_len, 0.14, rot_matrix=rot_x)
    add_bm_box(bm_st, 0.52, mid_y, mid_z + 0.88, 0.028, stair_len + 0.12, 0.028, rot_matrix=rot_x)
    for frac in (0.08, 0.50, 0.92):
        add_bm_box(bm_st, 0.52, -1.50 + frac * stair_dy, frac * stair_dz + 0.36, 0.026, 0.026, 0.88)
    bm_st.normal_update()
    box_uv_project(bm_st, scale=1.0)
    bm_st.to_mesh(str_mesh)
    bm_st.free()
    str_obj = bpy.data.objects.new("ARCH_Mezz_Stairs", str_mesh)
    str_obj.data.materials.append(mat_steel)
    link_obj(str_obj, "03_Mezzanine")
    apply_hard_edge_finish(str_obj)

    for t in range(9):
        frac = (t + 0.5) / 9
        make_box(f"ARCH_StairTread_{t+1:02d}", (0.24, -1.50 + frac * stair_dy, frac * stair_dz), (0.54, 0.22, 0.042), mat_walnut, "03_Mezzanine")

    mount_mesh = bpy.data.meshes.new("ARCH_FanMount_Mesh")
    bm_m = bmesh.new()
    bmesh.ops.create_cone(bm_m, cap_ends=True, cap_tris=False, segments=24, radius1=0.085, radius2=0.06, depth=0.05)
    bmesh.ops.translate(bm_m, vec=(0, 0, 3.935), verts=bm_m.verts)
    ret = bmesh.ops.create_cone(bm_m, cap_ends=True, cap_tris=False, segments=16, radius1=0.016, radius2=0.016, depth=0.27)
    bmesh.ops.translate(bm_m, vec=(0, 0, 3.79), verts=ret["verts"])
    bm_m.normal_update()
    box_uv_project(bm_m, scale=2.0)
    bm_m.to_mesh(mount_mesh)
    bm_m.free()
    mount_obj = bpy.data.objects.new("ARCH_FanMount", mount_mesh)
    mount_obj.location = Vector((-1.05, 0.20, 0.0))
    mount_obj.data.materials.append(mat_steel)
    link_obj(mount_obj, "04_Animated")
    apply_hard_edge_finish(mount_obj)

    fan_mesh = bpy.data.meshes.new("ANIM_CeilingFan_Mesh")
    bm_fan = bmesh.new()
    bmesh.ops.create_cone(bm_fan, cap_ends=True, cap_tris=False, segments=28, radius1=0.115, radius2=0.115, depth=0.08)
    ret_cap = bmesh.ops.create_cone(bm_fan, cap_ends=True, cap_tris=False, segments=24, radius1=0.055, radius2=0.04, depth=0.025)
    bmesh.ops.translate(bm_fan, vec=(0, 0, -0.052), verts=ret_cap["verts"])
    pitch_mat = Matrix.Rotation(math.radians(12.0), 3, 'X')
    for b in range(4):
        yaw_mat = Matrix.Rotation(b * (math.pi / 2.0), 3, 'Z')
        ret_arm = bmesh.ops.create_cube(bm_fan, size=1.0)
        bmesh.ops.scale(bm_fan, vec=(0.11, 0.032, 0.012), verts=ret_arm["verts"])
        bmesh.ops.translate(bm_fan, vec=(0.145, 0, 0.0), verts=ret_arm["verts"])
        bmesh.ops.rotate(bm_fan, cent=(0, 0, 0), matrix=yaw_mat, verts=ret_arm["verts"])
        ret_bl = bmesh.ops.create_cube(bm_fan, size=1.0)
        bmesh.ops.scale(bm_fan, vec=(0.46, 0.135, 0.010), verts=ret_bl["verts"])
        bmesh.ops.rotate(bm_fan, cent=(0, 0, 0), matrix=pitch_mat, verts=ret_bl["verts"])
        bmesh.ops.translate(bm_fan, vec=(0.39, 0, 0.0), verts=ret_bl["verts"])
        bmesh.ops.rotate(bm_fan, cent=(0, 0, 0), matrix=yaw_mat, verts=ret_bl["verts"])
    bm_fan.normal_update()
    box_uv_project(bm_fan, scale=2.0)
    bm_fan.to_mesh(fan_mesh)
    bm_fan.free()
    fan_obj = bpy.data.objects.new("ANIM_CeilingFan", fan_mesh)
    fan_obj.location = Vector((-1.05, 0.20, 3.64))
    fan_obj.data.materials.append(mat_steel)
    link_obj(fan_obj, "04_Animated")
    apply_hard_edge_finish(fan_obj)

    # 7. Cameras & Lighting
    def make_camera(name, pos, target, lens_mm=35.0):
        cam_data = bpy.data.cameras.new(name=name + "_Data")
        cam_data.lens = lens_mm
        cam_data.clip_start = 0.05
        cam_data.clip_end = 100.0
        cam_obj = bpy.data.objects.new(name, cam_data)
        cam_obj.location = Vector(pos)
        cam_obj.rotation_mode = 'QUATERNION'
        cam_obj.rotation_quaternion = (Vector(target) - Vector(pos)).normalized().to_track_quat('-Z', 'Y')
        link_obj(cam_obj, "05_Cameras")
        return cam_obj

    scene.camera = make_camera("CAM_Overview", (5.30, -5.00, 4.10), (-0.15, 0.25, 1.55), 33.0)
    make_camera("CAM_Desk", (-0.35, -1.35, 1.48), (-2.05, 0.45, 0.95), 32.0)
    make_camera("CAM_Bed", (-0.55, -0.75, 3.20), (1.35, 1.35, 2.55), 34.0)
    make_camera("CAM_Window", (0.55, -0.35, 1.65), (-2.65, 0.15, 1.85), 30.0)
    make_camera("CAM_Synth", (0.15, -1.15, 1.30), (1.45, 1.55, 0.98), 34.0)

    def make_area_light(name, pos, target, color, energy, size_x, size_y):
        ldata = bpy.data.lights.new(name=name + "_Data", type='AREA')
        ldata.shape = 'RECTANGLE'
        ldata.size = size_x
        ldata.size_y = size_y
        ldata.color = color
        ldata.energy = energy
        lobj = bpy.data.objects.new(name, ldata)
        lobj.location = Vector(pos)
        lobj.rotation_mode = 'QUATERNION'
        lobj.rotation_quaternion = (Vector(target) - Vector(pos)).normalized().to_track_quat('-Z', 'Y')
        link_obj(lobj, "06_Lighting")
        return lobj

    make_area_light("LIGHT_WindowCyan", (-4.20, -0.40, 2.40), (-0.40, 0.00, 1.20), (0.31, 0.72, 1.00), 340.0, 2.4, 2.6)
    make_area_light("LIGHT_WindowMagenta", (-4.20, 1.30, 1.60), (-0.60, 0.40, 1.00), (1.00, 0.23, 0.60), 150.0, 1.8, 2.0)
    make_area_light("LIGHT_UnderMezzWarm", (1.20, 1.20, 1.98), (1.20, 1.20, 0.20), (1.00, 0.62, 0.29), 55.0, 1.6, 0.8)
    make_area_light("LIGHT_LoftBedWarm", (1.40, 1.50, 3.65), (1.40, 1.35, 2.25), (1.00, 0.66, 0.36), 45.0, 1.2, 1.0)
    make_area_light("LIGHT_CutawayFill", (4.20, -3.60, 3.60), (0.00, 0.40, 1.40), (0.55, 0.68, 0.90), 45.0, 3.0, 2.5)

    for lname in ("LIGHT_WindowCyan", "LIGHT_WindowMagenta", "LIGHT_CutawayFill"):
        lobj = bpy.data.objects.get(lname)
        if lobj:
            lobj.visible_camera = False
            lobj.visible_transmission = False

    world = bpy.data.worlds.get("World") or bpy.data.worlds.new("World")
    scene.world = world
    world.use_nodes = True
    bg = next(n for n in world.node_tree.nodes if n.type == "BACKGROUND")
    bg.inputs["Color"].default_value = (0.015, 0.024, 0.052, 1.0)
    bg.inputs["Strength"].default_value = 0.25

    blend_dir = os.path.dirname(os.path.abspath(__file__))
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(blend_dir, "cyberpunk_loft.blend"))


if __name__ == "__main__":
    build_milestone_1()
