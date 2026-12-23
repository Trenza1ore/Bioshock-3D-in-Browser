"""Prepare the worker and local asset files used by the Fontaine capture."""
import base64
import gzip
import json
import re
import struct
from pathlib import Path

native = Path('native')
html = Path('game.html').read_text()
worker = html.split('id="workerSource">', 1)[1].split('</script>', 1)[0]
(native / 'worker.js').write_text(worker)
bundles = json.loads(re.search(r'window.packaged=(.*?);\n', html)[1])
for key in ('game', 'part2'):
    data = gzip.decompress(base64.b64decode(bundles[key]))
    offset = 0
    while offset < len(data):
        length, size = struct.unpack_from('<BI', data, offset)
        offset += 5
        name = data[offset:offset+length].decode()
        offset += length
        if Path(name).name == name and name not in ('.','..'):
            (native / name).write_bytes(data[offset:offset+size])
        offset += size
