import * as THREE from 'three';
import {W,H,DUR,CAM_Z} from './core.js';
const q=new URLSearchParams(location.search), only=q.get('only')?.split(',');
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(1);renderer.setSize(W,H);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.toneMapping=THREE.NoToneMapping;
document.getElementById('stage').prepend(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color('#0B1B2E');
const camera=new THREE.PerspectiveCamera(2*Math.atan(H/200/CAM_Z)*180/Math.PI,W/H,1,80);camera.position.z=CAM_Z;
const ctx={scene,camera,renderer,fonts:{title:'../fonts/Fredoka.ttf',thai:'../fonts/Mali-Bold.ttf'}};
const mods=[];
for(const n of ['lights','world','cup','bird','title','particles','overlay','credits']){
  if(only&&!only.includes(n))continue;
  try{mods.push(await (await import(`./${n}.js`)).create(ctx));}
  catch(e){console.error('MODULE '+n+': '+(e.stack||e));}
}
const logo=new Image();logo.id='logo';logo.src='assets/logo.png';
await logo.decode().then(()=>document.getElementById('stage').append(logo)).catch(()=>{});
window.seek=t=>{const main=t<12.1;for(const m of mods)if(main||m.credits)m.update(t);if(main)renderer.render(scene,camera);};
window.ready=true;
if(!q.has('render')){const s=performance.now();(function f(){window.seek(((performance.now()-s)/1000)%DUR);requestAnimationFrame(f)})();}
