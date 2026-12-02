"""Package only public site files; keep dependencies and tooling out of Pages."""
from pathlib import Path
import shutil

root = Path(__file__).resolve().parent.parent
out = root / 'dist'
if out.exists():
    shutil.rmtree(out)
out.mkdir()
for pattern in ('*.html', '*.css', '*.js', '*.svg'):
    for path in root.glob(pattern):
        shutil.copy2(path, out / path.name)
for name in ('assets', 'data'):
    shutil.copytree(root / name, out / name)
(out / 'observability').mkdir()
shutil.copy2(root / 'observability/config.js', out / 'observability/config.js')
