"""Genera las figuras del visualizador en Blender y las exporta como glTF binario (.glb).

Se ejecuta sin abrir la ventana de Blender (lo llama `npm run models`):

    blender --background --factory-startup --python scripts/blender/figuras.py -- public/models

Cada figura se crea con las herramientas de Blender (primitivas, curvas y modificadores), se
centra en el origen, se escala para que su lado más largo mida 2 unidades (de -1 a 1, como
cube.glb) y se exporta por separado. El color lo pone el visor en tiempo de ejecución, así que el
material es un Principled BSDF neutro.

cube.glb no se genera aquí: es el cubo exportado a mano por el equipo y se conserva tal cual.
"""
import math
import os
import sys

import bpy
from mathutils import Vector

SIZE = 2.0  # lado más largo de cada figura, en unidades de Blender (= metros)


def out_dir():
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    path = os.path.abspath(args[0] if args else os.path.join(os.path.dirname(__file__), "..", "..", "public", "models"))
    os.makedirs(path, exist_ok=True)
    return path


def clear_scene():
    bpy.ops.object.select_all(action="SELECT")
    bpy.ops.object.delete()
    for block in (bpy.data.meshes, bpy.data.curves, bpy.data.materials):
        for item in list(block):
            block.remove(item)


def neutral_material(name):
    mat = bpy.data.materials.new(name)
    if mat.node_tree is None:  # Blender < 5: los nodos se activan a mano
        mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (0.8, 0.8, 0.8, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.45
    return mat


def smooth_by_angle(obj, degrees=35):
    """Sombreado suave salvo en las aristas marcadas (Blender 4.1+: shade_auto_smooth)."""
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    try:
        bpy.ops.object.shade_auto_smooth(angle=math.radians(degrees))
    except (AttributeError, RuntimeError, TypeError):
        bpy.ops.object.shade_smooth()


def finish(obj, name, shading):
    """Aplica modificadores, centra, escala a SIZE y asigna el material."""
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    if obj.type != "MESH":
        bpy.ops.object.convert(target="MESH")
    for mod in list(obj.modifiers):
        bpy.ops.object.modifier_apply(modifier=mod.name)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)

    # Centrar la caja envolvente en el origen y escalar el lado más largo a SIZE
    corners = [Vector(c) for c in obj.bound_box]
    lo = Vector((min(c.x for c in corners), min(c.y for c in corners), min(c.z for c in corners)))
    hi = Vector((max(c.x for c in corners), max(c.y for c in corners), max(c.z for c in corners)))
    center = (lo + hi) / 2
    longest = max(hi - lo)
    mesh = obj.data
    for v in mesh.vertices:
        v.co = (v.co - center) * (SIZE / longest)

    if shading == "flat":
        bpy.ops.object.shade_flat()
    else:
        smooth_by_angle(obj, 180 if shading == "smooth" else shading)
        for mod in list(obj.modifiers):  # el auto smooth de Blender 4.1+ es un modificador
            bpy.ops.object.modifier_apply(modifier=mod.name)

    obj.name = name
    mesh.name = name
    mesh.materials.clear()
    mesh.materials.append(neutral_material(name))
    return obj


def torus_knot(p=2, q=3, radius=0.75, tube=0.17, samples=256):
    """Nudo tórico (p, q) como curva con perfil circular: se convierte en malla al terminar."""
    curve = bpy.data.curves.new("nudo", type="CURVE")
    curve.dimensions = "3D"
    curve.bevel_depth = tube
    curve.bevel_resolution = 6
    curve.resolution_u = 2
    spline = curve.splines.new("POLY")
    spline.points.add(samples - 1)
    for i in range(samples):
        t = 2 * math.pi * i / samples
        r = radius * (1 + 0.5 * math.cos(q * t))
        spline.points[i].co = (r * math.cos(p * t), r * math.sin(p * t), radius * 0.5 * math.sin(q * t), 1.0)
    spline.use_cyclic_u = True
    obj = bpy.data.objects.new("nudo", curve)
    bpy.context.collection.objects.link(obj)
    return obj


# Cada figura: (archivo, constructor, sombreado). El sombreado es "flat", "smooth" o un ángulo.
FIGURES = [
    ("sphere.glb", lambda: bpy.ops.mesh.primitive_uv_sphere_add(segments=64, ring_count=32), "smooth"),
    ("torus.glb", lambda: bpy.ops.mesh.primitive_torus_add(major_radius=0.85, minor_radius=0.35,
                                                           major_segments=72, minor_segments=32), "smooth"),
    ("torus-knot.glb", torus_knot, "smooth"),
    ("icosahedron.glb", lambda: bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1), "flat"),
    ("cone.glb", lambda: bpy.ops.mesh.primitive_cone_add(vertices=64, depth=2.0, radius1=1.0), 40),
    ("suzanne.glb", lambda: bpy.ops.mesh.primitive_monkey_add(), "suzanne"),
]


def build(file, make, shading):
    clear_scene()
    result = make()
    obj = result if isinstance(result, bpy.types.Object) else bpy.context.active_object
    if shading == "suzanne":
        # Suzanne es de pocos polígonos: se suaviza con subdivisión
        sub = obj.modifiers.new("subdivision", "SUBSURF")
        sub.levels = 2
        sub.render_levels = 2
        shading = "smooth"
    name = os.path.splitext(file)[0]
    obj = finish(obj, name, shading)
    path = os.path.join(OUT, file)
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        use_selection=True,
        export_apply=True,
        export_yup=True,
    )
    tris = sum(len(p.vertices) - 2 for p in obj.data.polygons)
    print(f"FIGURA {file}: {len(obj.data.vertices)} vértices, {tris} triángulos, {os.path.getsize(path)} bytes")


OUT = out_dir()
for spec in FIGURES:
    build(*spec)
print(f"LISTO: {len(FIGURES)} figuras en {OUT}")
