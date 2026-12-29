// Runs the game in headless Chrome with no window and evaluates a script inside it, on many maps at once.
//   node tools/test/run.js <script.js> <maps: a,b,c or all> [--game=other.html] [--jobs=6] [--query=x=1] [--args=json]
// The script is the body of an async function run through __ev, with `ARGS` set and suite.js already loaded; what it
// returns is printed as one JSON line per map. --shot in the script: return {shot:dataURL,...} and it is saved to $SHOTS.
const http=require('http'),fs=require('fs'),path=require('path'),os=require('os'),{spawn}=require('child_process');
const root=fs.realpathSync(path.join(__dirname,'..','..','app')),av=process.argv.slice(2),pos=av.filter(a=>!a.startsWith('--')),opt=Object.fromEntries(av.filter(a=>a.startsWith('--')).map(a=>{const i=a.indexOf('=');return i<0?[a.slice(2),'1']:[a.slice(2,i),a.slice(i+1)];}));
const ALL='city,canyon,alpine,coast,tokyo,jungle,volcano,arctic,industrial,eifel,sakura,desert,autumn,moon,tropic,savanna,highland,retro,bayou,azure,fjord'.split(',');
const maps=pos[1]==='all'||!pos[1]?ALL:pos[1].split(','),body=fs.readFileSync(pos[0],'utf8'),suite=fs.readFileSync(path.join(__dirname,'suite.js'),'utf8');
const MIME={html:'text/html',js:'text/javascript',json:'application/json',glb:'model/gltf-binary',jpg:'image/jpeg',png:'image/png',css:'text/css',mp3:'audio/mpeg',woff2:'font/woff2',webmanifest:'application/manifest+json'};
const srv=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);let f=path.join(root,u);if(u==='/game.html'&&opt.game)f=opt.game;
  if(!f.startsWith(root)&&f!==opt.game){r.writeHead(403);return r.end();}
  if(u==='/favicon.ico'){r.writeHead(204);return r.end();}
  fs.readFile(f,(e,d)=>{if(e){r.writeHead(404);return r.end();}r.writeHead(200,{'Content-Type':MIME[f.split('.').pop()]||'application/octet-stream'});r.end(d);});});
const wait=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));const port=srv.address().port,dir=fs.mkdtempSync(path.join(os.tmpdir(),'rn-chrome-'));
  const ch=spawn('/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',['--headless=new','--remote-debugging-port=0','--user-data-dir='+dir,'--no-first-run','--mute-audio','--use-angle=metal','--window-size='+(opt.size||'1280,720'),'--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows','about:blank'],{stdio:'ignore'});
  let code=0;
  try{
    const pf=path.join(dir,'DevToolsActivePort');for(let i=0;i<100&&!fs.existsSync(pf);i++)await wait(100);await wait(200);const dp=fs.readFileSync(pf,'utf8').split('\n')[0];
    const one=async map=>{
      const t=await(await fetch(`http://127.0.0.1:${dp}/json/new?about:blank`,{method:'PUT'})).json(),ws=new WebSocket(t.webSocketDebuggerUrl);await new Promise(r=>ws.onopen=r);
      let id=0,dead=null;const P={},errs=[],die=w=>{if(dead)return;dead=w;for(const k in P){P[k]({result:{exceptionDetails:{text:w}}});delete P[k];}};const tm=setTimeout(()=>die('timed out'),1000*(opt.timeout||240));
      ws.onclose=()=>die('tab closed');ws.onmessage=e=>{const m=JSON.parse(e.data);if(m.method==='Inspector.targetCrashed')return die('tab crashed');if(m.id){P[m.id](m);delete P[m.id];}else if(m.method==='Runtime.exceptionThrown')errs.push((m.params.exceptionDetails.exception||{}).description||m.params.exceptionDetails.text);else if(m.method==='Log.entryAdded'&&m.params.entry.level==='error')errs.push(m.params.entry.text+' '+(m.params.entry.url||''));else if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')errs.push(m.params.args.map(a=>a.value||a.description).join(' '));};
      const send=(method,params)=>new Promise(r=>{if(dead)return r({result:{exceptionDetails:{text:dead}}});const i=++id;P[i]=r;ws.send(JSON.stringify({id:i,method,params}));});
      const ev=async x=>{const m=await send('Runtime.evaluate',{expression:x,awaitPromise:true,returnByValue:true});if(m.result&&m.result.exceptionDetails)throw new Error((m.result.exceptionDetails.exception||{}).description||m.result.exceptionDetails.text);return m.result&&m.result.result.value;};
      await send('Inspector.enable');await send('Runtime.enable');await send('Log.enable');
      await send('Page.navigate',{url:`http://127.0.0.1:${port}/game.html?test=1&${opt.query||''}#${map}`});
      for(let i=0;i<300;i++){await wait(100);if(await ev('typeof __ev==="function"').catch(()=>0))break;}await wait(+(opt.settle||1500));
      let out;try{await ev('__ev('+JSON.stringify(suite)+');1');out=await ev('__ev('+JSON.stringify('(async()=>{const ARGS='+(opt.args||'{}')+';'+body+'\n})()')+')');}catch(e){out={error:String(e.message).slice(0,900)};code=1;}
      if(out&&out.shots&&process.env.SHOTS){for(const k in out.shots)fs.writeFileSync(path.join(process.env.SHOTS,map+'-'+k+'.jpg'),Buffer.from(out.shots[k].split(',')[1],'base64'));out.shots=Object.keys(out.shots);}
      console.log(JSON.stringify(Object.assign({map},errs.length?{errs:errs.slice(0,6)}:{},{out})));
      clearTimeout(tm);ws.close();await fetch(`http://127.0.0.1:${dp}/json/close/${t.id}`).catch(()=>{});};
    const q=[...maps];await Promise.all(Array.from({length:Math.min(+(opt.jobs||6),q.length)},async()=>{while(q.length)await one(q.shift());}));
  }finally{ch.kill();srv.close();await wait(500);fs.rmSync(dir,{recursive:true,force:true,maxRetries:5,retryDelay:200});process.exit(code);}
})();
