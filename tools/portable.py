"""Produce a single HTML file with no runtime network or server dependency."""
from pathlib import Path
import base64,json,re,sys

game=Path(__file__).resolve().parents[1]/'game'
out=Path(sys.argv[1] if len(sys.argv)>1 else 'Afterglow.html')
def uri(path,mime):
    return 'data:'+mime+';base64,'+base64.b64encode(path.read_bytes()).decode()

files={p.name.split('.')[0]:uri(p,'application/octet-stream') for p in (game/'models').glob('*.glb.gz')}
files['movie']=uri(game/'show.mp4','video/mp4')
page=(game/'index.html').read_text()
page=re.sub(r'<link rel="stylesheet"[^>]*>',lambda _: '<style>'+(game/'style.css').read_text()+'</style>',page)
page=page.replace('</head>','<script>window.embedded='+json.dumps(files)+'</script></head>')
def script(m):
    code=(game/m[1]).read_text().replace('</script','<\\/script')
    return '<script>'+code+'\n</script>'
page=re.sub(r'<script src="(.*?)"></script>',script,page)
page+='\n<!-- Three.js\n'+(game/'vendor/LICENSE').read_text()+'-->\n'
out.write_text(page)
print(out,out.stat().st_size)
