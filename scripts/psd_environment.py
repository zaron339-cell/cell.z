# SPDX-License-Identifier: PolyForm-Noncommercial-1.0.0
# Copyright (c) 2026 zaron339-cell
"""Optional local PSD locations; exported PNGs are already included in the repository."""
import os
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ART_DIR = Path(os.environ.get('CELLZ_ART_DIR', ROOT / 'art-source'))
CACHE = ROOT / '.cache' / 'exports'
CACHE.mkdir(parents=True, exist_ok=True)
local_dependencies = ROOT.parent / 'tools' / 'python'
if local_dependencies.is_dir():
    sys.path.insert(0, str(local_dependencies))
