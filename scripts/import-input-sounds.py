# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# Copyright (c) 2026 zaron339-cell
"""Import the user-selected archives locally, without extracting arbitrary paths."""
import json
import argparse
import zipfile
from pathlib import Path

parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('directory',type=Path,help='Directory containing your locally licensed original ZIP archives')
args=parser.parse_args()
root = Path(__file__).resolve().parents[1] / 'src/assets/input-audio'
packs = [
    ('r1-f8fd6379.zip', 'gravastar-v75', 'keyboard', 'GravaStar V75'),
    ('r1-18e91de7.zip', 'incott-g23', 'mouse', 'Incott G23 V2'),
    ('r1-c2e51022.zip', 'gateron-red', 'mouse', 'Gateron 红轴鼠标'),
    ('r2-b104e71f.zip', 'asmr-mouse', 'mouse', 'ASMR Mouse'),
    ('r1-3cca6937.zip', 'wallhack-k001', 'keyboard', 'Wallhack K-001'),
    ('r1-8dd4ddc6.zip', 'apex-pro-tkl', 'keyboard', 'Apex PRO TKL'),
    ('r1-15e14bc3.zip', 'creamy-max-hicks', 'keyboard', 'creamy · Max Hicks'),
    ('r2-d4213869.zip', 'hayyoth-keyboard', 'keyboard', "Hayyoth’s keyboard"),
]
notices={
 'gravastar-v75':('MIT','https://mechvibes.com/sound-packs/gravastar-v75-ploszy-asmr-rip'),
 'incott-g23':('CC BY 4.0','https://mechvibes.com/sound-packs/incott-g23-v2'),
 'gateron-red':('CC BY 4.0','https://mechvibes.com/sound-packs/a-mouse-soundpack-that-uses-literally-g-pro-red-switches-from-gateron'),
 'asmr-mouse':('CC0','https://mechvibes.com/sound-packs/asmr-keyboard'),
 'wallhack-k001':('CC BY 4.0','https://mechvibes.com/sound-packs/wallhack-k-001'),
 'apex-pro-tkl':('CC BY 4.0','https://mechvibes.com/sound-packs/apex-pro-tkl-by-kauankkj'),
 'creamy-max-hicks':('MIT','https://mechvibes.com/sound-packs/creamy'),
 'hayyoth-keyboard':('MIT','https://mechvibes.com/sound-packs/hayyoth-s-keyboard'),
}
catalog = []
for filename, pack_id, kind, label in packs:
    target = root / pack_id
    target.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(args.directory / filename) as archive:
        config = json.loads(archive.read('config.json'))
        (target / 'original-config.json').write_text(json.dumps(config, ensure_ascii=False, indent=2), encoding='utf-8')
        definitions = {}
        for code, definition in config['definitions'].items():
            audio_file = definition.get('audio_file', config['audio_file'])
            assert Path(audio_file).name == audio_file and '/' not in audio_file and '\\' not in audio_file
            timings = definition['timing']
            assert timings and all(len(t) == 2 and t[1] > t[0] >= 0 for t in timings)
            (target / audio_file).write_bytes(archive.read(audio_file))
            # The first interval is the press sound; later intervals can be
            # release clips elsewhere in the atlas. Never span across them.
            definitions[code] = dict(file=audio_file, start=timings[0][0]/1000,
                                     end=timings[0][1]/1000)
        if 'LICENSE.txt' in archive.namelist():
            (target / 'LICENSE.txt').write_bytes(archive.read('LICENSE.txt'))
        catalog.append(dict(id=pack_id, kind=kind, name=label or config['name'],
                            originalName=config['name'], author=config.get('author', ''),
                            description=config.get('description', ''), archive=filename, definitions=definitions))
        if pack_id in notices:
            license_name,page=notices[pack_id]
            catalog[-1].update(declaredLicense=license_name,sourcePage=page)
            (target/'SOURCE.md').write_text(
                f"# {config['name']}\n\nPack author: {config.get('author','')}\n\nSource: {page}\n\n"
                f"Page-declared license (checked 2026-11-28): {license_name}\n\n"
                "License reference: "+({'CC BY 4.0':'https://creativecommons.org/licenses/by/4.0/','CC0':'https://creativecommons.org/publicdomain/zero/1.0/','MIT':'https://opensource.org/license/mit'}[license_name])+
                "\n\nUsed with original audio and the first press interval for each key; no release interval is combined into the press. "
                "These sound recordings retain their own license and are not covered by cell.z's noncommercial software license.\n",
                encoding='utf-8')
(root / 'catalog.json').write_text(json.dumps(catalog, ensure_ascii=False, indent=2), encoding='utf-8')
print([(p['id'], p['name'], len(p['definitions'])) for p in catalog])
