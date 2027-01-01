// 11.0-17.0: the picture floats up into a clear sky, then a clean order screen. Pure function of t.
import * as THREE from 'three';
import {W,H,prog,lerp,smooth,outCubic,outBack,px} from './core.js';
import {phys,canvasTex,mesh} from './hero_util.js';
import * as Lights from './lights.js';
import * as Bird from './bird.js';
export const PHONES=['080-888-9928','081-518-0802'];
const T={pan:[11.0,12.05],head:12.1,phone:12.45,rings:[[12.60,13.35],[14.95,15.70]],nums:[13.5,13.95],free:14.5,tap:15.85};
const INK='#0e4f2e',GREEN='#1a9a50',RED='#d42a22',X=96,PX=770,PY=690;
const HANDSET='M6.6 10.8c1.4 2.8 3.8 5.1 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1C10.6 21 3 13.4 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z';
const expo=k=>k>=1?1:1-2**(-10*k);
const ringing=t=>{let v=0;for(const[a,b]of T.rings)if(t>=a&&t<=b)v=Math.min(1,(t-a)*14,(b-t)*10)*(.35+.65*Math.abs(Math.cos((t-a)/(b-a)*Math.PI)));return v};

export async function create(ctx){
  const stage=document.getElementById('stage');
  await Promise.all(['600','500'].map(w=>document.fonts.load(w+' 60px Prompt','สั่งเลยส่งฟรีไกลถึง กม. 0123 Order')));
  const text=(x,y,s,w,fill,str,extra='')=>`<text x="${x}" y="${y}" font-family="Prompt" font-weight="${w}" font-size="${s}" fill="${fill}" ${extra}>${str}</text>`;
  // text that slides up from behind an invisible edge
  const reveal=(id,x,y,w,h,inner)=>`<clipPath id="c_${id}"><rect x="${x-8}" y="${y}" width="${w}" height="${h}"/></clipPath><g clip-path="url(#c_${id})"><g id="${id}">${inner}</g></g>`;
  const layer=document.createElement('div');layer.style.cssText='position:absolute;left:0;top:0;width:1080px;height:1350px;overflow:hidden;background:linear-gradient(#dff3f0 0%,#cbebe6 55%,#a6dbd6 100%)';
  const cloud=(x,y,k,o)=>`<g transform="translate(${x} ${y}) scale(${k})" opacity="${o}"><rect x="-170" y="-34" width="340" height="68" rx="34"/><circle cx="-48" cy="-38" r="58"/><circle cx="48" cy="-26" r="44"/></g>`;
  const back=document.createElement('div'),front=document.createElement('div');for(const d of[back,front])d.style.cssText='position:absolute;inset:0';
  back.innerHTML=`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><g id="cl1" fill="#fff">${cloud(200,1215,.9,.55)}</g><g id="cl2" fill="#fff">${cloud(900,215,.72,.6)}</g>
    <circle id="disc" cx="${PX}" cy="${PY}" r="0" fill="#fff" opacity=".62"/><g id="waves" fill="none" stroke="#fff"></g></svg>`;
  const num=(i,y)=>`<circle id="ib${i}" cx="${X+29}" cy="${y-19}" r="29" fill="${GREEN}"/><g id="ic${i}"><path transform="translate(${X+29} ${y-19}) scale(1.42) translate(-12 -12)" d="${HANDSET}" fill="#fff"/></g>${reveal('n'+i,X+80,y-62,420,84,text(X+80,y,50,600,INK,PHONES[i],'letter-spacing=".5"'))}<rect id="ln${i}" x="${X}" y="${y+36}" width="0" height="2" fill="${INK}" opacity=".18"/>`;
  front.innerHTML=`<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    ${reveal('h1',X,440,470,138,text(X-4,540,96,600,INK,'สั่งเลย'))}
    ${reveal('h2',X,576,470,50,text(X,612,31,500,GREEN,'Order with us now','letter-spacing=".6"'))}
    <rect id="bar" x="${X}" y="652" width="0" height="6" rx="3" fill="${RED}"/>
    ${num(0,762)}${num(1,870)}
    <clipPath id="c_f"><rect id="fclip" x="${X}" y="940" width="0" height="76" rx="38"/></clipPath><g clip-path="url(#c_f)"><rect x="${X}" y="940" width="372" height="76" rx="38" fill="${RED}"/><g id="ft">${text(X+34,989,31,600,'#fff','ส่งฟรี')}${text(X+148,989,31,500,'#fff','ไกลถึง 10 กม.')}</g></g>
    <g id="note">${text(X,1300,18,500,'#3f6f68','*ภาพเพื่อการโฆษณาเท่านั้น')}</g></svg>`;
  const r3=new THREE.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:true});r3.setPixelRatio(1);r3.setSize(W,H);r3.setClearColor(0,0);r3.shadowMap.enabled=true;r3.shadowMap.type=THREE.PCFSoftShadowMap;r3.toneMapping=THREE.NoToneMapping;
  // the bird poses once for the caller picture on the phone
  const face=document.createElement('canvas');face.width=face.height=480;{const B=new THREE.Scene(),c=ctx.camera.clone(),l=await Lights.create({scene:B,renderer:r3}),b=await Bird.create({scene:B,renderer:r3,camera:c,fonts:ctx.fonts});
    c.setViewOffset(W,H,392,790,300,375);l.update(12);b.update(9.7);r3.render(B,c);face.getContext('2d').drawImage(r3.domElement,0,0,1080,1080,0,0,480,480);}
  r3.domElement.style.cssText='position:absolute;left:0;top:0;filter:drop-shadow(0 34px 30px rgba(14,79,46,.22))';
  layer.append(back,r3.domElement,front);stage.append(layer);
  const A=new THREE.Scene(),cA=ctx.camera.clone(),lA=await Lights.create({scene:A,renderer:r3}),ph=new THREE.Group();A.add(ph);
  const slab=(w,h,rad,d,b)=>{const s=new THREE.Shape(),x=w/2-b,y=h/2-b,q=rad-b;s.moveTo(-x+q,-y);s.lineTo(x-q,-y);s.absarc(x-q,-y+q,q,-Math.PI/2,0);s.lineTo(x,y-q);s.absarc(x-q,y-q,q,0,Math.PI/2);s.lineTo(-x+q,y);s.absarc(-x+q,y-q,q,Math.PI/2,Math.PI);s.lineTo(-x,-y+q);s.absarc(-x+q,-y+q,q,Math.PI,Math.PI*1.5);
    const g=new THREE.ExtrudeGeometry(s,{depth:d-2*b,bevelThickness:b,bevelSize:b,bevelSegments:8,curveSegments:24});g.translate(0,0,-d/2+b);return g};
  mesh(slab(2.9,5.9,.46,.32,.09),phys({color:'#f6f7f4',roughness:.3,clearcoat:1,clearcoatRoughness:.12}),ph,false,false);
  const scr=canvasTex(840,1760,(g,w,h)=>{const rr=(x,y,a,b,r)=>{g.beginPath();g.roundRect(x,y,a,b,r)};g.fillStyle='#10201a';rr(0,0,w,h,118);g.fill();const q=g.createLinearGradient(0,0,0,h);q.addColorStop(0,'#1f9d55');q.addColorStop(1,'#0c5a33');g.fillStyle=q;rr(20,20,w-40,h-40,100);g.fill();
    g.fillStyle='#10201a';rr(w/2-105,58,210,48,24);g.fill();
    g.save();g.beginPath();g.arc(w/2,560,205,0,7);g.fillStyle='#e9f7ef';g.fill();g.clip();g.drawImage(face,w/2-215,350,430,430);g.restore();
    g.textAlign='center';g.fillStyle='#fff';g.font='600 62px Prompt';g.fillText('อเมซอน ตลาดอรัญฯ',w/2,905);g.globalAlpha=.75;g.font='500 42px Prompt';g.fillText('กำลังโทร',w/2,985);g.globalAlpha=1;});
  scr.anisotropy=8;const sm=new THREE.Mesh(new THREE.PlaneGeometry(2.74,5.74),new THREE.MeshBasicMaterial({map:scr,transparent:true}));sm.position.z=.163;sm.renderOrder=1;ph.add(sm);
  const btnT=canvasTex(256,256,(g,w)=>{g.fillStyle='#fff';g.beginPath();g.arc(w/2,w/2,w/2-4,0,7);g.fill();g.translate(w/2,w/2);g.scale(5,5);g.translate(-12,-12);g.fillStyle='#14834a';g.fill(new Path2D(HANDSET))});
  const btn=new THREE.Mesh(new THREE.PlaneGeometry(.74,.74),new THREE.MeshBasicMaterial({map:btnT,transparent:true}));btn.position.set(0,-1.75,.17);btn.renderOrder=3;btn.material.depthWrite=sm.material.depthWrite=false;ph.add(btn);
  const rip=new THREE.Mesh(new THREE.RingGeometry(.94,1,64),new THREE.MeshBasicMaterial({color:'#fff',transparent:true}));rip.position.set(0,-1.75,.168);rip.renderOrder=2;ph.add(rip);
  const moving=[...stage.querySelectorAll('canvas')].filter(c=>c!==r3.domElement);
  const $=id=>layer.querySelector('#'+id),up=(id,t,a,h,d=.6)=>$(id).setAttribute('transform',`translate(0 ${h*(1-expo(prog(t,a,a+d)))})`);
  return{credits:true,update(t){
    const k=smooth(smooth(prog(t,...T.pan))*.35+prog(t,...T.pan)*.65),dy=Math.round(H*k);
    moving.forEach(c=>{c.style.transform=`translateY(${dy}px)`;c.style.visibility=dy>=H?'hidden':'visible'});
    layer.style.transform=`translateY(${dy-H}px)`;layer.style.visibility=dy?'visible':'hidden';
    // logo travels from the centre to the top of the text column
    const logo=document.getElementById('logo');if(logo){const q=smooth(prog(t,11.45,12.2));logo.style.transformOrigin='0 0';logo.style.transform=`translate(${lerp(0,X-410-12,q)}px,${lerp(0,230,q)}px) scale(${lerp(1,.78,q)})`}
    if(!dy)return;
    const u=t-12,ring=ringing(t),sh=ring*Math.sin(t*78);
    $('cl1').setAttribute('transform',`translate(${u*9} 0)`);$('cl2').setAttribute('transform',`translate(${-u*7} ${-90*(1-k)})`);
    up('h1',t,T.head,150);up('h2',t,T.head+.14,60);$('bar').setAttribute('width',72*expo(prog(t,T.head+.3,T.head+.9)));
    T.nums.forEach((a,i)=>{const y=(i?870:762)-19,p=prog(t,a-.06,a+.3),s=p<=0?0:outBack(p,1.6);$('ib'+i).setAttribute('r',Math.max(0,29*s*(1+.07*ring)));$('ic'+i).setAttribute('transform',`translate(${X+29} ${y}) rotate(${15*ring*Math.sin(t*60+i)}) scale(${Math.max(.0001,s)}) translate(${-X-29} ${-y})`);
      up('n'+i,t,a,90);$('ln'+i).setAttribute('width',440*expo(prog(t,a+.1,a+.9)))});
    $('fclip').setAttribute('width',372*expo(prog(t,T.free,T.free+.7)));$('ft').setAttribute('transform',`translate(${-36*(1-expo(prog(t,T.free+.08,T.free+.8)))} 0)`);
    $('note').setAttribute('opacity',prog(t,12.1,12.5));
    const dk=expo(prog(t,T.phone-.22,T.phone+.6));$('disc').setAttribute('r',Math.max(0,dk*(282+4*Math.sin(u*2))));
    let wv='';if(ring>0){const a=T.rings.find(([a,b])=>t>=a&&t<=b)[0];for(let i=0;i<2;i++){const q=((t-a)*1.9+i/2)%1;wv+=`<circle cx="${PX}" cy="${PY}" r="${282+110*outCubic(q)}" stroke-width="${5*(1-q)+.5}" opacity="${((1-q)*Math.min(1,(t-a)*8)*Math.min(1,ring*3)).toFixed(3)}"/>`}}$('waves').innerHTML=wv;
    const p=prog(t,T.phone-.1,T.phone+.55),e=p<=0?0:outBack(p,1.1);ph.visible=p>0;ph.position.copy(px(PX+4*sh,PY+5*Math.sin(u*1.8)+900*(1-e)));
    ph.rotation.set(.02,-.30-.05*Math.sin(u*1.4)-.9*(1-Math.min(1,e)),(-6+2.6*sh)*Math.PI/180);
    const tap=Math.exp(-(((t-T.tap-.05)/.07)**2)),r=prog(t,T.tap+.02,T.tap+.6);btn.scale.setScalar(1-.16*tap+.04*ring);rip.visible=r>0&&r<1;rip.scale.setScalar(lerp(.4,.95,outCubic(r)));rip.material.opacity=.8*(1-r);
    lA.update(12);r3.render(A,cA);
  }};
}
