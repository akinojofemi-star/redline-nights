// Sunset Coast's land and everything on it (see build_map.js)
const TOWN=[];                                   // [s0, s1] of the old town, filled in by dress
module.exports={version:1,seed:41,sea:-2,cell:7,wallCol:0xd2c6b0,
  webThin:{grass:4,rooibos:2,fern:2},
  // anticlockwise from the far east: north shore, headland, west coast, then off into the haze
  coast:[[3700,-1100],[2300,-560],[1700,-340],[1330,-232],[900,-214],[520,-196],[150,-178],[-110,-112],[-290,-66],[-460,-134],[-640,-232],[-748,-226],[-880,-90],[-1006,40],[-985,190],[-915,400],[-985,600],[-1180,900],[-1650,1500],[-2500,2400],[-3700,3400],[-3700,4600],[3700,4600]],
  coastRough:(x,z)=>x>-200&&z<0?16:46,
  cliff:(x,z,{fbm,smooth})=>smooth((-170-x)/150+(fbm(x/120,z/120,3)-.5)*.6),
  // golden hills inland, rising to a range in the south that fades in the haze
  natural:(x,z,sd,d,{fbm,ridge,smooth,lerp})=>{const inl=smooth(sd/260),far=smooth((z-560)/1500)+smooth((x-1500)/1500)*.5;
    return 1.5+Math.min(Math.max(sd,0),70)*.07+inl*(fbm(x/330,z/330,5)*42-6)+far*(ridge(x/900+3,z/900,6)*330+30)*inl+fbm(x/60,z/60,3)*5*inl;},
  // the river under the jump: from the hills in the south to a pool against the railway bank
  river:null,
  dress(A){const {CX,CZ,T,nf,SEA,rnd,vn,fbm,smooth,clamp,lerp,quad,tri,box,cyl,frame,rgb,shade,put,plant,free,taken,slope,coastD,main,roads,outer,U,inTun,STONE,DRV,norm}=A;
    const {NS,L,P,F,R,GAPK,GAPS,wrapD,kOf,TUNNEL,HW,SURF}=T,R1=(a,b)=>a+rnd()*(b-a),pick=a=>a[rnd()*a.length|0];A.lights=[];
    // ---------------- houses: whitewashed walls, deep windows with shutters, terracotta roofs, chimneys
    const WALLS=[0xf1e9da,0xefe3cb,0xe9d3ad,0xf4efe6,0xe6c9a0,0xf0ddc8],SHUT=[0x3f6f86,0x4d7a5c,0x7a5238,0x5d7f95,0x8c3f35],ROOF=[0xb4623f,0xa85536,0xbd7048,0x9c5238];
    function house(x,z,yaw,w,d,fl,o={}){const hx=w/2,hz=d/2,c=Math.cos(yaw),s=Math.sin(yaw);let lo=1e9,hi=-1e9;for(const [a,b] of [[-hx,-hz],[hx,-hz],[-hx,hz],[hx,hz],[0,0]]){const h=nf.at(x+a*c+b*s,z-a*s+b*c);lo=Math.min(lo,h);hi=Math.max(hi,h);}
      if(!o.force&&(hi-lo>5||lo<SEA+1.2||!free(x,z,Math.max(hx,hz)+1)))return false;
      const y=hi-.1,fr=frame(x,y,z,yaw),H=fl*3+.5,wc=rgb(pick(WALLS)),sh=rgb(pick(SHUT)),rc=rgb(pick(ROOF)),glass=rgb(0x27323a),trim=rgb(0xfaf6ee);taken.push([x,z,Math.max(hx,hz)+1]);
      box('plaster',fr,-hx,hx,lo-y-1.5,H,-hz,hz,wc,{noTop:true});box('stone',fr,-hx-.08,hx+.08,lo-y-1.5,.55,-hz-.08,hz+.08,shade(STONE,.8));
      // windows and doors on the four faces: a wall frame per face (u along it, out from it)
      for(const [n,ux,uz,len,off] of [[[0,1],1,0,w,hz],[[0,-1],-1,0,w,hz],[[1,0],0,-1,d,hx],[[-1,0],0,1,d,hx]]){
        const at=(u,yy,q)=>fr(ux*u+n[0]*(off+q),yy,uz*u+n[1]*(off+q)),N=Math.max(1,Math.floor(len/2.9)),door=rnd()*N|0;
        const pane=(u0,u1,y0,y1,q,col,m)=>quad(m,at(u0,y0,q),at(u1,y0,q),at(u1,y1,q),at(u0,y1,q),col);
        for(let f=0;f<fl;f++)for(let i=0;i<N;i++){const u=(i+.5)/N*len-len/2,isD=f===0&&i===door&&n[1]!==0,y0=isD?.05:f*3+1.05,y1=isD?2.35:f*3+2.45,ww=isD?.55:.5;if(!isD&&rnd()<.13)continue;
          pane(u-ww-.12,u+ww+.12,y0-.1,y1+.12,.03,trim,'plaster');pane(u-ww,u+ww,y0,y1,.05,isD?sh:rnd()<.22?rgb(0xffd79a):glass,isD?'plaster':'glass');
          if(!isD){for(const q of [-1,1]){const a=u+q*(ww+.12),b=a+q*.46;pane(Math.min(a,b),Math.max(a,b),y0-.05,y1+.05,.07,sh,'plaster');}}
          if(!isD&&f>0&&rnd()<.16){ // a little balcony
            const bf=(a,b,e)=>at(a,b,e);box('plaster',(a,b,e)=>bf(u+a,y0+b,e),-1,1,-1.15,-1,0,.95,trim,{bottom:true});for(let g=-4;g<=4;g++)box('dark',(a,b,e)=>bf(u+a,y0+b,e),g*.24-.02,g*.24+.02,-1,-.1,.88,.92,rgb(0x2d2c2c));box('dark',(a,b,e)=>bf(u+a,y0+b,e),-1,1,-.1,-.05,.86,.94,rgb(0x2d2c2c));}}}
      // gable roof with eaves, ridge along the longer side
      const lx=w>=d,a=(lx?hx:hz)+.45,b=(lx?hz:hx)+.5,rh=b*R1(.42,.55),g=(u,yy,v)=>lx?fr(u,yy,v):fr(v,yy,-u);
      quad('roof',g(-a,H-.12,b),g(a,H-.12,b),g(a,H+rh,0),g(-a,H+rh,0),rc);quad('roof',g(a,H-.12,-b),g(-a,H-.12,-b),g(-a,H+rh,0),g(a,H+rh,0),rc);
      quad('plaster',g(-a,H-.3,b),g(a,H-.3,b),g(a,H-.1,b),g(-a,H-.1,b),shade(rc,.7));quad('plaster',g(a,H-.3,-b),g(-a,H-.3,-b),g(-a,H-.1,-b),g(a,H-.1,-b),shade(rc,.7));
      {const a0=a-.45,b0=b-.5,r0=rh*b0/b;tri('plaster',g(a0,H-.05,b0),g(a0,H-.05,-b0),g(a0,H+r0,0),wc);tri('plaster',g(-a0,H-.05,-b0),g(-a0,H-.05,b0),g(-a0,H+r0,0),wc);}
      if(rnd()<.75){const u=R1(-.6,.6)*a,v=R1(-.4,.4)*b,f2=(p,q,r)=>g(u+p,q,v+r);box('plaster',f2,-.35,.35,H,H+rh+.8,-.35,.35,shade(wc,.93));box('roof',f2,-.45,.45,H+rh+.8,H+rh+.95,-.45,.45,rc);}
      return true;}
    // a palm: a curved trunk and real drooping fronds (leaflets cut from a card texture)
    // ---------------- the old town, both sides of the narrow street
    const E6=T.MARKS.edge[5];TOWN[0]=T.MARKS.apex[5]*L+70;TOWN[1]=T.MARKS.apex[6]*L-40;
    const inTown=s=>s>TOWN[0]&&s<TOWN[1];this._town=inTown;
    const along=(s,side,off)=>{const k=kOf(s),o=side*(outer(k,side)+off);return {k,x:P[k*3]+R[k*3]*o,z:P[k*3+2]+R[k*3+2]*o,y:P[k*3+1],yaw:Math.atan2(F[k*3],F[k*3+2])};};
    for(const side of [-1,1])for(const [row,o0] of [[0,2.6],[1,19],[2,37]])for(let s=TOWN[0]+R1(0,8);s<TOWN[1];){const w=R1(8,13),d=R1(8,11),q=along(s+w/2,side,o0+d/2+R1(0,row?7:1.2));
        if(rnd()<(row?.72:.92))house(q.x,q.z,q.yaw+Math.PI/2+(row?R1(-.25,.25):0),w,d,row?1+(rnd()*2|0):2+(rnd()<.35?1:0));s+=w+(row?R1(4,14):R1(.6,3.2));}
    // farms and villas scattered inland, and a row behind the beach
    for(let i=0,n=0;i<900&&n<26;i++){const s=rnd()*L,side=rnd()<.5?-1:1,q=along(s,side,R1(14,120));if(inTun(s)>=0||inTown(s))continue;if(slope(q.x,q.z)<.22&&coastD(q.x,q.z)>45&&house(q.x,q.z,q.yaw+R1(-.4,.4),R1(9,15),R1(8,11),1+(rnd()*2|0)))n++;}
    for(let s=20;s<1050;s+=R1(17,34)){const q=along(s,-1,R1(13,20));if(slope(q.x,q.z)<.3)house(q.x,q.z,q.yaw+Math.PI/2,R1(10,16),R1(9,12),2+(rnd()*2|0));}
    // the church on the edge of the old town
    for(let i=0;i<60;i++){const q=along(lerp(TOWN[0],TOWN[1],rnd()),i%2?1:-1,R1(38,70));if(slope(q.x,q.z)<.25&&free(q.x,q.z,13)){house(q.x,q.z,q.yaw,10,20,2);const y=nf.at(q.x,q.z),fr=frame(q.x+8.6*Math.cos(q.yaw),y,q.z-8.6*Math.sin(q.yaw),q.yaw),c=rgb(0xf2e8d6);
        box('plaster',fr,-2.6,2.6,-3,17,-2.6,2.6,c);box('stone',fr,-2.9,2.9,16.6,17.2,-2.9,2.9,shade(c,.9),{bottom:true});for(const v of [0,1,2,3]){const f2=(a,b,d)=>v%2?fr(d*(v>1?-1:1),b,-a*(v>1?-1:1)):fr(a*(v?-1:1),b,d*(v?-1:1));quad('dark',f2(-.7,12.5,2.65),f2(.7,12.5,2.65),f2(.7,15.4,2.65),f2(-.7,15.4,2.65),rgb(0x1d1a1a));
          tri('roof',f2(-2.8,17.2,2.8),f2(2.8,17.2,2.8),f2(0,23,0),rgb(0xa85536));}break;}}
    // ---------------- the lighthouse on the headland
    {let b=null;for(let x=-960-CX;x<-620-CX;x+=6)for(let z=-230-CZ;z<40-CZ;z+=6){const sd=coastD(x,z),h=nf.at(x,z);if(sd>13&&sd<40&&slope(x,z)<.55&&free(x,z,8)){const v=h*2-Math.hypot(x+CX+800,z+CZ+190)*.12;if(!b||v>b.v)b={x,z,v};}}
      if(b){const y=nf.at(b.x,b.z)-1,fr=frame(b.x,y,b.z,0),w=rgb(0xf3efe6),r=rgb(0xb23a2e);taken.push([b.x,b.z,8]);cyl('stone',fr,5.2,5,-4,2,20,shade(STONE,.9),true);
        for(let i=0;i<6;i++)cyl('plaster',fr,3.4-i*.22,3.4-(i+1)*.22,2+i*4,6+i*4,20,i%2?r:w);cyl('dark',fr,3,3,26,26.4,20,rgb(0x33363a),true);for(let i=0;i<20;i++){const a=i/20*6.283;box('dark',(p,q,s)=>fr(Math.cos(a)*2.85+p,q,Math.sin(a)*2.85+s),-.04,.04,26.4,27.4,-.04,.04,rgb(0x33363a));}
        cyl('dark',fr,2.88,2.88,27.35,27.45,20,rgb(0x33363a));cyl('glass',fr,1.5,1.5,26.4,29,12,rgb(0xffe6a8));cyl('plaster',fr,1.8,.15,29,30.8,14,r);A.lights.push({kind:'beacon',x:b.x,y:y+27.8,z:b.z});}
      else console.log('no place for the lighthouse');}
    // ---------------- boats: fishing boats moored inside the breakwater, yachts out on the bay
    const hull=(x,z,yaw,l,col,deck)=>{const fr=frame(x,SEA,z,yaw),n=8,w=l*.16,sec=i=>{const t=i/n,b=w*Math.pow(Math.sin(Math.PI*Math.min(1,.16+t*.84)),.6)*(t>.97?.02:1),h=l*(.1+.07*t*t);return [t*l-l/2,b,h];};
      for(let i=0;i<n;i++){const [z0,b0,h0]=sec(i),[z1,b1,h1]=sec(i+1);for(const s of [-1,1]){const a=fr(s*b0*.55,-.3,z0),b=fr(s*b1*.55,-.3,z1),c=fr(s*b1,h1,z1),d=fr(s*b0,h0,z0);s>0?quad('plaster',b,a,d,c,col):quad('plaster',a,b,c,d,col);}
        quad('wood',fr(-b0,h0-.12,z0),fr(b0,h0-.12,z0),fr(b1,h1-.12,z1),fr(-b1,h1-.12,z1),deck,[0,1,0]);}
      const [z0,b0,h0]=sec(0);quad('plaster',fr(b0*.55,-.3,z0),fr(-b0*.55,-.3,z0),fr(-b0,h0,z0),fr(b0,h0,z0),col);return fr;};
    const inBay=(x,z,r)=>coastD(x,z)<-r-4&&nf.at(x,z)<SEA-.6&&!DRV.box(x,z,r,r,0)&&A.RP.every((p,i)=>i%6||(p.x-x)**2+(p.z-z)**2>(p.e+r+7)**2)&&taken.every(t=>(t[0]-x)**2+(t[1]-z)**2>(t[2]+r)**2);
    for(let i=0,n=0;i<4000&&n<22;i++){const x=R1(60,640)-CX,z=R1(-285,-190)-CZ;if(!inBay(x,z,5))continue;n++;const l=R1(6,10),yaw=R1(-.5,.5)+1.2,c=rgb(pick([0x2f6f94,0xf0ece2,0xa83a30,0x2f7a68,0xd9a441])),fr=hull(x,z,yaw,l,c,rgb(0x9a7a56));taken.push([x,z,l*.6]);
      box('plaster',fr,-l*.09,l*.09,l*.1,l*.28,-l*.22,l*.02,rgb(0xf3efe6));box('glass',fr,-l*.092,l*.092,l*.19,l*.25,-l*.2,l*.025,rgb(0x26313a));cyl('wood',(a,b,d)=>fr(a,b,d+l*.12),.07,.05,l*.1,l*.62,6,rgb(0x6d5136));}
    for(let i=0,n=0;i<3000&&n<16;i++){const x=R1(-900,1500)-CX,z=R1(-760,-380)-CZ;if(!(nf.at(x,z)<SEA-3)||taken.some(t=>(t[0]-x)**2+(t[1]-z)**2<3600)||coastD(x,z)>-90)continue;n++;taken.push([x,z,8]);const l=R1(10,16),yaw=R1(0,6.28),fr=hull(x,z,yaw,l,rgb(0xf5f3ee),rgb(0xb08a5c)),H=l*1.35,sl=rgb(0xf7f2e6);cyl('metal',fr,.09,.06,l*.1,H,6,rgb(0xd8dadc));
      for(const m of [1,-1]){const f=(a,b,d)=>fr(a+m*.02,b,d);const T3=(a,b,c)=>m>0?tri('plaster',a,b,c,sl):tri('plaster',a,c,b,sl);T3(f(.05,l*.2,-.2),f(l*.05,l*.2,-l*.42),f(.02,H*.97,-.2));T3(f(.05,l*.16,l*.46),f(l*.05,l*.2,.4),f(.02,H*.86,.15));}}
    // ---------------- wooden power poles and their wires, along the inland side
    const WOODC=rgb(0x7a6650);let prev=null;
    for(let s=60;s<L-30;s+=43){const side=-1,k=kOf(s),q=along(s,side,6.5);let ok=inTun(s)<0&&!GAPK[k]&&!main.bridge[k]&&!T.BR.some(b=>b.side===side&&wrapD(s,b.s0)>-20&&wrapD(s,b.s0)<b.span+20)&&!DRV.box(q.x,q.z,.6,.6,0)&&!A.RP.some((p,i)=>i%5===0&&p.t>=0&&(p.x-q.x)**2+(p.z-q.z)**2<900)&&A.railD(q.x,q.z)>5&&!inTown(s);
      if(!ok){prev=null;continue;}
      const y=nf.at(q.x,q.z),fr=frame(q.x,y,q.z,q.yaw+R1(-.03,.03)),H=9.2,tl=R1(-.012,.012);const lean=(a,b,d)=>fr(a+b*tl,b,d);taken.push([q.x,q.z,1.2]);
      cyl('wood',lean,.17,.12,-1.5,H,8,shade(WOODC,R1(.85,1.1)),true);box('wood',lean,-1.25,1.25,H-.75,H-.6,-.07,.07,WOODC,{bottom:true});box('wood',lean,-.8,.8,H-1.75,H-1.62,-.07,.07,WOODC,{bottom:true});
      const ends=[[-1.1,H-.38],[0,H+.2],[1.1,H-.38],[-.65,H-1.42],[.65,H-1.42]].map(([a,b])=>{cyl('plaster',(p,r,t)=>lean(a+p,b-.22+r,t),.05,.035,0,.22,6,rgb(0xe8e6df));return lean(a,b,0);});
      if(rnd()<.18)cyl('metal',(p,r,t)=>lean(p,r,t+.42),.3,.3,H-3.6,H-2.6,10,rgb(0x9aa0a2),true);
      if(prev)ends.forEach((e,i)=>{const a=prev[i],n=8,at=t=>[lerp(a[0],e[0],t),lerp(a[1],e[1],t)-4*1.1*t*(1-t),lerp(a[2],e[2],t)];for(let j=0;j<n;j++){const u=at(j/n),v=at((j+1)/n),w=.022;const c=rgb(0x1e1d1d);
            quad('dark',[u[0],u[1]-w,u[2]],[v[0],v[1]-w,v[2]],[v[0],v[1]+w,v[2]],[u[0],u[1]+w,u[2]],c);quad('dark',[v[0],v[1]-w,v[2]],[u[0],u[1]-w,u[2]],[u[0],u[1]+w,u[2]],[v[0],v[1]+w,v[2]],c);}});
      prev=ends;}
    // ---------------- street lamps in the town and along the promenade
    for(let s=30;s<L;s+=34){const prom=s<430,town=inTown(s);if(!prom&&!town)continue;for(const side of town?[-1,1]:[1]){const q=along(s+(side>0?0:17),side,town?1.1:1.4),k=q.k;if(DRV.box(q.x,q.z,.4,.4,0)||(!T.mainWallAt(k,side)))continue;const y=nf.at(q.x,q.z),fr=frame(q.x,Math.max(y,q.y-1.3),q.z,q.yaw-side*Math.PI/2),d=rgb(0x2c3134);
        cyl('dark',fr,.13,.07,-.6,6.2,8,d);cyl('dark',fr,.2,.16,-.6,1,8,d);box('dark',fr,-.04,.04,6.0,6.12,0,1.1,d,{bottom:true});cyl('dark',(a,b,c)=>fr(a,b,c+1.1),.34,.1,5.9,6.15,10,d);cyl('glow',(a,b,c)=>fr(a,b,c+1.1),.1,.26,5.62,5.9,10,rgb(0xffdca0));const h=fr(0,5.7,1.1);A.lights.push({kind:'lamp',x:h[0],y:h[1],z:h[2]});}}
    // ---------------- rock: slabs on the steep faces, boulders, reefs at the waterline
    for(let j=0;j<nf.nz;j+=2)for(let i=0;i<nf.nx;i+=2){const x=nf.x0+i*nf.cs+R1(-5,5),z=nf.z0+j*nf.cs+R1(-5,5),d=nf.d(x,z),h=nf.at(x,z);if(d>190||h<SEA-3)continue;const sl=slope(x,z),sd=coastD(x,z);
      if(sl>.75&&d>9&&rnd()<.3){const gx=nf.at(x+5,z)-nf.at(x-5,z),gz=nf.at(x,z+5)-nf.at(x,z-5),yaw=Math.atan2(-gx,-gz),sc=R1(.55,1.15);if(free(x,z,6*sc)){put('cliff',x,h-3.4*sc,z,sc*R1(.8,1.2),sc*R1(.9,1.5),sc,yaw);taken.push([x,z,5*sc]);}}
      else if(sd<9&&sd>-12&&x+CX<-150&&rnd()<.5||sd<4&&sd>-9&&x+CX>=-150&&rnd()<.07){const sc=R1(1.2,4.2);if(free(x,z,2.2*sc))put('boulder',x,h-.25*sc,z,sc,sc*R1(.8,1.4),sc,R1(0,6.3),R1(-.2,.2));}
      else if(sd>12&&d>5&&rnd()<(sl>.35?.1:.02)){const sc=R1(.7,2.4);if(free(x,z,1.7*sc))put('boulder',x,h-.18*sc,z,sc,sc*R1(.8,1.2),sc,R1(0,6.3),R1(-.15,.15));}}
    // rocks tipped along the breakwater
    for(const r of roads)if(r.b&&r.b.kind==='long')for(let k=4;k<r.n-4;k++)for(const side of [-1,1])for(let q=0;q<2;q++){const o=side*(T.ROAD_HALF+R1(4,17)),a=r.pt(k,o,0),h=nf.at(a[0],a[2]);if(h>r.pt(k,0,0)[1]-.6||h<SEA-4||coastD(a[0],a[2])>-8||rnd()<.45)continue;const sc=R1(.8,1.9);if(!DRV.box(a[0],a[2],1.5*sc,1.5*sc,0))put('boulder',a[0],h-.15*sc,a[2],sc,sc*R1(.8,1.2),sc,R1(0,6.3),R1(-.3,.3));}
    // ---------------- planting
    const wood=(x,z)=>smooth((fbm(x/150+40,z/150,4)-.47)*7);
    const okP=(x,z,r)=>{const h=nf.at(x,z);return h>SEA+2.4&&!nf.isHole(x,z)&&!DRV.box(x,z,r,r,0)&&taken.every(t=>(t[0]-x)**2+(t[1]-z)**2>(t[2]+r)**2)&&A.railD(x,z)>r+3.4;};
    const beach=(x,z)=>nf.M[(Math.round((z-nf.z0)/nf.cs)*nf.nx+Math.round((x-nf.x0)/nf.cs))*4]>90;
    for(let z=nf.z0+20;z<nf.z0+nf.nz*nf.cs-20;z+=8.5)for(let x=nf.x0+20;x<nf.x0+nf.nx*nf.cs-20;x+=8.5){const px=x+R1(-4,4),pz=z+R1(-4,4),h=nf.at(px,pz);if(h<SEA+2.4||beach(px,pz))continue;const sl=slope(px,pz);if(sl>1.1)continue;const w=wood(px,pz),d=nf.d(px,pz),q=rnd(),sd=coastD(px,pz);
      if(q<w*.5&&sl<.75&&d>4.5&&sd>18){const n=pick(['tree1','tree1','tree2','tree2','tree3']);if(okP(px,pz,n==='tree3'?3:1.6))plant(n,px,h-.25,pz,R1(1.15,1.95)*{tree1:5,tree2:3.9,tree3:3.6}[n],R1(0,6.3));}
      else if(q<w*.5+.3&&d>1.5){const n=pick(['bush1','bush2','sears1','sears2','sears1','rooibos','rooibos']);if(okP(px,pz,1.3))plant(n,px,h-.15,pz,R1(.8,1.35)*{bush1:2.2,bush2:1.9,sears1:2.5,sears2:2.1,rooibos:1.2}[n],R1(0,6.3));}}
    // scrub and dry grass thick along the edges of the roads, thinning out
    for(const r of roads)for(let k=0;k<r.n;k++)for(const side of [-1,1]){if(!r.ok(k,side)||r.bridge[k])continue;const s0=k*r.step;if(!r.b&&inTown(s0))continue;const open=r.open(k,side),o0=r.out(k,side),n=15;
        for(let q=0;q<n;q++){const u=rnd(),off=open&&rnd()<.3?o0-R1(.4,4.5):o0+.7+Math.pow(u,2.2)*46,a=r.pt(k,side*off,0),x=a[0]+R1(-1.3,1.3),z=a[2]+R1(-1.3,1.3),y=off<o0+4?a[1]-Math.max(0,off-o0)*.125:nf.at(x,z)+.0,onV=off<o0;
          if(y<SEA+1.6||beach(x,z)&&rnd()<.8||nf.isHole(x,z))continue;if(!onV&&DRV.hit(x,z))continue;if(off>o0+4&&(slope(x,z)>1||Math.abs(nf.at(x,z)-a[1])>14))continue;const v=fbm(x/22,z/22,3);if(v<.36)continue;
          if(!onV&&q<2&&rnd()<.26&&okP(x,z,.8))plant(pick(['rooibos','bush2','sears2','bush1']),x,y-.1,z,R1(1.1,2.3),R1(0,6.3));
          else plant('grass',x,y-.06,z,onV?R1(.35,.6):R1(.8,1.7)*(.6+v),R1(0,6.3));}}
  },
  town(s){return this._town?this._town(s):false;}
};
