import json,base64,subprocess
from pathlib import Path
d=json.loads(Path('s03_data.json').read_text())
assert len(d['placements'])==62 and len(d['lines'])==37 and sum(round(l['order_ext_usd']*100) for l in d['lines'])==25222
css=Path('viewer.css').read_text()
for font in sorted(Path('fonts').glob('*.woff2')):
 css=css.replace('url(fonts/'+font.name+')','url(data:font/woff2;base64,'+base64.b64encode(font.read_bytes()).decode()+')')
src=Path('viewer.js').read_text().replace('__CSS__',json.dumps(css))
# Component-side artwork is the top face; the underside uses the bottom artwork.
for face in ['top','bottom']:
 src=src.replace('__'+face+'__','data:image/png;base64,'+base64.b64encode(Path(d['board']['textures'][face]).read_bytes()).decode())
js=subprocess.check_output(['/exec-daemon/node_modules/esbuild-wasm/bin/esbuild','--bundle','--minify','--alias:ifc-three/core=./vendor/three.core.js','--alias:ifc-three=./vendor/three.module.js','--alias:three=./vendor/three.module.js'],input=src.encode()).decode()
js='/*! '+Path('vendor/THREE-LICENSE.txt').read_text()+' */\n'+js
Path('s03_viewer.bundle.js').write_text(js)
Path('s03_viewer.html').write_text('''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<link rel="icon" type="image/svg+xml" href="./favicon.svg">
<link rel="icon" type="image/png" sizes="32x32" href="./favicon-32x32.png">
<link rel="apple-touch-icon" sizes="180x180" href="./apple-touch-icon.png">
<meta name="theme-color" content="#232220">
<meta name="description" content="Interactive 3D board viewer and every-penny cost breakdown for Primeta SW24 DEV S03 ($544.14 for 10 boards, $54.41/board) with Country of Origin and US-sourced upgrade paths.">
<meta property="og:type" content="website">
<meta property="og:url" content="https://primeta-ai.github.io/sw03-dev/">
<meta property="og:title" content="primeta SW24 DEV S03 · 3D Board & Cost Viewer">
<meta property="og:description" content="Interactive 3D board and every-penny cost breakdown ($544.14 for 10 boards, $54.41/board) with verified Country of Origin and US-sourced upgrade paths.">
<meta property="og:image" content="https://primeta-ai.github.io/sw03-dev/og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Primeta SW24 DEV S03 3D PCB render and cost viewer preview">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="primeta SW24 DEV S03 · 3D Board & Cost Viewer">
<meta name="twitter:description" content="Interactive 3D board and every-penny cost breakdown ($544.14 for 10 boards, $54.41/board) with verified Country of Origin and US-sourced upgrade paths.">
<meta name="twitter:image" content="https://primeta-ai.github.io/sw03-dev/og-image.png">
<title>primeta • SW24 DEV S03</title>
<style>html,body{margin:0;height:100%;overflow:hidden;overscroll-behavior:none}#app{height:100dvh}</style>
</head>
<body>
<div id="app"></div>
<script>'''+js+'''</script>
<script>mountS03Viewer(document.querySelector('#app'),Object.fromEntries(new URLSearchParams(location.hash.slice(1))))</script>
</body>
</html>
''')
