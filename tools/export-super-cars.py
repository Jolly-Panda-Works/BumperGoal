"""Export the supplied Super Cars Pack with Blender 3.0 or later.

Run: blender -b --python-exit-code 1 --python tools/export-super-cars.py
"""

import re
from pathlib import Path

import bpy
from mathutils import Matrix, Vector


ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / 'art-source' / 'super-cars'
OUTPUT = ROOT / 'apps' / 'web' / 'public' / 'assets' / 'cars'
CAR_LENGTH = 1.42


def export_car(number):
    source_name = f'SVehicle{number:02}'
    asset_name = f'super-car-{number:02}'
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=str(SOURCE / f'{source_name}.fbx'))
    bpy.context.view_layer.update()
    meshes = [obj for obj in bpy.context.scene.objects if obj.type == 'MESH']
    transforms = {obj: obj.matrix_world.copy() for obj in meshes}
    for obj in meshes:
        obj.animation_data_clear()
        obj.parent = None
        obj.data = obj.data.copy()
        transform = transforms[obj]
        obj.data.transform(transform)
        if transform.to_3x3().determinant() < 0:
            obj.data.flip_normals()
        obj.matrix_world = Matrix.Identity(4)

    vertices = [vertex for obj in meshes for vertex in obj.data.vertices]
    low = Vector(tuple(min(vertex.co[axis] for vertex in vertices) for axis in range(3)))
    high = Vector(tuple(max(vertex.co[axis] for vertex in vertices) for axis in range(3)))
    center = Vector(((low.x + high.x) / 2, (low.y + high.y) / 2, low.z))
    scale = CAR_LENGTH / (high.y - low.y)

    material = bpy.data.materials.new(name=f'{asset_name}-paint')
    material.use_nodes = True
    shader = material.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Roughness'].default_value = 0.62
    texture = material.node_tree.nodes.new('ShaderNodeTexImage')
    texture.image = bpy.data.images.load(str(SOURCE / f'{source_name}.png'))
    texture.image.pack()
    material.node_tree.links.new(texture.outputs['Color'], shader.inputs['Base Color'])

    bpy.ops.object.select_all(action='DESELECT')
    wheels = set()
    for obj in meshes:
        wheel = re.search(r'_Wheel_(FL|FR|BL|BR)$', obj.name)
        if wheel:
            position = wheel[1].lower()
            obj.name = f'wheel_{position}'
            wheels.add(position)
        for vertex in obj.data.vertices:
            vertex.co = (vertex.co - center) * scale
        obj.data.materials.clear()
        obj.data.materials.append(material)
        obj.select_set(True)
    if len(wheels) != 4:
        raise ValueError(f'{source_name}: expected four road wheels, found {wheels}')

    bpy.ops.export_scene.gltf(
        filepath=str(OUTPUT / f'{asset_name}.glb'),
        export_format='GLB', use_selection=True, export_animations=False, export_yup=True,
    )
    render_car(asset_name, (high.z - low.z) * scale)


def render_car(asset_name, height):
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 12
    scene.cycles.use_denoising = True
    scene.world = bpy.data.worlds.new('Studio')
    scene.world.use_nodes = True
    scene.world.node_tree.nodes.get('Background').inputs[0].default_value = (0.55, 0.62, 0.75, 1)
    scene.render.resolution_x = 384
    scene.render.resolution_y = 384
    scene.render.resolution_percentage = 100
    scene.render.film_transparent = True
    scene.render.image_settings.file_format = 'WEBP'
    scene.render.image_settings.quality = 100
    scene.render.image_settings.color_mode = 'RGBA'
    scene.view_settings.view_transform = 'Standard'
    target = Vector((0, 0, height / 2))
    for location, power, size in [((-3, -4, 5), 500, 4), ((3, 2, 4), 390, 4)]:
        bpy.ops.object.light_add(type='AREA', location=location)
        light = bpy.context.object
        light.data.energy = power
        light.data.size = size
        light.rotation_euler = (target - light.location).to_track_quat('-Z', 'Y').to_euler()
    bpy.ops.object.camera_add(location=(-2.8, -4, 1.9))
    camera = bpy.context.object
    camera.data.type = 'ORTHO'
    camera.data.ortho_scale = 1.73
    camera.rotation_euler = (target - camera.location).to_track_quat('-Z', 'Y').to_euler()
    scene.camera = camera
    scene.render.filepath = str(OUTPUT / f'{asset_name}-preview.webp')
    bpy.ops.render.render(write_still=True)
    camera.location = (0, 0, 4)
    camera.rotation_euler = (0, 0, 3.14159265)
    scene.render.filepath = str(OUTPUT / f'{asset_name}.webp')
    bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    for number in range(1, 16):
        export_car(number)
