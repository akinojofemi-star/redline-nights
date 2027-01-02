// ramps taken square, crooked and half off the edge, with and without a 360: the same runs as --rntest=ramps in the Godot
// port, and the two print the same lines. (how it landed, how far it tipped or rolled, tricks, air time)
SET.wx='clear';const all=[];G.modeSel='classic';G.lapsSel=9;setPlayerCar(CARS.findIndex(c=>c.shape.model==='m2'));startRace();G.countdown=0;G.mode='race';
const p=player;rivals.forEach(r=>r.out=true);OBST.length=0;PADS.length=0;p.lastLap=1;
function run(r,x,deg,v,spin,save,back){const b0=back||3;p.spinQ=null;p.spunT=-9;p.br=-1;p.dist=r.s-b0+L;p.s=r.s-b0;p.x=x;p.y=0;p.vy=0;p.air=false;p.ramp=null;p.wreck=0;p.ghost=0;p.oob=null;p.speed=v;p.nitroLevel=0;p.drift=false;p.spin=null;p.stunt=null;p.settle=null;p.tricks=[];p.visYaw=0;p.surfG=undefined;p.airT=0;p.airMax=1;
  alignToTrack(p,v);const a=deg/57.3;p.psi+=a;p.wvx=Math.cos(p.psi)*v;p.wvz=Math.sin(p.psi)*v;const w0=p.stats.wrecks,k0=p.stats.stunts;let flew=false,mx=0,last=0,done=false;
  for(let i=0;i<200;i++){traffic.forEach(t=>t.down=true);const s=p.stunt,tip=p.air&&s&&s.t==='roll'&&!s.fixed;p.botSteer=save&&tip&&Math.abs(s.ang)>.15?-Math.sign(s.ang):0;p.botBrake=false;
    if(spin==='tap'){if(!done&&p.air&&p.airT>=.2){done=true;p.lastBrakeTap=-9;brakeTap();}}
    else if(spin!==null&&!done&&(spin<0?i/60>=-spin-1:p.air&&p.airT>=spin)){done=true;startSpin(1);}
    updatePlayer(1/60);G.raceTime+=1/60;if(p.air){flew=true;if(p.stunt&&p.stunt.ang!==undefined){last=p.stunt.ang;mx=Math.max(mx,Math.abs(last));}}
    if(flew&&!p.air||p.stats.wrecks>w0)break;}
  return [p.stats.wrecks>w0?'WRECK':p.settle&&Math.abs(p.settle.a)>.87?'side':flew?'ok':'noair',Math.round(mx*57.3),Math.round(last*57.3),p.stats.stunts-k0,p.airT.toFixed(2)].join('/');}
for(const ty of ['kicker','mega','twist']){const r=RAMPS.find(r=>r.br<0&&r.T===RAMP_TYPES[ty]);if(!r)continue;const at=d=>r.x-Math.tan(d/57.3)*(3+r.T.len*.85),o=[];
  for(const d of [0,10,-15,20,-25,30])for(const v of [40,60,80])o.push(run(r,at(d),d,v,null));
  for(const v of [40,60,80])o.push(run(r,r.x+r.T.w/2,0,v,null),run(r,r.x-r.T.w/2,0,v,null,true));
  for(const sp of [0,.15,.3,.45,.7])o.push(run(r,r.x,0,70,sp));
  for(const t of [-1.01,-1.3,-1.6,-1.9])o.push(run(r,r.x,0,60,t,false,55)); // (pressed 0 to 0.9 s into a 55 m run-up: about 1.1 s before the lip, down to on it)
  o.push(run(r,r.x,0,70,'tap'));
  all.push('RAMP '+ty+' '+o.join(' '));}
p.botSteer=p.botBrake=undefined;return all;
