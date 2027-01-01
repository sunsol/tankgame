/* 射击特写动画本体: 游戏弹窗(shot_popup.html)与演示页(tank_shot.html)共用。依赖 src/sfx.js, 页面里要有 <canvas id="cv">。 */
const $=id=>document.getElementById(id), cv=$('cv'), g=cv.getContext('2d');
const P={angle:50,size:85,result:'kill',pos:0,gun:1,text:'',name:'',ts:[],def:[]};
const opt={loop:false,sound:true,beforeFire:null}; // 页面可改
const POS=['正面炮塔','正面坦身','左侧炮塔','左侧坦身','背面炮塔','背面坦身','右侧炮塔','右侧坦身'];

/* ---------- 3D 模型：凸棱柱，x=左右 y=高 z=车头方向 ---------- */
function prism(profile,x0,x1){ // profile: [z,y] 凸多边形，沿 x 拉伸
 const a=profile.map(([z,y])=>[x0,y,z]),b=profile.map(([z,y])=>[x1,y,z]),f=[a,b];
 profile.forEach((_,i)=>{const j=(i+1)%profile.length;f.push([a[i],a[j],b[j],b[i]])});return f}
function frustum(b,t,y0,y1){ // [半宽, 后z, 前z]
 const q=(s,y)=>[[-s[0],y,s[1]],[s[0],y,s[1]],[s[0],y,s[2]],[-s[0],y,s[2]]],A=q(b,y0),B=q(t,y1),f=[A,B];
 for(let i=0;i<4;i++){const j=(i+1)%4;f.push([A[i],A[j],B[j],B[i]])}return f}
function tube(cx,cy,r,z0,z1,n=8){return prism([[0,0],[0,0]],0,0)&&(()=>{const ring=z=>Array.from({length:n},(_,i)=>{const a=i/n*6.2832;return[cx+Math.cos(a)*r,cy+Math.sin(a)*r,z]});const A=ring(z0),B=ring(z1),f=[A,B];for(let i=0;i<n;i++){const j=(i+1)%n;f.push([A[i],A[j],B[j],B[i]])}return f})()}
const trackProfile=[[-2.55,.55],[-2.2,.05],[1.95,.05],[2.55,.6],[2.4,.9],[-2.45,.9]];
// 车体分上下两层，挡泥板夹在中间；按从下到上的顺序画，上层才不会被挡泥板盖住
const HULL_LOW=prism([[-2.45,.55],[2.0,.55],[2.55,.95],[2.45,1.03],[-2.37,1.03]],-.95,.95);
const HULL_TOP=prism([[-2.37,1.03],[2.39,1.03],[1.55,1.45],[-2.3,1.45]],-.95,.95);
const DECK=prism([[-2.6,.93],[2.55,.93],[2.45,1.03],[-2.55,1.03]],-1.38,1.38);
const TURRET=frustum([.9,-1.15,.85],[.66,-.95,.55],1.45,2.2);
const CUPOLA=tube(0,0,.3,0,0).length&&(()=>{const n=8,r=(y,s)=>Array.from({length:n},(_,i)=>{const a=i/n*6.2832;return[Math.cos(a)*s,y,-.55+Math.sin(a)*s]});const A=r(2.2,.34),B=r(2.48,.3),f=[A,B];for(let i=0;i<n;i++){const j=(i+1)%n;f.push([A[i],A[j],B[j],B[i]])}return f})();
const MANTLET=frustum([.42,.75,1.05],[.34,.6,.92],1.55,2.05);
const BARREL=tube(0,1.8,.11,1.0,3.5), MUZZLE=tube(0,1.8,.16,3.5,3.85);
/* 引线落点，下标=命中位置：0正面炮塔 1正面坦身 2左侧炮塔 3左侧坦身 4背面炮塔 5背面坦身 6右侧炮塔 7右侧坦身（车头朝+z时左侧为+x） */
const ANCH=[[.45,2.02,.72],[.5,1.2,2.05],[.8,1.85,-.45],[1.37,.98,-.7],[0,1.85,-1.07],[.35,1.0,-2.42],[-.8,1.85,-.45],[-1.37,.98,-.7]];
let W=640,H=480,view={};
function project(p){const [x,y,z]=p,X=x*view.c-z*view.s,D=x*view.s+z*view.c,Y=y-1.25,Yr=Y*.995-D*.10,Dr=Y*.10+D*.995,k=view.u*22/(22-Dr);return[view.cx+X*k,view.cy-Yr*k,Dr]}
function drawSolid(faces,o={}){
 const ctr=[0,0,0];let n=0;faces.forEach(f=>f.forEach(v=>{v.forEach((c,i)=>ctr[i]+=c);n++}));ctr.forEach((_,i)=>ctr[i]/=n);
 for(const f of faces){
  // 用面法线朝向判断是否可见
  const a=f[0],b=f[1],c=f[2],u=b.map((v,i)=>v-a[i]),w=c.map((v,i)=>v-a[i]);
  let N=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
  const m=[0,1,2].map(i=>f.reduce((s,v)=>s+v[i],0)/f.length);
  if(N[0]*(m[0]-ctr[0])+N[1]*(m[1]-ctr[1])+N[2]*(m[2]-ctr[2])<0)N=N.map(v=>-v);
  const D=N[0]*view.s+N[2]*view.c, vis=N[1]*.10+D*.995; if(vis<=1e-6)continue;
  const len=Math.hypot(...N),lit=Math.max(0,(N[1]*.7+D*.5-(N[0]*view.c-N[2]*view.s)*.4)/len);
  g.beginPath();f.forEach((v,i)=>{const q=project(v);i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])});g.closePath();
  g.fillStyle=o.burnt?`rgb(${18+lit*25},${12+lit*10},12)`:`rgb(${6+lit*12},${14+lit*30},${44+lit*78})`;g.fill();
  g.strokeStyle=o.burnt?'#8a4a35':'#5c93ff';g.lineWidth=Math.max(1,view.u/48);g.stroke();
 }}
function wheels(x,burnt){ // 只画朝向镜头一侧的负重轮
 if(view.s*x<=.03)return;
 const zs=[-2.1,-1.35,-.65,.05,.75,1.45,2.05];
 zs.forEach((z,i)=>{const r=(i===0||i===6)?.27:.33,y=(i===0||i===6)?.56:.42;g.beginPath();
  for(let k=0;k<=14;k++){const a=k/14*6.2832,q=project([x,y+Math.sin(a)*r,z+Math.cos(a)*r]);k?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1])}
  g.fillStyle=burnt?'#140a08':'#061235';g.fill();g.strokeStyle=burnt?'#8a4a35':'#7fb0ff';g.stroke();
  const h=project([x,y,z]);g.fillStyle=burnt?'#8a4a35':'#7fb0ff';g.fillRect(h[0]-1.5,h[1]-1.5,3,3)})}
function drawTank(pop,burnt){
 const o={burnt},near=view.s>=0?1:-1;
 const track=s=>{drawSolid(prism(trackProfile,s*.95,s*1.35),o);if(s===near)wheels(s*1.35,burnt)};
 const top=()=>{g.save();if(pop){const c=project([0,1.8,-.2]);g.translate(c[0]+pop.dx*view.u,c[1]-pop.dy*view.u);g.rotate(pop.rot);g.translate(-c[0],-c[1])}
  const gun=()=>{drawSolid(MANTLET,o);const parts=view.c>=0?[BARREL,MUZZLE]:[MUZZLE,BARREL];parts.forEach(p=>drawSolid(p,o))};
  if(view.c<0)gun();drawSolid(TURRET,o);drawSolid(CUPOLA,o);if(view.c>=0)gun();g.restore()};
 track(-near);drawSolid(HULL_LOW,o);track(near);drawSolid(DECK,o);drawSolid(HULL_TOP,o);top();
}

/* ---------- 界面文字与引线 ---------- */
const font=(px,b)=>`${b?'700 ':''}${px}px ui-monospace,Consolas,"PingFang SC","Microsoft YaHei",monospace`;
const facing=()=>[view.c,view.s,-view.c,-view.s]; // 正、左、背、右 朝向镜头的程度
function callouts(hit){
 const narrow=W<500,bw=narrow?118:156,bh=narrow?40:48,fs=narrow?11:13,vis=facing().map(v=>v>.08);
 [0,1].forEach(part=>{
  const y=part?H-bh-34:64,list=[0,1,2,3].filter(f=>vis[f]).map(f=>({pos:f*2+part,a:project(ANCH[f*2+part])})).sort((m,n)=>m.a[0]-n.a[0]);
  list.forEach((it,k)=>{
   const left=list.length>1?k===0:it.a[0]<=W/2+1,x=left?10:W-bw-10,a=it.a,col=hit===it.pos?'#ffc247':'#4f86ff';
   const sx=left?x+bw:x,sy=y+bh/2,ex=left?sx+14:sx-14;
   g.strokeStyle=col;g.lineWidth=1.5;g.beginPath();g.moveTo(sx,sy);g.lineTo(ex,sy);g.lineTo(a[0],a[1]);g.stroke();
   g.strokeRect(a[0]-4,a[1]-4,8,8);
   g.fillStyle='rgba(0,0,0,.82)';g.fillRect(x,y,bw,bh);g.strokeRect(x,y,bw,bh);
   g.textAlign='left';g.textBaseline='middle';g.font=font(fs);g.fillStyle='#e8eeff';g.fillText(`${it.pos} ${POS[it.pos]}`,x+7,y+bh*.3);
   g.fillStyle='#6fd6ff';g.fillText('TS',x+7,y+bh*.72);g.fillStyle='#ff6060';g.fillText('DEF',x+bw*.52,y+bh*.72);
   g.font=font(fs+2,true);g.fillStyle='#fff';g.fillText(P.ts[it.pos],x+28,y+bh*.72);g.fillText(P.def[it.pos],x+bw*.52+fs*2.4,y+bh*.72);
  })})
}
function crosshair(x,y,r,col){g.strokeStyle=col;g.lineWidth=2;g.beginPath();g.arc(x,y,r,0,6.2832);
 for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){g.moveTo(x+a*r*.45,y+b*r*.45);g.lineTo(x+a*r*1.55,y+b*r*1.55)}g.stroke();g.fillStyle=col;g.fillRect(x-1.5,y-1.5,3,3)}

/* ---------- 台词 ---------- */
function line(){
 if(P.text.trim())return P.text.trim();
 const far=P.size<55,side=(P.pos>>1)%2===1,rear=(P.pos>>1)===2;
 const L={miss:far?['距离太远，打了个寂寞','瞄得挺认真，打得挺随意']:['运气太差！','这么大个靶子都能打飞？','炮手，你昨晚没睡好吗？'],
  bounce:side?['打中了！可惜啃不动','角度不对，跳弹！']:rear?['连屁股都打不穿？','差一点点就击穿了']:['正面太硬，铛的一声！','跳弹！绕到侧面去'],
  kill:far?['神射手！超远距离击毁','这都能中？运气爆棚']:rear?['背后一炮，干脆利落','偷屁股成功！']:side?['侧面开花！','击爆！弹药库起火']:['正面击穿！一发入魂','目标击毁！']}[P.result];
 return L[Math.floor(Math.random()*L.length)]}

/* ---------- 音效（Web Audio 实时合成，不需要音频文件） ---------- */
let AC=null,SFX=null;
function unlock(){ // 浏览器要求：声音必须由一次点击/按键开启
 const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
 if(!AC){AC=new C();SFX=synth(AC)}if(AC.state==='suspended')AC.resume()}
function sfx(name,arg){if(SFX&&AC.state==='running'&&opt.sound)SFX[name](arg)}

/* ---------- 动画 ---------- */
let shot=null,parts=[],last=0;
const T={aim:2100,fly:2450,end:6200};
const rnd=(a,b)=>a+Math.random()*(b-a);
function reset(){shot=null;parts=[]}
function fire(){opt.beforeFire?.();parts=[];
 shot={t0:performance.now(),ph:[0,1,2,3].map(()=>rnd(0,6.2832)),pos:P.pos,text:line(),miss:[(Math.random()<.5?-1:1)*rnd(2.9,3.6),rnd(.3,1.6)],hitDone:false}}
function target(){ // 瞄准点（屏幕坐标）
 const a=project(ANCH[shot?shot.pos:P.pos]);
 if(shot&&P.result==='miss')return[view.cx+shot.miss[0]*view.u,a[1]-shot.miss[1]*view.u*.6];
 return a}
function emit(x,y,n,kind){for(let k=0;k<n;k++){const a=rnd(0,6.2832),v=rnd(.4,kind==='spark'?7:5)*view.u/40;
 parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-(kind==='smoke'?1.2:1),life:rnd(.5,1),kind,r:rnd(2,kind==='fire'?10:kind==='smoke'?14:3)*view.u/40})}}
function particles(dt){const k=dt/16.7;parts=parts.filter(p=>p.life>0);
 for(const p of parts){p.x+=p.vx*k;p.y+=p.vy*k;if(p.kind==='smoke'){p.vy-=.02*k;p.r+=.12*k;p.life-=.008*k}else if(p.kind==='dust'){p.vx*=.95;p.vy*=.93;p.r+=.2*k;p.life-=.02*k}else{p.vy+=.14*k;p.life-=(p.kind==='spark'?.035:.022)*k}
  const l=Math.max(0,Math.min(1,p.life));
  if(p.kind==='spark'){g.strokeStyle=`rgba(255,${200+55*l|0},150,${l})`;g.lineWidth=2;g.beginPath();g.moveTo(p.x,p.y);g.lineTo(p.x-p.vx*2,p.y-p.vy*2);g.stroke();continue}
  g.fillStyle=p.kind==='fire'?`rgba(255,${60+180*l|0},20,${l})`:p.kind==='smoke'?`rgba(90,90,105,${l*.55})`:`rgba(170,140,100,${l*.6})`;
  g.fillRect(p.x-p.r,p.y-p.r,p.r*2,p.r*2)}}
function frame(now){
 const dt=Math.min(50,now-last||16);last=now;
 const r=cv.getBoundingClientRect(),dpr=devicePixelRatio||1;W=r.width;H=Math.round(Math.max(400,Math.min(540,W*.72)));
 if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);cv.style.height=H+'px'}
 g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);
 const rad=P.angle*Math.PI/180;view={c:Math.cos(rad),s:Math.sin(rad),cx:W/2,cy:H*.54,u:Math.min(W/8.2,H/6)*P.size/100};
 let t=shot?now-shot.t0:-1;
 if(t>T.end&&opt.loop){fire();t=0}
 const hit=shot&&t>=T.fly,kill=hit&&P.result==='kill',bounce=hit&&P.result==='bounce';
 g.save();
 if(kill&&t<T.fly+500){const m=(1-(t-T.fly)/500)*9;g.translate(rnd(-m,m),rnd(-m,m))}
 // 地面网格
 g.strokeStyle='#101c48';g.lineWidth=1;
 for(let i=-6;i<=6;i++){const a=project([i,0,-6]),b=project([i,0,6]),c=project([-6,0,i]),d=project([6,0,i]);g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.moveTo(c[0],c[1]);g.lineTo(d[0],d[1]);g.stroke()}
 let pop=null;
 if(kill){const s=Math.min(1.25,(t-T.fly)/1000);pop={dx:s*.7,dy:Math.max(-.55,s*4.2-s*s*3.8),rot:Math.min(2.6,s*2.6)}}
 g.save();if(bounce&&t<T.fly+260)g.translate(rnd(-3,3),0);drawTank(pop,kill&&t>T.fly+250);g.restore();
 if(!kill)callouts(shot&&P.result!=='miss'&&t>T.aim?shot.pos:-1);
 // 瞄准与开火
 const tg=target();
 if(t<T.fly){
  const p=t<0?0:Math.min(1,t/T.aim),n=now/1000,[a1,a2,a3,a4]=shot?shot.ph:[0,1,2,3],
   wx=W*(.5+.44*(Math.sin(n*3.1+a1)*.7+Math.sin(n*7.3+a2)*.3)),wy=H*(.5+.40*(Math.sin(n*4.3+a3)*.7+Math.sin(n*8.9+a4)*.3)),
   q0=Math.max(0,Math.min(1,(t-(T.aim-300))/300)),lock=q0*q0*(3-2*q0);
  crosshair(wx+(tg[0]-wx)*lock,wy+(tg[1]-wy)*lock,Math.max(11,view.u*.34),p>=1?'#ff6060':'#e8eeff');
  if(t>=T.aim){if(!shot.boom){shot.boom=true;sfx('gun',P.gun)}
   const q=(t-T.aim)/(T.fly-T.aim),sx=W/2,sy=H+10,x=sx+(tg[0]-sx)*q,y=sy+(tg[1]-sy)*q;
   if(q<.4){g.fillStyle=`rgba(255,220,120,${1-q/.4})`;g.beginPath();g.arc(sx,H,60*(1-q),0,6.2832);g.fill()}
   g.strokeStyle='#ffdf8a';g.lineWidth=7*(1-q)+2;g.beginPath();g.moveTo(x-(tg[0]-sx)*.14,y-(tg[1]-sy)*.14);g.lineTo(x,y);g.stroke()}
 }else{
  if(!shot.hitDone){shot.hitDone=true;sfx(P.result);
   if(P.result==='bounce')emit(tg[0],tg[1],34,'spark');
   if(P.result==='kill'){const c=project([0,1.5,0]);emit(c[0],c[1],90,'fire');emit(c[0],c[1],40,'spark');emit(c[0],c[1],25,'smoke')}}
  const q=t-T.fly;
  if(P.result==='miss'){ // 炮弹飞过，远处扬尘
   if(q<260){const k=q/260,sx=W/2,sy=H,ex=tg[0]+(tg[0]-sx)*.3*k,ey=tg[1]+(tg[1]-sy)*.3*k;g.strokeStyle=`rgba(255,223,138,${1-k})`;g.lineWidth=2;g.beginPath();g.moveTo(tg[0],tg[1]);g.lineTo(ex,ey);g.stroke()}
   else if(!shot.dust){shot.dust=true;emit(tg[0]+(tg[0]-W/2)*.3,Math.min(view.cy+view.u,H-20),26,'dust')}}
  if(P.result==='bounce'){if(q<420){const k=q/420,d=tg[0]<W/2?-1:1,x=tg[0]+d*k*W*.3,y=tg[1]-k*H*.45;g.strokeStyle=`rgba(255,223,138,${1-k})`;g.lineWidth=3;g.beginPath();g.moveTo(x-d*26,y+34);g.lineTo(x,y);g.stroke()}
   if(q<900){g.fillStyle='#ffc247';g.font=font(26,true);g.textAlign='center';g.fillText('铛！',tg[0],tg[1]-22-q*.03)}}
  if(kill&&Math.random()<dt/55){const c=project([rnd(-.5,.5),1.45,rnd(-1,.6)]);emit(c[0],c[1],2,'fire');if(Math.random()<.6)emit(c[0],c[1]-8,1,'smoke')}
 }
 particles(dt);
 if(kill&&t<T.fly+180){g.fillStyle=`rgba(255,240,200,${1-(t-T.fly)/180})`;g.fillRect(-20,-20,W+40,H+40)}
 g.restore();
 // 顶部台词与底部车名
 g.textAlign='center';g.textBaseline='middle';
 if(hit&&t>T.fly+150){const n=Math.ceil((t-T.fly-150)/55),s=[...shot.text].slice(0,n).join(''),col=P.result==='kill'?'#ff6060':P.result==='bounce'?'#ffc247':'#e8eeff';
  let px=Math.min(34,W/14);g.font=`700 ${px}px "PingFang SC","Microsoft YaHei",sans-serif`;
  const w=g.measureText(shot.text).width;if(w>W-24){px*=(W-24)/w;g.font=`700 ${px}px "PingFang SC",sans-serif`}
  g.fillStyle=col;g.fillText(s,W/2,32)}
 else{g.fillStyle='#8a98c4';g.font=font(14);g.fillText(shot?'瞄准中…':'按「开火」',W/2,32)}
 g.fillStyle='#8a98c4';g.font=font(12);g.fillText(`${P.name}　视角 ${P.angle}°`,W/2,H-14);
 requestAnimationFrame(frame)}
