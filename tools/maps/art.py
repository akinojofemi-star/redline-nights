"""Textures for the baked maps: photographed skies (sun turned to the middle), plant atlases with clean edges, roof tiles,
water ripples. python3 art.py  (numpy + ffmpeg + cwebp; sources in ~/Documents/racing-heritage-assets)"""
import numpy as np,subprocess,os,json,glob
from concurrent.futures import ThreadPoolExecutor
H=os.path.expanduser('~/Documents/'); A=H+'racing-heritage-assets/'; G=H+'racing-heritage-godot/rn/real/'; W=H+'redline-nights/app/real/'
AT=A+'atlas/'   # (the rendered views, laid out 4 across: made here, kept out of the games)
for d in (G,W,AT): os.makedirs(d,exist_ok=True)
def hdr(p):
    f=open(p,'rb')
    while f.readline().strip(): pass
    h=f.readline().split(); hh,w=int(h[1]),int(h[3]); d=np.frombuffer(f.read(),np.uint8); o=np.zeros((hh,w,4),np.uint8); i=0
    for y in range(hh):
        i+=4
        for c in range(4):
            x=0
            while x<w:
                n=int(d[i]); i+=1
                if n>128: n-=128; o[y,x:x+n,c]=d[i]; i+=1
                else: o[y,x:x+n,c]=d[i:i+n]; i+=n
                x+=n
    return o[...,:3].astype(np.float32)*np.exp2(o[...,3].astype(np.float32)-136)[...,None]
def save(a,p,ff=()):
    a=np.clip(a,0,255).astype(np.uint8); n=a.shape[2]
    subprocess.run(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgba' if n==4 else 'rgb24','-s','%dx%d'%(a.shape[1],a.shape[0]),'-i','-',*ff,p],input=a.tobytes(),check=True)
def load(p,w,h): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',p,'-f','rawvideo','-pix_fmt','rgba','-'],capture_output=True,check=True).stdout,np.uint8).reshape(h,w,4).astype(np.float32)
# map: photo, colour balance, brightness, how fast highlights roll off, warmth along the horizon (0..1), glow added at the horizon (colour, strength, height deg), saturation
SKIES={'coast':('wasteland_clouds',(1.10,.97,.92),.5,.62,1,None,1),
 'city':('belfast_sunset',(.80,.62,1.05),.30,.7,.3,((1.0,.36,.30),.34,9),1.1),
 'canyon':('table_mountain_2',(1.12,.97,.82),.52,.6,1,None,1.05),
 'alpine':('qwantani_dusk_2',(.88,.94,1.12),.46,.6,0,None,1.05),
 'tokyo':('mud_road',(.50,.46,.92),.085,.4,0,((.85,.25,.62),.20,14),1.2),
 'jungle':('kloofendal_38d',(1.02,1.05,.90),.60,.7,.2,((.86,.92,.74),.42,16),.8),
 'volcano':('evening_road_01',(1.0,.34,.22),.10,.4,0,((1.0,.22,.05),.30,12),1.1),
 'arctic':('kloppenheim_06',(.34,.58,1.0),.05,.4,0,((.10,.34,.38),.16,12),1.1),
 'industrial':('drackenstein_quarry',(.95,.62,.46),.22,.55,.6,((1.0,.42,.14),.26,11),1.1),
 'eifel':('kloofendal_48d',(1,1,1),.50,.6,0,None,1),
 'sakura':('kloofendal_38d',(1.04,.98,1.03),.52,.65,0,((.98,.88,.92),.22,12),1),
 'desert':('table_mountain_1',(1.16,.98,.76),.55,.6,1,((1.0,.76,.48),.22,8),1),
 'autumn':('evening_road_01',(1.05,1.0,.92),.52,.6,.7,None,1),
 'tropic':('sunflowers',(.90,1.02,1.08),.52,.65,0,((.80,.95,1.0),.18,8),1.12),
 'savanna':('table_mountain_2',(1.30,.86,.62),.48,.55,1,((1.0,.52,.22),.32,13),1.15),
 'highland':('mud_road',(.93,.98,1.05),.46,.8,0,((.72,.76,.80),.30,12),.9),
 'bayou':('kloofendal_38d',(.42,.62,.70),.042,.4,0,((.12,.26,.20),.13,14),.9),
 'azure':('sunflowers',(1.04,1.0,.98),.50,.62,.15,None,1.05),
 'fjord':('drackenstein_quarry',(.96,1.0,1.08),.50,.65,.5,((.92,.84,.78),.16,9),1)}
INFO={}
def finish(m,v,up):
    w=v.shape[1]; hz=v[-14:].mean(0); k=np.ones(121)/121; hz=np.stack([np.convolve(np.r_[hz[-60:,c],hz[:,c],hz[:60,c]],k,'valid') for c in range(3)],1)
    save(v,G+f'sky_{m}.jpg',('-q:v','1','-qmin','1','-pix_fmt','yuvj444p')); save(v,W+f'sky_{m}.jpg',('-q:v','2','-qmin','1'))
    INFO[m]={'up':round(float(up),1),'sun':[int(q) for q in hz[w//2]],'side':[int(q) for q in (hz[w//4]+hz[3*w//4])/2],'back':[int(q) for q in hz[0]],'top':[int(q) for q in v[:60].mean((0,1))]}; print(m,INFO[m],flush=True)
def sky(m):
    n,bal,ex,ro,wa,gl,sat=SKIES[m]; a=hdr(glob.glob(f'{A}polyhaven/skies/{n}*_puresky.hdr')[0]); hh,w,_=a.shape; l=a.mean(2); y,x=np.unravel_index(np.argmax(l),l.shape)
    a=np.roll(a,w//2-x,1)[:hh//2]; v=a*np.array(bal,np.float32)*ex/np.median(a.mean(2)); l=v.mean(2,keepdims=True); v=v/(1+l*ro*1.5)   # (rolled off by brightness, so the glow round the sun keeps its colour)
    el=np.linspace(90,0,hh//2)[:,None,None]; az=np.abs(np.linspace(-180,180,w))[None,:,None]; wm=np.exp(-el/16)*(.35+.65*np.exp(-(az/75)**2))*wa   # evening: warm along the horizon, most of all under the sun
    v=v*(1+wm*(np.array([1.12,.86,.60])-1)); l=v.mean(2,keepdims=True); v=l+(v-l)*sat
    if gl: k=np.exp(-el/gl[2])*gl[1]*(.75+.25*np.exp(-(az/90)**2)); v=v*(1-k*.6)+np.array(gl[0],np.float32)*k
    finish(m,np.clip(v,0,1)**(1/2.2)*255,90-180*(y+.5)/hh)
def drawn():   # the two skies nobody can photograph: space over the Moon, and the 80s
    hh,w=1024,4096; el=np.linspace(90,0,hh)[:,None]; az=np.linspace(-180,180,w)[None,:]; r=np.random.default_rng(5)
    v=np.zeros((hh,w,3),np.float32); g=lambda s:sum(np.kron(r.normal(0,1,(hh//q+1,w//q+1)),np.ones((q,q)))[:hh,:w]*q**.5 for q in s)
    n=2600; yy=(np.arccos(r.uniform(0,1,n))/np.pi*2*hh).astype(int).clip(0,hh-2); xx=r.integers(0,w-1,n); b=r.uniform(.15,1,n)**3
    for c,k in enumerate((1,.96,1.05)): v[yy,xx,c]=np.maximum(v[yy,xx,c],b*k*r.uniform(.8,1.1,n))
    ex,ey=62,22; dx=(az-ex)*np.cos(np.radians(el)); dy=el-ey; R=7.5; q=np.hypot(dx,dy)/R; nz=np.sqrt(np.clip(1-q*q,0,1)); ux,uy=dx/R,dy/R; lit=np.clip((-ux*.75+uy*.35+nz*.62),0,1)**.8
    def noise(x,y,s,sd):
        o=np.zeros_like(x); 
        for i in range(5): 
            f=s*2**i; t=np.random.default_rng(sd+i).uniform(0,1,(64,64)); X,Y=(x*f)%64,(y*f)%64; i0,j0=X.astype(int),Y.astype(int); a,c=X-i0,Y-j0; a=a*a*(3-2*a); c=c*c*(3-2*c); i1,j1=(i0+1)%64,(j0+1)%64; o=o+(t[j0,i0]*(1-a)*(1-c)+t[j0,i1]*a*(1-c)+t[j1,i0]*(1-a)*c+t[j1,i1]*a*c)*.5**i
        return o/1.94
    X=np.arcsin(np.clip(ux,-1,1))*1.3+3; Y=uy*1.5+4; land=noise(X,Y,1.6,1); cl=noise(X*1.2+uy*1.3,Y*1.5,2.6,40); ld=np.clip((land-.53)*14,0,1)[...,None]; c=np.array([.02,.09,.30])*(1-ld)+np.array([.10,.17,.05])*ld; cc=np.clip((cl-.5)*5,0,1)[...,None]; c=c*(1-cc)+np.array([.86,.89,.94])*cc
    c=c*lit[...,None]*1.25+np.array([.12,.32,.9])*((1-nz)**3*lit)[...,None]*.8; k=np.clip((1-q)*60,0,1)[...,None]; v=v*(1-k)+c*k; halo=np.exp(-np.clip(q-1,0,9)*22)*(q>=1)*.35*np.clip(-ux*.75+uy*.35+.4,0,1); v+=halo[...,None]*np.array([.2,.45,1]); finish('moon',np.clip(v,0,1)**(1/2.2)*255,19)
    t=np.clip(el/90,0,1); st=[(0,(1.0,.20,.50)),(.05,(.86,.12,.52)),(.14,(.42,.05,.42)),(.32,(.12,.015,.24)),(.6,(.02,.004,.07)),(1,(.008,.0,.03))]; v=np.stack([np.interp(t,[a for a,_ in st],[b[c] for _,b in st]) for c in range(3)],2).repeat(w,1).astype(np.float32)
    s=b*(yy<hh*.86); [np.maximum.at(v[...,c],(yy,xx),s*k) for c,k in enumerate((.9,.8,1))]; R=17; cy=11.5; dx=az; dy=el-cy; q=np.hypot(dx,dy)/R; u=np.clip((dy/R+1)/2,0,1); c=np.stack([np.ones_like(u),.10+.72*u**1.1,.42*(1-u)+.10*u],-1); bars=(u<.62)*(((dy+R)%3.1)<(.35+1.7*(1-u/.62))*(u<.62)); k=(np.clip((1-q)*90,0,1)*(1-bars))[...,None]; v+=np.exp(-np.clip(q-1,0,9)*4.5)[...,None]*np.array([.9,.12,.42])*.35*(q>=1)[...,None]; v=v*(1-k)+c*k; finish('retro',np.clip(v,0,1)**(1/2.2)*255,11.5)
def snowed(n):   # the scanned firs again, with snow lying on what faces up
    big=512; q=AT; c=load(q+f'{n}_c.png',big*4,big*2); nn=load(q+f'{n}_n.png',big*4,big*2); up=nn[...,1]/127.5-1; r=np.random.default_rng(2).normal(0,1,(big*2//4,big)).repeat(4,0).repeat(4,1)[:big*2,:big*4]*.12
    k=np.clip((up+r+.18)*2.0,0,1)[...,None]*.93; o=c.copy(); o[...,:3]=c[...,:3]*(1-k)+np.array([232,240,252])*(.82+.18*np.clip(up,0,1)[...,None])*k; m=n.replace('fir','firs')
    save(o,q+m+'_c.png'); save(nn,q+m+'_n.png'); d=json.load(open(A+f'bake/{n}.json')); json.dump(d,open(A+f'bake/{m}.json','w'))
def atlas(j):
    n=os.path.basename(j)[:-5]; v=json.load(open(j))['views']; cs=512 if n[:3] in('tre','fir') else 256
    if n.startswith('firs'): return
    for k in 'cn':
        inp=sum([['-i',f'{A}bake/{n}_{k}_{i}.png'] for i in range(v)],[]); pre=''.join(f'[{i}]format=rgba,scale={cs}:{cs}:flags=area[a{i}];' for i in range(v))+''.join(f'[a{i}]' for i in range(v))+f'xstack=inputs={v}:layout='+'|'.join(f'{i%4*cs}_{i//4*cs}' for i in range(v))+'[x]'
        subprocess.run(['ffmpeg','-v','error','-y']+inp+['-filter_complex',pre,'-map','[x]','-frames:v','1',AT+f'{n}_{k}.png'],check=True)
def plant(j):
    n=os.path.basename(j)[:-5]; m=json.load(open(j)); big=n[:3] in('tre','fir'); rows=m['views']//4
    cs=512 if big else 256; T={}
    for k in 'cn':
        q=AT+f'{n}_{k}.png'; T[k]=load(q,cs*4,cs*rows)
    al=T['c'][...,3:]/255
    for k in 'cn':   # spread the plant's own colour out under the cutout, so edges and far-off copies don't go dark
        lv=[(T[k][...,:3]*al,al)]
        while lv[-1][0].shape[0]>4: c,a=lv[-1]; f=lambda z:(z[::2,::2]+z[1::2,::2]+z[::2,1::2]+z[1::2,1::2])/4; lv.append((f(c),f(a)))
        c,a=lv[-1]; c=c/np.maximum(a,1e-4)
        for c1,a1 in reversed(lv[:-1]): up=c.repeat(2,0).repeat(2,1); c=c1+up*(1-a1) if a1 is lv[0][1] else np.where(a1>1e-3,c1/np.maximum(a1,1e-4),up)
        o=np.concatenate([c,al*255 if k=='c' else np.full_like(al,255)],2); save(o,G+f'{n}_{k}.png')
        s=2 if big else 1; r=o.reshape(o.shape[0]//s,s,o.shape[1]//s,s,4).mean((1,3)) if s>1 else o
        t=f'/tmp/_pl_{n}_{k}.png'; save(r if k=='c' else r[...,:3],t); subprocess.run(['cwebp','-quiet','-q','72' if k=='c' else '60','-alpha_q','80','-exact',t,'-o',W+f'{n}_{k}.webp'],check=True); os.remove(t)
def tiles():   # terracotta roof tiles: rows of half-round tiles
    n=512; y,x=np.mgrid[0:n,0:n]/n; cols,rows=10,8; r=np.random.default_rng(3); v=(y*rows)%1; row=(y*rows).astype(int); u=(x*cols+(row%2)*.5)%1; col=(x*cols+(row%2)*.5).astype(int)%cols
    h=np.sqrt(np.maximum(0,1-(2*u-1)**2))*.8+v*.35; f=r.uniform(.72,1.12,(rows,cols))[row,col]; g=r.normal(0,1,(n//4,n//4)).repeat(4,0).repeat(4,1)*.03
    b=(f+g)*(.55+.45*np.clip(h*1.4,0,1))*np.where(v<.07,.5,1); c=np.stack([b*225,b*b*205,b*b*190],2); dx=(np.roll(h,1,1)-np.roll(h,-1,1))*n/60; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*n/60
    nn=np.stack([dx,dy,np.ones_like(dx)],2); nn/=np.linalg.norm(nn,axis=2,keepdims=True); return c,nn*127.5+127.5
def waves():   # seamless ripples from many wave trains: normal map
    n=512; y,x=np.mgrid[0:n,0:n]/n*2*np.pi; r=np.random.default_rng(8); dx=np.zeros((n,n)); dy=np.zeros((n,n))
    for _ in range(90):
        k=np.exp(r.uniform(np.log(3),np.log(60))); t=r.normal(0,.9); a,b=round(k*np.cos(t)),round(k*np.sin(t)); m=np.hypot(a,b) or 1; ph=r.uniform(0,6.28); amp=.5/m**.75
        dx+=amp*a*np.cos(a*x+b*y+ph)*.35; dy+=amp*b*np.cos(a*x+b*y+ph)*.35
    nn=np.stack([dx,dy,np.full_like(dx,3)],2); nn/=np.linalg.norm(nn,axis=2,keepdims=True); return nn*127.5+127.5
if __name__=='__main__':
    import sys
    what=sys.argv[1:] or ['sky','drawn','plants','rest']; os.makedirs(AT,exist_ok=True)
    if what[0]=='sky' or 'drawn' in what:
        ms=what[1:] if what[0]=='sky' and len(what)>1 and 'drawn' not in what else list(SKIES); J=os.path.join(os.path.dirname(os.path.abspath(__file__)),'skies.json')
        if os.path.exists(J): INFO.update(json.load(open(J)))
        with ThreadPoolExecutor(4) as p: list(p.map(sky,ms))
        if 'drawn' in what: drawn()
        json.dump(INFO,open(J,'w'),indent=1,sort_keys=True)
    if 'rest' in what:
        c,n=tiles(); w=waves()
        for d in (G,W): save(c,d+'roof_c.jpg',('-q:v','4')); save(n,d+'roof_n.jpg',('-q:v','4')); save(w,d+'waves_n.jpg',('-q:v','3'))
    if 'plants' in what:
        with ThreadPoolExecutor(4) as p: list(p.map(atlas,sorted(glob.glob(A+'bake/*.json'))))
        for n in ('fir1','fir2'): snowed(n)
        with ThreadPoolExecutor(4) as p: list(p.map(plant,sorted(glob.glob(A+'bake/*.json'))))
        m={os.path.basename(j)[:-5]:json.load(open(j)) for j in glob.glob(A+'bake/*.json')}
        for d in (G,W): json.dump(m,open(d+'plants.json','w'),sort_keys=True)
