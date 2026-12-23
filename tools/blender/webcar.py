import bpy,sys
S='/private/tmp/claude-501/s/590411572450/scratchpad/'; ns={'__name__':'x'}; B=__import__('os').path.expanduser('~')+'/Documents/redline-nights/tools/blender/'
for f in ['carlib.py','sfab.py','texsplit.py','newcar.py']: exec(compile(open(B+f).read(),f,'exec'),ns)
ns['OUT']=S+'nc_cars/web'
for i in sys.argv[sys.argv.index('--')+1:]:
    for o in list(bpy.data.objects): bpy.data.objects.remove(o)
    bpy.ops.import_scene.gltf(filepath=S+f'nc_cars/out/{i}.glb')
    b=bpy.data.objects[i+'_body']
    print('WEB',i,ns['per_class_decimate'](i,ns['BUDGET'],.0004)); 
    for o in bpy.data.objects:
        if '_wheel_' in o.name:
            m=o.modifiers.new('d','DECIMATE'); m.ratio=min(1,1400/len(o.data.polygons)); bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier='d')
    ns['smooth'](i); ns['export'](i)
