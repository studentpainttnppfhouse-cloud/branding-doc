// Sky, pavement and road, contact shadow, and the client's store (store.js). Everything is a pure function of t.
import * as THREE from 'three';
import {createStore} from './store.js';
import {FLOOR,atDepth,lerp,prog,smooth,glow} from './core.js';

const sweepK=t=>smooth(prog(t,4.5,5.32));
const frontY=t=>lerp(1620,-360,sweepK(t));     // picture row of the warm light front

const GLSL=`
uniform float front,time,gold,sweeping;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float morningAt(float y){return smoothstep(front-230.,front+90.,y);}
vec3 grad5(float y,float y0,vec3 c0,float y1,vec3 c1,float y2,vec3 c2,float y3,vec3 c3,float y4,vec3 c4){
  vec3 c=mix(c0,c1,smoothstep(y0,y1,y));c=mix(c,c2,clamp((y-y1)/(y2-y1),0.,1.));
  c=mix(c,c3,clamp((y-y2)/(y3-y2),0.,1.));return mix(c,c4,clamp((y-y3)/(y4-y3),0.,1.));}
#define C(r,g,b) (vec3(r,g,b)/255.)
`;

function sky(){
  const z=-20,s=atDepth(z);
  const mat=new THREE.ShaderMaterial({depthWrite:false,uniforms:{front:{value:1600},time:{value:0},gold:{value:0},sweeping:{value:0}},
    vertexShader:`varying vec2 p;void main(){vec4 w=modelMatrix*vec4(position,1.);p=vec2(w.x/${s.toFixed(6)}*100.+540.,675.-w.y/${s.toFixed(6)}*100.);gl_Position=projectionMatrix*viewMatrix*w;}`,
    fragmentShader:GLSL+`varying vec2 p;
    void main(){
      float y=p.y;
      // night
      vec3 n=grad5(y,0.,C(6,14,32),420.,C(11,27,46),760.,C(17,40,62),930.,C(28,56,80),1040.,C(38,62,84));
      n+=C(90,58,28)*exp(-pow((y-1010.)/110.,2.))*exp(-pow((p.x-540.)/520.,2.))*.35;
      vec2 cell=floor(p/74.);vec2 sp=(cell+.2+.6*vec2(hash(cell),hash(cell+7.3)))*74.;
      float h=hash(cell+3.1);
      if(h>.62&&y<760.){float tw=.65+.35*sin(time*(2.+3.*h)+h*40.);n+=vec3(.75,.82,.95)*smoothstep(2.4+h,0.,length(p-sp))*tw*(1.-smoothstep(560.,760.,y));}
      // golden light from the cup, felt on the sky
      n+=C(150,100,35)*gold*exp(-dot((p-vec2(540.,760.))/vec2(380.,430.),(p-vec2(540.,760.))/vec2(380.,430.)))*.8;
      // morning: soft aqua high, cream behind the title, peach and gold low
      vec3 d=grad5(y,0.,C(166,219,214),250.,C(196,233,223),500.,C(244,244,226),780.,C(255,222,178),1040.,C(255,196,130));
      vec2 q=(p-vec2(540.,945.))/vec2(430.,270.);
      d=mix(d,C(255,239,190),exp(-dot(q,q)*1.4)*.9);
      d=mix(d,C(255,250,226),smoothstep(150.,60.,length(p-vec2(540.,945.))));
      // soft clouds at the sides only
      float cl=0.;
      cl=max(cl,smoothstep(1.,.35,length((p-vec2(30.,640.))/vec2(170.,40.))));
      cl=max(cl,smoothstep(1.,.35,length((p-vec2(120.,622.))/vec2(85.,48.))));
      cl=max(cl,smoothstep(1.,.35,length((p-vec2(1060.,560.))/vec2(150.,34.))));
      cl=max(cl,smoothstep(1.,.35,length((p-vec2(985.,545.))/vec2(70.,40.))));
      d=mix(d,C(255,252,240),cl*.55);
      float m=morningAt(y);
      vec3 c=mix(n,d,m);
      // the warm front of the sweep
      c=mix(c,C(255,201,128),exp(-pow((y-front+30.)/130.,2.))*sweeping*.6);
      gl_FragColor=vec4(c+(hash(p)-.5)/255.,1.);
    }`});
  const m=new THREE.Mesh(new THREE.PlaneGeometry(13*s,17*s),mat);m.position.z=z;m.renderOrder=-30;m.frustumCulled=false;
  return {mesh:m,mat};
}

function floor(){
  // pavement, kerb and asphalt road, painted in picture space. No depth write: it is a backdrop,
  // so things that drop or rise through it stay visible
  const mat=new THREE.ShaderMaterial({depthWrite:false,uniforms:{front:{value:1600},time:{value:0},gold:{value:0},sweeping:{value:0}},
    vertexShader:`void main(){gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`,
    fragmentShader:GLSL+`
    float blob(vec2 s,vec2 c,vec2 r){vec2 q=(s-c)/r;return exp(-dot(q,q));}
    void main(){
      vec2 s=vec2(gl_FragCoord.x,1350.-gl_FragCoord.y);
      float m=morningAt(s.y);
      float pave=1.-smoothstep(1200.,1201.5,s.y),kerbTop=smoothstep(1200.,1201.5,s.y)*(1.-smoothstep(1209.,1210.5,s.y));
      float kerbFace=smoothstep(1209.,1210.5,s.y)*(1.-smoothstep(1219.,1220.5,s.y));
      float k=(590.)/(s.y-675.),wx=(s.x-540.)*k;          // ground-plane x, picture units at the character
      vec3 n=mix(C(30,39,58),C(19,27,43),smoothstep(1220.,1350.,s.y));
      vec3 d=mix(C(198,184,170),C(181,165,152),smoothstep(1220.,1350.,s.y));
      float grain=hash(floor(s/2.))-.5;
      n+=grain*.022;d+=grain*.055;
      // pavement slabs
      float joint=1.-smoothstep(.8,2.4,abs(mod(wx,96.)-48.));
      vec3 pn=mix(C(49,56,76),C(38,45,64),joint),pd=mix(C(229,211,190),C(203,183,164),joint);
      n=mix(n,pn,pave);d=mix(d,pd,pave);
      n=mix(n,C(78,86,108),kerbTop);d=mix(d,C(246,231,208),kerbTop);
      n=mix(n,C(36,42,60),kerbFace);d=mix(d,C(183,160,142),kerbFace);
      d*=1.-.22*exp(-pow((s.y-1222.)/4.,2.));n*=1.-.3*exp(-pow((s.y-1222.)/4.,2.));
      // one yellow dashed line, low in frame
      float dash=smoothstep(-2.,2.,62.-abs(mod(wx+20.,210.)-105.))*smoothstep(-1.,1.,5.-abs(s.y-1338.));
      n=mix(n,C(112,92,40),dash);d=mix(d,C(240,182,56),dash*.92);
      // warm light from the shop spilling over the pavement onto the road
      float spill=blob(s,vec2(145.,1180.),vec2(190.,80.))+blob(s,vec2(525.,1180.),vec2(270.,90.))+blob(s,vec2(915.,1180.),vec2(210.,80.));
      n+=C(150,92,34)*spill*.48;
      n+=C(220,150,48)*blob(s,vec2(540.,1262.),vec2(330.,88.))*gold*.7;
      d=mix(d,C(255,236,206),blob(s,vec2(240.,1260.),vec2(520.,110.))*.3);
      vec3 c=mix(n,d,m);
      c=mix(c,C(255,201,128),exp(-pow((s.y-front)/95.,2.))*sweeping*.45);
      gl_FragColor=vec4(c+(hash(s)-.5)/255.,smoothstep(1176.,1178.,s.y));
    }`,transparent:false,blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor});
  const g=new THREE.PlaneGeometry(44,31.5);g.rotateX(-Math.PI/2);g.translate(0,FLOOR,-3.75);
  const m=new THREE.Mesh(g,mat);m.renderOrder=-20;m.frustumCulled=false;
  return {mesh:m,mat};
}

function radialTexture(stops){
  const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
  const gr=g.createRadialGradient(64,64,0,64,64,64);stops.forEach(([o,col])=>gr.addColorStop(o,col));
  g.fillStyle=gr;g.fillRect(0,0,128,128);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}

export async function create(ctx){
  const root=new THREE.Group();root.name='world';ctx.scene.add(root);
  const S=sky(),F=floor();root.add(S.mesh,F.mesh);

  /* contact shadow + real-shadow catcher for the character.
     Blended in the opaque pass, right after the floor, so the store draws over them. */
  const UNDER={transparent:false,blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor};
  const blobTex=radialTexture([[0,'rgba(0,0,0,1)'],[.45,'rgba(0,0,0,.7)'],[1,'rgba(0,0,0,0)']]);
  const blob=(w,d,op)=>{const g=new THREE.PlaneGeometry(w,d);g.rotateX(-Math.PI/2);
    const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:blobTex,color:'#1c110c',opacity:op,depthWrite:false,...UNDER}));
    m.position.set(0,FLOOR+.012,.4);m.renderOrder=-9;root.add(m);return m;};
  const soft=blob(7.4,3.6,.3),core=blob(4.2,1.7,.45);
  const catcher=new THREE.Mesh(new THREE.PlaneGeometry(16,9).rotateX(-Math.PI/2),new THREE.ShadowMaterial({opacity:.12,depthWrite:false,...UNDER}));
  catcher.position.set(0,FLOOR+.006,0);catcher.receiveShadow=true;catcher.renderOrder=-10;root.add(catcher);

  const store=await createStore(ctx,{front:{value:1600},time:{value:0},gold:{value:0},sweeping:{value:0}});
  root.add(store);
  const storeU=[];store.traverse(o=>{if(o.material)storeU.push(o.material.uniforms);});

  return {update(t){
    const f=frontY(t),sw=Math.sin(Math.PI*sweepK(t)),g=glow(t);
    for(const u of [S.mat.uniforms,F.mat.uniforms,...storeU]){u.front.value=f;u.time.value=t;u.gold.value=g;u.sweeping.value=sw;}
    const day=smooth(prog(t,4.55,5.15));
    const hop=t>1.12&&t<1.4?Math.sin(Math.PI*prog(t,1.12,1.4)):0;
    soft.scale.setScalar(1-.12*hop);core.scale.setScalar(1-.28*hop);
    soft.material.opacity=lerp(.42,.26,day);core.material.opacity=lerp(.55,.40,day)*(1-.35*hop);
    catcher.material.opacity=lerp(.22,.1,day);
  }};
}
