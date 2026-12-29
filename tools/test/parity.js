// the same scripted inputs as --rntest=parity in the Godot port: the two print the same numbers
SET.wx='clear';const all=[];
for(const id of ['rx7','mustang','golf','models','jesko']){G.modeSel='classic';G.lapsSel=9;setPlayerCar(CARS.findIndex(c=>c.shape.model===id));startRace();G.countdown=0;G.mode='race';OBST.length=0;RAMPS.length=0;PADS.length=0;
  const p=player;rivals.forEach(r=>r.out=true);p.dist=400+L;p.s=400;p.br=-1;p.x=0;p.speed=50;p.nitro=1;p.surfG=undefined;alignToTrack(p,50);const o=[];
  for(let i=0;i<360;i++){traffic.forEach(t=>t.down=true);let c=[0,false];
    if(i>=40&&i<70)c=[.4,false];else if(i>=70&&i<95)c=[-.5,false];else if(i>=95&&i<125)c=[0,true];else if(i>=200&&i<262)c=[1,i<206];else if(i>=262&&i<280)c=[-.3,false];
    p.botSteer=c[0];p.botBrake=c[1];if(i===140)p.nitroLevel=4;if(i===170)p.nitroLevel=0;if(i===290)p.nitroLevel=3;if(i===315)p.nitroLevel=2;
    updatePlayer(1/60);G.raceTime+=1/60;if(i%20===19)o.push([p.speed.toFixed(3),p.x.toFixed(3),(p.dist-L).toFixed(3),p.nitro.toFixed(3),p.gear,p.sy.toFixed(4)].join('/'));}
  all.push('PARITY '+id+' '+o.join(' '));}
// a rival driven by its AI alone, for 40 seconds
startRace();G.countdown=0;G.mode='race';traffic.forEach(t=>t.down=true);rivals.forEach(q=>q.out=true);const D={drift:2},S={drift:1};
for(const id of ['m2','hellcat']){const r=rivals[0],o=[];Object.assign(r,{spec:CARS.find(c=>c.shape.model===id),br:-1,dist:700+L,s:700,x:3,speed:60,forks:{},mistake:0,air:false,ramp:null,y:0,wreck:0,lane:2,surfG:undefined,surfB:undefined,nitro:0,nitroLevel:0,drift:false,driftArm:-9,driftLock:false,drPlan:undefined,slipA:0,steerS:0,gripR:1,wallT:0,lat:0,lng:0,lastSpeed:0,visYaw:0,straighten:0,brakeT:0,bogT:0,dTurn:0,dLvl:0,exitT:0,kick:0,load:0,brakeF:0,gear:0,rpm:.2,shiftT:0,nkL:0,nkT:0,sy:0,svy:0,pin:0,off:false,slip:0,ghost:0,betaT:0,yawR:0});alignToTrack(r,60);
  for(let i=0;i<2400;i++){const cs=cornerSpeed(r)*.99,[st,br]=driveRival(r,1/60,4,D,S);r.tgt=Math.min(84,cs);r.topX=Math.max(r.spec.top,r.tgt)+7;r.brakeT=br||r.tgt<r.speed-4?r.brakeT+1/60:0;carPhysics(r,1/60,st,br,true);r.nitro=0;
    if(i%120===119)o.push([r.speed.toFixed(3),r.x.toFixed(3),(r.dist-L).toFixed(3),r.steerS.toFixed(3),r.gear,r.slipA.toFixed(4)].join('/'));}
  all.push('PARITY ai-'+id+' '+o.join(' '));}
player.botSteer=player.botBrake=undefined;return all;
