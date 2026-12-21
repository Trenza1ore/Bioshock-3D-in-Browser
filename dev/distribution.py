"""Package the checked-in player and bundles without modifying dist."""
import hashlib
from pathlib import Path
import re
import subprocess
import sys
import zipfile

root = Path(__file__).resolve().parents[1]
version = (root / "VERSION").read_text().strip()
if not re.fullmatch(r"[0-9]+\.[0-9]+\.[0-9]+", version):
    raise SystemExit("VERSION must contain a numeric major.minor.patch")
out = root / "outputs"
out.mkdir(exist_ok=True)
name = "BioShock3D-" + version
html = out / (name + ".html")
site = out / (name + "-web.zip")
subprocess.run([sys.executable, root / "dev/offline.py", html], check=True)
dist = root / "dist"
with zipfile.ZipFile(site, "w") as archive:
    for path in sorted(dist.rglob("*")):
        if path.is_file():
            info = zipfile.ZipInfo(path.relative_to(dist).as_posix())
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            archive.writestr(info, path.read_bytes(), compress_type=zipfile.ZIP_DEFLATED)
with zipfile.ZipFile(site) as archive:
    if archive.testzip() or "index.html" not in archive.namelist():
        raise SystemExit("Invalid static site archive")
with (out / "SHA256SUMS").open("w", encoding="ascii", newline="\n") as sums:
    for path in (html, site):
        digest = hashlib.sha256(path.read_bytes()).hexdigest()
        print(digest, path.name, sep="  ", file=sums)
        print(path.name, path.stat().st_size, "bytes")
