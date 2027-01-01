// 2D canvas above the WebGL picture: branch sticker and disclaimer. Pure function of t.
import {W,H,FPS,clamp,lerp,prog,smooth,outCubic} from './core.js';

const BRANCH='อเมซอน ตลาดอรัญฯ', NOTE='*ภาพเพื่อการโฆษณาเท่านั้น';
const FONT='MaliSticker';
const RED='#b3191c', WHITE='#ffffff', EDGE='#14603a';
const F=n=>n/FPS;
const BRANCH_T={pop:F(189),peak:F(194),settle:F(200)};     // TIMING.branch of the approved wireframe

const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};

// Builds the sticker once on its own canvas.
function buildSticker(){
  const SW=1040,SH=300,cx=SW/2;
  const meas=canvas(10,10).getContext('2d');meas.font=`700 100px ${FONT}`;
  const WIDTH=794;                                   // ink width of the words; outlines bring it to about 820
  const fs=100*WIDTH/meas.measureText(BRANCH).width;
  meas.font=`700 ${fs}px ${FONT}`;

  // smile curve: parabola, centre low, ends high.  y(x) = base - sag*(x/half)^2
  const base=190,sag=46,half=WIDTH/2;
  const yAt=x=>base-sag*(x/half)**2, slope=x=>-2*sag*x/half**2;
  // arc-length table so letters keep their natural spacing on the curve
  const tbl=[];let s=0,px=-half-60,py=yAt(px);
  for(let x=px;x<=half+60;x+=1){const y=yAt(x);s+=Math.hypot(x-px,y-py);px=x;py=y;tbl.push([s,x]);}
  const s0=tbl.find(e=>e[1]>=0)[0];
  const xAtS=v=>{const u=v+s0;let i=tbl.findIndex(e=>e[0]>=u);if(i<0)i=tbl.length-1;return tbl[i][1];};
  // grapheme clusters keep vowels and tone marks on their consonant
  const clusters=[...new Intl.Segmenter('th',{granularity:'grapheme'}).segment(BRANCH)].map(g=>g.segment);
  const total=meas.measureText(BRANCH).width;
  let before='';
  const glyphs=clusters.map(c=>{
    const a=meas.measureText(before).width;before+=c;const b=meas.measureText(before).width;
    const x=xAtS((a+b)/2-total/2);
    return {c,x:cx+x,y:yAt(x),r:Math.atan(slope(x)),w:b-a};
  });
  const letters=(g,mode,lw)=>{
    g.font=`700 ${fs}px ${FONT}`;g.textAlign='center';g.textBaseline='alphabetic';g.lineJoin='round';g.lineCap='round';
    for(const l of glyphs){if(l.c===' ')continue;g.save();g.translate(l.x,l.y);g.rotate(l.r);
      if(mode==='stroke'){g.lineWidth=lw;g.strokeText(l.c,0,0);}g.fillText(l.c,0,0);g.restore();}
  };

  /* smooth outer contour: fat letters + a fat arc behind them, then blur and re-threshold,
     which rounds every notch and bump into one clean die-cut outline */
  const raw=canvas(SW,SH),r=raw.getContext('2d');
  r.fillStyle=r.strokeStyle='#000';
  letters(r,'stroke',34);
  r.lineCap='round';r.lineJoin='round';r.lineWidth=fs*.92;r.beginPath();
  for(let x=-half+30;x<=half-30;x+=4)r[x===-half+30?'moveTo':'lineTo'](cx+x,yAt(x)-fs*.27);
  r.stroke();
  const threshold=(src,blur,level,color)=>{
    const o=canvas(SW,SH),g=o.getContext('2d');g.filter=`blur(${blur}px)`;g.drawImage(src,0,0);g.filter='none';
    const d=g.getImageData(0,0,SW,SH),p=d.data,rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16));
    // edge width follows the blur slope, giving about 1.5 px of anti-aliasing
    const soft=255*1.5*.4/blur;
    for(let i=0;i<p.length;i+=4){p[i+3]=clamp((p[i+3]-level*255)/soft+.5)*255;p[i]=rgb[0];p[i+1]=rgb[1];p[i+2]=rgb[2];}
    g.putImageData(d,0,0);return o;
  };
  // close notches (above tone marks, between words): grow, then shrink back, then add the art again
  const closed=threshold(threshold(raw,18,.12,'#000000'),18,.86,'#000000');
  r.drawImage(closed,0,0);
  const white=threshold(raw,9,.4,WHITE);
  const green=threshold(white,6,.085,EDGE);      // grows the white shape by about 8 px

  const out=canvas(SW,SH),g=out.getContext('2d');
  g.shadowColor='rgba(20,40,25,.34)';g.shadowBlur=16;g.shadowOffsetY=8;g.drawImage(green,0,0);
  g.shadowColor='transparent';g.shadowBlur=0;g.shadowOffsetY=0;
  g.drawImage(white,0,0);
  g.fillStyle=g.strokeStyle=RED;letters(g,'stroke',1.6);

  // bounds of the finished art, used to place it on the picture
  const p=g.getImageData(0,0,SW,SH).data;let x0=SW,x1=0,y0=SH,y1=0;
  const gp=green.getContext('2d').getImageData(0,0,SW,SH).data;
  for(let y=0;y<SH;y++)for(let x=0;x<SW;x++)if(gp[(y*SW+x)*4+3]>127){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}
  return {img:out,x0,x1,y0,y1};
}

export async function create(){
  const face=new FontFace(FONT,'url(../fonts/Mali-Bold.ttf)',{weight:'700'});
  document.fonts.add(await face.load());
  await document.fonts.load(`700 100px ${FONT}`,BRANCH+NOTE);

  const cv=canvas(W,H);cv.id='overlay';cv.style.pointerEvents='none';
  document.getElementById('stage').append(cv);
  const g=cv.getContext('2d');
  const S=buildSticker();
  const midX=(S.x0+S.x1)/2;
  const BOTTOM=1272;                                   // lowest point of the outline on the picture

  return {update(t){
    g.clearRect(0,0,W,H);

    /* disclaimer: light on the night floor, dark on the morning floor */
    const day=t>=4.7;        // when the warm front passes the bottom of the frame
    g.font=`700 22px ${FONT}`;g.textAlign='left';g.textBaseline='alphabetic';g.lineJoin='round';
    g.lineWidth=3;g.strokeStyle=day?'rgba(255,248,232,.9)':'rgba(6,14,28,.75)';g.strokeText(NOTE,54,1322);
    g.fillStyle=day?'#5a4634':'#d5deea';g.fillText(NOTE,54,1322);

    /* branch sticker: pops up from vertically squashed */
    const B=BRANCH_T;if(t<B.pop-1e-6)return;
    let sx,sy;
    if(t<B.peak){const k=outCubic(prog(t,B.pop,B.peak));sx=lerp(.72,1.12,k);sy=lerp(.2,1.14,k*k);}
    else{const k=prog(t,B.peak,B.settle);const v=1+.13*Math.cos(k*Math.PI*1.5)*(1-k);sx=v;sy=v-(1-k)*k*.08;}
    // a tiny breath while it holds, still before the end
    const breathe=.006*Math.sin((t-B.settle)*3.2)*prog(t,B.settle,B.settle+.4)*(1-smooth(prog(t,11,11.6)));
    g.save();
    const ax=540,ay=1226;                               // pivot near the middle of the sticker
    g.translate(ax,ay);g.scale(sx+breathe,sy+breathe);g.translate(-ax,-ay);
    g.imageSmoothingQuality='high';
    g.drawImage(S.img,540-midX,BOTTOM-S.y1);
    g.restore();
  }};
}
