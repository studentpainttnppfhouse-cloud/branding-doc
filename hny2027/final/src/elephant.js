import * as THREE from 'three';
import {prog,lerp,keys,outCubic,outBack,inCubic,smooth,clamp,dawn,glow,atDepth,rng,px,FLOOR} from './core.js';
import {ss,smin,smax,ell,sph,cone,surfaceNets,ao,phys,std,canvasTex,sheet,mesh,lathe,roundPts,lightBlend} from './hero_util.js';
import {CUPZ} from './cup.js';
const BL=[4.55,8.25,9.9,10.9],LAND=4.46,HOPS=[6.25,6.72,7.70];
const V=(...a)=>new THREE.Vector3(...a);
// ---------------------------------------------------------------- sculpt (rest pose, feet at y=0)
const TP=[[0,3.2,.9],[-.08,3.04,1.46],[-.40,2.74,1.84],[-.95,2.52,2.02],[-1.52,2.60,2.0],[-1.98,2.98,1.92],[-2.22,3.42,1.84],[-2.20,3.84,1.80],[-1.92,4.0,1.88],[-1.74,3.80,2.0]].map(p=>V(...p));
const TC=new THREE.CatmullRomCurve3(TP,false,'centripetal'),NT=56,TS=Array.from({length:NT+1},(_,i)=>{const p=TC.getPoint(i/NT);return[p.x,p.y,p.z]});
const TR=s=>lerp(.455,.20,Math.pow(s,.72))*(1+.05*ss(.9,1,s))-.022*(Math.cos(s*Math.PI*2*15)*.5+.5)**3*ss(.06,.16,s)*(1-ss(.7,.9,s));
let hitS=0;
function dTrunk(x,y,z){let b=1e9,bs=0;for(let i=0;i<NT;i++){const a=TS[i],c=TS[i+1],ux=c[0]-a[0],uy=c[1]-a[1],uz=c[2]-a[2],px=x-a[0],py=y-a[1],pz=z-a[2],h=Math.min(1,Math.max(0,(px*ux+py*uy+pz*uz)/(ux*ux+uy*uy+uz*uz))),s=(i+h)/NT,d=Math.hypot(px-ux*h,py-uy*h,pz-uz*h)-TR(s);if(d<b){b=d;bs=s}}hitS=bs;return b}
const ear2=(X,y)=>{let d=Math.hypot((X-1.98)/1.0,(y-3.84)/1.0)-.98;d=smin(d,Math.hypot(X-2.02,y-2.98)-.66,.7);return smin(d,Math.hypot(X-1.3,y-3.7)-.55,.5)};
const earZ=(X,y)=>-.20-.16*(X-1.3)*(X-1.3)*.7+.10*Math.sin((y-2.6)*1.9)+.26*ss(3.3,2.3,y);
function dEar(X,y,z){const d2=ear2(X,y),w=z-earZ(X,y),q=Math.max(d2+.2,0),d=Math.hypot(q,w)-.2;
  const inn=ss(-.16,-.42,d2);return d+(w>0?inn*.13*(1-ss(1.55,1.2,X)):0)}
const EYE=[.71,3.56,1.06],ER=[.285,.345,.22];
function dHead(x,y,z){const X=Math.abs(x);let d=ell(x,y,z,0,3.56,0,1.60,1.34,1.32);
  d=smin(d,sph(X,y,z,.74,2.86,.42,.80),.6);d=smin(d,ell(x,y,z,.14,2.50,.72,.62,.5,.54),.45);
  // three soft tufts of baby hair
  if(y>4.4){d=smin(d,cone(x,y,z,[-.24,4.74,.2],[-.34,5.02,.26],.15,.10),.2);d=smin(d,cone(x,y,z,[-.34,5.02,.26],[-.58,5.17,.3],.11,.05),.08);d=smin(d,cone(x,y,z,[-.10,4.80,.2],[-.12,5.20,.26],.13,.05),.16);d=smin(d,cone(x,y,z,[-.02,4.82,.2],[.12,5.04,.26],.11,.05),.12)}return d}
const MX=.26,MY=2.56;
const dMouth=(x,y,z)=>{const u=x-MX,top=(y-MY)-.55*u*u+.02;let d=smax(ell(u,y-MY,0,0,0,0,.44,.46,1),top,.07);return smax(d,.72-z,.05)};
const dArm=(x,y,z,s)=>s>0?smin(cone(x,y,z,[.72,1.62,.25],[1.55,1.62,.85],.40,.36),sph(x,y,z,1.92,1.86,1.02,.40),.35):smin(cone(x,y,z,[-.72,1.62,.25],[-1.38,1.28,.72],.40,.37),sph(x,y,z,-1.50,1.22,.80,.39),.3);
const dLeg=(x,y,z,s)=>smax(smin(cone(x,y,z,[s*.5,.95,.08],[s*.60,.42,.22],.48,.46),ell(x,y,z,s*.62,.22,.34,.53,.36,.56),.2),-y,.14);
const dBody=(x,y,z)=>ell(x,y,z,0,1.18,0,1.12,1.10,1.0);
function sdf(x,y,z,full=true){const X=Math.abs(x);let h=dHead(x,y,z);
  if(y>1.9)h=smin(h,dEar(X,y,z),.22);
  if(y>1.6&&z>.1){const t=dTrunk(x,y,z);h=smin(h,t,lerp(.42,.03,ss(.06,.3,hitS)))}
  if(z>.3&&y<3.2){h=smax(h,-dMouth(x,y,z),.06)}
  {const e=ell(X,y,z,EYE[0],EYE[1],EYE[2]+.04,ER[0]*1.02,ER[1]*1.02,ER[2]*1.15);h=smax(h,-e,.10)}
  let b=dBody(x,y,z);if(y<1.7)b=smin(b,smin(dLeg(x,y,z,1),dLeg(x,y,z,-1),.05),.22);
  b=smin(b,Math.min(dArm(x,y,z,1),dArm(x,y,z,-1)),.22);return smin(h,b,.12)}
// ---------------------------------------------------------------- root motion, in picture units; z separate
function pose(t){
  let X=0,Y=0,z=0,s=1,sx=1,sy=1,rot=0;
  const pop=3.0,pe=3.45,HY=4.02;
  if(t<pe){const k=prog(t,pop,pe);s=lerp(.16,.96,outBack(k,1.25));Y=lerp(2.9,HY,outBack(k,1.15));X=.2*k;z=CUPZ;const a=Math.sin(k*Math.PI);sy=1+.16*a;sx=1-.09*a;rot=-9*Math.sin(k*Math.PI*2)*(1-k*.4)}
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
// swept strip/tube with a super-elliptic section
function sweep(curve,nu,w,h,up,{closed=false,nv=20,e=.7}={}){const P=curve.getSpacedPoints(nu);return sheet(nu,nv,(u,v)=>{const i=Math.round(u*nu),p=P[i],n=closed?nu:0,a=closed?P[(i-1+n)%n]:P[Math.max(0,i-1)],b=closed?P[(i+1)%n]:P[Math.min(nu,i+1)],T=b.clone().sub(a).normalize(),U=up(u,p),N=T.clone().cross(U).normalize(),B=N.clone().cross(T).normalize(),q=-v*Math.PI*2,c=Math.cos(q),s=Math.sin(q),f=(x)=>Math.sign(x)*Math.abs(x)**e;return[...p.clone().addScaledVector(N,f(c)*h(u)).addScaledVector(B,f(s)*w(u)).toArray()]})}

export async function create({scene}){
  const root=new THREE.Group();scene.add(root);
  // ---------- bones
  const B={},bones=[],rest={},bone=(n,par,p)=>{const b=new THREE.Bone();b.name=n;rest[n]=p;const q=par?rest[par]:[0,0,0];b.position.set(p[0]-q[0],p[1]-q[1],p[2]-q[2]);b.userData.p=b.position.clone();(par?B[par]:root).add(b);B[n]=b;b.userData.i=bones.length;bones.push(b);return b};
  bone('body',null,[0,.55,0]);bone('head','body',[0,2.1,.05]);
  for(const[s,n]of[[-1,'L'],[1,'R']]){bone('ear'+n,'head',[s*1.28,3.75,-.05]);bone('eab'+n,'ear'+n,[s*2.0,3.5,-.15]);bone('leg'+n,'body',[s*.52,.85,.08]);bone('arm'+n,'body',[s*.80,1.62,.28])}
  const TB=7;for(let i=0;i<TB;i++)bone('t'+i,i?'t'+(i-1):'head',TC.getPoint(i/TB*.96+.02).toArray());
  // ---------- skin mesh
  const H=.036,g=surfaceNets((x,y,z)=>sdf(x,y,z),[-3.2,-.1,-1.55],[3.2,5.45,2.7],H,1.5);
  const P=g.attributes.position,N=g.attributes.normal,n=P.count,col=new Float32Array(n*3),fur=new Float32Array(n),SI=new Uint16Array(n*4),SW=new Float32Array(n*4);
  const c=new THREE.Color(),C=h=>new THREE.Color(h),grey=C('#aca8ae'),grey2=C('#c6bdbd'),pink=C('#f0928c'),cream=C('#f1e2cf'),blush=C('#f0766f'),mouth=C('#6b1420'),deep=C('#2c0710'),brow=C('#5d4f52');
  for(let i=0;i<n;i++){const x=P.getX(i),y=P.getY(i),z=P.getZ(i),X=Math.abs(x),nx=N.getX(i),ny=N.getY(i),nz=N.getZ(i),S=x<0?'L':'R',sg=x<0?-1:1;
    const dh=dHead(x,y,z),de=dEar(X,y,z),dt=dTrunk(x,y,z),ts=hitS,da=dArm(x,y,z,sg),dl=dLeg(x,y,z,sg),db=dBody(x,y,z);
    const W={};const add=(b,w)=>{if(w>.001)W[b]=(W[b]||0)+w};
    const near=d=>Math.exp(-Math.max(0,d)/.09);
    let wh=near(dh),we=near(de)*ss(1.15,1.75,X)*(y>1.9?1:0),wt=near(dt)*(1-near(dh)*.999+ss(.1,.3,ts)*.999),wa=near(da)*ss(.62,1.15,X),wl=near(dl)*ss(1.05,.55,y),wb=near(db);
    if(we>.3)wh*=1-ss(1.3,1.85,X);if(y>2.15){wa=0;wl=0;wb=y>2.25?0:wb}else if(y<1.95){wh*=ss(1.75,2.0,y);we=0;if(!(wt>.5&&z>1.3))wt=0}
    if(z<1.0)wt=0;wb*=1-.98*Math.max(wa>.5?ss(.9,1.2,X):0,0);
    add('head',wh);const e2=ss(1.55,2.45,X);add('ear'+S,we*(1-e2));add('eab'+S,we*e2);add('arm'+S,wa);add('leg'+S,wl);add('body',wb*(1-wl*.7));
    {const f=clamp(ts*TB/.96-.5,-.999,TB-1.001),k=Math.floor(f),r=f-k;if(k<0)add('t0',wt);else{add('t'+k,wt*(1-r));add('t'+(k+1),wt*r)}}
    let L=Object.entries(W).sort((a,b)=>b[1]-a[1]).slice(0,4),s=L.reduce((a,b)=>a+b[1],0);if(!s){L=[[y>2?'head':'body',1]];s=1}
    L.forEach(([b,w],k)=>{SI[i*4+k]=B[b].userData.i;SW[i*4+k]=w/s});
    // paint
    c.copy(grey);let f=1;
    if(dh<.1)c.lerp(grey2,.5*ss(3.6,2.5,y));
    const e2d=ear2(X,y),inner=we>.25&&nz>.15?ss(-.15,-.27,e2d)*ss(1.25,1.5,X):0;c.lerp(pink,inner*.92);f*=1-.45*inner;
    if(db<.05&&nz>0&&y<2.1)c.lerp(cream,.9*(1-ss(.72,.95,Math.hypot(x/.82,(y-1.1)/.88))));
    const bl=Math.exp(-(((X-1.13)/.27)**2+((y-2.96)/.19)**2)*1.1)*(dt>.06?1:0)*ss(0,.3,z)*(dh<.15?1:0);c.lerp(blush,.72*bl);
    if(ts>.965&&dt<.05)c.lerp(pink,ss(.965,1,ts)*.3);
    {const u=(X-.74)/.30,v=y-4.13+.10*u*u+.03*u;if(z>0&&dh<.1)c.lerp(brow,.62*(1-ss(.035,.085,Math.abs(v)+Math.max(0,Math.abs(u)-.75)*.25)))}
    const m=dMouth(x,y,z);if(z>.5&&y<3&&m<.035&&dt>.02){const q=1-ss(-.005,.035,m);c.lerp(mouth,q);c.lerp(deep,q*ss(1.15,.85,z));f*=1-q}
    const ee=ell(X,y,z,EYE[0],EYE[1],EYE[2]+.04,ER[0]*1.02,ER[1]*1.02,ER[2]*1.15);if(ee<.12&&z>.5){const q=1-ss(.01,.12,ee);f*=1-.8*q;c.multiplyScalar(1-.45*q)}
    let k=lerp(.34,1,Math.pow(ao((a,b,d)=>sdf(a,b,d),x,y,z,nx,ny,nz,.95),1.15));
    // the raised trunk throws a soft shade on the ear behind it, which keeps the curl readable
    if(we>.2&&x<-1.2&&wt<.1){let q=9;for(let j=0;j<=NT;j+=2)q=Math.min(q,Math.hypot(x-TS[j][0]-.06,y-TS[j][1]+.10)-TR(j/NT));k*=lerp(.50,1,ss(-.10,.42,q))}
    col[i*3]=c.r*Math.pow(k,.82);col[i*3+1]=c.g*k;col[i*3+2]=c.b*Math.pow(k,1.02);fur[i]=f;}
  g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setAttribute('aFur',new THREE.BufferAttribute(fur,1));g.setAttribute('skinIndex',new THREE.BufferAttribute(SI,4));g.setAttribute('skinWeight',new THREE.BufferAttribute(SW,4));
  // ---------- felt: short shell fur grown from the sculpt
  const NN=48,R=rng(77),nd=new Uint8Array(NN**3);for(let i=0;i<nd.length;i++)nd[i]=R()*255;const n3=new THREE.Data3DTexture(nd,NN,NN,NN);n3.format=THREE.RedFormat;n3.minFilter=n3.magFilter=THREE.LinearFilter;n3.wrapS=n3.wrapT=n3.wrapR=THREE.RepeatWrapping;n3.unpackAlignment=1;n3.needsUpdate=true;
  const furMat=(layer,len,vc=true,color='#fff')=>std({color,vertexColors:vc,roughness:.92,envMapIntensity:1},s=>{s.uniforms.uL={value:layer};s.uniforms.uLen={value:len};s.uniforms.n3={value:n3};
    s.vertexShader='attribute float aFur;varying float vF;varying vec3 vR;uniform float uL,uLen;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvF=aFur;vR=position;{vec3 dr=vec3(0.,-1.,0.)-normal*dot(vec3(0.,-1.,0.),normal);transformed+=(normal*uL+dr*uL*uL*.55)*uLen*aFur;}');
    s.fragmentShader='precision highp sampler3D;uniform sampler3D n3;varying float vF;varying vec3 vR;uniform float uL;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      {float a=texture(n3,vR*.86).r*.66+texture(n3,vR*.43+.37).r*.34;float cl=texture(n3,vR*.045).r;
      if(uL>0.&&(vF<.12||a+(cl-.5)*.22<.30+.44*uL))discard;diffuseColor.rgb*=mix(1.,.80+.34*uL,min(vF,1.))*(.93+.14*cl);}`).replace('#include <opaque_fragment>',`{float f=1.-clamp(dot(normalize(vNormal),normalize(vViewPosition)),0.,1.);outgoingLight+=diffuseColor.rgb*(.34*f*f)*(.35+uL*.8);}\n#include <opaque_fragment>`)});
  const SHELLS=9,LEN=.052,skel=()=>new THREE.Skeleton(bones);root.updateMatrixWorld(true);const sk=skel();
  for(let i=0;i<=SHELLS;i++){const m=new THREE.SkinnedMesh(g,furMat(i/SHELLS,LEN));m.frustumCulled=false;m.castShadow=i===0;m.receiveShadow=false;m.renderOrder=-i*.01;root.add(m);m.bind(sk)}
  const at=(o,b,p)=>{const q=rest[b];o.position.set(p[0]-q[0],p[1]-q[1],p[2]-q[2]);B[b].add(o);return o};
  // ---------- eyes
  const eyeT=canvasTex(512,512,(x,w)=>{const G=x.createRadialGradient(256,300,20,256,256,250);G.addColorStop(0,'#7a4220');G.addColorStop(.45,'#3c1c0e');G.addColorStop(.8,'#150907');G.addColorStop(1,'#0c0504');x.fillStyle=G;x.fillRect(0,0,w,w);
    const G2=x.createRadialGradient(256,400,8,256,380,130);G2.addColorStop(0,'rgba(236,150,70,.85)');G2.addColorStop(1,'rgba(236,150,70,0)');x.fillStyle=G2;x.fillRect(0,0,w,w);x.fillStyle='#0a0404';x.beginPath();x.ellipse(256,252,92,96,0,0,7);x.fill()});
  const eyeE=canvasTex(512,512,(x,w)=>{x.fillStyle='#000';x.fillRect(0,0,w,w);x.filter='blur(3px)';x.fillStyle='#fff';x.beginPath();x.ellipse(188,168,58,62,-.3,0,7);x.fill();x.fillStyle='#d8d8d8';x.beginPath();x.arc(330,330,26,0,7);x.fill();x.filter='blur(8px)';x.strokeStyle='rgba(255,170,100,.35)';x.lineWidth=16;x.beginPath();x.arc(256,256,176,.5,1.5);x.stroke()});
  const eg=new THREE.SphereGeometry(1,48,36);{const q=eg.attributes.position,u=eg.attributes.uv;for(let i=0;i<q.count;i++)u.setXY(i,.5+q.getX(i)*.5,.5+q.getY(i)*.5)}
  const eyeM=phys({map:eyeT,emissive:'#ffffff',emissiveMap:eyeE,emissiveIntensity:.92,roughness:.12,clearcoat:1,clearcoatRoughness:.03,envMapIntensity:.8});
  const lidMs=Array.from({length:6},(_,i)=>furMat(i/5,.13,false,'#a29b9f')),lashM=std({color:'#24110f',roughness:.6}),eyes=[];
  for(const s of[-1,1]){const e=new THREE.Group();at(e,'head',[s*EYE[0],EYE[1],EYE[2]]);e.scale.set(...ER);e.rotation.set(-.06,s*.24,-s*.06);const ball=mesh(eg,eyeM,e,false,false);
    const lidG=new THREE.SphereGeometry(1.07,40,20,0,Math.PI*2,0,Math.PI/2),arc=new THREE.TorusGeometry(1.19,.075,8,48);arc.rotateX(Math.PI/2);
    lidG.setAttribute('aFur',new THREE.BufferAttribute(new Float32Array(lidG.attributes.position.count).fill(1),1));
    const mk=(up)=>{const p=new THREE.Group();for(let i=0;i<=5;i++)mesh(lidG,lidMs[i],p,false,false);mesh(arc,lashM,p,false,false);if(!up)p.scale.y=-1;e.add(p);return p};eyes.push({e,ball,up:mk(true),lo:mk(false),s})}
  // tongue
  const tong=mesh(new THREE.SphereGeometry(1,32,24),phys({color:'#ef6d72',roughness:.45,clearcoat:.5}),null,false,true);tong.scale.set(.30,.16,.30);at(tong,'head',[MX+.03,MY-.36,1.02]);tong.rotation.x=.35;
  // ---------- toenails
  const nailM=phys({color:'#fbeedb',roughness:.5,clearcoat:.3});for(const s of[-1,1])for(const k of[-1,0,1]){const m=mesh(new THREE.SphereGeometry(1,20,14),nailM,null,false);m.scale.set(.115,.10,.06);const a=k*.62;at(m,s<0?'legL':'legR',[s*.62+Math.sin(a)*.50,.17,.34+Math.cos(a)*.55]);m.rotation.y=a}
  // ---------- party hat
  const hat=new THREE.Group();at(hat,'head',[.52,4.68,.12]);hat.rotation.set(.04,0,-.34);hat.scale.setScalar(1.0);
  const hatT=canvasTex(512,512,(x,w)=>{const cs=['#e0392f','#fff1dc','#ffb938','#fff1dc'];for(let i=-8;i<16;i++){x.fillStyle=cs[((i%4)+4)%4];x.beginPath();x.moveTo(i*64,0);x.lineTo(i*64+64,0);x.lineTo(i*64+64-256,512);x.lineTo(i*64-256,512);x.fill()}});hatT.wrapS=THREE.RepeatWrapping;
  mesh(lathe(roundPts([[.50,0],[.07,1.04,.08],[0,1.10]],8),64),phys({map:hatT,roughness:.5,clearcoat:.35,clearcoatRoughness:.3,sheen:.4,sheenColor:new THREE.Color('#ffd0b0')}),hat);
  // fluffy pom-poms: same shell trick
  const pom=(r,color,par,p,sh=7,len=.45)=>{const gg=new THREE.IcosahedronGeometry(r,5),q=gg.attributes.position,af=new Float32Array(q.count).fill(1);gg.setAttribute('aFur',new THREE.BufferAttribute(af,1));const G=new THREE.Group();for(let i=0;i<=sh;i++){const m=mesh(gg,furMat(i/sh,r*len,false,color),G,i===0);}G.position.set(...p);par.add(G);return G};
  const top=pom(.14,'#ffb52e',hat,[0,1.10,0]);for(let i=0;i<14;i++){const a=i/14*Math.PI*2;if(Math.sin(a)>-.5)pom(.088,'#ffc24d',hat,[Math.cos(a)*.50,.03,Math.sin(a)*.50],4)}
  // ---------- knitted scarf
  const knit=(rep,stripe)=>{const d=(x,w,h,bump)=>{const nx=8,ny=8,cw=w/nx,ch=h/ny;for(let j=-1;j<=ny;j++)for(let i=0;i<nx;i++){const st=stripe&&((j+ny)%4<1.01);for(const s of[-1,1]){x.save();x.translate((i+.5+s*.25)*cw,(j+.5)*ch);x.rotate(s*.52);const G=x.createLinearGradient(-cw*.28,0,cw*.28,0);if(bump){G.addColorStop(0,'#000');G.addColorStop(.5,'#fff');G.addColorStop(1,'#000')}else{const A=st?['#cdbb9a','#fff3de']:['#0c5a2c','#27a058'];G.addColorStop(0,A[0]);G.addColorStop(.5,A[1]);G.addColorStop(1,A[0])}x.fillStyle=G;x.beginPath();x.ellipse(0,0,cw*.29,ch*.74,0,0,7);x.fill();x.restore()}}};
    const a=canvasTex(512,512,(x,w,h)=>{x.fillStyle='#08401f';x.fillRect(0,0,w,h);d(x,w,h,false)}),b=canvasTex(512,512,(x,w,h)=>{x.fillStyle='#000';x.fillRect(0,0,w,h);d(x,w,h,true)},false);for(const t of[a,b]){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...rep);t.rotation=Math.PI/2}return phys({map:a,bumpMap:b,bumpScale:5,roughness:.9,sheen:.5,sheenRoughness:.6,sheenColor:new THREE.Color('#9fe0b0')})};
  const sc=new THREE.Group();at(sc,'body',[0,2.0,.06]);
  const ring=new THREE.CatmullRomCurve3(Array.from({length:16},(_,i)=>{const a=-i/16*Math.PI*2+Math.PI/2;return V(Math.cos(a)*1.14,.06-.20*Math.sin(a)+.03*Math.sin(a*3),Math.sin(a)*1.12)}),true);
  mesh(sweep(ring,120,()=>.27,()=>.23,()=>V(0,1,0),{closed:true,e:.8}),knit([1.4,9]),sc);
  const tail=new THREE.Group();tail.position.set(.54,-.24,1.16);sc.add(tail);
  mesh(sweep(new THREE.CatmullRomCurve3([V(0,.06,-.02),V(.06,-.3,.14),V(.12,-.7,.13),V(.15,-1.05,.06)]),40,u=>.25+.03*u,u=>.085,()=>V(1,0,0),{e:.55}),knit([.9,2.6],true),tail);
  const fr=std({color:'#fbeed6',roughness:.9});for(let i=0;i<6;i++){const m=mesh(new THREE.CapsuleGeometry(.038,.16,4,8),fr,tail,false);m.position.set(.15+(i-2.5)*.088,-1.16,.05);m.rotation.z=(i-2.5)*.05}
  const kg=new THREE.SphereGeometry(1,32,24);const kn=mesh(kg,knit([1.2,.9]),sc);kn.scale.set(.27,.25,.2);kn.position.set(.52,-.20,1.20);kn.rotation.z=-.3;
  // ---------- iced coffee
  const ice=new THREE.Group();at(ice,'armR',[2.62,1.62,1.02]);ice.rotation.set(.10,0,-.10);
  const iceT=canvasTex(1024,512,(x,w,h)=>{const G=x.createLinearGradient(0,0,0,h);G.addColorStop(0,'#5a2a12');G.addColorStop(.3,'#8d5029');G.addColorStop(.62,'#d09a63');G.addColorStop(1,'#f6e2c4');x.fillStyle=G;x.fillRect(0,0,w,h);const r=rng(5);x.filter='blur(7px)';for(let i=0;i<34;i++){x.strokeStyle=`rgba(255,240,215,${.16+.22*r()})`;x.lineWidth=8+r()*20;const a=r()*w,b=90+r()*240;x.beginPath();x.moveTo(a,b);x.bezierCurveTo(a+50-r()*100,b+70,a+60-r()*120,b+120,a+90-r()*180,b+170+r()*90);x.stroke()}
    x.filter='blur(1.5px)';for(let i=0;i<17;i++){x.save();x.translate((i+.5)*w/17,44+r()*120);x.rotate(r()*3);const s=54+r()*14;x.fillStyle='rgba(255,236,205,.32)';x.strokeStyle='rgba(255,250,235,.72)';x.lineWidth=5;x.beginPath();x.roundRect(-s/2,-s/2,s,s,13);x.fill();x.stroke();x.fillStyle='rgba(255,255,255,.5)';x.fillRect(-s*.32,-s*.32,s*.28,7);x.restore()}x.filter='none'});iceT.wrapS=THREE.RepeatWrapping;
  const ib=lathe(roundPts([[0,0],[.45,0,.09],[.62,1.48]],8),64);{const q=ib.attributes.position,u=ib.attributes.uv;for(let i=0;i<q.count;i++)u.setY(i,clamp(q.getY(i)/1.48))}
  mesh(ib,phys({map:iceT,roughness:.24,clearcoat:1,clearcoatRoughness:.06}),ice);
  const surf=mesh(new THREE.CylinderGeometry(.6,.6,.03,48),phys({color:'#6a3517',roughness:.2,clearcoat:1}),ice,false);surf.position.y=1.48;
  const plas=phys({color:'#f2fbf8',roughness:.12,clearcoat:1,clearcoatRoughness:.04,transparent:true,opacity:.34,depthWrite:false}),rimM=phys({color:'#f6fbf4',roughness:.25,clearcoat:.8});
  const rr=new THREE.TorusGeometry(.655,.055,14,64);rr.rotateX(Math.PI/2);rr.translate(0,1.5,0);mesh(rr,rimM,ice);
  const cream2=lathe([[0,.50],[.07,.47],[.14,.37],[.16,.33],[.27,.27],[.30,.19],[.42,.13],[.46,.05],[.56,0]],48,48);{const ix=cream2.index.array;for(let k=0;k<ix.length;k+=3){const a=ix[k];ix[k]=ix[k+1];ix[k+1]=a}const q=cream2.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i),z=q.getZ(i),a=Math.atan2(z,x),k=1+.10*Math.cos(a*7+y*9);q.setXYZ(i,x*k,y,z*k)}cream2.computeVertexNormals()}
  const cm=mesh(cream2,phys({color:'#fff3df',roughness:.5,clearcoat:.3,sheen:.4,sheenColor:new THREE.Color('#ffe2bd')}),ice);cm.position.y=1.49;
  {const r=rng(9);for(let i=0;i<5;i++){const a=i*1.35+.5,m=mesh(new THREE.SphereGeometry(1,16,12),phys({color:'#5b2c12',roughness:.35,clearcoat:.6}),ice,false);m.scale.set(.06,.045,.085);const q=.17+.17*r();m.position.set(Math.cos(a)*q,1.49+.44-q*.95,Math.sin(a)*q);m.rotation.set(r()*3,r()*3,r()*3)}}
  const strawT=canvasTex(64,256,(x,w,h)=>{x.fillStyle='#fff6e6';x.fillRect(0,0,w,h);x.fillStyle='#1f8a4c';for(let i=-2;i<9;i++){x.beginPath();x.moveTo(0,i*36);x.lineTo(w,i*36+36);x.lineTo(w,i*36+54);x.lineTo(0,i*36+18);x.fill()}});
  const st=mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(.10,1.3,-.1),V(.25,1.95,-.12),V(.33,2.22,-.12),V(.50,2.34,-.10),V(.72,2.38,-.08)]),40,.055,14),phys({map:strawT,roughness:.35,clearcoat:.8}),ice);strawT.wrapS=strawT.wrapT=THREE.RepeatWrapping;strawT.repeat.set(1,1);strawT.rotation=Math.PI/2;
  // small heart sticker on the cup
  {const sh=new THREE.Shape();sh.moveTo(0,-.2);sh.bezierCurveTo(-.34,.02,-.2,.26,0,.1);sh.bezierCurveTo(.2,.26,.34,.02,0,-.2);const h=new THREE.ExtrudeGeometry(sh,{depth:.02,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:5,curveSegments:20}),q=h.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i)+.72,r=.53+q.getZ(i);q.setXYZ(i,Math.sin(x/.53)*r,y,Math.cos(x/.53)*r)}h.computeVertexNormals();const m=mesh(h,phys({color:'#e0392f',roughness:.3,clearcoat:1}),ice,false);m.rotation.y=.05}
  // ---------- sparkler
  const LT='t6',S0=V(-1.80,3.34,2.02),S1=V(-2.84,5.16,1.95),sd=S1.clone().sub(S0).normalize();
  const stick=new THREE.Group();at(stick,LT,[0,0,0]);
  const wire=new THREE.CylinderGeometry(.026,.026,1,10);const m1=mesh(wire,std({color:'#8d8f99',metalness:.5,roughness:.4}),stick);m1.position.copy(S0).add(S1).multiplyScalar(.5);m1.scale.y=S0.distanceTo(S1);m1.quaternion.setFromUnitVectors(V(0,1,0),sd);
  const coat=mesh(new THREE.CapsuleGeometry(.04,.62,6,12),std({color:'#4a3b3a',roughness:.9,emissive:'#ff7a1a',emissiveIntensity:.15}),stick);coat.position.copy(S1).addScaledVector(sd,-.34);coat.quaternion.copy(m1.quaternion);
  const tip=new THREE.Object3D();tip.position.copy(S1);stick.add(tip);
  const NSP=150,NQ=NSP*3,sp=new THREE.BufferGeometry(),sP=new Float32Array(NQ*12),sC=new Float32Array(NQ*16),sU=new Float32Array(NQ*8),sI=[];for(let i=0;i<NQ;i++){sU.set([0,0,1,0,1,1,0,1],i*8);sI.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3)}
  sp.setAttribute('position',new THREE.BufferAttribute(sP,3));sp.setAttribute('color',new THREE.BufferAttribute(sC,4));sp.setAttribute('uv',new THREE.BufferAttribute(sU,2));sp.setIndex(sI);
  const spM=new THREE.ShaderMaterial({...lightBlend,side:THREE.DoubleSide,uniforms:{d:{value:0}},vertexShader:'attribute vec4 color;varying vec4 c;varying vec2 u;void main(){c=color;u=uv;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}',fragmentShader:'varying vec4 c;varying vec2 u;uniform float d;void main(){float a=1.-abs(u.y-.5)*2.;a=smoothstep(0.,.75,a)*smoothstep(0.,.25,u.x)*(1.-smoothstep(.8,1.,u.x));float v=a*c.a;gl_FragColor=vec4(c.rgb*v,v*d);}'});
  const spk=new THREE.Mesh(sp,spM);spk.frustumCulled=false;spk.renderOrder=20;scene.add(spk);
  const halM=new THREE.ShaderMaterial({...lightBlend,uniforms:{k:{value:1},d:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform float k,d;void main(){float r=length(u),w=max(0.,1.-r);float c=exp(-r*r*240.)*1.1+exp(-r*r*40.)*.5,h=w*w*w*mix(.62,.34,d);vec3 col=vec3(1.,.95,.8)*c+vec3(1.,.62,.22)*h;float al=clamp(c+h*.9,0.,1.);col=mix(col,mix(vec3(1.,.80,.42),vec3(1.,.97,.86),clamp(c,0.,1.))*al,d);gl_FragColor=vec4(col*k,al*k*d);}'});
  const halo=new THREE.Mesh(new THREE.PlaneGeometry(3.6,3.6),halM);halo.renderOrder=19;scene.add(halo);
  const pl=new THREE.PointLight('#ffb35a',0,7,1.7);scene.add(pl);
  const gnd=springs([['ear',1.9,.17,.5,.9,1.2,.95],['tip',2.5,.16,.5,.8,1.0,.8],['trk',2.2,.2,.45,.42,.8,.42],['arm',2.6,.24,.3,.42,.5,.5],['hat',4.2,.16,.25,.25,.5,.3],['tail',1.7,.15,.9,.7,1.3,.8],['leg',2.1,.2,.6,.5,.8,.6],['head',2.9,.26,.22,.17,.35,.22]]);
  const tp=V(),q0=V();
  return{update(t){const on=t>=3.0;root.visible=spk.visible=halo.visible=on;pl.intensity=0;if(!on)return;
    const p=pose(t),iz=1/1*atDepth(p.z),c=p.calm,D=dawn(t);
    root.position.set(p.X*iz,(FLOOR+p.Y)*iz,p.z);root.scale.set(p.s*p.sx*iz,p.s*p.sy*iz,p.s*Math.sqrt(p.sx*1)*iz);root.rotation.set(0,0,p.rot*Math.PI/180);
    const ear=gnd('ear',t),et=gnd('tip',t),tr=gnd('trk',t),ar=gnd('arm',t),ha=gnd('hat',t),ta=gnd('tail',t),lg=gnd('leg',t),hd=gnd('head',t);
    const air=ss(3.0,3.2,t)*(1-ss(4.38,4.47,t)),w=(f,a,ph=0)=>a*Math.sin(t*f+ph)*c;
    B.body.rotation.set(0,w(1.5,.02),w(1.9,.012));
    B.head.rotation.set(-.02+hd*.55+w(1.9,.018)-air*.07,.07+w(1.1,.05),-.035+w(1.45,.032)+gnd('hat',t)*.1);
    for(const s of[-1,1]){const n=s<0?'L':'R',fl=w(2.1,.055,s*.25)+.14*Math.max(0,Math.sin(t*2.1*.5+1))**8*c;
      B['ear'+n].rotation.set(0,s*(-.10+fl+air*.12+ear*.35),s*(ear*.62+.0+w(1.6,.02)));B['eab'+n].rotation.set(0,s*(fl*.9-et*.35),s*(et*.60));
      B['leg'+n].rotation.set(-air*.25+lg*.4,0,s*(air*.10+lg*.12))}
    B.armR.rotation.set(-ar*.45,0,.02+ar*.5+w(1.9,.022,.6)+air*.07);B.armL.rotation.set(-ar*.3+w(3.1,.06)-air*.2,0,-ar*.6-air*.55+w(3.1,.05,1)-.0);
    for(let i=0;i<TB;i++){const k=.35+i/TB,dl=i*.035,a=gnd('trk',Math.max(0,t-dl));B['t'+i].rotation.set(a*.10*k,0,-a*.19*k+w(1.7,.022*k,-i*.45)+w(2.9,.008,-i*.7))}
    hat.rotation.set(.04+ha*.3,0,-.34+ha*.55);top.rotation.z=ha;
    tail.rotation.set(-Math.abs(ta)*.5+w(2.2,.03)+ta*.3,0,ta*.55+w(1.7,.05));
    // eyes: blinks plus happy squint on landing and hops
    let bk=0;for(const b of BL)bk=Math.max(bk,b===4.55?0:ss(b,b+.055,t)*(1-ss(b+.10,b+.20,t)));
    let sq=Math.max(ss(4.43,4.48,t)*(1-ss(4.60,4.68,t)),...HOPS.map(h=>ss(h+.01,h+.06,t)*(1-ss(h+.17,h+.25,t))));
    for(const e of eyes){e.up.rotation.x=lerp(-1.12,.66,bk)+.0;e.lo.rotation.x=lerp(1.25,-.86,sq);e.lo.visible=sq>.01;e.up.rotation.x=lerp(e.up.rotation.x,-1.0,sq);e.up.visible=bk>.01;
      e.ball.rotation.set(0,0,0)}
    tong.position.y=MY-.36-rest.head[1]+.0;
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
