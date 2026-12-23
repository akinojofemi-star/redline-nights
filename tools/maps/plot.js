// draws a layout from above: node plot.js <map> <out.png> [layout.json]   (colour = height; blue gap, green tunnel, pink ramps)
const [,,id,out,lj]=process.argv,fs=require('fs'),cp=require('child_process');
const T=require('./track.js')(id,lj?eval('('+fs.readFileSync(lj,'utf8')+')'):undefined),{P,NS,L,BR,HW,C}=T;
let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let k=0;k<NS;k++){x0=Math.min(x0,P[k*3]);x1=Math.max(x1,P[k*3]);z0=Math.min(z0,P[k*3+2]);z1=Math.max(z1,P[k*3+2]);}
for(const b of BR)for(let i=0;i<b.n;i++){x0=Math.min(x0,b.P[i*3]);x1=Math.max(x1,b.P[i*3]);z0=Math.min(z0,b.P[i*3+2]);z1=Math.max(z1,b.P[i*3+2]);}
x0-=80;z0-=80;x1+=80;z1+=80;const W=1500,k=W/(x1-x0),H=Math.round((z1-z0)*k)&~1,px=Buffer.alloc(W*H*3,24);
const dot=(x,z,r,c)=>{const cx=(x-x0)*k,cz=(z-z0)*k,R=Math.max(1,r*k);for(let j=-R|0;j<=R;j++)for(let i=-R|0;i<=R;i++)if(i*i+j*j<=R*R){const u=Math.round(cx+i),v=Math.round(cz+j);if(u>=0&&v>=0&&u<W&&v<H)px.set(c,(v*W+u)*3);}};
const hc=h=>{const t=Math.max(0,Math.min(1,h/34));return [60+190*t,190-60*Math.abs(t-.5)*2,220-190*t];};
for(const b of BR)for(let i=0;i<b.n;i++)dot(b.P[i*3],b.P[i*3+2],T.ROAD_HALF,b.kind==='short'?[200,140,40]:[60,130,200]);
for(let i=0;i<NS;i++)dot(P[i*3],P[i*3+2],HW[i],hc(P[i*3+1]));
for(let i=0;i<NS;i++){const s=i/NS*L;if(T.GAPK[i])dot(P[i*3],P[i*3+2],14,[20,40,255]);if(T.wrapD(s,T.TUNNEL.s0)>0&&T.wrapD(s,T.TUNNEL.s1)<0&&T.wrapD(s,T.TUNNEL.s0)<L/2)dot(P[i*3],P[i*3+2],6,[0,90,0]);}
for(const r of T.RAMPS){T.sampleAt(r.br,r.s);dot(T.TS.p.x+T.TS.r.x*r.x,T.TS.p.z+T.TS.r.z*r.x,7,[255,40,160]);}
for(let i=0;i<40;i++){T.sample(i*2);dot(T.TS.p.x,T.TS.p.z,i<4?20:4,[255,255,255]);}
fs.writeFileSync('/tmp/_p.ppm',Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`),px]));cp.execSync(`ffmpeg -v error -y -i /tmp/_p.ppm ${out}`);fs.unlinkSync('/tmp/_p.ppm');
// where the lap passes over itself, and the tightest bends
let cr=null;for(let i=0;i<NS;i++)for(let j=i+150;j<NS;j++){if(NS-j+i<150)continue;const d=(P[i*3]-P[j*3])**2+(P[i*3+2]-P[j*3+2])**2;if(!cr||d<cr.d)cr={d,i,j};}
let mr=0;for(let i=0;i<NS;i++)mr=Math.max(mr,Math.abs(C[i]));let gr=0;for(let i=0;i<NS;i++)gr=Math.max(gr,Math.abs(P[((i+1)%NS)*3+1]-P[i*3+1])/(L/NS));
console.log(id,'lap',L|0,'bad corners',T.MARKS.bad,'nearest self approach',Math.sqrt(cr.d).toFixed(1),'heights',P[cr.i*3+1].toFixed(1),P[cr.j*3+1].toFixed(1),'min radius',(1/mr)|0,'max grade',(gr*100).toFixed(1)+'%','size',(x1-x0)|0,(z1-z0)|0);
for(const b of BR){let m=0;for(const c of b.C)m=Math.max(m,Math.abs(c));console.log(' ',b.kind,'len',b.len|0,'replaces',b.span|0,'side',b.side,b.side1,'min r',(1/m)|0,'from',b.s0|0);}
console.log('  gaps',T.GAPS.map(g=>g.s0|0),'tunnel',T.TUNNEL.s0|0,T.TUNNEL.s1|0,'ramps',T.RAMPS.map(r=>r.br+':'+Object.keys({}).join()+(r.s|0)+'/'+r.T.len+(r.T.launch||'')).join(' '),T.warns.join(';'));
