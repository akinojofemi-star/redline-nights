import json,glob,os
D={}
for f in glob.glob('kd_*.txt'):
    for l in open(f):
        if l.startswith('KIT '): _,i,j=l.split(' ',2); D[i]=json.loads(j)
CUT='civic gtr evox evo6 integra p911 gt2rs supra4 m3e30 celica viper zonda exige silvia caymangt4 r34'.split()
O={}
def fill(a,dirn):
    a=list(a); last=next(v for v in a if v is not None); out=[]
    for v in a:
        if v is None or abs(v-last)>.45: v=last-dirn*.08
        out.append(round(v,2)); last=v
    return out
for i,d in sorted(D.items()):
    w=d['wh']; F=w.get('FL'); R=w.get('RL')
    wh=[]
    for q in (F,R):
        rr=q[1] or round(q[0]*.74,3)
        if not .6<rr/q[0]<.86: rr=round(q[0]*.74,3)
        wh.append([q[0],rr,round(max(q[5],q[4]) or q[2],3),round(q[2]-q[3],3)])
    if d['wt']<-1: d['wt'],d['top']=.45,1.42
    o={'w':[d['ws'],d['hf'],d['wt'],d['rw'],d['top'],d['hw']],'d':d['deck'],'h':wh,'l':d['lip'][0],'b':d['bot'][0],'s':d['sk'][0],'f':fill(d['fo'],1),'r':fill(d['ro'],-1),'k':[[round(z,2),round(x if x else d['hw']*.93,2)] for z,x in d['so']]}
    if i in CUT:
        c=d['wing']; y,z,_=d['deck']
        if i=='r34': o['c']=[-1.65,1.01,-2.1,.985]
        else: o['c']=[c[0],c[3],z,y]
    O[i]=o
js='{'+',\n  '.join(k+':'+json.dumps(v,separators=(',',':')).replace('"','') for k,v in O.items())+'}'
open('kit.js','w').write(js)
open(os.path.expanduser('~/Documents/racing-heritage-godot/rn/kit_data.gd'),'w').write('extends RefCounted\n## Where each car model can be customised (made by redline-nights/tools/blender/kitdata.py from the models; same numbers in both\n## games). w: windscreen base, bonnet front, roof front, roof back, roof height, half width; d: boot edge height, z, half width;\n## h: front and rear wheel radius, rim radius, outer face, width; l b s: lowest point of nose, tail, sills; f r: nose and tail\n## outline at 0 .25 .5 .7 .85 .95 of the half width; k: sill outline [z, x]; c: the line above which the standard wing is cut off\nconst D := {\n'+',\n'.join('\t"%s": %s'%(k,json.dumps(v)) for k,v in O.items())+'}\n')
print(len(O),len(js)); print(js[:900])
