# 数式の形(SDF)から なめらかなメッシュを作る小さな彫刻ツール
import numpy as np, base64, json, struct
from skimage.measure import marching_cubes
import fast_simplification as fs
A=lambda *v: np.array(v,float)
def ln(v): return np.sqrt((v*v).sum(-1))
def sph(p,c,r): return ln(p-A(*c))-r
def ell(p,c,r):
    r=A(*r); q=p-A(*c); k0=ln(q/r); k1=ln(q/(r*r)); return np.where(k1<1e-9,-r.min(),k0*(k0-1)/np.maximum(k1,1e-9))
def sell(p,c,r,n=3.0): # 角ばった楕円体
    r=A(*r); q=np.abs((p-A(*c))/r)+1e-9; f=(q**n).sum(-1)**(1/n); g=((q**(n-1)*f[:,None]**(1-n)/r)**2).sum(-1)**.5; return (f-1)/g
def box(p,c,b,r=0.0):
    q=np.abs(p-A(*c))-(A(*b)-r); return ln(np.maximum(q,0))+np.minimum(q.max(-1),0)-r
def cone(p,a,b,ra,rb): # 太さの変わるカプセル
    a=A(*a);b=A(*b);ba=b-a;l=(ba@ba); t=np.clip(((p-a)@ba)/l,0,1); return ln(p-(a+t[:,None]*ba))-(ra+(rb-ra)*t)
def cyl(p,c,ax,h,r,rd=0.0):
    ax=A(*ax);ax=ax/np.linalg.norm(ax);q=p-A(*c);y=q@ax;x=ln(q-y[:,None]*ax)
    d=np.stack([x-(r-rd),np.abs(y)-(h-rd)],-1); return np.minimum(d.max(-1),0)+ln(np.maximum(d,0))-rd
def tor(p,c,ax,R,r,sx=1.0):
    ax=A(*ax);ax=ax/np.linalg.norm(ax);q=p-A(*c);y=q@ax;x=ln(q-y[:,None]*ax); return np.sqrt((x-R)**2+(y/sx)**2)*min(1,1)-r
def smin(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
def un(*d):
    r=d[0]
    for x in d[1:]: r=np.minimum(r,x)
    return r
def rot(p,c,ax,ang): # pを逆回転させて形を回す
    ax=A(*ax);ax=ax/np.linalg.norm(ax);c=A(*c);q=p-c;s,co=np.sin(-ang),np.cos(-ang)
    return c+q*co+np.cross(ax,q)*s+ax*(q@ax)[:,None]*(1-co)
def plane(p,n,d): n=A(*n);n=n/np.linalg.norm(n); return p@n-d
def star2(x,y,r,rf=.45,n=5): # 星形(2D)
    a=np.arctan2(x,y);L=np.hypot(x,y);an=np.pi/n; a=np.abs((a+an)%(2*an)-an)
    px,py=L*np.sin(a),L*np.cos(a); bx,by=r*rf*np.sin(an),r*rf*np.cos(an); ex,ey=bx,by-r; t=np.clip((px*ex+(py-r)*ey)/(ex*ex+ey*ey),0,1)
    dx,dy=px-ex*t,py-r-ey*t; return np.hypot(dx,dy)*np.sign(ex*(py-r)-ey*px)
def ext(d2,z,h,r): q=np.stack([d2+r,np.abs(z)-h+r],-1); return np.minimum(q.max(-1),0)+ln(np.maximum(q,0))-r

def grad(f,p,e=1e-3):
    g=np.zeros_like(p)
    for i in range(3):
        d=np.zeros(3);d[i]=e; g[:,i]=f(p+d)-f(p-d)
    return g/np.maximum(ln(g)[:,None],1e-9)
def mesh(f,lo,hi,h,tris):
    lo=A(*lo);hi=A(*hi);n=np.ceil((hi-lo)/h).astype(int)+1
    ax=[lo[i]+h*np.arange(n[i]) for i in range(3)]
    G=np.stack(np.meshgrid(*ax,indexing='ij'),-1).reshape(-1,3)
    V=np.concatenate([f(G[i:i+400000]) for i in range(0,len(G),400000)]).reshape(n)
    v,t,_,_=marching_cubes(V,0.0,spacing=(h,)*3); v=v+lo
    # 境界に達していたら形が切れている
    if min(V[0].min(),V[-1].min(),V[:,0].min(),V[:,-1].min(),V[:,:,0].min(),V[:,:,-1].min())<0: print('  !! 箱からはみ出し',lo,hi)
    if len(t)>tris: v,t=fs.simplify(v.astype(np.float32),t.astype(np.int32),target_count=tris,agg=3); v=v.astype(float)
    for _ in range(3):
        d=f(v);g=grad(f,v);v=v-g*np.clip(d,-h,h)[:,None]
    nrm=grad(f,v)
    a,b,c=v[t[:,0]],v[t[:,1]],v[t[:,2]]; fn=np.cross(b-a,c-a)
    if (fn*nrm[t[:,0]]).sum()<0: t=t[:,::-1]
    return v,nrm,t.astype(np.uint32)
def hexc(s): s=s.lstrip('#'); return np.array([int(s[i:i+2],16) for i in (0,2,4)])/255
class Model:
    def __init__(s): s.parts=[]; s.decals=[]
    # f:形 col:色 bone:骨番号 か 関数(p)->(骨1,骨2,重み2) rough em
    def add(s,name,f,lo,hi,col,bone=0,h=.014,tris=900,rough=.45,em=0.0,grad_col=None,ao=True,aok=1.0):
        v,n,t=mesh(f,lo,hi,h,tris); s.parts.append(dict(name=name,f=f,v=v,n=n,t=t,col=col,bone=bone,rough=rough,em=em,gc=grad_col,ao=ao,aok=aok,lo=A(*lo),hi=A(*hi))); return s
    def mirror(s,name,f,lo,hi,col,bone,mb,**k):
        g=lambda p:f(p*A(-1,1,1)); s.add(name+'L',f,lo,hi,col,bone,**k)
        s.add(name+'R',g,(-hi[0],lo[1],lo[2]),(-lo[0],hi[1],hi[2]),col,mb,**k); return s
    def scene(s,p,skip=()):
        d=np.full(len(p),9.0)
        for q in s.parts:
            if q['name'] in skip or not q['ao']: continue
            m=((p>q['lo']-.02)&(p<q['hi']+.02)).all(-1)
            if m.any(): d[m]=np.minimum(d[m],q['f'](p[m]))
        return d
    def build(s,floor=None,aoR=.22):
        V=[];N=[];C=[];M=[];T=[];B=[];W=[];o=0
        for q in s.parts:
            v,n=q['v'],q['n']; occ=np.zeros(len(v)); w=0
            for k in range(1,7):
                r=aoR*(k/6)**1.4; d=s.scene(v+n*(r+.004));
                if floor is not None: d=np.minimum(d,v[:,1]+n[:,1]*r-floor)
                g=.72**k; occ+=np.clip((r-d)/r,0,1)*g; w+=g
            ao=1-(1-np.clip(1-occ/w*1.15,.18,1))*q['aok']
            c=np.repeat(hexc(q['col'])[None],len(v),0) if isinstance(q['col'],str) else q['col'](v,n)
            if q['gc'] is not None: c=q['gc'](v,c)
            c=c**2.2
            V.append(v);N.append(n);C.append(np.concatenate([c,ao[:,None]],1)); M.append(np.repeat([[q['rough'],q['em']]],len(v),0)); T.append(q['t']+o); o+=len(v)
            if callable(q['bone']): b1,b2,w2=q['bone'](v)
            else: b1=np.full(len(v),q['bone']);b2=b1;w2=np.zeros(len(v))
            B.append(np.stack([b1,b2],-1)); W.append(w2)
        s.V=np.concatenate(V);s.N=np.concatenate(N);s.C=np.concatenate(C);s.M=np.concatenate(M);s.T=np.concatenate(T);s.B=np.concatenate(B);s.W=np.concatenate(W); return s
    # 顔などの絵を貼る面: 正面から投影した格子
    def decal(s,f,cx,cy,hw,hh,z0,n=18,off=.004,ax='z'):
        u=np.linspace(-1,1,n); U,Vv=np.meshgrid(u,u); p=np.stack([cx+U.ravel()*hw,cy+Vv.ravel()*hh,np.full(n*n,z0)],-1)
        for _ in range(60): p[:,2]-=np.clip(f(p),-.05,.05)*.9
        nn=grad(f,p); p=p+nn*off; ok=np.abs(f(p)-off)<.02
        uv=np.stack([(U.ravel()+1)/2,(Vv.ravel()+1)/2],-1); t=[]
        for j in range(n-1):
            for i in range(n-1):
                a=j*n+i; q=[a,a+1,a+n+1,a+n]
                if all(ok[k] and nn[k,2]>.12 for k in q): t+=[[q[0],q[1],q[2]],[q[0],q[2],q[3]]]
        return dict(v=p,n=nn,uv=uv,t=np.array(t,np.uint32))
def pack(m,dec=None):
    v=m.V; lo=v.min(0);hi=v.max(0); e=np.maximum(hi-lo,1e-6)
    b64=lambda a: base64.b64encode(a.tobytes()).decode()
    d=dict(lo=lo.round(5).tolist(),e=e.round(5).tolist(),n=len(v),
      p=b64(((v-lo)/e*65535).round().astype('<u2')), q=b64((m.N*127).round().astype('i1')), c=b64((np.clip(np.concatenate([m.C[:,:3]**(1/2.2),m.C[:,3:]],1),0,1)*255).round().astype('u1')),
      m=b64((np.clip(m.M/np.array([1,4]),0,1)*255).round().astype('u1')), i=b64(m.T.astype('<u2' if len(v)<65536 else '<u4')))
    if m.B.max()>0 or True: d['b']=b64(m.B.astype('u1')); d['w']=b64((np.clip(m.W,0,1)*255).round().astype('u1'))
    if dec: d['d']=dict(p=[round(float(x),4) for x in dec['v'].ravel()],q=[round(float(x),3) for x in dec['n'].ravel()],u=[round(float(x),4) for x in dec['uv'].ravel()],i=dec['t'].ravel().tolist())
    return d
