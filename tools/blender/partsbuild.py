# The customiser's own parts, modelled from scratch: five wheels (axle along x, face toward +x at x=0, rim radius 1) and two spoilers
# (x -1..1 = the boot's half width, y up, z forward, origin on the boot edge). Blender is z up: game (x,y,z) = (x,z,-y)
import bpy,math,bmesh,sys
from mathutils import Vector
OUT='/private/tmp/claude-501/s/590411572450/scratchpad/parts.glb'
for o in list(bpy.data.objects): bpy.data.objects.remove(o)
M={}
def mat(n,c):
    m=bpy.data.materials.new(n); m.diffuse_color=(*c,1); m.use_nodes=True
    b=next(x for x in m.node_tree.nodes if x.type=='BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value=(*c,1); M[n]=m
for n,c in (('rim',(.6,.62,.66)),('dark',(.02,.02,.025)),('alu',(.8,.8,.82)),('carbon',(.03,.03,.035)),('paint',(.8,.2,.05))): mat(n,c)
G=lambda x,y,z:Vector((x,-z,y))
class B:
    def __init__(s): s.v=[];s.f=[];s.m=[]
    def quad(s,a,b,c,d,m): i=len(s.v); s.v+=[a,b,c,d]; s.f.append((i,i+1,i+2,i+3)); s.m.append(m)
    def loft(s,rings,m,closed=True,caps=True):
        n=len(rings[0]); i=len(s.v)
        for r in rings: s.v+=r
        for k in range(len(rings)-1):
            for j in range(n if closed else n-1): a=i+k*n+j; b=i+k*n+(j+1)%n; s.f.append((a,b,b+n,a+n)); s.m.append(m)
        if caps and closed: s.f.append(tuple(range(i+n-1,i-1,-1))); s.m.append(m); e=i+(len(rings)-1)*n; s.f.append(tuple(range(e,e+n))); s.m.append(m)
    def obj(s,name,ang=35):
        me=bpy.data.meshes.new(name); names=sorted(set(s.m)); me.from_pydata(s.v,[],s.f)
        for n in names: me.materials.append(M[n])
        for p,m in zip(me.polygons,s.m): p.material_index=names.index(m)
        bm=bmesh.new(); bm.from_mesh(me); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); bmesh.ops.recalc_face_normals(bm,faces=bm.faces); bm.to_mesh(me); bm.free()
        o=bpy.data.objects.new(name,me); bpy.context.collection.objects.link(o); bpy.context.view_layer.objects.active=o; o.select_set(True)
        for p in me.polygons: p.use_smooth=True
        bpy.ops.object.shade_smooth_by_angle(angle=math.radians(ang)); o.select_set(False); return o
SEG=48
def lathe(b,prof,m,seg=SEG):   # prof: [(x, r)] turned round the axle
    rings=[[G(x,r*math.cos(a),r*math.sin(a)) for x,r in prof] for a in [2*math.pi*k/seg for k in range(seg)]]
    n=len(prof); i=len(b.v)
    for r in rings: b.v+=r
    for k in range(seg):
        for j in range(n-1): p=i+k*n+j; q=i+((k+1)%seg)*n+j; b.f.append((p,p+1,q+1,q)); b.m.append(m)
def spoke(b,a0,pts,m):   # pts: [(r, angle offset, half width, x front, thickness)]
    rings=[]
    for r,da,w,x,t in pts:
        a=a0+da; c,s=math.cos(a),math.sin(a); u=Vector((0,c,s)); v=Vector((0,-s,c)); q=[]
        for dv,dx in ((-w,-t),(-w,-.02),(-w*.72,0),(w*.72,0),(w,-.02),(w,-t)):
            p=u*r+v*dv; q.append(G(x+dx,p.y,p.z))
        rings.append(q)
    b.loft(rings,m)
def barrel(b,lip,dish,m='rim'):  # outer lip, stepped inner barrel, dark well behind the spokes
    lathe(b,[(-.95,.985),(-.02,1.0),(0,.985),(-.005,.985-lip),(-.05,.965-lip),(-dish,.93-lip)],m); lathe(b,[(-dish,.93-lip),(-.9,.86)],'dark')
    lathe(b,[(-.62,.70),(-.60,.68),(-.60,.30),(-.70,.28)],'alu',32)   # brake disc
    lathe(b,[(-.93,.88),(-.93,.02)],'dark',24)
def hub(b,x,r,m,nuts=5):
    lathe(b,[(x-.25,r*1.05),(x-.03,r),(x,r*.9),(x-.01,r*.45),(x+.015,r*.4),(x+.02,.001)],m,24)
    for k in range(nuts):
        a=2*math.pi*(k+.5)/nuts; c=G(0,math.cos(a)*r*.68,math.sin(a)*r*.68)
        rr=[[c+G(x+dx,q*math.cos(t),q*math.sin(t)) for t in [2*math.pi*j/6 for j in range(6)]] for dx,q in ((-.02,.026),(.025,.024))]; b.loft(rr,'dark')
T=2*math.pi
# 1 five-spoke: broad concave blades
b=B(); barrel(b,.035,.42); hub(b,-.2,.2,'rim')
for k in range(5): spoke(b,T*k/5,[(.12,0,.10,-.2,.2),(.35,0,.105,-.19,.18),(.65,0,.10,-.12,.15),(.88,0,.13,-.05,.12),(.965,0,.17,-.04,.10)],'rim')
b.obj('wheel1')
# 2 mesh: crossing thin spokes
b=B(); barrel(b,.06,.42); hub(b,-.16,.2,'rim')
for k in range(10):
    for d in (-1,1): spoke(b,T*k/10,[(.16,0,.032,-.16,.12),(.5,d*.10,.028,-.14,.1),(.93,d*.314,.034,-.06,.09)],'rim')
b.obj('wheel2')
# 3 split ten: five pairs of slim spokes
b=B(); barrel(b,.03,.42); hub(b,-.18,.19,'rim')
for k in range(5):
    for d in (-1,1): spoke(b,T*k/5,[(.12,d*.16,.045,-.18,.18),(.4,d*.13,.043,-.15,.15),(.72,d*.17,.042,-.09,.12),(.965,d*.24,.055,-.04,.1)],'rim')
b.obj('wheel3')
# 4 deep dish six: a wide polished lip, short fat spokes set back
b=B(); lathe(b,[(-.95,.985),(-.02,1.0),(0,.985),(-.01,.955),(-.10,.93),(-.34,.80)],'alu'); lathe(b,[(-.34,.80),(-.36,.76),(-.9,.74)],'dark'); lathe(b,[(-.93,.88),(-.93,.02)],'dark',24); lathe(b,[(-.335,.815),(-.32,.80),(-.335,.77),(-.38,.76)],'rim'); hub(b,-.3,.2,'rim',6)
for k in range(6): spoke(b,T*k/6,[(.12,0,.10,-.3,.2),(.4,0,.095,-.30,.18),(.62,0,.10,-.32,.14),(.79,0,.15,-.33,.10)],'rim')
for k in range(24):
    a=T*k/24; c=G(0,math.cos(a)*.79,math.sin(a)*.79); b.loft([[c+G(x,q*math.cos(t),q*math.sin(t)) for t in [T*j/6 for j in range(6)]] for x,q in ((-.33,.014),(-.312,.012))],'alu')
b.obj('wheel4')
# 5 turbofan: an aero cover with swept slots
b=B(); barrel(b,.03,.42); lathe(b,[(-.10,.40),(-.075,.36),(-.05,.2),(-.04,.13)],'rim',36); hub(b,-.03,.13,'dark',5)
N=20
for k in range(N): spoke(b,T*k/N,[(.36,0,.052,-.085,.03),(.6,.05,.074,-.06,.03),(.80,.11,.095,-.035,.03),(.955,.17,.118,-.02,.03)],'rim')
lathe(b,[(-.17,.93),(-.17,.30)],'dark',36)
b.obj('wheel5')
# GT wing: a cambered main plane with a gurney lip, end plates and two swept stands
b=B()
def foil(c,t,n=9):
    up=[];lo=[]
    for j in range(n):
        s=j/(n-1); th=t*(1.48*math.sqrt(s)-.63*s-1.758*s*s+1.42*s**3-.51*s**4)*2; cam=-.09*math.sin(math.pi*s)*c+.11*c*s*s
        up.append(((.5-s)*c,cam+th*c/2)); lo.append(((.5-s)*c,cam-th*c/2))
    return up+lo[-2:0:-1]
F=foil(.30,.11); wy,wz=.27,.02
b.loft([[G(x,wy+y+.03*(1-x*x)*-1+.03,wz+z) for z,y in F] for x in (-1,-.6,-.2,.2,.6,1)],'carbon')
for sx in (-1,1):
    P=[(.20,.33),(.19,.20),(-.10,.155),(-.17,.17),(-.18,.36),(-.10,.39)]
    b.loft([[G(sx*(1+d),y,wz+z) for z,y in P] for d in (0,.018)],'carbon')
    S=[(-.02,-.03,.17),(-.01,.08,.13),(.02,.18,.10),(.03,.25,.12)]
    b.loft([[G(sx*.55+q,y,wz+z+h) for q,h in ((-.012,-c/2),(.012,-c/2),(.012,c/2),(-.012,c/2))] for z,y,c in S],'dark')
b.loft([[G(x,wy+y,wz-.15+z) for y,z in ((.01,0),(.045,-.004),(.045,-.012),(.01,-.012))] for x in (-.99,.99)],'dark')
b.obj('wing')
# ducktail: one kicked-up blade following the boot edge, thinner toward its ends
b=B(); R=[]
for k in range(17):
    x=-1+2*k/16; e=1-abs(x)**3.2; h=.02+.085*e; f=.10*x*x
    R.append([G(x,-.03,.20+f*.3),G(x,.012,.16+f*.4),G(x,.03+h*.35,.06+f*.5),G(x,.012+h,-.035+f),G(x,.0+h,-.055+f),G(x,-.035,-.02+f)])
b.loft(R,'paint'); b.obj('duck')
for o in bpy.data.objects: o.select_set(o.type=='MESH'); print('PART',o.name,len(o.data.polygons))
bpy.ops.export_scene.gltf(filepath=OUT,export_format='GLB',use_selection=True,export_yup=True,export_apply=True,export_tangents=False)
# preview
sc=bpy.context.scene; sc.render.engine='BLENDER_WORKBENCH'; sh=sc.display.shading; sh.light='STUDIO'; sh.color_type='MATERIAL'; sh.show_cavity=True
cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera=cam
for i,o in enumerate([o for o in bpy.data.objects if o.type=='MESH']): o.location=(0,(i%5)*2.3,-(i//5)*1.8)
cam.location=(16,1,3); cam.rotation_euler=(Vector((0,4.6,-.6))-cam.location).to_track_quat('-Z','Y').to_euler(); cam.data.lens=46
sc.render.resolution_x=1800; sc.render.resolution_y=720; sc.render.filepath=OUT[:-4]+'.png'; bpy.ops.render.render(write_still=True)
