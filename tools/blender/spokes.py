# wheels whose spokes were left in the body (so they stood still while the tyre turned): move them into the wheel
import bpy,sys,bmesh,math
from mathutils import Vector
S='/private/tmp/claude-501/s/590411572450/scratchpad/'; ns={'__name__':'x'}; B=__import__('os').path.expanduser('~')+'/Documents/redline-nights/tools/blender/'
for f in ['carlib.py','sfab.py','texsplit.py','newcar.py']: exec(compile(open(B+f).read(),f,'exec'),ns)
ns['OUT']=S+'nc_cars/out'
SRC=__import__('os').path.expanduser('~')+'/Documents/racing-heritage-godot/assets/cars/'
for i in sys.argv[sys.argv.index('--')+1:]:
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    bpy.ops.import_scene.gltf(filepath=SRC+i+'.glb')
    body=bpy.data.objects[i+'_body']; bpy.context.view_layer.update()
    for w in ('FL','FR','RL','RR'):
        o=bpy.data.objects.get(f'{i}_wheel_{w}'); wi=o.matrix_world.inverted()@body.matrix_world
        P=[v.co for v in o.data.vertices]
        # (blender space: axle along x; radius in y-z)
        R=max(math.hypot(p.y,p.z) for p in P); sx=1 if o.matrix_world.translation.x>0 else -1; face=max(p.x*sx for p in P)
        bm=bmesh.new(); bm.from_mesh(body.data); bm.faces.ensure_lookup_table()
        inside=set()
        for f in bm.faces:
            c=wi@f.calc_center_median()
            if math.hypot(c.y,c.z)<R*.80 and c.x*sx>-.02 and c.x*sx<face+.06: inside.add(f.index)
        # pieces, joined where their corners touch
        key={}; par={}
        def find(a):
            while par[a]!=a: par[a]=par[par[a]]; a=par[a]
            return a
        for n in inside:
            par[n]=n
        for n in inside:
            for v in bm.faces[n].verts:
                k=tuple(round(x,4) for x in v.co)
                if k in key: par[find(n)]=find(key[k])
                else: key[k]=n
        g={}
        for n in inside: g.setdefault(find(n),[]).append(n)
        mv=[]; rep=[]
        for fs in g.values():
            pts=[wi@v.co for n in fs for v in bm.faces[n].verts]; reach=max(p.x*sx for p in pts); rad=max(math.hypot(p.y,p.z) for p in pts)
            if reach>face-.034 and rad<R*.84: mv+=fs; rep.append((len(fs),round(reach,3),round(rad/R,2)))
        if i=='giulia' and not mv: mv=[n for n in inside if (wi@bm.faces[n].calc_center_median()).x*sx>face-.055]; rep=[(len(mv),0,0)]
        print('SPOKES',i,w,'face',round(face,3),'moved',len(mv),'of',len(inside),sorted(rep,reverse=True)[:5])
        bm.free()
        if not mv: continue
        bpy.ops.object.select_all(action='DESELECT'); body.select_set(True); bpy.context.view_layer.objects.active=body
        for p in body.data.polygons: p.select=False
        for v in body.data.vertices: v.select=False
        for e in body.data.edges: e.select=False
        for n in mv: body.data.polygons[n].select=True
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_mode(type='FACE'); bpy.ops.mesh.separate(type='SELECTED'); bpy.ops.object.mode_set(mode='OBJECT')
        new=[x for x in bpy.context.selected_objects if x!=body][0]
        bpy.ops.object.select_all(action='DESELECT'); new.select_set(True); o.select_set(True); bpy.context.view_layer.objects.active=o; bpy.ops.object.join()
    ns['export'](i)
