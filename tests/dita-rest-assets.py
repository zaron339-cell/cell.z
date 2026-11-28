# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# Copyright (c) 2026 zaron339-cell
import sys,json,hashlib
from pathlib import Path
from PIL import Image,ImageChops
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from psd_environment import ART_DIR, CACHE
from psd_tools import PSDImage
source=(ART_DIR / '待机_0(2).psd')
root=Path(__file__).resolve().parents[1]/'src/assets/dita'
data=json.loads((root/'rest.json').read_text(encoding='utf-8'))
assert data['sha256']==hashlib.sha256(source.read_bytes()).hexdigest()
psd=PSDImage.open(source);layers=list(psd.descendants())
by_id={e['index']:e for e in data['layers']}
assert set(by_id).isdisjoint({0,2,36,50,51,52,53,54,55,56,57,58,59})
for i in [9,11,13,15,16,17,18,23,25,27,28,29,31,32,33,34,35,38,39,40,41,44,45,46,47,48,49,145,146,147,148,248,249,250]:
 e=by_id[i];actual=Image.new('RGBA',psd.size)
 actual.paste(Image.open(root/e['file']).convert('RGBA'),(e['x'],e['y']))
 original=Image.new('RGBA',psd.size);l=layers[e['sourceIndex']]
 original.paste(l.topil().convert('RGBA'),(l.left,l.top))
 assert not ImageChops.difference(actual,original).getbbox(alpha_only=False),f'whole new rest part {i} must match source'
for i,base in [(10,9),(12,11),(14,13),(24,23),(26,25),(30,29)]:
 e=by_id[i];a=Image.new('L',psd.size);a.paste(Image.open(root/e['file']).getchannel('A'),(e['x'],e['y']))
 l=layers[base];mask=Image.new('L',psd.size);mask.paste(l.topil().getchannel('A'),(l.left,l.top))
 outside=mask.point(lambda v:255 if v==0 else 0)
 assert not ImageChops.multiply(a,outside).getbbox(),f'shadow {i} must stay inside its base'
print('PASS complete rest clothes/body/arms/eyes/tuft from latest source, no drafts, shadows remain clipped.')
