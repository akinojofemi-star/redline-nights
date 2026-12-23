import bpy,json,math,sys,glob,os
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
D=__import__('os').path.expanduser('~')+'/Documents/racing-heritage-godot/assets/cars/'; OUT={}
def r(v): return round(float(v),3)
for i in sys.argv[sys.argv.index('--')+1:]:
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    bpy.ops.import_scene.gltf(filepath=D+i+'.glb'); bpy.context.view_layer.update()
    b=bpy.data.objects.get(i+'_body') or max((o for o in bpy.data.objects if o.type=='MESH' and '_wheel_' not in o.name),key=lambda o:len(o.data.vertices)); me=b.data
    P=np.array([b.matrix_world@v.co for v in me.vertices]); G=np.stack([P[:,0],P[:,2],-P[:,1]],1) # game space x,y,z(front +)
    ms=[(m.name if m else '').split('.')[0] for m in me.materials]
    polys=[tuple(p.vertices) for p in me.polygons]; pm=[ms[p.material_index] for p in me.polygons]
    bv=BVHTree.FromPolygons([Vector(q) for q in G],polys)
    paint=np.array(sorted({v for p,m in zip(polys,pm) if m in('paint','black') for v in p})); GP=G[paint]
    zf,zr,hw=GP[:,2].max(),GP[:,2].min(),GP[np.abs(GP[:,1]-.6)<.2][:,0].max()
    def down(x,z):
        out=[]; y=3.0
        for _ in range(12):
            h=bv.ray_cast(Vector((x,y,z)),Vector((0,-1,0)))
            if h[0] is None: break
            out.append((h[0].y,abs(h[1].y),pm[h[2]])); y=h[0].y-.004
        return out
    zs=np.arange(zf-.03,zr+.02,-.02)
    def prof(x): return [(z,down(x,z)) for z in zs]
    Pf=prof(0.03)
    # windscreen base: first glass on top going back from the nose, past 15% of length
    L=zf-zr; ws=None; wt=None; rw=None
    for z,h in Pf:
        if not h: continue
        if ws is None:
            if h[0][2]=='glass' and z<zf-.12*L: ws=z
        elif wt is None:
            if h[0][2]!='glass' and z<ws-.25: wt=z
    if ws is None: ws=zf-.33*L
    if wt is None: wt=ws-.6
    ytop=max(h[0][0] for z,h in Pf if h and wt-.6<z<=wt+.05)
    for z,h in Pf:
        if z<wt-.5 and h and (h[0][2]=='glass' or h[0][0]<ytop-.10): rw=z; break
    if rw is None: rw=wt-.7
    rw=max(rw,zr+.4)
    # hood front: where the surface turns down (slope) or drops
    hf=zf
    for z,h in Pf:
        if h and h[0][1]>.8 and h[0][2] in('paint','black','trim'): hf=z; break
    # a wing: something at the rear with open air under it: a level ray from behind passes beneath it for 25 cm or more
    wing=None; cand=[]
    for y in np.arange(.62,1.45,.02):
        for x in (.12,.3,.45):
            zc=zr-.6; h=bv.ray_cast(Vector((x,y,zc)),Vector((0,0,1)))
            zhit=h[0].z if h[0] else 9
            # is there bodywork above this ray, behind where it lands?
            for z in np.arange(zr,min(zhit,zr+.7)-.06,.04):
                u=bv.ray_cast(Vector((x,y,z)),Vector((0,1,0)))
                if u[0] and u[0].y<y+.45: cand.append((x,round(float(y),2),z,u[0].y,zhit))
    if cand:
        ylo={}
        for x,y,z,uy,zh in cand: ylo.setdefault(x,[]).append((y,z,uy,zh))
        ub=min(uy for l in ylo.values() for *_,uy,zh in l); lb=min(y for l in ylo.values() for y,*_ in l)
        zz=[z for l in ylo.values() for y,z,uy,zh in l]
        if len(ylo)>=2 and ub-lb>.03: wing=[r(max(lb,ub-.06)-.0),r(max(zz)+.16),r(ub),len(cand)]
    def topz(x,z):
        h=[q for q in down(x,z) if q[1]>.3 and (not wing or q[0]<wing[2]-.005 or z>wing[1])]
        return h[0][0] if h else 0
    T=[(float(z),topz(.05,z)) for z in np.arange(zr+.0,zr+.5,.01)]; ym=max(t[1] for t in T[:35]); deck=next(([r(t[1]),r(t[0])] for t in T if t[1]>ym-.05),[.9,r(zr+.1)])
    dw=max([x for x in np.arange(.3,hw,.03) if topz(x,deck[1]+.05)>deck[0]-.07] or [.6]); deck.append(r(dw))
    if wing:
        a,b_=topz(.3,zr+.12),topz(.3,wing[1]-.02); wing=[wing[1],r(a),r(zr+.12),r(b_),wing[3]]
    lo=lambda m:G[m][:,1].min()
    def side(y,z):
        h=bv.ray_cast(Vector((2.5,y,z)),Vector((-1,0,0))); return h[0].x if h[0] else hw
    W={}
    for o in bpy.data.objects:
        if '_wheel_' in o.name and o.type=='MESH':
            n=[(m.name if m else '').split('.')[0] for m in o.data.materials]; w=o.matrix_world; c=w.translation
            V=np.array([w@v.co for v in o.data.vertices])-np.array(c); R=np.hypot(V[:,1],V[:,2]); sx=1 if c.x>0 else -1
            rv=sorted({v for p in o.data.polygons if n[p.material_index]=='rim' for v in p.vertices}); tv=sorted({v for p in o.data.polygons if n[p.material_index]=='tyre' for v in p.vertices})
            X=V[:,0]*sx
            W[o.name[-2:]]=[r(R.max()),r(np.percentile(R[rv],97)) if rv else 0,r(X.max()),r(X.min()),r(X[rv].max()) if rv else 0,r(np.percentile(X[tv],99)) if tv else 0,r(c.x*sx),r(-c.y),r(c.z)]
    zm=0.0
    lipmask=(GP[:,2]>zf-.35)&(np.abs(GP[:,0])<.5); yl=GP[lipmask][:,1].min()
    q_=GP[(np.abs(GP[:,1]-yl)<.09)&(np.abs(GP[:,0])<.5)][:,2]; zl=q_.max() if len(q_) else zf-.1
    q_=GP[(np.abs(GP[:,1]-yl-.05)<.12)&(GP[:,2]>zf-.55)][:,0]; lw=q_.max() if len(q_) else hw*.95
    rr=(GP[:,2]<zr+.3)&(np.abs(GP[:,0])<.5); yb=GP[rr][:,1].min(); q_=GP[(np.abs(GP[:,1]-yb)<.08)&(np.abs(GP[:,0])<.5)][:,2]; zb=q_.min() if len(q_) else zr+.05
    q_=GP[(np.abs(GP[:,2])<.6)][:,1]; ys=q_.min() if len(q_) else .2
    def ray(o,d,ys_,ax,pick):
        v=[]
        for y in ys_:
            h=bv.ray_cast(Vector((o[0],y,o[1])),Vector((d[0],0,d[1])))
            if h[0]: v.append((h[0].x,h[0].z)[ax])
        return r(pick(v)) if v else None
    fr=[0,.25,.5,.7,.85,.95]
    fo=[ray((max(.02,f*hw),zf+1),(0,-1),[yl+.03,yl+.07,yl+.12],1,max) for f in fr]
    ro=[ray((max(.02,f*hw),zr-1),(0,1),[yb+.03,yb+.08,yb+.14],1,min) for f in fr]
    z0,z1=[W[k][8] if 0 else 0 for k in ('RL','FL')]
    a1=W['FL'][8]; a0=W['RL'][8]
    a1=-(-a1); 
    zz1=max(W['FL'][7],W['RL'][7])-W['FL'][0]-.06 if 0 else None
    fz=bpy.data.objects[[o.name for o in bpy.data.objects if o.name.endswith('_wheel_FL')][0]].matrix_world.translation.y*-1; bz=bpy.data.objects[[o.name for o in bpy.data.objects if o.name.endswith('_wheel_RL')][0]].matrix_world.translation.y*-1
    sa,sb=bz+W['RL'][0]+.07,fz-W['FL'][0]-.07
    so=[[r(sa+(sb-sa)*k/4),ray((2.5,sa+(sb-sa)*k/4),(-1,0),[ys+.03,ys+.07,ys+.12],0,max)] for k in range(5)]
    OUT[i]=dict(fo=fo,ro=ro,so=so,zf=r(zf),zr=r(zr),hw=r(hw),ws=r(ws),hf=r(hf),wt=r(wt),rw=r(rw),top=r(ytop),deck=deck,wing=wing,lip=[r(yl),r(zl),r(lw)],bot=[r(yb),r(zb)],sk=[r(ys),r(side(ys+.05,0.0))],wh=W)
    print('KIT',i,json.dumps(OUT[i]))
