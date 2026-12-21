
import sys, os, json, base64
root = sys.argv[1]
A = os.path.join(root, 'assets')
m = {'mila':'mila.jpg','dante':'dante.jpg','milaFace':'mila-face.jpg','danteFace':'dante-face.jpg','balcony':'balcony.jpg','clip':'clip.mp4','gem':'gem-heart-4x.png','nameFont':'albert-sans.woff2','vthumb':'vthumb.jpg'}
for i in range(11): m['t%02d' % i] = 'tiles/tile%02d.jpg' % i
mime = {'jpg':'image/jpeg','mp4':'video/mp4','png':'image/png','woff2':'font/woff2'}
out = {}
for k, f in m.items():
    with open(os.path.join(A, f), 'rb') as fh: b = fh.read()
    out[k] = 'data:%s;base64,%s' % (mime[f.rsplit('.',1)[1]], base64.b64encode(b).decode())
src = open(os.path.join(root, 'src', 'demo.html'), encoding='utf-8').read()
marker = '/*ASSETS*/{}/*END*/'
assert src.count(marker) == 1
html = src.replace(marker, json.dumps(out))
dst = os.path.join(root, 'any-character-demo.html')
open(dst, 'w', encoding='utf-8').write('<!-- height: 980 -->\n' + html)
print(dst, len(html))
# Desktop (16:9) page: the same source with the desktop layout switched on.
desk = html.replace('<body>', '<body>\n<script>window.__DESKTOP = 1</script>', 1)
dst2 = os.path.join(root, 'any-character-demo-desktop.html')
open(dst2, 'w', encoding='utf-8').write('<!-- height: 760; width: 1320 -->\n' + desk)
print(dst2, len(desk))
