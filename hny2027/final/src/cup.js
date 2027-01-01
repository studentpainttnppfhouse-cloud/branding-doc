import * as THREE from 'three';
import {prog,lerp,keys,outCubic,outBack,glow,px,atDepth,smooth,clamp,CAM_Z,FLOOR} from './core.js';
import {phys,std,canvasTex,sheet,mesh,lathe,roundPts,lightBlend,ss} from './hero_util.js';
export const CUPZ=-3.6, CUPH=5.35;
const Rb=2.12,Rt=2.9,rad=y=>Rb+(Rt-Rb)*y/CUPH;
// squash & stretch of the whole cup; shared with the elephant so it can push off the rim
export function cupMotion(t){let sx=1,sy=1,dy=0,rot=0,push=1+.07*smooth(prog(t,0,2));
  const c=1.0,j=1.12,l=1.40;
  // small anticipation shivers, something is in there
  const sh=ss(.35,.5,t)*(1-ss(.72,.9,t));rot+=1.3*Math.sin(t*46)*sh;sy+=.008*Math.sin(t*38)*sh;
  if(t>=c&&t<j){const k=Math.sin(prog(t,c,j)*Math.PI/2);sx=1+.07*k;sy=1-.1*k}
  else if(t>=j&&t<l){const k=prog(t,j,l),a=Math.sin(k*Math.PI);dy=.72*a;rot=5.5*Math.sin(k*Math.PI*1.5);sx=1-.05*a+.07*(1-k)**6;sy=1+.07*a-.1*(1-k)**6}
  else if(t>=l&&t<2.6){const w=Math.exp(-(t-l)*8)*Math.cos((t-l)*22);const w0=prog(t,l,l+.05);sx=1+.09*w*w0;sy=1-.11*w*w0;rot=-5.5*(1-w0)-3*Math.exp(-(t-l)*6)*Math.sin((t-l)*25)*w0}
  if(t>=1.72&&t<2){const k=outCubic(prog(t,1.72,1.94));sx=lerp(sx,1.13,k);sy=lerp(sy,.8,k);rot*=1-k}
  if(t>=2){const w=Math.exp(-(t-2)*7)*Math.cos((t-2)*19),b=1-ss(0,.07,t-2);sx=1-.055*w*(1-b)+.13*b;sy=1+.11*w*(1-b)-.2*b;rot=0;push=1.07-.07*ss(2,2.7,t)}
  // elephant launches through the mouth, then pushes off the rim
  for(const[a,f]of[[3.0,.05],[4.06,.10]])if(t>a){const w=Math.exp(-(t-a)*9)*Math.sin((t-a)*24);sx+=f*.6*w;sy-=f*w}
  const sink=prog(t,4.46,5.03);dy-=(.35*sink+.65*sink*sink)*9.2;
  return{sx,sy,dy,rot,push}}
export async function create({scene}){
  const root=new THREE.Group();scene.add(root);
  const tilt=new THREE.Group(),sq=new THREE.Group();tilt.rotation.x=.235;root.add(sq);sq.add(tilt);
  const PY=-5.06; // base height in picture units
  // materials
  const paperB=canvasTex(512,512,(g,w,h)=>{g.fillStyle='#808080';g.fillRect(0,0,w,h);for(let i=0;i<9000;i++){const v=118+((i*7919)%20);g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect((i*104729)%w,(i*15485863)%h,2,2)}},false);paperB.wrapS=paperB.wrapT=THREE.RepeatWrapping;paperB.repeat.set(5,2);
  const paper=phys({color:'#fbecd2',roughness:.62,clearcoat:.18,clearcoatRoughness:.5,bumpMap:paperB,bumpScale:.5,side:THREE.FrontSide});
  const green=phys({color:'#16753f',roughness:.34,clearcoat:.8,clearcoatRoughness:.16,side:THREE.DoubleSide});
  const satin=phys({color:'#d8191b',roughness:.3,clearcoat:.7,clearcoatRoughness:.2,sheen:.6,sheenRoughness:.4,sheenColor:new THREE.Color('#ff7a5a'),side:THREE.DoubleSide});
  const satinT=phys({color:'#d8191b',vertexColors:true,roughness:.32,clearcoat:.7,clearcoatRoughness:.2,sheen:.6,sheenRoughness:.4,sheenColor:new THREE.Color('#ff7a5a'),side:THREE.DoubleSide});
  // body: outer wall, rolled rim, foot
  const p=roundPts([[0,.16],[Rb-.28,.16,.05],[Rb-.16,0,.06],[Rb,0,.1],[Rb+.0,.12,.1],[rad(CUPH)-.02,CUPH-.1,.05]]);
  mesh(lathe(p,128),paper,tilt);
  const rimG=new THREE.TorusGeometry(Rt+.05,.125,20,128);rimG.rotateX(Math.PI/2);rimG.translate(0,CUPH-.02,0);mesh(rimG,paper,tilt);
  // inside: molten gold light
  const inMat=new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:{g:{value:0},t:{value:0}},vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec3 p;uniform float g,t;void main(){float y=clamp(p.y/5.35,0.,1.);vec3 dark=vec3(.045,.028,.02);vec3 hot=mix(vec3(1.,.86,.5),vec3(.98,.5,.1),smoothstep(.45,1.,y));float a=atan(p.z,p.x);hot*=.93+.07*sin(a*9.+t*2.)*sin(a*5.-t*1.3);gl_FragColor=vec4(mix(dark,hot*.97,g),1.);\n#include <colorspace_fragment>\n}'});
  mesh(lathe([[0,.3],[Rb-.1,.3],[Rt-.06,CUPH]],96),inMat,tilt,false,false);
  const disc=new THREE.Mesh(new THREE.CircleGeometry(rad(CUPH*.62)-.02,64),new THREE.ShaderMaterial({uniforms:{g:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform float g;void main(){float r=length(u)*2.;gl_FragColor=vec4(mix(vec3(.03,.018,.012),mix(vec3(1.,.93,.68),vec3(1.,.68,.2),r*r),g),1.);\n#include <colorspace_fragment>\n}'}));disc.rotation.x=-Math.PI/2;disc.position.y=CUPH*.62;tilt.add(disc);
  // corrugated kraft sleeve, rounded edges
  const s0=1.0,s1=3.35,o=.11,NR=78,slG=(()=>{const prof=roundPts([[rad(s0)-.02,s0],[rad(s0)+o,s0,.09],[rad(s1)+o,s1,.09],[rad(s1)-.02,s1]],6),mid=[];for(let i=0;i<prof.length;i++){mid.push(prof[i])}
    return sheet(NR*8,mid.length-1,(u,v)=>{const q=mid[Math.round(v*(mid.length-1))],a=-u*Math.PI*2,e=ss(s0+.1,s0+.3,q[1])*(1-ss(s1-.3,s1-.1,q[1])),r=q[0];return[Math.sin(a)*-r,q[1],Math.cos(a)*r]})})();
  const kraftC=canvasTex(1024,512,(g,w,h)=>{g.fillStyle='#c98f58';g.fillRect(0,0,w,h);for(let i=0;i<5200;i++){const k=(i*7919)%100/100;g.fillStyle=k>.55?`rgba(255,226,180,${.1+k*.1})`:`rgba(96,52,20,${.06+k*.16})`;const x=(i*104729)%w,y=(i*49979687)%h;g.fillRect(x,y,3+(i%7),1.2)}});kraftC.wrapS=THREE.RepeatWrapping;kraftC.repeat.set(4,1);
  const ribB=canvasTex(1024,256,(g,w,h)=>{for(let x=0;x<w;x++){const v=Math.round(128+100*Math.sin(x/w*Math.PI*2*16));g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(x,0,1,h)}g.fillStyle='#b4b4b4';},false);ribB.wrapS=THREE.RepeatWrapping;ribB.repeat.set(7,1);ribB.anisotropy=8;
  const kraft=phys({color:'#ffffff',map:kraftC,bumpMap:ribB,bumpScale:3.2,roughness:.82,sheen:.3,sheenRoughness:.6,sheenColor:new THREE.Color('#ffd9a0'),side:THREE.DoubleSide});
  mesh(slG,kraft,tilt);
  // original emblem: puffy cream badge with a heart made of two coffee beans
  const onCup=(g,y0,off)=>{const q=g.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),y=q.getY(i)+y0,z=q.getZ(i),r=rad(y)+o+off+z,a=x/(rad(y0)+o);q.setXYZ(i,Math.sin(a)*r,y,Math.cos(a)*r)}g.computeVertexNormals();return g};
  const ey=1.98;
  const badge=phys({color:'#fff1d6',roughness:.5,clearcoat:.3,clearcoatRoughness:.4}),beanM=phys({color:'#7b3f1d',roughness:.34,clearcoat:.6,clearcoatRoughness:.2});
  mesh(onCup((()=>{const g=new THREE.SphereGeometry(1,48,24);g.scale(.86,.86,.13);return g})(),ey,0),badge,tilt);
  for(const s of[-1,1]){const g=new THREE.SphereGeometry(1,40,28),q=g.attributes.position;for(let i=0;i<q.count;i++){let x=q.getX(i),y=q.getY(i),z=q.getZ(i);const c=x-.16*Math.sin(y*2.4)*s;if(z>0)z-=.5*Math.exp(-c*c*70)*Math.min(1,z*2);q.setXYZ(i,x*.27,y*.44,z*.17)}g.rotateZ(s*-.62);g.translate(s*.235,.0,.1);mesh(onCup(g,ey,.0),beanM,tilt)}
  // ribbon band
  const ry=4.18,rw=.62,band=sheet(160,10,(u,v)=>{const a=-u*Math.PI*2,y=ry+(v-.5)*rw,b=1-(2*v-1)**6;return[-Math.sin(a)*(rad(y)+.015+.06*b),y,Math.cos(a)*(rad(y)+.015+.06*b)]});mesh(band,satin,tilt);
  // bow: two fat loops with gathers at the knot, two tails with swallow-tail ends
  const bow=new THREE.Group();bow.position.set(0,ry,rad(ry)+.16);bow.scale.setScalar(1.14);tilt.add(bow);
  const loops=[],tails=[];
  for(const s of[-1,1]){
    const g=sheet(72,22,(u,v)=>{const a=u*Math.PI*2,w=2*v-1,pinch=Math.sin(u*Math.PI),open=Math.pow(pinch,.62),W=.17+.60*open; // centreline: teardrop in x/z seen from above
      const x=1.98*Math.pow(Math.sin(u*Math.PI),.8)*(1-.05*w*w),z=.56*Math.sin(a)*Math.pow(pinch,.35)*(u<.5?1.05:.55)+.10;
      const fold=Math.cos(w*8.2+.5)*.055*(1-ss(.25,.95,x/1.98))*(u<.5?1:.6),crown=-.10*w*w*open;
      const lift=.30*(x/1.98)+.10*Math.sin(x*1.5);
      return[s*(x+.03),w*W*(1+.06*Math.sin(u*9))+lift,z+fold+crown*(u<.5?1:-1)]});
    if(s<0){const i=g.index.array;for(let k=0;k<i.length;k+=3){const q=i[k];i[k]=i[k+1];i[k+1]=q}g.computeVertexNormals()}
    const h=new THREE.Group();h.add(mesh(g,satin,null,true,false));bow.add(h);loops.push([h,s]);
    const tg=sheet(14,40,(u,v)=>{const w=2*u-1,y=-v*2.0-(1-Math.abs(w))*-.26*ss(.9,1,v),W=.2+.24*ss(0,.5,v),x=s*(.12+1.12*v+.34*Math.sin(v*3.1))+w*W*.95;return[x,y+w*s*.12,.0+.13*Math.sin(v*6.2+s*.6)+.12*Math.sin(v*3.14)+.05*Math.cos(w*3+v*2)*(1-v)+.03-(.10*v)]});
    const th=new THREE.Group();{const q=tg.attributes.uv,cc=new Float32Array(q.count*3);for(let i=0;i<q.count;i++)cc.fill(.38+.62*ss(0,.45,q.getY(i)),i*3,i*3+3);tg.setAttribute('color',new THREE.BufferAttribute(cc,3))}th.add(mesh(tg,satinT,null,true,false));th.position.z=.02;bow.add(th);tails.push([th,s]);
  }
  const kn=new THREE.SphereGeometry(1,40,30),kq=kn.attributes.position;for(let i=0;i<kq.count;i++){const x=kq.getX(i),y=kq.getY(i),z=kq.getZ(i),b=(c,e)=>Math.sign(c)*Math.abs(c)**e;const f=1-.05*Math.cos(x*13)*(1-y*y);kq.setXYZ(i,b(x,.75)*.33*f,b(y,.8)*.37,b(z,.8)*.27*f+.2)}kn.computeVertexNormals();mesh(kn,satin,bow);
  // lid
  const lid=new THREE.Group(),lidIn=new THREE.Group();lid.add(lidIn);
  const lp=roundPts([[0,1.20],[1.28,1.20,.05],[1.34,1.27,.05],[1.42,1.42,.09],[1.74,1.42,.14],[2.2,.98,.5],[2.56,.38,.12],[2.72,.34,.1],[2.86,.36,.1],[3.16,.30,.14],[3.2,-.02,.14],[3.14,-.26,.09],[3.02,-.26,.05],[3.0,.12,.1],[2.5,.22,.2],[2.1,.85,.5],[1.68,1.28,.14],[1.3,1.1,.1],[0,1.08]],8);
  mesh(lathe(lp,128),green,lidIn);
  const sip=mesh(new THREE.CapsuleGeometry(.10,.34,8,20).rotateZ(Math.PI/2),std({color:'#04210f',roughness:.8}),lidIn,false);sip.scale.set(1,.25,1);sip.position.set(0,1.44,1.57);
  const nub=mesh(new THREE.SphereGeometry(.3,32,16),green,lidIn,false);nub.scale.y=.32;nub.position.set(0,1.2,0);
  const LY=CUPH+.02;tilt.add(lid);
  // ---- light from the mouth
  const rayMat=new THREE.ShaderMaterial({...lightBlend,uniforms:{g:{value:0},t:{value:0},k:{value:1}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec2 u;uniform float g,t,k;
    float h(float n){return fract(sin(n*91.17)*43758.5453);}float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h(i),h(i+1.),f);}
    void main(){vec2 p=vec2((u.x-.5)*16.,u.y*12.);float ap=p.x/(2.35+p.y*.34);float a=atan(p.x,p.y+5.2);
      float cone=1.-smoothstep(.25,1.12,abs(ap));
      float r=n1(a*15.+t*.35)*.55+n1(a*37.-t*.5+9.)*.45;r=smoothstep(.15,1.,r);
      float fall=exp(-p.y*.25)*(1.-smoothstep(7.5,11.5,p.y));float start=smoothstep(-.1,.5,p.y);
      float v=cone*fall*start*(.24+.74*r)+.30*exp(-length(vec2(p.x*.42,(p.y-.1)))*1.0)*start;
      v*=g*k;gl_FragColor=vec4(mix(vec3(1.,.60,.16),vec3(1.,.84,.46),clamp(v*1.5,0.,1.))*v,v*.08);}`});
  const rays=new THREE.Mesh(new THREE.PlaneGeometry(16,12),rayMat);rays.renderOrder=5;root.add(rays);
  const rayF=rayMat.clone();rayF.uniforms.k.value=.22;const rays2=new THREE.Mesh(rays.geometry,rayF);rays2.renderOrder=6;root.add(rays2);
  const L=[[2.25,545,530,-7],[2.75,440,330,-17],[3.25,250,270,-30],[3.75,-40,280,-52],[4.10,-420,300,-75]];
  const wp=new THREE.Vector3(),lidHome=new THREE.Vector3();
  return{update(t){const m=cupMotion(t),on=t<5.06;root.visible=on;if(!on)return;
    const g=glow(t)*(1-ss(4.46,4.72,t));
    // as the elephant jumps off, the cup slips back in depth at constant picture size, so it is always well behind the landing
    const cz=lerp(CUPZ,-7.6,smooth(prog(t,4.04,4.34))),iv=atDepth(cz);root.scale.setScalar(iv);root.position.set(0,PY*iv,cz);
    sq.scale.set(m.sx*m.push,m.sy*m.push,m.sx*m.push);sq.position.y=m.dy*1;sq.rotation.z=m.rot*Math.PI/180;
    inMat.uniforms.g.value=disc.material.uniforms.g.value=glow(t);inMat.uniforms.t.value=t;
    // the mouth of the cup in root space
    const my=(CUPH*Math.cos(.235))*m.sy*m.push+m.dy;
    for(const[r,z]of[[rays,-.2],[rays2,4.3]]){r.visible=g>.003;r.position.set(0,my+6-.25-(z>1?.9:0),z);const q=r.material.uniforms;q.g.value=g*(.94+.06*Math.sin(t*11)*Math.sin(t*7.3))*ss(1.98,2.3,t);q.t.value=t}
    // bow follow-through
    const jig=(a,d=7,f=24)=>t>a?Math.exp(-(t-a)*d)*Math.sin((t-a)*f):0,j=jig(1.12,5)*.8+jig(1.4)*1.5+jig(2)*1.6+jig(3)*.7+jig(4.06),idle=.02*Math.sin(t*2.2);
    for(const[h,s]of loops){h.rotation.z=s*(j*.10+idle+.03);h.rotation.y=-s*.06*j}for(const[h,s]of tails){h.rotation.z=s*(-j*.13+idle*1.4);h.rotation.x=-.05-.1*Math.abs(j)*.6}
    lidIn.children.forEach(c=>c.receiveShadow=t<2);
    // lid: rattles, leaks, then flies
    lid.visible=t<4.15;
    if(t<2){const sh=ss(.35,.5,t)*(1-ss(.72,.9,t)),hop=t>1.12&&t<1.40?Math.sin(prog(t,1.16,1.44)*Math.PI)*.34:0,rt=ss(1.4,1.5,t)*(1-ss(1.66,1.8,t));
      lid.position.set(0,LY+hop+.045*Math.abs(Math.sin(t*46))*sh+.08*Math.abs(Math.sin(t*30))*rt-.05*ss(1.72,1.94,t),0);
      lid.rotation.set(.012*Math.sin(t*41)*sh,0,(.022*Math.sin(t*52))*(sh)+.035*Math.sin(t*30)*rt+(t>1.12&&t<1.44?-.07*Math.sin(prog(t,1.12,1.44)*Math.PI*2):0));
      if(lid.parent!==tilt)tilt.add(lid);lid.scale.setScalar(1)}
    else{if(lid.parent!==root)root.add(lid);
      const cr=(ks,j)=>{let i=1;while(i<ks.length-1&&t>ks[i][0])i++;const a=ks[Math.max(0,i-2)][j],b=ks[i-1][j],c=ks[i][j],d=ks[Math.min(ks.length-1,i+1)][j],u=prog(t,ks[i-1][0],ks[i][0]);if(i===1)return lerp(b,c,1-(1-u)**2*(1-.0*u));return .5*(2*b+(c-a)*u+(2*a-5*b+4*c-d)*u*u+(3*b-a-3*c+d)*u*u*u)};
      const K=[[2,540,690,0],...L];const q=px(cr(K,1),cr(K,2));wp.set(q.x,Math.max(q.y-PY,my+.06+.5*ss(2,2.12,t)),0);
      const u=prog(t,2,4.1);lid.position.copy(wp);lid.position.z=1.25;
      lid.rotation.set(.235-1.15*ss(0,.34,u)-1.3*ss(.3,1,u),.5*ss(.1,.8,u),(-cr(K,3)*1.25+6*Math.sin(u*9)*ss(0,.2,u))*Math.PI/180);
      const b=1-ss(0,.07,t-2);const k=1.06-.14*ss(.1,.7,u);lid.scale.set(k+.13*b,k-.06-.14*b+.1*ss(0,.03,t-2)*(1-ss(.05,.3,t-2)),k+.13*b)}
  }};
}
