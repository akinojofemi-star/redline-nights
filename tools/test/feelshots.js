// pictures of the feel: braking, a drift, leaving it, each nitro, a landing. ARGS: {car:'gr86'}
const shots={},wait=ms=>new Promise(r=>setTimeout(r,ms)),info={};
G.modeSel='classic';G.lapsSel=9;setPlayerCar(CARS.findIndex(c=>c.shape.model===(ARGS.car||'gr86')));startRace();await wait(5000);
G.countdown=0;G.mode='race';OBST.length=0;const p=player;traffic.forEach(t=>t.down=true);rivals.forEach(r=>{r.out=true;r.car.g.visible=false;});
const snap=n=>{step(1/60);const c=document.createElement('canvas');c.width=960;c.height=540;c.getContext('2d').drawImage(renderer.domElement,0,0,960,540);shots[n]=c.toDataURL('image/jpeg',.85);
  info[n]={v:Math.round(p.speed*3.6),pitch:+(p.pt||0).toFixed(3),roll:+(p.rl||0).toFixed(3),sy:+(p.sy||0).toFixed(3),dy:playerCar.wheels.map(w=>+(w.userData.dy||0).toFixed(3)),slip:+(p.slipA||0).toFixed(2),lvl:p.dLvl,blur:+RB.k.toFixed(2),fov:+camera.fov.toFixed(1),gear:p.gear,rpm:+(p.rpm||0).toFixed(2),smoke:PFX[0].live};};
const put=(s,v)=>{p.dist=mod(s)+L;p.s=mod(p.dist);p.br=-1;p.x=0;p.speed=v;p.nitroLevel=0;p.drift=false;p.ghost=0;p.wreck=0;p.nitro=1;p.lng=0;p.lastSpeed=v;alignToTrack(p,v);camInit=false;};
const go=(n,st,br)=>{for(let i=0;i<n;i++){traffic.forEach(t=>t.down=true);p.botSteer=st;p.botBrake=br;step(1/60);}};
const S0=T.clear(300);
put(S0,60);go(40,0,false);go(28,0,true);snap('1brake');
put(S0,20);go(30,0,false);snap('2accel');
put(S0,55);go(10,0,false);brakeTap();go(34,1,false);snap('3drift');go(24,1,false);snap('3drift2');go(20,-1,false);snap('3swing');go(10,-0,false);
put(S0,50);go(60,0,false);
for(const [n,l] of [['4yellow',1],['5perfect',2],['6shock',3],['7pulse',4]]){put(S0,55);go(20,0,false);p.nitro=1;p.nitroLevel=l;p.nitroStart=G.raceTime-5;go(9,0,false);snap(n);go(5,0,false);}
if(RAMPS.some(r=>r.br<0)){const r=RAMPS.find(r=>r.br<0&&!r.T.roll)||RAMPS.find(r=>r.br<0);put(r.s-60,60);p.x=r.x;alignToTrack(p,60);let was=false;for(let i=0;i<400;i++){go(1,0,false);if(p.air)was=true;else if(was)break;}go(5,0,false);snap('8land');}
p.botSteer=p.botBrake=undefined;return {info,shots};
