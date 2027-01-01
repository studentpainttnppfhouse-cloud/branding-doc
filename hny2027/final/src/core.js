import * as THREE from 'three';
export const W=1080,H=1350,FPS=24,DUR=12,FLOOR=-5.9,CAM_Z=30;
export const px=(x,y,z=0)=>new THREE.Vector3((x-W/2)/100,(H/2-y)/100,z);
// scale factor that makes an object at depth z look the same size (and, applied to x/y, sit at the same place) as at z=0
export const atDepth=z=>(CAM_Z-z)/CAM_Z;
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
export const lerp=(a,b,k)=>a+(b-a)*k;
export const prog=(t,a,b)=>clamp((t-a)/(b-a));
export const smooth=k=>k*k*(3-2*k);
export const outCubic=k=>1-(1-k)**3;
export const inCubic=k=>k**3;
export const outBack=(k,s=1.70158)=>1+(s+1)*(k-1)**3+s*(k-1)**2;
// keyframes: [[time,value,ease?],...]; ease applies to the segment ending at that key
export function keys(t,ks){ if(t<=ks[0][0])return ks[0][1];
  for(let i=1;i<ks.length;i++) if(t<=ks[i][0]){const[a,va]=ks[i-1],[b,vb,e=smooth]=ks[i];return lerp(va,vb,e((t-a)/(b-a)));}
  return ks[ks.length-1][1]; }
export function rng(seed){return()=>{seed|=0;seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
// shared light state: 0 = night, 1 = full morning
export const dawn=t=>smooth(prog(t,4.5,5.5));
// 0..1 brightness of the golden light coming out of the big cup
export const glow=t=>prog(t,1.95,2.15)*(1-prog(t,4.6,5.0));
