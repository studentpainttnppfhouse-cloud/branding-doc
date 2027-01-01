import * as THREE from 'three';
import {prog,lerp,keys,smooth,clamp,dawn,rng} from './core.js';
import {ss,phys,std,sheet,mesh,lathe,roundPts,lightBlend} from './hero_util.js';
// Thai tea frappe that builds up in a clear cup: fill 4.75-7.60, piped cream 7.65-8.50, chocolate chips 8.60-9.60.
// Units are local to the cup (bottom at y=0). Everything is a pure function of t.
const IH=1.94,R0=.60,R1=.91,Y0=.075,TAU=Math.PI*2;
const rOut=y=>lerp(R0,R1,y/IH),rIn=y=>rOut(y)-.035;
const V=(...a)=>new THREE.Vector3(...a);
const SURGE=[6.33,6.80,7.71];
// fill level 0..1: steady pour plus a quick gulp on each title hit
export const level=t=>{const k=prog(t,4.84,7.60),b=1-(1-k)**1.35;let l=b*.80;
  for(let i=0;i<2;i++){const u=t-SURGE[i];if(u>0)l+=.10*(1-Math.exp(-u*9)*Math.cos(u*13))}return l};
const pipe=t=>{const k=prog(t,7.65,8.48);return k<1?lerp(k,smooth(k),.55):1};

export async function createDrink(parent){
  const ice=new THREE.Group();parent.add(ice);
  const NN=48,R=rng(177),nd=new Uint8Array(NN**3);for(let i=0;i<nd.length;i++)nd[i]=R()*255;
  const n3=new THREE.Data3DTexture(nd,NN,NN,NN);n3.format=THREE.RedFormat;n3.minFilter=n3.magFilter=THREE.LinearFilter;n3.wrapS=n3.wrapT=n3.wrapR=THREE.RepeatWrapping;n3.unpackAlignment=1;n3.needsUpdate=true;
  // ---------------------------------------------------------------- frappe body
  const NA=96,NS=14,NT=18,ROW=NA+1,nv=ROW*(NS+NT+1),fP=new Float32Array(nv*3),fg=new THREE.BufferGeometry(),ix=[];
  for(let j=0;j<NS+NT;j++)for(let i=0;i<NA;i++){const a=j*ROW+i,b=a+ROW;ix.push(a,b,b+1,a,b+1,a+1)}
  fg.setAttribute('position',new THREE.BufferAttribute(fP,3));fg.setIndex(ix);
  const uT={uA:{value:0},n3:{value:n3}};
  const teaShader=s=>{Object.assign(s.uniforms,uT);
    s.vertexShader='varying vec3 vR;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvR=position;');
    s.fragmentShader='precision highp sampler3D;uniform sampler3D n3;uniform float uA;varying vec3 vR;\n'+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      {float a=uA+vR.y*1.5,ca=cos(a),sa=sin(a);vec3 p=vec3(ca*vR.x-sa*vR.z,vR.y,sa*vR.x+ca*vR.z);
      vec3 w=vec3(texture(n3,p*.030).r,texture(n3,p*.030+.37).r,texture(n3,p*.030+.71).r)-.5;
      float n=texture(n3,p*vec3(.024,.046,.024)+w*.050).r*.8+texture(n3,p*.075+w*.07+.2).r*.2;
      float milk=smoothstep(.44,.66,n);
      vec3 base=mix(vec3(.74,.215,.032),vec3(.87,.285,.050),smoothstep(-.05,1.1,vR.y));
      vec3 col=mix(base,vec3(1.,.545,.225),milk*.95);
      float cu=cos(uA),su=sin(uA);vec3 e=vec3(cu*vR.x-su*vR.z,vR.y,su*vR.x+cu*vR.z);
      float g=texture(n3,e*.55+.5).r*.5+texture(n3,e*.93+.1).r*.5;
      col=mix(col,vec3(1.,.70,.40),smoothstep(.50,.84,g)*.24);col*=1.-.10*smoothstep(.52,.80,1.-g);
      diffuseColor.rgb*=col;}`)};
  const teaM=phys({color:'#ffffff',roughness:.62,clearcoat:.15,clearcoatRoughness:.4,envMapIntensity:.6},teaShader);
  const tea=mesh(fg,teaM,ice,true,false);tea.frustumCulled=false;
  const tCos=[],tSin=[];for(let i=0;i<=NA;i++){tCos.push(Math.cos(i/NA*TAU));tSin.push(Math.sin(i/NA*TAU))}
  const seam=(G,row,rows)=>{const N=G.attributes.normal;for(let j=0;j<rows;j++){const a=j*row,b=a+row-1,x=N.getX(a)+N.getX(b),y=N.getY(a)+N.getY(b),z=N.getZ(a)+N.getZ(b),l=Math.hypot(x,y,z)||1;N.setXYZ(a,x/l,y/l,z/l);N.setXYZ(b,x/l,y/l,z/l)}};
  // ---------------------------------------------------------------- pouring stream
  const QA=14,QS=30,qP=new Float32Array((QA+1)*(QS+1)*3),qg=new THREE.BufferGeometry(),qi=[];
  for(let j=0;j<QS;j++)for(let i=0;i<QA;i++){const a=j*(QA+1)+i,b=a+QA+1;qi.push(a,b,b+1,a,b+1,a+1)}
  qg.setAttribute('position',new THREE.BufferAttribute(qP,3));qg.setIndex(qi);
  const sA=new Float32Array((QA+1)*(QS+1)*4);qg.setAttribute('color',new THREE.BufferAttribute(sA,4));
  const stream=mesh(qg,phys({color:'#ffffff',vertexColors:true,roughness:.4,clearcoat:.6,clearcoatRoughness:.2,envMapIntensity:.7}),ice,false,false);stream.renderOrder=4;const up=V(),wq=new THREE.Quaternion();stream.frustumCulled=false;
  const ND=10,drops=new THREE.InstancedMesh(new THREE.SphereGeometry(1,14,10),phys({color:'#f19a4a',roughness:.35,clearcoat:.6,clearcoatRoughness:.2}),ND);drops.frustumCulled=false;ice.add(drops);
  // ---------------------------------------------------------------- clear cup
  const wallM=(back)=>new THREE.ShaderMaterial({...lightBlend,side:back?THREE.BackSide:THREE.FrontSide,uniforms:{D:{value:0},F:{value:-1}},
    vertexShader:'varying vec3 n,v;varying float y;void main(){y=position.y;n=normalMatrix*normal;vec4 q=modelViewMatrix*vec4(position,1.);v=-q.xyz;gl_Position=projectionMatrix*q;}',
    fragmentShader:`varying vec3 n,v;varying float y;uniform float D,F;
    float band(float x,float c,float w){return exp(-pow((x-c)/w,2.));}
    void main(){vec3 N=normalize(n);float f=1.-abs(dot(N,normalize(v))),x=N.x/max(.001,length(N.xz));${back?'x=-x;':''}
      float Y=y/${IH.toFixed(3)};
      vec3 tint=mix(vec3(.40,.58,.82),vec3(.93,.98,1.),D);
      float a=mix(.10,.17,D)*(1.-.97*smoothstep(F+.02,F-.06,y)),e=smoothstep(.45,.95,f);
      a+=e*mix(.30,.34,D)*(1.-.62*smoothstep(F+.02,F-.06,y));vec3 col=tint*a;
      // thin darker refraction line just inside the silhouette keeps the edge readable on bright walls
      float dk=band(f,.80,.07)*mix(.12,.20,D);col=col*(1.-dk)+mix(vec3(.05,.10,.18),vec3(.26,.38,.42),D)*dk;a=a+dk*(1.-a);
      float win=smoothstep(.07,.13,Y)*smoothstep(.92,.86,Y);
      float h=${back?'.16*band(x,.55,.10)+.10*band(x,-.72,.05)':'.66*band(x,-.80,.040)+.30*band(x,-.66,.05)*smoothstep(.25,.8,Y)+.46*band(x,.86,.028)+.10*band(x,.60,.10)'};
      h*=win;
      // moulded ring under the lip, thick foot
      h+=(band(Y,.925,.008)*.40+band(Y,.028,.016)*.42+band(Y,.066,.007)*.22)*(.35+.65*abs(x));
      h*=mix(.85,1.,D);vec3 hc=mix(vec3(.80,.90,1.),vec3(1.,.995,.97),D);
      col=col*(1.-h)+hc*h;a=a+h*(1.-a);gl_FragColor=vec4(col,a);
    }`});
  const cg=lathe(roundPts([[.0,0],[R0,0,.09],[R1,IH]],10),96);
  const wb=wallM(true),wf=wallM(false);
  const back=mesh(cg,wb,ice,false,false);back.renderOrder=3;
  const front=mesh(cg,wf,ice,false,false);front.renderOrder=5;
  const rr=new THREE.TorusGeometry(R1+.012,.040,14,96);rr.rotateX(Math.PI/2);rr.translate(0,IH,0);
  const rim=mesh(rr,phys({color:'#f4fbff',roughness:.12,clearcoat:1,transparent:true,opacity:.80,envMapIntensity:1.1}),ice,false,false);rim.renderOrder=6;
  // official logo, true 4:3 as seen by the camera
  const lt=await new THREE.TextureLoader().loadAsync('assets/logo_plain.png');lt.colorSpace=THREE.SRGBColorSpace;lt.anisotropy=8;
  {const w=1.30,h=w*.75,y0=.98,lg=sheet(24,10,(u,v)=>{const x=(u-.5)*w,y=y0+(v-.5)*h,r=rOut(y)+.02;return[x,y,Math.sqrt(Math.max(.05,r*r-x*x*.8))+.015]});
    const m=mesh(lg,std({map:lt,transparent:true,roughness:.45,envMapIntensity:.6,depthWrite:false}),ice,false,false);m.renderOrder=7}
  // ---------------------------------------------------------------- whipped cream: star-nozzle tube wound into a spiral
  const cream=new THREE.Group();cream.position.y=IH;ice.add(cream);
  const TURN=3.55,TH0=-1.75,pathW=w=>{const th=TH0+TURN*TAU*w,q=.585*Math.pow(1-Math.max(0,w-.27)/.73,.84),yy=.05+.10*w+.79*Math.pow(Math.max(0,w-.17)/.83,1.02)+.27*ss(.78,1,w);return[Math.cos(th)*q+.05*ss(.93,1,w),yy,Math.sin(th)*q,th]};
  const radW=w=>lerp(.315,.185,Math.pow(w,.8))*Math.pow(1-ss(.72,1.0,w),.72);
  const CN=380,LOB=7,CA=LOB*8,C=[];let SL=0;{let p=null;const raw=[];for(let i=0;i<=3000;i++){const w=i/3000,q=pathW(w);if(p)SL+=Math.hypot(q[0]-p[0],q[1]-p[1],q[2]-p[2]);raw.push([SL,w]);p=q}
    let j=0;for(let i=0;i<=CN;i++){const s=i/CN*SL;while(j<3000&&raw[j][0]<s)j++;const w=raw[j][1],e=.0015,a=pathW(Math.max(0,w-e)),b=pathW(Math.min(1,w+e)),c=pathW(w),T=V(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize(),rd=V(Math.cos(c[3]),0,Math.sin(c[3]));rd.addScaledVector(T,-T.dot(rd)).normalize();const u=V().crossVectors(T,rd).normalize();if(u.y<0&&w<.8)u.negate();C.push({p:V(c[0],c[1],c[2]),n:rd,b:u,r:radW(w),s,w})}}
  for(let i=1;i<=CN;i++)if(C[i].b.dot(C[i-1].b)<0)C[i].b.negate();
  const cv=(CA+1)*(CN+1),kP=new Float32Array(cv*3),kg=new THREE.BufferGeometry(),ki=[];
  const flip=V().crossVectors(C[5].n,C[5].b).dot(C[6].p.clone().sub(C[5].p))<0;
  for(let j=0;j<CN;j++)for(let i=0;i<CA;i++){const a=j*(CA+1)+i,b=a+CA+1;flip?ki.push(a,b,b+1,a,b+1,a+1):ki.push(a,b+1,b,a,a+1,b+1)}
  kg.setAttribute('position',new THREE.BufferAttribute(kP,3));kg.setIndex(ki);
  const prof=[];for(let i=0;i<=CA;i++)prof.push(i/CA*TAU);
  const lobe=(a,s)=>.80+.22*Math.pow(Math.abs(Math.cos((a*LOB+s*11)/2)),.85);
  let lastL=-1;const buildCream=l=>{if(l===lastL)return;lastL=l;const E=l*SL;let o=0;
    for(let j=0;j<=CN;j++){const c=C[j],d=E-c.s;let q=c;const gone=d<=0;if(gone)q=C[Math.min(CN,Math.max(0,Math.floor(E/SL*CN)))];
      // round nose at the nozzle, freshly piped cream still swelling to full width
      const k=l>=1?1:gone?0:Math.sqrt(clamp(1-(1-clamp(d/.24))**2))*(.86+.14*ss(.1,.7,d)),r=q.r*k*Math.sqrt(1-(1-clamp(c.s/.24))**2);
      for(let i=0;i<=CA;i++){const a=prof[i],m=r*lobe(a,q.s),x=Math.cos(a)*m,y=Math.sin(a)*m;kP[o++]=q.p.x+q.n.x*x+q.b.x*y;kP[o++]=q.p.y+q.n.y*x+q.b.y*y;kP[o++]=q.p.z+q.n.z*x+q.b.z*y}}
    kg.attributes.position.needsUpdate=true;kg.computeVertexNormals();seam(kg,CA+1,CN+1);kg.attributes.normal.needsUpdate=true};
  buildCream(1);
  const fin=kP.slice(),fn=kg.attributes.normal.array.slice();
  const inside=(x,y,z,s)=>{let m=9;for(let j=0;j<=CN;j+=4){const c=C[j];if(Math.abs(c.s-s)<.5)continue;m=Math.min(m,Math.hypot(x-c.p.x,y-c.p.y,z-c.p.z)-c.r*.93)}return m};
  {const cc=new Float32Array(cv*3),hi=new THREE.Color('#fff6ea'),lo=new THREE.Color('#cf9468'),c=new THREE.Color();
    for(let i=0;i<cv;i++){const j=i/(CA+1)|0,a=prof[i%(CA+1)],q=C[j],x=fin[i*3],y=fin[i*3+1],z=fin[i*3+2],nx=fn[i*3],ny=fn[i*3+1],nz=fn[i*3+2];
      let o=0;for(const e of[.05,.11,.2])o+=clamp(1-inside(x+nx*e,y+ny*e,z+nz*e,q.s)/e)/3;
      const val=1-(lobe(a,q.s)-.80)/.22,k=clamp(.62*o+.38*val*val*(1-ss(.9,1,q.w)));c.copy(hi).lerp(lo,k*.74);cc.set([c.r,c.g,c.b],i*3)}
    kg.setAttribute('color',new THREE.BufferAttribute(cc,3))}
  const cm=mesh(kg,phys({vertexColors:true,roughness:.52,clearcoat:.18,clearcoatRoughness:.4,envMapIntensity:.75},s=>{s.fragmentShader=s.fragmentShader.replace('#include <opaque_fragment>','outgoingLight+=diffuseColor.rgb*vec3(.10,.085,.07);\n#include <opaque_fragment>')}),cream,true,false);cm.frustumCulled=false;
  // ---------------------------------------------------------------- chocolate chips and shavings
  const NC=30,NV=8,chips=[];
  {const r=rng(905),cand=[];for(let i=0;i<9000&&cand.length<900;i++){const k=r()*cv|0,q=C[k/(CA+1)|0],p=V(fin[k*3],fin[k*3+1],fin[k*3+2]),n=V(fn[k*3],fn[k*3+1],fn[k*3+2]);
      if(q.w>.93||n.y<.32||n.z<-.02||p.z<-.35&&n.y<.8)continue;if(inside(p.x+n.x*.07,p.y+n.y*.07,p.z+n.z*.07,q.s)<.045)continue;cand.push({p,n})}
    for(let i=0;i<NC+NV;i++){let best=null,bd=-1;for(let k=0;k<5;k++){const c=cand[r()*cand.length|0];let d=9;for(const h of chips)d=Math.min(d,h.p.distanceTo(c.p));if(d>bd){bd=d;best=c}}
      chips.push({...best,shav:i>=NC})}
    const ord=chips.map((_,i)=>i).sort((a,b)=>rng(a*31+5)()-rng(b*31+5)());
    ord.forEach((id,k)=>{const c=chips[id],N=chips.length,n=c.n.clone().lerp(V(0,1,0),.25).normalize();
      c.t=8.66+.76*Math.pow(k/(N-1),.9)+.02*r();c.size=(c.shav?.95:.90)+.28*r();
      const lay=!c.shav&&r()<.45,q=new THREE.Quaternion().setFromUnitVectors(V(0,1,0),n),sp=new THREE.Quaternion().setFromAxisAngle(V(0,1,0),r()*TAU);
      q.multiply(sp);if(lay)q.multiply(new THREE.Quaternion().setFromAxisAngle(V(1,0,0),1.25));else q.multiply(new THREE.Quaternion().setFromAxisAngle(V(1,0,0),(r()-.5)*.6));
      c.q=q;c.end=c.p.clone().addScaledVector(c.n,c.shav?.006:lay?.022:-.014);
      c.dir=V((r()-.5),0,.2+r()*.4);c.ax=V(r()-.5,r()-.5,r()-.5).normalize();c.sp=7+r()*9;c.h=1.15+.35*r();c.fall=.34+.05*r();c.b=.10+.07*r();c.bt=.20+.05*r()})}
  const chipG=lathe([[0,-.020],[.030,-.020],[.046,-.010],[.052,.006],[.049,.022],[.038,.040],[.024,.056],[.011,.072],[.004,.084],[0,.087]],18);
  const shG=new THREE.BoxGeometry(.17,.020,.052,10,1,1);{const q=shG.attributes.position;for(let i=0;i<q.count;i++){const x=q.getX(i),k=1-Math.abs(x)/.085*.45;q.setXYZ(i,x,q.getY(i)+.022-x*x*3.2,q.getZ(i)*k+x*x*1.5)}shG.computeVertexNormals()}
  const chocM=s=>phys({color:'#3a190c',roughness:.34,clearcoat:.5,clearcoatRoughness:.25,side:s?THREE.DoubleSide:THREE.FrontSide});
  const im=new THREE.InstancedMesh(chipG,chocM(0),NC),iv=new THREE.InstancedMesh(shG,chocM(1),NV);for(const m of[im,iv]){m.frustumCulled=false;m.castShadow=true;cream.add(m)}
  // ---------------------------------------------------------------- landing glints
  const gM=()=>new THREE.ShaderMaterial({...lightBlend,depthTest:false,uniforms:{k:{value:0}},vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec2 u;uniform float k;void main(){vec2 a=abs(u);float r=length(u),s=max(0.,1.-r);float st=exp(-a.x*26.)*pow(max(0.,1.-a.y),2.)+exp(-a.y*26.)*pow(max(0.,1.-a.x),2.);float c=exp(-r*r*60.),h=s*s*s*.38;float al=clamp(st*1.1+c+h,0.,1.)*k;vec3 col=mix(vec3(1.,.72,.20),vec3(1.,.99,.92),clamp(c*1.3+st*.75,0.,1.));gl_FragColor=vec4(col*al,al);}'});
  const glints=[0,4,9,14,19,24,29,34].map((k,i)=>{const c=[...chips].sort((a,b)=>a.t-b.t)[k],m=mesh(new THREE.PlaneGeometry(1,1),gM(),cream,false,false);m.renderOrder=21;m.position.copy(c.end).addScaledVector(c.n,.10);m.position.z+=.2;m.rotation.z=.3*(i%3-1);return{m,t:c.t,s:.50+.14*(i%3)}});
  const M=new THREE.Matrix4(),q=new THREE.Quaternion(),P=V(),Sc=V();
  const put=(m,i,c,t)=>{const t0=c.t-c.fall,u=t-c.t;if(t<=t0||t>=12.5){M.makeScale(0,0,0);m.setMatrixAt(i,M);return}
    let s=c.size;P.copy(c.end);q.copy(c.q);
    const L=c.bt;if(u<0){const k=(t-t0)/c.fall;P.y+=c.h*(1-k*k);P.addScaledVector(c.dir,-.16-.10*(1-k));s*=ss(0,.22,k);q.premultiply(new THREE.Quaternion().setFromAxisAngle(c.ax,c.sp*(u-L)))}
    else if(u<L){const k=u/L;P.y+=c.b*4*k*(1-k)+.03*(1-k);P.addScaledVector(c.dir,-.16*(1-k));q.premultiply(new THREE.Quaternion().setFromAxisAngle(c.ax,c.sp*(u-L)*(1-k*.5)))}
    M.compose(P,q,Sc.setScalar(s));m.setMatrixAt(i,M)};

  return{group:ice,IH,update(t,{slosh=0,jolt=0}={}){
    const D=dawn(t),lv=level(t),full=ss(.1,.9,lv);wb.uniforms.D.value=wf.uniforms.D.value=D;
    // swirl angle: integral of a speed that decays once the cup is full
    const a1=clamp(t,4.8,7.6)-4.8,a2=Math.max(0,t-7.6);uT.uA.value=-(a1*2.0+2.0*.55*(1-Math.exp(-a2/.55))+.05*a2);
    const yL=Y0+lv*(IH*.945-Y0),amp=clamp((yL-Y0)/.22),run=1-ss(7.45,8.0,t),spread=ss(4.82,5.0,t);
    let pulse=0;for(const s of SURGE){const u=t-s;if(u>0)pulse+=Math.exp(-u*6)*Math.sin(Math.min(u*12,Math.PI*6))}
    wf.uniforms.F.value=t>4.825?yL:-1;
    tea.visible=t>4.825;
    const tilt=clamp(slosh,-.28,.28),pourOn=ss(4.80,4.9,t)*(1-ss(7.50,7.62,t));
    const H=(rho,i)=>{const c=tCos[i],s=tSin[i],th=i/NA*TAU,r=rho*rIn(yL);return yL+amp*(.055*(1-rho*rho)+tilt*r*c+jolt*.06*(1-2*rho*rho)+pulse*.085*(1-rho*rho*1.4)
      +run*.030*rho*Math.sin(2*th+8*rho-t*9)*(1.15-rho*.6)+run*.014*rho*rho*Math.sin(5*th-t*7+1)+pourOn*(.085*Math.exp(-rho*rho*45)-.03*Math.exp(-((rho-.28)**2)*90)+.022*Math.sin(rho*17-t*22)*Math.exp(-rho*3)*ss(0,.15,rho)))};
    if(tea.visible){let o=0;for(let j=0;j<=NS+NT;j++)for(let i=0;i<=NA;i++){let r,y;
        if(j<=NS){const e=Math.min(IH-.03,H(1,i)),k=j/NS;y=Y0+(Math.max(e,Y0+.004)-Y0)*k;r=rIn(y)*(1-.07*(1-ss(0,.10,y-Y0)))}
        else{const rho=1-(j-NS)/NT;y=Math.max(H(rho,i),Y0+.004);y=Math.min(y,IH+.05);r=rIn(Math.min(IH,Math.max(Y0,H(1,i))))*rho}
        r*=spread;fP[o++]=r*tCos[i];fP[o++]=y;fP[o++]=r*tSin[i]}
      fg.attributes.position.needsUpdate=true;fg.computeVertexNormals();seam(fg,ROW,NS+NT+1);fg.attributes.normal.needsUpdate=true}
    // stream: head falls in, tail falls out, always ends inside the surface
    const top=IH+.80,hd=prog(t,4.66,4.83),tl=prog(t,7.40,7.62),y1=lerp(top,Y0,hd*hd),y2=lerp(top,yL-.1,tl*tl),yb=Math.max(y1,yL-.03*spread),hh=y2-yb;
    stream.visible=hd>0&&hh>.01;
    if(stream.visible){ice.updateWorldMatrix(true,false);ice.getWorldQuaternion(wq);up.set(0,1,0).applyQuaternion(wq.invert());let o=0;for(let j=0;j<=QS;j++){const k=.5-.5*Math.cos(j/QS*Math.PI),y=yb+hh*k,dT=y2-y,dB=y1>yL?y-yb:9;
        const mk=.5+.5*Math.sin(y*5+t*19),r=(.066+.011*Math.sin(y*6.5+t*21)+.005*Math.sin(y*15+t*34)+.024*Math.exp(-(((dT-.085)/.10)**2)))*Math.sqrt(1-(1-clamp(dT/.085))**2)*Math.sqrt(clamp(dB/.10))*(1+.9*Math.exp(-(y-yL)*16)*(y1>yL?0:1)),cx=(y-yL)*up.x/up.y+.026*Math.sin(y*4.2+t*13)*ss(0,.5,y-yL)+.008*Math.sin(y*9+t*19),cz=(y-yL)*up.z/up.y;
        for(let i=0;i<=QA;i++){const a=i/QA*TAU;qP[o++]=cx+Math.cos(a)*r;qP[o++]=y;const w4=(j*(QA+1)+i)*4;qP[o++]=cz+Math.sin(a)*r;sA[w4]=.90;sA[w4+1]=.31+.08*mk;sA[w4+2]=.060+.05*mk;sA[w4+3]=1}}
      qg.attributes.color.needsUpdate=true;      qg.attributes.position.needsUpdate=true;qg.computeVertexNormals();seam(qg,QA+1,QS+1);qg.attributes.normal.needsUpdate=true}
    // splash: little drops hop out of the landing point and fall back in
    drops.visible=t>4.83&&t<8.0;
    if(drops.visible){for(let i=0;i<ND;i++){const per=.36+.10*rng(i+3)(),ph=(t-4.84)/per+(i<6?0:-.5)-rng(i+50)()*.45,n=Math.floor(ph),k=ph-n,born=4.84+(n+(i<6?0:.5)+rng(i+50)()*.45)*per,r=rng(i*977+n*131+9);
        const a=r()*TAU,d=.14+.24*r(),hgt=.13+.17*r()+(born<5?.10:0),sz=(.014+.026*r()**2)*Math.sqrt(Math.max(0,1-(2*k-1)**6));
        M.makeScale(0,0,0);if(ph>=0&&born<7.5){P.set(Math.cos(a)*(.07+d*k),yL+.03+hgt*4*k*(1-k),Math.sin(a)*(.07+d*k));const vy=hgt*4*(1-2*k),vr=d,l=Math.hypot(vy,vr);M.compose(P,q.setFromUnitVectors(V(0,1,0),V(Math.cos(a)*vr/l,vy/l,Math.sin(a)*vr/l)),Sc.set(sz,sz*(1+1.1*Math.min(1,l)),sz))}drops.setMatrixAt(i,M)}
      drops.instanceMatrix.needsUpdate=true}
    // cream
    const pl=pipe(t);cream.visible=t>7.65;
    if(cream.visible){buildCream(pl);const u=t-8.42,w=u>0?Math.exp(-u*6.5)*Math.sin(u*21):0,tap=ss(8.6,8.9,t)*(1-ss(9.4,9.7,t))*.006*Math.sin(t*34);
      const sy=1+.11*w+tap+jolt*.03;cream.scale.set(1-.045*w,sy,1-.045*w);cream.rotation.z=.05*w+tilt*.10;
      const on=t>8.2;im.visible=iv.visible=on;if(on){for(let i=0;i<NC;i++)put(im,i,chips[i],t);for(let i=0;i<NV;i++)put(iv,i,chips[NC+i],t);im.instanceMatrix.needsUpdate=iv.instanceMatrix.needsUpdate=true}
      for(const g of glints){const k=(t-g.t)/.42;g.m.visible=k>0&&k<1;if(g.m.visible){const e=Math.sin(Math.pow(k,.6)*Math.PI);g.m.material.uniforms.k.value=e;g.m.scale.setScalar(g.s*(.4+.6*e))}}}
  }};
}
