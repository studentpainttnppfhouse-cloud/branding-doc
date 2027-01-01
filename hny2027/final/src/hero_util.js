import * as THREE from 'three';
// ---- small math
export const ss=(a,b,x)=>{const k=Math.min(1,Math.max(0,(x-a)/(b-a)));return k*k*(3-2*k)};
export const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25};
export const smax=(a,b,k)=>-smin(-a,-b,k);
export const ell=(x,y,z,cx,cy,cz,rx,ry,rz)=>{x-=cx;y-=cy;z-=cz;const a=x/rx,b=y/ry,c=z/rz,k0=Math.sqrt(a*a+b*b+c*c),d=a/rx,e=b/ry,f=c/rz,k1=Math.sqrt(d*d+e*e+f*f);return k1<1e-6?-Math.min(rx,ry,rz):k0*(k0-1)/k1};
export const sph=(x,y,z,cx,cy,cz,r)=>Math.hypot(x-cx,y-cy,z-cz)-r;
export const cone=(x,y,z,a,b,ra,rb)=>{const bx=b[0]-a[0],by=b[1]-a[1],bz=b[2]-a[2],px=x-a[0],py=y-a[1],pz=z-a[2],h=Math.min(1,Math.max(0,(px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz)));return Math.hypot(px-bx*h,py-by*h,pz-bz*h)-(ra+(rb-ra)*h)};
// ---- surface nets over an (approximate) SDF: vertices are projected on the surface, normals come from the gradient
export function surfaceNets(f,min,max,h,lip=1.6){
  const n=[0,1,2].map(i=>Math.ceil((max[i]-min[i])/h)+1),[nx,ny,nz]=n,nxy=nx*ny,F=new Float32Array(nx*ny*nz),B=8;
  for(let K=0;K<nz;K+=B)for(let J=0;J<ny;J+=B)for(let I=0;I<nx;I+=B){
    const c=f(min[0]+(I+B/2-.5)*h,min[1]+(J+B/2-.5)*h,min[2]+(K+B/2-.5)*h),skip=Math.abs(c)>B*h*.87*lip;
    for(let k=K;k<Math.min(nz,K+B);k++)for(let j=J;j<Math.min(ny,J+B);j++)for(let i=I;i<Math.min(nx,I+B);i++)
      F[i+j*nx+k*nxy]=skip?c:f(min[0]+i*h,min[1]+j*h,min[2]+k*h);
  }
  const id=new Int32Array(F.length).fill(-1),P=[],O=[0,1,nx,nx+1,nxy,nxy+1,nxy+nx,nxy+nx+1],E=[[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]];
  for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){
    const b=i+j*nx+k*nxy;let m=0;for(let q=0;q<8;q++)if(F[b+O[q]]<0)m|=1<<q;if(m===0||m===255)continue;
    let x=0,y=0,z=0,c=0;for(const[u,v]of E){if((m>>u&1)===(m>>v&1))continue;const a=F[b+O[u]],t=a/(a-F[b+O[v]]);x+=(u&1)+((v&1)-(u&1))*t;y+=(u>>1&1)+((v>>1&1)-(u>>1&1))*t;z+=(u>>2)+((v>>2)-(u>>2))*t;c++}
    id[b]=P.length/3;P.push(min[0]+(i+x/c)*h,min[1]+(j+y/c)*h,min[2]+(k+z/c)*h);
  }
  const idx=[],quad=(a,b,c,d,s)=>{if(a<0||b<0||c<0||d<0)return;s?idx.push(a,b,c,a,c,d):idx.push(a,c,b,a,d,c)};
  for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const b=i+j*nx+k*nxy,s=F[b]<0;
    if(s!==F[b+1]<0)quad(id[b-nx-nxy],id[b-nxy],id[b],id[b-nx],s);
    if(s!==F[b+nx]<0)quad(id[b-1-nxy],id[b-1],id[b],id[b-nxy],s);
    if(s!==F[b+nxy]<0)quad(id[b-1-nx],id[b-nx],id[b],id[b-1],s);}
  const N=new Float32Array(P.length),e=h*.6,g=(x,y,z)=>{const a=f(x+e,y,z)-f(x-e,y,z),b=f(x,y+e,z)-f(x,y-e,z),c=f(x,y,z+e)-f(x,y,z-e);return[a,b,c,Math.hypot(a,b,c)||1]};
  for(let i=0;i<P.length;i+=3){for(let r=0;r<2;r++){const d=f(P[i],P[i+1],P[i+2]),q=g(P[i],P[i+1],P[i+2]),L=q[3]/(2*e),s=Math.max(-h,Math.min(h,d/Math.max(L,.3)))/q[3];P[i]-=q[0]*s;P[i+1]-=q[1]*s;P[i+2]-=q[2]*s}
    const q=g(P[i],P[i+1],P[i+2]);N[i]=q[0]/q[3];N[i+1]=q[1]/q[3];N[i+2]=q[2]/q[3]}
  const G=new THREE.BufferGeometry();G.setAttribute('position',new THREE.BufferAttribute(new Float32Array(P),3));G.setAttribute('normal',new THREE.BufferAttribute(N,3));G.setIndex(idx);return G;
}
export const ao=(f,x,y,z,nx,ny,nz,R=.9)=>{let o=0,w=1,W=0;for(let i=1;i<=5;i++){const d=R*i*i/25;o+=w*Math.max(0,d-Math.max(0,f(x+nx*d,y+ny*d,z+nz*d)))/d;W+=w;w*=.8}return 1-o/W};
// ---- material helpers. soft shoulder: nothing of ours clips to flat white
export function soft(m,extra){const prev=m.onBeforeCompile;m.onBeforeCompile=(s,r)=>{extra&&extra(s,r);s.fragmentShader=s.fragmentShader.replace('#include <colorspace_fragment>','{vec3 c=gl_FragColor.rgb;vec3 o=max(c-.62,0.);gl_FragColor.rgb=min(c,vec3(.62))+.36*(1.-exp(-o/.36));}\n#include <colorspace_fragment>')};m.customProgramCacheKey=()=>'soft'+(extra?extra.toString():'');return m}
export const phys=(o,extra)=>soft(new THREE.MeshPhysicalMaterial(o),extra);
export const std=(o,extra)=>soft(new THREE.MeshStandardMaterial(o),extra);
export function canvasTex(w,h,draw,srgb=true){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}
// parametric sheet
export function sheet(nu,nv,fn){const p=[],uv=[],ix=[];for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){p.push(...fn(i/nu,j/nv));uv.push(i/nu,j/nv);if(i<nu&&j<nv){const a=j*(nu+1)+i,b=a+nu+1;ix.push(a,a+1,b+1,a,b+1,b)}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g}
export const mesh=(g,m,parent,cast=true,recv=true)=>{const o=new THREE.Mesh(g,m);o.castShadow=cast;o.receiveShadow=recv;parent&&parent.add(o);return o};
// lathe with a smoothed profile
export const lathe=(pts,seg=96,div=0)=>new THREE.LatheGeometry((div?new THREE.SplineCurve(pts.map(p=>new THREE.Vector2(...p))).getPoints(div):pts.map(p=>new THREE.Vector2(...p))),seg);
// closed/open polyline with rounded corners: pts [x,y,radius]
export function roundPts(pts,seg=7){const out=[];pts.forEach((p,i)=>{const r=p[2]||0;if(!r||i===0||i===pts.length-1){out.push([p[0],p[1]]);return}
  const a=pts[i-1],b=pts[i+1],la=Math.hypot(a[0]-p[0],a[1]-p[1]),lb=Math.hypot(b[0]-p[0],b[1]-p[1]),ra=Math.min(r,la*.49),rb=Math.min(r,lb*.49),A=[p[0]+(a[0]-p[0])/la*ra,p[1]+(a[1]-p[1])/la*ra],C=[p[0]+(b[0]-p[0])/lb*rb,p[1]+(b[1]-p[1])/lb*rb];
  for(let k=0;k<=seg;k++){const t=k/seg,u=1-t;out.push([u*u*A[0]+2*u*t*p[0]+t*t*C[0],u*u*A[1]+2*u*t*p[1]+t*t*C[1]])}});return out}
// shared premultiplied "light" blending: uDay 0 = additive, 1 = normal alpha so gold stays gold on a bright sky
export const lightBlend={transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendEquation:THREE.AddEquation,blendSrc:THREE.OneFactor,blendDst:THREE.OneMinusSrcAlphaFactor,toneMapped:false};
