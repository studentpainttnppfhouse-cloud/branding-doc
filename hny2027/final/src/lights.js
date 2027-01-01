import * as THREE from 'three';
import {dawn,glow,lerp} from './core.js';
export async function create({scene,renderer}){
  const C=(a,b)=>{const A=new THREE.Color(a),B=new THREE.Color(b),o=new THREE.Color();return k=>o.copy(A).lerp(B,k)};
  const keyC=C('#fff1df','#ffe6c4'),rimC=C('#6fa8ff','#ffd2a0'),skyC=C('#5f78a8','#e2f2f2'),gndC=C('#141c30','#f2c79c'),rim2C=C('#8a7bff','#bfe9f2');
  const key=new THREE.DirectionalLight();key.position.set(-6,8.6,14);key.target.position.set(0,-1.5,0);key.castShadow=true;
  Object.assign(key.shadow.camera,{left:-8,right:8,top:9,bottom:-8,near:2,far:42});key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0006;key.shadow.normalBias=.09;key.shadow.radius=5;
  const rim=new THREE.DirectionalLight();rim.position.set(9,6,-9);
  const rim2=new THREE.DirectionalLight();rim2.position.set(-10,4,-7);
  const hemi=new THREE.HemisphereLight();
  const cup=new THREE.PointLight('#ffb640',0,16,1.6);cup.position.set(0,-2.9,-3.5);
  scene.add(key,key.target,rim,rim2,hemi,cup);
  // ---- own softbox studio, baked to a PMREM; rebuilt only while the light changes
  const env=new THREE.Scene(),M=()=>new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
  const domeM=new THREE.ShaderMaterial({side:THREE.BackSide,uniforms:{a:{value:new THREE.Color()},b:{value:new THREE.Color()},c:{value:new THREE.Color()}},vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;uniform vec3 a,b,c;void main(){float y=normalize(p).y;vec3 k=mix(b,a,smoothstep(-.05,.9,y));k=mix(c,k,smoothstep(-.35,.1,y));gl_FragColor=vec4(k,1.);}'});
  env.add(new THREE.Mesh(new THREE.SphereGeometry(40,32,20),domeM));
  const box=(x,y,z,w,h)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),M());m.position.set(x,y,z);m.lookAt(0,0,0);env.add(m);return m};
  const big=box(-9,11,12,11,8),top=box(3,17,2,16,7),strip=box(15,3,5,3,15),back=box(-14,2,-9,5,13),low=box(0,-12,8,20,6);
  const A=C('#16294a','#c4e2e2'),Bc=C('#1c3557','#ffdfba'),Cc=C('#0a1120','#d9a878'),wb=C('#fff0dc','#fff3e0'),wt=C('#7fa6e8','#eafaff'),ws=C('#86a9ff','#fff0d8'),wk=C('#6a6cf0','#ffd9a8'),wl=C('#3a2a30','#ffcf9e');
  const pm=new THREE.PMREMGenerator(renderer);let last=-1,rt=null;
  return{update(t){const d=dawn(t),g=glow(t);
    key.color.copy(keyC(d));key.intensity=lerp(2.15,1.72,d);
    rim.color.copy(rimC(d));rim.intensity=lerp(3.2,1.5,d);rim2.color.copy(rim2C(d));rim2.intensity=lerp(1.7,.9,d);
    hemi.color.copy(skyC(d));hemi.groundColor.copy(gndC(d));hemi.intensity=lerp(1.15,1.15,d);
    cup.intensity=g*(78+3*Math.sin(t*9)+2*Math.sin(t*23));
    if(Math.abs(d-last)>1e-5){last=d;domeM.uniforms.a.value.copy(A(d)).multiplyScalar(.75);domeM.uniforms.b.value.copy(Bc(d)).multiplyScalar(.7);domeM.uniforms.c.value.copy(Cc(d)).multiplyScalar(.6);
      big.material.color.copy(wb(d)).multiplyScalar(lerp(4.2,4.6,d));top.material.color.copy(wt(d)).multiplyScalar(lerp(1.8,2,d));strip.material.color.copy(ws(d)).multiplyScalar(lerp(3,2.4,d));back.material.color.copy(wk(d)).multiplyScalar(2);low.material.color.copy(wl(d)).multiplyScalar(.7);
      const n=pm.fromScene(env,.015,.1,100);rt&&rt.dispose();rt=n;scene.environment=n.texture;}
    scene.environmentIntensity=lerp(.75,.55,d);
  }};
}
