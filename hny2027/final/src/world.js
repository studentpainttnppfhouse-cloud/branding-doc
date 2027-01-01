// Sky, hills, floor, contact shadow, night bokeh and the market stall. Everything is a pure function of t.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {FLOOR,CAM_Z,atDepth,clamp,lerp,prog,smooth,outBack,rng,glow} from './core.js';

// picture pixel (x,y) placed at depth z so that it projects to that pixel
const P=(x,y,z)=>new THREE.Vector3((x-540)/100*atDepth(z),(675-y)/100*atDepth(z),z);
const U=(v,z)=>v/100*atDepth(z);               // picture-pixel length at depth z
const sweepK=t=>smooth(prog(t,4.5,5.32));
const frontY=t=>lerp(1620,-360,sweepK(t));     // picture row of the warm light front

const LEVEL=.66;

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
    float ridge(float x,float base,float a,float f,float ph){return base-a*(.6*sin(x*f+ph)+.4*sin(x*f*2.3+ph*1.7));}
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
      // hills
      float e=1.4;
      float h1=ridge(p.x,925.,34.,.0068,1.2),h2=ridge(p.x,985.,30.,.0052,4.1);
      float a1=smoothstep(-e,e,y-h1),a2=smoothstep(-e,e,y-h2);
      vec3 k1=mix(C(15,34,52),mix(C(190,209,176),C(243,213,163),smoothstep(h1,h1+110.,y)),m);
      vec3 k2=mix(C(12,27,42),mix(C(157,190,152),C(226,204,150),smoothstep(h2,h2+90.,y)),m);
      c=mix(c,k1,a1);c=mix(c,k2,a2);
      // the warm front of the sweep
      c=mix(c,C(255,201,128),exp(-pow((y-front+30.)/130.,2.))*sweeping*.6);
      gl_FragColor=vec4(c+(hash(p)-.5)/255.,1.);
    }`});
  const m=new THREE.Mesh(new THREE.PlaneGeometry(13*s,17*s),mat);m.position.z=z;m.renderOrder=-30;m.frustumCulled=false;
  return {mesh:m,mat};
}

function floor(){
  // no depth write: the floor is a backdrop, so things that drop or rise through it stay visible
  const mat=new THREE.ShaderMaterial({depthWrite:false,uniforms:{front:{value:1600},time:{value:0},gold:{value:0},sweeping:{value:0}},
    vertexShader:`varying vec2 p;varying float depth;void main(){vec4 w=modelMatrix*vec4(position,1.);float s=(${CAM_Z}.-w.z)/${CAM_Z}.;p=vec2(w.x/s*100.+540.,675.-w.y/s*100.);depth=w.z;vec4 c=projectionMatrix*viewMatrix*w;gl_Position=c;}`,
    fragmentShader:GLSL+`varying vec2 p;varying float depth;
    void main(){
      // screen position per fragment (floor is seen at a grazing angle, so varyings are fine)
      vec2 s=vec2(gl_FragCoord.x,1350.-gl_FragCoord.y);
      float far=smoothstep(1160.,1033.,s.y);
      vec3 n=mix(C(9,18,31),C(13,27,43),smoothstep(1350.,1100.,s.y));
      // glossy night floor: soft stage pool and stretched reflections
      vec2 q=(s-vec2(540.,1258.))/vec2(360.,62.);
      n+=C(40,60,84)*exp(-dot(q,q))*.55;
      float st=0.;
      st+=exp(-pow((s.x-92.)/13.,2.))*.8+exp(-pow((s.x-214.)/7.,2.))*.6+exp(-pow((s.x-868.)/9.,2.))*.7+exp(-pow((s.x-990.)/15.,2.))*.9+exp(-pow((s.x-322.)/5.,2.))*.35;
      float rip=.75+.25*sin(s.y*.35+sin(s.x*.03+time*.8)*2.);
      n+=C(120,80,35)*st*rip*exp(-pow((s.y-1095.)/105.,2.))*.5;
      vec2 g=(s-vec2(540.,1262.))/vec2(330.,88.);
      n+=C(220,150,48)*exp(-dot(g,g))*gold*.75+C(120,84,30)*exp(-pow((s.x-540.)/95.,2.))*smoothstep(1200.,1350.,s.y)*gold*.4*rip;
      n=mix(n,C(38,62,84),far*.75);
      vec3 d=mix(C(255,238,208),C(246,218,180),smoothstep(1250.,1350.,s.y));
      d=mix(d,C(255,250,232),exp(-dot((s-vec2(540.,1245.))/vec2(470.,90.),(s-vec2(540.,1245.))/vec2(470.,90.)))*.7);
      d=mix(d,C(232,206,152),far);
      vec3 c=mix(n,d,morningAt(s.y));
      c=mix(c,C(255,201,128),exp(-pow((s.y-front)/95.,2.))*sweeping*.5);
      float a=smoothstep(1033.,1048.,s.y);
      gl_FragColor=vec4(c+(hash(s)-.5)/255.,a);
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
     Blended in the opaque pass, right after the floor, so a stall rising behind draws over them. */
  const UNDER={transparent:false,blending:THREE.CustomBlending,blendSrc:THREE.SrcAlphaFactor,blendDst:THREE.OneMinusSrcAlphaFactor};
  const blobTex=radialTexture([[0,'rgba(0,0,0,1)'],[.45,'rgba(0,0,0,.7)'],[1,'rgba(0,0,0,0)']]);
  const blob=(w,d,op)=>{const g=new THREE.PlaneGeometry(w,d);g.rotateX(-Math.PI/2);
    const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({map:blobTex,color:'#3a1d08',opacity:op,depthWrite:false,...UNDER}));
    m.position.set(0,FLOOR+.012,.4);m.renderOrder=-9;root.add(m);return m;};
  const soft=blob(7.4,3.6,.3),core=blob(4.2,1.7,.45);
  const catcher=new THREE.Mesh(new THREE.PlaneGeometry(16,9).rotateX(-Math.PI/2),new THREE.ShadowMaterial({opacity:.12,depthWrite:false,...UNDER}));
  catcher.position.set(0,FLOOR+.006,0);catcher.receiveShadow=true;catcher.renderOrder=-10;root.add(catcher);

  /* far warm bokeh bulbs: a hint of the market in the dark */
  const bokehTex=radialTexture([[0,'rgba(255,255,255,1)'],[.55,'rgba(255,255,255,.8)'],[.72,'rgba(255,255,255,.28)'],[1,'rgba(255,255,255,0)']]);
  const R=rng(77),bokeh=[];
  for(let i=0;i<34;i++){
    const z=-15,x=i<26?(i%2?40+R()*330:710+R()*330):370+R()*340;
    const y=760+R()*230-(i%7===0?90:0),size=14+R()*R()*46;
    const m=new THREE.Sprite(new THREE.SpriteMaterial({map:bokehTex,color:['#ffb45a','#ffd28a','#ff9a62','#ffe3a8'][i%4],transparent:true,opacity:.16+R()*.3,blending:THREE.AdditiveBlending,depthWrite:false}));
    m.position.copy(P(x,y,z));m.userData={y,s:U(size,z),ph:R()*6.28,base:m.material.opacity};root.add(m);bokeh.push(m);
  }

  /* ---------- market stall ---------- */
  const stall=new THREE.Group();root.add(stall);
  const mats={};
  // albedo is held down so the stall stays a step softer than the character under the studio lights
  const mat=(c,o={})=>{const key=c+JSON.stringify(o);if(mats[key])return mats[key];
    const col=new THREE.Color(c).multiplyScalar(LEVEL);
    return mats[key]=new THREE.MeshStandardMaterial({color:col,roughness:.78,metalness:0,emissive:col,emissiveIntensity:.05,...o});};
  const add=(geo,c,pos,o)=>{const m=new THREE.Mesh(geo,mat(c,o));if(pos)m.position.copy(pos);stall.add(m);return m;};
  // rounded box given in picture pixels, front face at depth z
  const box=(x0,y0,x1,y1,z,depth,c,r=8)=>{const w=U(x1-x0,z),h=U(y1-y0,z);
    return add(new RoundedBoxGeometry(w,h,depth,3,Math.min(U(r,z),w*.48,h*.48,depth*.48)),c,P((x0+x1)/2,(y0+y1)/2,z).add(new THREE.Vector3(0,0,-depth/2)));};
  const ball=(x,y,r,z,c,sy=1)=>{const m=add(new THREE.SphereGeometry(U(r,z),16,12),c,P(x,y,z));m.scale.y=sy;return m;};
  const tube=(pts,r,z,c)=>add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>P(p[0],p[1],p[2]??z))),48,U(r,z),8),c);

  // back wall with planks and a shelf
  box(126,845,954,1085,-5.7,.3,'#f3dfbd',14);
  for(let x=230;x<900;x+=104) box(x-2,862,x+2,1068,-5.68,.05,'#e6cca4',2);
  box(140,968,378,984,-5.3,.5,'#c99a6c');box(702,968,940,984,-5.3,.5,'#c99a6c');
  [[170,'#a9cfc0',24,50],[224,'#f2b98c',30,38],[284,'#fff0d2',22,58],[338,'#d99a8c',24,42],[742,'#fff0d2',24,42],[794,'#a9cfc0',22,60],[848,'#d99a8c',30,38],[906,'#f2cf86',24,50]]
    .forEach(([x,c,w,h])=>{box(x-w,968-h,x+w,968,-5.35,U(w*1.5,-5.35),c,14);box(x-w*.65,968-h-11,x+w*.65,968-h+2,-5.36,U(w,-5.36),'#b98a60',5);});
  // posts
  [112,968].forEach(x=>{box(x-15,702,x+15,1190,-4.5,.34,'#c8946a',14);ball(x,702,20,-4.65,'#e8b85e');});
  // awning: striped sloped roof with a scalloped valance
  const green='#5c9f76',cream='#fff0d4',N=11,X0=54,SW=972/N;
  for(let i=0;i<N;i++){
    const c=i%2?cream:green,a=X0+i*SW,b=a+SW;
    const rows=10,pos=[],idx=[];
    for(let j=0;j<=rows;j++){const k=j/rows,z=lerp(-5.6,-3.9,k),y=lerp(752,832,k)-Math.sin(k*Math.PI)*17;
      const inset=(1-k)*.075;           // roof narrows toward the back
      for(const x of [a,b]){const v=P(lerp(x,540,inset),y,z);pos.push(v.x,v.y,v.z);}}
    for(let j=0;j<rows;j++){const o=j*2;idx.push(o,o+2,o+1,o+1,o+2,o+3);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
    add(g,c,null,{side:THREE.DoubleSide});
    const z=-3.9,w=U(SW,z),h=U(24,z),sh=new THREE.Shape();
    sh.moveTo(-w/2,0);sh.lineTo(w/2,0);sh.lineTo(w/2,-h);sh.absellipse(0,-h,w/2,w*.4,0,Math.PI,true);sh.lineTo(-w/2,0);
    const eg=new THREE.ExtrudeGeometry(sh,{depth:.07,bevelEnabled:true,bevelThickness:.05,bevelSize:.035,bevelSegments:2,curveSegments:14});
    add(eg,c,P((a+b)/2,832,z));
    const rim=add(new THREE.CylinderGeometry(U(7.5,z),U(7.5,z),w,12),c,P((a+b)/2,832,z+.06));rim.rotation.z=Math.PI/2;
  }
  tube([[90,752],[540,751],[990,752]],10,-5.6,'#e8b85e');
  // counter
  box(108,1060,972,1196,-3.3,1.2,'#dfab7c',16);
  for(let x=160;x<=920;x+=76) box(x-25,1090,x+25,1172,-3.26,.08,'#ecc093',10);
  box(84,1042,996,1072,-3.1,1.5,'#f6dcb4',12);
  box(100,1176,980,1198,-3.15,1.3,'#6fa986',8);
  // fruit crates on the counter
  const crate=(cx,fruit,seed)=>{const z=-3.3,r=rng(seed);
    const pile=[[-48,0],[-16,3],[17,0],[48,2],[-32,-24],[2,-26],[34,-23],[-14,-46],[18,-45]];
    pile.forEach(([dx,dy],i)=>ball(cx+dx+r()*4,1002+dy,19,z-.35-(i>3?.12:0)-(i>6?.1:0),fruit[i%fruit.length]));
    for(const [y0,y1] of [[1004,1021],[1024,1043]]) box(cx-72,y0,cx+72,y1,z,.16,'#c58f60',6);
    for(const dx of [-68,68]) box(cx+dx-8,996,cx+dx+8,1044,z+.03,.14,'#b27c50',5);
  };
  crate(215,['#f4a94c','#f6b75c','#ee9c45'],3);crate(865,['#e4746a','#a8c96a','#e88a74'],5);
  // potted plants
  const leafGeo=new THREE.SphereGeometry(1,12,8);
  const plant=(cx,base,z,k,seed)=>{const r=rng(seed);
    const pot=add(new THREE.CylinderGeometry(U(36*k,z),U(27*k,z),U(54*k,z),20),'#d58a6c',P(cx,base-27*k,z));
    add(new THREE.TorusGeometry(U(36*k,z),U(6*k,z),8,24),'#e39b7c',P(cx,base-53*k,z)).rotation.x=Math.PI/2;
    for(let i=0;i<13;i++){const a=(i/12-.5)*2.5+(r()-.5)*.25,len=(30+r()*22)*k;
      const m=add(leafGeo,['#5f9e6e','#79b47c','#93c286'][i%3],P(cx+Math.sin(a)*len*.95,base-58*k-Math.cos(a)*len*.9,z+(r()-.5)*.5));
      m.scale.set(U(11*k,z),U(28*k,z),U(6*k,z));m.rotation.z=-a;}
  };
  plant(104,1215,-2.8,1.15,11);plant(978,1215,-2.8,1.15,12);plant(332,1044,-3.5,.62,13);plant(748,1044,-3.5,.62,14);
  // bunting
  const flagCols=['#e98a72','#fff0d4','#6fae86','#f2c260','#9fd0c4'];
  [[[112,704],[326,752],[540,722]],[[540,722],[754,752],[968,704]]].forEach(([a,c,b],j)=>{
    const q=k=>[0,1].map(d=>(1-k)**2*a[d]+2*(1-k)*k*c[d]+k*k*b[d]);
    tube([0,.25,.5,.75,1].map(q),2.6,-4.35,'#b5885e');
    for(let i=0;i<7;i++){const [x,y]=q((i+.5)/7),z=-4.3,sh=new THREE.Shape();
      sh.moveTo(-U(21,z),0);sh.lineTo(U(21,z),0);sh.lineTo(0,-U(40,z));
      add(new THREE.ExtrudeGeometry(sh,{depth:.04,bevelEnabled:true,bevelThickness:.03,bevelSize:.025,bevelSegments:1}),flagCols[(i+j*7)%5],P(x,y,z));}
  });
  // warm string bulbs under the valance
  const glowTex=radialTexture([[0,'rgba(255,236,170,.95)'],[.25,'rgba(255,196,90,.55)'],[1,'rgba(255,170,60,0)']]);
  const bulbs=[];
  const swags=[[[116,882],[328,950],[540,900]],[[540,900],[752,950],[964,882]]];
  swags.forEach(([a,c,b],j)=>{
    const q=k=>[0,1].map(d=>(1-k)**2*a[d]+2*(1-k)*k*c[d]+k*k*b[d]);
    tube([0,.2,.4,.6,.8,1].map(q),2.2,-3.75,'#8a6a4c');
    for(let i=0;i<7;i++){const [x,y]=q((i+.5)/7),z=-3.72;
      const m=new THREE.Mesh(new THREE.SphereGeometry(U(9.5,z),12,10),new THREE.MeshBasicMaterial({color:'#d9c7a2'}));
      m.position.copy(P(x,y+13,z));m.scale.y=1.25;stall.add(m);
      box(x-5,y-2,x+5,y+6,z+.08,.14,'#8a6a4c',3);
      const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,transparent:true,depthWrite:false,opacity:.85}));
      s.position.copy(P(x,y+13,z+.2));stall.add(s);
      bulbs.push({m,s,at:5.58+(j*7+i)*.07,size:U(62,z)});
    }
  });

  const off=new THREE.Color('#d9c7a2'),on=new THREE.Color('#fff0a8');
  return {update(t){
    const f=frontY(t),sw=Math.sin(Math.PI*sweepK(t)),g=glow(t);
    for(const m of [S.mat,F.mat]){m.uniforms.front.value=f;m.uniforms.time.value=t;m.uniforms.gold.value=g;m.uniforms.sweeping.value=sw;}
    const day=smooth(prog(t,4.55,5.15));
    const hop=t>1.12&&t<1.4?Math.sin(Math.PI*prog(t,1.12,1.4)):0;
    soft.scale.setScalar(1-.12*hop);core.scale.setScalar(1-.28*hop);
    soft.material.opacity=lerp(.42,.22,day);core.material.opacity=lerp(.55,.36,day)*(1-.35*hop);
    catcher.material.opacity=lerp(.22,.1,day);
    bokeh.forEach(b=>{
      const u=b.userData,gone=smooth(clamp((u.y-(f-160))/200));       // bulbs go out as the light reaches them
      const k=(1-gone)*(1+.07*Math.sin(t*2.2+u.ph));
      b.visible=k>.02;b.scale.setScalar(u.s*Math.max(k,.001));
    });
    const p=prog(t,4.9,5.6);
    stall.visible=p>0;
    stall.position.y=-U(720,-4.5)*(1-outBack(p,1.25));
    const w=t>5.6?.012*Math.exp(-(t-5.6)*7)*Math.sin((t-5.6)*22):0;
    stall.scale.set(1-w*.5,1+w,1);stall.position.y+=w*FLOOR*-1;
    bulbs.forEach((b,i)=>{
      const k=prog(t,b.at,b.at+.22);
      b.m.material.color.copy(off).lerp(on,smooth(k));
      b.s.visible=k>0;b.s.scale.setScalar(b.size*Math.max(.001,outBack(k,2.4))*(1+.06*Math.sin(t*5+i*1.9)));
    });
  }};
}
