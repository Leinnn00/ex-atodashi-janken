import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from sdf import *
OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../assets/models.json')
SS=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
SH=(.19,.695,0);EL=(.31,.565,.015);WR=(.385,.455,.03);HA=(.425,.385,.045)
HP=(.1,.36,0);AN=(.125,.14,0)
def limb(b1,b2,a,b,lo,hi):
    a=A(*a);b=A(*b);d=b-a
    def f(p):
        q=p*np.sign(np.where(np.abs(p[:,:1])<1e-9,1,p[:,:1]))**np.array([1,0,0]) if False else p.copy(); q[:,0]=np.abs(q[:,0])
        t=((q-a)@d)/(d@d); return np.full(len(p),b1),np.full(len(p),b2),SS(lo,hi,t)
    return f
HX=(0,1.07,0)
def common(m,suit,glove,boot,sole,belt,arm=None,thumb=True,trim=None):
    arm=arm or suit; trim=trim or glove
    torso=lambda p:smin(ell(p,(0,.49,0),(.212,.185,.178)),ell(p,(0,.655,0),(.165,.15,.14)),.09)
    m.torso=torso
    m.add('torso',torso,(-.3,.25,-.3),(.3,.86,.3),suit,0,tris=1500,rough=.5)
    m.add('belt',lambda p:smax(torso(p)-.016,np.abs(p[:,1]-.452)-.034,.02),(-.3,.38,-.3),(.3,.53,.3),belt,0,h=.01,tris=900,rough=.4)
    m.mirror('leg',lambda p:cone(p,HP,AN,.092,.078),(-.02,.04,-.14),(.26,.5,.14),suit,limb(6,7,HP,AN,.3,.75),limb(8,9,HP,AN,.3,.75),h=.017,tris=1200,rough=.5)
    bt=lambda p:smax(smin(ell(p,(.128,.085,.045),(.092,.088,.142)),cone(p,(.125,.13,-.005),(.125,.19,-.005),.088,.092),.05),-(p[:,1]-.022),.015)
    m.mirror('boot',bt,(.0,-.02,-.16),(.27,.3,.24),boot,7,9,h=.011,tris=950,rough=.35)
    m.mirror('sole',lambda p:smax(ell(p,(.128,.06,.045),(.1,.1,.152)),np.abs(p[:,1]-.024)-.024,.014),(.0,-.02,-.16),(.27,.08,.24),sole,7,9,h=.01,tris=420,rough=.6)
    m.mirror('cuffb',lambda p:tor(p,(.125,.215,-.005),(0,1,0),.083,.022),(-.0,.16,-.13),(.26,.27,.13),trim,7,9,h=.01,tris=420,rough=.4)
    m.mirror('arm',lambda p:smin(cone(p,SH,EL,.078,.066),cone(p,EL,WR,.066,.062),.03),(.05,.33,-.14),(.5,.82,.16),arm,limb(2,3,SH,WR,.38,.68),limb(4,5,SH,WR,.38,.68),h=.0155,tris=1300,rough=.5)
    def hand(p):
        d=sph(p,HA,.088)
        q=ell(rot(p,HA,(0,0,1),.5),(HA[0],HA[1]-.028,HA[2]+.004),(.082,.09,.07)); d=smin(d,q,.04)
        if thumb: d=smin(d,cone(p,(HA[0]-.03,HA[1]+.012,HA[2]+.055),(HA[0]-.06,HA[1]-.022,HA[2]+.09),.034,.03),.025)
        return d
    m.mirror('hand',hand,(.26,.24,-.09),(.57,.52,.2),glove,3,5,h=.01,tris=700,rough=.38)
    ax=A(*WR)-A(*EL)
    m.mirror('cuff',lambda p:tor(p,(WR[0]+.012,WR[1]-.016,WR[2]+.004),ax,.062,.024),(.25,.33,-.1),(.52,.55,.17),trim,3,5,h=.01,tris=420,rough=.4)
    return m
def pack_on(m,c1,c2,em):
    m.add('bag',lambda p:box(p,(0,.62,-.185),(.135,.135,.07),.05),(-.2,.42,-.3),(.2,.8,-.05),c1,0,h=.012,tris=500,rough=.4)
    m.mirror('tank',lambda p:cone(p,(.075,.53,-.255),(.075,.69,-.255),.05,.05),(.0,.44,-.34),(.16,.78,-.17),c2,0,0,h=.011,tris=360,rough=.3)
    m.mirror('jet',lambda p:cyl(p,(.075,.465,-.255),(0,1,0),.022,.036,.01),(.0,.42,-.33),(.16,.51,-.19),em,0,0,h=.009,tris=220,rough=.5,em=1.3)

def sora():
    m=Model(); W='#fff6ea';R='#ff4a5e';D='#2b2350'
    common(m,W,R,R,W,R,trim='#ffc62e'); pack_on(m,R,W,'#ffd64a')
    H=HX; face=lambda p:smin(ell(p,(0,1.05,.035),(.325,.3,.312)),ell(p,(0,.94,.08),(.26,.17,.23)),.08); m.face=face
    m.add('face',face,(-.4,.7,-.36),(.4,1.42,.42),'#ffdfc6',1,tris=1500,rough=.55,aok=.4)
    shell=lambda p:smin(ell(p,(0,1.09,-.03),(.415,.39,.385)),ell(p,(0,.9,-.03),(.33,.2,.3)),.1)
    # 前の開口部(横長の丸窓)
    opn=lambda p:np.where(p[:,2]>-.05,sell(p*A(1,1,0)+A(0,0,.0),(0,1.03,0),(.33,.285,.3),2.5),9)
    hel=lambda p:smax(smax(shell(p),-(shell(p)+.06),.01),-opn(p),.03)
    m.add('helm',hel,(-.5,.62,-.5),(.5,1.55,.45),R,1,h=.0135,tris=3600,rough=.22)
    rim=lambda p:smax(np.sqrt((opn(p)-.012)**2+(shell(p)+.0)**2)-.034,-p[:,2],.01)
    m.add('rim',rim,(-.42,.68,-.06),(.42,1.4,.5),W,1,h=.0115,tris=2400,rough=.3)
    # 前髪
    def hair(p):
        d=9
        for x,y,x2,y2,r in [(-.17,1.3,-.225,1.11,.062),(-.06,1.33,-.11,1.165,.07),(.06,1.33,.03,1.175,.07),(.16,1.31,.165,1.14,.068),(.235,1.22,.27,1.03,.045),(-.25,1.2,-.285,1.01,.04)]:
            z=np.sqrt(max(0,1-(x2/.33)**2-((y2-1.05)/.33)**2))*.325+.03
            d=smin(d,cone(p,(x,y,.21),(x2,y2,z),r,.014),.03) if np.ndim(d) else cone(p,(x,y,.21),(x2,y2,z),r,.014)
        return smin(d,ell(p,(0,1.15,.03),(.33,.262,.305)),.03)*1.0
    hh=lambda p:smax(smax(hair(p),-(p[:,1]-1.0),.01),shell(p)+.058,.012)
    m.add('hair',hh,(-.42,.95,-.32),(.42,1.47,.45),'#3a2a6b',1,h=.012,tris=1900,rough=.5)
    ear=lambda p:cyl(p,(.405,1.04,-.02),(1,.08,0),.035,.118,.03)
    m.mirror('ear',ear,(.33,.88,-.18),(.49,1.2,.14),W,1,1,h=.011,tris=520,rough=.3)
    m.mirror('ear2',lambda p:cyl(p,(.44,1.043,-.02),(1,.08,0),.018,.07,.014),(.38,.94,-.12),(.5,1.15,.08),'#ffc62e',1,1,h=.009,tris=300,rough=.3)
    m.add('stalk',lambda p:cone(p,(0,1.45,-.05),(.0,1.56,-.06),.026,.018),(-.06,1.4,-.12),(.06,1.62,.02),W,10,h=.008,tris=160,rough=.4)
    def star(p):
        q=p-A(0,1.655,-.06); return ext(star2(q[:,0],q[:,1],.115,.52),q[:,2],.04,.022)
    m.add('star',star,(-.15,1.5,-.13),(.15,1.8,.01),'#ffd02e',10,h=.008,tris=700,rough=.25,em=.35)
    m.add('badge',lambda p:ext(star2(p[:,0],p[:,1]-.6,.066,.52),p[:,2]-.158+(p[:,1]-.6)*.22,.02,.01),(-.08,.52,.09),(.08,.69,.22),'#ffc62e',0,h=.007,tris=340,rough=.3)
    m.bones=dict(x1=(0,1.45,-.05)); m.dec=m.decal(face,0,.995,.29,.205,.38)
    return m
def pomu():
    m=Model(); Y='#ffcf3a';W='#fffaf0';O='#ff8a2b';T='#1fb8b0'
    common(m,T,W,O,W,O,arm=Y,trim=O)
    head=lambda p:smin(ell(p,(0,1.06,0),(.4,.355,.35)),ell(p,(0,.95,.03),(.37,.22,.32)),.12); m.face=head
    m.add('head',head,(-.5,.62,-.45),(.5,1.5,.45),Y,1,tris=2200,rough=.6)
    muz=lambda p:smax(ell(p,(0,.925,.2),(.2,.135,.185)),-(p[:,2]-.02),.02)
    full=lambda p:smin(head(p),muz(p),.03); m.face=full
    m.add('muz',muz,(-.27,.74,-.02),(.27,1.1,.45),W,1,h=.0115,tris=900,rough=.65)
    m.add('nose',lambda p:ell(p,(0,.985,.372),(.036,.026,.026)),(-.06,.94,.32),(.06,1.03,.42),'#ff6f7d',1,h=.007,tris=260,rough=.25)
    # 耳: 片方は立ち、片方は途中で折れる
    def e1(p): q=p*A(1,1,1); return smin(cone(q,(.17,1.34,-.03),(.225,1.6,-.05),.082,.112),cone(q,(.225,1.6,-.05),(.25,1.84,-.05),.112,.074),.06)
    f1=lambda p:smax(e1(p),np.abs(p[:,2]+.045)-.062,.05)
    m.add('ear1',f1,(.0,1.2,-.18),(.42,2.0,.1),Y,10,h=.0125,tris=2200,rough=.6)
    i1=lambda p:ell(rot(p,(.225,1.64,.012),(0,0,1),-.12),(.225,1.64,.012),(.058,.175,.022))
    m.add('ear1i',i1,(.02,1.2,-.07),(.4,1.98,.08),'#ff9db0',10,h=.009,tris=700,rough=.65)
    def e2(p): return smin(cone(p,(-.17,1.34,-.03),(-.25,1.62,-.05),.085,.105),cone(p,(-.26,1.64,-.045),(-.42,1.5,.05),.1,.062),.045)
    m.add('ear2',e2,(-.56,1.2,-.2),(.0,1.8,.18),Y,11,h=.0125,tris=2200,rough=.6)
    # ゴーグル
    band=lambda p:smax(np.abs(head(p)-.004)-.014,np.abs((p[:,1]-1.24)+p[:,2]*.1)-.03,.012)
    m.add('band',band,(-.46,1.12,-.42),(.46,1.36,.42),'#5b3b8c',1,h=.0115,tris=1100,rough=.5)
    def gog(p,k): 
        c=(.115,1.235,.278); return cyl(p,c,(.32,.42,1),.045,.1,.02) if k==0 else cyl(p,(c[0]+.012,c[1]+.016,c[2]+.038),(.32,.42,1),.02,.074,.012)
    m.mirror('gog',lambda p:gog(p,0),(.0,1.1,.18),(.25,1.38,.4),W,1,1,h=.0105,tris=520,rough=.3)
    m.mirror('gogl',lambda p:gog(p,1),(.02,1.12,.22),(.25,1.38,.42),'#ff7a1f',1,1,h=.0095,tris=360,rough=.08,em=.12)
    m.add('scarf',lambda p:smin(tor(p,(0,.765,.01),(0,1,-.08),.185,.062),ell(p,(.1,.72,.19),(.075,.06,.05)),.03),(-.3,.64,-.28),(.3,.88,.3),O,0,h=.012,tris=900,rough=.7)
    m.add('scarf2',lambda p:smax(cone(p,(.11,.7,.2),(.15,.53,.235),.045,.062),np.abs(p[:,2]-.215-(.7-p[:,1])*.15)-.022,.015),(.0,.42,.12),(.27,.78,.32),O,0,h=.01,tris=400,rough=.7)
    m.add('tail',lambda p:sph(p,(0,.44,-.205),.085),(-.12,.32,-.32),(.12,.56,-.09),W,0,h=.012,tris=300,rough=.8)
    m.add('btn',lambda p:ell(p,(0,.6,.155),(.03,.03,.02)),(-.05,.55,.11),(.05,.65,.19),W,0,h=.007,tris=160)
    m.bones=dict(x1=(.17,1.34,-.03),x2=(-.17,1.34,-.03)); m.dec=m.decal(full,0,1.03,.33,.19,.42)
    return m
def gaga():
    m=Model(); B='#1f9dff';W='#f4fbff';D='#1b2450';Y='#ffd02e'
    common(m,W,B,B,D,B,arm='#8fa6c9',trim=Y)
    m.add('plate',lambda p:smax(m.torso(p)-.022,sell(p,(0,.61,.14),(.11,.085,.12),3.4),.012),(-.16,.48,.02),(.16,.74,.24),B,0,h=.01,tris=600,rough=.3)
    m.add('core',lambda p:ell(p,(0,.61,.178),(.038,.038,.022)),(-.07,.54,.13),(.07,.68,.22),'#7dfcff',0,h=.007,tris=260,rough=.3,em=1.8)
    H=(0,1.075,0)
    head=lambda p:sell(p,H,(.43,.335,.35),4.2)
    scr=lambda p:sell(p,(0,1.06,.12),(.345,.245,.262),4.6); m.face=scr
    bez=lambda p:smax(head(p),-sell(p,(0,1.06,.36),(.362,.262,.2),4.6),.022)
    m.add('head',bez,(-.52,.68,-.44),(.52,1.47,.44),B,1,h=.0135,tris=3000,rough=.25)
    m.add('scr',scr,(-.42,.74,-.2),(.42,1.38,.46),'#141a3d',1,tris=1500,rough=.12,ao=False)
    band=lambda p:smax(head(p)-.014,np.abs(p[:,2]+.1)-.045,.015)
    m.add('band',band,(-.52,.68,-.2),(.52,1.48,.0),W,1,h=.0125,tris=1500,rough=.35)
    m.mirror('bolt',lambda p:cyl(p,(.445,1.06,-.02),(1,0,0),.05,.1,.026),(.36,.92,-.15),(.53,1.2,.11),Y,1,1,h=.0105,tris=480,rough=.3)
    m.mirror('bolt2',lambda p:cyl(p,(.5,1.06,-.02),(1,0,0),.024,.052,.014),(.45,.98,-.1),(.56,1.14,.06),W,1,1,h=.008,tris=260,rough=.3)
    m.add('ant0',lambda p:cyl(p,(0,1.42,-.03),(0,1,0),.03,.085,.02),(-.12,1.36,-.15),(.12,1.48,.09),Y,1,h=.009,tris=300,rough=.3)
    m.add('ant1',lambda p:cone(p,(0,1.42,-.03),(0,1.6,-.03),.02,.017),(-.04,1.38,-.08),(.04,1.64,.02),'#8fa6c9',10,h=.007,tris=160,rough=.3)
    m.add('ant2',lambda p:sph(p,(0,1.66,-.03),.066),(-.1,1.56,-.12),(.1,1.76,.06),'#ff5a7a',10,h=.009,tris=420,rough=.2,em=1.1)
    m.mirror('sho',lambda p:sph(p,(.2,.7,0),.098),(.08,.58,-.12),(.32,.82,.12),B,2,4,h=.01,tris=420,rough=.3)
    m.bones=dict(x1=(0,1.42,-.03)); m.dec=m.decal(scr,0,1.06,.32,.225,.48)
    return m
def nene():
    m=Model(); V='#8a4dff';L='#d9c2ff';P='#fff3ff';K='#ff6fc4'
    common(m,V,L,K,P,K,arm=L,trim=P,thumb=True)
    # ふんわりしたスカート状のすそ
    def skirt(p):
        a=np.arctan2(p[:,0],p[:,2]); r=np.hypot(p[:,0],p[:,2]); w=.016*np.cos(a*8); y=p[:,1]
        pr=.17+np.clip(.5-y,0,1)*.62; pr=pr+w*np.clip((.5-y)*8,0,1)
        return smax((r-pr)*.8,np.abs(y-.405)-.075-w*.5,.03)
    m.add('skirt',skirt,(-.36,.28,-.36),(.36,.54,.36),P,0,h=.0115,tris=1700,rough=.5)
    face=lambda p:smin(ell(p,(0,1.02,.0),(.335,.31,.31)),ell(p,(0,.92,.05),(.27,.18,.24)),.08); m.face=face
    m.add('face',face,(-.42,.68,-.38),(.42,1.4,.42),'#fbeaff',1,tris=1500,rough=.5,aok=.35)
    def cap(p):
        a=np.arctan2(p[:,0],p[:,2]); q=p-A(0,1.17,-.02); r=np.hypot(q[:,0],q[:,2]); w=.02*np.cos(a*9)
        d=ell(p,(0,1.155,-.02),(.49,.38,.465))
        base=1.12+np.clip(q[:,2],0,1)*.12
        c=smax(d,-(p[:,1]-base-w*np.clip(r*3-.6,0,1)),.05)
        return smax(c,-ell(p,(0,1.09,.0),(.41,.19,.4)),.03)
    S=[(0,1.53,.0,.1),(.25,1.42,.22,.085),(-.26,1.4,.21,.095),(.02,1.36,.4,.055),(.39,1.3,-.12,.09),(-.4,1.3,-.1,.075),(.13,1.47,-.27,.095),(-.19,1.42,-.33,.075),(0,1.27,-.47,.085),(.44,1.24,.16,.05),(-.46,1.23,.12,.045)]
    def spots(v,c):
        e=1-SS(1.12,1.22,v[:,1]-np.clip(v[:,2]+.02,0,1)*.12); return c*(1-e[:,None]*.6)+hexc(K)*e[:,None]*.6
    m.add('spots',lambda p:smax(np.abs(cap(p)-.002)-.007,un(*[sph(p,(x,y,z),r) for x,y,z,r in S]),.006),(-.62,1.1,-.6),(.62,1.64,.56),'#ffd8f6',1,h=.0085,tris=5200,rough=.25)
    m.add('cap',cap,(-.6,.98,-.58),(.6,1.62,.54),V,1,h=.0125,tris=4200,rough=.2,grad_col=spots)
    def strand(x,z,l,b,ph):
        def f(p):
            q=p.copy(); t=np.clip((1.15-p[:,1])/l,0,1); q[:,0]-=x+np.sin(t*5+ph)*.028*t; q[:,2]-=z
            r=.056*(1-t*.45)+.012*np.cos(t*18); d=np.hypot(q[:,0],q[:,2])-r
            return smax(d*.8,np.abs(p[:,1]-1.15+l/2)-l/2,.04)
        return f
    for nm,x,z,l,bn in [('t1',.37,.06,.42,10),('t2',.36,-.1,.52,10),('t3',-.37,.06,.42,11),('t4',-.36,-.1,.52,11),('t5',.16,-.31,.5,11),('t6',-.16,-.31,.5,10),('t7',0,-.34,.42,1)]:
        m.add(nm,strand(x,z,l,bn,x*9),(x-.12,1.1-l,z-.11),(x+.12,1.2,z+.11),K if nm in('t1','t3','t7') else L,bn,h=.011,tris=420,rough=.35)
    m.add('gem',lambda p:ell(p,(0,.655,.155),(.034,.044,.026)),(-.06,.59,.1),(.06,.72,.2),'#7dfcff',0,h=.007,tris=260,rough=.1,em=1.2)
    m.bones=dict(x1=(.36,1.15,0),x2=(-.36,1.15,0)); m.dec=m.decal(face,0,.965,.31,.2,.38)
    return m
def mc():
    m=Model(); W='#fdf8ff';D='#231a4f';Y='#ffcf2e';P='#ff4f86';C='#2fe0cf'
    bd=lambda p:ell(p,(0,.62,0),(.5,.46,.46))
    scr=lambda p:smax(ell(p,(0,.62,0),(.512,.472,.472)),sell(p,(0,.66,.4),(.36,.255,.3),3.4),.02); m.face=lambda p:ell(p,(0,.62,0),(.512,.472,.472))
    m.add('body',lambda p:smax(bd(p),-sell(p,(0,.66,.44),(.385,.28,.2),3.4),.02),(-.6,.08,-.55),(.6,1.15,.55),W,0,h=.016,tris=2600,rough=.25)
    m.add('scr',scr,(-.42,.36,.05),(.42,.98,.55),D,0,h=.013,tris=1300,rough=.1,ao=False)
    m.add('rim',lambda p:smax(np.sqrt((sell(p*A(1,1,0),(0,.66,0),(.385,.28,1),3.4))**2+(bd(p)+.0)**2)-.028,-p[:,2],.01),(-.48,.32,-.03),(.48,1.02,.55),Y,0,h=.012,tris=1800,rough=.3)
    # シルクハット
    hat=lambda p:smin(cyl(p,(0,1.06,-.04),(0,1,-.0),.025,.33,.024),cone(p,(0,1.1,-.04),(0,1.36,-.04),.2,.225)*1.0,.03)
    hatc=lambda p:smax(hat(p),p[:,1]-1.45,.03)
    m.add('hat',hatc,(-.42,.95,-.44),(.42,1.52,.36),P,1,h=.014,tris=1700,rough=.4)
    m.add('hatb',lambda p:tor(p,(0,1.16,-.04),(0,1,0),.205,.03,1.5),(-.3,1.08,-.32),(.3,1.25,.24),Y,1,h=.011,tris=800,rough=.3)
    for k,(x,c) in enumerate([(-.1,C),(0,'#fff27a'),(.1,'#7fb6ff')]):
        z=np.sqrt(.232**2-x*x)-.04; m.add('lamp%d'%k,lambda p,x=x,z=z:sph(p,(x,1.3,z),.034),(x-.05,1.25,z-.05),(x+.05,1.35,z+.05),c,1,h=.008,tris=220,rough=.2,em=1.6)
    # 蝶ネクタイ
    bow=lambda p:un(smin(ell(rot(p,(.13,.235,.4),(0,0,1),.18),(.13,.235,.385),(.115,.08,.045)),ell(rot(p,(-.13,.235,.4),(0,0,1),-.18),(-.13,.235,.385),(.115,.08,.045)),.02),ell(p,(0,.235,.415),(.045,.05,.05)))
    m.add('bow',bow,(-.3,.1,.3),(.3,.37,.5),P,0,h=.01,tris=1100,rough=.4)
    m.mirror('side',lambda p:cyl(p,(.5,.62,0),(1,0,0),.045,.13,.03),(.4,.46,-.16),(.58,.78,.16),C,0,0,h=.012,tris=560,rough=.3)
    m.add('jet',lambda p:smin(tor(p,(0,.17,0),(0,1,0),.2,.055),tor(p,(0,.13,0),(0,1,0),.14,.05),.04),(-.32,.04,-.32),(.32,.28,.32),Y,0,h=.013,tris=1000,rough=.3)
    m.add('jetl',lambda p:tor(p,(0,.09,0),(0,1,0),.12,.035),(-.2,.03,-.2),(.2,.15,.2),C,0,h=.01,tris=500,rough=.3,em=2.2)
    m.bones=dict(); m.dec=m.decal(m.face,0,.66,.34,.235,.52); return m
# 手袋: 指を1本ずつ作る
def glove(kind,col='#fffdf8',cuff='#ff4f86'):
    m=Model()
    palm=lambda p:sell(p,(0,.05,0),(.27,.28,.15),2.7)
    def finger(p,x,z0,L,sp,curl,r):
        # 付け根(x,.28)から上へ。curlで手のひら側へ巻く
        d=None;q=A(x,.24,z0);a=0;dirx=sp;n=3;seg=L/n;prev=q
        for k in range(n):
            a+=curl*(1.0 if k else .62); dv=A(np.sin(dirx)*np.cos(a),np.cos(dirx)*np.cos(a),np.sin(a)); nx=prev+dv*seg*(1.0 if curl<.3 else .86)
            c=cone(p,tuple(prev),tuple(nx),r*(1-.04*k),r*(1-.04*(k+1))); d=c if d is None else np.minimum(d,smin(d,c,.02)); prev=nx
        return d
    F=[(-.2,.26,-.17),(-.068,.32,-.045),(.068,.33,.06),(.2,.29,.19)] # 小指,薬指,中指,人差し指
    R=[.066,.074,.077,.077]
    def hand(p):
        d=palm(p)
        for i,(x,L,s) in enumerate(F):
            up = kind=='pa' or (kind=='cho' and i>=2)
            sp = s*(1.25 if kind=='pa' else (2.0 if i==3 else -1.6)) if up else 0
            c=finger(p,x*(1.0 if up else .92),.0 if up else .03,L*(1.28 if up else 1.0),sp,.03 if up else 1.25,R[i]*(1 if up else 1.13)); d=smin(d,c,.028 if up else .018)
        if kind=='pa': t=smin(cone(p,(.18,-.04,.02),(.34,.08,.05),.095,.08),cone(p,(.34,.08,.05),(.45,.2,.05),.08,.07),.03)
        elif kind=='cho': t=smin(cone(p,(.2,-.06,.06),(.17,.07,.22),.09,.075),cone(p,(.17,.07,.22),(-.05,.13,.25),.075,.066),.03)
        else: t=smin(cone(p,(.21,-.04,.06),(.2,.1,.23),.09,.08),cone(p,(.2,.1,.23),(-.04,.13,.29),.08,.068),.03)
        return smin(d,t,.035)
    m.add('hand',hand,(-.45,-.35,-.28),(.66,.9,.46),col,0,h=.0135,tris=4600,rough=.42)
    m.add('cuff',lambda p:tor(p,(0,-.265,0),(0,1,0),.165,.075,1.0),(-.3,-.38,-.3),(.3,-.16,.3),cuff,0,h=.013,tris=900,rough=.4)
    m.add('cuff2',lambda p:cyl(p,(0,-.36,0),(0,1,0),.07,.15,.03),(-.2,-.48,-.2),(.2,-.26,.2),'#ffcf2e',0,h=.013,tris=400,rough=.35)
    m.bones={}; m.dec=None; return m
def daruma():
    m=Model(); R='#f02a45'; W='#fff3df'; G='#ffc62e'; K='#2a1740'
    b0=lambda p:smin(ell(p,(0,.98,0),(.98,.92,.94)),ell(p,(0,.5,0),(.9,.5,.86)),.25)
    body=lambda p:smax(b0(p),-(p[:,1]-.06),.12)
    op=lambda p:np.where(p[:,2]>0,sell(p*A(1,1,0),(0,1.12,0),(.66,.5,1),2.5),9)
    m.add('body',lambda p:smax(body(p),-smax(op(p),-(body(p)+.1),.02),.03),(-1.15,-.1,-1.1),(1.15,2.05,1.1),R,0,h=.032,tris=5200,rough=.28)
    m.add('face',lambda p:smax(body(p)+.075,op(p)-.02,.02),(-.8,.5,.1),(.8,1.8,1.0),W,0,h=.026,tris=2200,rough=.5)
    m.add('rim',lambda p:smax(np.sqrt((op(p)-.01)**2+(body(p)+.0)**2)-.055,-p[:,2],.01),(-.85,.5,.0),(.85,1.8,1.12),G,0,h=.024,tris=2600,rough=.25)
    fz=lambda x,y:np.sqrt(max(0,1-(x/.98)**2-((y-.98)/.92)**2))*.94-.07
    def stroke(pts,r0,r1,mir):
        def f(p):
            q=p.copy()
            if mir: q[:,0]=np.abs(q[:,0])
            d=None
            for i in range(len(pts)-1):
                (x,y),(u,v)=pts[i],pts[i+1]; a=r0+(r1-r0)*i/(len(pts)-1); b=r0+(r1-r0)*(i+1)/(len(pts)-1)
                c=cone(q,(x,y,fz(x,y)),(u,v,fz(u,v)),a,b); d=c if d is None else smin(d,c,.03)
            return d
        return f
    m.add('brow',stroke([(.1,1.36),(.27,1.47),(.45,1.45),(.56,1.32)],.075,.04,True),(-.75,1.15,.3),(.75,1.65,1.1),K,0,h=.02,tris=1300,rough=.5)
    m.add('beard1',stroke([(.09,.86),(.26,.8),(.42,.86),(.5,.98)],.055,.025,True),(-.7,.65,.3),(.7,1.1,1.1),K,0,h=.02,tris=1100,rough=.5)
    m.add('mouth',stroke([(.0,.735),(.1,.745),(.17,.78)],.036,.02,True),(-.3,.62,.4),(.3,.9,1.1),'#d8203f',0,h=.016,tris=500,rough=.4)
    m.add('nose',lambda p:ell(p,(0,.97,fz(0,.97)+.02),(.09,.065,.07)),(-.16,.85,.6),(.16,1.1,1.1),'#ffb08a',0,h=.018,tris=300,rough=.5)
    m.mirror('ear',lambda p:cyl(p,(.98,1.1,0),(1,.05,0),.09,.26,.05),(.8,.75,-.35),(1.15,1.45,.35),G,0,0,h=.024,tris=700,rough=.25)
    m.mirror('ear2',lambda p:cyl(p,(1.08,1.105,0),(1,.05,0),.05,.14,.03),(.98,.9,-.2),(1.2,1.3,.2),W,0,0,h=.018,tris=380,rough=.3)
    m.add('top',lambda p:smin(cyl(p,(0,1.88,0),(0,1,0),.05,.2,.03),cone(p,(0,1.9,0),(0,2.08,0),.05,.04),.03),(-.3,1.78,-.3),(.3,2.2,.3),G,0,h=.02,tris=600,rough=.3)
    m.add('lamp',lambda p:sph(p,(0,2.17,0),.12),(-.16,2.0,-.16),(.16,2.32,.16),'#7dfcff',0,h=.018,tris=400,rough=.2,em=1.4)
    # 金の模様(体の曲面に沿わせる)
    for sd in (1,-1):
        m.add('ln%d'%sd,lambda p,sd=sd:smax(np.abs(body(p)-.004)-.018,np.abs(np.hypot(p[:,0]-sd*1.25,p[:,1]-.55)-.62)-.035,.012),(-1.05 if sd<0 else .3,.05,-.98),(-.3 if sd<0 else 1.05,1.3,.98),G,0,h=.022,tris=1500,rough=.25)
    def star(p):
        return smax(np.abs(body(p)-.006)-.022,star2(p[:,0],p[:,1]-1.1,.46,.5),.012)
    m.add('star',lambda p:np.where(p[:,2]<0,star(p),9),(-.55,.55,-1.05),(.55,1.65,-.4),G,0,h=.022,tris=1200,rough=.25)
    m.add('belly',lambda p:np.where(p[:,2]>0,smax(np.abs(body(p)-.006)-.02,star2(p[:,0],p[:,1]-.36,.17,.5),.01),9),(-.24,.14,.6),(.24,.58,1.05),G,0,h=.016,tris=600,rough=.25)
    m.bones={}; m.dec=None; return m
if __name__=='__main__':
    want=sys.argv[1:]; R=json.load(open(OUT)) if os.path.exists(OUT) else {}
    L=dict(sora=sora,pomu=pomu,gaga=gaga,nene=nene,mc=mc,gu=lambda:glove('gu'),cho=lambda:glove('cho'),pa=lambda:glove('pa'),daruma=daruma)
    for k,f in L.items():
        if want and k not in want: continue
        m=f(); m.build(floor=0 if k in('sora','pomu','gaga','nene') else None); R[k]=pack(m,m.dec); R[k]['x']={a:list(b) for a,b in m.bones.items()}
        print(k,len(m.V),'頂点',len(m.T),'面',len(json.dumps(R[k]))//1024,'KB',flush=True)
    os.makedirs(os.path.dirname(OUT),exist_ok=True); json.dump(R,open(OUT,'w'),separators=(',',':'))
