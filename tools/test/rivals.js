// how the rivals drive: a race on each map with a test driver as the player. ARGS: {cars:[ids], opt:{...}, diff, laps}
SET.wx='clear';SET.diff=ARGS.diff||'normal';const out=[];const cnt={hit:0,back:0,wr:0,drift:0,drifts:0,run:0,side:0};const where={};
const rb=typeof rivalBack==='function'?rivalBack:null;if(rb)rivalBack=function(r,w){cnt.back++;const k=(r.br<0?'':'b')+Math.round(posOf(r)/50)*50+(w?'off':'pin');where[k]=(where[k]||0)+1;return rb(r,w);};
let cost=0,fr=0;const ur=updateRivals;updateRivals=function(dt){const a=performance.now();ur(dt);cost+=performance.now()-a;fr++;for(const r of rivals){if(r.out)continue;cnt.run+=dt;if(r.drift){cnt.drift+=dt;if(!r._d)cnt.drifts++;}r._d=r.drift;
  if(r.wallT>0&&!r._w){cnt.hit++;const k=(r.br<0?'':'b')+Math.round(posOf(r)/50)*50;where[k]=(where[k]||0)+1;}r._w=r.wallT>0;if(r.wreck>0&&!r._r)cnt.wr++;r._r=r.wreck>0;}};
for(const id of ARGS.cars||['m2']){const q=T.race(CARS.findIndex(c=>c.shape.model===id),'classic',Object.assign({laps:ARGS.laps||2,secs:300},ARGS.opt||{drift:true,nitro:'perfect',avoid:true}));
  for(let i=0;i<60*60&&rivals.some(r=>!r.finished);i++)update(1/60);
  out.push([id,q.place,+player.finishTime.toFixed(1),...rivals.map(r=>r.name[0]+(r.finished?(r.finishTime-player.finishTime).toFixed(1):'DNF'))].join(' '));}
for(const k in cnt)cnt[k]=Math.round(cnt[k]);return {out,cnt,ms:+(cost/fr).toFixed(3),where:Object.entries(where).sort((a,b)=>b[1]-a[1]).slice(0,6).map(x=>x.join(':')).join(' '),issues:T.issues.filter(x=>/rival|NaN/.test(x)).slice(0,3)};
