# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# Copyright (c) 2026 zaron339-cell
"""Export the Dita controller pose from the layered original."""
import argparse
import hashlib
import json
from pathlib import Path

from psd_environment import ART_DIR, ROOT
from PIL import Image
from psd_tools import PSDImage

parser = argparse.ArgumentParser()
parser.add_argument('source', type=Path, nargs='?', default=ART_DIR / '插画 20261130.psd')
parser.add_argument('--pressed-source', type=Path, help='PSD supplying only the pressed-arm layers')
parser.add_argument('--tense-source', type=Path, help='PSD supplying the tense expression')
parser.add_argument('--relaxed-source', type=Path, help='PSD supplying the relaxed pose')
args = parser.parse_args()
source = args.source
psd = PSDImage.open(source)
base_layers = list(psd.descendants())
pressed_layers = None
if args.pressed_source:
    pressed_psd = PSDImage.open(args.pressed_source)
    pressed_layers = list(pressed_psd.descendants())
    if pressed_psd.size != psd.size or len(pressed_layers) != len(base_layers):
        raise ValueError('Pressed-pose PSD layout does not match the original')
out = ROOT / 'src/assets/dita-gamepad'
out.mkdir(exist_ok=True)
manifest_path = out / 'layers.json'
previous_manifest = json.loads(manifest_path.read_text(encoding='utf-8')) if manifest_path.is_file() else {}

roles = {
    'base': {2, 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 32, 33, 34, 42},
    'high': {14, 17, 18, 24, 25, 26},
    'low': {15, 20, 21, 28, 29, 30},
    'feather': {35, 36},
    'headset': {37, 39},
    'light': {38},
    'tuft': {40, 41},
    'open': {31, 44},
    'closed': {43},
    'gaze': {45, 46},
    'pupil': {47},
}
roles_by_index = {index: role for role, indices in roles.items() for index in indices}
def export_layer(layer, index, role, prefix='', clip=None):
    image = layer.topil().convert('RGBA')
    origin_x, origin_y = layer.offset
    if clip is not None:
        left, top, right, bottom = clip
        image = image.crop((left - origin_x, top - origin_y, right - origin_x, bottom - origin_y))
        origin_x, origin_y = left, top
    bounds = image.getbbox()
    if not bounds:
        raise ValueError(f'Expected pixels on PSD layer {index}')
    file = f'{prefix}layer-{index}.png'
    cropped = image.crop(bounds)
    target = out / file
    previous_profile = None
    same_pixels = False
    if target.is_file():
        with Image.open(target) as existing:
            previous_profile = existing.info.get('icc_profile')
            same_pixels = existing.size == cropped.size and existing.convert('RGBA').tobytes() == cropped.tobytes()
    if not same_pixels:
        profile = cropped.info.get('icc_profile') or previous_profile
        cropped.save(target, optimize=True, icc_profile=profile)
    return dict(index=index, file=file, role=role, opacity=layer.opacity,
                x=origin_x + bounds[0], y=origin_y + bounds[1])


entries = []
for index, layer in enumerate(base_layers):
    if index not in roles_by_index:
        continue
    role = roles_by_index[index]
    if pressed_layers is not None and role == 'low':
        replacement = pressed_layers[index]
        if replacement.name != layer.name or replacement.kind != layer.kind:
            raise ValueError(f'Pressed-pose PSD layer {index} does not match the original')
        layer = replacement
    entries.append(export_layer(layer, index, role))
if len(entries) != len(roles_by_index):
    raise ValueError('PSD layers do not match the expected artwork')
manifest = dict(source=source.name, sha256=hashlib.sha256(source.read_bytes()).hexdigest())
if args.pressed_source:
    manifest['pressedSource'] = args.pressed_source.name
    manifest['pressedSha256'] = hashlib.sha256(args.pressed_source.read_bytes()).hexdigest()
manifest['layers'] = entries


def export_variant(path, prefix, roles, clips=None):
    variant = PSDImage.open(path)
    if variant.size != psd.size:
        raise ValueError(f'{path.name}: expected the controller canvas size')
    layers = list(variant.descendants())
    clips = clips or {}
    return dict(source=path.name, sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
                layers=[export_layer(layers[index], index, role, f'{prefix}-', clips.get(index))
                        for index, role in sorted(roles.items())])


if args.tense_source:
    manifest['tense'] = export_variant(args.tense_source, 'tense', {45: 'face'})
elif 'tense' in previous_manifest:
    manifest['tense'] = previous_manifest['tense']
if args.relaxed_source:
    relaxed_roles = {
        index: 'base' for index in (
            2, 3, 5, 6, 7, 8, 12, 14, 28, 29, 31, 32, 33, 35, 36, 37,
            39, 40, 41, 42, 44, 45, 46, 54,
        )
    }
    relaxed_roles.update({
        43: 'open', 47: 'feather', 48: 'feather', 49: 'headset', 50: 'light', 51: 'headset',
        52: 'tuft', 53: 'tuft', 55: 'closed', 56: 'gaze', 57: 'open', 58: 'gaze', 59: 'pupil',
    })
    # Keep the clothing layer within its artwork bounds, excluding the stray mark in 放松(3).
    manifest['relaxed'] = export_variant(args.relaxed_source, 'relaxed', relaxed_roles,
                                         clips={5: (638, 742, 902, 1002)})
elif 'relaxed' in previous_manifest:
    manifest['relaxed'] = previous_manifest['relaxed']
manifest_path.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
