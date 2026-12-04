# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# Copyright (c) 2026 zaron339-cell
"""Validate the active renderer's assets against the user's latest PSD."""
import hashlib
import json
import sys
from pathlib import Path
from PIL import Image, ImageChops
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from psd_environment import ART_DIR, CACHE
from psd_tools import PSDImage

base_source = (ART_DIR / '插画 20261128（4）(1).psd')
update_source = (ART_DIR / '插画 20261128（2）(2).psd')
root = Path(__file__).resolve().parents[1] / 'src/assets/dita'
manifest = json.loads((root / 'ordered.json').read_text(encoding='utf-8'))
assert manifest.get('sources', {}).get('update', {}).get('sha256') == hashlib.sha256(update_source.read_bytes()).hexdigest(), 'eyes and keyboard-left must use the new revision'
blink_source=(ART_DIR / '插画 20261128（4）(3).psd')
paths={'base':base_source,'update':update_source,'blink':blink_source}
psds = {key:PSDImage.open(path) for key,path in paths.items()}
layers = {key: list(psd.descendants()) for key, psd in psds.items()}
for key in psds:
    assert manifest['sources'][key]['sha256'] == hashlib.sha256(paths[key].read_bytes()).hexdigest()
    order = [e['sourceIndex'] for e in manifest['layers'] if e['source'] == key and e['index'] not in (12,24,36,101,102,103,104,105,106,29)]
    assert order == sorted(order), f'preserve each PSD source order: {key}'
assert [e['index'] for e in manifest['layers'] if e['kind'] == 'tuft'] == [26, 27], 'preserve both split tuft layers'
assert [e['sourceIndex'] for e in manifest['layers'] if e['kind'] == 'keyboard-left-far'] == [38, 39]
assert [e['sourceIndex'] for e in manifest['layers'] if e['kind'] in ('eyes', 'pupils')] == [51, 52, 53]
ids = [e['index'] for e in manifest['layers']]
assert max(ids.index(i) for i in (22,25,26,27)) < ids.index(12) < ids.index(28), 'ornament color must cover the hair while keeping its outline above it'
assert max(ids.index(i) for i in (11, 29)) < min(ids.index(i) for i in (17, 18, 19, 20)), 'rear scarf must sit behind both right-arm poses'
assert len(ids) == len(set(ids)), 'all exported image identities must be unique'
assert ids.index(35) < ids.index(100) < ids.index(36), 'new face repair belongs above the far hand and below the face outline'
for entry in manifest['layers']:
    if entry['kind'] in ('keyboard', 'mouse'):
        continue
    original = layers[entry['source']][entry['sourceIndex']]
    expected = Image.new('RGBA', psds[entry['source']].size)
    expected.paste(original.topil().convert('RGBA'), (original.left, original.top))
    actual = Image.new('RGBA', expected.size)
    actual.paste(Image.open(root / entry['file']).convert('RGBA'), (entry['x'], entry['y']))
    assert not ImageChops.difference(expected, actual).getbbox(alpha_only=False), f'layer {original.name} must match its source including shading'
print(f'PASS: {len(manifest["layers"])} layers, updated eyes and hands, face repair order, and preserved split tuft.')

assert any(e["sourceIndex"]==45 and e["kind"]=="happy" for e in manifest["layers"])
assert not any(e["source"]=="update" and e["sourceIndex"]==47 for e in manifest["layers"]), "closed smile draft is excluded"

assert next(e for e in manifest["layers"] if e["kind"]=="normal-face")["opacity"]==255, "activated normal face must not inherit the faded PSD reference opacity"
