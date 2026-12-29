// is drifting worth it? Every bend on the map is taken many times: flat out, braking (from several points) and drifting
// (from several points, held for several lengths). Prints the best time of each to a point 260 m past the apex, by radius.
// ARGS: {cars:[ids]}
G.rules.wx='clear';if(typeof SET!=='undefined')SET.wx='clear';
let seed=7;Math.random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
const gk=p=>typeof carFeel==='function'?carFeel(p.spec).steer:(.85+.15*p.spec.handling)*(1.15-.15*p.spec.mass),out=[];
for(const id of ARGS.cars||['rx7']){
  G.modeSel='classic';G.lapsSel=9;setPlayerCar(CARS.findIndex(c=>c.shape.model===id));startRace();G.paused=false;G.countdown=0;G.mode='race';OBST.length=0;RAMPS.length=0;
  const p=player,bends=[];
  for(let s=0;s<L;s+=5){sample(s);const c=Math.abs(TS.c);if(c<1/140)continue;let pk=true;for(let d=-60;d<=60;d+=5){sample(s+d);if(Math.abs(TS.c)>c+1e-9)pk=false;}if(!pk)continue;
    if(GAPS.some(g=>{const d=wrapD(g.s0,s);return d>-260&&d<320;}))continue;
    if(BR.some(b=>{const d=wrapD(b.s0,s);return d>-260-b.span&&d<320&&(d>-200||wrapD(b.s0+b.span,s)>-260);}))continue;
    if(bends.length&&s-bends[bends.length-1].s<60)continue;bends.push({s,r:Math.round(1/c)});}
  const run=(b,mode,at,hold)=>{
    G.mode='race';G.raceTime=50;startRace();G.countdown=0;G.mode='race';G.raceTime=50;OBST.length=0;traffic.forEach(t=>t.down=true);rivals.forEach(r=>r.out=true);
    p.dist=mod(b.s-220)+L;p.s=mod(p.dist);p.lastLap=1;p.br=-1;p.x=0;p.speed=72;p.nitro=0;alignToTrack(p,72);const t0=p.dist,end=t0+480;let f=0,drift=0,hit=0;
    for(;f<60*20&&p.dist<end;f++){traffic.forEach(t=>t.down=true);p.nitro=0;const u=p.speed,to=b.s-220+(p.dist-t0),left=t0+220-p.dist;
      sample(b.s);const tn=-Math.sign(TS.c),hw=hwAt(-1,b.s);const look=12+u*.36,tx=left>110?tn*0:left>-10?-Math.sign((sample(b.s),TS.c))*hw*.55:0;
      sampleAt(-1,mod(p.dist)+look);const gx=TS.p.x+TS.r.x*tx,gz=TS.p.z+TS.r.z*tx;sampleE(p);const cx=TS.p.x+TS.r.x*p.x,cz=TS.p.z+TS.r.z*p.x,hx=Math.cos(p.psi),hz=Math.sin(p.psi),va=p.drift?Math.atan2(p.wvz,p.wvx):p.psi,vx=Math.cos(va),vz=Math.sin(va),dx=gx-cx,dz=gz-cz,ang=Math.atan2(vx*dz-vz*dx,vx*dx+vz*dz);
      let st=clamp(2*Math.max(u,5)*Math.sin(ang)/Math.hypot(dx,dz)/(2.6*STEER*gk(p)/(1+u/50)),-1,1),br=false;
      if(mode==='brake'&&left<at&&left>at-hold)br=true,st=0;
      if(mode==='drift'){if(!p.drift&&left<at&&left>at-30&&drift<30&&Math.abs(st)>.12){if(drift===0)brakeTap();drift++;}
        if(p.drift){drift++;if(left<at-hold)st=0;else{st=clamp(st/1.3,-1,1);if(st*p.driftDir<0)st=0;}}}
      p.botSteer=st;p.botBrake=br;const w=p.wallT;update(1/60);if(p.wallT>0&&!(w>0))hit++;if(p.wreck>0||p.oob)return {t:99};}
    return {t:f/60,v:p.speed,hit,lv:p.nitro};};
  for(const b of bends){const best=(m,A,H)=>{let k={t:99};for(const a of A)for(const h of H){const q=run(b,m,a,h);q.a=a;q.h=h;if(q.t+q.hit*.0<k.t)k=q;}return k;};
    const f=best('flat',[0],[0]),k=best('brake',[40,60,85,110],[12,28,50]),d=best('drift',[20,45,75,105],[50,90,140]);
    out.push([id,b.r,Math.round(b.s),+f.t.toFixed(2),+k.t.toFixed(2),+d.t.toFixed(2),f.hit,k.hit,d.hit]);}
  p.botSteer=p.botBrake=undefined;}
return out;
