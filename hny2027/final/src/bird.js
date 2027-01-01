import * as THREE from 'three';
import {prog,lerp,keys,outBack,smooth,clamp,dawn,atDepth,rng,FLOOR} from './core.js';
import {ss,smin,smax,ell,sph,cone,surfaceNets,ao,phys,std,canvasTex,sheet,mesh,lathe,roundPts,lightBlend} from './hero_util.js';
import {CUPZ} from './cup.js';
// Cafe Amazon baby parrot: felt toy sculpted as one blended SDF, skinned, with the printed face projected from a canvas.
const BL=[4.55,8.25,9.9,10.9],LAND=4.46,HOPS=[6.25,6.72,7.70];
const V=(...a)=>new THREE.Vector3(...a);
// ---------------------------------------------------------------- sculpt (rest pose, feet at y=0, 1 unit = 100 px)
const dHead=(x,y,z)=>{const X=Math.abs(x);let d=ell(x,y,z,0,3.44,0,1.44,1.22,1.24);d=smin(d,ell(X,y,z,.42,3.16,.10,1.0,.90,1.02),.35);
  if(y>4.2){d=smin(d,cone(x,y,z,[-.06,4.52,.12],[.06,4.84,.14],.17,.105),.16);d=smin(d,cone(x,y,z,[.06,4.84,.14],[.17,5.08,.14],.105,.03),.05);d=smin(d,cone(x,y,z,[.22,4.55,.16],[.42,4.90,.18],.11,.03),.10)}return d};
const dBody=(x,y,z)=>smin(ell(x,y,z,0,1.38,0,1.17,.90,1.02),ell(x,y,z,0,1.84,0,.90,.62,.80),.4);
const dWingL=(x,y,z)=>{const d=cone(x,y,z*1.35,[-.80,1.98,.16],[-1.44,2.02,.48],.27,.37)/1.15;return smax(d,-(x+1.62)-.26*(y-2.02),.10)};
const dHandL=(x,y,z)=>smin(smin(sph(x,y,z,-1.77,2.04,.42,.23),sph(x,y,z,-1.85,2.19,.56,.15),.07),smin(sph(x,y,z,-1.91,2.0,.57,.155),sph(x,y,z,-1.83,1.83,.54,.145),.05),.06);
const dWingR=(x,y,z)=>{let d=cone(x,y,z*1.35,[.80,1.98,.12],[1.62,1.96,.10],.27,.39)/1.15;return smin(d,cone(x,y,z,[1.62,1.96,.02],[2.75,2.34,.02],.34,.22),.2)};
const dHandR=(x,y,z)=>smin(smin(sph(x,y,z,3.0,2.60,.66,.17),sph(x,y,z,3.03,2.38,.70,.175),.05),smin(sph(x,y,z,2.93,2.18,.66,.16),cone(x,y,z,[2.72,2.34,.05],[2.96,2.40,.48],.2,.17),.05),.05);
const dTail=(x,y,z)=>smin(cone(x,y,z,[.75,1.15,-.42],[1.33,1.10,-.40],.24,.135),cone(x,y,z,[.75,1.30,-.5],[1.22,1.36,-.5],.2,.09),.05);
const dLeg=(x,y,z,s)=>{const X=(x-s*.58);let d=cone(x,y,z,[s*.56,.72,.02],[s*.58,.20,.06],.125,.115);
  for(const[a,b]of[[-.33,.34],[0,.46],[.33,.34]])d=smin(d,smin(cone(X,y,z,[0,.15,.08],[a*.8,.125,b*.8],.115,.10),sph(X,y,z,a,.125,b,.118),.05),.05);
  d=smin(d,cone(X,y,z,[0,.15,0],[-s*.02,.11,-.24],.10,.09),.06);return smax(d,-y,.04)};
function sdf(x,y,z){let h=y>1.6?dHead(x,y,z):sph(x,y,z,0,3.3,0,1.3);
  let b=dBody(x,y,z);if(y<1)b=smin(b,Math.min(dLeg(x,y,z,1),dLeg(x,y,z,-1)),.07);
  if(x<-.4)b=smin(b,smin(dWingL(x,y,z),dHandL(x,y,z),.03),.10);
  if(x>.3){b=smin(b,smin(dWingR(x,y,z),dHandR(x,y,z),.03),.10);b=smin(b,dTail(x,y,z),.06)}
  return smin(h,b,.07)}
// ---------------------------------------------------------------- root motion, in picture units; z separate
function pose(t){
  let X=0,Y=0,z=0,s=1,sx=1,sy=1,rot=0;
  const pop=3.0,pe=3.45,HY=3.88;
  if(t<pe){const k=prog(t,pop,pe);s=lerp(.16,.96,outBack(k,1.25));Y=lerp(2.9,HY,outBack(k,.95));X=.2*k;z=CUPZ;const a=Math.sin(k*Math.PI);sy=1+.16*a;sx=1-.09*a;rot=-9*Math.sin(k*Math.PI*2)*(1-k*.4)}
  else if(t<4.0){const u=t-pe;s=.96;X=.2;z=CUPZ;Y=HY+.20*Math.sin(prog(t,pe,4.0)*Math.PI)**1.0;rot=5*Math.sin(u*7.5)*Math.exp(-u*1.9);const w=Math.exp(-u*7)*Math.sin(u*20);sy=1-.06*w;sx=1+.04*w}
  else if(t<LAND){const k=prog(t,4.0,LAND);s=lerp(.96,1,k);X=.2*(1-smooth(k));z=lerp(CUPZ,0,ss(4.08,4.33,t));
    Y=keys(t,[[4.0,HY],[4.09,HY-.26],[4.22,HY+.72,k=>1-(1-k)**2],[LAND,0,k=>k*k]]);
    sy=keys(t,[[4,1],[4.09,.86],[4.17,1.05],[4.25,.97],[LAND-.03,1.12],[LAND,1.0]]);sx=1+(1-sy)*.7;rot=5*Math.sin(k*Math.PI)}
  else{const u=t-LAND,w=Math.exp(-u*6.6)*Math.cos(u*17),b=ss(0,.045,u);sx=1+.15*w*b;sy=1-.19*w*b;rot=-1.6*Math.exp(-u*5)*Math.sin(u*15)}
  // little hop of joy for every title line
  for(const h of HOPS){const a=h-.14,u=h+.30;if(t>a&&t<h){const k=Math.sin(prog(t,a,h)*Math.PI/2);sy*=1-.065*k;sx*=1+.045*k}
    else if(t>=h&&t<u){const k=prog(t,h,u),q=Math.sin(k*Math.PI);Y+=(h===HOPS[2]?.10:.34)*q;const r=(1-k)**5;sy*=1+.05*q-.065*r;sx*=1-.03*q+.045*r;rot+=(h===HOPS[1]?-2.4:2.4)*q}
    else if(t>=u){const d=t-u,w=Math.exp(-d*9)*Math.sin(d*22+1.1)*ss(0,.04,d);sy*=1-.06*w;sx*=1+.04*w}}
  const calm=1-ss(11.0,11.62,t),q=Math.sin((t-4.9)*Math.PI*1.25)*ss(4.9,5.5,t)*calm;sy*=1+.012*q;sx*=1-.007*q;
  const st=t-7.875;if(st>0){const w=Math.exp(-st*5)*Math.sin(st*15);sy*=1-.03*w;sx*=1+.02*w}
  return{X,Y,z,s,sx,sy,rot,calm}}
// damped springs driven by the root motion, integrated once from t=0 into a table: still a pure function of t
const SR=240,NS=12.2*SR|0;
function springs(defs){const P=[];for(let i=0;i<NS+2;i++){const p=pose(i/SR);P.push([p.X,p.Y*Math.max(.3,p.s)+1.4*(p.sy-1)*3,p.rot*.0174])}
  const out={};for(const[n,fr,ze,ax,ay,ar,lim]of defs){const T=new Float32Array(NS+2),w=fr*Math.PI*2;let x=0,v=0;
    for(let i=1;i<NS+1;i++){if(i/SR>3.02){const A=c=>clamp((P[i+1][c]-2*P[i][c]+P[i-1][c])*SR*SR,-90,90),f=-ax*A(0)-ay*A(1)-ar*A(2);v+=(f-w*w*x-2*ze*w*v)/SR;x+=v/SR;x=lim*Math.tanh(x/lim*1.0001)}T[i]=x}out[n]=T}
  return(n,t)=>{const T=out[n],i=clamp(t,0,12.1)*SR,a=i|0;return lerp(T[a],T[a+1],i-a)}}

export async function create({scene}){
  const root=new THREE.Group();scene.add(root);
  const B={},bones=[],rest={},bone=(n,par,p)=>{const b=new THREE.Bone();b.name=n;rest[n]=p;const q=par?rest[par]:[0,0,0];b.position.set(p[0]-q[0],p[1]-q[1],p[2]-q[2]);(par?B[par]:root).add(b);B[n]=b;b.userData.i=bones.length;bones.push(b);return b};
  bone('body',null,[0,.62,0]);bone('head','body',[0,2.2,0]);bone('armL','body',[-.84,1.98,.1]);bone('hanL','armL',[-1.62,2.03,.38]);bone('armR','body',[.84,1.98,.08]);bone('legL','body',[-.56,.72,.02]);bone('legR','body',[.56,.72,.02]);bone('tail','body',[.85,1.15,-.42]);
  const H=.033,g=surfaceNets(sdf,[-2.25,-.1,-1.4],[3.35,5.25,1.45],H,1.6);
  const P=g.attributes.position,N=g.attributes.normal,n=P.count,col=new Float32Array(n*3),fur=new Float32Array(n),FC=new Float32Array(n),AO=new Float32Array(n),SI=new Uint16Array(n*4),SW=new Float32Array(n*4);
  const c=new THREE.Color(),C=h=>new THREE.Color(h),red=C('#dc3030'),yel=C('#f8c634'),green=C('#1f8f4a'),leg=C('#f7b92c');
  for(let i=0;i<n;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),nx=N.getX(i),ny=N.getY(i),nz=N.getZ(i),W={};const add=(b,w)=>{if(w>.001)W[b]=(W[b]||0)+w},near=d=>Math.exp(-Math.max(0,d)/.05);
    const dh=dHead(x,y,z),db=dBody(x,y,z),dwl=dWingL(x,y,z),dhl=dHandL(x,y,z),dwr=dWingR(x,y,z),dhr=dHandR(x,y,z),dt=dTail(x,y,z),dl=Math.min(dLeg(x,y,z,-1),dLeg(x,y,z,1));
    c.copy(red);let f=1;
    if(y>2.0)add('head',near(dh));add('body',near(db));
    if(x<-.5&&y<2.7){const k=near(Math.min(dwl,dhl))*ss(-.78,-1.12,x),q=ss(-1.50,-1.66,x);add('armL',k*(1-q));add('hanL',k*q);if(W.body)W.body*=1-k}
    if(x>.5&&y<3){const k=near(Math.min(dwr,dhr))*ss(.78,1.12,x);if(dt>.05){add('armR',k);if(W.body)W.body*=1-k}}
    if(x>.7&&z<0&&y<1.7&&dt<.06){add('tail',near(dt)*ss(.85,1.15,x));if(W.body)W.body*=1-ss(.95,1.2,x)}
    if(y<.8){const k=near(dl)*ss(.66,.46,y);add(x<0?'legL':'legR',k);if(W.body)W.body*=1-k}
    let L=Object.entries(W).sort((a,b)=>b[1]-a[1]).slice(0,4),s=L.reduce((a,b)=>a+b[1],0);if(s<1e-4){L=[[y>2.2?'head':'body',1]];s=1}
    L.forEach(([b,w],k)=>{SI[i*4+k]=B[b].userData.i;SW[i*4+k]=w/s});
    // colour blocking
    if(db<.05&&z>0&&y<2.35&&dh>-.02){const u=x/(.89-.14*ss(1.5,2.25,y)),v=(y-1.36)/(y>1.36?1.02:.755),q=1-ss(.97,1.03,Math.hypot(Math.abs(u)**1.15,Math.abs(v)**1.15));c.lerp(yel,q);f=lerp(1,1.7,q)}
    const arm=dwl<.04||dhl<.05;if(arm&&x<-1.2&&dhl>.012){const u=x+.27*(y-2.02);c.lerp(yel,ss(-1.415,-1.435,u));c.lerp(green,ss(-1.515,-1.535,u))}
    if(x>1.15&&y<2.9&&dhr>.02&&dwr<.05){const u=y-(1.66+.10*(x-1.2));c.lerp(yel,1-ss(.0,.03,u));c.lerp(green,ss(2.1,2.12,x))}
    if(dt<.03&&x>1.0&&z<0)c.lerp(green,ss(1.35,1.38,x+.25*(y-1.1)));
    if(dl<.05&&y<.70&&y<.62+.2*ss(0,.12,db)){const q=ss(-.01,.03,db);c.lerp(leg,q);f*=1-.75*q}
    if(dhl<.04&&x<-1.6||dhr<.04&&x>2.6)f*=.45;
    const fz=z>.1&&y>2&&dh<.03;if(fz)f*=.62;
    FC[i]=z>.1&&y>2&&dh<db+.01?1:0;AO[i]=lerp(z>.3&&dh<.02&&y>2?.56:.30,1,Math.pow(ao(sdf,x,y,z,nx,ny,nz,.8),1.1));col.set([c.r,c.g,c.b],i*3);fur[i]=f}
  g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setAttribute('aFur',new THREE.BufferAttribute(fur,1));g.setAttribute('aAO',new THREE.BufferAttribute(AO,1));g.setAttribute('aFace',new THREE.BufferAttribute(FC,1));g.setAttribute('skinIndex',new THREE.BufferAttribute(SI,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(SW,4));
  // ---------- printed face: heart mask, chin collar, blush; second map holds eye ring / happy arc / blink arc
  const FX=-1.6,FY=1.9,FS=3.2,S=2048,k=S/FS,X=x=>(x-FX)*k,Y=y=>S-(y-FY)*k;
  const maskPath=q=>{q.beginPath();q.moveTo(X(0),Y(3.90));
    q.bezierCurveTo(X(.12),Y(4.10),X(.36),Y(4.20),X(.66),Y(4.18));q.bezierCurveTo(X(1.06),Y(4.14),X(1.27),Y(3.84),X(1.27),Y(3.42));q.bezierCurveTo(X(1.27),Y(3.0),X(1.0),Y(2.62),X(.50),Y(2.53));q.bezierCurveTo(X(.30),Y(2.50),X(.14),Y(2.52),X(0),Y(2.64));
    q.bezierCurveTo(X(-.14),Y(2.52),X(-.30),Y(2.50),X(-.50),Y(2.53));q.bezierCurveTo(X(-1.0),Y(2.62),X(-1.27),Y(3.0),X(-1.27),Y(3.42));q.bezierCurveTo(X(-1.27),Y(3.84),X(-1.06),Y(4.14),X(-.66),Y(4.18));q.bezierCurveTo(X(-.36),Y(4.20),X(-.12),Y(4.10),X(0),Y(3.90));q.closePath()};
  const faceT=canvasTex(S,S,q=>{q.fillStyle='rgba(248,198,52,0)';q.fillRect(0,0,S,S);
    q.fillStyle='#f8c634';q.beginPath();q.moveTo(X(-.96),Y(2.74));q.bezierCurveTo(X(-.78),Y(2.50),X(-.80),Y(2.3),X(-.80),Y(1.9));q.lineTo(X(.80),Y(1.9));q.bezierCurveTo(X(.80),Y(2.3),X(.78),Y(2.50),X(.96),Y(2.74));q.lineTo(X(0),Y(3));q.fill();
    q.shadowColor='rgba(70,10,0,.45)';q.shadowBlur=.07*k;q.fillStyle='#fffdf9';maskPath(q);q.fill();q.shadowColor='transparent';
    q.save();maskPath(q);q.clip();for(const s of[-1,1]){const G=q.createRadialGradient(X(s*.97),Y(2.92),0,X(s*.97),Y(2.92),.21*k);G.addColorStop(0,'rgba(248,140,150,.95)');G.addColorStop(.55,'rgba(248,150,158,.85)');G.addColorStop(1,'rgba(250,170,175,0)');q.fillStyle=G;q.fillRect(0,0,S,S)}q.restore()});
  const EX=.625,EY=3.41;
  const markT=canvasTex(S,S,q=>{q.fillStyle='#000';q.fillRect(0,0,S,S);q.globalCompositeOperation='lighter';q.lineCap='round';
    for(const s of[-1,1]){q.save();q.translate(X(s*(EX+.035)),Y(EY+.03));q.scale(s,1);
      q.strokeStyle='#f00';q.lineWidth=.040*k;q.beginPath();q.ellipse(0,0,.352*k,.385*k,0,-Math.PI*.93,Math.PI*.36);q.stroke();q.restore();
      q.lineWidth=.066*k;q.strokeStyle='#0f0';q.beginPath();q.moveTo(X(s*EX-.30),Y(EY-.07));q.bezierCurveTo(X(s*EX-.17),Y(EY+.21),X(s*EX+.17),Y(EY+.21),X(s*EX+.30),Y(EY-.07));q.stroke();
      q.strokeStyle='#00f';q.beginPath();q.moveTo(X(s*EX-.29),Y(EY+.02));q.bezierCurveTo(X(s*EX-.16),Y(EY-.15),X(s*EX+.16),Y(EY-.15),X(s*EX+.29),Y(EY+.02));q.stroke()}},false);
  const mk={value:V(1,0,0)};
  // ---------- felt
  const NN=48,R=rng(77),nd=new Uint8Array(NN**3);for(let i=0;i<nd.length;i++)nd[i]=R()*255;const n3=new THREE.Data3DTexture(nd,NN,NN,NN);n3.format=THREE.RedFormat;n3.minFilter=n3.magFilter=THREE.LinearFilter;n3.wrapS=n3.wrapT=n3.wrapR=THREE.RepeatWrapping;n3.unpackAlignment=1;n3.needsUpdate=true;
  const furMat=(layer,len,skin=true,color='#fff')=>std({color,vertexColors:skin,roughness:.9},s=>{Object.assign(s.uniforms,{uL:{value:layer},uLen:{value:len},n3:{value:n3},faceT:{value:faceT},markT:{value:markT},mk});
    s.vertexShader='attribute float aFur,aAO,aFace;varying float vF,vAO,vFc;varying vec3 vR;uniform float uL,uLen;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvF=aFur;vAO=aAO;vFc=aFace;vR=position;{vec3 dr=vec3(0.,-1.,0.)-normal*dot(vec3(0.,-1.,0.),normal);transformed+=(normal*uL+dr*uL*uL*.5)*uLen*aFur;}');
    s.fragmentShader='precision highp sampler3D;uniform sampler3D n3;uniform sampler2D faceT,markT;uniform vec3 mk;varying float vF,vAO,vFc;varying vec3 vR;uniform float uL;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float skinAO=1.;{float a=texture(n3,vR*.95).r*.66+texture(n3,vR*.47+.37).r*.34;float cl=texture(n3,vR*.05).r;
      if(uL>0.&&(vF<.12||a+(cl-.5)*.14<.28+.44*uL))discard;`+(skin?`
      if(vR.z>.12&&vFc>.5){vec2 q=(vR.xy-vec2(${FX},${FY}))/${FS};vec4 f=texture(faceT,q);diffuseColor.rgb=mix(diffuseColor.rgb,f.rgb,f.a);float m=dot(texture(markT,q).rgb,mk);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.022,.009,.008),clamp(m,0.,1.));}
      skinAO=vAO;vec3 ab=diffuseColor.rgb;diffuseColor.rgb*=pow(vec3(skinAO),vec3(.72,1.,1.));`:'')+`
      diffuseColor.rgb*=mix(1.,.86+.24*uL,min(vF,1.))*(.965+.07*cl);}`).replace('#include <opaque_fragment>',`{float f=1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.);outgoingLight+=diffuseColor.rgb*(.32*f*f)*(.35+uL*.8);}\n#include <opaque_fragment>`)});
  const SH=8,LEN=.027;root.updateMatrixWorld(true);const sk=new THREE.Skeleton(bones);
  for(let i=0;i<=SH;i++){const m=new THREE.SkinnedMesh(g,furMat(i/SH,LEN));m.frustumCulled=false;m.castShadow=i===0;m.receiveShadow=false;root.add(m);m.bind(sk)}
  const at=(o,b,p)=>{const q=rest[b];o.position.set(p[0]-q[0],p[1]-q[1],p[2]-q[2]);B[b].add(o);return o};
  const surf=(x,y)=>{let z=1.6;for(let i=0;i<60;i++)z-=dHead(x,y,z)*.8;const e=.01,nn=V(dHead(x+e,y,z)-dHead(x-e,y,z),dHead(x,y+e,z)-dHead(x,y-e,z),dHead(x,y,z+e)-dHead(x,y,z-e)).normalize();return[z,nn]};
  // ---------- eyes: glossy, flat-domed buttons lying on the mask
  const eyeT=canvasTex(512,512,(q,w)=>{const G=q.createLinearGradient(0,0,0,w);G.addColorStop(0,'#0d0505');G.addColorStop(.5,'#1a0b09');G.addColorStop(.78,'#4a2419');G.addColorStop(1,'#7a4230');q.fillStyle=G;q.fillRect(0,0,w,w);const g2=q.createRadialGradient(256,230,60,256,240,175);g2.addColorStop(0,'#080303');g2.addColorStop(.75,'rgba(8,3,3,.9)');g2.addColorStop(1,'rgba(8,3,3,0)');q.fillStyle=g2;q.fillRect(0,0,w,w);q.strokeStyle='#0a0303';q.lineWidth=26;q.beginPath();q.arc(256,256,246,0,7);q.stroke()});
  const eyeE=canvasTex(512,512,(q,w)=>{q.fillStyle='#000';q.fillRect(0,0,w,w);q.filter='blur(2px)';q.fillStyle='#fff';q.beginPath();q.ellipse(178,158,66,70,0,0,7);q.fill();q.fillStyle='#eee';q.beginPath();q.arc(352,376,29,0,7);q.fill();q.fillStyle='#999';q.beginPath();q.arc(300,414,13,0,7);q.fill()});
  const eg=new THREE.SphereGeometry(1,48,36);{const q=eg.attributes.position,u=eg.attributes.uv;for(let i=0;i<q.count;i++)u.setXY(i,.5+q.getX(i)*.5,.5+q.getY(i)*.5)}
  const eyeM=phys({map:eyeT,emissive:'#ffffff',emissiveMap:eyeE,emissiveIntensity:.95,roughness:.16,clearcoat:.8,clearcoatRoughness:.05,envMapIntensity:.45}),eyes=[];
  for(const s of[-1,1]){const[z,nn]=surf(s*(EX-.01),EY-.02),e=new THREE.Group();at(e,'head',[s*(EX-.01),EY-.02,z+.02]);e.quaternion.setFromUnitVectors(V(0,0,1),V(nn.x*.85,nn.y*.85,nn.z).normalize());e.scale.set(.298,.334,.075);mesh(eg,eyeM,e,false,false);eyes.push(e)}
  // ---------- beak
  const bz=surf(0,3.2)[0],beak=new THREE.Group();at(beak,'head',[-.0,3.2,bz]);
  const ub=surfaceNets((x,y,z)=>{let d=ell(x,y,z,0,.05,.04,.205,.175,.24);d=smin(d,cone(x,y,z,[0,.02,.20],[0,-.10,.23],.10,.045),.10);const edge=-.085-.03*Math.cos(x*15)+.0;return smax(d,(edge+.02)-y+(Math.abs(x)<.07?-.03*(1-Math.abs(x)/.07):0),.05)},[-.3,-.3,-.3],[.3,.4,.45],.016,1.8);
  mesh(ub,phys({color:'#f5b51f',roughness:.55,clearcoat:.25,clearcoatRoughness:.4}),beak);
  const mouthT=canvasTex(512,512,(q,w)=>{q.fillStyle='#8a4a28';q.fillRect(0,0,w,w);const sh=(k,f)=>{q.save();q.translate(256,236);q.scale(k,k);q.fillStyle=f;q.beginPath();q.moveTo(-236,-180);q.bezierCurveTo(-230,60,-90,236,0,236);q.bezierCurveTo(90,236,230,60,236,-180);q.lineTo(236,-300);q.lineTo(-236,-300);q.fill();q.restore()};sh(.92,'#5a1a14');sh(.76,'#6d1216');q.save();q.beginPath();q.ellipse(256,300,104,120,0,0,7);q.clip();q.fillStyle='#ef7378';q.fillRect(0,0,w,w);q.restore();q.strokeStyle='rgba(190,60,70,.6)';q.lineWidth=10;q.beginPath();q.moveTo(256,230);q.lineTo(256,360);q.stroke()});
  const mg=new THREE.SphereGeometry(1,48,36);{const q=mg.attributes.position,u=mg.attributes.uv;for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i);u.setXY(i,.5+x*.5,.5+y*.5);const t=y<0?1-.50*(-y)**1.5:1;q.setX(i,x*t)}mg.computeVertexNormals()}
  const mouth=mesh(mg,phys({map:mouthT,roughness:.5,clearcoat:.3}),beak,false,false);mouth.scale.set(.205,.285,.15);mouth.position.set(0,-.17,.02);
  // ---------- party hat
  const hat=new THREE.Group(),HR=[.05,0,-.27];at(hat,'head',[.70,4.44,.16]);hat.rotation.set(...HR);
  const hatT=canvasTex(512,512,(q,w)=>{const cs=['#f0619c','#5aaee8','#b673d6','#f59a84'];for(let i=-2;i<14;i++){q.fillStyle=cs[((i%4)+4)%4];q.beginPath();const a=w-i*128;q.moveTo(0,a);q.lineTo(w,a+512);q.lineTo(w,a+512-129);q.lineTo(0,a-129);q.fill()}});hatT.wrapS=hatT.wrapT=THREE.RepeatWrapping;
  const hg=lathe(roundPts([[.42,0],[.05,1.03,.06],[0,1.07]],8),64);{const q=hg.attributes.position,u=hg.attributes.uv;for(let i=0;i<q.count;i++)u.setY(i,q.getY(i)/1.07)}
  mesh(hg,phys({map:hatT,roughness:.5,clearcoat:.3,clearcoatRoughness:.35}),hat);
  const pom=(r,color,par,p,sh=6,len=.3)=>{const gg=new THREE.IcosahedronGeometry(r,4),q=gg.attributes.position;gg.setAttribute('aFur',new THREE.BufferAttribute(new Float32Array(q.count).fill(1),1));gg.setAttribute('aAO',new THREE.BufferAttribute(new Float32Array(q.count).fill(1),1));const G=new THREE.Group();for(let i=0;i<=sh;i++)mesh(gg,furMat(i/sh,r*len,false,color),G,i===0,false);G.position.set(...p);par.add(G);return G};
  for(let i=0;i<13;i++){const a=i/13*Math.PI*2+.1;if(Math.sin(a)>-.45)pom(.108+.01*Math.sin(i*5),'#fbe0b4',hat,[Math.cos(a)*.43,.02,Math.sin(a)*.43],4,.14)}
  const top=new THREE.Group();top.position.y=1.12;hat.add(top);{const gm=phys({color:'#f7c862',roughness:.5,sheen:.5,sheenColor:new THREE.Color('#fff0c0')});mesh(new THREE.SphereGeometry(.105,24,18),gm,top,false);for(let i=0;i<30;i++){const y=1-(i+.5)/15,a=i*2.39996,r=Math.sqrt(1-y*y),d=V(Math.cos(a)*r,y,Math.sin(a)*r),m=mesh(new THREE.ConeGeometry(.042,.13,8),gm,top,false,false);m.position.copy(d).multiplyScalar(.13);m.quaternion.setFromUnitVectors(V(0,1,0),d)}}
  // ---------- iced strawberry drink
  const ice=new THREE.Group(),IH=2.10,rC=y=>lerp(.56,.90,y/IH);at(ice,'armR',[2.08,1.66,.86]);ice.rotation.set(.06,0,-.155);
  const iceT=canvasTex(2048,1024,(q,w,h)=>{const G=q.createLinearGradient(0,0,0,h);G.addColorStop(0,'#f7c3c6');G.addColorStop(.5,'#f5b0b6');G.addColorStop(.85,'#ef8f98');G.addColorStop(1,'#b3141f');q.fillStyle=G;q.fillRect(0,0,w,h);const r=rng(21);
    for(let pass=0;pass<3;pass++){q.filter=`blur(${[14,7,3][pass]}px)`;for(let i=0;i<46;i++){const a=r()*w,top=r()<.55,b=top?40+r()*170:h*.55+r()*h*.42,red=r()<.62;q.fillStyle=red?`rgba(${205+r()*25|0},${28+r()*30|0},${48+r()*25|0},${.28+.4*r()})`:`rgba(255,240,238,${.35+.35*r()})`;q.beginPath();q.ellipse(a,b,40+r()*110,10+r()*30,(r()-.5)*.9,0,7);q.fill();if(red&&r()<.5){q.beginPath();q.ellipse(a+20,b+70,10+r()*16,50+r()*70,(r()-.5)*.6,0,7);q.fill()}}}
    q.filter='blur(9px)';q.fillStyle='rgba(176,14,28,.95)';q.fillRect(0,h-64,w,70);for(let i=0;i<16;i++){q.beginPath();q.ellipse(i*w/16+r()*60,h-60,60,24+r()*36,0,0,7);q.fill()}q.filter='none';
    for(let i=0;i<120;i++){q.fillStyle='rgba(255,255,255,.35)';q.beginPath();q.arc(r()*w,r()*h,2+r()*5,0,7);q.fill()}});iceT.wrapS=THREE.RepeatWrapping;
  const ib=lathe(roundPts([[0,0],[.54,0,.10],[.90,IH]],8),96);{const q=ib.attributes.position,u=ib.attributes.uv;for(let i=0;i<q.count;i++)u.setY(i,clamp(q.getY(i)/IH))}
  mesh(ib,phys({map:iceT,roughness:.22,clearcoat:1,clearcoatRoughness:.05,envMapIntensity:.8}),ice);
  const clear=phys({color:'#ffffff',roughness:.08,clearcoat:1,transparent:true,opacity:.28,depthWrite:false});
  const rr=new THREE.TorusGeometry(.93,.045,14,96);rr.rotateX(Math.PI/2);rr.translate(0,IH,0);mesh(rr,phys({color:'#fdf1ee',roughness:.15,clearcoat:1}),ice);
  // cream mound: lumpy piped swirl with sauce drips sculpted in
  const cr=rng(4),lumps=[];for(let ring=0;ring<4;ring++){const m=[11,9,6,2][ring];for(let i=0;i<m;i++){const a=(i+ring*.5)/m*Math.PI*2+cr()*.3,q=[.68,.52,.31,.08][ring];lumps.push([Math.cos(a)*q,[.12,.38,.62,.82][ring]+cr()*.05,Math.sin(a)*q,[.24,.235,.21,.17][ring]])}}
  const drips=Array.from({length:17},(_,i)=>[i/17*Math.PI*2+cr()*.3,.12+cr()*.5,cr()*9,.030+.022*cr()]);
  const base=(x,y,z)=>{let d=ell(x,y,z,0,.10,0,.76,.74,.76);for(const l of lumps)if(Math.abs(x-l[0])<.6&&Math.abs(z-l[2])<.6)d=smin(d,sph(x,y,z,...l),.07);return smax(d,-.02-y,.05)};
  const sauce=(x,y,z)=>{const a=Math.atan2(z,x),q=Math.hypot(x,z);let s=0;for(const[b,lo,ph,w]of drips){let da=a-b-.22*Math.sin(y*9+ph)*.6;da=Math.atan2(Math.sin(da),Math.cos(da));const e=Math.abs(da)*Math.max(q,.12);s=Math.max(s,(1-ss(w*.75,w*1.5,e))*ss(lo-.05,lo+.03,y))}return s};
  const cream=surfaceNets((x,y,z)=>{const d=base(x,y,z);return d<.12&&d>-.12?d-.022*sauce(x,y,z):d},[-1.0,-.08,-1.0],[1.0,1.12,1.0],.024,1.8);
  {const q=cream.attributes.position,nn=cream.attributes.normal,cc=new Float32Array(q.count*3),a=C('#fff2e6'),b=C('#cf1522');for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),z=q.getZ(i),o=lerp(.55,1,ao(base,x,y,z,nn.getX(i),nn.getY(i),nn.getZ(i),.3));c.copy(a).lerp(b,ss(.35,.65,sauce(x,y,z)));cc.set([c.r*lerp(o,1,.25),c.g*o,c.b*o],i*3)}cream.setAttribute('color',new THREE.BufferAttribute(cc,3))}
  const cm=mesh(cream,phys({vertexColors:true,roughness:.38,clearcoat:.45,clearcoatRoughness:.2}),ice,true,false);cm.position.y=IH;
  {const im=new THREE.InstancedMesh(new THREE.DodecahedronGeometry(.032,0),std({color:'#ffffff',roughness:.7}),110),M=new THREE.Matrix4(),q=cream.attributes.position,r=rng(31);let j=0,tr=0;while(j<110&&tr++<4000){const i=r()*q.count|0;if(q.getY(i)<.22)continue;M.compose(V(q.getX(i),q.getY(i)+IH+.01,q.getZ(i)),new THREE.Quaternion().setFromEuler(new THREE.Euler(r()*6,r()*6,r()*6)),V(.7+r()*.8,.6+r()*.5,.7+r()*.8));im.setMatrixAt(j,M);im.setColorAt(j,C(['#f3cf95','#ffe9c6','#e2ab66','#f2dcc0'][j%4]));j++}ice.add(im)}
  // official logo, front of the cup, true 4:3 proportions as seen by the camera
  const lt=await new THREE.TextureLoader().loadAsync('assets/logo_plain.png');lt.colorSpace=THREE.SRGBColorSpace;lt.anisotropy=8;
  {const w=1.34,h=w*.75,y0=1.13,lg=sheet(24,10,(u,v)=>{const x=(u-.5)*w,y=y0+(v-.5)*h,r=rC(y)+.02;return[x,y,Math.sqrt(Math.max(.05,r*r-x*x*.8))+.015]});const m=mesh(lg,std({map:lt,transparent:true,roughness:.45,envMapIntensity:.6}),ice,false,false);m.renderOrder=2;m.rotation.y=-.0}
  // ---------- sparkler
  const S0=V(-1.52,1.62,.60),S1=V(-2.80,4.50,.72),sd=S1.clone().sub(S0).normalize(),stick=new THREE.Group();at(stick,'hanL',[0,0,0]);
  const rod=(a,b,r,m)=>{const o=mesh(new THREE.CylinderGeometry(r,r,a.distanceTo(b),12),m,stick);o.position.copy(a).add(b).multiplyScalar(.5);o.quaternion.setFromUnitVectors(V(0,1,0),sd);return o};
  const sM=S0.clone().lerp(S1,.50);rod(S0,sM,.022,std({color:'#77706c',metalness:.4,roughness:.45}));rod(sM,S1.clone().addScaledVector(sd,.34),.042,std({color:'#5c4a40',roughness:.9}));
  const tip=new THREE.Object3D();tip.position.copy(S1);stick.add(tip);
  const NSP=150,NQ=NSP*3,sp=new THREE.BufferGeometry(),sP=new Float32Array(NQ*12),sC=new Float32Array(NQ*16),sU=new Float32Array(NQ*8),sI=[];for(let i=0;i<NQ;i++){sU.set([0,0,1,0,1,1,0,1],i*8);sI.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3)}
  sp.setAttribute('position',new THREE.BufferAttribute(sP,3));sp.setAttribute('color',new THREE.BufferAttribute(sC,4));sp.setAttribute('uv',new THREE.BufferAttribute(sU,2));sp.setIndex(sI);
  const spM=new THREE.ShaderMaterial({...lightBlend,side:THREE.DoubleSide,uniforms:{d:{value:0}},vertexShader:'attribute vec4 color;varying vec4 c;varying vec2 u;void main(){c=color;u=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:'varying vec4 c;varying vec2 u;uniform float d;void main(){float a=1.-abs(u.y-.5)*2.;a=smoothstep(0.,.75,a)*smoothstep(0.,.25,u.x)*(1.-smoothstep(.8,1.,u.x));float v=a*c.a;gl_FragColor=vec4(c.rgb*v,v*d);}'});
  const spk=new THREE.Mesh(sp,spM);spk.frustumCulled=false;spk.renderOrder=20;scene.add(spk);
  const halM=new THREE.ShaderMaterial({...lightBlend,uniforms:{k:{value:1},d:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform float k,d;void main(){float r=length(u),w=max(0.,1.-r);float c=exp(-r*r*240.)*1.1+exp(-r*r*40.)*.5,h=w*w*w*mix(.62,.34,d);vec3 col=vec3(1.,.95,.8)*c+vec3(1.,.62,.22)*h;float al=clamp(c+h*.9,0.,1.);col=mix(col,mix(vec3(1.,.80,.42),vec3(1.,.97,.86),clamp(c,0.,1.))*al,d);gl_FragColor=vec4(col*k,al*k*d);}'});
  const halo=new THREE.Mesh(new THREE.PlaneGeometry(3.8,3.8),halM);halo.renderOrder=19;scene.add(halo);
  const pl=new THREE.PointLight('#ffb35a',0,7,1.7);scene.add(pl);
  const gnd=springs([['arm',2.6,.24,.3,.42,.5,.45],['han',3.3,.2,.4,.5,.6,.4],['hat',4.2,.16,.25,.25,.5,.3],['tail',2.6,.14,.8,.7,1.3,.7],['leg',2.3,.2,.6,.5,.8,.6],['head',2.9,.26,.22,.17,.35,.22]]);
  const tp=V();
  return{update(t){const on=t>=3.0;root.visible=spk.visible=halo.visible=on;pl.intensity=0;if(!on)return;
    const p=pose(t),iz=atDepth(p.z),c=p.calm,D=dawn(t);
    root.position.set(p.X*iz,(FLOOR+p.Y)*iz,p.z);root.scale.set(p.s*p.sx*iz,p.s*p.sy*iz,p.s*Math.sqrt(p.sx)*iz);root.rotation.set(0,0,p.rot*Math.PI/180);
    const ar=gnd('arm',t),hn=gnd('han',t),ha=gnd('hat',t),ta=gnd('tail',t),lg=gnd('leg',t),hd=gnd('head',t),air=ss(3.0,3.2,t)*(1-ss(4.38,4.47,t)),w=(f,a,ph=0)=>a*Math.sin(t*f+ph)*c;
    B.body.rotation.set(0,w(1.5,.02),w(1.9,.010));
    B.head.rotation.set(hd*.45+w(1.9,.015),w(1.1,.04),w(1.45,.030)+ha*.08);
    B.armL.rotation.set(0,0,-ar*.5-air*.10+w(2.3,.030,.5));B.hanL.rotation.set(-hn*.25,0,-hn*.28+w(2.3,.022,-.2));
    B.armR.rotation.set(-ar*.2,0,ar*.32+air*.05+w(1.9,.016,.6));
    B.legL.rotation.set(-air*.2+lg*.5,0,-air*.10-lg*.14);B.legR.rotation.set(-air*.1+lg*.5,0,air*.10+lg*.14);
    B.tail.rotation.set(0,w(4,.05),ta*.8+w(2.7,.06));hat.rotation.set(HR[0]+ha*.25,0,HR[2]+ha*.5);top.rotation.z=ha*.6;
    // eyes swap to printed arcs like the reference: curved-up on landings and hops, curved-down for a blink
    let bk=0;for(const b of BL)if(b>4.6)bk=Math.max(bk,ss(b,b+.05,t)*(1-ss(b+.09,b+.17,t)));
    const sq=Math.max(ss(4.43,4.475,t)*(1-ss(4.62,4.68,t)),...HOPS.map(h=>ss(h+.01,h+.05,t)*(1-ss(h+.18,h+.24,t))));
    const cl=Math.max(bk,sq);for(const e of eyes){e.visible=cl<.8;e.scale.y=.334*(1-.85*cl)}
    mk.value.set(1-ss(.35,.8,cl),sq>=bk?ss(.55,.85,sq):0,bk>sq?ss(.55,.85,bk):0);
    // ---- sparks
    root.updateMatrixWorld(true);tip.getWorldPosition(tp);const lit=ss(3.02,3.16,t),S=root.scale.y/iz*lit,cal=.72+.28*c;
    const fk=.86+.09*Math.sin(t*31)+.07*Math.sin(t*47+1);halo.position.copy(tp);halo.position.z+=.12;halo.scale.setScalar(Math.max(.001,S*(.94+.06*Math.sin(t*37))*lerp(1,.5,D)));halM.uniforms.k.value=fk*lerp(1,.9,D);halM.uniforms.d.value=D;spM.uniforms.d.value=D;
    pl.position.copy(tp);pl.position.x+=.35*S;pl.position.z+=.75;pl.intensity=lit*fk*lerp(13,1.6,D);
    let o=0;const put=(x0,y0,x1,y1,z,wd,r,gg,b,a)=>{const dx=x1-x0,dy=y1-y0,l=Math.hypot(dx,dy)||1,nx=-dy/l*wd,ny=dx/l*wd;sP.set([x0-nx,y0-ny,z,x1-nx,y1-ny,z,x1+nx,y1+ny,z,x0+nx,y0+ny,z],o*12);for(let k=0;k<4;k++)sC.set([r,gg,b,a],o*16+k*4);o++};
    for(let i=0;i<NSP;i++){const h=rng(i*131+7)(),rate=2.3+h*2.2,u=t*rate+h*17,nn=Math.floor(u),k=u-nn,r=rng(i*7919+nn*104729+13),a=r()*Math.PI*2,sl=.35+.65*r(),far=(.34+.52*r()**1.4)*S*cal,long=r()>.25;
      const e=1-(1-k)**2.2,e0=1-(1-Math.max(0,k-.20-.1*r()))**2.2,cx=Math.cos(a),cy=Math.sin(a),gr=-.22*k*k*S,zz=tp.z+.1+(r()-.5)*.3;
      const x1=tp.x+cx*far*e,y1=tp.y+cy*far*e+gr,x0=tp.x+cx*far*e0,y0=tp.y+cy*far*e0+gr*.5,al=(1-k**2.4)*(.55+.45*r());
      const dr=1,dg=lerp(.80+.18*(1-k),.60+.32*(1-k)**2,D),db=lerp(.45+.4*(1-k),.10+.6*(1-k)**3,D);
      put(x0,y0,x1,y1,zz,(long?.013:.02)*S*(1.15-.5*k)*(1+D*.35),dr,dg,db,al);
      // sparks fork near the end of their flight, the signature sparkler look
      const f=clamp((k-.5)/.5);if(f>0&&long){for(const q of[-1,1]){const aa=a+q*(.55+.5*r()),L=.15*S*f;put(x1,y1,x1+Math.cos(aa)*L,y1+Math.sin(aa)*L-.03*f*S,zz,.010*S*(1+D*.35),dr,dg,db,al*.9)}}
    }
    for(let i=o*12;i<sP.length;i++)sP[i]=0;for(let i=o*16;i<sC.length;i++)sC[i]=0;
    sp.attributes.position.needsUpdate=sp.attributes.color.needsUpdate=true;
  }};
}
