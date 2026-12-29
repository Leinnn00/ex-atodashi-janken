from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
import math,sys,random
F=TTFont('tools/ttf/DelaGothicOne-Regular.ttf');gs=F.getGlyphSet();cm=F.getBestCmap();U=F['head'].unitsPerEm
def bounds(ch):
    b=BoundsPen(gs);gs[cm[ord(ch)]].draw(b);return b.bounds
def glyph(ch,cx,cy,h,sx=1,rot=0,skew=.0,ref=None):
    # 文字の見た目の中心を(cx,cy)に。h=1em相当の高さ
    x0,y0,x1,y1=bounds(ch) if ref is None else ref; s=h/U; a=math.radians(rot);c,si=math.cos(a),math.sin(a)
    mx,my=(x0+x1)/2,(y0+y1)/2
    # 画面座標: yは下向き
    A,B,C,D=s*sx*c+0,s*sx*si,(s*skew)*c+s*si,-( s*c)+s*skew*si
    e=cx-(A*mx+C*my);f=cy-(B*mx+D*my)
    p=SVGPathPen(gs,ntos=lambda v:('%.1f'%v).rstrip('0').rstrip('.'));gs[cm[ord(ch)]].draw(TransformPen(p,(A,B,C,D,e,f)));return p.getCommands()
SK=.13
G={}
# 1段目: EX 後出し / 2段目: じゃんけん SP
def width(ch,h,sx,rot,skew):
    b=BoundsPen(gs); x0,y0,x1,y1=bounds(ch); k=h/U; a=math.radians(rot); xs=[]
    for x,y in((x0,y0),(x1,y0),(x0,y1),(x1,y1)): X=(x-(x0+x1)/2)*k*sx+(y-(y0+y1)/2)*k*skew; Y=-(y-(y0+y1)/2)*k; xs.append(X*math.cos(a)-Y*math.sin(a))
    return max(xs)-min(xs)
def row(items,x,y,slope):
    # items: (字,高さ,横倍率,回転,上下ずれ,左との間隔)
    r=[]
    for ch,h,sx,rot,dy,gap in items:
        w=width(ch,h,sx,rot,SK); x+=gap; cx=x+w/2; r.append(glyph(ch,cx,y+slope*cx+dy,h,sx,rot,SK)); x+=w
    return r,x
SL=-.075
G['ex'],x=row([('E',286,.96,-3,0,0),('X',286,.92,-3,0,-14)],96,330,SL)
G['ato'],x=row([('後',384,.96,-4,-14,4),('出',392,.99,1,-8,16),('し',376,.96,4,2,20)],x,318,SL)
G['jan'],x=row([('じ',352,.92,-5,12,0),('ゃ',352,.92,3,40,-2),('ん',352,.92,-3,4,-6),('け',352,.94,2,2,8),('ん',346,.92,-2,4,8)],74,700,SL)
G['sp'],x=row([('S',290,.92,-3,-4,14),('P',290,.92,-3,-4,14)],x,694,SL); print('右端',x)
def ruby(txt,x0,y0,x1,y1,h,sx):
    n=len(txt);r=math.degrees(math.atan2(y1-y0,x1-x0));return [glyph(c,x0+(x1-x0)*i/(n-1),y0+(y1-y0)*i/(n-1)+(h*.16 if c in 'ャッ' else 0),h,sx,r,SK) for i,c in enumerate(txt)]
R={'ex':ruby('エクストリーム',120,152,510,123,68,.8),'sp':ruby('スペシャル',1868,384,2196,360,76,.9)}
W,H=2300,930
P=lambda L:' '.join(L)
NAVY='#1c0f52';DEEP='#0d0533'
o=[f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" class="logo" role="img" aria-label="EX(エクストリーム)後出しじゃんけんSP(スペシャル)">']
o.append('''<defs>
<linearGradient id="gY" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffbc2"/><stop offset=".42" stop-color="#ffe23d"/><stop offset=".43" stop-color="#ffc800"/><stop offset="1" stop-color="#ff8a00"/></linearGradient>
<linearGradient id="gR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc0c6"/><stop offset=".45" stop-color="#ff5d78"/><stop offset=".46" stop-color="#ff2f59"/><stop offset="1" stop-color="#d5074e"/></linearGradient>
<linearGradient id="gC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9ffff"/><stop offset=".46" stop-color="#4fe6ff"/><stop offset=".47" stop-color="#12b9f5"/><stop offset="1" stop-color="#1663e6"/></linearGradient>
<linearGradient id="gO" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ff4fa0"/><stop offset=".5" stop-color="#ffd23d"/><stop offset="1" stop-color="#2fe3d0"/></linearGradient></defs>''')
order=['jan','ato','ex','sp'];fill={'jan':'url(#gY)','ato':'url(#gR)','ex':'url(#gC)','sp':'url(#gC)'}
# 惑星の輪
def ring(front):
    # 楕円を前後に分ける
    a='M 50 600 A 1110 300 -8 0 0 2250 300' if front else 'M 50 600 A 1110 300 -8 0 1 2250 300'
    return f'<g class="lr"><path d="{a}" fill="none" stroke="{DEEP}" stroke-width="58" stroke-linecap="round"/><path d="{a}" fill="none" stroke="url(#gO)" stroke-width="34" stroke-linecap="round"/><path d="{a}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="6" stroke-linecap="round" transform="translate(0 -8)"/></g>'
o.append(ring(False))
st=lambda d,c,w,k='',ex='':f'<path class="{k}" d="{d}" fill="{c}" stroke="{c}" stroke-width="{w}" stroke-linejoin="round" {ex}/>'
for k in order: # 立体の側面
    d=P(G[k]);
    for i in range(9,-1,-1): o.append(st(d,DEEP if i>1 else '#2a1478',88 if k in('jan','ato') else 80,'l-'+k,f'transform="translate({i*1.1:.1f} {i*3.4:.1f})"'))
for k in order: o.append(st(P(G[k]),'#fff',58 if k in('jan','ato') else 50,'l-'+k))
for k in order: o.append(st(P(G[k]),NAVY,26,'l-'+k))
for k in order:
    o.append(f'<g class="l-{k}">')
    for d in G[k]: o.append(f'<path d="{d}" fill="{fill[k]}"/>')
    # 上側のつや
    for i,d in enumerate(G[k]): o.append(f'<clipPath id="c{k}{i}"><path d="{d}"/></clipPath><g clip-path="url(#c{k}{i})"><path d="{d}" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="9" transform="translate(5 6)" style="mix-blend-mode:normal"/><path d="{d}" fill="none" stroke="{fill[k]}" stroke-width="9" transform="translate(-1 -1)" opacity="0"/></g>')
    o.append('</g>')
for k in R:
    d=P(R[k]); o.append(f'<g class="l-{k} rb">'+st(d,DEEP,34,'','transform="translate(2 7)"')+st(d,NAVY,30)+f'<path d="{d}" fill="#fff"/></g>')
def star(x,y,r,c,rot=0):
    p=' '.join(f"{x+(r if i%2==0 else r*.48)*math.sin(math.radians(rot+i*36)):.1f},{y-(r if i%2==0 else r*.48)*math.cos(math.radians(rot+i*36)):.1f}" for i in range(10))
    return f'<polygon class="ls" points="{p}" fill="{c}" stroke="{NAVY}" stroke-width="16" stroke-linejoin="round" paint-order="stroke"/>'
o.append(star(1934,196,70,'#ffe23d',14)+star(2074,146,36,'#ff5d9a',-10)+star(58,440,38,'#4fe6ff',-16))
o.append('</svg>');open('assets/logo.svg','w').write('\n'.join(o));print(len('\n'.join(o))//1024,'KB')
