import json,base64,subprocess
from pathlib import Path
d=json.loads(Path('s03_data.json').read_text())
assert len(d['placements'])==62 and len(d['lines'])==37 and sum(round(l['order_ext_usd']*100) for l in d['lines'])==25222
src=Path('viewer.js').read_text().replace('__CSS__',json.dumps(Path('viewer.css').read_text()))
for face in ['top','bottom']:
 src=src.replace('__'+face+'__','data:image/png;base64,'+base64.b64encode(Path(d['board']['textures'][face]).read_bytes()).decode())
js=subprocess.check_output(['/exec-daemon/node_modules/esbuild-wasm/bin/esbuild','--bundle','--minify','--alias:ifc-three/core=./vendor/three.core.js','--alias:ifc-three=./vendor/three.module.js'],input=src.encode()).decode()
js='/*! '+Path('vendor/THREE-LICENSE.txt').read_text()+' */\n'+js
Path('s03_viewer.bundle.js').write_text(js)
Path('s03_viewer.html').write_text('''<!doctype html><html lang=en><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><link rel=icon href="data:,"><title>primeta • SW24 DEV S03</title><style>html,body{margin:0;height:100%;overflow:hidden;overscroll-behavior:none}#app{height:100dvh}</style><div id=app></div><script>'''+js+'''</script><script>mountS03Viewer(document.querySelector('#app'),Object.fromEntries(new URLSearchParams(location.hash.slice(1))))</script></html>''')
