import glob,numpy as np,sys
from PIL import Image
K=sorted({f.rsplit('_',1)[0] for f in glob.glob('/tmp/fl/*.png')}); R=[]
for k in K:
    F=np.stack([np.asarray(Image.open(f).convert('L'),float) for f in sorted(glob.glob(k+'_[0-9][0-9].png'))]) 
    a,b,c=F[:-2],F[1:-1],F[2:]; fl=np.minimum(np.abs(b-a),np.abs(b-c))*(((b-a)*(b-c))>0)   # 行って戻る変化
    m=(fl>22).sum(0); R.append((float((m>=3).mean()*100),float((m>=1).mean()*100),k.split('/')[-1],m))
    d=np.abs(np.diff(F.mean((1,2)))); R[-1]=R[-1]+(d.max(),)
R.sort(key=lambda r:-r[0])
for r in R[:14]: print(f'{r[2]:12s} 3回以上点滅 {r[0]:.3f}%  1回以上 {r[1]:.2f}%  画面全体の明るさ段差 {r[4]:.2f}')
W=[]
for r in R[:6]:
    h=np.clip(r[3]*50,0,255).astype(np.uint8); f=np.asarray(Image.open(sorted(glob.glob('/tmp/fl/'+r[2]+'_[0-9][0-9].png'))[7]).convert('RGB')); W.append(np.concatenate([f,np.stack([h]*3,-1)],1))
Image.fromarray(np.concatenate(W[:6],0)).save('/tmp/flick.png')
