# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# Copyright (c) 2026 zaron339-cell
"""Convert the supplied cell.z artwork into desktop app icons."""
from pathlib import Path
from PIL import Image

root = Path(__file__).resolve().parents[1]
source = Image.open(root / 'src/assets/cellz-icon.png').convert('RGBA')
art = source.crop(source.getbbox())
canvas = Image.new('RGBA', (1024, 1024))
scale = min(944 / art.width, 944 / art.height)
art = art.resize((round(art.width * scale), round(art.height * scale)), Image.Resampling.LANCZOS)
canvas.alpha_composite(art, ((1024 - art.width) // 2, (1024 - art.height) // 2))
icons = root / 'src-tauri/icons'
for name, size in [('32x32.png', 32), ('128x128.png', 128),
                   ('128x128@2x.png', 256), ('256x256.png', 256),
                   ('tray-icon.png', 64), ('icon.png', 1024)]:
    canvas.resize((size, size), Image.Resampling.LANCZOS).save(icons / name)
canvas.save(icons / 'icon.ico', sizes=[(n, n) for n in (16, 24, 32, 48, 64, 128, 256)])
canvas.save(icons / 'icon.icns')
canvas.save(icons / 'source-artwork.png')
app = root / 'dist-desktop'
app.mkdir(parents=True, exist_ok=True)
cache = root / '.cache' / 'exports'
cache.mkdir(parents=True, exist_ok=True)
(app / 'cell.z.ico').write_bytes((icons / 'icon.ico').read_bytes())
canvas.resize((256, 256), Image.Resampling.LANCZOS).save(cache / 'cellz-icon.png')
print('cell.z icons generated from supplied artwork.')
