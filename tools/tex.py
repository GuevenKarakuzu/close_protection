# Packt Poly-Haven-Materialien: <name>_c.webp (Farbe), _n.webp (Normale), _m.webp (R=AO, G=Rauheit, B=Höhe)
import sys,os
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
S,O=sys.argv[1:3]
def job(k):
    c=Image.open(f'{S}/{k}_Diffuse.jpg').convert('RGB'); n=Image.open(f'{S}/{k}_nor_gl.jpg').convert('RGB'); a=Image.open(f'{S}/{k}_arm.jpg').convert('RGB').split(); h=Image.open(f'{S}/{k}_Displacement.jpg')
    h=h.convert('L').resize(a[0].size); lo,hi=h.getextrema(); h=h.point(lambda v:(v-lo)*255//max(1,hi-lo))
    c.save(f'{O}/{k}_c.webp',quality=80,method=5); n.save(f'{O}/{k}_n.webp',quality=84,method=5); Image.merge('RGB',(a[0],a[1],h)).save(f'{O}/{k}_m.webp',quality=80,method=5); return k,c.size,(lo,hi)
if __name__=='__main__':
    ks=sorted({f.rsplit('_Diffuse',1)[0] for f in os.listdir(S) if f.endswith('_Diffuse.jpg')})
    with ProcessPoolExecutor() as e: print(*e.map(job,ks),sep='\n')
