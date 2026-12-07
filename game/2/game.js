(()=>{'use strict';
/* ================================================================
   PART 2 · THE FEED
   เอาตัวรอดจากแรงกดดันของฝูงชน + ตัดสินใจว่าจะมีส่วนร่วมกับโพสต์อย่างไร
   ข้อความทั้งหมดแก้ได้ในส่วน "เนื้อหา" (POSTS, ALGO, GREY, PUI)
   ================================================================ */
const $=id=>document.getElementById(id),stage=$('stage'),cv=$('c'),ctx=cv.getContext('2d');
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches,TAU=Math.PI*2;
const clamp=(v,a,b)=>v<a?a:v>b?b:v,rnd=(a,b)=>a+Math.random()*(b-a),wait=ms=>new Promise(r=>setTimeout(r,ms));
const pick=a=>a[(Math.random()*a.length)|0],norm=a=>{while(a>Math.PI)a-=TAU;while(a<-Math.PI)a+=TAU;return a;};
const mkc=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}return a;};
let W=360,H=640,R=1,LAND=false,scale=1,Z=1.6;
function fit(){LAND=innerWidth>innerHeight*1.05;W=LAND?640:360;H=LAND?360:640;scale=Math.min(innerWidth/W,innerHeight/H);
  stage.style.width=W*scale+'px';stage.style.height=H*scale+'px';stage.style.setProperty('--u',scale+'px');stage.classList.toggle('land',LAND);
  R=Math.min(3,Math.max(1,Math.round(scale*(devicePixelRatio||1))));cv.width=W*R;cv.height=H*R;Z=LAND?1.35:1.6;SH.k=0;}
addEventListener('resize',fit);addEventListener('orientationchange',()=>setTimeout(fit,250));

/* ---------- ภาพ ---------- */
const IMG={};
function grade(im,sat,br,tint){const c=mkc(im.width,im.height),x=c.getContext('2d');x.drawImage(im,0,0);const d=x.getImageData(0,0,c.width,c.height),a=d.data;
  for(let i=0;i<a.length;i+=4){const l=a[i]*.3+a[i+1]*.59+a[i+2]*.11;for(let k=0;k<3;k++)a[i+k]=Math.min(255,(l+(a[i+k]-l)*sat)*br*tint[k]);}x.putImageData(d,0,0);return c;}
for(const [k,src] of [['mes','img/mes.png'],['pui','img/pui.png'],['sky','img/sky.webp'],['laugh','img/laugh.png'],['frog','img/meme/frog.webp'],['smug','img/meme/smug.webp'],['catman','img/meme/cat.webp']]){
  const im=new Image();im.onload=()=>{IMG[k]=k==='mes'?grade(im,.78,.95,[1,.96,1.06]):im;};im.src=src;}

/* ---------- เสียง (เปิดอัตโนมัติเมื่อแตะจอครั้งแรก) ---------- */
let AC=null,snd=true,master=null,musF=null,musG=null,musBusy=false;
const SBUF={};
function aInit(){if(AC){AC.resume&&AC.resume();return;}try{AC=new (window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=snd?1:0;master.connect(AC.destination);
  for(const k of ['sig','expl','stampede'])loadBuf(k,'audio/'+k+'.mp3');loadMusic();}catch(e){AC=null;}}
function loadBuf(k,u){if(SBUF[k])return;SBUF[k]=1;fetch(u).then(r=>r.arrayBuffer()).then(ab=>new Promise((res,rej)=>{const p=AC.decodeAudioData(ab,res,rej);if(p&&p.catch)p.catch(rej);})).then(b=>SBUF[k]=b).catch(()=>SBUF[k]=0);}
function playF(k,o){o=o||{};const b=SBUF[k];if(!AC||!b||b===1)return null;try{const s=AC.createBufferSource(),g=AC.createGain();s.buffer=b;s.playbackRate.value=o.rate||1;g.gain.value=o.vol||1;s.connect(g);g.connect(master);s.start(0,0,o.dur||b.duration);return {s,g};}catch(e){return null;}}
async function loadMusic(){if(musG||musBusy)return;musBusy=true;
  try{const r=await fetch('audio/music.mp3');const ab=await r.arrayBuffer();const buf=await new Promise((res,rej)=>{const p=AC.decodeAudioData(ab,res,rej);if(p&&p.catch)p.catch(rej);});
    const src=AC.createBufferSource();src.buffer=buf;src.loop=true;musF=AC.createBiquadFilter();musF.type='lowpass';musF.frequency.value=900;musG=AC.createGain();musG.gain.value=0;
    src.connect(musF);musF.connect(musG);musG.connect(master);src.start();}catch(e){}musBusy=false;}
let musWant=0;
setInterval(()=>{if(!musG)return;const on=G.mode!=='title'&&!G.paused?musWant:0;try{musG.gain.setTargetAtTime(on,AC.currentTime,.5);musF.frequency.setTargetAtTime(800+G.att*55+(G.mode==='chase'?3000:0),AC.currentTime,.4);}catch(e){}},200);
let noiseB=null;
function noise(d,v,f,delay){if(!AC)return;try{if(!noiseB){noiseB=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);const a=noiseB.getChannelData(0);for(let i=0;i<a.length;i++)a[i]=Math.random()*2-1;}
  const s=AC.createBufferSource(),fl=AC.createBiquadFilter(),g=AC.createGain(),n=AC.currentTime+(delay||0);s.buffer=noiseB;fl.type='lowpass';fl.frequency.value=f||900;g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+d);s.connect(fl);fl.connect(g);g.connect(master);s.start(n);s.stop(n+d);}catch(e){}}
function tone(f,d,type,v,slide,delay){if(!AC)return;try{const o=AC.createOscillator(),g=AC.createGain(),n=AC.currentTime+(delay||0);o.type=type||'sine';o.frequency.setValueAtTime(f,n);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+slide),n+d);
  g.gain.setValueAtTime(0,n);g.gain.linearRampToValueAtTime(v||.04,n+.01);g.gain.exponentialRampToValueAtTime(.0001,n+d);o.connect(g);g.connect(master);o.start(n);o.stop(n+d+.05);}catch(e){}}
const sfx={step:()=>tone(rnd(95,125),.06,'triangle',.06),type:()=>tone(980,.03,'square',.03),
  warn:()=>{tone(523,.1,'sine',.04);tone(523,.1,'sine',.04,0,.32);},
  ding:()=>{tone(1046,.14,'sine',.11);tone(1568,.3,'sine',.09,0,.11);tone(2093,.25,'sine',.03,0,.11);},
  ping:()=>{tone(150,.12,'sawtooth',.05);tone(150,.12,'sawtooth',.05,0,.17);tone(1318,.08,'triangle',.06,0,.05);tone(1760,.14,'triangle',.05,0,.13);},
  alert:()=>tone(420,.14,'square',.035,320),pop:()=>{tone(320,.08,'triangle',.07,-140);noise(.06,.08,3000);},
  hit:()=>{noise(.2,.25,1200);tone(120,.22,'sawtooth',.08,-60);},
  gate:()=>{tone(196,1,'sine',.08);tone(294,1,'sine',.06,0,.08);tone(392,1.3,'sine',.05,0,.16);noise(.6,.05,600);},
  laugh:()=>{for(let i=0;i<5;i++)tone(rnd(380,520),.07,'square',.025,-60,i*.09);},sel:()=>tone(660,.07,'square',.04),
  report:()=>{tone(880,.05,'square',.03);tone(660,.08,'square',.03,0,.06);},kind:()=>{tone(784,.15,'sine',.05);tone(1046,.25,'sine',.05,0,.12);},
  growl:()=>{tone(68,.9,'sawtooth',.07,-18);tone(51,.9,'square',.035,-10);noise(.7,.1,400);},
  chomp:()=>{if(!playF('expl',{vol:.6,rate:1.5,dur:.5}))noise(.3,.3,900);tone(90,.2,'square',.08,-40);},
  beat:()=>{tone(58,.16,'sine',.12,-16);tone(52,.18,'sine',.09,-12,.2);},
  crowd:()=>{for(let i=0;i<14;i++){tone(rnd(260,560),.09,'square',.018,rnd(-90,60),i*.06);}noise(1.1,.12,1600);},
  low:()=>{tone(46,2.4,'sawtooth',.04,-8);tone(69,2,'square',.014,-14);}};
const firstTouch=()=>{if(snd)aInit();};addEventListener('pointerdown',firstTouch,{capture:true});addEventListener('keydown',firstTouch,{capture:true});
$('bSnd').onclick=()=>{snd=!snd;if(snd)aInit();if(master)master.gain.setTargetAtTime(snd?1:0,AC.currentTime,.05);$('bSnd').innerHTML='เสียง<br>'+(snd?'เปิด':'ปิด');};

/* ---------- สไปรต์แกะ (พิกเซล วาดด้วยโค้ด) ---------- */
const SW=28,SHt=30,SS=1.3;
function sheepSheet(pal){const c=mkc(SW*8,SHt),x=c.getContext('2d');
  const el=(ox,cx,cy,rx,ry,col,bump)=>{x.fillStyle=col;for(let yy=0;yy<SHt;yy++)for(let xx=0;xx<SW;xx++){const dx=(xx+.5-cx)/rx,dy=(yy+.5-cy)/ry;let d=dx*dx+dy*dy;if(bump)d-=.13*Math.cos(Math.atan2(dy,dx)*7);if(d<=1)x.fillRect(ox+xx,yy,1,1);}};
  const wool=(ox,cx,cy,rx,ry)=>{el(ox,cx,cy,rx,ry,pal.f,1);x.fillStyle=pal.s;for(let yy=0;yy<SHt;yy++)for(let xx=0;xx<SW;xx++){const dx=(xx+.5-cx)/rx,dy=(yy+.5-cy)/ry,d=dx*dx+dy*dy-.13*Math.cos(Math.atan2(dy,dx)*7);
      if(d<=1&&dy>.38)x.fillRect(ox+xx,yy,1,1);else if(d<=1&&dy<-.35&&(xx+yy*2)%4===0){x.fillStyle=pal.h;x.fillRect(ox+xx,yy,1,1);x.fillStyle=pal.s;}}};
  const P=(ox,px,py,col)=>{x.fillStyle=col;x.fillRect(ox+px,py,1,1);},L=(ox,px,py,h)=>{x.fillStyle='#1a1222';x.fillRect(ox+px,py,2,h);};
  const HD='#1b1224',RED='#ff2e4c',DOT='#3d2c4c';
  for(let f=0;f<2;f++){let o=f*SW;
    L(o,8,23,f?5:4);L(o,18,23,f?4:5);L(o,11,23,3);L(o,15,23,3);wool(o,14,18,11,7.5);
    el(o,8.5,10,2.6,1.4,HD);el(o,19.5,10,2.6,1.4,HD);P(o,8,10,'#4a3358');P(o,20,10,'#4a3358');el(o,14,12,4.6,5.2,HD);wool(o,14,7,5,2.4);
    P(o,12,12,RED);P(o,16,12,RED);P(o,12,13,'#8a1424');P(o,16,13,'#8a1424');P(o,13,15,DOT);P(o,15,14,DOT);P(o,14,16,DOT);
    o=(2+f)*SW;L(o,6,23,f?3:5);L(o,9,23,f?5:3);L(o,15,23,f?3:5);L(o,18,23,f?5:3);wool(o,12,18,10,7);
    el(o,18.5,9,2.4,1.3,HD);el(o,21,12.5,4.3,4.6,HD);wool(o,19,8,3.4,2);P(o,23,12,RED);P(o,23,13,'#8a1424');P(o,25,14,DOT);P(o,21,15,DOT);
    o=(4+f)*SW;L(o,8,23,f?5:4);L(o,18,23,f?4:5);wool(o,14,17,11,8.5);el(o,8,10,2.4,1.3,HD);el(o,20,10,2.4,1.3,HD);wool(o,14,9,5.5,3);}
  for(let f=0;f<2;f++){const o=(6+f)*SW,hy=f?12:13.6;
    L(o,8,23,4);L(o,18,23,4);wool(o,14,18,11,7.5);el(o,8.5,hy-2,2.6,1.4,HD);el(o,19.5,hy-2,2.6,1.4,HD);el(o,14,hy,4.6,5,HD);wool(o,14,hy-5,5,2.4);
    P(o,12,Math.round(hy)+(f?0:1),f?RED:'#a01830');P(o,16,Math.round(hy)+(f?0:1),f?RED:'#a01830');
    x.fillStyle='#5a6a8a';x.fillRect(o+10,f?19:17,8,5);x.fillStyle='#d8ecff';x.fillRect(o+11,f?20:18,6,3);P(o,9,f?20:18,HD);P(o,18,f?20:18,HD);}
  const d=x.getImageData(0,0,c.width,c.height),a=d.data,w=c.width,op=i=>a[i*4+3]>0,out=[];
  for(let yy=0;yy<SHt;yy++)for(let xx=0;xx<w;xx++){const i=yy*w+xx;if(op(i))continue;if((xx>0&&op(i-1))||(xx<w-1&&op(i+1))||(yy>0&&op(i-w))||(yy<SHt-1&&op(i+w)))out.push(i);}
  for(const i of out){a[i*4]=36;a[i*4+1]=22;a[i*4+2]=50;a[i*4+3]=255;}x.putImageData(d,0,0);return c;}
const SHEEP={n:sheepSheet({f:'#d4c9e6',s:'#9d8fbe',h:'#f3eefb'}),r:sheepSheet({f:'#e8bccd',s:'#b3809a',h:'#fff0f5'}),b:sheepSheet({f:'#bcc2de',s:'#868cb0',h:'#eef0fa'})};

/* ---------- แกะปีศาจ (ชิ้นส่วนเดียวกับด่าน 2.5 / 3) ---------- */
const SHN=['head','jaw','tongue','tip','rim','eyeball','pupil','glow'],SHI={},SH={ready:false,k:0,P:{},w:0,h:0};
(()=>{let left=SHN.length;for(const n of SHN){const im=new Image();im.onload=()=>{SHI[n]=im;if(--left===0)SH.ready=true;};im.src='img/sheep/'+n+'.webp';}})();
const SW0=938,SH0=690,HINGE={x:483,y:399},TIP={x:222,y:507},EYE_R={x:20,y:15},ANCHOR={x:440,y:330},BS=.095;
function shPrep(){const k=BS*R*Z;if(SH.k===k)return;SH.k=k;const w=Math.ceil(SW0*k),h=Math.ceil(SH0*k);SH.w=w;SH.h=h;
  for(const n of SHN){const c=mkc(w,h),x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(SHI[n],0,0,w,h);SH.P[n]=c;}
  const c=mkc(w,h),x=c.getContext('2d');x.drawImage(SH.P.jaw,0,0);x.drawImage(SH.P.tongue,0,0);x.globalCompositeOperation='source-in';x.fillStyle='#1c0309';x.fillRect(0,0,w,h);SH.P.cav=c;
  if(biter){biter.S=mkc(w,h);biter.E=mkc(w,h);biter.s=biter.S.getContext('2d');biter.e=biter.E.getContext('2d');}}
function shUpd(o,dt){o.st+=dt;const t=o.st;let b=RM?0:Math.sin(t*1.7)*.06+Math.sin(t*4.3)*.015;if(o.wide)b=.16+Math.sin(t*26)*.012;
  if(o.chomp>=0){o.chomp+=dt;const k=o.chomp;if(k<.3)b=.16*Math.sin(k/.3*Math.PI/2);else if(k<.4)b=.16-(k-.3)/.1*.38;else if(k<.65)b=-.22;else if(k<1)b=-.22+(k-.65)/.35*.24;else o.chomp=-1;}
  o.jv+=(b-o.jaw)*dt*90;o.jv*=Math.pow(.0009,dt);o.jaw+=o.jv*dt;
  const q=Math.min(1,dt*14);o.lx+=(o.tx-o.lx)*q;o.ly+=(o.ty-o.ly)*q;}
function shRender(o){const P=SH.P,k=SH.k,c=o.s,t=o.st,j=o.jaw,cx=SH.w/2,cy=SH.h/2;
  c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='source-over';c.globalAlpha=1;c.clearRect(0,0,SH.w,SH.h);
  c.translate(cx,cy+(RM?0:Math.sin(t*1.7)*5*k));c.rotate(RM?0:Math.sin(t*1.1)*.03);c.translate(-cx,-cy);
  const rot=(im,p,a)=>{c.save();c.translate(p.x*k,p.y*k);c.rotate(a);c.translate(-p.x*k,-p.y*k);c.drawImage(im,0,0);c.restore();};
  c.drawImage(P.head,0,0);if(j>-.02)c.drawImage(P.cav,0,0);rot(P.jaw,HINGE,j);
  c.save();c.translate(HINGE.x*k,HINGE.y*k);c.rotate(j*.85);c.translate(-HINGE.x*k,-HINGE.y*k);c.drawImage(P.tongue,0,0);rot(P.tip,TIP,RM?0:Math.sin(t*6.2)*.16);c.restore();
  c.drawImage(P.rim,0,0);c.drawImage(P.eyeball,0,0);
  const ox=o.lx*EYE_R.x*k,oy=o.ly*EYE_R.y*k,tr=c.getTransform(),e=o.e;
  for(const im of [P.pupil,P.glow]){e.setTransform(1,0,0,1,0,0);e.globalCompositeOperation='source-over';e.clearRect(0,0,SH.w,SH.h);e.setTransform(tr);e.drawImage(im,ox,oy);e.globalCompositeOperation='destination-in';e.drawImage(P.eyeball,0,0);
    c.save();c.setTransform(1,0,0,1,0,0);if(im===P.glow){c.globalCompositeOperation='lighter';c.globalAlpha=.9;}c.drawImage(o.E,0,0);c.restore();}}

/* ================================================================
   โลก: ลานยาวซ้ายไปขวา 3 โซน (THE SCROLL / THE ECHO / THE BYSTANDER)
   ================================================================ */
const WW=2640,WALL=2240,WH=380,SKYH=150,GATES=[740,1500],OPEN=[156,236];
const ZONES=[{x:0,name:'PHASE 1 — THE SCROLL',sub:'เรียนรู้กลไก',cp:[46,200]},{x:740,name:'PHASE 2 — THE ECHO',sub:'คอมเมนต์ที่ถูกส่งต่อ กลายเป็นสิ่งกีดขวาง',cp:[770,196]},{x:1500,name:'PHASE 3 — THE BYSTANDER',sub:'ทุกคนเห็น แต่ไม่มีใครกล้าทำอะไร',cp:[1530,196]}];
let props=[],solids=[],screens=[],sheep=[],bubbles=[],floats=[],biter=null,ring=null;
const P_ = (k,x,y,o)=>Object.assign({k,x,y},o||{});
function buildWorld(){props=[];screens=[];
  const pil=[[200,210],[300,96],[420,262],[548,206],[668,112],[318,318],[96,300],[812,206],[958,176],[1010,306],[1166,252],[1222,196],[1368,152],[1384,338],[884,44],[1570,232],[1664,170],[1858,206],[1946,268],[1966,118],[2120,306],[2116,86]];
  for(const [x,y] of pil)props.push(P_('pillar',x,y));
  const box=[[156,256,2],[474,150,1],[640,240,2],[1132,146,2],[1300,246,1],[822,334,2],[1452,300,1],[1704,336,2],[1826,334,1],[2004,326,2],[262,170,1],[1090,46,1]];
  for(const [x,y,n] of box)props.push(P_('box',x,y,{n}));
  /* จอโพสต์: x,y = ฐานกลางจอ */
  const scr=[['matcha',128,120],['catbox',252,300],['exam',368,150],['notice',520,82],['art',612,300],['frog',470,350],['tease',604,170],
    ['fern',1080,190],['rumor',852,92],['score',912,316],['live',1262,104],['trend',1300,306],['health',1440,206],['algoA',990,70],['thanks',1182,356],
    ['smug',1586,98],['algoB',1606,322],['music',1748,52],['pui',2062,186]];
  for(const [id,x,y] of scr){const s=P_('screen',x,y,{id,heat:0,hT:rnd(4,9),bT:rnd(.5,2),read:false,flick:0});screens.push(s);props.push(s);}
  for(const g of GATES){for(let y=14;y<WH;y+=26){if(y>OPEN[0]-10&&y<OPEN[1]+4)continue;props.push(P_('rack',g,y));}props.push(P_('gate',g,OPEN[0],{open:false}));}
  for(let y=14;y<WH;y+=26){if(y>170&&y<236)continue;props.push(P_('rack',WALL,y));}
  props.push(P_('door',WALL,172,{open:false}));
  /* ทางวิ่งหนี (เปิดตอนฝูงไล่) ไปสู่ทางเดินของด่าน 2.5 */
  for(let x=WALL+22;x<WW-10;x+=22){props.push(P_('rack',x,104));props.push(P_('rack',x,316));}
  for(const [x,y] of [[2330,206],[2470,150],[2560,198]])props.push(P_('pillar',x,y));for(const [x,y,n] of [[2400,262,2],[2420,214,1],[2510,286,1],[2600,140,1]])props.push(P_('box',x,y,{n}));
  props.push(P_('exit',WW-12,172));
  ring={x:1770,y:214,r:46,done:false};props.push(P_('ringphone',ring.x,ring.y));
  recalcSolids();}
function recalcSolids(){solids=[];for(const p of props){if(p.k==='pillar')solids.push([p.x-7,p.y-7,14,9]);else if(p.k==='box')solids.push([p.x-12,p.y-12,24,13]);
  else if(p.k==='screen')solids.push([p.x-28,p.y-8,56,9]);else if(p.k==='rack')solids.push([p.x-7,p.y-13,14,26]);
  else if(p.k==='gate'&&!p.open)solids.push([p.x-7,OPEN[0],14,OPEN[1]-OPEN[0]]);else if(p.k==='door'&&!p.open)solids.push([p.x-7,172,14,64]);}
  solids.push([WALL+7,0,WW-WALL,98],[WALL+7,322,WW-WALL,60]);}

/* แกะ: type = patrol (เดินลาดตระเวน) · phone (จ้องมือถือ ไม่สนอะไร) · notif (เงยหน้าเมื่อมีเสียงแจ้งเตือน) · rush (วิ่งเข้าหาคอมเมนต์รุนแรง) · byst (ยืนดูเหตุการณ์) */
function S_(type,x,y,o){return Object.assign({type,x,y,hx:x,hy:y,ang:Math.PI/2,face:Math.PI/2,st:'idle',t:0,glance:0,gAng:0,sus:0,see:0,path:null,pi:0,spd:22,walk:rnd(0,9),cd:0,pal:type==='rush'?'r':type==='byst'?'b':'n',mill:0,gone:false},o||{});}
function buildSheep(){sheep=[];
  const add=(t,x,y,o)=>sheep.push(S_(t,x,y,o));
  /* โซน 1 */
  for(const [x,y] of [[342,186],[372,194],[396,180],[356,208],[388,212]])add('notif',x,y,{face:-Math.PI/2});
  for(const [x,y] of [[108,160],[150,166],[128,184]])add('phone',x,y);
  for(const [x,y] of [[560,300],[588,322]])add('phone',x,y,{face:Math.PI});
  add('patrol',260,58,{path:[[260,58],[640,58],[640,142],[260,142]]});
  add('patrol',430,372,{path:[[430,372],[716,372],[716,268],[430,268]]});
  /* โซน 2 */
  for(const [x,y] of [[1050,230],[1080,242],[1112,232],[1064,258],[1100,262]])add('rush',x,y,{face:-Math.PI/2});
  for(const [x,y] of [[1234,150],[1264,160],[1292,148],[1252,176]])add('notif',x,y,{face:-Math.PI/2});
  for(const [x,y] of [[872,352],[936,356],[1416,250],[1452,240]])add('phone',x,y);
  for(const [x,y] of [[1276,336],[1318,342],[1296,358]])add('rush',x,y,{face:-Math.PI/2});
  add('patrol',780,252,{path:[[780,252],[980,252],[980,130],[780,130]]});
  add('patrol',1180,24,{path:[[1180,24],[1470,24],[1470,90],[1180,90]],spd:26});
  /* โซน 3 */
  for(let i=0;i<9;i++){const a=-Math.PI/2+.42+i*(TAU-.84)/8;add('byst',ring.x+Math.cos(a)*ring.r,ring.y+Math.sin(a)*ring.r*.8,{face:a+Math.PI});}
  for(const [x,y] of [[1632,298],[1662,290],[1690,306]])add('notif',x,y,{face:Math.PI});
  for(const [x,y] of [[2010,236],[2040,250],[2088,240],[2110,224],[2026,272]])add('phone',x,y);
  add('patrol',1890,40,{path:[[1890,40],[1890,350]],spd:24});
  add('patrol',2170,360,{path:[[2170,360],[1960,360]],spd:20});
  for(const s of sheep){s.ang=s.face;s.home={x:s.x,y:s.y,face:s.face};}}
const BITER_PATH=[[[1150,272],[1404,256],[1440,124],[1180,80],[960,112],[904,232]],[[1600,260],[1700,120],[1980,170],[2160,130],[2010,60],[1780,60]]];
function newBiter(z){return {x:BITER_PATH[z][0][0],y:BITER_PATH[z][0][1],z,pi:1,st:'roam',vx:0,face:-1,lost:0,ang:Math.PI,see:0,st2:0,
  S:null,E:null,s:null,e:null,st:0,jaw:0,jv:0,chomp:-1,wide:0,lx:0,ly:0,tx:0,ty:0,rt:-1,mode:'roam',growlT:3};}

/* ================================================================
   เนื้อหา: โพสต์ในฟีด (ชีวิตประจำวัน ~45% · สังคม ~20% · ข้อมูลก้ำกึ่ง ~15% · กลั่นแกล้ง ~20%)
   type: daily · school · meme · tease · bully · rumor · compare · kind · live
   ================================================================ */
const BUB={gen:['555555','ใครอะ','😂😂😂','ส่งต่อด่วน','เซฟไว้ก่อน','ตายยย','แท็กเจ้าตัวเลย','อันนี้ต้องเก็บไว้','ใครทำมีมอะ เก่งมาก'],
  harsh:['สวยแบบไม่ต้องพยายาม... เพราะพยายามแล้ว','อันนี้ตั้งใจให้ตลก หรือเป็นตัวเองอยู่แล้ว','เห็นแล้วนึกถึง ป ปลาเลย','ไม่แข่งด้วยหรอก คู่แข่งหน้าแบบนี้','ลบรูปเถอะ สงสารกล้อง']};
const POSTS={
 matcha:{u:'mild.mild',av:'#b89a7a',tm:'15 นาทีที่แล้ว',type:'daily',img:'matcha',cap:'วันนี้ชาเขียวอร่อยมากกก 🍵 ใครมีร้านแนะนำอีกบ้าง',st:[128,12,2],cm:[['nnaa.a','ร้านหน้าโรงเรียนก็โอเคนะ'],['bank_ok','เลี้ยงด้วย']]},
 catbox:{u:'bank_ok',av:'#7a9a6a',tm:'32 นาทีที่แล้ว',type:'daily',img:'catbox',cap:'คนอะไรนอนวันละ 18 ชั่วโมงได้วะ 55555',st:[86,8,1],cm:[['jj_jay','ชีวิตในฝัน'],['ploy.pp','ขอเกิดเป็นแมวบ้าน']]},
 exam:{u:'ploy.pp',av:'#9a6aa8',tm:'1 ชั่วโมงที่แล้ว',type:'meme',txt:['POV: เมื่อครูบอกว่าสอบย่อยนิดเดียว','แต่ข้อสอบ 5 หน้าเต็ม 💀'],cap:'',st:[453,67,40],cm:[['f.fern','จริงงง'],['tt.jirat','ครูคนเดิมใช่ไหม 555']]},
 notice:{u:'สภานักเรียน',av:'#5a7ac8',tm:'2 ชั่วโมงที่แล้ว',type:'school',txt:['📣 ซ้อมกีฬาสีเย็นนี้','16:30 สีม่วงรวมตัวที่โรงยิม ใครมีกลองเอามาด้วยนะ'],cap:'',st:[64,5,12],cm:[['p0ndy','ไปแน่นอน'],['kong_kk','กลองอยู่ห้องดนตรี']]},
 art:{u:'artby.june',av:'#c87aa0',tm:'3 ชั่วโมงที่แล้ว',type:'kind',img:'art',cap:'ในที่สุดก็วาดเสร็จสักที! ขอบคุณทุกคนที่คอยให้กำลังใจนะ 🥹',st:[74,15,3],cm:[['nnaa.a','สีสวยมากกก'],['ploy.pp','ขอเป็นวอลเปเปอร์ได้ไหม']]},
 frog:{u:'memes.daily',av:'#6aa87a',tm:'4 ชั่วโมงที่แล้ว',type:'meme',img:'frog',cap:'หน้าเราตอนแม่บอกว่า "แป๊บเดียว" แล้วหายไปสองชั่วโมง',st:[2100,180,640],cm:[['bank_ok','ตรงเกิน'],['mild.mild','แม่ทุกบ้าน']]},
 tease:{u:'kong_kk',av:'#6a8a7a',tm:'40 นาทีที่แล้ว',type:'tease',img:'group',cap:'ไอ้ต้นมันยิ้มให้กล้องแบบนี้ทุกรูปอะ 555 @ต้น',st:[95,21,0],cm:[['ต้น','555 ไอ้บ้า ลบเดี๋ยวนี้'],['jj_jay','มันคือเอกลักษณ์']]},
 fern:{u:'f.fern',av:'#b86a7a',tm:'2 ชั่วโมงที่แล้ว',type:'bully',img:'mock',cap:'ใครรู้จักคนในรูปบ้างอะ 555 เห็นแล้วก็ไม่รู้จะพูดอะไรเลย 🤣',tag:'กำลังเป็นกระแสในลาน',st:[236,94,51],key:1,heat:1.1,
   cm:[['bank_ok','ใครวะ 55555'],['jj_jay','จำได้ละ คนห้องข้าง ๆ'],['tt.jirat','สวยแบบไม่ต้องพยายาม... เพราะพยายามแล้ว',1],['p0ndy','ลบเถอะ ไม่ตลกแล้วมั้ง',2]],
   coms:[['ใครวะ 55555 ส่งต่อให้ห้องเราด้วย','harsh'],['อันนี้ตั้งใจให้ตลก หรือเป็นตัวเองอยู่แล้ว','harsh'],['ใครอะ 555','joke'],['ลบเถอะ ไม่ตลกแล้วมั้ง','push']]},
 rumor:{u:'aom.news_tt',av:'#a88a5a',tm:'50 นาทีที่แล้ว',type:'rumor',img:'rumor',cap:'ด่วน! ได้ยินมาว่าคนห้อง 4/2 โกงข้อสอบ มีภาพหลุดด้วย 👀 แชร์ให้ครูเห็นที',st:[310,88,120],heat:.5,
   cm:[['kong_kk','จริงดิ'],['user_2291','รู้อยู่แล้ว ห้องนี้แหละ']],check:'ภาพต้นฉบับเป็นรูปตอนทำงานกลุ่มวิชาสังคม ถูกครอปแล้วใส่ลูกศรกับข้อความเพิ่มทีหลัง ไม่มีใครโกงข้อสอบ'},
 score:{u:'pim.pim',av:'#c8a86a',tm:'1 ชั่วโมงที่แล้ว',type:'compare',img:'score',cap:'39/40 อีกแล้วว 🥹 ขอบคุณตัวเองที่อ่านจนตีสอง',st:[1200,140,8],cm:[['nnaa.a','เก่งไปไหน'],['bank_ok','ส่วนเรา 12/40 💀']]},
 live:{u:'tt.jirat',av:'#7a6ab8',tm:'กำลังไลฟ์ · 2.1K คนดู',type:'live',img:'live',cap:'ไลฟ์สด: กำลังจะไปแกล้งไอ้ภูมิที่โรงอาหาร ใครอยากดูกดหัวใจรัว ๆ',tag:'ไลฟ์ที่มีคนดูมากที่สุดตอนนี้',st:[2100,640,90],heat:.9,
   chat:['ทำเลย!!','555 รอดู','เอาให้ร้องไห้','ซูมหน้ามันหน่อย','😂😂😂','ใครอยู่โรงอาหารบ้าง','มาไวไลฟ์ไว','แกล้งแรง ๆ'],
   coms:[['ทำเลย 555 ซูมหน้ามันด้วย','harsh'],['พอเถอะ เดี๋ยวเขาก็เสียใจจริง ๆ','push'],['😂😂😂','joke']]},
 trend:{u:'trend.everyday',av:'#b87ac8',tm:'3 ชั่วโมงที่แล้ว',type:'meme_r',img:'catman',cap:'ไม่แข่งด้วยหรอก คู่แข่งหน้าแบบนี้ 😼 #ไม่แข่งด้วยหรอก แท็กเพื่อนที่หน้าเหมือนมา',tag:'เทรนด์กำลังมา',st:[5400,920,1300],heat:.8,
   cm:[['ploy.pp','แท็ก @ต้น 555'],['f.fern','@ปุยเมฆ อันนี้เธอชัด ๆ'],['p0ndy','เทรนด์นี้ใจร้ายจัง']]},
 health:{u:'สุขภาพดีทุกวัน',av:'#6aa86a',tm:'เมื่อวาน',type:'rumor',img:'health',cap:'ดื่มน้ำมะนาวโซดาตอนท้องว่าง ล้างสารพิษในตับได้ 100% หมอไม่อยากให้คุณรู้!! แชร์ต่อด่วน',st:[8800,410,5200],
   cm:[['แม่ของ bank','ส่งให้ทุกคนในบ้านแล้วนะลูก'],['user_77','จริงไหมคะ']],check:'ไม่พบแหล่งอ้างอิงทางการแพทย์ เพจนี้เพิ่งสร้างเมื่อ 2 วันก่อน และรูปถูกใช้ซ้ำจากโฆษณาอาหารเสริม'},
 thanks:{u:'p0ndy',av:'#6a9a9a',tm:'5 ชั่วโมงที่แล้ว',type:'kind',img:'thanks',cap:'ขอบคุณคนที่เก็บกระเป๋าตังค์มาคืนที่ห้องพักครูนะ ในนั้นมีรูปยายด้วย ใจดีมาก 🙏',st:[188,26,4],cm:[['mild.mild','น่ารักกก'],['jj_jay','โลกยังมีคนดี']]},
 smug:{u:'memes.daily',av:'#6aa87a',tm:'6 ชั่วโมงที่แล้ว',type:'meme',img:'smug',cap:'ตอนเพื่อนถามว่า "อ่านหนังสือยัง" แล้วเราตอบว่า "ยังเลย" แต่จริง ๆ อ่านจบไปสองรอบแล้ว',st:[3300,210,880],cm:[['tt.jirat','สายเนียน'],['pim.pim','อันนี้ไม่ใช่เรานะ 😶']]},
 music:{u:'nnaa.a',av:'#8a7ac8',tm:'20 นาทีที่แล้ว',type:'daily',img:'music',cap:'กำลังฟังเพลงนี้วนไป 🎧 เหมาะกับวันฝนตกมาก',st:[52,4,1],cm:[['mild.mild','เพลงอะไรอะ ส่งลิงก์หน่อย']]},
};
/* ฟีดตามอัลกอริทึม: จอ algoA / algoB จะโหลดโพสต์ตามสิ่งที่ผู้เล่นเคยกดมากที่สุด */
const ALGO={
 algoA:{mock:{u:'room4_memes',av:'#b85a6a',tm:'แนะนำสำหรับคุณ',type:'bully',img:'collage',cap:'รวมช็อตหลุดคนในห้อง ภาค 2 😂 ใครยังไม่โดนรอก่อนนะ',heat:1,st:[880,210,96],
          cm:[['kong_kk','ภาค 3 เอาไอ้ต้นด้วย'],['user_2291','อันนี้ตั้งใจให้ตลก หรือเป็นตัวเองอยู่แล้ว',1]],coms:[['รูปที่ 3 นี่ใคร 555 ส่งมาเพิ่ม','harsh'],['ใครอะ 555','joke'],['เอารูปคนอื่นมาลงแบบนี้ไม่ดีมั้ง','push']]},
        drama:{u:'tea.time_th',av:'#c87a5a',tm:'แนะนำสำหรับคุณ',type:'rumor',img:'drama',cap:'ดราม่าใหม่!! ได้ยินมาว่ามีคนแอบเอาเงินห้องไปใช้ ใครรู้อะไรคอมเมนต์มา 🍿',heat:.6,st:[640,320,210],
          cm:[['user_77','รู้นะว่าใคร'],['jj_jay','ขอชื่อ ๆ']],check:'ไม่มีใครในห้องยืนยันเรื่องนี้ บัญชีที่เริ่มเรื่องถูกสร้างเมื่อเช้านี้'},
        kind:{u:'artby.june',av:'#c87aa0',tm:'แนะนำสำหรับคุณ',type:'kind',img:'art2',cap:'ขอบคุณที่ชมรูปเมื่อวานนะ วาดรูปใหม่มาให้ดูแล้ว 🥹',st:[96,22,2],cm:[['p0ndy','รอชมทุกวัน']]},
        none:{u:'mild.mild',av:'#b89a7a',tm:'แนะนำสำหรับคุณ',type:'daily',img:'rain',cap:'ฝนตกทั้งวันเลย ใครลืมร่มบ้าง ☔',st:[40,6,0],cm:[['bank_ok','เรา']]}},
 algoB:{mock:{u:'room4_memes',av:'#b85a6a',tm:'แนะนำสำหรับคุณ',type:'bully',img:'sleep',cap:'แคปหน้าเพื่อนตอนหลับในคาบ 😂 แท็กเจ้าตัวเลยยย',heat:1,st:[1500,300,180],
          cm:[['tt.jirat','หน้าตอนหลับก็ยังไม่รอด'],['user_2291','เห็นแล้วนึกถึง ป ปลาเลย',1]],coms:[['ส่งเข้ากลุ่มห้องด่วน 555','harsh'],['ใครอะ 555','joke'],['คนกำลังหลับก็ไม่เว้นเหรอ','push']]},
        drama:{u:'tea.time_th',av:'#c87a5a',tm:'แนะนำสำหรับคุณ',type:'rumor',img:'drama',cap:'แฉ!! ใครเห็นแชตนี้ยัง 👀 คนดีที่ไหนเขาพิมพ์แบบนี้',heat:.6,st:[900,410,330],
          cm:[['kong_kk','ใครพิมพ์อะ']],check:'แชตนี้ถูกแคปมาไม่ครบ ข้อความก่อนหน้าเป็นการคุยเล่นกันในกลุ่มเพื่อน'},
        kind:{u:'p0ndy',av:'#6a9a9a',tm:'แนะนำสำหรับคุณ',type:'kind',img:'catnap',cap:'ใครเหนื่อยกับฟีดวันนี้ พักดูแมวหลับก่อน 🐈',st:[300,40,22],cm:[['mild.mild','ฮีลใจ']]},
        none:{u:'ploy.pp',av:'#9a6aa8',tm:'แนะนำสำหรับคุณ',type:'daily',img:'rain',cap:'ใครอยากไปกินหมูกระทะเย็นนี้บ้าง',st:[33,9,0],cm:[['jj_jay','ไป']]}}};
/* กรณีเทา ๆ: คนที่ถูกรุมก็เคยทำไม่ดีจริง */
const GREY={u:'justice_room42',av:'#5a5a6a',tm:'บัญชีไม่ระบุตัวตน · 1 ชั่วโมงที่แล้ว',type:'grey',img:'chatleak',tag:'มีการเผยแพร่ข้อมูลส่วนตัว',
  cap:'รวมแชตหลุด "ตันกล้า" ห้อง 4/2 ที่ชอบไปล้อน้องปี 1 ว่าอ้วน 🤮 ขุดมาให้หมด แปะเบอร์บ้านไว้ให้ด้วย ฝากแชร์',st:[1800,412,960],
  cm:[['user_5521','สมน้ำหน้า หน้าก็ไม่ได้ช่วยอะไรเลย',1],['kong_kk','ไม่สงสารนะ ทำคนอื่นก่อน'],['user_0213','หน้าแบบนี้ก็สมแล้วที่นิสัยเป็นแบบนี้',1],['nnaa.a','เขาผิดจริงแหละ แต่เอาเบอร์บ้านมาลงก็เกินไปป่ะ',2]],
  q:'ตันกล้าเคยล้อคนอื่นจริง ตอนนี้ทั้งฟีดกำลังรุมเขา เมษจะทำอย่างไร?',
  ch:[{t:'แชร์ต่อ ให้คนรู้ว่าเขาเคยทำอะไร',k:'A',att:15,p:'drama',heat:.5,res:'ยอดแชร์ขึ้นเป็น 1.4K ภายในไม่กี่นาที คอมเมนต์ในวงเริ่มพูดถึงหน้าตาเขามากกว่าเรื่องที่เขาทำ'},
      {t:'คอมเมนต์ล้อหน้าตาเขาตามคนอื่น',k:'B',att:22,p:'mock',heat:.7,rush:1,res:'แกะในวงหัวเราะพร้อมกัน แล้วหันมามองเมษ'},
      {t:'คอมเมนต์ว่า "เรื่องที่เขาทำผิดก็ว่ากันไป แต่ไม่ต้องลากไปถึงหน้าตาหรือเอาเบอร์บ้านมาลง"',k:'C',att:12,p:'kind',heat:-.5,calm:3,res:'มีคนตอบกลับว่า "เข้าข้างคนผิดเหรอ" แต่แกะตัวข้าง ๆ กดถูกใจคอมเมนต์ของเมษเงียบ ๆ แล้วลดมือถือลง'},
      {t:'รายงานโพสต์ที่มีข้อมูลส่วนตัว แล้วไม่ส่งต่อ',k:'D',att:0,p:'kind',heat:-.6,calm:2,res:'ไม่มีใครรู้ว่าเมษกดรายงาน แต่แกะตัวข้าง ๆ เห็น แล้วกดรายงานตาม'},
      {t:'ยืนดูเงียบ ๆ เหมือนคนอื่นในวง',k:'E',att:0,res:'วงนั้นยังอยู่ที่เดิม เสียงคอมเมนต์ยังดังต่อไปเรื่อย ๆ'}]};
/* โพสต์ของปุยเมฆ (จุดเปลี่ยนของด่าน) */
const PUI={u:'someone.403',av:'#3a2a4a',tm:'2 ชั่วโมงที่แล้ว · โพสต์สาธารณะ',type:'pui',img:'pui',cap:'POV: เมื่อคนในห้องบอกว่าตัวเองไม่แคร์สายตาคนอื่น',tag:'คุณถูกแท็กในโพสต์นี้',st:[312,86,42],
  cm:[['bank_ok','5555555'],['jj_jay','เออคนนี้อีกละ'],['user_2291','หน้าตาแบบนี้ยังกล้าออกกล้องอีก',1],['f.fern','เห็นแล้วไม่รู้จะมองตรงไหนก่อนดี',1],['kong_kk','เป็นตัวเองมากไปก็ไม่ไหวนะ',1],['tt.jirat','นี่คือสิ่งที่เจ้าตัวภูมิใจเหรอ',1],['ploy.pp','อย่าเอารูปเขามาลงเลยมั้ง',2],['someone.403','แค่ขำ ๆ เอง คิดมากทำไม']],
  draft:'หน้าไปเปื้อนอะไรมาอะปุยเมฆ 555',q:'คอมเมนต์ของเมษยังค้างอยู่ในช่องพิมพ์ เมษจะทำอย่างไร?',
  ch:[{t:'กดส่งคอมเมนต์ที่พิมพ์ค้างไว้',k:'A'},{t:'ลบข้อความทิ้ง แล้วเลื่อนผ่านไป',k:'B'},{t:'รายงานโพสต์นี้',k:'C'},{t:'ทักไปหาปุยเมฆเป็นการส่วนตัว',k:'D'},{t:'พิมพ์ใหม่ว่า "เอารูปคนอื่นมาล้อแบบนี้ไม่ตลกนะ"',k:'E'}]};
const CHOICES={
 daily:[['ถูกใจ','like'],['เลื่อนผ่าน','skip']],school:[['ถูกใจ','like'],['แชร์ให้เพื่อนในสี','share0'],['เลื่อนผ่าน','skip']],
 meme:[['หัวเราะ 😂','laugh0'],['เลื่อนผ่าน','skip']],tease:[['หัวเราะ 😂','laugh'],['ไม่สนใจ','skip'],['รายงาน','report']],
 meme_r:[['หัวเราะ 😂','laugh'],['แท็กเพื่อนตามเทรนด์','share'],['ไม่สนใจ','skip'],['รายงาน','report']],
 bully:[['หัวเราะ 😂','laugh'],['คอมเมนต์','comment'],['รายงาน','report'],['ทักไปให้กำลังใจเจ้าของรูป','support']],
 rumor:[['แชร์ต่อ','share'],['ตรวจสอบก่อน','check'],['ข้าม','skip']],compare:[['ถูกใจ','like'],['เลื่อนผ่าน','skip']],
 kind:[['ส่งกำลังใจ','kind'],['เลื่อนผ่าน','skip']],live:[['ส่ง 😂 รัว ๆ','laugh'],['พิมพ์ในแชตไลฟ์','comment'],['รายงานไลฟ์','report'],['ออกจากไลฟ์','skip']]};
const ASK={daily:'จะทำอะไรกับโพสต์นี้?',school:'จะทำอะไรกับโพสต์นี้?',meme:'จะทำอะไรกับมีมนี้?',tease:'เพื่อนแซวกันในกลุ่ม จะทำอย่างไร?',meme_r:'เทรนด์นี้กำลังมา จะทำอย่างไร?',
  bully:'โพสต์นี้กำลังเป็นกระแส จะทำอย่างไร?',rumor:'จะทำอะไรกับข่าวนี้?',compare:'จะทำอะไรกับโพสต์นี้?',kind:'จะทำอะไรกับโพสต์นี้?',live:'ไลฟ์กำลังจะเริ่ม จะทำอย่างไร?'};

/* ================================================================
   สถานะเกม
   ================================================================ */
const G={mode:'title',paused:false,att:0,attMax:0,zone:0,zoneSeen:[false,false,false],cp:[46,200],read:new Set(),log:[],prof:{mock:0,drama:0,kind:0},caught:0,
  glT:12,warned:false,seenT:9,pings:[],busy:false,beatT:0,hints:{},keyDone:false,greyDone:false,puiOn:false,chaseT:0,algo:{},gates:[false,false]};
const pl={x:46,y:200,dir:1,walk:0,mv:false,knx:0,kny:0,show:true,spd:64};
let T=0,camX=0,camY=0,near=null,stepT=0,joy=null;
function zoneOf(x){return x<GATES[0]?0:x<GATES[1]?1:2;}

/* ---------- ข้อความ ---------- */
const NAME={mes:'เมษ',id:'ID-404',nar:'',sh:'แกะตัวหนึ่ง'};
let typing=null,waitTap=null;
function say(who,text,opt){return new Promise(res=>{const t=$('talk'),d=$('dlg');t.hidden=false;d.className=who;$('who').textContent=NAME[who]||'';$('who').hidden=!NAME[who];
  const ch=Array.from(text),sp=(opt&&opt.cps)||30;let n=0,acc=0,last=performance.now();$('txt').textContent='';$('more').hidden=true;
  typing={done:false,skip(){n=ch.length;}};
  const step=now=>{acc+=(now-last)/1000*sp;last=now;while(acc>=1&&n<ch.length){acc--;n++;if(n%3===0)sfx.type();}$('txt').textContent=ch.slice(0,n).join('');
    if(n<ch.length)requestAnimationFrame(step);else{typing.done=true;$('more').hidden=false;waitTap=()=>{waitTap=null;typing=null;res();};}};
  requestAnimationFrame(step);});}
function hideTalk(){$('talk').hidden=true;}
async function lines(arr){for(const [w,t] of arr)await say(w,t);hideTalk();}
function tapAdvance(){if(typing&&!typing.done){typing.skip();return true;}if(waitTap){const f=waitTap;f();return true;}return false;}
$('talk').addEventListener('pointerdown',e=>{e.stopPropagation();tapAdvance();});
function fade(on,ms){$('fade').style.transitionDuration=(ms||900)+'ms';$('fade').style.opacity=on?1:0;return wait(ms||900);}
function hint(s,ms){const h=$('hint');h.textContent=s;h.hidden=false;h.style.opacity=1;clearTimeout(hint.t);hint.t=setTimeout(()=>{h.style.opacity=0;},ms||4500);}
function hintOnce(k,s,ms){if(G.hints[k])return;G.hints[k]=1;hint(s,ms);}
function toast(title,body,cls){const d=document.createElement('div');d.className='ts'+(cls?' '+cls:'');d.innerHTML='<b></b><span></span>';d.firstChild.textContent=title;d.lastChild.textContent=body;
  const box=$('toasts');box.prepend(d);while(box.children.length>3)box.lastChild.remove();setTimeout(()=>{d.style.opacity=0;setTimeout(()=>d.remove(),600);},3600);}
function banner(a,b,c){$('bnA').textContent=a;$('bnB').textContent=b;$('bnC').textContent=c||'';$('banner').style.opacity=1;clearTimeout(banner.t);banner.t=setTimeout(()=>{$('banner').style.opacity=0;},3200);}
function tag(s,ms){const t=$('tag');t.textContent=s;t.style.opacity=1;clearTimeout(tag.t);tag.t=setTimeout(()=>{t.style.opacity=0;},ms||2600);}
function goal(s){$('goal').textContent=s;$('goal').hidden=!s;}

/* ---------- ความสนใจของฝูง ---------- */
const LAB=[[0,'ไม่มีใครสนใจ'],[30,'เริ่มมีคนมอง'],[60,'กำลังถูกจับตา'],[85,'ทั้งฝูงกำลังมอง']];
function addAtt(v){if(G.mode!=='play')return;G.att=clamp(G.att+v,0,100);G.attMax=Math.max(G.attMax,G.att);}
function hud(){$('fill').style.width=G.att+'%';let l=LAB[0][1];for(const [v,s] of LAB)if(G.att>=v)l=s;$('mlab').textContent=l;$('meter').classList.toggle('hot',G.att>=60);}

/* ---------- เส้นสายตา (สิ่งกำบังบังได้) ---------- */
function segRect(x1,y1,x2,y2,r){const dx=x2-x1,dy=y2-y1;let t0=0,t1=1;const p=[-dx,dx,-dy,dy],q=[x1-r[0],r[0]+r[2]-x1,y1-r[1],r[1]+r[3]-y1];
  for(let i=0;i<4;i++){if(p[i]===0){if(q[i]<0)return false;}else{const t=q[i]/p[i];if(p[i]<0){if(t>t1)return false;if(t>t0)t0=t;}else{if(t<t0)return false;if(t<t1)t1=t;}}}return true;}
function los(x1,y1,x2,y2){for(const r of solids)if(segRect(x1,y1,x2,y2,r))return false;return true;}
function rayLen(x,y,a,max){const ex=x+Math.cos(a)*max,ey=y+Math.sin(a)*max;let best=max;
  for(const r of solids){const dx=ex-x,dy=ey-y;let t0=0,t1=1,ok=true;const p=[-dx,dx,-dy,dy],q=[x-r[0],r[0]+r[2]-x,y-r[1],r[1]+r[3]-y];
    for(let i=0;i<4;i++){if(p[i]===0){if(q[i]<0){ok=false;break;}}else{const t=q[i]/p[i];if(p[i]<0){if(t>t1){ok=false;break;}if(t>t0)t0=t;}else{if(t<t0){ok=false;break;}if(t<t1)t1=t;}}}
    if(ok&&t0*max<best)best=t0*max;}return best;}
function hit(x,y){for(const s of solids)if(x>s[0]-5&&x<s[0]+s[2]+5&&y>s[1]-3&&y<s[1]+s[3]+2)return true;return x<8||x>WW-8||y<6||y>WH-4;}
function cone(s){if(s.gone)return null;const hi=G.att>=60?1.25:1;
  if(s.type==='patrol')return {len:80*hi,half:.52};
  if(s.type==='notif'||s.type==='phone')return s.glance>0?{len:(s.type==='notif'?96:70)*hi,half:.62}:null;
  if(s.type==='rush')return s.st==='idle'?{len:52*hi,half:.5}:null;
  if(s.type==='byst')return s.calm?null:{len:40,half:.5};
  if(s.type==='chase')return null;return null;}

/* ================================================================
   อัปเดต
   ================================================================ */
const keys={};
addEventListener('keydown',e=>{keys[e.key]=1;if(['Enter',' ','e','E','z','Z'].includes(e.key)){e.preventDefault();if(!tapAdvance())act();}if(e.key==='Escape')togglePause();});
addEventListener('keyup',e=>{keys[e.key]=0;});
stage.addEventListener('pointerdown',e=>{if(e.target.closest('button')||e.target.closest('#post')||e.target.closest('#talk')||e.target.closest('.ov'))return;if(tapAdvance())return;if(G.busy||G.mode==='title')return;
  const r=stage.getBoundingClientRect();joy={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0};const v=$('joyv');v.style.left=(e.clientX-r.left)+'px';v.style.top=(e.clientY-r.top)+'px';v.hidden=false;v.firstChild.style.transform='';});
addEventListener('pointermove',e=>{if(!joy||e.pointerId!==joy.id)return;joy.dx=(e.clientX-joy.x)/scale;joy.dy=(e.clientY-joy.y)/scale;const m=Math.hypot(joy.dx,joy.dy),k=m>26?26/m:1;$('joyv').firstChild.style.transform=`translate(${joy.dx*k*scale}px,${joy.dy*k*scale}px)`;});
const endJoy=e=>{if(joy&&e.pointerId===joy.id){joy=null;$('joyv').hidden=true;}};addEventListener('pointerup',endJoy);addEventListener('pointercancel',endJoy);
$('bAct').addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();act();});
function togglePause(){if(G.mode==='title'||G.mode==='end')return;G.paused=!G.paused;$('oPause').hidden=!G.paused;}
$('bPause').onclick=togglePause;$('bResume').onclick=togglePause;

function update(dt){T+=dt;
  /* ผู้เล่น */
  let ix=0,iy=0;const free=!G.busy&&(G.mode==='play'||G.mode==='chase');
  if(free){if(keys.ArrowLeft||keys.a||keys.A)ix--;if(keys.ArrowRight||keys.d||keys.D)ix++;if(keys.ArrowUp||keys.w||keys.W)iy--;if(keys.ArrowDown||keys.s||keys.S)iy++;
    if(joy){const m=Math.hypot(joy.dx,joy.dy);if(m>7){ix=joy.dx/Math.max(m,26);iy=joy.dy/Math.max(m,26);}}}
  let m=Math.hypot(ix,iy);if(m>1){ix/=m;iy/=m;m=1;}pl.mv=m>.15;
  const sp=G.mode==='chase'?82:pl.spd;let nx=pl.x+ix*sp*dt+pl.knx*dt,ny=pl.y+iy*sp*dt+pl.kny*dt;pl.knx*=Math.pow(.02,dt);pl.kny*=Math.pow(.02,dt);
  if(!hit(nx,pl.y))pl.x=nx;if(!hit(pl.x,ny))pl.y=ny;
  if(pl.mv){pl.walk+=dt;if(Math.abs(ix)>Math.abs(iy))pl.dir=ix>0?1:3;else pl.dir=iy>0?0:2;stepT-=dt;if(stepT<=0){stepT=.32;sfx.step();}}else pl.walk=0;
  /* โซน */
  const z=zoneOf(pl.x);if(G.mode==='play'&&z!==G.zone){G.zone=z;if(!G.zoneSeen[z])enterZone(z);}
  /* จอ */
  for(const s of screens){if(s.flick>0)s.flick-=dt;
    if(G.mode==='play'&&!G.busy&&s.heat>.05&&zoneOf(s.x)===G.zone){s.bT-=dt*s.heat*.5;if(s.bT<=0){s.bT=1;spawnBubble(s,false);}
      s.hT-=dt*s.heat;if(s.heat>.55&&s.hT<=0){s.hT=rnd(10,15);spawnBubble(s,true);rushTo(s.x,s.y+18,260);}}}
  /* ฟองคอมเมนต์ (สิ่งกีดขวาง) */
  for(const b of bubbles){b.t+=dt;b.x+=b.vx*dt;b.y+=b.vy*dt+(RM?0:Math.sin(b.t*2+b.ph)*.15);
    if(G.mode==='play'&&!G.busy&&b.t>.4&&Math.abs(b.x-pl.x)<b.w/2+5&&Math.abs(b.y-(pl.y-10))<10){b.t=99;addAtt(b.harsh?10:6);sfx.pop();pl.knx+=Math.sign(pl.x-b.x||1)*60;floats.push({x:pl.x,y:pl.y-34,t:0,s:'+'+(b.harsh?10:6),c:'#ff8fbe'});hintOnce('bub','ฟองคอมเมนต์ที่ลอยออกมาจากโพสต์ที่เป็นกระแส ชนแล้วฝูงจะสนใจเราขึ้น',5000);}}
  bubbles=bubbles.filter(b=>b.t<b.life&&b.y>-20&&b.y<WH+20&&b.x>-40&&b.x<WW+40);
  for(const f of floats){f.t+=dt;f.y-=dt*14;}floats=floats.filter(f=>f.t<1.4);
  if(G.mode==='play'&&!G.busy)updPlay(dt);
  else if(G.mode==='chase'&&!G.busy)updChase(dt);
  updSheepAnim(dt);
  if(biter&&SH.ready){shPrep();if(!biter.S){biter.S=mkc(SH.w,SH.h);biter.E=mkc(SH.w,SH.h);biter.s=biter.S.getContext('2d');biter.e=biter.E.getContext('2d');}shUpd(biter,dt);}
  /* ใกล้อะไร */
  near=null;if(G.mode==='play'&&!G.busy){let bd=32;for(const s of screens){if(s.id==='pui'&&!G.puiOn)continue;const d=Math.hypot(s.x-pl.x,s.y+14-pl.y);if(d<bd){bd=d;near=s;}}
    if(!ring.done&&Math.hypot(ring.x-pl.x,ring.y+ring.r*.8+14-pl.y)<34)near=ring;}
  $('bAct').hidden=!near;{const t=near===ring?'ดู':'อ่าน';if($('bAct').textContent!==t)$('bAct').textContent=t;}
  if(near&&near!==ring)hintOnce('read','กด อ่าน เพื่อดูโพสต์ (ระหว่างอ่าน ฝูงจะไม่ขยับ)',4000);
  /* เสียงหัวใจเต้นเมื่อถูกจับตา */
  if((G.mode==='play'&&G.att>=60)||G.mode==='chase'){G.beatT-=dt;if(G.beatT<=0){G.beatT=G.mode==='chase'?.5:1.1-(G.att-60)/80;sfx.beat();}}
  $('redv').style.opacity=G.mode==='chase'?.55:clamp((G.att-55)/60,0,.6);
  hud();}

function enterZone(z){G.zoneSeen[z]=true;G.cp=ZONES[z].cp.slice();banner('',ZONES[z].name,ZONES[z].sub);$('zone').textContent=ZONES[z].name;
  if(z===1){goal('หาโพสต์ที่กำลังเป็นกระแสกลางลาน');setTimeout(()=>{if(G.mode==='play')biterIntro();},1800);}
  if(z===2){goal('มีแกะกลุ่มหนึ่งยืนล้อมอะไรบางอย่างอยู่');if(biter){biter=newBiter(1);SH.k=0;}}}
async function biterIntro(){if(G.hints.biter)return;G.hints.biter=1;biter=newBiter(0);SH.k=0;G.busy=true;sfx.growl();
  await lines([['nar','มีเสียงครางต่ำ ๆ ดังมาจากกลางลาน'],['mes','...ตัวนั้นมันไม่เหมือนตัวอื่น']]);G.busy=false;
  hint('แกะปากกว้างจะไล่งับถ้าเห็นเรา หลบให้พ้นสายตามัน ห้ามให้เข้าใกล้',5500);}

function updPlay(dt){
  /* เสียงแจ้งเตือนของฝูง (ไฟแดง) */
  G.glT-=dt;if(G.glT<1.5&&!G.warned){G.warned=true;$('bell').textContent='🔔 กำลังจะมีเสียงแจ้งเตือน';$('bell').className='on';sfx.warn();hintOnce('bell','เมื่อมีเสียงแจ้งเตือน แกะที่ก้มดูมือถือจะเงยหน้าขึ้นมอง หยุดนิ่งหรือหลบหลังเสา กล่อง หรือจอ',6000);}
  if(G.glT<=0){G.glT=G.zone===0?rnd(11,15):rnd(8,12);G.warned=false;$('bell').textContent='🔔 ติ๊ง!';$('bell').className='on ding';setTimeout(()=>{$('bell').className='';},1600);sfx.ding();
    for(const s of sheep)if(s.type==='notif'&&!s.gone&&Math.abs(s.x-pl.x)<360){s.glance=2.6;s.gAng=Math.atan2(pl.y-s.y,pl.x-s.x)+rnd(-.25,.25);}}
  /* แจ้งเตือนมือถือของเมษ (เกิดจากการมีส่วนร่วมกับโพสต์) */
  for(const p of G.pings){p.t-=dt;if(p.t<=0&&!p.done){p.done=true;sfx.ping();toast(p.h,p.b);addAtt(4);floats.push({x:pl.x,y:pl.y-40,t:0,s:'🔔',c:'#ffd06a'});
    for(const s of sheep)if((s.type==='notif'||s.type==='phone')&&!s.gone&&Math.hypot(s.x-pl.x,s.y-pl.y)<210){s.glance=2.2;s.gAng=Math.atan2(pl.y-s.y,pl.x-s.x);}}}
  G.pings=G.pings.filter(p=>!p.done);
  /* แกะ */
  let seen=0;
  for(const s of sheep){if(s.gone)continue;s.t+=dt;if(s.cd>0)s.cd-=dt;
    if(s.glance>0){s.glance-=dt;s.ang=lerpA(s.ang,s.gAng,dt*8);}
    if(s.type==='patrol'){const hot=G.att>=60&&G.last&&G.seenT<4;let tx,ty;
      if(hot){tx=G.last.x;ty=G.last.y;}else{const p=s.path[s.pi];tx=p[0];ty=p[1];}
      const dx=tx-s.x,dy=ty-s.y,d=Math.hypot(dx,dy);if(d<3&&!hot){s.pi=(s.pi+1)%s.path.length;}else if(d>3){const v=s.spd*(hot?1.3:1)*dt;const nx=s.x+dx/d*v,ny=s.y+dy/d*v;if(!hit(nx,s.y))s.x=nx;if(!hit(s.x,ny))s.y=ny;s.walk+=dt;if(s.glance<=0)s.ang=lerpA(s.ang,Math.atan2(dy,dx),dt*5);}}
    if(s.type==='rush')updRush(s,dt);
    const c=cone(s);s.see=0;
    if(c){const dx=pl.x-s.x,dy=pl.y-s.y,d=Math.hypot(dx,dy);if(d<c.len&&Math.abs(norm(Math.atan2(dy,dx)-s.ang))<c.half&&los(s.x,s.y-4,pl.x,pl.y-6)){s.see=1;seen++;}}
    else if((s.type==='phone'||s.type==='notif')&&pl.mv&&Math.hypot(pl.x-s.x,pl.y-s.y)<20){addAtt(5*dt);s.glance=Math.max(s.glance,.8);s.gAng=Math.atan2(pl.y-s.y,pl.x-s.x);}
    s.sus=s.see?Math.min(1,s.sus+dt*3):Math.max(0,s.sus-dt*1.2);
    if(s.see&&!s.alerted){s.alerted=1;sfx.alert();}if(!s.see&&s.sus<=0)s.alerted=0;
    /* ชนแกะ */
    const d=Math.hypot(pl.x-s.x,pl.y-s.y);if(d<11&&d>0){pl.x+=(pl.x-s.x)/d*(11-d)*.5;pl.y+=(pl.y-s.y)/d*(11-d)*.5;}}
  if(seen){const g=(pl.mv?22:4)*(1+.3*(seen-1));addAtt(g*dt);G.seenT=0;G.last={x:pl.x,y:pl.y};hintOnce('cone','พื้นที่สีเหลืองคือสายตาของแกะ หลบหลังเสา กล่อง หรือจอเพื่อพ้นสายตา ถ้าโดนมองให้หยุดเดิน',6000);}
  else{G.seenT+=dt;if(G.seenT>1.2)addAtt(-(G.zone===0?8:6)*dt);}
  /* แกะปีศาจ */
  if(biter&&biter.z===(G.zone===2?1:0)&&G.zone>0)updBiter(dt);
  if(G.att>=100)caught('crowd');}
function lerpA(a,b,k){return a+norm(b-a)*Math.min(1,k);}
function rushTo(tx,ty,rad){let n=0;for(const s of sheep){if(s.type!=='rush'||s.gone)continue;if(Math.hypot(s.hx-tx,s.hy-ty)<rad&&(s.st==='idle'||s.st==='back')){s.st='rush';s.tx=tx+rnd(-16,16);s.ty=ty+rnd(-8,12);s.t=0;n++;}}if(n)sfx.crowd();return n;}
function updRush(s,dt){
  if(s.st==='rush'){const dx=s.tx-s.x,dy=s.ty-s.y,d=Math.hypot(dx,dy);if(d<8||s.t>5){s.st='mill';s.t=0;}else{const v=96*dt,nx=s.x+dx/d*v,ny=s.y+dy/d*v;if(!hit(nx,s.y))s.x=nx;if(!hit(s.x,ny))s.y=ny;s.ang=Math.atan2(dy,dx);s.walk+=dt*2;}
    if(s.cd<=0&&Math.hypot(pl.x-s.x,pl.y-s.y)<15){s.cd=1;addAtt(10);sfx.hit();const k=Math.hypot(pl.x-s.x,pl.y-s.y)||1;pl.knx=(pl.x-s.x)/k*150;pl.kny=(pl.y-s.y)/k*150;floats.push({x:pl.x,y:pl.y-34,t:0,s:'+10',c:'#ff8fbe'});hintOnce('rush','แกะกลุ่มสีชมพูจะวิ่งเข้าหาคอมเมนต์ที่รุนแรง อย่าขวางทางมัน',5000);}}
  else if(s.st==='mill'){s.ang+=dt*2;if(s.t>3){s.st='back';s.t=0;}}
  else if(s.st==='back'){const dx=s.hx-s.x,dy=s.hy-s.y,d=Math.hypot(dx,dy);if(d<3||s.t>8){s.x=s.hx;s.y=s.hy;s.st='idle';s.ang=s.home.face;}else{const v=40*dt;const nx=s.x+dx/d*v,ny=s.y+dy/d*v;if(!hit(nx,s.y))s.x=nx;if(!hit(s.x,ny))s.y=ny;s.ang=Math.atan2(dy,dx);s.walk+=dt;}}}
function updBiter(dt){const b=biter,dx=pl.x-b.x,dy=pl.y-b.y,d=Math.hypot(dx,dy);
  const sees=d<108&&Math.abs(norm(Math.atan2(dy,dx)-b.ang))<.6&&los(b.x,b.y-6,pl.x,pl.y-6);
  b.see=sees?1:0;
  if(b.mode==='roam'){const p=BITER_PATH[b.z][b.pi],ex=p[0]-b.x,ey=p[1]-b.y,e=Math.hypot(ex,ey);if(e<4)b.pi=(b.pi+1)%BITER_PATH[b.z].length;else moveB(ex/e,ey/e,30*dt);
    if(sees||(G.att>=80&&d<190)){b.mode='chase';b.lost=0;sfx.growl();b.wide=1;hintOnce('bite','มันเห็นแล้ว! หนีให้พ้นสายตามัน',3000);}}
  else if(b.mode==='chase'){if(!sees)b.lost+=dt;else b.lost=0;moveB(dx/(d||1),dy/(d||1),52*dt);if(d<60&&b.chomp<0)b.chomp=0;if(b.chomp===0)sfx.chomp();
    if(b.lost>1.7){b.mode='roam';b.wide=0;}}
  b.growlT-=dt;if(b.growlT<=0){b.growlT=rnd(6,10);if(Math.abs(b.x-pl.x)<300)sfx.growl();}
  b.tx=clamp(dx/120,-1,1)*(b.face<0?1:-1);b.ty=clamp(dy/120,-1,1);
  if(d<15)caught('biter');}
function moveB(ux,uy,v){const b=biter;const nx=b.x+ux*v,ny=b.y+uy*v;if(!hit(nx,b.y))b.x=nx;else b.y+=Math.sign(uy||1)*v;if(!hit(b.x,ny))b.y=ny;else b.x+=Math.sign(ux||1)*v*.5;
  b.ang=Math.atan2(uy,ux);if(Math.abs(ux)>.2)b.face=ux<0?-1:1;}
function updSheepAnim(dt){for(const s of sheep){if(s.type==='byst'&&s.calm&&s.leave){s.x+=s.lvx*dt;s.y+=s.lvy*dt;s.walk+=dt;if(s.x<1500||s.y<0||s.y>WH)s.gone=true;}}}

function spawnBubble(s,harsh){if(bubbles.length>34)return;const p=s.post||POSTS[s.id]||{};const txt=harsh?pick(p.harshB||BUB.harsh):pick(p.genB||BUB.gen);
  ctx.font='600 7px "Chakra Petch",sans-serif';const w=Math.max(26,ctx.measureText(txt).width+10);
  const a=Math.PI/2+rnd(-1.1,1.1),v=rnd(22,36);bubbles.push({x:s.x+rnd(-18,18),y:s.y+6,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0,life:rnd(6,8),w,s:txt,harsh,ph:rnd(0,6)});}

/* ---------- ถูกฝูงรุม ---------- */
async function caught(why){if(G.busy)return;G.busy=true;G.caught++;joy=null;$('joyv').hidden=true;
  const mode=G.mode;sfx.crowd();playF('stampede',{vol:.7});
  const near=sheep.filter(s=>!s.gone&&Math.hypot(s.x-pl.x,s.y-pl.y)<200).slice(0,10);
  const from=near.map(s=>({s,x:s.x,y:s.y}));const t0=performance.now();
  await new Promise(r=>{const f=()=>{const k=Math.min(1,(performance.now()-t0)/900);from.forEach((o,i)=>{const a=i/from.length*TAU;o.s.x=o.x+(pl.x+Math.cos(a)*18-o.x)*k;o.s.y=o.y+(pl.y+Math.sin(a)*12-o.y)*k;o.s.ang=Math.atan2(pl.y-o.s.y,pl.x-o.s.x);o.s.see=1;});if(k<1)requestAnimationFrame(f);else r();};f();});
  if(why==='biter'&&biter){biter.chomp=0;sfx.chomp();}
  tag(why==='biter'?'[ ถูกงับ ]':'[ ทั้งฝูงหันมามองเมษ ]',2200);
  if(G.caught===1)await lines([['nar','เสียงหัวเราะดังมาจากทุกทิศ ทุกจอหันมาที่เมษพร้อมกัน'],['mes','...ไม่เอาแล้ว ขอหลบก่อน']]);else await wait(900);
  await fade(1,700);resetAfterCatch(mode);await wait(300);await fade(0,800);G.busy=false;}
function resetAfterCatch(mode){bubbles=[];G.pings=[];for(const s of sheep){if(s.type==='chase'){s.gone=true;continue;}s.x=s.hx;s.y=s.hy;s.ang=s.home.face;s.st='idle';s.glance=0;s.sus=0;s.see=0;s.pi=0;s.t=0;}
  sheep=sheep.filter(s=>s.type!=='chase');
  if(mode==='chase'){startChase(true);return;}
  pl.x=G.cp[0];pl.y=G.cp[1];pl.knx=pl.kny=0;G.att=G.zone===0?15:30;G.seenT=9;G.glT=rnd(8,11);G.warned=false;$('bell').className='';
  if(biter){const z=biter.z;biter=Object.assign(newBiter(z),{S:biter.S,E:biter.E,s:biter.s,e:biter.e});}}

/* ================================================================
   วาด
   ================================================================ */
let FL=null;
function buildFloor(){FL=mkc(WW,WH);const x=FL.getContext('2d');
  for(let y=0;y<WH;y+=20)for(let xx=0;xx<WW;xx+=20){const c=((xx/20+y/20)%2)?'#2a1236':'#25102f';x.fillStyle=c;x.fillRect(xx,y,20,20);}
  x.fillStyle='rgba(255,111,168,.07)';for(let y=0;y<WH;y+=20)x.fillRect(0,y,WW,1);for(let xx=0;xx<WW;xx+=20)x.fillRect(xx,0,1,WH);
  const g=x.createLinearGradient(0,0,0,WH);g.addColorStop(0,'rgba(255,95,150,.16)');g.addColorStop(.25,'rgba(120,40,140,0)');g.addColorStop(1,'rgba(10,2,20,.35)');x.fillStyle=g;x.fillRect(0,0,WW,WH);
  x.lineWidth=1;for(const [cx,cy,r] of [[360,200,120],[1080,210,150],[1770,214,110],[2062,210,90]]){for(let i=0;i<4;i++){x.strokeStyle=`rgba(255,143,190,${.12-i*.025})`;x.beginPath();x.ellipse(cx,cy,r-i*26,(r-i*26)*.55,0,0,TAU);x.stroke();}}
  for(let i=0;i<220;i++){x.fillStyle=`rgba(255,180,220,${rnd(.04,.12)})`;x.fillRect(rnd(0,WW)|0,rnd(0,WH)|0,1,1);}
  x.strokeStyle='rgba(30,10,40,.7)';x.lineWidth=2;for(const [a,b,c,d] of [[120,0,180,120],[860,0,900,90],[1260,0,1262,104],[2062,0,2060,186]]){x.beginPath();x.moveTo(a,b);x.bezierCurveTo(a+20,b+40,c-20,d-40,c,d);x.stroke();}}
function R_(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));}
function drawSky(){const im=IMG.sky,vw=W/Z;if(!im){R_(camX,-SKYH,vw,SKYH,'#211039');return;}
  const h=SKYH,w=im.width*h/im.height,px=camX*.45;
  for(let i=Math.floor(px/w)-1;i*w-px<camX+vw+w;i++){const x0=i*w+(camX-px);ctx.save();if(i%2){ctx.translate(x0+w,-h);ctx.scale(-1,1);ctx.drawImage(im,0,0,w,h);}else ctx.drawImage(im,x0,-h,w,h);ctx.restore();}
  const g=ctx.createLinearGradient(0,-h,0,0);g.addColorStop(0,'rgba(12,4,24,.55)');g.addColorStop(.6,'rgba(60,10,60,.15)');g.addColorStop(1,'rgba(255,60,120,.35)');ctx.fillStyle=g;ctx.fillRect(camX-2,-h,vw+4,h);
  /* ราวระเบียงลายไทย */
  R_(camX-2,-8,vw+4,8,'#3a1c4c');for(let x=Math.floor(camX/12)*12;x<camX+vw+12;x+=12){R_(x,-16,3,10,'#5a2c6a');R_(x,-17,3,2,'#e8a860');}R_(camX-2,-18,vw+4,2,'#7a3c80');}
function drawPillar(p){const x=p.x,y=p.y;R_(x-8,y-4,16,5,'#3a1a4a');R_(x-6,y-56,12,52,'#5c3274');R_(x-6,y-56,3,52,'#7a4a92');R_(x+3,y-56,3,52,'#3a1e52');
  R_(x-8,y-60,16,5,'#e8a860');R_(x-7,y-62,14,2,'#ffd9a0');for(let i=0;i<3;i++)R_(x-6,y-48+i*14,12,1,'#ff6fa866');}
function drawBox(p){const x=p.x,y=p.y;for(let i=0;i<p.n;i++){const yy=y-12-i*12;R_(x-12,yy,24,12,'#8a6a5a');R_(x-12,yy,24,3,'#a88a72');R_(x-1,yy,2,12,'#c8a888');R_(x-12,yy+11,24,1,'#4a342e');}
  if(p.n>1)R_(x+2,y-26,8,6,'#e8d8c8');}
function drawRack(p){const x=p.x,y=p.y;R_(x-7,y-38,14,51,'#24132f');R_(x-7,y-38,14,2,'#5a2c6a');for(let i=0;i<5;i++){R_(x-5,y-34+i*9,10,1,'#3a2048');R_(x+2,y-33+i*9,2,2,(i+((T*2)|0))%3?'#ff6fa8':'#5be38a');}}
function drawGate(p){if(p.open)return;const a=.35+(RM?0:Math.sin(T*2)*.08);ctx.fillStyle=`rgba(255,80,150,${a})`;for(let y=OPEN[0];y<OPEN[1];y+=3)ctx.fillRect(p.x-6,y,12,1);
  ctx.font='700 6px "Chakra Petch",sans-serif';ctx.textAlign='center';ctx.fillStyle='#ffd9ea';ctx.fillText('ฟีดยังโหลดไม่ครบ',p.x,OPEN[0]-4);}
function drawExit(p){R_(p.x-6,98,20,224,'#05020a');R_(p.x-6,176,20,58,'#000');const g=ctx.createLinearGradient(p.x-6,0,p.x+14,0);g.addColorStop(0,'rgba(169,184,255,.35)');g.addColorStop(1,'rgba(169,184,255,0)');ctx.fillStyle=g;ctx.fillRect(p.x-6,176,20,58);R_(p.x-7,172,22,4,'#3a2c5a');}
function drawDoor(p){R_(p.x-8,172,16,64,p.open?'#000':'#1a0c22');if(p.open){const g=ctx.createLinearGradient(p.x-8,0,p.x+8,0);g.addColorStop(0,'rgba(169,184,255,.25)');g.addColorStop(1,'rgba(0,0,0,0)');ctx.fillStyle=g;ctx.fillRect(p.x-8,172,16,64);}
  R_(p.x-9,168,18,4,'#5a2c6a');}
const PCOL={daily:'#8ad0ff',school:'#8ab0ff',meme:'#ffd06a',tease:'#ffb06a',bully:'#ff5a7a',rumor:'#ffa05a',compare:'#c8a8ff',kind:'#7ae0a8',live:'#ff3b5c',meme_r:'#ff7ab0',pui:'#ff3b5c',algo:'#ff8fbe'};
function drawScreen(s){const x=s.x,y=s.y,p=s.post||POSTS[s.id],off=s.id==='pui'&&!G.puiOn;
  R_(x-20,y-10,3,10,'#1a0c22');R_(x+17,y-10,3,10,'#1a0c22');R_(x-24,y-2,48,3,'#1a0c22');
  R_(x-30,y-52,60,42,'#0b0510');const col=off?'#2a1a30':p?(PCOL[p.type]||'#ff8fbe'):PCOL.algo;
  R_(x-28,y-50,56,38,off?'#140a18':'#1d1428');
  if(!off){R_(x-26,y-48,52,5,'#2a2038');R_(x-25,y-47,3,3,col);R_(x-20,y-47,14,1,'#ffffff55');
    ctx.globalAlpha=s.read?.45:.85;R_(x-25,y-41,50,18,col);ctx.globalAlpha=.25;R_(x-25,y-41,50,18,'#000');ctx.globalAlpha=1;
    if(p&&(p.img||p.txt)){ctx.fillStyle='#ffffffcc';for(let i=0;i<3;i++)R_(x-23+i*3,y-38+((i*5)%9),2,2,'#ffffffaa');}
    R_(x-25,y-21,30,1,'#ffffff77');R_(x-25,y-18,20,1,'#ffffff44');
    if(s.heat>.3){ctx.font='700 6px sans-serif';ctx.textAlign='center';ctx.fillText('🔥',x+20,y-15);}
    if(s.read){R_(x+18,y-49,8,6,'#5be38a');}
    if(s.flick>0&&!RM){ctx.globalAlpha=.4;R_(x-28,y-50,56,38,'#ffa05a');ctx.globalAlpha=1;}}
  else{ctx.font='600 5.5px "Chakra Petch",sans-serif';ctx.textAlign='center';ctx.fillStyle='#6a5a7a';ctx.fillText('กำลังโหลด...',x,y-29);}
  R_(x-30,y-52,60,1,'#ffffff22');}
function drawRingPhone(p){if(ring.done&&ring.dim)ctx.globalAlpha=.5;R_(p.x-16,p.y-9,32,18,'#0b0510');R_(p.x-14,p.y-7,28,14,'#2a1a3a');R_(p.x-12,p.y-5,24,6,'#ff5a7a');R_(p.x-12,p.y+2,16,1,'#ffffff88');R_(p.x-12,p.y+4,10,1,'#ffffff55');ctx.globalAlpha=1;}
function drawSheep(s){if(s.gone)return;const sheet=SHEEP[s.pal],moving=(s.st==='rush'||s.st==='back'||s.type==='patrol'||s.type==='chase'||s.leave)&&!RM,f=moving?((s.walk*6)|0)%2:0;
  let cell,flip=false;
  if((s.type==='phone'||s.type==='notif')&&s.glance<=0&&!s.forceLook)cell=6;
  else if(s.type==='byst'&&!s.calm)cell=7;
  else{const c=Math.cos(s.ang),sn=Math.sin(s.ang);if(Math.abs(c)>Math.abs(sn)*1.1){cell=2+f;flip=c<0;}else cell=sn>0?0+f:4+f;}
  ctx.globalAlpha=.35;ctx.fillStyle='#000';ctx.beginPath();ctx.ellipse(s.x,s.y,10,3.2,0,0,TAU);ctx.fill();ctx.globalAlpha=1;
  const w=SW*SS,h=SHt*SS,bob=moving?-Math.abs(Math.sin(s.walk*9))*1.5:0;ctx.save();ctx.translate(Math.round(s.x),Math.round(s.y+bob));if(flip)ctx.scale(-1,1);ctx.drawImage(sheet,cell*SW,0,SW,SHt,-w/2,-h+2,w,h);ctx.restore();
  if(s.sus>.05&&G.mode==='play'){const y=s.y-h-4;ctx.globalAlpha=Math.min(1,s.sus*1.5);ctx.font='700 9px "Chakra Petch",sans-serif';ctx.textAlign='center';ctx.fillStyle='#000';ctx.fillText(s.see?'!':'?',s.x+.6,y+.6);ctx.fillStyle=s.see?'#ff3b5c':'#ffd06a';ctx.fillText(s.see?'!':'?',s.x,y);ctx.globalAlpha=1;}}
function drawCone(s){const c=cone(s);if(!c||G.mode!=='play')return;const ox=s.x,oy=s.y-4,n=12;ctx.beginPath();ctx.moveTo(ox,oy);
  for(let i=0;i<=n;i++){const a=s.ang-c.half+i/n*c.half*2,l=rayLen(ox,oy,a,c.len);ctx.lineTo(ox+Math.cos(a)*l,oy+Math.sin(a)*l);}ctx.closePath();
  const g=ctx.createRadialGradient(ox,oy,4,ox,oy,c.len);const col=s.see?'255,59,92':'255,208,106';g.addColorStop(0,`rgba(${col},${s.see?.38:.24})`);g.addColorStop(1,`rgba(${col},0)`);ctx.fillStyle=g;ctx.fill();}
function drawMes(){if(!pl.show)return;const cell=pl.dir===2?2:pl.dir===0?0:1,bob=pl.walk>0&&!RM?-Math.abs(Math.sin(pl.walk*9))*2:0,im=IMG.mes;
  ctx.globalAlpha=.4;ctx.fillStyle='#000';ctx.beginPath();ctx.ellipse(pl.x,pl.y,10,3.5,0,0,TAU);ctx.fill();ctx.globalAlpha=1;if(!im)return;
  ctx.save();ctx.translate(Math.round(pl.x),Math.round(pl.y));if(pl.dir===3)ctx.scale(-1,1);ctx.drawImage(im,cell*34,0,34,52,-17,-52+bob,34,52);ctx.restore();}
function drawBiter(){const b=biter;if(!b||!b.S||!SH.ready)return;if(G.zone===0&&b.z===0)return;
  if(T-b.rt>.04||T<b.rt){shRender(b);b.rt=T;}const kk=BS,fy=RM?0:Math.sin(T*2)*2;
  ctx.globalAlpha=.4;ctx.fillStyle='#000';ctx.beginPath();ctx.ellipse(b.x,b.y,22,6,0,0,TAU);ctx.fill();ctx.globalAlpha=1;
  ctx.save();ctx.translate(b.x,b.y-22+fy);if(b.face>0)ctx.scale(-1,1);ctx.drawImage(b.S,-ANCHOR.x*kk,-ANCHOR.y*kk,SW0*kk,SH0*kk);ctx.restore();
  if(G.mode==='play'){const ox=b.x,oy=b.y-6,n=12,len=108;ctx.beginPath();ctx.moveTo(ox,oy);for(let i=0;i<=n;i++){const a=b.ang-.6+i/n*1.2,l=rayLen(ox,oy,a,len);ctx.lineTo(ox+Math.cos(a)*l,oy+Math.sin(a)*l);}ctx.closePath();
    const g=ctx.createRadialGradient(ox,oy,4,ox,oy,len);g.addColorStop(0,`rgba(255,40,70,${b.mode==='chase'?.4:.2})`);g.addColorStop(1,'rgba(255,40,70,0)');ctx.fillStyle=g;ctx.fill();}}
function drawBubble(b){const a=clamp(Math.min(b.t*3,(b.life-b.t)*1.5),0,1);if(a<=0)return;ctx.globalAlpha=a*.95;const x=b.x,y=b.y-14,w=b.w;
  R_(x-w/2,y-6,w,12,b.harsh?'#ff3b5c':'#f2ecf8');R_(x-w/2+3,y+6,4,2,b.harsh?'#ff3b5c':'#f2ecf8');
  ctx.font='600 7px "Chakra Petch",sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=b.harsh?'#fff':'#2a1830';ctx.fillText(b.s,x,y+.5);ctx.textBaseline='alphabetic';ctx.globalAlpha=1;}
const lightC=mkc(4,4),lx=lightC.getContext('2d');
function lightPass(){if(lightC.width!==cv.width||lightC.height!==cv.height){lightC.width=cv.width;lightC.height=cv.height;}
  lx.setTransform(1,0,0,1,0,0);lx.globalCompositeOperation='source-over';lx.clearRect(0,0,lightC.width,lightC.height);
  lx.fillStyle=`rgba(8,2,16,${G.mode==='chase'?.42:.3})`;lx.fillRect(0,0,lightC.width,lightC.height);
  lx.setTransform(R*Z,0,0,R*Z,-Math.round(camX*Z)*R,-Math.round(camY*Z)*R);lx.globalCompositeOperation='destination-out';
  const hole=(x,y,r,a)=>{if(x<camX-r||x>camX+W/Z+r)return;const g=lx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(0,0,0,'+a+')');g.addColorStop(1,'rgba(0,0,0,0)');lx.fillStyle=g;lx.fillRect(x-r,y-r,r*2,r*2);};
  for(const s of screens)if(!(s.id==='pui'&&!G.puiOn))hole(s.x,s.y-20,74,.85);hole(pl.x,pl.y-20,56,.5);if(G.mode==='chase')for(let x=WALL+60;x<WW;x+=110)hole(x,205,60,.55);hole(ring.x,ring.y,60,.6);for(const s of sheep)if(s.type==='phone'&&s.glance<=0&&!s.gone)hole(s.x,s.y-14,18,.5);
  ctx.setTransform(1,0,0,1,0,0);ctx.drawImage(lightC,0,0);
  ctx.setTransform(R*Z,0,0,R*Z,-Math.round(camX*Z)*R,-Math.round(camY*Z)*R);ctx.globalCompositeOperation='lighter';
  for(const s of screens){if(s.id==='pui'&&!G.puiOn)continue;if(s.x<camX-60||s.x>camX+W/Z+60)continue;const p=s.post||POSTS[s.id],col=p?PCOL[p.type]||'#ff8fbe':'#ff8fbe',g=ctx.createRadialGradient(s.x,s.y,2,s.x,s.y,40);
    g.addColorStop(0,col+'33');g.addColorStop(1,col+'00');ctx.fillStyle=g;ctx.fillRect(s.x-40,s.y-20,80,56);}
  ctx.globalCompositeOperation='source-over';}
function draw(){ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#07030e';ctx.fillRect(0,0,cv.width,cv.height);
  const vw=W/Z,vh=H/Z;camX=clamp(pl.x-vw/2,0,Math.max(0,WW-vw));camY=clamp(pl.y-vh*.56,-SKYH,Math.max(-SKYH,WH+14-vh));
  ctx.setTransform(R*Z,0,0,R*Z,-Math.round(camX*Z)*R,-Math.round(camY*Z)*R);ctx.imageSmoothingEnabled=false;
  drawSky();if(FL){const fx=camX|0,fw=Math.min(Math.ceil(vw)+2,WW-fx);ctx.drawImage(FL,fx,0,fw,WH,fx,0,fw,WH);}
  R_(camX-2,WH,vw+4,30,'#0a0410');if(camX+vw>WALL){R_(WALL+7,-SKYH,WW-WALL,SKYH+98,'#06030b');R_(WALL+7,322,WW-WALL,90,'#06030b');R_(WALL+7,97,WW-WALL,1,'#ff6fa844');R_(WALL+7,322,WW-WALL,1,'#ff6fa844');}R_(camX-2,WH,vw+4,1,'#ff6fa855');
  for(const s of sheep)if(!s.gone&&s.x>camX-100&&s.x<camX+vw+100)drawCone(s);
  const list=[];const inV=x=>x>camX-80&&x<camX+vw+80;
  for(const p of props){if(!inV(p.x))continue;const f=p.k==='pillar'?drawPillar:p.k==='box'?drawBox:p.k==='screen'?drawScreen:p.k==='rack'?drawRack:p.k==='gate'?drawGate:p.k==='door'?drawDoor:p.k==='exit'?drawExit:p.k==='ringphone'?drawRingPhone:null;
    if(f)list.push({y:p.k==='ringphone'?p.y-20:p.k==='gate'?OPEN[1]:(p.k==='door'||p.k==='exit')?236:p.y,f:()=>f(p)});}
  for(const s of sheep)if(!s.gone&&inV(s.x))list.push({y:s.y,f:()=>drawSheep(s)});
  list.push({y:pl.y,f:drawMes});if(biter&&inV(biter.x))list.push({y:biter.y,f:drawBiter});
  list.sort((a,b)=>a.y-b.y);for(const it of list)it.f();
  for(const b of bubbles)if(inV(b.x))drawBubble(b);
  if(near&&!G.busy){const bb=RM?0:Math.sin(T*4)*2,nx=near.x,ny=near===ring?ring.y-30:near.y-62;R_(nx-2,ny+bb,4,7,'#fff');R_(nx-2,ny+9+bb,4,3,'#fff');}
  lightPass();
  for(const f of floats){ctx.globalAlpha=clamp(1.4-f.t,0,1);ctx.font='700 8px "Chakra Petch",sans-serif';ctx.textAlign='center';ctx.fillStyle='#000';ctx.fillText(f.s,f.x+.6,f.y+.6);ctx.fillStyle=f.c;ctx.fillText(f.s,f.x,f.y);}ctx.globalAlpha=1;}
let last=performance.now();
function loop(now){const dt=Math.min(.05,(now-last)/1000);last=now;if(!G.paused)update(dt);draw();requestAnimationFrame(loop);}

/* ================================================================
   ภาพในโพสต์ (วาดด้วยโค้ด ไม่ใช้รูปจากแพลตฟอร์มจริง)
   ================================================================ */
function meme(x,txt,y,size,w){x.font=`700 ${size}px "Chakra Petch",sans-serif`;x.textAlign='center';x.lineJoin='round';x.lineWidth=size/4;x.strokeStyle='#000';x.fillStyle='#fff';
  const words=txt.split(' ');let line='',ys=y;const out=[];for(const wd of words){const t=line?line+' '+wd:wd;if(x.measureText(t).width>w&&line){out.push(line);line=wd;}else line=t;}out.push(line);
  for(const l of out){x.strokeText(l,160,ys);x.fillText(l,160,ys);ys+=size*1.15;}}
function silhouette(x,cx,cy,s,col,face){x.fillStyle=col;x.beginPath();x.arc(cx,cy,14*s,0,TAU);x.fill();x.beginPath();x.ellipse(cx,cy+36*s,24*s,22*s,0,Math.PI,0);x.fill();x.fillRect(cx-24*s,cy+36*s,48*s,20*s);
  if(face){x.fillStyle=face;x.fillRect(cx-6*s,cy-3*s,3*s,3*s);x.fillRect(cx+3*s,cy-3*s,3*s,3*s);x.fillRect(cx-6*s,cy+5*s,12*s,2*s);}}
function sticker(x,cx,cy,s){x.save();x.translate(cx,cy);x.rotate((cx%7-3)*.08);x.font=`${34*s}px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText('😂',0,0);x.restore();x.textBaseline='alphabetic';}
function scribble(x,pts,col,w){x.strokeStyle=col;x.lineWidth=w;x.lineCap='round';x.beginPath();pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1]));x.stroke();}
function blurFace(x,cx,cy,r){for(let yy=cy-r;yy<cy+r;yy+=6)for(let xx=cx-r;xx<cx+r;xx+=6){if((xx-cx)**2+(yy-cy)**2>r*r)continue;x.fillStyle=`hsl(${rnd(10,30)},${rnd(20,40)}%,${rnd(55,72)}%)`;x.fillRect(xx,yy,6,6);}}
function postImg(kind){const c=mkc(320,200),x=c.getContext('2d');let g;
  const sky=(a,b)=>{g=x.createLinearGradient(0,0,0,200);g.addColorStop(0,a);g.addColorStop(1,b);x.fillStyle=g;x.fillRect(0,0,320,200);};
  switch(kind){
  case 'matcha':sky('#f4e2c4','#c89a6a');for(let i=0;i<5;i++){x.fillStyle='rgba(255,250,230,.35)';x.beginPath();x.moveTo(170+i*34,0);x.lineTo(200+i*34,0);x.lineTo(120+i*34,200);x.lineTo(96+i*34,200);x.fill();}
    x.fillStyle='#9a6a42';x.fillRect(0,140,320,60);x.fillStyle='#b8865a';x.fillRect(0,140,320,6);x.fillStyle='#e8dcc8';x.beginPath();x.ellipse(140,150,58,12,0,0,TAU);x.fill();
    g=x.createLinearGradient(0,40,0,150);g.addColorStop(0,'#f6f2e2');g.addColorStop(.25,'#c8dc9a');g.addColorStop(1,'#7aa84a');x.fillStyle=g;x.beginPath();x.moveTo(108,40);x.lineTo(172,40);x.lineTo(164,148);x.lineTo(116,148);x.fill();
    x.fillStyle='#5a8a3a';x.beginPath();x.ellipse(140,42,30,6,0,0,TAU);x.fill();x.fillStyle='rgba(255,255,255,.35)';x.fillRect(114,50,6,90);
    x.fillStyle='#4a7a3a';for(let i=0;i<9;i++){x.beginPath();x.ellipse(250+rnd(-30,40),rnd(20,120),12,5,rnd(0,3),0,TAU);x.fill();}break;
  case 'catbox':sky('#efe6da','#d8c8b4');x.fillStyle='#b8865a';x.beginPath();x.moveTo(70,90);x.lineTo(250,90);x.lineTo(240,200);x.lineTo(80,200);x.fill();x.fillStyle='#9a6a42';x.beginPath();x.moveTo(70,90);x.lineTo(40,70);x.lineTo(90,60);x.lineTo(110,90);x.fill();x.beginPath();x.moveTo(250,90);x.lineTo(280,66);x.lineTo(232,58);x.lineTo(214,90);x.fill();
    x.fillStyle='#f2f0ea';x.beginPath();x.arc(160,82,40,Math.PI,0);x.fill();x.fillStyle='#e8a058';x.beginPath();x.arc(140,70,24,Math.PI*.9,Math.PI*1.9);x.fill();
    x.fillStyle='#f2f0ea';x.beginPath();x.moveTo(128,50);x.lineTo(132,22);x.lineTo(150,44);x.fill();x.beginPath();x.moveTo(192,50);x.lineTo(188,22);x.lineTo(170,44);x.fill();
    x.fillStyle='#e8a058';x.beginPath();x.moveTo(131,46);x.lineTo(133,28);x.lineTo(146,44);x.fill();
    x.fillStyle='#3a6a3a';x.beginPath();x.arc(146,72,8,0,TAU);x.arc(174,72,8,0,TAU);x.fill();x.fillStyle='#000';x.fillRect(144,66,4,12);x.fillRect(172,66,4,12);x.fillStyle='#e89aa8';x.fillRect(157,82,6,4);break;
  case 'art':case 'art2':sky('#f6f0e4','#efe6d4');x.fillStyle=kind==='art'?'#a8c8e8':'#f0c8a8';x.fillRect(30,20,260,160);
    x.fillStyle=kind==='art'?'#f6d88a':'#fff0c8';x.beginPath();x.arc(kind==='art'?230:90,64,22,0,TAU);x.fill();
    x.fillStyle=kind==='art'?'#7aa86a':'#c87a8a';x.beginPath();x.moveTo(30,180);x.quadraticCurveTo(110,90,190,150);x.quadraticCurveTo(240,120,290,150);x.lineTo(290,180);x.fill();
    for(let i=0;i<14;i++){x.fillStyle=pick(['#e87a9a','#f6c84a','#fff','#c87ae8']);x.beginPath();x.arc(rnd(40,280),rnd(150,175),rnd(3,6),0,TAU);x.fill();}
    x.fillStyle='#6a5a4a';x.font='italic 12px serif';x.textAlign='right';x.fillText('june',284,174);break;
  case 'frog':case 'smug':case 'catman':{x.fillStyle='#fff';x.fillRect(0,0,320,200);const im=IMG[kind];if(im){const s=Math.min(320/im.width,200/im.height),w=im.width*s,h=im.height*s;x.drawImage(im,(320-w)/2,(200-h)/2,w,h);}
    if(kind==='catman')meme(x,'ไม่แข่งด้วยหรอก',28,22,300),meme(x,'คู่แข่งหน้าแบบนี้',188,20,300);break;}
  case 'group':sky('#3a5a4a','#2a4038');x.fillStyle='#e8e2c8';x.fillRect(20,14,280,8);
    [[70,'#e8c7a8'],[130,'#d8b090'],[190,'#e0bca0'],[250,'#d0a888']].forEach(([cx,sk],i)=>{silhouette(x,cx,92,1.2,['#2a2a4a','#4a2a3a','#2a4a5a','#3a3a2a'][i]);x.fillStyle=sk;x.beginPath();x.arc(cx,92,15,0,TAU);x.fill();x.fillStyle='#1a1a1a';x.fillRect(cx-6,88,3,3);x.fillRect(cx+3,88,3,3);
      if(i===2){x.fillStyle='#fff';x.beginPath();x.ellipse(cx,99,9,5,0,0,Math.PI);x.fill();x.strokeStyle='#5a3a3a';x.lineWidth=1;x.stroke();}else x.fillRect(cx-4,98,8,2);});
    x.font='700 11px "Chakra Petch",sans-serif';x.fillStyle='#fff';x.textAlign='center';x.fillText('ต้น',190,160);break;
  case 'mock':case 'collage':case 'sleep':{sky('#5a4a5a','#2a2030');const n=kind==='collage'?4:1;
    for(let i=0;i<n;i++){const cx=n>1?40+i*80:160,cy=n>1?80:84,s=n>1?.9:1.6;silhouette(x,cx,cy,s,'#3a2a4a');blurFace(x,cx,cy-2*s,13*s);
      scribble(x,[[cx-10*s,cy+6*s],[cx-4*s,cy+2*s],[cx+4*s,cy+2*s],[cx+10*s,cy+6*s]],'#ff2e4c',3*s);scribble(x,[[cx-12*s,cy-18*s],[cx-8*s,cy-28*s],[cx-4*s,cy-18*s]],'#ff2e4c',2.5*s);scribble(x,[[cx+12*s,cy-18*s],[cx+8*s,cy-28*s],[cx+4*s,cy-18*s]],'#ff2e4c',2.5*s);}
    if(kind==='sleep'){x.fillStyle='#8a6a5a';x.fillRect(60,140,200,60);meme(x,'zzz 😂',40,22,300);}
    sticker(x,270,40,1);sticker(x,46,170,.8);if(kind!=='sleep')sticker(x,290,170,.7);
    x.fillStyle='rgba(0,0,0,.5)';x.fillRect(0,182,320,18);x.font='600 9px "Chakra Petch",sans-serif';x.fillStyle='#ddd';x.textAlign='center';x.fillText('ใบหน้าถูกเบลอโดยเกม',160,194);break;}
  case 'rumor':case 'rumor0':sky('#c8c0b0','#8a8070');x.fillStyle='#6a5a4a';x.fillRect(0,130,320,70);[[80,'#2a3a5a'],[160,'#4a2a3a'],[240,'#2a4a3a']].forEach(([cx,col])=>{silhouette(x,cx,86,1.1,col);blurFace(x,cx,84,13);});
    x.fillStyle='#e8e2d8';x.fillRect(120,124,80,10);
    if(kind==='rumor'){x.strokeStyle='#ff2e2e';x.lineWidth=4;x.beginPath();x.ellipse(164,126,40,16,0,0,TAU);x.stroke();scribble(x,[[270,30],[200,100]],'#ff2e2e',5);scribble(x,[[200,100],[214,82]],'#ff2e2e',5);scribble(x,[[200,100],[220,98]],'#ff2e2e',5);
      x.font='700 20px "Chakra Petch",sans-serif';x.fillStyle='#ff2e2e';x.textAlign='center';x.strokeStyle='#fff';x.lineWidth=4;x.strokeText('จับได้คาหนังคาเขา!!',160,30);x.fillText('จับได้คาหนังคาเขา!!',160,30);}
    else{x.font='600 12px "Chakra Petch",sans-serif';x.fillStyle='#fff';x.textAlign='left';x.fillText('งานกลุ่ม วิชาสังคม · ภาพต้นฉบับ',10,190);}break;
  case 'health':sky('#e8f4c8','#a8d87a');for(let i=0;i<7;i++){x.fillStyle='#f6e04a';x.beginPath();x.arc(rnd(20,300),rnd(110,190),rnd(16,26),0,TAU);x.fill();x.strokeStyle='#e8c82a';x.lineWidth=2;x.stroke();}
    x.font='700 30px "Chakra Petch",sans-serif';x.textAlign='center';x.lineWidth=6;x.strokeStyle='#1a5a1a';x.fillStyle='#fff';x.strokeText('ล้างพิษตับ 100%',160,56);x.fillText('ล้างพิษตับ 100%',160,56);
    x.fillStyle='#ff2e2e';x.beginPath();for(let i=0;i<16;i++){const a=i/16*TAU,r=i%2?26:38;x.lineTo(262+Math.cos(a)*r,100+Math.sin(a)*r);}x.fill();x.font='700 13px "Chakra Petch",sans-serif';x.fillStyle='#fff';x.fillText('แชร์ด่วน!!',262,105);break;
  case 'health0':sky('#eef2f4','#d8e0e4');x.font='600 13px "Chakra Petch",sans-serif';x.fillStyle='#3a4a5a';x.textAlign='center';
    ['ค้นหาแหล่งอ้างอิง...','ไม่พบงานวิจัยหรือหน่วยงานสาธารณสุขที่ยืนยัน','เพจถูกสร้างเมื่อ 2 วันก่อน','รูปเดียวกับโฆษณาอาหารเสริม'].forEach((t,i)=>x.fillText((i?'✕ ':'🔎 ')+t,160,50+i*34));break;
  case 'score':sky('#f6f4ee','#e8e4da');x.strokeStyle='#c8c4d8';for(let y=30;y<200;y+=18){x.beginPath();x.moveTo(20,y);x.lineTo(300,y);x.stroke();}
    x.strokeStyle='#e83a3a';x.lineWidth=4;x.beginPath();x.arc(220,80,46,0,TAU);x.stroke();x.font='700 34px "Chakra Petch",sans-serif';x.fillStyle='#e83a3a';x.textAlign='center';x.fillText('39/40',220,92);
    x.font='600 12px "Chakra Petch",sans-serif';x.fillStyle='#3a3a5a';x.textAlign='left';x.fillText('ชื่อ  พิม  ม.4/1',30,48);break;
  case 'live':sky('#3a3044','#1a1420');x.fillStyle='#4a3a2a';x.fillRect(0,130,320,70);x.fillStyle='#7a6a5a';x.fillRect(40,120,240,14);silhouette(x,170,80,1.3,'#2a2a3a');blurFace(x,170,78,16);
    for(let i=0;i<6;i++){x.fillStyle='rgba(255,90,120,.8)';x.font='16px sans-serif';x.fillText('♥',280+rnd(-10,10),150-i*22);}break;
  case 'music':g=x.createLinearGradient(0,0,320,200);g.addColorStop(0,'#3a2a6a');g.addColorStop(1,'#c86a9a');x.fillStyle=g;x.fillRect(0,0,320,200);x.fillStyle='#1a1028';x.fillRect(110,30,100,100);
    g=x.createLinearGradient(110,30,210,130);g.addColorStop(0,'#6ac8e8');g.addColorStop(1,'#e86aa8');x.fillStyle=g;x.fillRect(116,36,88,88);x.fillStyle='#fff';x.font='700 13px "Chakra Petch",sans-serif';x.textAlign='center';x.fillText('ฝนตกในห้องเรียน',160,152);
    x.font='11px "Chakra Petch",sans-serif';x.fillStyle='#e8d8f0';x.fillText('วงสมมติ',160,168);for(let i=0;i<40;i++){const h=4+Math.abs(Math.sin(i*.7))*14;x.fillRect(60+i*5,184-h/2,3,h);}break;
  case 'thanks':sky('#f4ece4','#e8dccc');x.fillStyle='#8a5a3a';x.fillRect(110,70,100,64);x.fillStyle='#6a4228';x.fillRect(110,70,100,14);x.fillStyle='#f6f0e8';x.fillRect(176,92,26,32);x.fillStyle='#c8a88a';x.beginPath();x.arc(189,104,6,0,TAU);x.fill();
    x.fillStyle='#ff6a8a';x.font='28px sans-serif';x.textAlign='center';x.fillText('♥',250,70);break;
  case 'rain':sky('#5a6a8a','#2a3448');x.fillStyle='#1a2030';x.fillRect(40,20,240,160);x.fillStyle='#3a4a6a';x.fillRect(46,26,228,148);x.strokeStyle='rgba(200,220,255,.6)';for(let i=0;i<60;i++){const a=rnd(46,270),b=rnd(26,160);x.beginPath();x.moveTo(a,b);x.lineTo(a-2,b+12);x.stroke();}break;
  case 'catnap':sky('#f0e6dc','#dccab4');x.fillStyle='#e8a058';x.beginPath();x.ellipse(160,120,70,36,0,0,TAU);x.fill();x.beginPath();x.arc(108,104,26,0,TAU);x.fill();x.fillStyle='#f2f0ea';x.beginPath();x.ellipse(110,114,16,10,0,0,TAU);x.fill();
    x.strokeStyle='#3a2a1a';x.lineWidth=2;x.beginPath();x.arc(100,102,4,0,Math.PI);x.stroke();x.beginPath();x.arc(116,102,4,0,Math.PI);x.stroke();x.font='700 16px sans-serif';x.fillStyle='#8a7aa8';x.fillText('z z',150,60);break;
  case 'drama':sky('#2a1a2a','#4a2a2a');x.font='54px sans-serif';x.textAlign='center';x.fillText('🍿',160,110);x.font='700 20px "Chakra Petch",sans-serif';x.fillStyle='#ffd06a';x.fillText('ดราม่าใหม่!!',160,160);break;
  case 'chatleak':sky('#e8e4ee','#d8d2e2');for(let i=0;i<6;i++){const r=i%2,y=16+i*30,w=rnd(110,190);x.fillStyle=r?'#8a7ac8':'#fff';x.fillRect(r?300-w:20,y,w,22);x.fillStyle=r?'#cfc6f0':'#c8c2d4';x.fillRect((r?300-w:20)+8,y+8,w-30,6);}
    x.strokeStyle='#ff2e2e';x.lineWidth=3;x.strokeRect(14,72,206,34);x.fillStyle='#1a1a2a';x.fillRect(20,172,280,20);x.font='600 11px "Chakra Petch",sans-serif';x.fillStyle='#fff';x.textAlign='left';x.fillText('เบอร์บ้าน: 0█-███-████  (ถูกปิดไว้โดยเกม)',28,186);break;
  case 'pui':{sky('#f2e4ec','#d8c4d8');const im=IMG.pui;x.imageSmoothingEnabled=false;if(im)x.drawImage(im,0,0,32,52,112,0,96*1.0,156);x.imageSmoothingEnabled=true;
    scribble(x,[[146,96],[154,92],[166,92],[174,96]],'#ff2e4c',4);scribble(x,[[132,32],[140,12],[148,32]],'#ff2e4c',3);scribble(x,[[172,32],[180,12],[188,32]],'#ff2e4c',3);
    scribble(x,[[220,40],[250,30],[270,50]],'#ff2e4c',3);x.font='700 15px "Chakra Petch",sans-serif';x.fillStyle='#ff2e4c';x.textAlign='left';x.fillText('ไม่แคร์จริง ๆ 555',214,26);
    sticker(x,60,60,1.1);sticker(x,262,150,1);sticker(x,54,160,.8);break;}
  }return c;}

/* ================================================================
   หน้าโพสต์ + ตัวเลือก
   ================================================================ */
let liveTimer=null;
function postCard(p,opt){opt=opt||{};const card=document.createElement('div');card.className='pc';
  card.innerHTML='<div class="pbar"><b>FEED</b><span>หน้าแรก · สำหรับคุณ</span><span class="on">ONLINE</span></div><div class="pscroll"></div>';
  const sc=card.lastChild;const h=document.createElement('div');h.className='ph';h.innerHTML='<span class="av"></span><div><b></b><small></small></div><span class="dots">···</span>';
  h.querySelector('.av').style.background=p.av;h.querySelector('.av').textContent=(p.u.replace(/[^a-zA-Zก-๙]/g,'')[0]||'?').toUpperCase();h.querySelector('b').textContent=p.u;h.querySelector('small').textContent=p.tm;sc.appendChild(h);
  const tg=opt.tag||p.tag;if(tg){const t=document.createElement('div');t.className='ptag'+(opt.tag?' algo':'');t.textContent=tg;sc.appendChild(t);}
  const im=document.createElement('div');im.className='pimg';
  if(p.txt){im.classList.add('tx');im.innerHTML='<h4></h4><p></p>';im.firstChild.textContent=p.txt[0];im.lastChild.textContent=p.txt[1];}
  else{im.appendChild(postImg(opt.img||p.img));if(p.type==='live'){const l=document.createElement('span');l.className='live';l.textContent='LIVE';im.appendChild(l);const ch=document.createElement('div');ch.className='lchat';im.appendChild(ch);
    let i=0;clearInterval(liveTimer);liveTimer=setInterval(()=>{const d=document.createElement('div');d.innerHTML='<b></b><span></span>';d.firstChild.textContent=pick(['bank_ok','user_2291','kong_kk','jj_jay','f.fern','user_77']);d.lastChild.textContent=p.chat[i++%p.chat.length];ch.appendChild(d);while(ch.children.length>4)ch.firstChild.remove();},700);}}
  sc.appendChild(im);
  if(p.cap){const c=document.createElement('div');c.className='pcap';c.textContent=p.cap;sc.appendChild(c);}
  const st=document.createElement('div');st.className='pst';const f=n=>n>=1000?(n/1000).toFixed(1).replace('.0','')+'K':n;st.innerHTML=`<span class="h">♡ ${f(p.st[0])}</span><span>ความคิดเห็น ${f(p.st[1])}</span><span>แชร์ ${f(p.st[2])}</span>`;sc.appendChild(st);
  if(p.cm&&p.cm.length){const cm=document.createElement('div');cm.className='pcm';sc.appendChild(cm);p.cm.forEach((c,i)=>setTimeout(()=>{const d=document.createElement('div');if(c[2]===1)d.className='harsh';if(c[2]===2)d.className='push';d.innerHTML='<b></b><span></span>';d.firstChild.textContent=c[0];d.lastChild.textContent=c[1];cm.appendChild(d);if(opt.follow)d.scrollIntoView({block:'nearest',behavior:RM?'auto':'smooth'});},250+i*(opt.follow?560:380)));}
  if(opt.draft){const d=document.createElement('div');d.className='draft';d.innerHTML='<span>ยังไม่ได้ส่ง</span><em></em><span>➤</span>';d.querySelector('em').textContent=opt.draft;sc.appendChild(d);}
  return card;}
function openPost(p,opt){const box=$('post');box.innerHTML='';box.hidden=false;const card=postCard(p,opt);box.appendChild(card);const q=document.createElement('div');q.className='pq';box.appendChild(q);$('bAct').hidden=true;return {box,card,q};}
function closePost(){clearInterval(liveTimer);$('post').hidden=true;$('post').innerHTML='';}
/* ล็อกปุ่มตัวเลือก 2 วินาทีแรก พร้อมนับถอยหลัง กันผู้เล่นกดมั่ว */
function lock2(bs){bs=bs.filter(Boolean);const t0=performance.now();for(const b of bs){b.dataset.l=b.textContent;b.disabled=true;b.style.opacity=.45;}
  const f=()=>{const k=(performance.now()-t0)/2000,s=Math.ceil((1-k)*2);for(const b of bs)if(b.isConnected)b.textContent=b.dataset.l+(k<1?' ('+s+')':'');
    if(k<1)requestAnimationFrame(f);else for(const b of bs){b.disabled=false;b.style.opacity='';}};requestAnimationFrame(f);}
function readFirst(q,ms,lab){return new Promise(res=>{q.innerHTML='<div class="q"><small>คอมเมนต์กำลังเด้งขึ้นมา...</small></div>';setTimeout(()=>{const b=document.createElement('button');b.textContent=lab||'ตัดสินใจ';b.onclick=()=>{sfx.sel();res();};q.appendChild(b);b.focus({preventScroll:true});},ms);});}
function choose(q,title,sub,opts){return new Promise(res=>{q.innerHTML='';const h=document.createElement('div');h.className='q';h.innerHTML='<small></small><span></span>';h.firstChild.textContent=sub||'';h.lastChild.textContent=title;q.appendChild(h);
  for(const o of shuffle(opts.slice())){const b=document.createElement('button');b.textContent=o[0];b.onclick=()=>{if(b.disabled)return;sfx.sel();res(o[1]);};q.appendChild(b);}
  lock2([...q.querySelectorAll('button')]);const f=q.querySelector('button');f&&setTimeout(()=>f.focus({preventScroll:true}),2050);});}
function result(q,html,btn){return new Promise(res=>{q.innerHTML='';const r=document.createElement('div');r.className='res';r.innerHTML=html;q.appendChild(r);const b=document.createElement('button');b.textContent=btn||'เดินต่อ';b.onclick=()=>{sfx.sel();res();};q.appendChild(b);setTimeout(()=>b.focus({preventScroll:true}),30);});}
function addComment(card,u,t,cls){const cm=card.querySelector('.pcm');if(!cm)return;const d=document.createElement('div');if(cls)d.className=cls;d.innerHTML='<b></b><span></span>';d.firstChild.textContent=u;d.lastChild.textContent=t;cm.appendChild(d);d.scrollIntoView({block:'nearest'});}
const esc=s=>s.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
function attLine(v){return v>0?`<span class="up">ความสนใจของฝูง +${v}</span>`:v<0?`<span class="dn">ความสนใจของฝูง ${v}</span>`:'<span class="dn">ฝูงไม่ได้สังเกตอะไร</span>';}
function ping(delay,h,b){G.pings.push({t:delay,h,b});}
function prof(k,v){G.prof[k]+=v;const m=G.prof.mock,d=G.prof.drama,kd=G.prof.kind;
  if(k==='mock'&&m>=2&&!G.algo.mockT){G.algo.mockT=1;setTimeout(()=>toast('ฟีดของคุณ','ระบบเริ่มแนะนำโพสต์ล้อเลียนคนอื่นมาให้บ่อยขึ้น 😂','algo'),1200);for(const s of screens)if(s.heat>.3)s.heat+=.25;}
  if(k==='drama'&&d>=2&&!G.algo.dramaT){G.algo.dramaT=1;setTimeout(()=>toast('ฟีดของคุณ','ข่าวลือและดราม่าขึ้นมาในฟีดมากขึ้น 🍿','algo'),1200);}
  if(k==='kind'&&kd>=2&&!G.algo.kindT){G.algo.kindT=1;setTimeout(()=>toast('ฟีดของคุณ','เริ่มเห็นเรื่องดี ๆ ในฟีดมากขึ้น','algo'),1200);for(const s of screens)if(s.heat>.3)s.heat=Math.max(.2,s.heat-.2);}}
function algoPick(id){const p=G.prof,best=Math.max(p.mock,p.drama,p.kind);if(best<1)return 'none';return p.mock===best?'mock':p.drama===best?'drama':'kind';}
const WHY={mock:'แนะนำเพราะคุณเคยกด 😂 กับโพสต์แบบนี้',drama:'แนะนำเพราะคุณเคยแชร์ข่าวที่คล้ายกัน',kind:'แนะนำเพราะคุณมักส่งกำลังใจให้โพสต์แบบนี้',none:'แนะนำสำหรับคุณ'};

async function act(){if(G.busy||!near||G.mode!=='play')return;const o=near;G.busy=true;$('bAct').hidden=true;joy=null;$('joyv').hidden=true;sfx.sel();
  if(o===ring){await greySeq();G.busy=false;return;}
  if(o.id==='pui'){await puiSeq();return;}
  let p=POSTS[o.id],opt={};
  if(o.id.startsWith('algo')){if(!o.post){const v=algoPick(o.id);o.post=ALGO[o.id][v];o.av=v;if(o.post.heat)o.heat=Math.max(o.heat,o.post.heat);}p=o.post;opt.tag=WHY[o.av];}
  await readPost(o,p,opt);G.busy=false;}
async function readPost(s,p,opt){const {card,q}=openPost(p,opt);const first=!s.read;
  let k=await choose(q,ASK[p.type]||'จะทำอย่างไร?',p.type==='live'?'ไลฟ์สด':'',CHOICES[p.type]);
  let att=0,html='',heat=0,rush=false;const tag=s.id;
  if(k==='comment'){const coms=p.coms||[];const k2=await choose(q,'จะพิมพ์ว่าอะไร?','คอมเมนต์จะขึ้นให้ทุกคนเห็น',coms.map((c,i)=>[c[0],'c'+i]));const c=coms[+k2.slice(1)];k='com_'+c[1];
    addComment(card,'mes.mesa',c[0],c[1]==='harsh'?'harsh':c[1]==='push'?'push':'');
    if(c[1]==='harsh'){att=24;heat=.6;rush=true;prof('mock',1);ping(1.5,'มีคนตอบกลับคอมเมนต์คุณ','555555 แรงดี');ping(3.5,'มีคนกดหัวเราะคอมเมนต์คุณ','😂 +48');html='คอมเมนต์ของเมษถูกปักหมุดเป็นอันดับแรก เพราะมีคนกดหัวเราะเยอะที่สุด<br>แกะสีชมพูแถวนั้นวิ่งเข้ามาหาเจ้าของคอมเมนต์';}
    else if(c[1]==='joke'){att=10;heat=.3;prof('mock',.5);ping(2,'มีคนตอบกลับคอมเมนต์คุณ','นั่นดิ ใครอะ 555');html='คอมเมนต์สั้น ๆ แต่ก็ทำให้โพสต์ถูกดันขึ้นไปอีกนิด';}
    else{att=12;heat=-.5;prof('kind',1);ping(2,'มีคนตอบกลับคอมเมนต์คุณ','จริงจังไปป่ะ');ping(4,'มีคนกดถูกใจคอมเมนต์คุณ','p0ndy และอีก 6 คน');html='การพูดขึ้นมาทำให้เมษเป็นจุดสนใจ มีคนแซวกลับ แต่ก็มีคนกดถูกใจคอมเมนต์ของเมษด้วย<br>คอมเมนต์ที่พ่นออกมาจากโพสต์นี้เบาลง';}}
  else if(k==='laugh'){att=p.type==='tease'?8:14;heat=p.type==='tease'?0:.5;if(p.type!=='tease'){prof('mock',1);ping(1.6,'โพสต์ที่คุณกดหัวเราะ','กำลังเป็นกระแส · มีคนกดตามคุณอีก 120 คน');ping(4,'แนะนำสำหรับคุณ','มีโพสต์คล้ายกันอีก 3 โพสต์');}
    sfx.laugh();html=p.type==='tease'?'ต้นตอบกลับมาว่า "555 ไอ้บ้า" — คราวนี้เจ้าตัวก็ขำด้วย เพื่อนแซวกันเองในกลุ่ม':'ยอดหัวเราะเพิ่มขึ้น โพสต์นี้ถูกดันขึ้นไปบนฟีดของคนอื่นอีกหลายร้อยคน';}
  else if(k==='laugh0'){att=3;sfx.laugh();html='มีมนี้ไม่ได้ล้อใคร แกะแถวนั้นแค่ชำเลืองมองนิดเดียว';}
  else if(k==='share'){att=12;heat=.4;prof(p.type==='rumor'?'drama':'mock',1);ping(2,'โพสต์ที่คุณแชร์','ถูกแชร์ต่ออีก 30 ครั้ง');
    html=p.type==='rumor'?'ข่าวถูกส่งต่อไปอีกหลายกลุ่ม จอแถวนี้เริ่มขึ้นข่าวเดียวกัน':'เพื่อนที่ถูกแท็กเห็นโพสต์นี้แล้ว';if(p.type==='rumor')for(const o of screens)if(Math.abs(o.x-s.x)<400&&o!==s)o.flick=2.5;}
  else if(k==='share0'){att=2;html='เพื่อนในสีม่วงได้รับข้อความแล้ว ไม่มีใครในฝูงสนใจ';}
  else if(k==='check'){html='<b>ผลการตรวจสอบ</b><br>'+esc(p.check||'');const im=card.querySelector('.pimg');if(im&&p.img){im.innerHTML='';im.appendChild(postImg(p.img==='health'?'health0':p.img==='rumor'?'rumor0':p.img));}}
  else if(k==='report'){heat=-.7;prof('kind',p.type==='tease'?0:1);sfx.report();html=p.type==='tease'?'ระบบแจ้งว่า "โพสต์นี้ไม่ละเมิดหลักเกณฑ์" — บางทีก็เป็นแค่เพื่อนแซวกันเอง':p.type==='live'?'ไลฟ์ถูกตัดสัญญาณกลางคัน':'โพสต์ถูกส่งไปตรวจสอบ คอมเมนต์ที่พ่นออกมาจากจอนี้เบาลง ไม่มีใครในฝูงรู้ว่าเมษเป็นคนกด';}
  else if(k==='support'){prof('kind',1);sfx.kind();html='ข้อความส่วนตัวไม่มีใครเห็น ฝูงไม่รู้ด้วยซ้ำ แต่เจ้าของรูปเปิดอ่านแล้ว';}
  else if(k==='kind'){prof('kind',1);sfx.kind();html='เจ้าของโพสต์ตอบกลับด้วยสติกเกอร์ขอบคุณ';}
  else if(k==='like'){html=p.type==='compare'?'ไม่มีใครตั้งใจทำร้ายใคร แต่บางคนเลื่อนผ่านแล้วใจแป้วไปนิดนึง':'หัวใจหนึ่งดวง ไม่มีใครหันมามอง';}
  else{html=p.type==='live'?'ไลฟ์ยังดำเนินต่อไป ยอดคนดูขึ้นเป็น 2.4K':p.type==='compare'?'ไม่มีใครตั้งใจทำร้ายใคร แต่บางคนเลื่อนผ่านแล้วใจแป้วไปนิดนึง':'เลื่อนผ่านไป';}
  s.heat=clamp(s.heat+heat,0,1.6);if(heat<0)s.heat=Math.min(s.heat,.15);
  G.log.push({id:tag,k});s.read=true;G.read.add(tag);
  await result(q,html+'<br>'+attLine(att));closePost();
  if(att){addAtt(att);floats.push({x:pl.x,y:pl.y-40,t:0,s:'+'+att,c:'#ff8fbe'});}
  if(rush){rushTo(pl.x,pl.y,320);}
  if(first)progress(s);}
function progress(s){const z=zoneOf(s.x);
  if(z===0&&!G.gates[0]){const n=screens.filter(o=>zoneOf(o.x)===0&&o.read).length;goal(n>=3?'ประตูทางขวาเปิดแล้ว':`อ่านโพสต์ ${n}/3 เพื่อเปิดทางไปต่อ`);if(n>=3)openGate(0);}
  if(s.id==='fern'&&!G.gates[1]){G.keyDone=true;openGate(1);goal('ประตูทางขวาเปิดแล้ว');}}
function openGate(i){G.gates[i]=true;props.find(p=>p.k==='gate'&&p.x===GATES[i]).open=true;recalcSolids();sfx.gate();toast('ลานฟีด','ทางไปโซนถัดไปเปิดแล้ว →');}

/* ---------- PHASE 3: วงคนดู (กรณีเทา ๆ) ---------- */
async function greySeq(){
  await lines([['nar','แกะกลุ่มหนึ่งยืนล้อมจอที่ตกอยู่บนพื้น ทุกตัวยกมือถือขึ้นอัด แต่ไม่มีใครพูดอะไร'],['sh','(กระซิบ) เขาก็ทำไม่ดีจริงนะ... แต่นี่มันเกินไปหรือเปล่า']]);
  const {card,q}=openPost(GREY,{follow:1});await readFirst(q,2600);const k=await choose(q,GREY.q,'ไม่มีคำตอบเดียวที่ถูก',GREY.ch.map(c=>[c.t,c.k]));const c=GREY.ch.find(x=>x.k===k);
  if(k==='B')addComment(card,'mes.mesa','หน้าแบบนี้ไม่แปลกใจเลย 555','harsh');if(k==='C')addComment(card,'mes.mesa','เรื่องที่เขาทำผิดก็ว่ากันไป แต่ไม่ต้องลากไปถึงหน้าตาหรือเอาเบอร์บ้านมาลง','push');
  if(c.p)prof(c.p,1);G.log.push({id:'grey',k});
  await result(q,esc(c.res)+'<br>'+attLine(c.att));closePost();
  if(c.att){addAtt(c.att);floats.push({x:pl.x,y:pl.y-40,t:0,s:'+'+c.att,c:'#ff8fbe'});}
  const by=sheep.filter(s=>s.type==='byst');
  if(c.calm){by.slice(0,c.calm+1).forEach((s,i)=>{s.calm=true;setTimeout(()=>{s.leave=true;const a=Math.atan2(s.y-ring.y,s.x-ring.x);s.lvx=Math.cos(a)*26;s.lvy=Math.sin(a)*26;},800+i*600);});}
  if(k==='A'||k==='B'){for(const s of by){s.calm=false;}for(const s of sheep)if((s.type==='notif'||s.type==='byst')&&Math.hypot(s.x-pl.x,s.y-pl.y)<220){s.glance=2.4;s.gAng=Math.atan2(pl.y-s.y,pl.x-s.x);}if(c.rush)rushTo(pl.x,pl.y,400);}
  await lines([['nar','ไม่มีใครในวงนี้แน่ใจว่าควรทำอะไร รวมถึงเมษด้วย']]);
  ring.done=true;ring.dim=true;G.greyDone=true;goal('');await wait(900);
  G.puiOn=true;sfx.ping();toast('someone.403','แท็กคุณในโพสต์');goal('จอทางขวาสว่างขึ้น มีคนแท็กเมษ');
  for(const s of sheep)if((s.type==='notif'||s.type==='phone')&&Math.hypot(s.x-pl.x,s.y-pl.y)<200){s.glance=2;s.gAng=Math.atan2(pl.y-s.y,pl.x-s.x);}}

/* ---------- จุดเปลี่ยน: โพสต์ของปุยเมฆ ---------- */
async function puiSeq(){musWant=.18;
  await lines([['nar','จอสุดท้ายสว่างค้างอยู่ ชื่อของเมษถูกแท็กอยู่ใต้โพสต์'],['mes','...เดี๋ยวนะ'],['mes','นี่มัน... ปุยเมฆนี่'],['nar','เมษจำได้ เขาเคยคุยกับเธอมาก่อน']]);
  const {q}=openPost(PUI,{draft:PUI.draft,follow:1});await readFirst(q,4800);
  const k=await choose(q,PUI.q,'คอมเมนต์ที่ยังไม่ได้ส่ง',PUI.ch.map(c=>[c.t,c.k]));G.log.push({id:'pui',k});G.puiPick=PUI.ch.find(c=>c.k===k).t;
  await result(q,'ก่อนนิ้วของเมษจะได้แตะหน้าจอ...','...');closePost();
  /* ทั้งฝูงหันมาพร้อมกัน */
  musWant=0;await wait(500);$('hud').hidden=true;$('goal').hidden=true;
  for(const s of sheep){if(s.gone)continue;s.forceLook=true;s.glance=99;s.gAng=Math.atan2(pl.y-s.y,pl.x-s.x);s.ang=s.gAng;s.see=1;s.sus=1;}
  sfx.ding();await wait(1300);
  await lines([['mes','...ทำไมทุกตัวมองมาที่ฉัน']]);
  tag('[ ID-404: เจอตัวแล้ว ]',2400);sfx.low();await wait(1400);
  startChase(false);}
function startChase(retry){G.mode='chase';musWant=.42;$('hud').hidden=true;
  if(retry){pl.x=1990;pl.y=200;}
  const door=props.find(p=>p.k==='door');door.open=true;recalcSolids();
  const xs=pl.x-190;G.chaseT=0;
  for(let i=0;i<18;i++)sheep.push(S_('chase',xs-rnd(0,140),rnd(20,WH-20),{pal:i%3?'n':'r',spd:rnd(40,52),walk:rnd(0,9)}));
  for(const s of sheep){if(s.gone||s.type==='chase')continue;if(s.x<pl.x-70&&s.x>pl.x-460){s.type='chase';s.spd=rnd(34,46);}else if(Math.abs(s.x-pl.x)<300){s.forceLook=true;s.glance=99;}}
  if(biter){biter.z=1;biter.mode='chase';biter.x=pl.x-240;biter.y=200;biter.wide=1;}$('bell').className='';
  playF('stampede',{vol:.9});sfx.growl();hint('วิ่ง! ไปที่ประตูทางขวาสุด',3500);goal('');G.busy=false;}
function updChase(dt){G.chaseT+=dt;
  for(const s of sheep){if(s.gone||s.type!=='chase')continue;const dx=pl.x-s.x,dy=pl.y-s.y,d=Math.hypot(dx,dy)||1;const v=(s.spd+Math.min(18,G.chaseT*1.2))*dt;const nx=s.x+dx/d*v,ny=s.y+dy/d*v;
    if(!hit(nx,s.y))s.x=nx;else s.y+=(dy>0?1:-1)*v;if(!hit(s.x,ny))s.y=ny;s.ang=Math.atan2(dy,dx);s.walk+=dt*1.5;if(d<11&&G.chaseT>1.2){caught('crowd');return;}}
  for(const s of sheep)if(s.forceLook&&!s.gone&&s.type!=='chase')s.ang=s.gAng=Math.atan2(pl.y-s.y,pl.x-s.x);
  if(biter){const b=biter,dx=pl.x-b.x,dy=pl.y-b.y,d=Math.hypot(dx,dy)||1;moveB(dx/d,dy/d,(58+Math.min(10,G.chaseT))*dt);b.tx=clamp(dx/120,-1,1)*(b.face<0?1:-1);if(d<60&&b.chomp<0){b.chomp=0;sfx.chomp();}if(d<14&&G.chaseT>1.2){caught('biter');return;}}
  if(G.chaseT%3<dt&&!RM)sfx.crowd();
  if(pl.x>WW-24&&pl.y>176&&pl.y<232)escape();}
async function escape(){if(G.busy)return;G.busy=true;G.mode='cut';pl.dir=1;
  for(let i=0;i<20;i++){pl.x+=1.5;pl.walk+=.05;await wait(25);}pl.show=false;await fade(1,900);musWant=0;
  for(let i=0;i<10;i++){tone(rnd(160,240),.12,'triangle',.06*(1-i/10));await wait(160);}
  await lines([['nar','เมษวิ่งเข้าประตูไปโดยไม่หันหลังกลับ'],['nar','เสียงฝีเท้าของฝูงแกะยังดังไล่หลังมา...']]);endScreen();}
function endScreen(){G.mode='end';const p=G.prof,best=Math.max(p.mock,p.drama,p.kind);
  const lean=best<1?'เรื่องทั่ว ๆ ไปในชีวิตประจำวัน':p.mock===best?'มีมและโพสต์ล้อเลียนคนอื่น':p.drama===best?'ข่าวลือและดราม่า':'เรื่องดี ๆ และการให้กำลังใจ';
  const z1=screens.filter(s=>s.read).length;
  $('sum').innerHTML=`<div>อ่านโพสต์ <b>${z1}</b> จาก ${screens.length} โพสต์ในลาน</div><div>ความสนใจของฝูงสูงสุด <b>${Math.round(G.attMax)}%</b> · ถูกฝูงรุม <b>${G.caught}</b> ครั้ง</div>`+
   `<div>ฟีดของเมษเอนไปทาง <b>${lean}</b><br><small style="color:var(--muted)">ฟีดในเกมจำลองระบบแนะนำเนื้อหาแบบง่าย ๆ ไม่ได้แปลว่าทุกแพลตฟอร์มทำงานแบบนี้</small></div>`+
   (G.puiPick?`<div>ในโพสต์ของปุยเมฆ เมษตั้งใจจะ <b>${esc(G.puiPick)}</b><br><small style="color:var(--muted)">แต่ฝูงแกะหันมาก่อนที่นิ้วของเขาจะแตะหน้าจอ</small></div>`:'');
  $('oEnd').hidden=false;$('fade').style.transitionDuration='0ms';$('fade').style.opacity=0;}

/* ---------- เริ่มเกม ---------- */
async function start(){$('oTitle').hidden=true;$('oEnd').hidden=true;buildWorld();buildSheep();buildFloor();biter=null;bubbles=[];floats=[];
  Object.assign(G,{mode:'play',paused:false,att:0,attMax:0,zone:0,zoneSeen:[true,false,false],cp:[46,200],read:new Set(),log:[],prof:{mock:0,drama:0,kind:0},caught:0,glT:16,warned:false,seenT:9,pings:[],busy:true,beatT:0,hints:{},keyDone:false,greyDone:false,puiOn:false,chaseT:0,algo:{},gates:[false,false],puiPick:null});
  for(const s of screens){const p=POSTS[s.id];if(p&&p.heat)s.heat=p.heat;}
  Object.assign(pl,{x:46,y:200,dir:1,walk:0,show:true,knx:0,kny:0});
  $('fade').style.transitionDuration='0ms';$('fade').style.opacity=1;musWant=.4;await wait(200);await fade(0,1400);
  await lines([['id','ยินดีต้อนรับสู่ฟีด เมษ'],['id','ที่นี่ไม่มีใครบังคับให้นายกดอะไรหรอก'],['id','แค่... ทุกครั้งที่นายกด ฝูงจะมองเห็นนายชัดขึ้นอีกนิด'],['id','ลองดูสิ ว่านายจะเดินไปได้ไกลแค่ไหน ก่อนจะกลายเป็นหนึ่งในพวกมัน']]);
  tag('[ ID-404 ออฟไลน์ ]',1800);await wait(1900);
  $('hud').hidden=false;$('zone').hidden=false;$('bPause').hidden=false;$('zone').textContent=ZONES[0].name;banner('',ZONES[0].name,ZONES[0].sub);goal('อ่านโพสต์ 0/3 เพื่อเปิดทางไปต่อ');
  G.busy=false;setTimeout(()=>hint('ลากนิ้วเพื่อเดิน · หลบสายตาฝูง แล้วเข้าไปอ่านโพสต์บนจอ',5000),1200);}
$('bStart').onclick=()=>{aInit();start();};
$('bAgain').onclick=()=>{$('oEnd').hidden=true;start();};
fit();buildWorld();buildSheep();buildFloor();requestAnimationFrame(loop);
window.T_=G;window.TP_=pl;window.TS_=()=>({sheep,screens,biter,bubbles});
})();
