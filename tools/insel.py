import json,struct,numpy as np,sys,os
from PIL import Image,ImageDraw
C=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','assets','chars','')
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32};NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def glb(n):
    b=open(C+n+'.glb','rb').read(); l=struct.unpack('<I',b[12:16])[0]; j=json.loads(b[20:20+l]); B=b[28+l:]
    def acc(i):
        a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; t=CT[a['componentType']]; k=NC[a['type']]; st=v.get('byteStride') or k*np.dtype(t).itemsize; o=v.get('byteOffset',0)+a.get('byteOffset',0)
        r=np.lib.stride_tricks.as_strided(np.frombuffer(B,np.uint8,offset=o,count=st*(a['count']-1)+k*np.dtype(t).itemsize),(a['count'],k*np.dtype(t).itemsize),(st,1)).copy().view(t).reshape(-1,k)
        return r/np.iinfo(t).max if a.get('normalized') else r
    N=j['nodes']; par={c:i for i,n_ in enumerate(N) for c in n_.get('children',[])}
    def loc(n_):
        if 'matrix' in n_: return np.array(n_['matrix']).reshape(4,4).T
        T=np.eye(4); x,y,z,w=n_.get('rotation',[0,0,0,1]); R=np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]]); T[:3,:3]=R*np.array(n_.get('scale',[1,1,1])); T[:3,3]=n_.get('translation',[0,0,0]); return T
    def world(i): return (world(par[i]) if i in par else np.eye(4))@loc(N[i])
    sk=j['skins'][0]; J=sk['joints']; IB=acc(sk['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1); M=np.stack([world(q)@IB[k] for k,q in enumerate(J)]); names=[N[q]['name'] for q in J]
    P=[]
    for p in j['meshes'][0]['primitives']:
        A=p['attributes']; pos=acc(A['POSITION']); ji=acc(A['JOINTS_0']).astype(int); w=acc(A['WEIGHTS_0']); w=w/np.maximum(w.sum(1,keepdims=True),1e-6); h=np.c_[pos,np.ones(len(pos))]
        X=np.einsum('vk,vkij,vj->vi',w,M[ji],h)[:,:3]; uv=acc(A['TEXCOORD_0']); t=j['materials'][p['material']].get('pbrMetallicRoughness',{}).get('baseColorTexture',{}).get('extensions',{})
        P.append(dict(mat=j['materials'][p['material']]['name'],I=acc(p['indices']).reshape(-1,3).astype(int),X=X,uv=uv,bone=[names[q] for q in ji[np.arange(len(ji)),w.argmax(1)]],tt=t))
    return P
def inseln(p):
    n=len(p['X']); f=list(range(n))
    def F(a):
        while f[a]!=a: f[a]=f[f[a]]; a=f[a]
        return a
    d={}
    for i,(u,v) in enumerate(np.round(p['uv']*2048).astype(int)): 
        k=(u,v); 
        if k in d: f[F(i)]=F(d[k])
        else: d[k]=i
    for a,b,c in p['I']: f[F(a)]=F(b); f[F(b)]=F(c)
    return np.array([F(i) for i in range(n)])
def raster(p,tri,S): 
    im=Image.new('L',(S,S),0); D=ImageDraw.Draw(im)
    for t in tri: D.polygon([tuple(q) for q in (p['uv'][t]%1.0001*S)],fill=255,outline=255)
    return np.array(im)>0
if __name__=='__main__':
    for n in sys.argv[1:]:
        for p in glb(n):
            k=p['mat']; 
            if 'body' not in k: print(n,k,p['tt'],p['uv'].min(0),p['uv'].max(0)); continue
            im=np.array(Image.open(C+n+'_body_color.webp').convert('RGB').resize((512,512))); F=inseln(p); print('##',n,p['tt'],p['uv'].min(0).round(2),p['uv'].max(0).round(2))
            for r in np.unique(F[p['I'][:,0]]):
                T=p['I'][F[p['I'][:,0]]==r]; m=raster(p,T,512); v=np.unique(T); y=p['X'][v]; bs,c=np.unique([p['bone'][i] for i in v],return_counts=True)
                if m.sum()<120: continue
                print(' insel',r,'px',m.sum(),'y %.2f-%.2f |x|%.2f'%(y[:,1].min(),y[:,1].max(),abs(y[:,0]).max()),bs[c.argsort()[::-1][:3]],'rgb',np.median(im[m],0).astype(int))
