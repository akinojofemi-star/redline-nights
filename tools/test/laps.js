// lap times on an empty track, driven through the controls. ARGS: {cars:[model ids], ways:['grip','drift','full'], reps:1}
const WAY={flat:{noBrake:true},grip:{},drift:{drift:true},full:{drift:true,nitro:'perfect'}};
const res={};const names=ARGS.cars||['rx7'];
G.rules.wx='clear';if(typeof SET!=='undefined')SET.wx='clear';
let seed=7;Math.random=()=>{seed=(seed*16807)%2147483647;return seed/2147483647;};
for(const n of names){const i=CARS.findIndex(c=>c.shape.model===n);const r=res[n]={};
  for(const w of (ARGS.ways||['grip','drift','full'])){
    G.modeSel='classic';G.lapsSel=1;setPlayerCar(i);G.resShown=false;startRace();G.paused=false;G.countdown=0;G.mode='race';
    traffic.forEach(t=>{t.down=true;});rivals.forEach(q=>{q.out=true;});OBST.length=0;
    const st={cd:0,drifts:0,nitros:0,perfectAt:0},p=player;let hits=0,f=0,dT=0,nT=0;
    for(;f<60*240&&G.mode==='race';f++){T.drive(Object.assign({},WAY[w]),st);const w0=p.wallT;traffic.forEach(t=>{t.down=true;});update(1/60);if(p.wallT>0&&!(w0>0))hits++;if(p.drift)dT++;if(p.nitroLevel)nT++;}
    p.botSteer=p.botBrake=undefined;
    r[w]=[+(p.finishTime||999).toFixed(2),hits,p.stats.wrecks+(p.stats.oob||0),+(dT/60).toFixed(1),+(nT/60).toFixed(1),Math.round(p.stats.top*3.6)];}}
return res;
