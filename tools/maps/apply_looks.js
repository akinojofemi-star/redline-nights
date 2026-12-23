// Writes tools/maps/looks.js into both games (see there). Run after changing it, then node tools/prepare.js.
const fs=require('fs'),path=require('path'),src=path.join(__dirname,'../../src/redline-nights.html'),M=JSON.parse(JSON.stringify(require('./looks.js')));
const sky=JSON.parse(fs.readFileSync(path.join(__dirname,'skies.json'),'utf8')),lay={};
for(const [k,m] of Object.entries(M)){if(m.lay)lay[k]=m.lay;delete m.lay;if(m.fog[0]===0){const s=sky[k],c=[0,1,2].map(i=>Math.round(s.side[i]*.7+s.sun[i]*.15+s.back[i]*.15));m.fog[0]=c[0]<<16|c[1]<<8|c[2];}if(!m.seaCol)m.seaCol=[0x12384a,0x4f8f8c];}
let s=fs.readFileSync(src,'utf8');const put=(name,at,code)=>{const a='/*'+name+'*/',b='/*end '+name+'*/',i=s.indexOf(a);if(i>=0)s=s.slice(0,i)+a+code+b+s.slice(s.indexOf(b)+b.length);else{const j=s.indexOf(at);if(j<0)throw Error('no place for '+name);s=s.slice(0,j)+a+code+b+'\n'+s.slice(j);}};
const J=(o)=>'{\n'+Object.entries(o).map(([k,v])=>'  '+k+':'+JSON.stringify(v)).join(',\n')+'\n}';
put('LOOKS','const MAP_ID=(()=>','\n// the baked maps\' light, haze and colours, from tools/maps/looks.js (edit there)\nconst LOOKS='+J(M)+';for(const k in LOOKS)MAPS[k]=Object.assign(MAPS[k]||{},LOOKS[k]);\n');
put('LOOKS ROUTES','// dense points (about every 4 m)','\nconst LAYX='+J(lay)+';for(const k in LAYX)LAYOUTS[k]=Object.assign(LAYOUTS[k]||{},LAYX[k]);\n');
fs.writeFileSync(src,s);fs.writeFileSync(process.env.HOME+'/Documents/racing-heritage-godot/rn/looks.json',JSON.stringify({maps:M,lay},null,0));console.log('looks written for',Object.keys(M).join(' '));
