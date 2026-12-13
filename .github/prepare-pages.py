"""Stage the complete static VOGE site for GitHub Pages."""
import re
import shutil
import subprocess
import sys
from pathlib import Path

out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=False)
tracked = subprocess.check_output(['git', 'ls-files', '-z'], text=True).split('\0')
files = {Path(name) for name in tracked if name and not name.startswith('.')}
required = {'index.html', '404.html', 'vehicle/model/cu-625/index.html',
            'assets/scene/viewer.html', 'assets/scene/CU625.glb'}
missing = {path for path in required if Path(path) not in files}
media = re.compile(r'/voge/(assets/media/[\da-f]{2}/[\da-f]{18}\.\w+)')
for path in sorted(files):
    if path.is_symlink() or not path.is_file():
        raise ValueError(f'Expected a regular file at {path}')
    if path.suffix in {'.html', '.css', '.js', '.json'}:
        text = path.read_text()
        missing.update(name for name in media.findall(text) if Path(name) not in files)
    target = out / path
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(path, target)
if missing:
    raise FileNotFoundError(sorted(missing)[:10])
print(f'Validated local media and staged {len(files)} files for Pages')
