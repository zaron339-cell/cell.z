# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# Copyright (c) 2026 zaron339-cell
"""Export the Dita rig and the latest eye/left-hand revision in PSD order."""
import hashlib
import json
import sys
from pathlib import Path
from psd_environment import ART_DIR, CACHE
from psd_tools import PSDImage

source = (ART_DIR / '插画 20261128（4）(1).psd')
update_source = (ART_DIR / '插画 20261128（2）(2).psd')
output = Path(__file__).resolve().parents[1] / 'src/assets/dita'
psd = PSDImage.open(source)
update_psd = PSDImage.open(update_source)
update_layers = list(update_psd.descendants())
# Stable render IDs retain the split tuft from the previous rig. Only the
# user's revised parts come from the new file (which has an unsplit tuft).
replacements = {3: 3, 4: 4, 34: 38, 35: 39, 24: 31, 36: 41, 39: 51, 40: 52, 41: 53}
roles = {
    2: 'mouse', 31: 'keyboard',
    3: 'keyboard-left', 4: 'keyboard-left',
    6: 'mouse-left', 7: 'mouse-left',
    17: 'mouse-right', 18: 'mouse-right',
    19: 'keyboard-right', 20: 'keyboard-right',
    24: 'eye-white', 26: 'tuft', 27: 'tuft',
    34: 'keyboard-left-far', 35: 'keyboard-left-far',
    37: 'idle', 38: 'idle',
    39: 'eyes', 40: 'eyes', 41: 'pupils',
}
entries = []
def export_layer(index, layer, source_key, source_index, kind):
    # Selected updated parts are regular layers. The revision also contains
    # unrelated clipping stacks which are deliberately not imported.
    assert not layer.clipping, f'Clipped layer needs its base mask: {layer.name}'
    image = layer.topil().convert('RGBA')
    bounds = image.getbbox()
    if not bounds:
        return
    image = image.crop(bounds)
    filename = f'current-layer-{index}.png'
    image.save(output / filename)
    entries.append(dict(index=index, source=source_key, sourceIndex=source_index,
                        # The hidden normal expression is a faded drawing reference
                        # in the PSD; activating it as a runtime variant restores it.
                        name=layer.name, file=filename, kind=kind,
                        opacity=255 if kind == 'normal-face' else layer.opacity,
                        x=layer.left+bounds[0], y=layer.top+bounds[1],
                        width=image.width, height=image.height))

for index, layer in enumerate(psd.descendants()):
    if layer.is_group() or not layer.width or index == 0:
        continue
    if index not in roles and not layer.visible:
        continue
    if index in replacements:
        revised_index = replacements[index]
        export_layer(index, update_layers[revised_index], 'update', revised_index, roles.get(index,'base'))
    else:
        export_layer(index, layer, 'base', index, roles.get(index, 'base'))
    if index == 36:
        for uid, sid, role in [(101,42,'normal-face'),(102,43,'happy'),(103,44,'happy'),(104,45,'happy'),(105,46,'happy'),(106,48,'happy')]:
            export_layer(uid,update_layers[sid],'update',sid,role)
    if index == 35:
        # New cheek fill covers the arm's upper edge, before the face outline.
        export_layer(100, update_layers[40], 'update', 40, 'base')

# User adjustment: the rear/right scarf outline must not paint over the hand.
scarf = next(entry for entry in entries if entry['index'] == 29)
entries.remove(scarf)
entries.insert(next(i for i, entry in enumerate(entries) if entry['index'] == 19), scarf)

# Head ornament color sits above the hair; its own outline remains above it.
ornament = next(entry for entry in entries if entry['index'] == 12)
entries.remove(ornament)
entries.insert(next(i for i, entry in enumerate(entries) if entry['index'] == 28), ornament)

blink_source=(ART_DIR / '插画 20261128（4）(3).psd')
blink_psd=PSDImage.open(blink_source)
export_layer(107,list(blink_psd.descendants())[37],'blink',37,'closed-eyes')

sources = {key: dict(file=path.name, sha256=hashlib.sha256(path.read_bytes()).hexdigest())
           for key, path in [('base', source), ('update', update_source), ('blink',blink_source)]}
manifest = dict(sources=sources,
                width=psd.width, height=psd.height, layers=entries)
(output / 'ordered.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding='utf-8')
print(f'Exported {len(entries)} layers with revised eyes, left hands and cheek fill')
