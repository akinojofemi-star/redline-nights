// The game's own track code (layout, forks, road widths, where cars can drive), lifted out of src/redline-nights.html and
// run in node, so the map builder works from exactly the road the game drives on.
const fs=require('fs'),path=require('path'),root=path.join(__dirname,'../..');
module.exports=function(id,layout){
  const src=fs.readFileSync(root+'/src/redline-nights.html','utf8');
  const cut=(a,b)=>{const i=src.indexOf(a),j=src.indexOf(b,i);if(i<0||j<0)throw Error('track.js: cannot find '+(i<0?a:b));return src.slice(i,j);};
  const THREE=require(root+'/app/lib/three.min.js');
  let trk=cut('const LAYOUTS={','\nfunction ribbon(pt,vLen)');
  if(layout)trk=trk.replace('// dense points (about every','LAYOUTS['+JSON.stringify(id)+']='+JSON.stringify(layout)+';\n// dense points (about every');
  const secs=cut('const EDGE={wall:0','\n// road surfaces\n'),ramps=cut('const RAMP_TYPES=','function rEnd(r,x)'),ov=cut('function mainWallAt(k,side)','const openMats='),rail=cut('const RAIL=(()=>{','const COARSE=[]');
  const code=`const V3=THREE.Vector3,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,MAP_ID=${JSON.stringify(id)},store={get:()=>null},warns=[],console={warn:m=>warns.push(m)};let player=null;
  function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;}}
  ${cut('const MAPS={','\nconst MAP_ID=')}
  const MAP=MAPS[MAP_ID];
  ${trk}\n${secs}\n${ov}\n${ramps}
${rail}
  return {RAIL,THREE,V3,MAP,LAYOUTS,MARKS,L,NS,P,F,R,C,HW,EL,ER,ROL,ROR,SURF,GAPK,OV,BR,GAPS,TUNNEL,RAMPS,DRV,TS,ROAD_HALF,GROUND_Y,sample,sampleB,sampleAt,sepB,offB,msB,sepM,offM,wrapD,mod,kOf,hwAt,mainWallAt,runs,mulberry32,clamp,lerp,warns,layoutPoints,GAP,CEN:layoutCenter(LAYOUTS[MAP_ID])};`;
  return new Function('THREE',code)(THREE);
};
