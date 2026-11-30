# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# Copyright (c) 2026 zaron339-cell
import sys,json,hashlib
from pathlib import Path
from psd_environment import ART_DIR, CACHE
from psd_tools import PSDImage
from PIL import Image,ImageChops,ImageDraw
source=(ART_DIR / '待机_0(2).psd')
psd=PSDImage.open(source)
out=Path(__file__).resolve().parents[1]/'src/assets/dita'
entries=[]
clip_base={}
for index,layer in enumerate(psd.descendants()):
 if layer.is_group() or not layer.width:continue
 if not layer.clipping:clip_base[id(layer.parent)]=layer
 # Explicit roles preserve the normal rig even though the PSD previews petting.
 normal={31,44,45,51,52,53,54,55,56,57}
 if not (9<=index<=45 and (layer.visible or index in normal) or index in normal or index in (46,48,49,50)):continue
 if index==36:continue
 im=layer.topil().convert('RGBA')
 if layer.clipping:
  base=clip_base[id(layer.parent)]
  mask=Image.new('L',psd.size)
  mask.paste(base.topil().convert('RGBA').getchannel('A'),(base.left,base.top))
  im.putalpha(ImageChops.multiply(im.getchannel('A'),mask.crop(layer.bbox)))
 kind={27:'tuft',31:'eye-white',39:'idle',40:'idle',46:'happy',48:'cat-mouse',49:'cat-mouse',50:'cat-mouse',51:'normal-face',52:'open-eyes',53:'normal-face',54:'closed-eyes',55:'eyes',56:'eyes',57:'pupils'}.get(index,'base')
 def save(image,uid,role):
  bounds=image.getbbox()
  if not bounds:return
  cropped=image.crop(bounds);file=f'rest-layer-{uid}.png';cropped.save(out/file)
  entries.append(dict(index=uid,sourceIndex=index,file=file,kind=role,opacity=255 if role=='open-eyes' else layer.opacity,
                      x=layer.left+bounds[0],y=layer.top+bounds[1],width=cropped.width,height=cropped.height))
 # The new PSD separates the normal mouth into layer 51; layer 45 is jaw only.
 save(im,{46:146,48:248,49:249,50:250,51:145,52:46,53:147,54:148,55:47,56:48,57:49}.get(index,index),kind)
ornament=next(e for e in entries if e['index']==28);entries.remove(ornament)
entries.insert(next(i for i,e in enumerate(entries) if e['index']==33),ornament)
# Draw the moving iris and pupil layers below the upper lashes in the rest pose.
eye_layers=[e for e in entries if e['kind'] in ('eyes','pupils')]
entries=[e for e in entries if e['kind'] not in ('eyes','pupils')]
lash_index=next(i for i,e in enumerate(entries) if e['kind']=='open-eyes')
entries[lash_index:lash_index]=eye_layers
(out/'rest.json').write_text(json.dumps(dict(source=source.name,sha256=hashlib.sha256(source.read_bytes()).hexdigest(),layers=entries),ensure_ascii=False,indent=2),encoding='utf-8')
print('Exported complete rest body, clothes, arms, face and tuft:',len(entries))
