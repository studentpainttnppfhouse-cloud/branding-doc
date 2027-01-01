// The client's shop as a clean 3D toy building, seen straight on. All layout is in picture pixels.
// Own unlit shader (night moonlight -> warm low sun), so the studio and cup lights cannot blow it out.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {atDepth,rng} from './core.js';

const P=(x,y,z)=>new THREE.Vector3((x-540)/100*atDepth(z),(675-y)/100*atDepth(z),z);
const U=(v,z)=>v/100*atDepth(z);

// "Café Amazon", DejaVu Serif Bold outlines at size 100 (baked, so nothing has to load)
const NAME='M64.8-20.8L74.5-20.8Q71.6-9.5 64.2-4.1Q56.7 1.4 44.1 1.4L44.1 1.4Q25.6 1.4 14.9-8.8Q4.2-18.9 4.2-36.4L4.2-36.4Q4.2-53.9 14.9-64.0Q25.6-74.2 44.1-74.2L44.1-74.2Q50.6-74.2 57.6-72.7Q64.6-71.1 72.5-67.9L72.5-67.9L72.5-50L66.3-50Q64.4-59.2 59.4-63.7Q54.3-68.3 46.1-68.3L46.1-68.3Q35.4-68.3 30.3-60.5Q25.1-52.6 25.1-36.4L25.1-36.4Q25.1-20.1 30.3-12.3Q35.4-4.5 46.2-4.5L46.2-4.5Q53.5-4.5 58.1-8.5Q62.7-12.6 64.8-20.8L64.8-20.8ZM134.7-31.9L134.7-31.9L134.7-5.9L142.1-5.9L142.1 0L117.4 0L117.4-6.6Q114.0-2.5 109.8-0.5Q105.6 1.4 100.2 1.4L100.2 1.4Q92.2 1.4 88.0-2.9Q83.7-7.1 83.7-15.1L83.7-15.1Q83.7-23.8 89.8-28.2Q95.9-32.5 108.3-32.5L108.3-32.5L117.4-32.5L117.4-35.6Q117.4-41.9 114.4-44.9Q111.4-47.9 105.2-47.9L105.2-47.9Q100-47.9 97.2-45.8Q94.4-43.7 93.2-38.8L93.2-38.8L87.7-38.8L87.7-50Q92.3-51.7 97.3-52.5Q102.3-53.3 107.8-53.3L107.8-53.3Q121.7-53.3 128.2-48.1Q134.7-43.0 134.7-31.9ZM117.4-16.3L117.4-16.3L117.4-26.7L110.9-26.7Q106.1-26.7 103.5-24.1Q100.9-21.4 100.9-16.5L100.9-16.5Q100.9-11.6 102.8-9.1Q104.6-6.7 108.5-6.7L108.5-6.7Q112.5-6.7 114.9-9.3Q117.4-12.0 117.4-16.3ZM192.8-74.1L192.8-63.0L187.3-63.0Q186.9-66.8 185.1-68.7Q183.3-70.5 179.9-70.5L179.9-70.5Q176.0-70.5 174.2-67.7Q172.5-64.9 172.5-58.6L172.5-58.6L172.5-51.9L185.5-51.9L185.5-46.0L172.5-46.0L172.5-5.9L182.5-5.9L182.5 0L147.8 0L147.8-5.9L155.2-5.9L155.2-46.0L147.5-46.0L147.5-51.9L155.2-51.9L155.2-58.4Q155.2-67.0 160.7-71.5Q166.2-76.0 176.9-76.0L176.9-76.0Q181.1-76.0 185.0-75.5Q189.0-75.0 192.8-74.1L192.8-74.1ZM210.8-29.3L227.5-29.3Q227.5-39.6 225.6-43.7Q223.7-47.8 219.1-47.8L219.1-47.8Q214.6-47.8 212.7-43.8Q210.8-39.7 210.8-30.2L210.8-30.2L210.8-29.3ZM246.5-23.5L246.5-23.5L210.8-23.5L210.8-23.1Q210.8-13.0 213.8-8.6Q216.8-4.1 223.6-4.1L223.6-4.1Q229.2-4.1 232.7-7.1Q236.1-10.1 237.1-15.7L237.1-15.7L245.2-15.7Q243.1-6.9 236.9-2.7Q230.6 1.4 219.4 1.4L219.4 1.4Q205.9 1.4 198.7-5.7Q191.5-12.8 191.5-26.0L191.5-26.0Q191.5-38.9 198.9-46.1Q206.3-53.3 219.4-53.3L219.4-53.3Q232.3-53.3 239.2-45.7Q246.0-38.1 246.5-23.5ZM211.1-61.6L223.7-80.0L237.3-80.0L219.1-61.6L211.1-61.6ZM306.7 0L285.1 0L285.1-5.9L291.0-5.9L318.5-72.9L330.1-72.9L357.6-5.9L364.6-5.9L364.6 0L330.4 0L330.4-5.9L337.5-5.9L331.5-20.8L304.2-20.8L298.0-5.9L306.7-5.9L306.7 0ZM317.9-54.6L306.5-26.7L329.2-26.7L317.9-54.6ZM424.1-43.4L424.1-43.4Q427.7-48.6 431.9-51.0Q436.1-53.3 441.7-53.3L441.7-53.3Q450.7-53.3 455.1-48.3Q459.5-43.2 459.5-33.0L459.5-33.0L459.5-5.9L466.9-5.9L466.9 0L436.0 0L436.0-5.9L442.2-5.9L442.2-30.4Q442.2-40.1 440.7-42.7Q439.3-45.2 435.2-45.2L435.2-45.2Q430.6-45.2 428.1-41.7Q425.5-38.1 425.5-31.6L425.5-31.6L425.5-5.9L431.7-5.9L431.7 0L402.1 0L402.1-5.9L408.3-5.9L408.3-30.4Q408.3-40.1 406.7-42.7Q405.2-45.2 401.2-45.2L401.2-45.2Q396.6-45.2 394.0-41.7Q391.5-38.1 391.5-31.6L391.5-31.6L391.5-5.9L397.7-5.9L397.7 0L366.8 0L366.8-5.9L374.2-5.9L374.2-46.0L366.8-46.0L366.8-51.9L391.5-51.9L391.5-44.6Q394.5-49.1 398.4-51.2Q402.3-53.3 407.7-53.3L407.7-53.3Q414.1-53.3 418.0-50.9Q422.0-48.5 424.1-43.4ZM524.3-31.9L524.3-31.9L524.3-5.9L531.7-5.9L531.7 0L507.0 0L507.0-6.6Q503.6-2.5 499.4-0.5Q495.2 1.4 489.8 1.4L489.8 1.4Q481.9 1.4 477.6-2.9Q473.3-7.1 473.3-15.1L473.3-15.1Q473.3-23.8 479.5-28.2Q485.6-32.5 497.9-32.5L497.9-32.5L507.0-32.5L507.0-35.6Q507.0-41.9 504.1-44.9Q501.1-47.9 494.8-47.9L494.8-47.9Q489.6-47.9 486.8-45.8Q484.0-43.7 482.9-38.8L482.9-38.8L477.3-38.8L477.3-50Q482.0-51.7 487.0-52.5Q491.9-53.3 497.5-53.3L497.5-53.3Q511.4-53.3 517.8-48.1Q524.3-43.0 524.3-31.9ZM507.0-16.3L507.0-16.3L507.0-26.7L500.5-26.7Q495.7-26.7 493.1-24.1Q490.5-21.4 490.5-16.5L490.5-16.5Q490.5-11.6 492.4-9.1Q494.3-6.7 498.1-6.7L498.1-6.7Q502.1-6.7 504.6-9.3Q507.0-12.0 507.0-16.3ZM587.5 0L537.5 0L537.5-5.9L567.3-46.2L544.9-46.2L544.9-37.3L539.1-37.3L539.1-51.9L587.5-51.9L587.5-46.1L557.6-5.8L581.6-5.8L581.6-15.2L587.5-15.2L587.5 0ZM624.2-4.1L624.2-4.1Q629.7-4.1 631.9-8.8Q634.1-13.5 634.1-26.0L634.1-26.0Q634.1-38.5 631.9-43.1Q629.7-47.8 624.2-47.8L624.2-47.8Q618.7-47.8 616.5-43.1Q614.2-38.4 614.2-26.0L614.2-26.0Q614.2-13.6 616.5-8.8Q618.7-4.1 624.2-4.1ZM624.2 1.4L624.2 1.4Q610.5 1.4 602.7-5.9Q594.9-13.2 594.9-26.0L594.9-26.0Q594.9-38.8 602.7-46.1Q610.5-53.3 624.2-53.3L624.2-53.3Q638.0-53.3 645.8-46.1Q653.5-38.8 653.5-26.0L653.5-26.0Q653.5-13.2 645.7-5.9Q637.9 1.4 624.2 1.4ZM691.9 0L660.9 0L660.9-5.9L668.3-5.9L668.3-46.0L660.9-46.0L660.9-51.9L685.6-51.9L685.6-44.6Q688.7-49.2 692.7-51.3Q696.7-53.3 702.8-53.3L702.8-53.3Q711.6-53.3 716.0-48.2Q720.5-43.0 720.5-33.0L720.5-33.0L720.5-5.9L727.9-5.9L727.9 0L696.9 0L696.9-5.9L703.2-5.9L703.2-33.5Q703.2-40.1 701.5-42.7Q699.9-45.2 695.7-45.2L695.7-45.2Q690.5-45.2 688.0-41.4Q685.6-37.5 685.6-29.2L685.6-29.2L685.6-5.9L691.9-5.9L691.9 0Z';
const NAME_BOX={x0:4.2,x1:727.9};

export const STORE_GLSL=`
uniform float front,time,gold,sweeping;
float morningAt(float y){return smoothstep(front-230.,front+90.,y);}
`;

const VERT=`
attribute vec3 color;attribute float emit;
varying vec3 vC,vN,vW;varying vec2 vUv;varying float vE;
void main(){vC=color;vE=emit;vUv=uv;vN=mat3(modelMatrix)*normal;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*vec4(vec3(0.,0.,30.)+(w.xyz-vec3(0.,0.,30.))*1.3,1.); /* pushed back along the view rays: same picture, room for the cup */}`;
const FRAG=STORE_GLSL+`
varying vec3 vC,vN,vW;varying vec2 vUv;varying float vE;
uniform vec3 emitN,emitD;uniform float ao;
#ifdef USE_TEX
uniform sampler2D tex;
#endif
void main(){
  float s=(30.-vW.z)/30.;vec2 p=vec2(vW.x/s*100.+540.,675.-vW.y/s*100.);
  float m=morningAt(p.y);
  vec3 albedo=vC;float a=1.;
#ifdef USE_TEX
  vec4 t=texture2D(tex,vUv);albedo*=t.rgb;a=t.a;if(a<.02)discard;
#endif
  vec3 N=normalize(vN);if(!gl_FrontFacing)N=-N;
  vec3 night=vec3(.27,.34,.50)+vec3(.16,.23,.36)*max(dot(N,normalize(vec3(.5,.7,.5))),0.);
  vec3 day=vec3(.74,.70,.70)+vec3(.36,.23,.10)*max(dot(N,normalize(vec3(-.65,.38,.66))),0.)+vec3(.04,.06,.09)*max(N.y,0.);
  // baked soft shadows of the eave and the awning on the wall behind them
  float sh=ao*(.42*(1.-smoothstep(607.,642.,p.y))*step(598.,p.y)+.46*step(826.,p.y)*(1.-smoothstep(846.,900.,p.y)));
  vec3 lit=albedo*mix(night,day,m)*(1.-sh);
  // warm light from the shop windows on whatever stands around them
  float spill=smoothstep(846.,905.,p.y)*(1.-smoothstep(1182.,1200.,p.y));
  lit+=albedo*vec3(.42,.25,.08)*spill*(1.-m*.85)*(1.-ao*.35);
  // soft up-light on the sign wall
  vec2 q=(p-vec2(540.,700.))/vec2(240.,130.);
  lit+=albedo*vec3(.30,.20,.09)*exp(-dot(q,q)*1.3)*(1.-m)*ao;
  vec3 glowC=albedo*mix(emitN,emitD,m);
  vec3 c=mix(lit,glowC,vE);
  // morning haze keeps the building a step behind the character
  float l=dot(c,vec3(.3,.6,.1));c=mix(c,vec3(l),.07*m);c=mix(c,vec3(1.,.85,.68),.085*m);
  vec2 g=(p-vec2(540.,960.))/vec2(330.,300.);
  c+=vec3(.36,.24,.08)*gold*exp(-dot(g,g))*(.35+albedo);
  c=mix(c,vec3(1.,.79,.5),exp(-pow((p.y-front+30.)/130.,2.))*sweeping*.42);
  gl_FragColor=vec4(c,a);
}`;

function canvasTex(w,h,draw){
  const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
  const t=new THREE.CanvasTexture(c);t.anisotropy=8;return t;       // raw sRGB values, like the sky shader
}

function brickTex(){
  return canvasTex(840,392,(g,w,h)=>{
    const r=rng(21);g.fillStyle='#d9bfa6';g.fillRect(0,0,w,h);
    const bw=56,bh=19.6,m=3;
    const cols=['#b9674c','#c06d50','#b25f46','#c47455','#b76449','#a95a43'];
    for(let j=0;j*bh<h;j++)for(let x=-(j%2)*bw/2;x<w;x+=bw){
      g.fillStyle=cols[Math.floor(r()*cols.length)];g.fillRect(x+m/2,j*bh+m/2,bw-m,bh-m);
      g.fillStyle='rgba(255,225,200,.14)';g.fillRect(x+m/2,j*bh+m/2,bw-m,2.5);
      g.fillStyle='rgba(60,20,10,.16)';g.fillRect(x+m/2,(j+1)*bh-m/2-2.5,bw-m,2.5);
    }
  });
}

function blindsTex(){
  return canvasTex(580,316,(g,w,h)=>{
    const r=rng(9);
    for(let i=0;i<4;i++)for(let j=0;j<3;j++){
      const x=i*w/4,y=j*h/3,shade=r();
      g.fillStyle=shade>.5?'#dcd8c8':'#d2cfc0';g.fillRect(x,y,w/4,h/3);
      for(let k=0;k<h/3;k+=9){g.fillStyle='#b3b0a2';g.fillRect(x,y+k,w/4,2.6);g.fillStyle='#ebe7d8';g.fillRect(x,y+k+2.6,w/4,2);}
    }
    // one blind half open, as in the photo
    g.fillStyle='#65665c';g.fillRect(w/2,h*2/3+46,w/4,h/3-46);
    const gr=g.createLinearGradient(0,0,w,h);gr.addColorStop(.25,'rgba(255,255,255,0)');gr.addColorStop(.42,'rgba(220,240,255,.2)');gr.addColorStop(.55,'rgba(255,255,255,0)');
    g.fillStyle=gr;g.fillRect(0,0,w,h);
  });
}

// the warm inside of the shop, drawn in picture pixels (x -30..1110, y 880..1150)
function interiorTex(){
  const W=1140,H=270,K=1.5;
  return canvasTex(W*K,H*K,g=>{
    g.scale(K,K);g.translate(30,-880);
    const grad=g.createLinearGradient(0,880,0,1150);
    grad.addColorStop(0,'#4a2c18');grad.addColorStop(.2,'#8a5528');grad.addColorStop(.55,'#b9783a');grad.addColorStop(1,'#5a351d');
    g.fillStyle=grad;g.fillRect(-30,880,W,H);
    const glow=(x,y,rx,ry,col)=>{g.save();g.translate(x,y);g.scale(rx,ry);const gr=g.createRadialGradient(0,0,0,0,0,1);gr.addColorStop(0,col);gr.addColorStop(1,'rgba(255,180,80,0)');g.fillStyle=gr;g.fillRect(-1,-1,2,2);g.restore();};
    [140,380,520,690,915].forEach(x=>glow(x,985,150,115,'rgba(255,208,128,.72)'));
    // back shelves with cups and tins
    const r=rng(31),box=(x,y,w,h,c,rad=3)=>{g.fillStyle=c;g.beginPath();g.roundRect(x,y,w,h,rad);g.fill();};
    for(const [x0,x1] of [[318,430],[640,742],[792,1040]]) for(const y of [975,1012]){
      box(x0,y,x1-x0,6,'#4b2c17');
      for(let x=x0+6;x<x1-16;x+=19){const h=13+r()*13;box(x,y-h,12,h,['#5c3820','#e2bd88','#7a4a28','#3f5a3a','#caa06a'][Math.floor(r()*5)]);}
    }
    // downlights in the ceiling
    for(let x=10;x<1070;x+=58)for(const [dx,y,s] of [[0,901,4],[17,914,3]]){
      glow(x+dx,y,17,11,'rgba(255,226,160,.8)');g.fillStyle='#fff6d8';g.beginPath();g.ellipse(x+dx,y,s,s*.7,0,0,7);g.fill();
    }
    // pendant lamps
    [340,700,850,985].forEach(x=>{g.fillStyle='#2c1b10';g.fillRect(x-1,880,2,58);g.beginPath();g.arc(x,948,14,Math.PI,0);g.fill();glow(x,953,34,24,'rgba(255,232,170,.95)');});
    // counter with a coffee machine
    box(790,1060,200,90,'#4a2a17',6);box(782,1052,216,13,'#d8a66c',4);
    for(let x=806;x<980;x+=22) box(x,1072,9,70,'#5d3820',2);
    box(826,1012,62,40,'#2e211b',7);box(836,1022,42,8,'#8f7a66');box(846,1040,8,12,'#b9a58e');box(864,1040,8,12,'#b9a58e');
    box(928,1030,34,22,'#33251c',5);box(933,1018,24,14,'#d9b98a',8);
    // cafe tables and chairs
    for(const x of [150,372,690]){
      box(x-34,1082,68,8,'#3a2213');box(x-3,1090,6,56,'#3a2213');box(x-22,1142,44,6,'#3a2213');
      for(const s of [-1,1]){box(x+s*50-4,1060,8,56,'#33200f');box(x+s*50-(s>0?24:0),1108,24,8,'#33200f');box(x+s*30-2,1116,5,32,'#33200f');}
    }
    // reflections on the glass
    g.fillStyle='rgba(190,215,235,.07)';
    for(const x of [120,420,620,940]){g.beginPath();g.moveTo(x,885);g.lineTo(x+60,885);g.lineTo(x-70,1150);g.lineTo(x-130,1150);g.fill();}
  });
}

function nameShapes(){
  const sp=new THREE.ShapePath(),re=/([MLQCZ])([^MLQCZ]*)/g;let m;
  while((m=re.exec(NAME))){
    const n=(m[2].match(/-?\d*\.?\d+/g)||[]).map(Number);for(let i=1;i<n.length;i+=2)n[i]=-n[i];
    if(m[1]==='M')sp.moveTo(...n);else if(m[1]==='L')sp.lineTo(...n);
    else if(m[1]==='Q')sp.quadraticCurveTo(...n);else if(m[1]==='C')sp.bezierCurveTo(...n);
  }
  return sp.toShapes(false);
}

export async function createStore(ctx,uniforms){
  const group=new THREE.Group();group.name='store';
  const material=({tex=null,emit,emitN=[1,1,1],emitD=[1,1,1],ao=0,...o}={})=>new THREE.ShaderMaterial({
    vertexShader:VERT,fragmentShader:FRAG,defines:tex?{USE_TEX:''}:{},
    uniforms:{...uniforms,tex:{value:tex},emitN:{value:new THREE.Vector3(...emitN)},emitD:{value:new THREE.Vector3(...emitD)},ao:{value:ao}},...o});

  const paint=(g,color,emit=0)=>{
    const n=g.attributes.position.count,c=new THREE.Color(color).convertLinearToSRGB(),col=new Float32Array(n*3);
    for(let i=0;i<n;i++)col.set([c.r,c.g,c.b],i*3);
    g.setAttribute('color',new THREE.BufferAttribute(col,3));g.setAttribute('emit',new THREE.BufferAttribute(new Float32Array(n).fill(emit),1));return g;};
  const bins={wall:[],solid:[],bulbs:[]};
  const push=(bin,g,color,emit)=>{if(g.index)g=g.toNonIndexed();bins[bin].push(paint(g,color,emit));};
  // rounded box in picture pixels, front face at depth z
  const box=(x0,y0,x1,y1,z,depth,color,r=3,bin='solid')=>{
    const w=U(x1-x0,z),h=U(y1-y0,z),c=P((x0+x1)/2,(y0+y1)/2,z);
    const g=new RoundedBoxGeometry(w,h,depth,2,Math.max(.004,Math.min(U(r,z),w*.48,h*.48,depth*.48)));
    g.translate(c.x,c.y,z-depth/2);push(bin,g,color);};
  const wall=(x0,y0,x1,y1,color,z=-6.5)=>box(x0,y0,x1,y1,z,.25,color,2,'wall');
  const textured=(x0,y0,x1,y1,z,opt)=>{
    const g=new THREE.PlaneGeometry(U(x1-x0,z),U(y1-y0,z));const c=P((x0+x1)/2,(y0+y1)/2,z);g.translate(c.x,c.y,z);
    paint(g,'#ffffff',opt.emit??0);const m=new THREE.Mesh(g,material(opt));group.add(m);return m;};

  /* ---------- roof: wide thin eave with fine corrugation ---------- */
  const olive='#42533a',dark='#232b27';
  for(let x=-30;x<1110;x+=9) box(x,584,x+5.5,594,-5.05,.5,'#4a544e',3.5);
  box(-40,590,1120,601,-5.1,1.5,'#37423c',3);
  box(-40,593,1120,595,-5.08,.1,'#6d7a70',1);
  box(-40,601,1120,609,-5.5,1.1,'#1c2320',2);

  /* ---------- upper storey ---------- */
  // cladding, leaving the open frame on the left so the sky shows through
  wall(-40,606,22,800,olive);wall(312,606,764,800,olive);wall(1056,606,1120,800,olive);
  wall(22,606,312,620,olive);wall(22,700,312,800,olive);wall(22,673,312,700,'#38452f');wall(764,606,1056,618,olive);wall(764,772,1056,800,olive);
  for(const x of [-6,8,322,760-2,1070,1086,1102]) box(x,609,x+2.5,790,-6.47,.05,'#30402a',1,'wall');
  // open grid frame and the plain dark green board under it
  box(14,613,320,623,-6.3,.35,dark);box(14,696,320,706,-6.3,.35,dark);
  box(14,613,25,776,-6.3,.35,dark);box(309,613,320,776,-6.3,.35,dark);
  for(let i=1;i<5;i++){const x=22+i*290/5;box(x-1.5,618,x+1.5,698,-6.4,.1,'#27302b',1);}
  box(22,635,312,638,-6.38,.1,'#27302b',1);box(22,667,312,673,-6.36,.12,'#27302b',1);box(22,684,312,687,-6.38,.1,'#27302b',1);
  box(22,704,312,774,-6.38,.2,'#2d4a36',4,'wall');
  box(30,712,304,766,-6.35,.05,'#33533d',3,'wall');
  // salmon brick wall
  textured(330,606,750,794,-6.38,{tex:brickTex(),ao:1});
  box(324,608,331,792,-6.3,.25,'#2e3b29');box(749,608,756,792,-6.3,.25,'#2e3b29');
  // right window: 4 x 3, black frame, pale blinds
  textured(768,620,1052,768,-6.45,{tex:blindsTex(),emit:.82,emitN:[.90,.66,.36],emitD:[.80,.80,.78]});
  const frame='#161b19';
  box(760,614,1060,624,-6.25,.3,frame);box(760,766,1060,776,-6.25,.3,frame);
  box(760,614,770,776,-6.25,.3,frame);box(1050,614,1060,776,-6.25,.3,frame);
  for(let i=1;i<4;i++){const x=770+i*70;box(x-3,618,x+3,768,-6.34,.16,frame,1.5);}
  for(let j=1;j<3;j++){const y=620+j*148/3;box(768,y-3,1052,y+3,-6.33,.16,frame,1.5);}
  box(756,776,1064,782,-6.15,.35,'#2a322c',2);

  /* ---------- sign: round logo above raised letters ---------- */
  const logo=await new THREE.TextureLoader().loadAsync('assets/logo_plain.png');logo.anisotropy=8;
  const LH=94,LW=LH*logo.image.width/logo.image.height,LY=661;
  // thickness: darker copies stacked behind the face, plus a soft shadow on the bricks
  const logoAt=(dx,dy,z,emitN,emitD,emit,tint='#ffffff',op)=>{
    const m=textured(540-LW/2+dx,LY-LH/2+dy,540+LW/2+dx,LY+LH/2+dy,z,{tex:logo,emit,emitN,emitD,transparent:true});
    paint(m.geometry,tint,emit);return m;};
  logoAt(4,6,-6.36,[.07,.04,.04],[.30,.16,.12],1);
  for(let i=0;i<3;i++) logoAt(0,1.5-i*.5,-6.27+i*.035,[.16,.18,.16],[.22,.22,.2],1);
  logoAt(0,0,-6.14,[.93,.88,.80],[.98,.94,.89],.92);

  const shapes=nameShapes(),k=392/(NAME_BOX.x1-NAME_BOX.x0),zt=-6.2,base=755,x0=540-196;
  const place=(g,dx,dy,z)=>{const s=U(k,z),o=P(x0+dx-NAME_BOX.x0*k,base+dy,z);g.scale(s,s,1);g.translate(o.x,o.y,z);return g;};
  push('wall',place(new THREE.ShapeGeometry(shapes,8),4,5,-6.36),'#5c2c20');
  const letters=new THREE.ExtrudeGeometry(shapes,{depth:.12,bevelEnabled:true,bevelThickness:.018,bevelSize:.8,bevelSegments:1,curveSegments:8});
  place(letters,0,0,zt);
  {
    const g=letters.index?letters.toNonIndexed():letters;paint(g,'#f4f1e8');
    const n=g.attributes.normal,c=g.attributes.color,e=g.attributes.emit;
    for(let i=0;i<n.count;i++){if(n.getZ(i)>.9)e.setX(i,.85);else{c.setXYZ(i,.52,.50,.47);e.setX(i,.35);}}
    group.add(new THREE.Mesh(g,material({emitN:[.94,.87,.74],emitD:[.97,.95,.91]})));
  }

  /* ---------- awning: long corrugated sheet with a scalloped lower edge ---------- */
  {
    const X0=-42,RIB=22,N=53,S=8,ROWS=7,pos=[],col=[],idx=[];
    const C=new THREE.Color('#a4c2b4').convertLinearToSRGB();
    for(let j=0;j<=ROWS;j++)for(let i=0;i<=N*S;i++){
      const x=X0+i*RIB/S,f=(i%S)/S,bump=Math.sin(Math.PI*f)**.7,v=j/ROWS;
      const y=778+v*55-Math.sin(v*Math.PI)*5-bump*(3-2*v)+(j===ROWS?bump*10:0);
      const z=-6.42+1.27*v+bump*.13,q=P(x,y,z);pos.push(q.x,q.y,q.z);
      const s=(.80+.2*Math.min(1,bump*1.4))*(j===ROWS?1.08:1)*(.93+.07*v);col.push(C.r*s,C.g*s,C.b*s);
    }
    const W=N*S+1;
    for(let j=0;j<ROWS;j++)for(let i=0;i<N*S;i++){const a=j*W+i;idx.push(a,a+W,a+1,a+1,a+W,a+W+1);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setAttribute('emit',new THREE.Float32BufferAttribute(new Float32Array(pos.length/3),1));
    g.setIndex(idx);g.computeVertexNormals();group.add(new THREE.Mesh(g,material({side:THREE.DoubleSide})));
  }
  box(-40,774,1120,781,-6.25,.25,'#6f7b6d',2);

  /* ---------- ground floor ---------- */
  textured(-30,880,1110,1150,-6.55,{tex:interiorTex(),emit:1,emitN:[.90,.82,.72],emitD:[.54,.50,.50],ao:.55});
  wall(-40,800,1120,886,'#25302a',-6.5);
  box(-40,848,1120,884,-6.38,.2,'#86805c',2,'wall');
  box(484,846,650,884,-6.3,.2,'#938b63',3,'wall');
  box(-40,884,1120,894,-6.3,.3,dark);
  // pillars
  for(const [a,b] of [[-40,22],[262,298],[750,776],[1056,1120]]) box(a,886,b,1148,-6.15,.45,'#2f3a33',5);
  // dark frames of the glass fronts
  const jamb=(x,w=7,y0=890)=>box(x-w/2,y0,x+w/2,1146,-6.35,.16,dark,2);
  [448,600,916].forEach(x=>jamb(x));[300,748,778,1054].forEach(x=>jamb(x,9));
  box(296,924,752,931,-6.33,.15,dark,2);box(774,924,1058,931,-6.33,.15,dark,2);
  box(296,1132,752,1146,-6.28,.2,dark,2);box(774,1132,1058,1146,-6.28,.2,dark,2);
  box(592,1012,595,1066,-6.22,.1,'#d9c39a',1.5);box(605,1012,608,1066,-6.22,.1,'#d9c39a',1.5);
  // wooden door on the left
  const wood='#8b5a36',wood2='#a06c42';
  box(22,892,264,908,-6.1,.35,wood2,3);
  for(const [a,b] of [[24,40],[94,108],[178,192],[246,262]]) box(a,904,b,1146,-6.14,.3,wood,3);
  box(38,940,248,950,-6.18,.22,wood,2);
  box(106,950,180,964,-6.19,.22,wood2,2);box(106,1108,180,1146,-6.19,.22,wood2,3);
  box(106,964,117,1108,-6.2,.2,wood2,2);box(169,964,180,1108,-6.2,.2,wood2,2);
  box(40,1108,94,1146,-6.22,.18,wood,3);box(192,1108,246,1146,-6.22,.18,wood,3);
  box(158,1030,165,1062,-6.05,.2,'#e6c27a',3);

  /* ---------- low dark wooden step and deck ---------- */
  box(-40,1144,1120,1154,-5.6,.9,'#6b4a34',3);
  box(-40,1154,1120,1164,-5.75,.5,'#4d2e24',2);
  box(-40,1163,1120,1172,-5.3,.9,'#72503a',3);
  box(-40,1171,1120,1181,-5.4,.6,'#53332a',2);
  for(let x=20;x<1100;x+=118){box(x,1154,x+2,1163,-5.72,.05,'#3a221b',1);box(x+50,1172,x+52,1180,-5.38,.05,'#3a221b',1);}

  /* ---------- two small potted plants ---------- */
  const leaf=new THREE.SphereGeometry(1,10,6);
  for(const [cx,seed] of [[44,11],[1036,12]]){
    const r=rng(seed),z=-5.1,b=1180,c=P(cx,b-24,z);
    const pot=new THREE.CylinderGeometry(U(28,z),U(20,z),U(48,z),18);pot.translate(c.x,c.y,z);push('solid',pot,'#b9765a');
    const lip=new THREE.TorusGeometry(U(28,z),U(4.5,z),6,20);lip.rotateX(Math.PI/2);lip.translate(c.x,c.y+U(23,z),z);push('solid',lip,'#c98a6a');
    for(let i=0;i<17;i++){const a=(i/16-.5)*2.5+(r()-.5)*.3,len=22+r()*32,g=leaf.clone();
      g.scale(U(9,z),U(23,z),U(5,z));g.rotateZ(-a);const q=P(cx+Math.sin(a)*len*.75,b-56-Math.cos(a)*len*.9,z+(r()-.5)*.4);g.translate(q.x,q.y,q.z);
      push('solid',g,['#4d7f55','#649766','#7cab70'][i%3]);}
  }

  /* ---------- New Year garland of small warm bulbs along the awning edge ---------- */
  const halo=[];   // [x,y,z,rx,ry,r,g,b,night,day]
  const bulb=new THREE.SphereGeometry(1,8,6);
  const sag=x=>845+7*Math.sin(Math.PI*((x+30)/120%1));
  const wire=[];for(let x=-30;x<=1110;x+=10)wire.push(P(x,sag(x),-5.02));
  push('solid',new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wire),228,U(1.3,-5),4),'#2c342e');
  for(let i=0,x=-10;x<1100;x+=40,i++){
    const y=sag(x)+6,z=-4.98,g=bulb.clone(),q=P(x,y,z);g.scale(U(4.6,z),U(6,z),U(4.6,z));g.translate(q.x,q.y,q.z);
    push('bulbs',g,'#ffe9a6',1);halo.push([x,y,z+.06,20,20,1,.72,.32,.75,.20]);
  }
  // soft light: behind the sign, under the eave lamps and from the windows
  halo.push([540,662,-6.33,112,82,1,.72,.38,.26,0],[540,742,-6.33,250,46,1,.76,.45,.20,0]);
  halo.push([910,694,-6.1,200,130,1,.62,.25,.17,0],[145,1010,-5.9,170,180,1,.6,.22,.11,.02],[915,1010,-5.9,200,180,1,.6,.22,.11,.02]);

  group.add(new THREE.Mesh(mergeGeometries(bins.wall),material({ao:1})));
  group.add(new THREE.Mesh(mergeGeometries(bins.solid),material()));
  group.add(new THREE.Mesh(mergeGeometries(bins.bulbs),material({emitN:[1.05,1.02,.9],emitD:[.98,.9,.7]})));

  const quads=halo.map(([x,y,z,rx,ry,r,g,b,n,d])=>{
    const q=new THREE.PlaneGeometry(U(rx*2,z),U(ry*2,z)),c=P(x,y,z);q.translate(c.x,c.y,z);
    const rep=(v)=>{const a=[];for(let i=0;i<4;i++)a.push(...v);return new THREE.Float32BufferAttribute(a,v.length);};
    q.setAttribute('color',rep([r,g,b]));q.setAttribute('power',rep([n,d]));return q;});
  const hm=new THREE.Mesh(mergeGeometries(quads),new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms,
    vertexShader:`attribute vec3 color;attribute vec2 power;varying vec3 vC;varying vec2 vUv,vP;varying float py;
      void main(){vC=color;vUv=uv;vP=power;vec4 w=modelMatrix*vec4(position,1.);py=675.-w.y/((30.-w.z)/30.)*100.;gl_Position=projectionMatrix*viewMatrix*vec4(vec3(0.,0.,30.)+(w.xyz-vec3(0.,0.,30.))*1.3,1.); /* pushed back along the view rays: same picture, room for the cup */}`,
    fragmentShader:STORE_GLSL+`varying vec3 vC;varying vec2 vUv,vP;varying float py;
      void main(){vec2 d=vUv*2.-1.;float k=max(0.,1.-dot(d,d));float tw=1.+.06*sin(time*4.+vUv.x*3.+gl_FragCoord.x*.05);
        gl_FragColor=vec4(vC,k*k*mix(vP.x,vP.y,morningAt(py))*tw);}`}));
  hm.renderOrder=-1;group.add(hm);
  group.traverse(o=>{o.frustumCulled=false;});
  return group;
}
