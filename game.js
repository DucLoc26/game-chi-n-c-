
window.addEventListener('DOMContentLoaded',()=>{
'use strict';

const el=id=>document.getElementById(id);
const tau=2*Math.PI;
const rnd=Math.random;
const ctx=id=>(id?el(id):document.createElement('canvas')).getContext('2d');

const g=ctx('sky');
const bg=ctx();
const ink=ctx();
const lake=ctx();
const c=g.canvas;

let W,H,Y,S,d;
let rockets=[],flowers=[];
let t=0,next=1,kind=0;
let demo=true,hold=null;
let mode=false,score=0,until=0,target;
let ac,sound=false;

function line(p,x,y,u,v,col,w=1){
 p.strokeStyle=col;
 p.lineWidth=w;
 p.beginPath();
 p.moveTo(x,y);
 p.lineTo(u,v);
 p.stroke();
}

function glow(p,x,y,r,col,a){
 const grad=p.createRadialGradient(x,y,0,x,y,r);
 grad.addColorStop(0,col);
 grad.addColorStop(.24,col+'55');
 grad.addColorStop(1,col+'00');
 p.globalAlpha=a;
 p.fillStyle=grad;
 p.fillRect(x-r,y-r,r*2,r*2);
 p.globalAlpha=1;
}

// Bầu trời, núi và thành phố
function resize(){
 W=innerWidth;
 H=innerHeight;
 S=Math.min(W*.83,H);
 Y=Math.floor(.775*H);
 d=Math.min(2,devicePixelRatio,Math.sqrt(3000000/W/H));

 for(let p of [bg,g,ink,lake]){
  p.canvas.width=Math.ceil(W*d);
  p.canvas.height=Math.ceil(H*d);
  p.scale(d,d);
 }

 let p=bg;
 let a=p.createLinearGradient(0,0,0,Y);

 ['#020514','#0a1231','#1c2851','#835376']
 .forEach((v,i)=>a.addColorStop(i/3,v));

 p.fillStyle=a;
 p.fillRect(0,0,W,H);

 // Các ngôi sao
 for(let i=0;i<W*H/1450;i++){
  p.fillStyle='rgba(220,232,255,'+rnd()*.65+')';
  let s=.4+rnd();
  p.fillRect(W*rnd(),Y*rnd(),s,s);
 }

 // Những dãy núi phía xa
 for(let j=0;j<3;j++){
  p.fillStyle=['#272447','#141931','#070b1b'][j];
  p.beginPath();
  p.moveTo(0,Y);

  for(let x=0;x<=W+2;x+=2){
   let u=x/W;
   p.lineTo(x,Y-S*(
    .08-j*.024+
    Math.abs(u-.5)*.2+
    .026*Math.sin(17*u+4*j)+
    .011*Math.cos(45*u+j)+
    .004*rnd()
   ));
  }

  p.lineTo(W,Y);
  p.fill();
 }

 // Tòa nhà và cửa sổ
 for(let x=0;x<W;){
  let w=6+rnd()*20;
  let h=4+rnd()**3*S*.108;

  p.fillStyle='#080d20';
  p.fillRect(x,Y-h,w,h+1);

  for(let i=x+2;i<x+w-2;i+=4){
   for(let y=Y-h+3;y<Y;y+=5){
    if(rnd()<.33){
     p.fillStyle=rnd()<.7?'#ffc58b99':'#9adcff99';
     p.fillRect(i,y,1.6,2);
    }
   }
  }
  x+=w;
 }

 // Đèn ven hồ
 for(let x=0;x<W;x+=3+rnd()*10){
  let col=rnd()<.72?'#ffc384':'#98cdff';
  let y=Y-rnd()*6;

  glow(p,x,y,8,col,.5);
  p.fillStyle=col;
  p.fillRect(x,y,2,1.5);
 }

 rockets=[];
 flowers=[];
 hold=null;

 if(mode)aim();
 else if(demo){
  burst(.5*W,.30*H,1,.79);
  burst(.23*W,.43*H,2,.53);
  burst(.79*W,.38*H,3,.46);
 }
}

// Bảng màu pháo hoa
const colors=[
 '#ffbc53','#ff477e','#54c9ff',
 '#ae76ff','#42ffce','#ff7242'
];

// Phân bố hạt trên hình cầu ba chiều
function star(k,i,n){
 let a=tau*i/n;
 let z=1-2*i/n;
 let r=Math.sqrt(1-z*z);
 let b=i*2.39996;

 if(k===4){
  return [
   Math.sin(a)**3,
   -(13*Math.cos(a)-5*Math.cos(2*a)
   -2*Math.cos(3*a)-Math.cos(4*a))/17
  ];
 }

 if(k===3&&i%3){
  return [
   Math.cos(a)*1.18,
   Math.sin(a)*.33-.32*Math.cos(a)
  ];
 }

 let m=k===3?.55:
       k===1?(.55+rnd()*.6):(.88+rnd()*.2);

 return [r*Math.cos(b)*m,r*Math.sin(b)*m];
}

function color(k,i,n,pick){
 if(k===5)return colors[Math.floor(i*6/n)];
 if(k===3)return i%3?'#ffda8c':'#50cfff';
 if(k===4)return i%3?'#ff437e':'#ffabca';
 return i%7===0?'#fff1ca':k===1?'#ffb84a':pick;
}

// Thanh lựa chọn pháo hoa
const names=[
 'Ngẫu nhiên','Liễu vàng','Mẫu đơn',
 'Sao Thổ','Trái tim','Cầu vồng'
];

function select(k){
 kind=k;
 [...el('bar').children].forEach((b,i)=>{
  b.classList.toggle('on',k===i);
 });
}

names.forEach((name,k)=>{
 let btn=document.createElement('button');
 let p=ctx();

 p.canvas.width=p.canvas.height=100;
 p.globalCompositeOperation='lighter';

 for(let i=0;i<82;i++){
  let [x,y]=star(k,i,82);
  let col=k?color(k,i,82,'#c075ff'):'#ffe29e';

  x=50+x*36;
  y=47+y*35+(k===1?10:0);

  if(k!==4)line(p,50,49,x,y,col+'77',1.4);

  glow(p,x,y,5,col,.85);
  p.fillStyle=col;
  p.fillRect(x,y,2.5,2.5);
 }

 if(!k){
  p.clearRect(0,0,100,100);
  p.fillStyle='#ffe4a9';
  p.font='58px Georgia';
  p.fillText('✧',26,71);
 }

 btn.append(p.canvas,name);

 btn.onclick=()=>{
  select(k);
  if(!mode){
   setDemo(false);
   launch(W*.5,H*.34);
  }
 };

 el('bar').append(btn);
});

select(0);

// Âm thanh tổng hợp bằng Web Audio
function noise(boom){
 if(!sound||!ac)return;

 let len=boom?2.6:.63;
 let rate=ac.sampleRate;
 let buf=ac.createBuffer(1,rate*len,rate);
 let data=buf.getChannelData(0);
 let bass=0;

 for(let i=0;i<data.length;i++){
  let z=i/rate;
  let v=rnd()*2-1;

  bass+=.023*(v-bass);

  data[i]=boom?
   (
    bass*3*Math.exp(-2.4*z)+
    v*.42*Math.exp(-38*z)+
    Math.sin(340*z+7*(1-Math.exp(-55*z)))*
    .26*Math.exp(-8*z)
   ):
   (
    v*.09+.036*Math.sin(3700*z+5200*z*z)
   )*Math.sin(Math.PI*z/len);
 }

 let src=ac.createBufferSource();
 src.buffer=buf;
 src.playbackRate.value=.86+.24*rnd();
 src.connect(ac.destination);
 src.start(ac.currentTime+(boom?.09:0));
}

// Tạo quỹ đạo bay
function launch(x,y){
 if(rockets.length>8)return;

 rockets.push({
  x,
  y:Math.max(.12*H,Math.min(y,Y-S*.11)),
  ox:W*.5+(rnd()-.5)*W*.36,
  start:t,
  dur:.54+rnd()*.31,
  k:kind||1+Math.floor(5*rnd())
 });

 noise(false);
}

// Tạo một chùm pháo hoa
function burst(x,y,k,age=0){
 let pick=age?
  (k===2?colors[1]:colors[2]):
  colors[Math.floor(6*rnd())];

 let n=k===4?115:
  Math.floor((S<460?156:246)*(k===1?1.25:1));

 let pts=[];

 for(let i=0;i<n;i++){
  let [u,v]=star(k,i,n);

  pts.push({
   u,v,
   col:color(k,i,n,pick),
   life:(k===1?2.2:1.28)+rnd()*.88,
   seed:rnd()
  });
 }

 let col=k===1?colors[0]:
         k===4?colors[1]:
         k===3?colors[2]:pick;

 flowers.push({
  x,y,k,pts,col,
  start:t-age,
  r:S*(k===1?.27:.16+rnd()*.075)
 });

 if(flowers.length>11)flowers.shift();

 if(!age)noise(true);
}

// Vẽ hiệu ứng theo từng khung hình
function paint(dt){
 g.globalCompositeOperation='source-over';
 g.drawImage(bg.canvas,0,0,W,H);

 // Làm mờ dần vệt sáng
 ink.globalCompositeOperation='destination-out';
 ink.fillStyle='rgba(0,0,0,'+
  (1-Math.exp(-dt*4.5))+')';

 ink.fillRect(0,0,W,H);

 ink.globalCompositeOperation='lighter';
 g.globalCompositeOperation='lighter';

 // Pháo đang bay
 rockets=rockets.filter(o=>{
  let u=(t-o.start)/o.dur;

  if(u>=1){
   burst(o.x,o.y,o.k);
   return false;
  }

  let x=o.ox+(o.x-o.ox)*u;
  let y=o.y+(Y-o.y)*(1-u)**1.72;

  line(ink,x,y,o.px??x,o.py??Y,'#ffae49',1.6);

  o.px=x;
  o.py=y;

  glow(g,x,y,18,'#ffb441',.9);

  g.fillStyle='#fffad9';
  g.fillRect(x-1,y-2,2.5,5);

  ink.fillStyle='#ffe1a1';

  for(let i=0;i<5;i++){
   ink.fillRect(x+6*rnd()-3,y+12*rnd(),1,1);
  }

  return true;
 });

 // Pháo hoa đang nở
 flowers=flowers.filter(f=>{
  let a=t-f.start;

  if(a>3.2)return false;

  let willow=f.k===1;
  let r=f.r*(1-Math.exp(-2.1*a));
  let fall=S*a*a*(willow?.052:.04);

  // Ánh sáng lan trên trời
  glow(g,f.x,f.y,.39*S,f.col,.23*Math.exp(-1.55*a));

  if(a<.24){
   glow(g,f.x,f.y,.135*S,'#fff0d0',1-a/.24);
  }

  for(let p of f.pts){
   if(a>p.life)continue;

   let z=a/p.life;
   let x=f.x+p.u*r+S*.012*a*a;
   let y=f.y+p.v*r+fall*(.85+p.seed*.3);

   let alpha=Math.min(1,(1-z)*2.6)*
    (.78+.22*Math.sin(24*a+p.seed*18));

   if(p.x===undefined){
    let m=f.k===4?.9:.22+p.seed*.4;

    p.x=f.x+p.u*r*m;
    p.y=f.y+p.v*r*m+fall*m*m;
   }

   ink.globalAlpha=alpha*.78;

   line(ink,p.x,p.y,x,y,p.col,.65+p.seed);

   // Tàn lửa nhỏ
   if(rnd()<.48){
    ink.fillStyle='#ffe8b7';
    ink.fillRect(x+4*rnd()-2,y+5*rnd(),1.35,1.35);
   }

   p.x=x;
   p.y=y;

   if(z>.56&&rnd()<.37)continue;

   g.globalAlpha=alpha;

   g.fillStyle=p.col;
   g.fillRect(x-1.2,y-1.2,2.4,2.4);

   g.fillStyle='#ffffee';
   g.fillRect(x-.6,y-.6,1.3,1.3);

   if(p.seed>.57){
    glow(g,x,y,6+p.seed*5,p.col,alpha*.52);
   }
  }

  g.globalAlpha=ink.globalAlpha=1;

  return true;
 });

 g.drawImage(ink.canvas,0,0,W,H);

 if(!flowers.length&&!rockets.length){
  ink.clearRect(0,0,W,H);
 }

 // Phản chiếu pháo hoa xuống mặt nước
 lake.drawImage(c,0,0,W,H);

 g.globalCompositeOperation='source-over';
 g.fillStyle='#040d20';
 g.fillRect(0,Y,W,H-Y);

 for(let i=0;i<H-Y;i+=2){
  let u=i/(H-Y);

  let wave=Math.sin(115*i+t*3)
   +Math.sin(3*i-t*2)+rnd()-.5;

  g.globalAlpha=(.58-.32*u)*(.58+rnd()*.42);

  g.drawImage(
   lake.canvas,
   0,
   Math.max(0,(Y-3-Y*.94*u**1.35)*d),
   W*d,3*d,
   wave*(1+u*6)-8,
   Y+i,W+16,2.15
  );
 }

 g.globalAlpha=1;
}

// Chế độ trình diễn
function setDemo(on){
 demo=on;
 next=t;

 el('auto').classList.toggle('on',on);

 el('auto').textContent=
  on?'Ⅱ Trình diễn':'▷ Trình diễn';
}

// Sinh mục tiêu
function aim(){
 let top=Math.min(H*.5,Math.max(112,H*.22));

 target={
  x:W*(.15+.7*rnd()),
  y:top+(H*.62-top)*rnd(),
  r:Math.max(27,S*.052)
 };
}

// Chế độ thử thách
function challenge(on){
 el('end').close();

 mode=on;
 setDemo(false);
 hold=null;

 el('hud').hidden=!on;
 el('auto').hidden=on;

 el('mode').textContent=
  on?'✕ Kết thúc':'◎ Thử thách';

 el('hint').textContent=on?
  'Chạm đúng vòng sáng để ghi điểm':
  'Chạm để bắn · Giữ để bắn liên tục';

 if(on){
  score=0;
  until=performance.now()/1000+30;
  aim();
  rockets=[];
  flowers=[];
 }
}

function shoot(x,y){
 if(mode){
  if(performance.now()/1000>=until)return;

  if(Math.hypot(x-target.x,y-target.y)<=target.r){
   score+=10;
   launch(target.x,target.y);
   aim();
  }else{
   score=Math.max(0,score-2);
  }
 }else{
  setDemo(false);
  launch(x,y);
  next=t+.18;
 }
}

// Chuột và màn hình cảm ứng
c.onpointerdown=e=>{
 if(!e.isPrimary)return;

 c.setPointerCapture(e.pointerId);

 shoot(e.clientX,e.clientY);

 if(!mode)hold=e;
};

c.onpointermove=e=>{
 if(hold&&e.isPrimary)hold=e;
};

c.onpointerup=c.onpointercancel=
c.onlostpointercapture=()=>hold=null;

el('auto').onclick=()=>setDemo(!demo);
el('mode').onclick=()=>challenge(!mode);
el('again').onclick=()=>challenge(true);
el('free').onclick=()=>challenge(false);

// Bật tắt âm thanh
el('audio').onclick=async()=>{
 try{
  ac??=new (window.AudioContext||window.webkitAudioContext)();

  sound=!sound;

  if(sound)await ac.resume();
  else await ac.suspend();

  el('waves').setAttribute(
   'd',
   sound?
   'M16 9q3 3 0 6m3-9q6 6 0 12':
   'm16 10 5 5m0-5-5 5'
  );

  el('audio').classList.toggle('on',sound);
 }catch{
  sound=false;
  el('hint').textContent='Trình duyệt không hỗ trợ âm thanh';
 }
};

// Toàn màn hình
if(!document.fullscreenEnabled){
 el('full').hidden=true;
}

el('full').onclick=async()=>{
 try{
  if(document.fullscreenElement){
   await document.exitFullscreen();
  }else{
   await document.documentElement.requestFullscreen();
  }
 }catch{
  el('hint').textContent='Không thể mở toàn màn hình';
 }
};

// Vòng lặp chính
let last=0;

function frame(ms){
 let dt=Math.min(.055,(ms-last)/1000);

 last=ms;
 t+=dt;

 if(t>=next){
  if(hold){
   shoot(hold.clientX,hold.clientY);
  }else if(demo){
   launch(W*(.15+.7*rnd()),H*(.205+.30*rnd()));
   next=t+.55+rnd()*.65;
  }
 }

 paint(dt);

 if(mode){
  let left=Math.ceil(until-ms/1000);

  el('hud').textContent=
   score+' điểm   ·   '+left+' giây';

  let {x,y,r}=target;

  glow(g,x,y,r*1.5,'#ffab38',.4);

  for(let a of [r,r*.72+3*Math.sin(t*6),3]){
   g.strokeStyle='#fff1bc';
   g.lineWidth=2;
   g.beginPath();
   g.arc(x,y,a,0,tau);
   g.stroke();
  }

  if(left<=0){
   let best=score;

   try{
    best=Math.max(score,Number(localStorage.daSac)||0);
    localStorage.daSac=best;
   }catch{}

   el('result').textContent=
    score+' điểm · Kỷ lục '+best;

   challenge(false);
   el('end').showModal();
  }
 }

 requestAnimationFrame(frame);
}

window.onresize=resize;
window.onblur=()=>hold=null;

resize();
requestAnimationFrame(frame);
});
