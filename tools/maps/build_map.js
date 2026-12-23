// Bakes a map's world once for both games: node tools/maps/build_map.js coast
// From the road the game really drives on (track.js) it makes the terrain, the sea bed, verges and banks, walls,
// guardrails, road paint, the bridge, tunnel portals, power lines, buildings, and where every plant and rock stands.
// Nothing solid is put where a car can drive (DRV, the game's own check). Written as <map>.json + <map>.bin:
// app/maps (browser: small numbers, fewer plants) and racing-heritage-godot/rn/maps (desktop: full).
const zlib=require('zlib'),fs=require('fs'),path=require('path'),id=process.argv[2]||'coast',T=require('./track.js')(id);
const {P,F,R,C,NS,L,HW,EL,ER,ROL,ROR,GAPK,BR,GAPS,TUNNEL,DRV,RAIL,OV,SURF,wrapD,kOf,mod,clamp,lerp,ROAD_HALF,GAP}=T;
const D=id==='coast'?require('./coast.js'):require('./themes.js')[id],rnd=T.mulberry32(D.seed||7),DRY=D.sea===undefined,SEA=DRY?-13:D.sea,U=k=>k/NS*L; // (DRY: no water; jumps cross a dry ravine)
for(const q of ['wall','rail'])if(D[q]==='stone0'){D[q]=undefined;D[q+'S']=1;}
D.webThin=D.webThin||{grass:4,rooibos:2,fern:2,reed:3};D.coastRough=D.coastRough||(()=>46);D.cliff=D.cliff||(()=>0);
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
// ------------------------------------------------ noise
const perm=new Float32Array(4096);{const r=T.mulberry32(91);for(let i=0;i<4096;i++)perm[i]=r();}
const hsh=(x,z)=>perm[(Math.imul(x,73856093)^Math.imul(z,19349663))&4095];
const vn=(x,z)=>{const xi=Math.floor(x),zi=Math.floor(z),fx=x-xi,fz=z-zi,u=fx*fx*(3-2*fx),w=fz*fz*(3-2*fz);
  return lerp(lerp(hsh(xi,zi),hsh(xi+1,zi),u),lerp(hsh(xi,zi+1),hsh(xi+1,zi+1),u),w);};
const fbm=(x,z,o=5)=>{let s=0,a=.5,n=0;for(let i=0;i<o;i++){s+=a*vn(x,z);n+=a;x=x*2.03+17.1;z=z*2.03+5.3;a*=.5;}return s/n;};
const ridge=(x,z,o=5)=>{let s=0,a=.5,n=0;for(let i=0;i<o;i++){const v=1-Math.abs(vn(x,z)*2-1);s+=a*v*v;n+=a;x=x*2.03+17.1;z=z*2.03+5.3;a*=.5;}return s/n;};
// ------------------------------------------------ roads as points: height, reach to the outer edge, and tunnel depth
const inTun=s=>{const d=wrapD(s,TUNNEL.s0);return d>=0&&d<=TUNNEL.s1-TUNNEL.s0?Math.min(d,TUNNEL.s1-TUNNEL.s0-d):-1;};
const outer=(k,side)=>HW[k]+(side>0?ROR:ROL)[k];
// decks: a road standing clear of the ground on piers (the whole of an elevated map; elsewhere wherever both edges are open drops)
const DECK=new Uint8Array(NS);for(let k=0;k<NS;k++)DECK[k]=D.deck==='all'||(id!=='coast'&&D.deck!==false&&EL[k]===2&&ER[k]===2)?1:0;
if(D.deck!=='all')for(let k=0;k<NS;k++)if(GAPK[k]&&DECK[(k+NS-30)%NS])DECK[k]=1;
const deckB=b=>i=>{if(D.deck==='all')return 1;const x=b.P[i*3],z=b.P[i*3+2];let m=1e9,q=0;for(let k=0;k<NS;k+=2){const d=(P[k*3]-x)**2+(P[k*3+2]-z)**2;if(d<m){m=d;q=k;}}return DECK[q]&&m<900?1:0;};
const RP=[];for(let k=0;k<NS;k++){const t=DECK[k]?-1:inTun(U(k));RP.push({dk:DECK[k],x:P[k*3],y:P[k*3+1],z:P[k*3+2],e:t>=0?TUNNEL.w:Math.max(outer(k,-1),outer(k,1)),t,gap:GAPK[k],m:1,k,dl:EL[k]===2,dr:ER[k]===2,rx:R[k*3],rz:R[k*3+2]});}
BR.forEach(b=>{b.dk=Uint8Array.from({length:b.n},(_,i)=>deckB(b)(i));for(let i=0;i<b.n;i+=1)RP.push({dk:b.dk[i],x:b.P[i*3],y:b.P[i*3+1],z:b.P[i*3+2],e:ROAD_HALF,t:-1,b:b.i,i});});
if(RAIL&&D.train!==false)for(let i=0;i<RAIL.pts.length-1;i++)for(let j=0;j<7;j++){const a=RAIL.pts[i],b=RAIL.pts[i+1],t=j/7;RP.push({x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t),z:lerp(a.z,b.z,t),e:4,t:-1,rail:1});}
const CP=RP.filter((p,i)=>i%8===0&&!p.gap&&!p.dk); // (thinned, for smooth heights between roads)
// ------------------------------------------------ coastline: signed distance, positive on land
// (a map file is written in the layout's own coordinates; the game centres the track on the origin: CX, CZ apart)
const CX=T.CEN.cx,CZ=T.CEN.cz,poly=D.coast&&D.coast.map(([x,z])=>[x-CX,z-CZ]);
function coastD(x,z){if(!poly)return D.land?D.land(x+CX,z+CZ,{fbm,vn,smooth}):1e3;let d=1e18,inside=false;for(let i=0,j=poly.length-1;i<poly.length;j=i++){const [ax,az]=poly[j],[bx,bz]=poly[i],ex=bx-ax,ez=bz-az,t=clamp(((x-ax)*ex+(z-az)*ez)/(ex*ex+ez*ez),0,1);
    d=Math.min(d,(x-ax-ex*t)**2+(z-az-ez*t)**2);if((az>z)!==(bz>z)&&x<(bx-ax)*(z-az)/(bz-az)+ax)inside=!inside;}
  d=Math.sqrt(d);return (inside?d:-d)+(fbm(x/70,z/70,4)-.5)*D.coastRough(x+CX,z+CZ);}
const DP=RP.filter((p,i)=>p.dk&&i%6===0);
const RAV=GAPS.filter(g=>!DECK[kOf(g.s0-8)]&&D.ravine!==false).map(g=>{const k=kOf(g.s0+g.len/2);return {x:P[k*3],z:P[k*3+2],rx:R[k*3],rz:R[k*3+2],fx:F[k*3],fz:F[k*3+2],len:g.len};});
// ------------------------------------------------ the height field
function makeField(x0,z0,cs,nx,nz,near){
  const n=nx*nz,H=new Float32Array(n),M=new Uint8Array(n*4),hole=new Uint8Array(n),dist=new Float32Array(n).fill(1e9),low=new Float32Array(n).fill(1e9),foot=new Uint8Array(n),cover=new Float32Array(n).fill(-1e9),hill=new Float32Array(n).fill(-1e9),idx=new Int32Array(n).fill(-1);
  const nearGap=k=>{for(let a=-12;a<=12;a++)if(GAPK[(k+a+NS)%NS])return true;return false;}; // (beside a gap a road point covers only its own slice, not a circle reaching into the gap)
  if(near)RP.forEach((p,q)=>{if(p.dk)return;const clip=p.m&&!p.gap&&nearGap(p.k),m=cs*1.45,r=p.e+90,i0=Math.max(0,Math.floor((p.x-r-x0)/cs)),i1=Math.min(nx-1,Math.ceil((p.x+r-x0)/cs)),j0=Math.max(0,Math.floor((p.z-r-z0)/cs)),j1=Math.min(nz-1,Math.ceil((p.z+r-z0)/cs));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const o=j*nx+i,wx=x0+i*cs-p.x,wz=z0+j*cs-p.z,d=Math.hypot(wx,wz)-p.e;if(clip&&Math.abs(wx*F[p.k*3]+wz*F[p.k*3+2])>4.5)continue;
      if(d<dist[o]){dist[o]=d;idx[o]=q;}
      if(p.t>=0){const t=Math.min(1,p.t/45);hill[o]=Math.max(hill[o],p.y+TUNNEL.h+3.4+2.5*t-Math.max(0,d-6)*lerp(1.5,.42,t));}
      if(d<m){if(p.t>=0){if(p.t<cs*1.6)hole[o]|=d<4?1:0;cover[o]=Math.max(cover[o],p.y+TUNNEL.h+3.2);}
        else if(p.gap){foot[o]|=2;}else{foot[o]|=1;low[o]=Math.min(low[o],p.y);}}}});
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const o=j*nx+i,x=x0+i*cs,z=z0+j*cs,sd=coastD(x,z);
    let wh=0,ws=0,dm=1e18;for(const p of CP){const d2=(p.x-x)**2+(p.z-z)**2;if(d2<dm)dm=d2;const w=1/(d2*d2*d2+1e3);wh+=w*(p.t>=0?p.y+6:p.y);ws+=w;}
    const Hr=ws?wh/ws:0,d=dist[o]<1e8?dist[o]:Math.sqrt(dm)-20,nat=D.natural(x+CX,z+CZ,sd,d,{fbm,ridge,smooth,lerp,clamp});
    const cf=D.cliff(x+CX,z+CZ,{fbm,smooth});let W=lerp(110,38,smooth(1-(sd-20)/160)),h=lerp(Hr-1,nat,smooth((d-cs)/W));
    const cap=sd>0?SEA+sd*lerp(.075,1.7,cf)+(sd>45?(sd-45)*.6:0):SEA+Math.max(-14,sd*lerp(.07,.45,cf));
    h=Math.min(h,cap+(fbm(x/14,z/14,3)-.5)*lerp(.3,5,cf)*clamp(sd/8,0,1));
    // the ground under a deck: water, lava or a gorge
    if(D.under!==undefined){let u=1e9;for(const p of DP){const d2=(p.x-x)**2+(p.z-z)**2;if(d2<u)u=d2;}u=Math.sqrt(u)+(vn(x/38+5,z/38)-.5)*34;const R0=D.underW||60;if(u<R0+70)h=Math.min(h,lerp(D.under+(fbm(x/20,z/20,3)-.5)*3,Math.max(h,D.under),smooth((u-R0)/70)));}
    if(near){
      // a road with an open drop beside it: the hillside falls away there
      if(D.drop&&idx[o]>=0){const p=RP[idx[o]];if(p.m&&p.t<0&&!p.gap){const side=(x-p.x)*p.rx+(z-p.z)*p.rz;if(side>0?p.dr:p.dl){const q=smooth((d-3)/(D.dropW||26))*(1-smooth((d-58)/32));h-=q*Math.max(0,Math.min(D.drop,p.y-1-(SEA+3)));}}}
      // rock armour under a road that runs out over the water
      if(idx[o]>=0&&d<80&&!RP[idx[o]].gap&&RP[idx[o]].t<0&&!(D.drop&&d>cs))h=Math.max(h,RP[idx[o]].y-1.1-Math.max(0,d-cs)*.8+(vn(x/5,z/5)-.5)*1.5);
      if(foot[o]&2&&!(foot[o]&1))h=Math.min(h,SEA-2.5); // the inlet under a jump
      if(hill[o]>-1e8&&!(foot[o]&1))h=Math.max(h,hill[o]+(fbm(x/40,z/40,3)-.5)*3*clamp((d-6)/20,0,1));
      if(cover[o]>-1e8)h=Math.max(h,cover[o]);
      if(foot[o]&1)h=low[o]-1.05;
    }
    // the ravine under each jump: a winding cut down to the water, opening on both sides of the road
    if(near&&!(foot[o]&1)&&cover[o]<-1e8)for(const g of RAV){const u=(x-g.x)*g.rx+(z-g.z)*g.rz,v=(x-g.x)*g.fx+(z-g.z)*g.fz+(vn(u/45+3,7)-.5)*Math.min(60,Math.abs(u)*.6),r=Math.abs(v)-g.len*.5+5,e=Math.abs(u)>150?(Math.abs(u)-150)*.35:0,
      f=SEA-2.6+e+Math.max(0,r)*1.5+(fbm(x/9,z/9,3)-.5)*5*clamp(r/6,0,1);if(f<h)h=f;}
    // the river that the jump crosses, down to the sea or away into the hills
    if(D.river){const r=D.river(x+CX,z+CZ);if(r.d<r.w+60&&!(foot[o]&1)&&cover[o]<-1e8){const t=smooth((r.d-r.w)/60);h=Math.min(h,lerp(SEA-2.4,Math.max(h,SEA),t));}}
    H[o]=h;if(D.mask)h=H[o];
    const sand=smooth(1-(h-SEA-2.2)/2.4)*(1-cf)*smooth(1-(sd-46)/30);
    M[o*4]=(DRY?0:sand)*255;let rk=smooth(cf*1.4*(1-(sd-26)/50))*200;if(near)for(const g of RAV)rk=Math.max(rk,clamp(1-(Math.hypot(x-g.x,z-g.z)-150)/60,0,1)*clamp((SEA+13-h)/4,0,1)*255);M[o*4+1]=rk;M[o*4+2]=near?smooth(1-(d-2)/7)*170:0;M[o*4+3]=smooth((fbm(x/160+9,z/160,4)-.42)*4)*255;if(D.mask)D.mask(M,o*4,x+CX,z+CZ,h,d,{fbm,vn,smooth,clamp,ridge});}
  return {x0,z0,cs,nx,nz,H,M,hole,dist,at(x,z){const u=clamp((x-x0)/cs,0,nx-1.001),v=clamp((z-z0)/cs,0,nz-1.001),i=u|0,j=v|0,a=u-i,b=v-j,o=j*nx+i;return lerp(lerp(H[o],H[o+1],a),lerp(H[o+nx],H[o+nx+1],a),b);},
    d(x,z){const i=clamp(Math.round((x-x0)/cs),0,nx-1),j=clamp(Math.round((z-z0)/cs),0,nz-1);return dist[j*nx+i];},isHole(x,z){const i=clamp(Math.floor((x-x0)/cs),0,nx-2),j=clamp(Math.floor((z-z0)/cs),0,nz-2),o=j*nx+i;return hole[o]||hole[o+1]||hole[o+nx]||hole[o+nx+1];}};}
let bx=[1e9,-1e9,1e9,-1e9];for(const p of RP){bx[0]=Math.min(bx[0],p.x);bx[1]=Math.max(bx[1],p.x);bx[2]=Math.min(bx[2],p.z);bx[3]=Math.max(bx[3],p.z);}
const PAD=280,cs=D.cell||7,nf=makeField(bx[0]-PAD,bx[2]-PAD,cs,Math.ceil((bx[1]-bx[0]+2*PAD)/cs)+1,Math.ceil((bx[3]-bx[2]+2*PAD)/cs)+1,true);
const FC=50,FM=3000,fx0=nf.x0-FM,fz0=nf.z0-FM,ff=makeField(fx0,fz0,FC,Math.ceil((nf.nx*cs+2*FM)/FC)+1,Math.ceil((nf.nz*cs+2*FM)/FC)+1,false);
{ // the two fields meet: the fine one eases to the coarse one's surface over its last 70 m, the coarse one sinks under it
  for(let j=0;j<nf.nz;j++)for(let i=0;i<nf.nx;i++){const e=Math.min(i,j,nf.nx-1-i,nf.nz-1-j)*cs;if(e<70){const o=j*nf.nx+i,x=nf.x0+i*cs,z=nf.z0+j*cs;nf.H[o]=lerp(ff.at(x,z),nf.H[o],smooth(e/70));}}
  for(let j=0;j<ff.nz;j++)for(let i=0;i<ff.nx;i++){const x=ff.x0+i*FC,z=ff.z0+j*FC,m=Math.min(x-nf.x0,z-nf.z0,nf.x0+(nf.nx-1)*cs-x,nf.z0+(nf.nz-1)*cs-z);if(m>FC*1.5)ff.hole[j*ff.nx+i]=1;}}
// ------------------------------------------------ baked meshes: by material, in 400 m chunks
const CH=400,MESH=new Map();
function chunk(mat,x,z){const k=mat+'|'+Math.floor(x/CH)+'|'+Math.floor(z/CH);let c=MESH.get(k);if(!c)MESH.set(k,c={mat,p:[],n:[],c:[],u:[],i:[]});return c;}
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],norm=a=>{const l=Math.hypot(...a)||1;return [a[0]/l,a[1]/l,a[2]/l];};
const rgb=(h,a=255)=>[(h>>16)&255,(h>>8)&255,h&255,a],shade=(c,f)=>[clamp(c[0]*f,0,255),clamp(c[1]*f,0,255),clamp(c[2]*f,0,255),c[3]];
// a, b, c, d anticlockwise seen from the front; col one colour or four; n one normal, four, or none (flat)
function quad(mat,a,b,c,d,col,n,uv){const m=chunk(mat,a[0],a[2]),o=m.p.length/3,N=n||norm(cross(sub(b,a),sub(d,a))),many=Array.isArray(N[0]);if(many===false&&!isFinite(N[0]))return;
  [a,b,c,d].forEach((v,i)=>{m.p.push(...v);m.n.push(...(many?N[i]:N));m.c.push(...(Array.isArray(col[0])?col[i]:col));m.u.push(...(uv?uv[i]:[0,0]));});m.i.push(o,o+1,o+2,o,o+2,o+3);}
function tri(mat,a,b,c,col,n){const m=chunk(mat,a[0],a[2]),o=m.p.length/3,N=n||norm(cross(sub(b,a),sub(c,a)));[a,b,c].forEach(v=>{m.p.push(...v);m.n.push(...N);m.c.push(...col);m.u.push(0,0);});m.i.push(o,o+1,o+2);}
// a box in its own frame: fr maps (x, y, z) to the world; no bottom
function box(mat,fr,x0,x1,y0,y1,z0,z1,col,o={}){const v=(x,y,z)=>fr(x,y,z);
  if(!o.noTop)quad(mat,v(x0,y1,z1),v(x1,y1,z1),v(x1,y1,z0),v(x0,y1,z0),col);
  if(o.bottom)quad(mat,v(x0,y0,z0),v(x1,y0,z0),v(x1,y0,z1),v(x0,y0,z1),col);
  quad(mat,v(x0,y0,z1),v(x1,y0,z1),v(x1,y1,z1),v(x0,y1,z1),col);quad(mat,v(x1,y0,z0),v(x0,y0,z0),v(x0,y1,z0),v(x1,y1,z0),col);
  quad(mat,v(x1,y0,z1),v(x1,y0,z0),v(x1,y1,z0),v(x1,y1,z1),col);quad(mat,v(x0,y0,z0),v(x0,y0,z1),v(x0,y1,z1),v(x0,y1,z0),col);}
const frame=(x,y,z,yaw,s=1)=>{const c=Math.cos(yaw)*s,n=Math.sin(yaw)*s;return (a,b,d)=>[x+a*c+d*n,y+b*s,z-a*n+d*c];};
function cyl(mat,fr,r0,r1,y0,y1,n,col,cap){for(let i=0;i<n;i++){const a=i/n*Math.PI*2,b=(i+1)/n*Math.PI*2,c=Math.cos(a),s=Math.sin(a),c2=Math.cos(b),s2=Math.sin(b),o=fr(0,0,0);
    const na=norm(sub(fr(c,0,s),o)),nb=norm(sub(fr(c2,0,s2),o));quad(mat,fr(c2*r0,y0,s2*r0),fr(c*r0,y0,s*r0),fr(c*r1,y1,s*r1),fr(c2*r1,y1,s2*r1),col,[nb,na,na,nb]);if(cap)tri(mat,fr(0,y1,0),fr(c2*r1,y1,s2*r1),fr(c*r1,y1,s*r1),col);}}
// ------------------------------------------------ along the roads
// one description for the main road and the forks: point(k, off, dy), and which side is walled or open
const main={n:NS,wrap:true,step:L/NS,pt:(k,o,dy)=>[P[k*3]+R[k*3]*o,P[k*3+1]+dy,P[k*3+2]+R[k*3+2]*o],rt:k=>[R[k*3],0,R[k*3+2]],
  hw:(k,s)=>HW[k],out:(k,s)=>outer(k,s),open:(k,s)=>(s>0?ER:EL)[k],ok:(k,s)=>!GAPK[k]&&T.mainWallAt(k,s)&&inTun(U(k))<0,lift:()=>0};
const roads=[main,...BR.map(b=>{const st=b.len/(b.n-1);return {n:b.n,wrap:false,b,step:st,pt:(k,o,dy)=>[b.P[k*3]+b.R[k*3]*o,b.P[k*3+1]+dy,b.P[k*3+2]+b.R[k*3+2]*o],rt:k=>[b.R[k*3],0,b.R[k*3+2]],hw:()=>ROAD_HALF,out:()=>ROAD_HALF,open:()=>0,dk:b.dk,
  ok:(k,s)=>{const bs=k*st;return !(Math.sign(T.offB(b,bs))===s&&T.sepB(b,bs)<GAP);},lift:()=>.03};})];
// where a road passes over another one: it's a bridge there (no bank below it)
const over=(x,y,z,m=0)=>RP.some((p,q)=>q%3===0&&p.y<y-5&&(p.x-x)**2+(p.z-z)**2<(p.e+10+m)**2);
const b2=(b,k)=>b.dk[k];
for(const r of roads){r.bridge=new Uint8Array(r.n);for(let k=0;k<r.n;k++){const a=r.pt(k,0,0);r.bridge[k]=(r.b?b2(r.b,k):DECK[k])||over(a[0],a[1],a[2])?1:0;}}
const nextOf=(r,k)=>r.wrap?(k+1)%r.n:k+1;
const pairs=function*(r,every=1){for(let k=0;k<(r.wrap?r.n:r.n-1);k+=every){let j=k;for(let q=0;q<every;q++)j=r.wrap?(j+1)%r.n:Math.min(r.n-1,j+1);if(j!==k)yield [k,j];}};
const strip=(mat,r,k,j,side,o0,o1,y0,y1,c0,c1,n)=>{ // a strip between two offsets (metres out from the centre) from sample k to j, facing up
  const f=(q,o,y)=>r.pt(q,side*(typeof o==='function'?o(q):o),y+r.lift()),a=f(k,o0,y0),b=f(k,o1,y1),c=f(j,o1,y1),d=f(j,o0,y0);
  side>0?quad(mat,a,b,c,d,[c0,c1,c1,c0],n||[0,1,0]):quad(mat,b,a,d,c,[c1,c0,c0,c1],n||[0,1,0]);};
const gm=(s,r,g,a)=>[s*255|0,r*255|0,g*255|0,a*255|0];
const STONE=rgb(D.wallCol||0xcfc3ae);
// what stands along the road's edges: profiles [out from the edge, height], bottom to top and down the back
const WALLS={jersey:{parts:[{m:'conc',p:[[-.12,-.05],[-.1,.1],[.06,.36],[.14,1.02],[.36,1.02],[.44,.36],[.6,-1]]}]},
  neon:{parts:[{m:'conc',p:[[-.12,-.05],[-.1,.1],[.06,.36],[.14,1.02],[.36,1.02],[.44,.36],[.6,-1]]},{m:'glow',c:'rail',p:[[.13,1.03],[.13,1.12],[.37,1.12],[.37,1.03]]}]},
  track:{parts:[{m:'conc',p:[[0,-.05],[0,1.0],[.3,1.0],[.3,-1]]},{m:'plaster',c:'rw',p:[[-.02,.7],[-.02,1.02],[.32,1.02]]}]},
  armco:{parts:[{m:'metal',c:0xb4b8ba,p:[[.1,.1],[.02,.18],[.12,.26],[.02,.34],[.1,.42]]},{m:'metal',c:0xb4b8ba,two:1,p:[[.1,.5],[.02,.58],[.12,.66],[.02,.74],[.1,.82]]},{m:'metal',c:0x8c9092,p:[[.13,.82],[.13,.1]]}],post:[4,.86,'metal']},
  wood:{parts:[{m:'wood',c:0x8a7256,p:[[0,.32],[0,.5],[.09,.5],[.09,.32]]},{m:'wood',c:0x8a7256,p:[[0,.68],[0,.86],[.09,.86],[.09,.68]]}],post:[3.4,1.0,'wood',.09,0x7a644a]},
  snow:{parts:[{m:'snow',c:0xffffff,p:[[-.7,-.05],[-.45,.35],[0,.8],[.5,1.02],[1.2,.95],[2.2,.4],[3.2,-1]]}]},
  rock:{parts:[{m:'rock',p:[[-.1,-.1],[.02,.55],[.18,1.0],[.6,1.12],[1.1,.9],[1.7,-1]]}]},
  ice:{parts:[{m:'ice',c:0xd8ecff,p:[[-.1,-.1],[.02,.55],[.18,1.05],[.7,1.2],[1.3,.9],[2,-1]]}]},
  pipe:{parts:[{m:'metal',c:0xd8dce2,two:1,p:[[.05,.35],[.0,.42],[.05,.49]]},{m:'metal',c:0xd8dce2,two:1,p:[[.05,.8],[.0,.87],[.05,.94]]},{m:'glow',c:'rail',two:1,p:[[.04,.6],[.04,.66]]}],post:[3,.95,'metal',.05,0xb8bcc4]}};
let posts=0;
for(const r of roads)for(const side of [-1,1]){let post=0;for(const [k,j] of pairs(r)){
    if(!r.ok(k,side)||!r.ok(j,side))continue;
    const open=r.open(k,side)&&r.open(j,side),hw=q=>r.hw(q,side),ou=q=>r.out(q,side),br=r.bridge[k]||r.bridge[j],a=r.pt(k,0,0),g=.5+.5*vn(a[0]/9,a[2]/9);
    // the verge: gravel at the tarmac's edge into dry grass, then a bank down to the terrain
    if(r.out(k,side)-r.hw(k,side)>.6){strip('ground',r,k,j,side,hw,q=>hw(q)+1.6,0,.0,gm(0,0,.95,.2),gm(0,0,.75*g,.2));
      strip('ground',r,k,j,side,q=>hw(q)+1.6,q=>Math.max(hw(q)+1.61,ou(q)),0,.02,gm(0,0,.75*g,.2),gm(0,0,.15*g,.3));}
    if(!br){strip('ground',r,k,j,side,q=>ou(q)-.05,q=>ou(q)+4,.0,-.5,gm(0,0,.25*g,.3),gm(0,0,.1,.3));strip('ground',r,k,j,side,q=>ou(q)+4,q=>ou(q)+cs*1.45+1,-.5,-1.3,gm(0,0,.1,.3),gm(0,0,0,.3));
      if(D.seawall){const q=r.pt(k,side*(ou(k)+16),0);if(nf.at(q[0],q[2])<r.pt(k,0,0)[1]-6){}}}
    else{ // bridge: deck edge and underside
      const f=(q,o,y)=>r.pt(q,side*o,y),A=f(k,ou(k)+.6,.0),B=f(j,ou(j)+.6,.0),A2=f(k,ou(k)+.6,-1.7),B2=f(j,ou(j)+.6,-1.7),A0=f(k,0,-1.7),B0=f(j,0,-1.7),c=rgb(0xb9b2a6);
      side>0?quad('conc',A2,A,B,B2,c):quad('conc',A,A2,B2,B,c);side>0?quad('conc',A0,A2,B2,B0,c,[0,-1,0]):quad('conc',A2,A0,B0,B2,c,[0,-1,0]);}
    const town=D.town&&r===main&&D.town(U(k));
    if(D.wall&&(!open||br)||D.rail&&open&&!br){const W=WALLS[open&&!br?D.rail:D.wall],f=(q,o,y)=>r.pt(q,side*(ou(q)+o),y),v=.88+.24*vn(a[0]/7,a[2]/7);
      for(const part of W.parts)for(let e=0;e+1<part.p.length;e++){const [o0,y0]=part.p[e],[o1,y1]=part.p[e+1],A=f(k,o0,y0),B=f(j,o0,y0),B2=f(j,o1,y1),A2=f(k,o1,y1);let c=rgb(part.c===undefined?(D.wallCol||0xcfc3ae):part.c==='rail'?T.MAP.rails[side<0?0:1]:part.c==='rw'?((k*r.step/4|0)%2?0xe9e6df:0xc22a2a):part.c);
          if(part.m!=='glow'&&part.c!=='rw')c=shade(c,v);side>0?quad(part.m,A2,B2,B,A,c):quad(part.m,A,B,B2,A2,c);if(part.two)side>0?quad(part.m,A,B,B2,A2,c):quad(part.m,A2,B2,B,A,c);}
      if(W.post){post+=r.step;if(post>=W.post[0]){post=0;posts++;const q=f(k,.24,0),fr=frame(q[0],q[1],q[2],Math.atan2(r.rt(k)[0],r.rt(k)[2])+Math.PI/2),w=W.post[3]||.07;box(W.post[2],fr,-w,w,-1.2,W.post[1],-w,w,rgb(W.post[4]||0x7e8284));}}
    }else if(!open||br||D.railS){ // a low stone wall with a capping course
      const h=br?1.15:.92+.05*vn(a[0]/3,a[2]/3),t=.5,f=(q,o,y)=>r.pt(q,side*(ou(q)+o),y),c=br?rgb(0xc4bcae):shade(STONE,.86+.28*vn(a[0]/7,a[2]/7)),cap=shade(c,1.12),m=br?'conc':'stone',s=side>0;
      const q4=(A,B,B2,A2,col)=>s?quad(m,A2,B2,B,A,col):quad(m,A,B,B2,A2,col);
      q4(f(k,0,-.05),f(j,0,-.05),f(j,0,h),f(k,0,h),c);q4(f(k,-.06,h),f(j,-.06,h),f(j,-.06,h+.14),f(k,-.06,h+.14),cap);q4(f(k,-.06,h+.14),f(j,-.06,h+.14),f(j,t+.06,h+.14),f(k,t+.06,h+.14),cap);
      q4(f(k,t,h+.14),f(j,t,h+.14),f(j,t,-1),f(k,t,-1),c);
    }else{ // a steel guardrail on posts
      const f=(q,o,y)=>r.pt(q,side*(ou(q)+o),y),c=rgb(0xb4b8ba),pr=[[.1,.42],[.02,.5],[.12,.58],[.02,.66],[.1,.74]];
      for(let e=0;e<4;e++){const [o0,y0]=pr[e],[o1,y1]=pr[e+1],A=f(k,o0,y0),B=f(j,o0,y0),B2=f(j,o1,y1),A2=f(k,o1,y1);side>0?quad('metal',A2,B2,B,A,c):quad('metal',A,B,B2,A2,c);
        }
      {const A=f(k,.13,.42),B=f(j,.13,.42),B2=f(j,.13,.74),A2=f(k,.13,.74),cc=rgb(0x8c9092);side>0?quad('metal',A,B,B2,A2,cc):quad('metal',A2,B2,B,A,cc);}
      post+=r.step;if(post>=4){post=0;posts++;const q=f(k,.22,0),fr=frame(q[0],q[1],q[2],Math.atan2(r.rt(k)[0],r.rt(k)[2])+Math.PI/2);box('metal',fr,-.06,.06,-1.2,.78,-.07,.07,rgb(0x7e8284));}
    }}}
// ------------------------------------------------ road paint: worn white edge lines, a double yellow centre line
const PW=D.paint||[232,228,216],PY=D.centre||[236,176,40];
const line=(r,k,j,off,w,c,y=.012)=>{const a=r.pt(k,0,0),of=typeof off==='function'?off(k):off,wear=clamp(.45+.75*fbm(a[0]/6+of,a[2]/6,3),0,1)*255,cc=[...c,wear|0],f=(q,o)=>r.pt(q,(typeof off==='function'?off(q):off)+o,y+r.lift());quad('paint',f(k,-w/2),f(k,w/2),f(j,w/2),f(j,-w/2),cc,[0,1,0]);};
for(const r of roads)for(const [k,j] of pairs(r)){
  if(r===main){if(GAPK[k]||GAPK[j]||SURF[k]===1||D.noPaint)continue;
    for(const s of [-1,1])if(OV[k]!==s&&OV[j]!==s)line(r,k,j,q=>s*(HW[q]-.55),.22,PW);
    if(!OV[k]&&!OV[j]){line(r,k,j,-.2,.16,PY);line(r,k,j,.2,.16,PY);}
    // broken lane lines where the road is wide
    if(!OV[k]&&HW[k]>13&&(k*r.step)%12<4)for(const s of [-1,1])line(r,k,j,q=>s*HW[q]*.5,.15,PW);
  }else{const shared=T.sepB(r.b,k*r.step)<GAP||T.sepB(r.b,j*r.step)<GAP;if(shared||D.noPaint)continue;for(const s of [-1,1])line(r,k,j,s*(ROAD_HALF-.55),.22,PW);if((k*r.step)%10<4)line(r,k,j,0,.16,PW);}}
for(const [k,j] of pairs(main))if(DECK[k]&&inTun(U(k))>=0&&inTun(U(j))>=0){const w=TUNNEL.w+1.5,f=(q,o,y)=>main.pt(q,o,y),c=rgb(0xb9b2a6);quad('conc',f(k,-w,-1.7),f(k,w,-1.7),f(j,w,-1.7),f(j,-w,-1.7),c,[0,-1,0]);for(const s of [-1,1])s>0?quad('conc',f(k,w,-1.7),f(k,w,0),f(j,w,0),f(j,w,-1.7),c):quad('conc',f(k,-w,0),f(k,-w,-1.7),f(j,-w,-1.7),f(j,-w,0),c);}
// ------------------------------------------------ tunnel portals: a stone face in the hill
for(const [s,dir] of [[TUNNEL.s0,-1],[TUNNEL.s1,1]]){if(DECK[kOf(s)])continue;const PM=D.portal||'stone',k=kOf(s),y=P[k*3+1],x=P[k*3]+F[k*3]*dir*.6,z=P[k*3+2]+F[k*3+2]*dir*.6,fr=frame(x,y,z,Math.atan2(F[k*3]*dir,F[k*3+2]*dir)),W=TUNNEL.w+.2,H=TUNNEL.h+.1,X=W+15,Y=H+6.5,c=shade(STONE,.9);
  box(PM,fr,-X,-W,-3,H,-1.6,.9,c);box(PM,fr,W,X,-3,H,-1.6,.9,c);box(PM,fr,-X,X,H,Y,-1.6,.9,c,{bottom:true});box(PM,fr,-X-.4,X+.4,Y,Y+.7,-1.9,1.2,shade(c,1.12),{bottom:true});
  // arch stones round the mouth
  for(let i=-9;i<=9;i++)box(PM,fr,i*W/9.5-.9,i*W/9.5+.8,H-.05,H+1.5,.9,1.15,shade(c,i%2?1.15:1.02),{bottom:true});
  // wing walls holding back the cutting
  for(const q of [-1,1])for(let i=0;i<4;i++){const xa=q*(W+.6),z0=.9+i*6,h=Math.max(1.2,H+3-i*4.4);q>0?box(PM,fr,xa,xa+1,-3,h,z0,z0+6,shade(c,.95)):box(PM,fr,xa-1,xa,-3,h,z0,z0+6,shade(c,.95));}}
// bridge piers and abutments, clear of the road below
for(const r of roads){let q=0;for(let k=0;k<r.n;k++){const dk=r.b?r.b.dk[k]:DECK[k];if(!dk||r===main&&GAPK[k]){q=20;continue;}q+=r.step;if(q<34)continue; // piers under a deck, where they don't stand on a road
    const a=r.pt(k,0,0),g=nf.at(a[0],a[2]);if(a[1]-g<3||DRV.y&&0)continue;if(RP.some((p,i)=>i%2===0&&p.y<a[1]-4&&(p.x-a[0])**2+(p.z-a[2])**2<(p.e+6)**2))continue;q=0;
    const rt=r.rt(k),fr=frame(a[0],0,a[2],Math.atan2(rt[0],rt[2])-Math.PI/2),w=r.out(k,1),c=rgb(D.pier||0xa8a49c),pm=D.pierMat||'conc',top=a[1]-1.7;
    if(D.pier2)for(const s of [-1,1])cyl(pm,(x,y,z)=>fr(x+s*w*.62,y,z),.9,.9,g-4,top,10,c);else{box(pm,fr,-2.4,2.4,g-4,top-1.4,-1.3,1.3,c);const e=w*.92;for(const zz of [-1.4,1.4]){const A=fr(-2.6,top-3.6,zz),B=fr(2.6,top-3.6,zz),C=fr(e,top-1,zz),Dd=fr(e,top,zz),E=fr(-e,top,zz),F2=fr(-e,top-1,zz);if(zz>0){quad(pm,A,B,C,F2,c);quad(pm,F2,C,Dd,E,c);}else{quad(pm,B,A,F2,C,c);quad(pm,C,F2,E,Dd,c);}}
      for(const s of [-1,1]){const A=fr(s*2.6,top-3.6,1.4),B=fr(s*2.6,top-3.6,-1.4),C=fr(s*e,top-1,-1.4),Dd=fr(s*e,top-1,1.4),E=fr(s*e,top,-1.4),G=fr(s*e,top,1.4);if(s>0){quad(pm,A,B,C,Dd,c);quad(pm,Dd,C,E,G,c);}else{quad(pm,B,A,Dd,C,c);quad(pm,C,Dd,G,E,c);}}}}}
for(const r of roads)for(let k=0;k<r.n;k++)if(D.deck!=='all'&&r.bridge[k]&&!r.bridge[r.wrap?(k+r.n-1)%r.n:Math.max(0,k-1)]||r.bridge[k]&&!r.bridge[nextOf(r,k)%r.n]){const a=r.pt(k,0,0),rt=r.rt(k),fr=frame(a[0],a[1],a[2],Math.atan2(rt[0],rt[2])-Math.PI/2),w=r.out(k,1)+.6;box('stone',fr,-w,w,-14,-.9,-1.4,1.4,shade(STONE,.85));}
// ------------------------------------------------ things standing beside the road
const PROPS={},PLANTS={},put=(n,x,y,z,sx,sy,sz,yaw,tilt=0)=>{(PROPS[n]=PROPS[n]||[]).push([x,y,z,sx,sy,sz,yaw,tilt]);},plant=(n,x,y,z,h,yaw)=>{(PLANTS[n]=PLANTS[n]||[]).push([x,y,z,h,yaw]);};
const railD=(x,z)=>{let m=1e9;if(RAIL&&D.train!==false)for(const p of RAIL.pts)m=Math.min(m,(p.x-x)**2+(p.z-z)**2);return Math.sqrt(m);};
const slope=(x,z)=>Math.hypot(nf.at(x+4,z)-nf.at(x-4,z),nf.at(x,z+4)-nf.at(x,z-4))/8;
const taken=[],free=(x,z,r)=>!DRV.box(x,z,r,r,0)&&railD(x,z)>r+6&&!nf.isHole(x,z)&&taken.every(t=>(t[0]-x)**2+(t[1]-z)**2>(t[2]+r)**2)&&!over(x,1e3,z,-10-30+r)||false;
const api={id,DECK,GAPK,SURF,wrapD,kOf,mod,L,NS,P,F,R,ridge,DRY,CX,CZ,T,D,nf,ff,SEA,rnd,vn,fbm,smooth,clamp,lerp,quad,tri,box,cyl,frame,rgb,shade,put,plant,free,taken,slope,railD,coastD,main,roads,outer,U,inTun,STONE,norm,DRV,RP};
D.dress(api);
// ------------------------------------------------ write
const OUT_G=process.env.HOME+'/Documents/racing-heritage-godot/rn/maps/',OUT_W=path.join(__dirname,'../../app/maps/');
for(const d of [OUT_G,OUT_W])fs.mkdirSync(d,{recursive:true});
function write(dir,web){
  const bufs=[],head={v:D.version||1,sea:DRY?-1000:SEA,fields:[],meshes:[],plants:{},props:{},lights:api.lights||[]};let off=0;
  const add=b=>{const pad=(4-b.length%4)%4,o=off;bufs.push(b);if(pad)bufs.push(Buffer.alloc(pad));off+=b.length+pad;return o;},buf=a=>Buffer.from(a.buffer,a.byteOffset,a.byteLength);
  for(const f of [nf,ff]){let h0=1e9,h1=-1e9;for(const h of f.H){h0=Math.min(h0,h);h1=Math.max(h1,h);}const q=new Uint16Array(f.H.length);f.H.forEach((h,i)=>q[i]=f.hole[i]?65535:Math.round((h-h0)/(h1-h0)*65000));
    const e={x0:f.x0,z0:f.z0,cs:f.cs,nx:f.nx,nz:f.nz,h0,hs:(h1-h0)/65000};
    if(web){e.h=add(buf(q));e.m=add(buf(f.M));}
    else{ // desktop: ready-made arrays (positions, normals, colours, indices by 32-cell tile)
      const n=f.nx*f.nz,p=new Float32Array(n*3),nn=new Float32Array(n*3),c=new Float32Array(n*4);
      for(let j=0;j<f.nz;j++)for(let i=0;i<f.nx;i++){const o=j*f.nx+i,x=f.x0+i*f.cs,z=f.z0+j*f.cs,a=f.H[j*f.nx+Math.max(0,i-1)],b=f.H[j*f.nx+Math.min(f.nx-1,i+1)],d=f.H[Math.max(0,j-1)*f.nx+i],g=f.H[Math.min(f.nz-1,j+1)*f.nx+i];
        p.set([x,f.H[o],z],o*3);nn.set(norm([a-b,2*f.cs,d-g]),o*3);for(let q=0;q<4;q++)c[o*4+q]=f.M[o*4+q]/255;}
      e.tiles=[];const TL=f===nf?48:200;for(let J=0;J<f.nz-1;J+=TL)for(let I=0;I<f.nx-1;I+=TL){const w=Math.min(TL,f.nx-1-I)+1,h=Math.min(TL,f.nz-1-J)+1,tp=new Float32Array(w*h*3),tn=new Float32Array(w*h*3),tc=new Float32Array(w*h*4),ix=[];
        for(let j=0;j<h;j++)for(let i=0;i<w;i++){const o=(J+j)*f.nx+I+i,t=j*w+i;for(let q=0;q<3;q++){tp[t*3+q]=q===1?Math.round(p[o*3+q]*128)/128:p[o*3+q];tn[t*3+q]=Math.round(nn[o*3+q]*127)/127;}tc.set(c.subarray(o*4,o*4+4),t*4);
          if(i<w-1&&j<h-1){const hs=[o,o+1,o+f.nx,o+f.nx+1],nh=hs.reduce((s,q)=>s+f.hole[q],0);if(f===nf?nh===0:nh<4)ix.push(t,t+1,t+w,t+1,t+w+1,t+w);}}
        if(ix.length)e.tiles.push({n:w*h,ni:ix.length,p:add(buf(tp)),nn:add(buf(tn)),c:add(buf(tc)),i:add(buf(new Int32Array(ix)))});}}
    head.fields.push(e);}
  let tv=0,tt=0;for(const m of MESH.values()){const n=m.p.length/3;tv+=n;tt+=m.i.length/3;
    const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(let i=0;i<n;i++)for(let q=0;q<3;q++){lo[q]=Math.min(lo[q],m.p[i*3+q]);hi[q]=Math.max(hi[q],m.p[i*3+q]);}
    const e={mat:m.mat,n,ni:m.i.length,lo,hi};
    if(web){const s=lo.map((l,q)=>Math.max(hi[q]-l,.01)/65535),p=new Uint16Array(n*4),nn=new Int8Array(n*4);for(let i=0;i<n;i++)for(let q=0;q<3;q++){p[i*4+q]=Math.round((m.p[i*3+q]-lo[q])/s[q]);nn[i*4+q]=Math.round(m.n[i*3+q]*127);}
      Object.assign(e,{s,p:add(buf(p)),nn:add(buf(nn)),c:add(buf(Uint8Array.from(m.c))),i:add(buf(n<65536?new Uint16Array(m.i):new Uint32Array(m.i))),w:n<65536?2:4});}
    else Object.assign(e,{p:add(buf(Float32Array.from(m.p,v=>Math.round(v*512)/512))),nn:add(buf(Float32Array.from(m.n,v=>Math.round(v*64)/64))),c:add(buf(Float32Array.from(m.c,v=>v/255))),i:add(buf(new Int32Array(m.i)))});
    head.meshes.push(e);}
  let np=0;for(const [n,l0] of Object.entries(PLANTS)){const l=web?l0.filter((_,i)=>i%(D.webThin[n]||1)===0):l0;np+=l.length;head.plants[n]={n:l.length,o:add(buf(Float32Array.from(l.flat(),v=>Math.round(v*64)/64)))};}
  for(const [n,l] of Object.entries(PROPS))head.props[n]={n:l.length,o:add(buf(Float32Array.from(l.flat(),v=>Math.round(v*64)/64)))};
  const all=Buffer.concat(bufs);head.size=all.length;fs.writeFileSync(dir+id+'.json',JSON.stringify(head,(k,v)=>typeof v==='number'?+v.toPrecision(9):v));fs.writeFileSync(dir+id+'.bin',zlib.gzipSync(all,{level:9}));
  console.log(web?'browser':'desktop',(off/1e6).toFixed(1)+' MB, packed '+(fs.statSync(dir+id+'.bin').size/1e6).toFixed(1),'mesh verts',tv,'tris',tt,'plants',np,'props',Object.entries(PROPS).map(([n,l])=>n+':'+l.length).join(' '));}
write(OUT_G,false);write(OUT_W,true);console.log('terrain',nf.nx,'x',nf.nz,'+',ff.nx,'x',ff.nz,'posts',posts);
if(process.argv[3]){ // a relief picture from above, to check by eye
  const W=nf.nx*2,H=nf.nz*2,px=Buffer.alloc(W*H*3);for(let v=0;v<H;v++)for(let u=0;u<W;u++){const x=nf.x0+u*cs/2,z=nf.z0+v*cs/2,h=nf.at(x,z),l=clamp(.62+(nf.at(x-3,z-3)-h)*-.09,.15,1.2);let c=h<SEA?[40,90+h*3,130+h*4]:[150+h*1.2,140+h*.9,85+h];if(nf.isHole(x,z))c=[255,0,255];else if(DRV.hit(x,z))c=[70,70,76];px.set(c.map(q=>clamp(q*l,0,255)|0),(v*W+u)*3);}
  const dot=(x,z,c)=>{const u=Math.round((x-nf.x0)/cs*2),v=Math.round((z-nf.z0)/cs*2);if(u>=0&&v>=0&&u<W&&v<H)px.set(c,(v*W+u)*3);};
  for(const [n,l] of Object.entries(PLANTS))if(n!=='grass')for(const p of l)dot(p[0],p[2],n.startsWith('tree')?[20,70,20]:[80,110,40]);for(const l of Object.values(PROPS))for(const p of l)dot(p[0],p[2],[230,230,240]);for(const t of taken)dot(t[0],t[1],[255,80,40]);
  fs.writeFileSync('/tmp/_q.ppm',Buffer.concat([Buffer.from(`P6 ${W} ${H} 255\n`),px]));require('child_process').execSync(`ffmpeg -v error -y -i /tmp/_q.ppm ${process.argv[3]}`);}
