// Coffee beans, leaves, gold stars, paper strips and curls, steam, small fireworks. Seeded, pure function of t.
import * as THREE from 'three';
import {atDepth,lerp,prog,smooth,outCubic,outBack,rng} from './core.js';

const P=(v,x,y,z)=>v.set((x-540)/100*atDepth(z),(675-y)/100*atDepth(z),z);
const U=(s,z)=>s/100*atDepth(z);
const MOUTH=[540,735];

function beanGeo(){
  const g=new THREE.SphereGeometry(1,24,18),p=g.attributes.position,col=[];
  for(let i=0;i<p.count;i++){
    let x=p.getX(i)*.72,y=p.getY(i),z=p.getZ(i)*.5;
    // centre crease on both faces, so it reads whichever way it tumbles
    const c=Math.exp(-(((x-.11*Math.sin(y*3.2))/.11)**2))*Math.max(0,1-y**6);
    z*=1-.55*c;p.setXYZ(i,x,y,z);
    const k=1-.72*c;col.push(k,k*.95,k*.9);
  }
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.computeVertexNormals();return g;
}
function ribbon(n,fn){   // strip of quads from fn(k) -> [left,right,shade]
  const pos=[],col=[],idx=[];
  for(let j=0;j<=n;j++){const [a,b,s=1]=fn(j/n);pos.push(...a,...b);col.push(s,s,s,s,s,s);}
  for(let j=0;j<n;j++){const o=j*2;idx.push(o,o+1,o+2,o+1,o+3,o+2);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
function leafGeo(){
  const pos=[],col=[],idx=[],N=14,xs=[-1,-.5,0,.5,1];
  for(let j=0;j<=N;j++){const u=j/N*2-1,w=.56*Math.max(0,1-u*u)**.8;
    for(const s of xs){pos.push(s*w+.08*u*u,u,.22*u*u+Math.abs(s)*w*.45);const c=s===0?1.35:(Math.abs(s)===1?.9:1);col.push(c,c,c);}}
  for(let j=0;j<N;j++)for(let i=0;i<4;i++){const a=j*5+i;idx.push(a,a+1,a+5,a+1,a+6,a+5);}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));g.setIndex(idx);g.computeVertexNormals();return g;
}
function starGeo(){
  const s=new THREE.Shape();
  for(let i=0;i<10;i++){const a=i*Math.PI/5+Math.PI/2,r=i%2?.47:1;s[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r);}
  const g=new THREE.ExtrudeGeometry(s,{depth:.18,bevelEnabled:true,bevelThickness:.16,bevelSize:.1,bevelSegments:2});
  g.translate(0,0,-.09);return g;
}
const stripGeo=()=>ribbon(12,k=>{const y=k*2-1,a=k*3.4,w=.24;return[[-w*Math.cos(a),y,-w*Math.sin(a)+.15*Math.sin(k*5)],[w*Math.cos(a),y,w*Math.sin(a)+.15*Math.sin(k*5)],.82+.3*Math.abs(Math.cos(a))];});
const curlGeo=()=>ribbon(48,k=>{const a=k*Math.PI*5,y=k*2-1,r=.34,x=Math.cos(a)*r,z=Math.sin(a)*r;return[[x,y-.11,z],[x,y+.11,z],.8+.25*Math.sin(a)];});

function puffTexture(){
  const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),r=rng(5);
  for(let i=0;i<9;i++){const x=64+(r()-.5)*42,y=64+(r()-.5)*42,R=24+r()*18,gr=g.createRadialGradient(x,y,0,x,y,R);
    gr.addColorStop(0,'rgba(255,255,255,.6)');gr.addColorStop(.6,'rgba(255,255,255,.28)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,128,128);}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}

export async function create(ctx){
  const root=new THREE.Group();root.name='particles';ctx.scene.add(root);
  const R=rng(2027);
  const KINDS={
    bean:{geo:beanGeo(),cols:['#9a603c','#855033','#ad7348'],size:[30,42],o:{roughness:.45,vertexColors:true},em:.2},
    leaf:{geo:leafGeo(),cols:['#4f9e62','#6fb56c','#37875a'],size:[34,48],o:{roughness:.6,vertexColors:true,side:THREE.DoubleSide},em:.22},
    star:{geo:starGeo(),cols:['#ffc23c','#ffd45e','#f7a92c'],size:[24,38],o:{roughness:.32,metalness:.25},em:.32},
    strip:{geo:stripGeo(),cols:['#e8645a','#5fb7a4','#f6a96b','#fff0d4'],size:[40,56],o:{roughness:.6,vertexColors:true,side:THREE.DoubleSide},em:.28},
    curl:{geo:curlGeo(),cols:['#e8645a','#ffc23c','#54a86f'],size:[38,52],o:{roughness:.5,vertexColors:true,side:THREE.DoubleSide},em:.28},
  };
  const names=['bean','bean','bean','leaf','leaf','star','star','strip','curl'];
  const list=[];
  const add=(p)=>{const K=KINDS[p.kind];
    p.size=lerp(K.size[0],K.size[1],R())*p.scale;p.col=K.cols[Math.floor(R()*K.cols.length)];
    p.rot=[R()*6.28,R()*6.28,R()*6.28];p.spin=[(R()-.5)*4,(R()-.5)*5,(R()-.5)*3];
    p.ph=R()*6.28;p.sway=10+R()*22;p.die=10.75+R()*.35;list.push(p);};

  // burst from the cup mouth
  for(let i=0;i<90;i++){
    const t0=2.0+(i<66?R()*.22:.25+R()*.65);
    const side=R()<.52;                                 // side pieces may come forward, centre pieces stay behind
    const dir=i%2?1:-1;
    const ax=side?540+dir*(345+R()*175):540+(R()-.5)*560;
    const ay=(side?190:150)+R()*(side?720:520);
    const z=side?(R()<.22?2+R()*2:-1.6+R()*2.2):-5.2+R()*.6;   // behind the elephant while it sits in the cup
    add({kind:names[i%names.length],t0,from:MOUTH,ax,ay,v:165+R()*235,z,burst:true,scale:z>1.5?1.15:(side?1:.9),side});
  }
  // gentle fall from above: evenly spread over time and across the width
  for(let i=0;i<66;i++){
    const side=i%5!==0,dir=i%2?1:-1;
    const x=side?540+dir*(365+R()*160):540+(R()-.5)*620;
    const t0=3.3+(i/66)*5.9+R()*.25;
    const z=side?(R()<.2?2+R()*2:-1.5+R()*2):-2.75+R()*.5;
    add({kind:names[(i*4+1)%names.length],t0,from:[x,-70],ax:x,ay:-70,v:150+R()*150,z,burst:false,scale:side?(z>1.5?1.2:1):.78,side});
  }

  const meshes={};
  for(const [n,K] of Object.entries(KINDS)){
    const mine=list.filter(p=>p.kind===n);
    const m=new THREE.InstancedMesh(K.geo,new THREE.MeshStandardMaterial({color:'#ffffff',...K.o}),mine.length);
    // self-lit tint that follows the instance colour, so pieces stay bright at night
    m.material.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*${K.em.toFixed(2)};`);};
    m.material.customProgramCacheKey=()=>'p'+K.em;
    mine.forEach((p,i)=>m.setColorAt(i,new THREE.Color(p.col)));
    m.frustumCulled=false;meshes[n]={m,mine};root.add(m);
  }

  /* ---------- steam ---------- */
  const puffTex=puffTexture(),puffs=[];
  const puff=(o)=>{const s=new THREE.Sprite(new THREE.SpriteMaterial({map:puffTex,transparent:true,depthWrite:false,opacity:0}));
    s.visible=false;s.renderOrder=o.order||0;root.add(s);puffs.push({s,...o});};
  // leaking from the lid while the cup waits (from the sip spout)
  const leaks=[[545,470,10,-1.7]];
  for(let t0=.6,i=0;t0<1.9;t0+=.05,i++){
    const [x,y,dx,z]=leaks[i%leaks.length];
    puff({t0,life:.9,x,y:y+135*smooth(prog(t0,1.68,1.9)),dx:dx+(R()-.5)*60,dy:-(130+R()*70),r0:22,r1:80+R()*30,z,a:.4,tall:1.9,tint:'#f4ecdf',hop:true,ph:R()*6.28});
  }
  // big burst of steam when the lid goes
  for(let i=0;i<40;i++){
    const a=-Math.PI/2+(R()-.5)*2.2,d=90+R()*250;
    puff({t0:2.0+R()*.22,life:.5+R()*.35,x:540+(R()-.5)*230,y:690,dx:Math.cos(a)*d,dy:Math.sin(a)*d,r0:34,r1:66+R()*70,z:.2+R()*.5,a:.42,order:8,tint:'#fff0d2',ease:true,ph:R()*6.28});
  }

  /* ---------- small fireworks, high left and right ---------- */
  const shape=new THREE.Shape();shape.moveTo(0,1);shape.lineTo(.17,.1);shape.lineTo(0,-1);shape.lineTo(-.17,.1);
  const rayGeo=new THREE.ShapeGeometry(shape);
  const shows=[[125,290,6.02,'#ff7a59','#ffb938',84],[955,235,6.36,'#1f9e77','#7fcf8a',74],[962,500,6.74,'#f2a11f','#ffd45e',66],[112,505,7.0,'#e0523f','#ff9d7a',60],[150,140,7.25,'#f2a11f','#ffcf4a',58],[940,140,7.45,'#ff7a59','#ffb938',54]];
  const NR=28;
  const fw=new THREE.InstancedMesh(rayGeo,new THREE.MeshBasicMaterial({color:'#ffffff',side:THREE.DoubleSide}),shows.length*NR);
  fw.frustumCulled=false;root.add(fw);
  shows.forEach((s,j)=>{for(let i=0;i<NR;i++)fw.setColorAt(j*NR+i,new THREE.Color(i%2?s[4]:s[3]));});

  const dummy=new THREE.Object3D();
  const place=(p,t)=>{
    const tau=t-p.t0;if(tau<=0)return false;
    let x,y,pop=1;
    if(p.burst){
      const k=1-Math.exp(-tau*3.4),fall=p.v*(tau-(1-Math.exp(-tau*1.6))/1.6);
      x=lerp(p.from[0],p.ax,k)+Math.sin(tau*2.1+p.ph)*p.sway*k;
      y=lerp(p.from[1],p.ay,k)+fall*1.15+150*Math.max(0,tau-1.9)**2;   // clears away with the sunrise
      pop=outCubic(prog(tau,0,.22));
    }else{
      x=p.ax+Math.sin(tau*1.7+p.ph)*p.sway*1.4;y=p.from[1]+p.v*tau;
    }
    const s=pop*(1-smooth(prog(t,p.die,p.die+.38)));   // leaves by shrinking, never by fading
    if(s<=.01||y>1420)return false;
    P(dummy.position,x,y,p.z);
    dummy.rotation.set(p.rot[0]+p.spin[0]*tau,p.rot[1]+p.spin[1]*tau,p.rot[2]+p.spin[2]*tau*.6);
    // stars mostly face the camera so they read as stars
    if(p.kind==='star')dummy.rotation.set(.5*Math.sin(p.ph+tau*3),.7*Math.sin(p.ph*2+tau*2.4),p.rot[2]+p.spin[2]*tau*.6);
    dummy.scale.setScalar(U(p.size*s/2,p.z));dummy.updateMatrix();return true;
  };
  const zero=new THREE.Matrix4().makeScale(0,0,0);

  return {update(t){
    for(const {m,mine} of Object.values(meshes)){
      mine.forEach((p,i)=>m.setMatrixAt(i,place(p,t)?dummy.matrix:zero));
      m.instanceMatrix.needsUpdate=true;
    }
    for(const p of puffs){
      const k=(t-p.t0)/p.life;
      p.s.visible=k>0&&k<1;if(!p.s.visible)continue;
      const e=p.ease?outCubic(k):k;
      const hop=p.hop&&p.t0>1.12&&p.t0<1.4?-75*Math.sin(Math.PI*prog(p.t0,1.12,1.4)):0;
      P(p.s.position,p.x+p.dx*e+Math.sin(k*5+p.ph)*10,p.y+p.dy*e+hop,p.z);
      const d=U(2*lerp(p.r0,p.r1,e),p.z),tall=p.tall||1;p.s.scale.set(d/Math.sqrt(tall),d*Math.sqrt(tall),1);
      p.s.material.rotation=p.tall?.35*Math.sin(k*4+p.ph):p.ph+k*1.2;p.s.material.color.set(p.tint);
      p.s.material.opacity=p.a*Math.min(1,k*5)*(1-k)**1.2*(p.hop?1.6:1.4);
    }
    shows.forEach(([cx,cy,t0,,,rad],j)=>{
      const k=(t-t0)/.75;
      for(let i=0;i<NR;i++){
        const n=j*NR+i;
        if(k<=0||k>=1){fw.setMatrixAt(n,zero);continue;}
        const inner=i>=18,m=inner?10:18,a=(inner?i-18:i)/m*6.283+j+(inner?.3:0);
        const rr=rad*(inner?.55:1)*outCubic(k);
        const grow=Math.max(0,outBack(Math.min(1,k*3)))*(1-smooth(prog(k,.45,1)));
        P(dummy.position,cx+Math.cos(a)*rr,cy+Math.sin(a)*rr+30*k*k,-2.4);
        dummy.rotation.set(0,0,-a-Math.PI/2);
        const w=U((inner?9:14)*grow,-2.4);dummy.scale.set(w*1.7,w*(1.2+.5*(1-k)),w);
        dummy.updateMatrix();fw.setMatrixAt(n,dummy.matrix);
      }
    });
    fw.instanceMatrix.needsUpdate=true;
  }};
}
