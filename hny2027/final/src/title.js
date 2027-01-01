import * as THREE from 'three';
import {atDepth,prog,lerp,px,FPS} from './core.js';
import {phys,surfaceNets} from './hero_util.js';
const F=n=>n/24;
const T={Happy:[[138,0],[150,1.0],[152,1.25],[158,0.95],[163,1.03],[168,0.99],[174,1]],New:[[154,0],[161,1.14],[167,0.96],[174,1]],Year:[[156,0],[164,1.14],[169,0.96],[174,1]],'20':[[176,0],[185,1.13],[189,0.96],[193,1]],'27':[[178,0],[185,1.13],[189,0.96],[193,1]],float:{amp:9,period:4,start:F(193),calm:11.2,still:11.8}};
// scale key curve identical to the approved wireframe
function keyScale(k,f){if(f<=k[0][0])return 0;for(let i=1;i<k.length;i++)if(f<=k[i][0]){const[f0,s0]=k[i-1],[f1,s1]=k[i];let q=(f-f0)/(f1-f0);q=i===1?q**1.6:(1-Math.cos(q*Math.PI))/2;return lerp(s0,s1,q)}return k[k.length-1][1]}
const R=150; // raster px per em
// Inflate a glyph like a foil balloon: solve a membrane (Poisson) under constant pressure, height = k*sqrt(u)
function balloon(ch,fat,puff){
  const S=3,pad=24,c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true});
  const set=()=>{g.font=`700 ${R*S}px FredokaT`;g.textBaseline='alphabetic';g.lineJoin='round';g.lineCap='round'};set();
  const m=g.measureText(ch),l=Math.ceil(m.actualBoundingBoxLeft/S),r=Math.ceil(m.actualBoundingBoxRight/S),a=Math.ceil(m.actualBoundingBoxAscent/S),d=Math.ceil(m.actualBoundingBoxDescent/S);
  const w=l+r+2*pad,h=a+d+2*pad;c.width=w*S;c.height=h*S;set();g.fillStyle=g.strokeStyle='#fff';g.lineWidth=fat*R*S*2;g.fillText(ch,(l+pad)*S,(a+pad)*S);if(fat<0){g.globalCompositeOperation='destination-out';g.lineWidth*=-1}g.strokeText(ch,(l+pad)*S,(a+pad)*S);g.globalCompositeOperation='source-over';
  const D=g.getImageData(0,0,w*S,h*S).data,cov=new Float32Array(w*h);
  for(let y=0;y<h*S;y++)for(let x=0;x<w*S;x++)cov[(y/S|0)*w+(x/S|0)]+=D[(y*w*S+x)*4+3]/255/S/S;
  const u=new Float32Array(w*h),om=1.88;
  for(let it=0;it<420;it++)for(let y=1;y<h-1;y++)for(let x=1+((y+it)&1);x<w-1;x+=1){const i=y*w+x,k=(1-cov[i])*3;u[i]+=om*((u[i-1]+u[i+1]+u[i-w]+u[i+w]+cov[i])/(4+k)-u[i])}
  // a light blur removes raster noise from the normals
  for(let p=0;p<2;p++){const v=u.slice();for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;u[i]=v[i]*.5+(v[i-1]+v[i+1]+v[i-w]+v[i+w])*.125}}
  let mx=0;for(const v of u)mx=Math.max(mx,v);
  const iso=1.6,smp=(x,y)=>{x=Math.min(w-2,Math.max(0,x));y=Math.min(h-2,Math.max(0,y));const i=x|0,j=y|0,a=x-i,b=y-j,o=j*w+i;return(u[o]*(1-a)+u[o+1]*a)*(1-b)+(u[o+w]*(1-a)+u[o+w+1]*a)*b};
  const e=1/R; // work in em units; balloon profile a little flatter than a circle on wide areas
  const H=v=>puff*R*Math.pow(v/(R*R),.5)*(1/(1+.25*Math.sqrt(v)/20));
  const f=(X,Y,Z)=>{const v=smp(X*R+l+pad,a+pad-Y*R)-iso;if(v<=0)return Math.min(.2,.004-v*.012)+Math.abs(Z)*.3;const hh=H(v)/R;return(Z*Z-hh*hh)/(2*Math.max(hh,.03)+Math.abs(Z))};
  const zz=H(mx)/R+.03;
  const G=surfaceNets(f,[-(l+pad-6)/R,-(d+pad-6)/R,-zz],[(r+pad-6)/R,(a+pad-6)/R,zz],.0135,3);
  // 2D occlusion between strokes: use distance to neighbours later in the shader via normal.z only
  return{G,adv:m.width/S/R,asc:m.actualBoundingBoxAscent/S/R+fat,desc:m.actualBoundingBoxDescent/S/R+fat};
}
export async function create({scene,fonts}){
  const ff=new FontFace('FredokaT',`url(${fonts.title})`,{weight:'300 700'});document.fonts.add(await ff.load());
  const Z=3,root=new THREE.Group();/* block scaled from its top: y 241 -> 230 */const K0=.83;root.position.set(0,((675-230)-K0*(675-241))/100*atDepth(Z),Z);root.scale.setScalar(atDepth(Z)*K0);scene.add(root);
  const mat=(c,edge)=>phys({color:c,roughness:.3,clearcoat:1,clearcoatRoughness:.07,envMapIntensity:1.15},s=>{s.uniforms.uEdge={value:new THREE.Color(edge)};s.fragmentShader='uniform vec3 uEdge;\n'+s.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n{float f=pow(1.-clamp(normalize(vNormal).z,0.,1.),1.7);diffuseColor.rgb=mix(diffuseColor.rgb,uEdge,smoothstep(.04,.55,f)*.95);}').replace('#include <opaque_fragment>','outgoingLight*=mix(1.,.34,smoothstep(.40,.9,1.-clamp(normalize(vNormal).z,0.,1.)));{vec3 nn=normalize(vNormal);float q=dot(nn,normalize(vec3(-.42,.62,.66)));outgoingLight+=vec3(1.,.97,.92)*(.55*smoothstep(.955,.985,q)+.10*smoothstep(.6,1.,q));}\n#include <opaque_fragment>')});
  const G=mat('#0f8a42','#013a1b'),Rd=mat('#df2019','#6e040c'),Au=mat('#ff9600','#a33c00');
  const cache={},B=(c,p)=>cache[c]??=balloon(c,({e:-.013,a:-.004,p:.002})[c]??(p?.02:.012),1.35);
  const groups=[];
  const line=(words,ks,width,top,bottom,arc,rot,m,space,track)=>{
    const ls=words.map(w=>[...w].map(c=>({c,b:B(c,ks[0]==='20')}))),tot=ls.flat().reduce((a,l)=>a+l.b.adv+track,0)+space*(words.length-1),k=width/tot;
    const asc=Math.max(...ls.flat().map(l=>l.b.asc))*k,desc=Math.max(...ls.flat().map(l=>l.b.desc))*k,st=(bottom-top)/(asc+desc),base=top+asc*st;let x=540-width/2,n=0;
    words.forEach((w,wi)=>{const gr=new THREE.Group(),x0=x,items=[];
      ls[wi].forEach(l=>{const wd=(l.b.adv+track)*k,cx=x+wd/2,u=(cx-540)/(width/2),me=new THREE.Mesh(l.b.G,m);
        const h=new THREE.Group();h.add(me);me.position.x=-l.b.adv*k/200;me.scale.set(k/100,k*st/100,k/100);me.castShadow=me.receiveShadow=false;gr.add(h);
        items.push({h,x:cx,y:base+arc*(u*u-.4)+(n%2?3:-3),r:-rot*u+(n%2?1.6:-1.6),n:n++});x+=wd});
      x+=space*k;const cx=(x0+x-space*k)/2,cy=(top+bottom)/2,ay=ks[0]==='Happy'?top:cy,o=px(cx,ay);gr.position.copy(o);
      items.forEach(i=>{i.p=px(i.x,i.y).sub(o)});root.add(gr);groups.push({key:ks[wi],gr,items,o,z:ks[0]==='Happy'?.0:ks[0]==='20'?.5:.25});});
  };
  line(['Happy'],['Happy'],486,241,402,14,6,G,0,.02);
  line(['New','Year'],['New','Year'],636,384,519,8,3,Rd,.24,.02);
  line(['20','27'],['20','27'],436,519,664,5,2.5,Au,0,.02);
  return{update(t){const fl=T.float,amp=fl.amp*prog(t,fl.start,fl.start+.5)*(1-prog(t,fl.calm,fl.still)),dy=amp*Math.sin((t-fl.start)/fl.period*Math.PI*2);
    for(const g of groups){const K=T[g.key],s=keyScale(K,t*FPS+1e-6);g.gr.visible=s>.002;if(!g.gr.visible)continue;
      g.gr.scale.setScalar(s);g.gr.position.set(g.o.x,g.o.y-dy/100,g.z);
      const t0=F(K[0][0]),te=F(K[K.length-1][0]),calm=1-prog(t,fl.calm,fl.still),jig=5*(1-prog(t,t0+.4,te+.6))+2*calm,q=(1-prog(t,te-.1,te+.7));
      for(const l of g.items){const wy=Math.sin(t*(4+3*q)+l.n*1.7)*jig*.7,wr=Math.sin(t*(3+2*q)+l.n*2.3)*jig*.35;
        l.h.position.set(l.p.x,l.p.y-wy/100,Math.sin(l.n*2.1)*.02);l.h.rotation.set(.03*Math.sin(t*2+l.n)*calm,.10*Math.sin(t*1.6+l.n*1.3)*calm+.5*Math.sin(t*10+l.n)*(1-prog(t,t0,t0+.7)),(l.r+wr)*Math.PI/180)}
    }}};
}
