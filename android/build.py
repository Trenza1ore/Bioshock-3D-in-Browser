"""Package the standalone game using Android SDK Build Tools 35."""
import os
from pathlib import Path
import shutil
import subprocess
import sys
import zipfile

variant, source = sys.argv[1:]
assert variant in ('standard', 'compat')
source = Path(source).resolve()
version = source.stem.removeprefix('BioShock3D-')
major, minor, patch = map(int, version.removesuffix('-dev').split('.'))
code = major * 10000 + minor * 100 + patch
if max(minor, patch) > 99 or not 0 < code <= 2100000000:
    sys.exit('Invalid Android version code (minor and patch must be below 100)')
sdk = Path(os.environ['ANDROID_HOME']).resolve()
tools = sdk / 'build-tools/35.0.0'
jar = sdk / 'platforms/android-35/android.jar'
src = Path(__file__).resolve().parent
work = source.parent / 'android' / variant
compat = variant == 'compat'
minimum = '21' if compat else '26'
name = source.stem + ('-compat' if compat else '')
out = source.parent / (name + '-unsigned.apk')
out.unlink(missing_ok=True)
if work.exists():
    shutil.rmtree(work)
for folder in ('assets', 'res/drawable-nodpi', 'res/mipmap', 'res/mipmap-anydpi-v26', 'cls'):
    (work / folder).mkdir(parents=True, exist_ok=True)

def run(*args):
    subprocess.run(args, cwd=work, check=True)

html = work / 'assets/index.html'
if compat:
    run(sys.executable, src / 'compat.py', source, html)
else:
    shutil.copyfile(source, html)
for path in ('drawable-nodpi/icon.jpg', 'mipmap/ic_launcher.jpg'):
    shutil.copyfile(src / 'icon.jpg', work / 'res' / path)
shutil.copyfile(src / 'fg.xml', work / 'res/drawable-nodpi/fg.xml')
shutil.copyfile(src / 'ic_launcher.xml', work / 'res/mipmap-anydpi-v26/ic_launcher.xml')
manifest = (src / 'AndroidManifest.xml.in').read_text()
(work / 'AndroidManifest.xml').write_text(manifest.replace('$(VCODE)', str(code))
    .replace('$(VERSION)', version).replace('$(MIN_SDK)', minimum))
run('java', '-m', 'jdk.compiler/com.sun.tools.javac.Main', '-source', '8', '-target', '8',
    '-Xlint:-options', '-bootclasspath', jar, '-d', 'cls', src / 'Main.java')
run(tools / 'd8', '--lib', jar, '--min-api', minimum, '--output', '.',
    *sorted((work / 'cls').rglob('*.class')))
run(tools / 'aapt', 'package', '-f', '-M', 'AndroidManifest.xml', '-S', 'res',
    '-A', 'assets', '-I', jar, '-F', 'base.apk')
run(tools / 'aapt', 'add', 'base.apk', 'classes.dex')
run(tools / 'zipalign', '-f', '4', 'base.apk', out)
with zipfile.ZipFile(out) as package:
    assert package.read('assets/index.html') == html.read_bytes()
    assert package.read('classes.dex').startswith(b'dex\n')
print(out.name)
