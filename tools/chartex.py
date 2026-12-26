# Wandelt die TGA-Texturen der Figuren in WebP um: chartex.py <quellordner> <zielordner> [volle Auflösung: id,id]
import sys,os,glob
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
S,O=sys.argv[1:3]; FULL=set((sys.argv[3] if len(sys.argv)>3 else '').split(','))
def job(a):
    f,o,k,full=a; im=Image.open(f)
    if 'opacity' in k: im=im.convert("RGBA").resize((512,512) if full else (384,384),Image.LANCZOS); im.save(o,quality=86,method=5,exact=True)
    else: im.convert('RGB').resize((1024,1024) if full or k=='body_color' else (512,512),Image.LANCZOS).save(o,quality=84 if 'color' in k else 80,method=5)
J=[]
for d in sorted(os.listdir(S+'/av')):
    for f in glob.glob(f'{S}/av/{d}/*.tga'):
        k='_'.join(os.path.basename(f)[:-4].split('_')[1:])
        if k in('body_color','body_normal','head_color','head_normal','opacity_color','tools_color'): J.append((f,f'{O}/{d}_{k}.webp',k,d in FULL))
if __name__=='__main__':
    with ProcessPoolExecutor() as e: list(e.map(job,J)); print(len(J))
