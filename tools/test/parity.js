// the same scripted inputs as --rntest=parity in the Godot port: the two print the same numbers
SET.wx='clear';const all=[];
for(const id of ['rx7','mustang','golf','models','jesko']){G.modeSel='classic';G.lapsSel=9;setPlayerCar(CARS.findIndex(c=>c.shape.model===id));startRace();G.countdown=0;G.mode='race';OBST.length=0;RAMPS.length=0;PADS.length=0;
  const p=player;rivals.forEach(r=>r.out=true);p.dist=400+L;p.s=400;p.br=-1;p.x=0;p.speed=50;p.nitro=1;p.surfG=undefined;alignToTrack(p,50);const o=[];
  for(let i=0;i<360;i++){traffic.forEach(t=>t.down=true);let c=[0,false];
    if(i>=40&&i<70)c=[.4,false];else if(i>=70&&i<95)c=[-.5,false];else if(i>=95&&i<125)c=[0,true];else if(i>=200&&i<262)c=[1,i<206];else if(i>=262&&i<280)c=[-.3,false];
    p.botSteer=c[0];p.botBrake=c[1];if(i===140)p.nitroLevel=4;if(i===170)p.nitroLevel=0;if(i===290)p.nitroLevel=3;if(i===315)p.nitroLevel=2;
    updatePlayer(1/60);G.raceTime+=1/60;if(i%20===19)o.push([p.speed.toFixed(3),p.x.toFixed(3),(p.dist-L).toFixed(3),p.nitro.toFixed(3),p.gear,p.sy.toFixed(4)].join('/'));}
  all.push('PARITY '+id+' '+o.join(' '));}
player.botSteer=player.botBrake=undefined;return all;
