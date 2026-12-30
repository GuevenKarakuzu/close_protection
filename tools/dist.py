# Baut dist/: alle Assets in wenige Pakete, sonst unverändert. Aufruf: python3 tools/dist.py
import json, os, shutil, struct, glob
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'); os.chdir(R); shutil.rmtree('dist', ignore_errors=True); os.makedirs('dist/packs')
for d in ('js', 'vendor', 'licenses', 'ton'): shutil.copytree(d, 'dist/' + d)
shutil.copy('style.css', 'dist'); shutil.copytree('assets/kits', 'dist/assets/kits'); shutil.copytree('assets/cover', 'dist/assets/cover'); F = sorted((f for f in glob.glob('assets/**/*', recursive=True) if os.path.isfile(f) and not f.startswith(('assets/kits/', 'assets/cover/'))), key=os.path.getsize, reverse=True); N = 5; B = [[] for _ in range(N)]; S = [0] * N
for f in F: i = S.index(min(S)); B[i].append(f); S[i] += os.path.getsize(f)
meta = []
for i, L in enumerate(B):
    idx, data = [], b''
    for f in L: b = open(f, 'rb').read(); idx.append([f, len(data), len(b)]); data += b + b'\0' * (-len(b) % 4)
    h = json.dumps(idx, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); p = f'packs/{i}.bin'; open('dist/' + p, 'wb').write(struct.pack('<I', len(h)) + h + data); meta.append(f'{p}:{4 + len(h) + len(data)}')
s = open('index.html').read(); open('dist/index.html', 'w').write(s.replace('<link rel="stylesheet" href="style.css">', '<meta name="packs" content="' + ','.join(meta) + '">\n<link rel="stylesheet" href="style.css">')); print(meta)

# Mit --web zusätzlich dist-web/ für GitHub Pages: Schrift liegt bei, damit keine Daten an Google gehen. robots: Suchmaschinen gesperrt, zum Launch entfernen
import sys, re
if '--web' in sys.argv:
    W = 'https://guevenkarakuzu.github.io/close_protection/'; T = 'Ein 3D-Actionspiel im Browser. Vom Aufpasser eines Boxers bis zum Schutz einer Präsidentin.'
    shutil.rmtree('dist-web', ignore_errors=True); shutil.copytree('dist', 'dist-web'); shutil.copytree('web/schrift', 'dist-web/schrift'); open('dist-web/.nojekyll', 'w').close(); s = open('dist-web/index.html').read()
    s, a = re.subn(r'<link rel="stylesheet" href="https://fonts[^>]*>', '<link rel="stylesheet" href="schrift/archivo.css">', s)
    s, b = re.subn(r'<meta name="claude:search"[^>]*>', f'<meta name="robots" content="noindex,nofollow,noimageindex"><meta name="description" content="{T}"><meta property="og:title" content="Close Protection"><meta property="og:description" content="{T}"><meta property="og:type" content="website"><meta property="og:url" content="{W}"><meta property="og:image" content="{W}assets/cover/cover.webp">', s)
    assert a == b == 1 and 'googleapis' not in s; open('dist-web/index.html', 'w').write(s); print('dist-web fertig')
