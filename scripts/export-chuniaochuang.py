# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# Copyright (c) 2026 zaron339-cell
import sys,json
from pathlib import Path
from psd_environment import ART_DIR, CACHE
from psd_tools import PSDImage
from PIL import Image,ImageDraw
out=(Path(__file__).resolve().parents[1]/'src/assets/chuniaochuang')
psd=PSDImage.open(ART_DIR/'未命名作品(21).psd')
names={'图层 27':'back-hair','身体':'body','右手':'right-hand','左手':'left-hand','后鬓角':'back-side-hair','脸':'face','眉毛':'brows','眼':'eyes','瞳孔':'pupils','眼皮':'lids','微笑':'mouth','前鬓角':'front-side-hair','前发':'front-hair','高光':'highlights','闭眼':'closed-eyes','张嘴':'open-mouth','不乐':'unhappy-mouth','黑脸':'dark-face','乐乐':'blush','睡觉图标':'sleep-icon','惊讶':'surprise-icon','乱糟糟':'angry-icon','轻松':'relaxed-icon','摸头手':'pet-hand'}
old=json.loads((out/'manifest.json').read_text(encoding='utf-8'))
manifest={'width':psd.width,'height':psd.height,'bounds':old['bounds'],'layers':[]}
sheet=Image.new('RGB',(1000,6*270),'#e7e4df');d=ImageDraw.Draw(sheet)
for layer in psd.descendants():
    if layer.is_group() or layer.name not in names:continue
    im=layer.topil().convert('RGBA');key=names[layer.name];bbox=im.getbbox()
    if not bbox:continue
    im.crop(bbox).save(out/(key+'.png'))
    manifest['layers'].append({'id':key,'file':key+'.png','x':bbox[0],'y':bbox[1],'width':bbox[2]-bbox[0],'height':bbox[3]-bbox[1]})
    idx=len(manifest['layers'])-1;thumb=im.copy();thumb.thumbnail((240,240));sheet.paste(thumb,(idx%4*250,idx//4*270),thumb);d.text((idx%4*250+8,idx//4*270+245),key,fill='#222')
(out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2),encoding='utf-8')
sheet.save((CACHE / 'chuniaochuang-v21-layers.jpg'))
print(json.dumps(manifest,ensure_ascii=True))
