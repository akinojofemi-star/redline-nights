import bpy,sys,types,builtins,os,traceback,contextlib,io,json,math
from mathutils import Vector
S='/private/tmp/claude-501/s/590411572450/scratchpad/'
B=__import__('os').path.expanduser('~')+'/Documents/redline-nights/tools/blender/'
ns={'__name__':'sf'}
for f in ['carlib.py','sfab.py','texsplit.py','newcar.py']: exec(compile(open(B+f).read(),f,'exec'),ns)
exec(open(S+'cars_rules.py').read())
ns['RAW_DIR']=__import__('os').path.expanduser('~')+'/Documents/racing-heritage-assets/cars-raw/'; ns['save_raw']=lambda i:None; ns['OUT']=S+'nc_cars/out'
HD={'paint':46000,'black':24000,'trim':24000,'chrome':10000,'glass':12000,'light_head':6000,'light_tail':6000}
def clip(rules,pat,k):
    import re,numpy as np
    seal=bpy.data.materials.new('trim_seal'); seal.use_nodes=True
    b=next(n for n in seal.node_tree.nodes if n.type=='BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value=(.01,.01,.012,1)
    obs=[o for o in bpy.data.objects if o.type=='MESH']; P=[]; F=[]
    allp=np.concatenate([np.array([o.matrix_world@v.co for v in o.data.vertices]) for o in obs if len(o.data.vertices)])
    for oi,o in enumerate(obs):
        cl=[ (m.material.name.lower() if m.material else '') for m in o.material_slots]
        for p in o.data.polygons:
            n=cl[p.material_index] if cl else ''
            if re.search(pat,n): P+= [o.matrix_world@o.data.vertices[v].co for v in p.vertices]
            if ns['classify'](n,rules)=='wheel': F.append((oi,p.index))
    P=np.array(P); ax=1 if np.ptp(allp[:,1])>np.ptp(allp[:,0]) else 0; sx=1-ax
    c=(P.min(0)+P.max(0))/2; hubs=[]
    for a in (0,1):
        for b_ in (0,1):
            Q=P[((P[:,0]>c[0])==a)&((P[:,1]>c[1])==b_)]
            lo,hi=Q.min(0),Q.max(0); hubs.append(((lo+hi)/2,(hi[2]-lo[2])/2,lo[sx],hi[sx]))
    print('hubs',[(h[0].round(2).tolist(),round(float(h[1]),3)) for h in hubs]); n=0
    for oi,pi in F:
        o=obs[oi]; q=o.matrix_world@o.data.polygons[pi].center
        if not any(math.hypot(q[ax]-h[0][ax],q[2]-h[0][2])<h[1]*k and h[2]-.07<q[sx]<h[3]+.07 for h in hubs):
            sl=o.data.materials.find('trim_seal')
            if sl<0: o.data.materials.append(seal); sl=len(o.data.materials)-1
            o.data.polygons[pi].material_index=sl; n+=1
    print('clipped',n)
SH_={"giulia":.1}
FR={'m3e46':.80,'f40':.78,'giulia':.80,'m3e30':.80}
def outward(i):
    # glass is drawn one-sided: turn each pane's winding outward (away from the cabin's middle)
    import bmesh
    o=bpy.data.objects[i+'_body']; me=o.data; ms=[m.name.split('.')[0] for m in me.materials]; g=ms.index('glass')
    bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm,faces=[f for f in bm.faces if f.material_index==g]); bm.faces.ensure_lookup_table(); seen=set(); fl=[]
    for f in bm.faces:
        if f.material_index!=g or f.index in seen: continue
        st=[f]; seen.add(f.index); isl=[]
        while st:
            a=st.pop(); isl.append(a)
            for e in a.edges:
                for b in e.link_faces:
                    if b.index not in seen and b.material_index==g: seen.add(b.index); st.append(b)
        sc=0
        for a in isl:
            c=a.calc_center_median(); d=Vector((c.x,c.y*.6,c.z-.55)); sc+=a.normal.dot(d)*a.calc_area()
        if sc<0: fl+=isl
    for a in fl: a.normal_flip()
    print('GLASSFLIP',i,len(fl),len(seen)); bm.to_mesh(me); bm.free(); me.update()
def post(i,spike):
    outward(i)
    import numpy as np,bmesh
    from mathutils import Matrix
    W={o.name[-2:]:o for o in bpy.data.objects if '_wheel_' in o.name}
    for k,o in W.items():
        co=np.array([v.co for v in o.data.vertices]); c=co-co.mean(0); w,v=np.linalg.eigh(c.T@c); a=v[:,0]; a=a*np.sign(a[0]); yaw=math.atan2(a[1],a[0])
        if .01<abs(yaw)<.7:
            o.data.transform(Matrix.Rotation(-yaw,4,'Z')); print('straighten',k,round(math.degrees(yaw),1))
            if abs(yaw)>.06:
                body=bpy.data.objects[i+'_body'].data; h=o.location.copy(); R1=max(math.hypot(q.co.y,q.co.z) for q in o.data.vertices); V=body.vertices; ms=[m.name.split('.')[0] for m in body.materials]
                inn=[math.hypot(q.co.y-h.y,q.co.z-h.z)<R1*.75 and q.co.x*h.x>0 and abs(q.co.x)>abs(h.x)-.2 for q in V]
                ids={q for p in body.polygons if ms[p.material_index]!='glass' and all(inn[q] for q in p.vertices) for q in p.vertices}; M_=Matrix.Rotation(-yaw,4,'Z')
                for q in ids: V[q].co=M_@(V[q].co-h)+h-Vector((SH_.get(i,.045)*(1 if h.x>0 else -1),0,0))
        co=np.array([v.co for v in o.data.vertices]); m=(co.min(0)+co.max(0))/2
        if abs(yaw)>.01: o.data.transform(Matrix.Translation(Vector((-m[0],0,0))))
        if i in FR:
            R0=max(math.hypot(v.co.y,v.co.z) for v in o.data.vertices); ms=[m.name.split('.')[0] for m in o.data.materials]
            for p in o.data.polygons:
                vr=max(math.hypot(o.data.vertices[q].co.y,o.data.vertices[q].co.z) for q in p.vertices); p.material_index=ms.index('tyre' if vr>R0*FR[i] else 'rim')
    for l,r in (('FL','FR'),('RL','RR')):
        x=(W[l].location.x-W[r].location.x)/2; y=(W[l].location.y+W[r].location.y)/2; z=(W[l].location.z+W[r].location.z)/2
        W[l].location=(x,y,z); W[r].location=(-x,y,z)
    me=bpy.data.objects[i+'_body'].data; ms=[m.name.split('.')[0] for m in me.materials]
    if i=='m3g80':
        for p in me.polygons:
            c=p.center
            if ms[p.material_index] in ('trim','black') and c.y>1.75 and .72<c.z<.93 and .35<abs(c.x)<.95: p.material_index=ms.index('light_tail')
    if i=='exige':
        for p in me.polygons:
            c=p.center
            if ms[p.material_index] in ('chrome','light_head') and c.z>.72 and abs(c.x)<.75 and -1.1<c.y<.3: p.material_index=ms.index('black' if 'black' in ms else 'glass')
    if i=='m3e46':
        me=bpy.data.objects[i+'_body'].data; ms=[m.name.split('.')[0] for m in me.materials]; C=me.color_attributes['Col']; n=0; ti=ms.index('trim')
        for p in me.polygons:
            if ms[p.material_index] in ('trim','chrome') and any(math.hypot(p.center.y-w.location.y,p.center.z-w.location.z)<.52 and math.hypot(p.center.y-w.location.y,p.center.z-w.location.z)>.24 for w in W.values()) and abs(p.center.x)<.86 and .28<p.center.z:
                p.material_index=ti; n+=1
                for l in p.loop_indices: C.data[l].color=(.006,.006,.008,1)
        print('liner',n)
    if spike:
        o=bpy.data.objects[i+'_body']; me=o.data; ms=[m.name.split('.')[0] for m in me.materials]
        mx=max(abs(me.vertices[v].co.x) for p in me.polygons if ms[p.material_index]=='paint' for v in p.vertices); bm=bmesh.new(); bm.from_mesh(me)
        dead=[f for f in bm.faces if ms[f.material_index]=='trim' and (max(abs(v.co.x) for v in f.verts)>mx-.01 or max(e.calc_length() for e in f.edges)>spike)]
        print('spikes',len(dead)); bmesh.ops.delete(bm,geom=dead,context='FACES'); bm.to_mesh(me); bm.free()
def shot(i):
    sc=bpy.context.scene; sc.render.engine='BLENDER_WORKBENCH'; sh=sc.display.shading; sh.light='STUDIO'; sh.color_type='MATERIAL'; sh.show_cavity=True
    sc.render.resolution_x=640; sc.render.resolution_y=360; sc.display.render_aa='8'
    cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera=cam; cam.data.lens=55
    for k,p in (('a',(3.6,-5.2,1.9)),('b',(-3.6,5.2,1.9)),('c',(7.6,0,1.0)))+((('d',(2.6,-1.4,.5)),('e',(2.6,1.4,.5))) if os.environ.get('Z') else ()):
        cam.location=p; cam.rotation_euler=(Vector((0,{'d':-1.35,'e':1.35}.get(k,0),.55 if k<'d' else .35))-Vector(p)).to_track_quat('-Z','Y').to_euler(); sc.render.filepath=S+f'nc_cars/img/{i}_{k}.png'; bpy.ops.render.render(write_still=True)
for i in sys.argv[sys.argv.index('--')+1:]:
    try:
        ns['load_raw'](i); bpy.context.view_layer.update(); rules,kw=R[i]; kw=dict(kw)
        drop=kw.pop('drop',None); sc=kw.pop('scale',0); spike=kw.pop('spike',0); ref=kw.pop('ref',None)
        if sc:
            for o in bpy.data.objects:
                if o.parent is None: o.scale*=sc; o.location*=sc
            bpy.context.view_layer.update()
        if kw.pop('preweld',0):
            import bmesh
            for o in bpy.data.objects:
                if o.type=='MESH':
                    bm=bmesh.new(); bm.from_mesh(o.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.0003); bm.to_mesh(o.data); bm.free()
        if ref: clip(rules,*ref)
        for o in [o for o in bpy.data.objects if o.name.startswith('Icosphere')]: bpy.data.objects.remove(o)
        for m in bpy.data.materials: m.name=m.name
        w_=kw.pop("weld",None)
        if w_ is not None: ns["per_class_decimate"].__defaults__=(ns["BUDGET"],w_)
        rep=ns['build'](i,rules,budget=HD,wheel_faces=5000,**kw); post(i,spike); ns['export'](i); shot(i)
        print('OK',i,rep['dims'],rep['classes'],{k[-2:]:v[0] for k,v in rep['wheels'].items()},rep['split'],rep['glb']//1024)
    except Exception: print('FAIL',i,traceback.format_exc()[-500:])
