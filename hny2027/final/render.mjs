// node render.mjs                      full render (4 parallel pages) + encode
// node render.mjs --frames 0-127     re-render a range, keep other frames, encode
// node render.mjs --t 1.2,3.3 --out D [--only lights,cup]   stills only
import {createRequire} from 'module';import http from 'http';import fs from 'fs';import path from 'path';import {execFileSync} from 'child_process';import {fileURLToPath} from 'url';
const {chromium}=createRequire('/opt/')('playwright');
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.dirname(here);
const arg=n=>{const i=process.argv.indexOf('--'+n);return i<0?null:process.argv[i+1]};
const mime={'.js':'text/javascript','.html':'text/html','.png':'image/png','.ttf':'font/ttf'};
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory()){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':mime[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(0,'127.0.0.1');
await new Promise(r=>srv.once('listening',r));
const stills=arg('t')?.split(',').map(Number),out=arg('out')||'/tmp/claude-0/s/460152507523/scratchpad/final_frames';
const range=arg('frames')?.split('-').map(Number);
if(!stills&&!range)fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
const jobs=stills?stills.map(t=>[t,`t${t.toFixed(2)}.png`]):Array.from({length:288},(_,i)=>[i/24,`f${String(i).padStart(4,'0')}.png`]).filter((_,i)=>!range||(i>=range[0]&&i<=range[1]));
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
let next=0,bad=false;
await Promise.all(Array.from({length:stills?1:4},async()=>{
  const p=await b.newPage({viewport:{width:1080,height:1350}});p.setDefaultTimeout(180000);
  p.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text())){console.error(m.text());if(/MODULE/.test(m.text()))bad=true}});p.on('pageerror',e=>{bad=true;console.error(String(e))});
  await p.goto(`http://127.0.0.1:${srv.address().port}/final/index.html?render${arg('only')?'&only='+arg('only'):''}`);
  await p.waitForFunction('window.ready');await p.evaluate(()=>document.fonts.ready);
  while(next<jobs.length){const[t,n]=jobs[next++];await p.evaluate(t=>window.seek(t),t);await p.screenshot({path:path.join(out,n)});}
}));
await b.close();srv.close();
if(!stills&&bad){console.error('module errors, not encoding');process.exit(1)}
if(!stills){const au=path.join(here,'audio.wav');
  execFileSync('ffmpeg',['-v','error','-y','-framerate','24','-i',out+'/f%04d.png',...(fs.existsSync(au)?['-i',au,'-c:a','aac','-b:a','192k']:[]),'-vf','scale=out_color_matrix=bt709','-c:v','libx264','-crf','16','-preset','slow','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-t','12','-movflags','+faststart',path.join(here,'hny2027_final_v3.mp4')],{stdio:'inherit'});}
