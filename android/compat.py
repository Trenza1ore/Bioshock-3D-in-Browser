#!/usr/bin/env python3
"""Rewrite the game HTML for older Android WebViews: compat.py in.html out.html"""
import base64, gzip, json, re, subprocess, sys
html = open(sys.argv[1], encoding='utf-8').read()
POLY = ("if(!Array.prototype.at){[Array,String,Int8Array,Uint8Array,Uint8ClampedArray,Int16Array,Uint16Array,"
        "Int32Array,Uint32Array,Float32Array,Float64Array].forEach(function(T){Object.defineProperty(T.prototype,'at',"
        "{configurable:true,writable:true,value:function(i){i=Math.trunc(i)||0;if(i<0)i+=this.length;return this[i]}})})}\n")
def script(m):
    tag, body = m.group(1), m.group(2)
    match = re.search(r'window\.packaged=(\{[^\n]*?\});', body)
    if match:
        start, end = match.span(1)
        data = json.loads(body[start:end])
        for k, v in data.items():
            raw = base64.b64decode(v)
            if raw[:2] == b'\x1f\x8b':
                data[k] = base64.b64encode(gzip.decompress(raw)).decode()
        body = body[:start] + 'BS3D_BUNDLES' + body[end:]
    r = subprocess.run(['esbuild', '--loader=js', '--target=chrome64', '--charset=utf8'],
                       input=body, capture_output=True, text=True, encoding='utf-8')
    if r.returncode:
        sys.exit(r.stderr)
    js = r.stdout.replace('BS3D_BUNDLES', json.dumps(data)) if match else r.stdout
    return tag + POLY + js + '</script>'
html, n = re.subn(r'(<script[^>]*>)(.*?)</script>', script, html, flags=re.S)
if 'window.packaged' not in html or 'BS3D_BUNDLES' in html:
    sys.exit('Missing packaged data')
open(sys.argv[2], 'w', encoding='utf-8').write(html)
print(f'compat: processed {n} scripts')
