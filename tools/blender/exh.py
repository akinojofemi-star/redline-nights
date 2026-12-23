import bpy,json
from mathutils import Vector
S='/private/tmp/claude-501/s/590411572450/scratchpad/nc_cars/'
s=lambda *a:[(x*k,h) for x,h in a for k in (1,-1)]
P={'abarth':s((.464,.274)),'apollo':s((.505,.386)),'celica':[(-.54,.24)],'cgt':s((.354,.46)),'delta':[(.616,.32)],'ek9':[(-.372,.262)],'evo6':[(.472,.362)],'exige':[(0,.218)],'f40':[(0,.32)],'f458':[(.11,.326),(0,.326),(-.11,.326)],'giulia':s((.54,.31),(.436,.33)),'lfa':[(.076,.354),(-.076,.354),(0,.278)],'m3e30':[(.47,.278),(.39,.278)],'m3e46':s((.325,.278),(.255,.278)),'m3g80':s((.377,.318),(.276,.318)),'mx5na':[(-.496,.298)],'nissanz':s((.418,.294)),'r34':s((.53,.322),(.43,.322)),'rcf':s((.6,.285),(.5,.3)),'sls':s((.55,.322)),'supra4':[(.56,.314)],'zonda':[(.036,.65),(-.036,.65),(.036,.57),(-.036,.57)]}
E={'viper':[[.97,.2,-.8],[-.97,.2,-.8]]}
for i,ps in P.items():
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    bpy.ops.import_scene.gltf(filepath=S+f'out/{i}.glb'); b=bpy.data.objects[i+'_body']; m=b.matrix_world; mi=m.inverted(); E[i]=[]
    for x,h in ps:
        ys=[]
        for dx,dz in ((.04,0),(-.04,0),(0,.04),(0,-.04),(0,0)):
            ok,loc,n,f=b.ray_cast(mi@Vector((x+dx,6,h+dz)),mi.to_3x3()@Vector((0,-1,0)))
            if ok: ys.append((m@loc).y)
        E[i].append([round(x,3),round(h,3),round(-sorted(ys)[-2],3)])
json.dump(E,open(S+'exh.json','w')); print('EXH',json.dumps(E))
