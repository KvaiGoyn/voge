"""Package the static site. Keep the 3D showroom and all CU 625 media on Pages."""
import hashlib
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys

out = Path(sys.argv[1])
out.mkdir(parents=True, exist_ok=False)
files = [Path(name) for name in subprocess.check_output(
    ['git', 'ls-files', '-z'], text=True).split('\0') if name and not name.startswith('.')]
assert all(p.is_file() and not p.is_symlink() for p in files)
media = re.compile(r'/voge/(assets/media/[\da-f]{2}/[\da-f]{18}\.webp)')
raw = f'https://raw.githubusercontent.com/{os.environ["GITHUB_REPOSITORY"]}/{os.environ["GITHUB_SHA"]}/'
remote = set()
local = set()
if os.environ.get('FULL') != 'true':
    for p in files:
        if p.suffix not in {'.html', '.css', '.js', '.json'}:
            continue
        target = remote if p.parts[0] == 'parts' and 'cu625v' not in p.parts else local
        target.update(media.findall(p.read_text()))
    remote -= local
    assert all(Path(name).is_file() for name in remote)

# Allow only this repository's versioned images in saved cart rows.
shop = Path('assets/shop.js')
source = shop.read_text()
if remote:
    match = r'/^\/voge\/assets\/media\/'
    assert source.count(match) == 1
    source = source.replace(match, r'/^(?:\/voge|https:\/\/raw\.githubusercontent\.com\/KvaiGoyn\/voge\/[a-f0-9]{40})\/assets\/media\/')
shop_version = hashlib.sha256(source.encode()).hexdigest()[:8]

for p in files:
    if str(p) in remote:
        continue
    dest = out / p
    dest.parent.mkdir(parents=True, exist_ok=True)
    if p == shop:
        dest.write_text(source)
    elif p.suffix == '.html' and remote:
        text = p.read_text()
        text = re.sub(r'/voge/assets/shop\.js\?v=[0-9a-f]{8}', '/voge/assets/shop.js?v=' + shop_version, text)
        if p.parts[0] == 'parts':
            text = media.sub(lambda m: raw + m[1] if m[1] in remote else m[0], text)
        dest.write_text(text)
    else:
        shutil.copyfile(p, dest)
print(f'{len(files)-len(remote)} files on Pages, {len(remote)} versioned spare part images on GitHub')
