"""Drawn textures: lit city fronts (facadeNight: windows in masonry; facadeCity: a glass curtain wall) and granite setts for the
cobbled roads. python3 city_art.py (numpy + ffmpeg). Each front is 16 x 16 windows, all drawn lit: the shader picks which are on."""
import numpy as np,subprocess,os
H=os.path.expanduser('~/Documents/'); G=H+'racing-heritage-godot/'; W=H+'redline-nights/app/tex/'
import sys; GT=G+sys.argv[1]   # the desktop game's texture folder
R=np.random.default_rng(7)
def save(a,p,s):
    a=np.clip(a*255,0,255).astype(np.uint8)
    if a.ndim==2: a=np.repeat(a[...,None],3,2)
    subprocess.run(['ffmpeg','-v','error','-y','-f','rawvideo','-pix_fmt','rgb24','-s','%dx%d'%(a.shape[1],a.shape[0]),'-i','-','-vf','scale=%d:%d:flags=area'%(s,s),'-q:v','3',p],input=a.tobytes(),check=True)
def blur(a,n):
    for ax in (0,1):
        a=sum(np.roll(a,i,ax) for i in range(-n,n+1))/(2*n+1)
    return a
def noise(N,c):
    k=R.random((c,c)); y=np.arange(N)*c/N; i=y.astype(int); f=y-i; f=f*f*(3-2*f); j=(i+1)%c
    a=k[i]*(1-f[:,None])+k[j]*f[:,None]; return a[:,i]*(1-f)+a[:,j]*f
def fbm(N,c,o=5): return sum(noise(N,c*2**i)*.5**(i+1) for i in range(o) if c*2**i<=N)
def normal(h,k):
    dx=(np.roll(h,-1,1)-np.roll(h,1,1))*k; dy=(np.roll(h,-1,0)-np.roll(h,1,0))*k; z=1/np.sqrt(dx*dx+dy*dy+1)
    return np.stack([-dx*z*.5+.5,dy*z*.5+.5,z*.5+.5],2)
def out(n,c,nm,r,e=None,small=1024,big=2048):
    for d,s in ((W,small),(GT,big)):
        save(c,d+n+'_c.jpg',s); save(nm,d+n+'_n.jpg',s); save(r,d+n+'_r.jpg',s//2)
        if e is not None: save(e,d+n+'_e.jpg',s)
N=2048;C=128;yy,xx=np.mgrid[0:C,0:C]/C
def front(name,glass):
    c=np.zeros((N,N,3));e=np.zeros((N,N,3));r=np.zeros((N,N));h=np.zeros((N,N))
    grime=fbm(N,8);fine=fbm(N,64,4)
    wall=(.25 if not glass else .16)*(.8+.4*grime+.25*(fine-.5))
    x0,x1,y0,y1=(.17,.83,.16,.74) if not glass else (.03,.97,.05,.86)   # (y down from the ceiling)
    for j in range(16):
        for i in range(16):
            S=np.s_[j*C:(j+1)*C,i*C:(i+1)*C]; win=(xx>x0)&(xx<x1)&(yy>y0)&(yy<y1)
            u=(xx-x0)/(x1-x0);v=(yy-y0)/(y1-y0)
            mul=np.zeros_like(win)
            if glass: mul|=abs(u-.5)<.012; mul|=(v>.80)&(v<.825)
            else: mul|=abs(u-.5)<.022; mul|=(v>.24)&(v<.275)
            fr=~win; frame=win&((u<.035)|(u>.965)|(v<.04)|(v>.96)); gl=win&~mul&~frame
            # the room: a bright ceiling with its lamps, darker toward the floor, furniture and people against the light, blinds or curtains
            room=(.95-.62*v)*(.82+.18*np.cos((u-.5)*2.6)); 
            for q in range(R.integers(1,4)): a=R.random()*.8+.1; room+=.55*np.exp(-((u-a)/.07)**2-((v-.06)/.035)**2)
            back=np.zeros_like(room)
            for q in range(R.integers(2,6)): a=R.random();w=R.uniform(.04,.16);t=R.uniform(.45,.9); back=np.maximum(back,((abs(u-a)<w)&(v>t))*R.uniform(.45,.85))
            if R.random()<.5: a,w,t=R.random(),R.uniform(.08,.2),R.uniform(.1,.3); back=np.maximum(back,((abs(u-a)<w)&(v>t)&(v<t+.28))*R.uniform(.2,.5))
            room*=1-back
            k=R.random()
            if k<.3: d=R.uniform(.2,.75); room=np.where(v<d,(.52+.12*np.sin(v*150))*(.9-.2*v),room)        # blinds
            elif k<.55 and not glass: d=R.uniform(.12,.34); cu=(u<d)|(u>1-d); room=np.where(cu,.5+.14*np.sin(u*90),room) # curtains
            e[S]=(np.clip(room,0,1.3)*gl)[...,None]*np.array([1,.97,.93])
            col=np.where(fr,0,0)[...,None]*np.ones(3)
            sky=.055+.05*(1-v)
            col=np.stack([sky*.75,sky*.92,sky*1.25],2)*gl[...,None]+(np.array([.09,.09,.10])*((frame|mul)&win)[...,None])
            if glass:
                sp=yy>=y1; col=col+(sp[...,None]*np.array([.10,.13,.17])+((xx<=x0)|(xx>=x1)|(yy<=y0))[...,None]*np.array([.30,.31,.34]))*(fr[...,None])
            else:
                w=wall[S]; sill=((yy>y1)&(yy<y1+.045)&(xx>x0-.03)&(xx<x1+.03)); lint=(yy<y0)&(yy>y0-.05)&(xx>x0-.02)&(xx<x1+.02)
                run=np.exp(-((yy-y1-.045)/.12).clip(0))*(yy>y1+.045)*(xx>x0)*(xx<x1)*.22      # (dirt washed down below the sill)
                pan=(abs(xx-.0)<.012)|(abs(xx-1)<.012)|(abs(yy-.985)<.010)                     # (panel joints)
                w=w*(1-run)*np.where(pan,.6,1)*np.where(sill,1.22,1)*np.where(lint,1.1,1); col=np.where(fr[...,None],w[...,None]*np.array([1,.965,.93]),col)
            c[S]=col; r[S]=np.where(gl,.12,np.where(win,.4,.62 if not glass else .32))
            hh=np.where(gl,0,np.where(win,.25,1.0));
            if not glass: hh=hh+sill*.5+lint*.2-pan*.25
            h[S]=hh
    out(name,np.clip(c,0,1)**(1/2.2),normal(blur(h,2),2.2),r,np.clip(e,0,1)**(1/2.2))
front('facadeNight',False);front('facadeCity',True)
# granite setts in a running bond: 12 across the tile, 24 rows
N=2048;nx,ny=12,24
Y,X=np.mgrid[0:N,0:N]/N; row=np.floor(Y*ny).astype(int); fx=X*nx+(row%2)*.5; col=np.floor(fx).astype(int)%nx
jx=R.uniform(-.035,.035,(ny,nx));jy=R.uniform(-.05,.05,(ny,nx)); tone=R.uniform(.72,1.18,(ny,nx)); hue=R.uniform(-1,1,(ny,nx)); tilt=R.uniform(-1,1,(ny,nx,2)); lift=R.uniform(.8,1,(ny,nx))
u=(fx%1)-.5-jx[row,col];v=(Y*ny%1)-.5-jy[row,col]; wob=(fbm(N,24)-.5)*.12
du=(np.abs(u)+wob)/.455;dv=(np.abs(v)+wob)/.42; d=(np.clip(du,0,9)**6+np.clip(dv,0,9)**6)**(1/6)
top=1/(1+np.exp((d-.965)*34)); dome=np.clip(1-d**3*.35,0,1); grain=fbm(N,128,4)
h=top*(dome*lift[row,col]+.10*(tilt[row,col,0]*u+tilt[row,col,1]*v)+.07*(grain-.5))
base=.235*tone[row,col]*(.82+.36*grain)*(.9+.2*fbm(N,4)); wear=.92+.16*dome
t=hue[row,col]*.05; stone=np.stack([base*(1+t),base,base*(1.03-t)],2)*wear[...,None]; joint=np.array([.085,.080,.075])*(.7+.6*grain[...,None])
c=stone*top[...,None]+joint*(1-top[...,None])
out('setts',np.clip(c,0,1)**(1/2.2),normal(blur(h,1),5.0),np.clip(.9-.32*top*dome+.1*(grain-.5),0,1))
