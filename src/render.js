/* 本文件由原 game.html 按编号分区机械拆出，加载顺序见 battle.html；共享全局作用域，勿单独改名变量。 */
/**
 * ================ 10. 镜头与绘制 ================
 */
function clamp(){cam.z=Math.max(Math.min(W/WW,H/WH),Math.min(64,cam.z));
 const vw=W/cam.z,vh=H/cam.z;cam.x=vw>=WW?(WW-vw)/2:Math.max(-1,Math.min(WW-vw+1,cam.x));cam.y=vh>=WH?(WH-vh)/2:Math.max(-1,Math.min(WH-vh+1,cam.y))}
function focus(h){const[x,y]=POS[h],vw=W/cam.z,vh=H/cam.z;if(x<cam.x+2.5||x>cam.x+vw-2.5||y<cam.y+2.5||y>cam.y+vh-2.5){cam.x=x-vw/2;cam.y=y-vh/2;clamp()}}
function zoom(f,sx=W/2,sy=H/2){const wx=cam.x+sx/cam.z,wy=cam.y+sy/cam.z;cam.z*=f;clamp();cam.x=wx-sx/cam.z;cam.y=wy-sy/cam.z;clamp()}
function home(){
 const a=alive(0);
 if(!a.length){
  if(zone.size){const[x,y]=POS[zoneCenter()];cam.z=30;clamp();cam.x=x-W/cam.z/2;cam.y=y-H/cam.z/2;clamp()}
  else{cam.z=Math.min(W/WW,H/WH);clamp()}
  return;
 }
 const xs=a.map(u=>POS[u.at][0]),ys=a.map(u=>POS[u.at][1]),x0=Math.min(...xs),x1=Math.max(...xs),y=ys.reduce((p,q)=>p+q,0)/a.length;
 cam.z=Math.min(34,Math.max(20,W/(Math.max(12,x1-x0+8))));clamp();cam.x=(x0+x1)/2-W/cam.z/2;cam.y=y-H/cam.z*.66;clamp();
}
function resize(){W=$('board').clientWidth;H=$('board').clientHeight;const d=Math.min(2,devicePixelRatio||1);cv.width=W*d;cv.height=H*d;clamp()}

function terrainOn(g,i){
 const[x,y]=POS[i],t=map[i];if(!TER[t])return;
 g.fillStyle=TER[t].f;g.fillRect(x-.505,y-.505,1.01,1.01);
 g.strokeStyle='rgba(60,40,10,.15)';g.lineWidth=.028;g.strokeRect(x-.5,y-.5,1,1);
 const line=(c,w,pts)=>{g.strokeStyle=c;g.lineWidth=w;g.beginPath();for(const[a,b,d,e]of pts){g.moveTo(x+a,y+b);g.lineTo(x+d,y+e)}g.stroke()};
 const box=(c,a,b,w,h)=>{g.fillStyle=c;g.fillRect(x+a,y+b,w,h)};
 const poly=(pts,f)=>{g.fillStyle=f;g.beginPath();pts.forEach((p,k)=>g[k?'lineTo':'moveTo'](x+p[0],y+p[1]));g.fill()};
 if(t==='desert'&&(i*7)%5===0){g.strokeStyle='#bb9a58';g.lineWidth=.05;g.beginPath();g.arc(x,y+.25,.34,Math.PI*1.2,Math.PI*1.8);g.stroke()}
 if(t==='grass')line('#6f7d39',.045,[[-.22,.2,-.28,.02],[-.22,.2,-.16,.02],[.18,-.06,.12,-.24],[.18,-.06,.24,-.24],[.06,.32,0,.16]]);
 if(t==='waste'){g.fillStyle='#8a755a';for(const[a,b,r]of[[-.2,-.12,.08],[.18,.08,.1],[-.06,.26,.06],[.12,-.26,.05]]){g.beginPath();g.arc(x+a,y+b,r,0,7);g.fill()}}
 if(t==='water')line('#9cc3cb',.05,[[-.3,-.14,-.08,-.2],[-.08,-.2,.14,-.14],[-.08,.18,.12,.12],[.12,.12,.34,.18]]);
 if(t==='ocean')line('#bcd9e8',.05,[[-.3,-.14,-.08,-.2],[-.08,-.2,.14,-.14],[-.08,.18,.12,.12],[.12,.12,.34,.18]]);
 if(t==='wetland')line('#5d7d5a',.045,[[-.22,.24,-.3,-.05],[-.1,.24,-.08,-.02],[.08,.24,.12,-.05],[.2,.24,.26,-.02]]);
 if(t==='mud'){g.fillStyle='#6e543a';for(const[a,b,r]of[[-.18,-.1,.1],[.14,.12,.12],[0,.24,.07]]){g.beginPath();g.arc(x+a,y+b,r,0,7);g.fill()}}
 if(t==='forest')for(const[dx,dy,r]of[[-.2,-.12,.2],[.18,-.18,.18],[0,.16,.22]]){g.fillStyle='#4f6130';g.beginPath();g.arc(x+dx,y+dy,r,0,7);g.fill();g.fillStyle='#65793c';g.beginPath();g.arc(x+dx-.05,y+dy-.05,r*.55,0,7);g.fill()}
 if(t==='mount'){poly([[-.44,.32],[-.12,-.38],[.12,.02],[.26,-.2],[.46,.32]],'#6a5438');poly([[-.12,-.38],[.12,.02],[-.05,-.05]],'#a89472')}
 if(t==='house'){box('#e6dcc0',-.28,-.06,.56,.36);poly([[-.35,-.06],[0,-.36],[.35,-.06]],'#8a4a34');box('#4a3a28',-.07,.08,.14,.22)}
 if(t==='bldg'){box('#cfc5ae',-.36,-.32,.72,.64);box('#8f846d',-.36,-.32,.72,.18);box('#4c4538',-.24,-.04,.16,.14);box('#4c4538',.08,-.04,.16,.14);box('#4c4538',-.24,.16,.16,.12);box('#4c4538',.08,.16,.16,.12)}
 if(t==='bunker'){g.fillStyle='#77766b';g.beginPath();g.arc(x,y+.15,.36,Math.PI,0);g.fill();box('#8e8d80',-.4,.12,.8,.14);box('#1d1b16',-.2,-.06,.4,.09)}
 if(t==='hq'){box('#d9cfae',-.34,-.02,.68,.34);box('#5a4a34',-.08,.12,.16,.2);line('#2a2013',.05,[[-.2,-.02,-.2,-.42]]);box('#c22f1c',-.18,-.42,.34,.2)}
}
function roads(c0,c1,r0,r1){
 g.strokeStyle='#8f7648';g.lineWidth=.24;g.lineCap='round';g.beginPath();
 for(const[a,b]of map.links){
  const ac=col(a),ar=row(a),bc=col(b),br=row(b);
  if((ac<c0&&bc<c0)||(ac>c1&&bc>c1)||(ar<r0&&br<r0)||(ar>r1&&br>r1))continue;
  g.moveTo(...POS[a]);g.lineTo(...POS[b]);
 }
 g.stroke();
 for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){
  const i=idx(c,r);
  if(map[i]==='road'&&!map.links.some(l=>l[0]===i||l[1]===i)){g.fillStyle='#8f7648';g.beginPath();g.arc(c+.5,r+.5,.14,0,7);g.fill()}
  if(map[i]==='bridge'){
   const[x,y]=POS[i],wL=c>0&&map[i-1]==='water',wR=c+1<COLS&&map[i+1]==='water',wU=r>0&&map[i-COLS]==='water',wD=r+1<ROWS&&map[i+COLS]==='water';
   let a=0;
   if((wL||wR)&&!(wU||wD))a=Math.PI/2;
   else if((wU||wD)&&!(wL||wR))a=0;
   else{const ls=map.links.filter(l=>l[0]===i||l[1]===i);if(ls.length)a=angTo(i,ls[0][0]===i?ls[0][1]:ls[0][0])}
   g.save();g.translate(x,y);g.rotate(a);g.fillStyle='#a58a5c';g.fillRect(-.52,-.22,1.04,.44);g.fillStyle='#4a3a28';g.fillRect(-.52,-.27,1.04,.06);g.fillRect(-.52,.21,1.04,.06);g.restore();
  }
 }
}
function drawUnitRangeCells(u,face){
 const key=`${gen}|${turn}|${phase}|${u.at}|${face}|${u.type}|${map.length}`;
 if(rangeCache.key!==key){
  const visC=[],fireC=[],A=TANKS[u.type],r=Math.max(10,Math.ceil(A.rg));
  const c0=Math.max(0,col(u.at)-r),c1=Math.min(COLS-1,col(u.at)+r);
  const r0=Math.max(0,row(u.at)-r),r1=Math.min(ROWS-1,row(u.at)+r);
  for(let rr=r0;rr<=r1;rr++)for(let cc=c0;cc<=c1;cc++){
   const h=idx(cc,rr);if(h===u.at)continue;
   const d=dist(u.at,h);if(d>Math.max(10,A.rg+.01))continue;
   const inFire=d<=A.rg+.01&&offAngle(u.at,h,face)<=A.fire/2+.1&&shotLOS(u.at,h);
   const inVis=sees(u,u.at,face,h);
   if(inFire)fireC.push(h);else if(inVis)visC.push(h);
  }
  rangeCache={key,vis:visC,fire:fireC};
 }
 g.fillStyle='rgba(255,248,200,.13)';g.strokeStyle='rgba(255,248,200,.24)';g.lineWidth=.03;
 for(const h of rangeCache.vis){const c=col(h),r=row(h);g.fillRect(c+.02,r+.02,.96,.96);g.strokeRect(c+.02,r+.02,.96,.96)}
 g.fillStyle='rgba(210,55,28,.17)';g.strokeStyle='rgba(205,50,25,.34)';g.lineWidth=.032;
 for(const h of rangeCache.fire){const c=col(h),r=row(h);g.fillRect(c+.02,r+.02,.96,.96);g.strokeRect(c+.02,r+.02,.96,.96)}
}
function drawMoveRange(u,md){
 const mds=speedsUpTo(md).filter(m=>canShift(u.prevMode,m));if(!mds.length)return;
 const key=`${gen}|${turn}|${u.at}|${u.face}|${md}|${units.map(o=>o.at+':'+o.hp).join(',')}`;
 if(reachCache.key!==key){const blk=blockedFor(u,new Set([u]));reachCache={key,cells:[...new Set(mds.flatMap(m=>[...reach(u,m,blk).ends.keys()]))].filter(h=>h!==u.at)}}
 const colHex=MODES[md].col;
 g.fillStyle=colHex+'44';g.strokeStyle=colHex+'cc';g.lineWidth=.055;
 for(const h of reachCache.cells){const c=col(h),r=row(h);g.fillRect(c+.1,r+.1,.8,.8);g.strokeRect(c+.1,r+.1,.8,.8)}
}
function drawBlockWarnings(){
 if(phase!=='plan'||busy||!blockWarnings.length)return;
 for(const w of blockWarnings){
  const[x1,y1]=POS[w.at],[x2,y2]=POS[w.hitAt];
  g.save();g.strokeStyle='#ffd45c';g.lineWidth=.07;g.setLineDash([.12,.1]);
  g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke();g.setLineDash([]);
  g.fillStyle='rgba(255,180,30,.28)';g.fillRect(col(w.hitAt)+.05,row(w.hitAt)+.05,.9,.9);
  g.translate(x2,y2);
  g.fillStyle='#f0a818';g.strokeStyle='#201a12';g.lineWidth=.045;
  g.beginPath();g.moveTo(0,-.26);g.lineTo(.26,.2);g.lineTo(-.26,.2);g.closePath();g.fill();g.stroke();
  g.fillStyle='#201a12';g.fillRect(-.032,-.11,.064,.16);g.fillRect(-.032,.08,.064,.064);
  g.restore();
 }
}
function drawOrderBadge(u){
 if(phase!=='plan'||busy||u.side||!u.hp)return;
 if(u.planned&&u.order){
  const[x,y]=POS[u.at],bx=x+.31,by=y-.31,m=u.order.mode;
  g.save();g.translate(bx,by);
  if(m==='stop'){
   g.fillStyle='#c92d20';g.beginPath();
   for(let i=0;i<8;i++){const a=Math.PI/8+i*Math.PI/4;g[i?'lineTo':'moveTo'](.19*Math.cos(a),.19*Math.sin(a))}
   g.closePath();g.fill();g.strokeStyle='#fffbe0';g.lineWidth=.035;g.stroke();
   g.fillStyle='#fff';g.fillRect(-.105,-.038,.21,.076);
  }else if(m==='turn'){
   g.fillStyle='#1f4a63';g.beginPath();g.arc(0,0,.18,0,7);g.fill();
   g.strokeStyle='#ffd45c';g.lineWidth=.035;g.stroke();
   g.beginPath();g.arc(0,0,.095,-.6,Math.PI*1.15);g.stroke();
   g.fillStyle='#ffd45c';g.beginPath();g.moveTo(.105,-.08);g.lineTo(.01,-.11);g.lineTo(.065,-.01);g.closePath();g.fill();
  }else if(u.order.path){
   g.fillStyle=MODES[m].col;g.beginPath();g.arc(0,0,.12,0,7);g.fill();
   g.strokeStyle='#fffbe0';g.lineWidth=.03;g.stroke();
  }
  g.restore();
 }
 if(blockedUnits.has(u)){
  const[x,y]=POS[u.at];g.save();g.translate(x-.31,y-.31);
  g.fillStyle='#f0a818';g.strokeStyle='#201a12';g.lineWidth=.035;
  g.beginPath();g.moveTo(0,-.19);g.lineTo(.19,.15);g.lineTo(-.19,.15);g.closePath();g.fill();g.stroke();
  g.fillStyle='#201a12';g.fillRect(-.026,-.08,.052,.115);g.fillRect(-.026,.055,.052,.048);
  g.restore();
 }
}
function drawPlannedOrder(u){
 const o=u.order;if(!o)return;
 const on=sel.has(u);
 const tri=(pts,f)=>{g.fillStyle=f;g.beginPath();pts.forEach((p,k)=>g[k?'lineTo':'moveTo'](...p));g.fill()};
 g.save();
 if(o.path){
  const wps=o.plan?.length?o.plan:[{turn:1,at:o.path.at(-1).at,face:o.path.at(-1).face,path:o.path,via:[]}];
  for(let wi=0;wi<wps.length;wi++){
   const wp=wps[wi],isFirst=wi===0;
   g.globalAlpha=on?(isFirst?1:.72):(isFirst?.55:.35);
   const mc=MODES[wp.mode||o.mode].col,w=on?(isFirst?.1:.07):(isFirst?.07:.05); // 各回合按实际档位上色
   g.setLineDash(isFirst?[.22,.14]:[.14,.14]);
   g.beginPath();wp.path.forEach((s,i)=>g[i?'lineTo':'moveTo'](...POS[s.at]));
   if(on){g.strokeStyle='#fffbe0';g.lineWidth=w+.07;g.stroke()} // 选中: 浅色描边
   g.strokeStyle=mc;g.lineWidth=w;g.stroke();
   g.setLineDash([]);
   if(wp.via?.length){
    for(const vh of wp.via){
     const[vx,vy]=POS[vh];g.fillStyle='#fffbe0';g.strokeStyle=mc;g.lineWidth=.05;
     g.beginPath();g.moveTo(vx,vy-.18);g.lineTo(vx+.18,vy);g.lineTo(vx,vy+.18);g.lineTo(vx-.18,vy);g.closePath();g.fill();g.stroke();
    }
   }
   const[wx,wy]=POS[wp.at],a=wp.face*Math.PI/4;
   g.save();g.translate(wx,wy);g.rotate(a);tri([[.44,0],[.22,-.15],[.22,.15]],mc);g.restore();
   const r=Math.max(.24,Math.min(.32,9/cam.z));
   g.fillStyle=isFirst?mc:'#2c2e22';g.beginPath();g.arc(wx,wy,r,0,7);g.fill();
   g.strokeStyle=isFirst?'#fffbe0':mc;g.lineWidth=isFirst?.05:.055;g.stroke();
   g.save();g.translate(wx,wy);g.scale(1/cam.z,1/cam.z);
   g.fillStyle='#fffbe0';g.font=`800 ${Math.max(10,Math.round(r*cam.z*1.2))}px sans-serif`;
   g.textAlign='center';g.textBaseline='middle';g.fillText(String(wp.turn),0,.5);
   g.restore();
  }
 }else if(o.mode==='turn'){
  g.globalAlpha=on?1:.65;const[x,y]=POS[u.at],a=o.face*Math.PI/4;
  g.save();g.translate(x,y);g.rotate(a);
  if(on){g.strokeStyle='#fffbe0';g.lineWidth=.14;g.beginPath();g.moveTo(.15,0);g.lineTo(.62,0);g.stroke();g.lineWidth=.07;g.beginPath();g.moveTo(.82,0);g.lineTo(.48,-.22);g.lineTo(.48,.22);g.closePath();g.stroke()} // 选中: 浅色描边
  g.strokeStyle='#ffd45c';g.lineWidth=.07;g.beginPath();g.moveTo(.15,0);g.lineTo(.62,0);g.stroke();
  tri([[.82,0],[.48,-.22],[.48,.22]],'#ffd45c');
  g.restore();
 }
 g.restore();
}
/* 开火粒子爆发: 确定性粒子(位置由经过时间推算, 与 tank_shot.html 的 fire/spark/smoke/dust 对应到俯视图) */
function spawnBurst(o){
 const rnd=(a,b)=>a+Math.random()*(b-a),parts=[];let maxP=0;
 for(const[kind,n]of o.kinds)for(let i=0;i<n;i++){
  const dirC=o.dir!=null?o.dir+(Math.random()-.5)*1.7:Math.random()*6.2832;
  const sp=kind==='spark'?rnd(2.2,5):kind==='fire'?rnd(.6,2.4):kind==='smoke'?rnd(.5,1.3):kind==='dust'?rnd(.9,2.2):rnd(1,3);
  const life=kind==='spark'?rnd(.35,.7):kind==='fire'?rnd(.5,1):kind==='smoke'?rnd(1,1.8):kind==='dust'?rnd(.7,1.3):rnd(.6,1.1);
  const delay=o.delay?rnd(o.delay[0],o.delay[1]):0;
  const r=kind==='fire'?rnd(.1,.2):kind==='smoke'?rnd(.14,.26):kind==='dust'?rnd(.12,.24):kind==='debris'?rnd(.05,.09):0;
  parts.push({k:kind,vx:Math.cos(dirC)*sp,vy:Math.sin(dirC)*sp-(kind==='smoke'?.35:0),life,delay,r});maxP=Math.max(maxP,delay+life);
 }
 fx.push({k:'burst',xy:o.xy,t0:performance.now(),d:Math.round(maxP*1000)+120,parts});
}
/* 我方开火特写弹窗: 参数经网址 # 传给 shot_popup.html(双击打开网页时父子页面不能直接互访), 消息回传高度/点击关闭。
   弹窗打开期间战场画面整体暂停; 播完或点击关闭后 fire() 才在战场上结算。 */
let shotPopResolve=null,shotPopTimer=null,shotPopT0=0,shotPopN=0;
function closeShotPop(){
 const pop=$('shotpop'),fr=$('shotpopFrame');
 if(pop)pop.hidden=true;
 clearTimeout(shotPopTimer);shotPopTimer=null;if(fr)fr.src='about:blank';
 const r=shotPopResolve;shotPopResolve=null;
 if(!r)return;
 // 把暂停掉的时长补给还没播完的战场特效
 const dt=performance.now()-shotPopT0;
 for(const e of fx)e.t0+=dt;
 for(const u of units){if(u.hitT0)u.hitT0+=dt;if(u.recoilT0)u.recoilT0+=dt}
 if(shakeT0)shakeT0+=dt;if(flashT0)flashT0+=dt;
 r();
}
function showShotPop(o){
 const pop=$('shotpop'),fr=$('shotpopFrame');if(!pop||!fr)return Promise.resolve();
 if(shotPopResolve)closeShotPop();
 const pr=new Promise(res=>{shotPopResolve=res});
 shotPopT0=performance.now();pop.hidden=false;$('foecard').hidden=true;
 fr.style.height='';
 fr.src=`shot_popup.html?v=1&n=${++shotPopN}#${encodeURIComponent(JSON.stringify(o))}`;
 shotPopTimer=setTimeout(closeShotPop,6600); // 自动关闭: 动画时间线 6.2s
 return pr;
}
addEventListener('message',e=>{
 const fr=$('shotpopFrame'),m=e.data;
 if(!shotPopResolve||e.source!==fr.contentWindow||!m)return;
 if(m.tankShot==='close')closeShotPop();
 else if(m.tankShot==='size'&&m.h>160)fr.style.height=m.h+'px';
});
$('shotpop')?.addEventListener('mousedown',()=>closeShotPop()); // 点击遮罩空白处关闭
/* ---- 战场俯视造型: 按车种分五种(data/坦克数据.csv「车种」列)。单位=格, x 轴正向=车头 ----
   L/W 车体长宽; pivot 炮塔(战斗室)中心在车体纵轴上的位置: 突击炮靠前, 自走炮靠后;
   barW 炮管粗细; track 单侧履带宽度占车宽比例 */
const SHAPES={
 '轻坦克':{L:.50,W:.38,pivot:0,   barW:.05, track:.27},
 '中坦克':{L:.62,W:.45,pivot:0,   barW:.07, track:.28},
 '重坦克':{L:.86,W:.68,pivot:-.02,barW:.115,track:.30},
 '突击炮':{L:.70,W:.52,pivot:.13, barW:.085,track:.27},
 '自走炮':{L:.70,W:.46,pivot:-.18,barW:.065,track:.25}
};
/* gun = 炮塔中心到炮口的长度: 炮口伸出车头的量按火炮等级(音效档)递增 */
function tankShape(type){
 const T=TANKS[type],S=SHAPES[T.cls]||SHAPES['中坦克'];
 return{...S,cls:T.cls,gun:S.L/2+[.09,.15,.21][T.sfx]-S.pivot};
}
/* 炮口位置: 炮塔中心随车体朝向偏移, 炮管再按炮塔朝向伸出 */
function muzzleOf(u,gunAng){
 const S=tankShape(u.type),h=u.face*Math.PI/4,[x,y]=POS[u.at];
 return[x+Math.cos(h)*S.pivot+Math.cos(gunAng)*(S.gun+.05),y+Math.sin(h)*S.pivot+Math.sin(gunAng)*(S.gun+.05)];
}
const shapePoly=(pts,fill,edge)=>{g.beginPath();pts.forEach((p,k)=>g[k?'lineTo':'moveTo'](...p));g.closePath();g.fillStyle=fill;g.fill();if(edge){g.strokeStyle=edge;g.lineWidth=.03;g.stroke()}};
function drawHull(S,body,dark){
 const{L,W}=S,tw=W*S.track;
 g.fillStyle=dark;g.fillRect(-L/2,-W/2,L,tw);g.fillRect(-L/2,W/2-tw,L,tw);
 const bw=W-tw*2+.05;g.fillStyle=body;g.fillRect(-L*.45,-bw/2,L*.9,bw);
 if(S.cls.endsWith('坦克')){ // 轻/中/重: 炮塔可任意转向, 靠车体分头尾
  const h=bw/2;
  g.fillStyle=dark;g.fillRect(L*.24,-h,L*.21,bw); // 深色发动机舱画在移动方向前端(按需求: 看起来以另一端为车头)
  g.fillStyle=body;for(const x of[.29,.37])g.fillRect(x*L,-h*.7,L*.035,h*1.4); // 散热格栅
  g.fillStyle=dark;g.fillRect(-L*.45,-h,L*.21,bw); // 无格栅的一端(外观车头)与履带同色
 }
 if(S.cls==='突击炮'){g.fillStyle=dark;for(const x of[-.38,-.30,-.22])g.fillRect(x*L,-bw*.36,.025,bw*.72)} // 后部空甲板
}
/* 炮塔与炮管: 原点已移到炮塔中心并转到炮塔朝向, rec=炮管后坐量 */
function drawTurret(S,top,dark,rec){
 const gun=()=>{
  g.fillStyle=dark;g.fillRect(-rec,-S.barW/2,S.gun,S.barW);
  if(S.cls==='重坦克')g.fillRect(S.gun-.09-rec,-S.barW*.9,.09,S.barW*1.8); // 炮口制退器
 };
 if(S.cls==='自走炮'){ // 后置敞顶战斗室: 后方开口, 火炮架在里面
  shapePoly([[-.17,-.21],[.11,-.21],[.17,-.11],[.17,.11],[.11,.21],[-.17,.21]],'#2b261b');
  g.strokeStyle=top;g.lineWidth=.07;g.beginPath();g.moveTo(-.17,-.19);g.lineTo(.09,-.19);g.lineTo(.15,-.1);g.lineTo(.15,.1);g.lineTo(.09,.19);g.lineTo(-.17,.19);g.stroke();
  gun();g.fillStyle=dark;g.fillRect(-.1-rec,-.07,.14,.14);return; // 炮尾
 }
 gun();
 if(S.cls==='突击炮'){ // 低矮固定战斗室, 前窄后宽
  shapePoly([[-.19,-.23],[.09,-.19],[.19,-.09],[.19,.09],[.09,.19],[-.19,.23]],top,dark);
  g.fillStyle=dark;g.fillRect(-.11,-.14,.08,.08);g.fillRect(.13,-.075,.07,.15);return; // 车长舱盖与炮盾
 }
 if(S.cls==='重坦克'){ // 大型多边形炮塔 + 车长指挥塔
  shapePoly([[-.24,-.15],[-.13,-.23],[.13,-.23],[.23,-.1],[.23,.1],[.13,.23],[-.13,.23],[-.24,.15]],top,dark);
  g.fillStyle=dark;g.beginPath();g.arc(-.1,-.09,.065,0,7);g.fill();return;
 }
 const r=S.cls==='轻坦克'?.095:.13;
 if(S.cls==='中坦克'){g.fillStyle=top;g.fillRect(-r-.07,-r*.62,.11,r*1.24)} // 尾舱
 g.fillStyle=top;g.beginPath();g.arc(0,0,r,0,7);g.fill();g.strokeStyle=dark;g.lineWidth=.025;g.stroke();
}
function tank(u){
 const[x,y]=u.draw||POS[u.at],foe=u.side,T=TANKS[u.type],S=tankShape(u.type);g.save();g.translate(x,y);
 if(!u.hp){
  const k=S.L/.66;g.scale(k,k);
  g.fillStyle='rgba(30,22,12,.68)';g.beginPath();g.ellipse(0,0,.35,.25,.5,0,7);g.fill();
  g.strokeStyle='#2a2013';g.lineWidth=.08;g.beginPath();g.moveTo(-.18,-.12);g.lineTo(.18,.12);g.moveTo(.18,-.15);g.lineTo(-.12,.15);g.stroke();
  g.restore();return;
 }
 if(u.hitT0){const ht=(performance.now()-u.hitT0)/300;if(ht>=1)u.hitT0=0;else{const jm=1-ht;g.translate((Math.random()-.5)*.1*jm,(Math.random()-.5)*.1*jm)}} // 受命中抖动(未击穿/掩体挡下时)
 let body=foe?'#9c4430':'#3f6b5e',top=foe?'#cc6246':'#66a190';const dark='#201a12';
 if(!foe&&phase==='plan'&&u.planned&&u.order?.path){body='#2f5fd0';top='#6f9be8'} // 已规划路线: 蓝(仅我方, 敌方不染蓝以免混淆)
 else if(phase==='fire'){if(!foe&&firePlan.has(u)){body='#2f5fd0';top='#6f9be8'}else if(fireGray.has(u)){body='#8f8f87';top='#bcbcb4'}} // 已规划开火: 蓝(仅我方); 不能开火: 灰
 if(sel.has(u)){g.strokeStyle='#fffbe0';g.lineWidth=.07;g.strokeRect(-.46,-.46,.92,.92)}
 g.save();g.globalAlpha=phase==='fire'&&u.fired?.62:1;
 const hullAng=u.drawFace!==null&&u.drawFace!==undefined?u.drawFace:u.face*Math.PI/4;
 g.rotate(hullAng);
 const turretAng=T.fixed?hullAng:(u.drawTurret!=null?u.drawTurret:(u.drawFace==null&&u.turretAng!=null?u.turretAng:hullAng)); // 炮塔朝向: 转塔动画/静止保持瞄准角, 移动中随车头
 let rec=0;if(u.recoilT0){const rt=(performance.now()-u.recoilT0)/280;if(rt>=1)u.recoilT0=0;else rec=Math.sin(rt*Math.PI)*.1*(u.recoilPow||.7)} // 炮口后坐: 沿炮管轴回退再复位
 // 在阵地/总部/房屋内只露炮塔与炮管
 if(!(map[u.at]==='bunker'||map[u.at]==='hq'||map[u.at]==='house'))drawHull(S,body,dark);
 g.translate(S.pivot,0);g.rotate(turretAng-hullAng); // 先移到炮塔中心再旋转, 偏置炮塔绕自身中心转
 drawTurret(S,top,dark,rec);
 g.restore();g.restore();
}
function drawDeployGhost(h){
 const bunker=dep.bunkers>0,u=dep.next;
 if(bunker?!canBunker(h):!(u&&!units.includes(u)&&canPlace(h)))return;
 const[x,y]=POS[h];g.save();g.translate(x,y);g.strokeStyle='#fffbe0';g.lineWidth=.06;g.setLineDash([.11,.07]);
 if(bunker){g.beginPath();g.arc(0,.15,.36,Math.PI,0);g.closePath();g.stroke();g.strokeRect(-.4,.15,.8,.12)}
 else{
  const S=tankShape(u.type);
  g.rotate(deployFace(h)*Math.PI/4);
  g.strokeRect(-S.L/2,-S.W/2,S.L,S.W);g.beginPath();g.arc(S.pivot,0,S.W*.3,0,7);g.stroke();
  g.beginPath();g.moveTo(S.pivot+S.W*.3,0);g.lineTo(S.pivot+S.gun,0);g.stroke();
 }
 g.restore();
}
function frame(){
 if(shotPopResolve){requestAnimationFrame(frame);return} // 特写窗打开时战场画面暂停
 try{
  if(!map||!POS.length)return;
  const d=Math.min(2,devicePixelRatio||1);g.setTransform(d,0,0,d,0,0);g.fillStyle='#1c1d16';g.fillRect(0,0,W,H);
  let shx=0,shy=0;const shN=performance.now();if(shakeAmp&&shN-shakeT0<500){const sm=shakeAmp*(1-(shN-shakeT0)/500);shx=(Math.random()-.5)*2*sm;shy=(Math.random()-.5)*2*sm;if(shN-shakeT0>470)shakeAmp=0} // 击毁震屏(tank_shot 同款衰减抖动)
   g.setTransform(d*cam.z,0,0,d*cam.z,-cam.x*d*cam.z+shx*d,-cam.y*d*cam.z+shy*d);
  const c0=Math.max(0,Math.floor(cam.x-1)),c1=Math.min(COLS-1,Math.ceil(cam.x+W/cam.z+1));
  const r0=Math.max(0,Math.floor(cam.y-1)),r1=Math.min(ROWS-1,Math.ceil(cam.y+H/cam.z+1));
  for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++)terrainOn(g,idx(c,r));
  roads(Math.max(0,c0-1),Math.min(COLS-1,c1+1),Math.max(0,r0-1),Math.min(ROWS-1,r1+1));
  if(phase==='edit'||phase==='deploy'||(zone.size>0&&alive(0).length===0)){
   g.fillStyle='rgba(50,120,230,.28)';
   for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){const i=idx(c,r);if(zone.has(i))g.fillRect(c+.04,r+.04,.92,.92)}
  }
  const clear=noFog();
  if(!clear){
   g.fillStyle='rgba(25,24,30,.42)';g.beginPath();
   for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){const i=idx(c,r);if(!vis.has(i))g.rect(c,r,1,1)}
   g.fill();
  }
  const one=sel.size===1?[...sel][0]:null;
  if(one&&one.hp&&!(busy&&phase==='plan')){
   let face=one.order?.mode==='turn'?one.order.face:one.face;
   if(phase==='deploy'&&mode==='turn'&&hover!==null&&hover!==one.at&&!(unitAt(hover)&&!unitAt(hover).side&&unitAt(hover).hp))face=headTo(one.at,hover);
   drawUnitRangeCells(one,face);
  }
  if(one&&one.hp&&phase==='plan'&&!busy&&['fast','normal','slow','rev'].includes(mode))drawMoveRange(one,mode);
  if(phase==='deploy'&&mode==='turn'&&hover!==null&&!busy&&!(unitAt(hover)&&!unitAt(hover).side&&unitAt(hover).hp)){
   const tri=(pts,f)=>{g.fillStyle=f;g.beginPath();pts.forEach((p,k)=>g[k?'lineTo':'moveTo'](...p));g.fill()};
   for(const u of sel)if(u.hp&&!u.side&&hover!==u.at){
    const[x,y]=POS[u.at],a=headTo(u.at,hover)*Math.PI/4;
    g.save();g.translate(x,y);g.rotate(a);g.strokeStyle='#ffd45c';g.lineWidth=.07;g.beginPath();g.moveTo(.15,0);g.lineTo(.66,0);g.stroke();tri([[.86,0],[.5,-.22],[.5,.22]],'#ffd45c');g.restore();
   }
  }
  if(phase==='plan'&&!busy)for(const u of [...alive(0)].sort((a,b)=>sel.has(a)-sel.has(b)))drawPlannedOrder(u); // 选中的最后画, 压在最上层
  if(phase==='plan'&&!busy)drawBlockWarnings();
  fireGray=phase==='fire'?new Set(units.filter(u=>!u.side&&u.hp&&!firePlan.has(u)&&!targetsOf(u).length)):new Set(); // 只给我方染灰, 敌车保持原色
  for(const u of units)if(!u.hp&&(clear||vis.has(u.at)))tank(u);
  for(const u of units)if(u.hp&&visible(u))tank(u);
  if(phase==='plan'&&!busy)for(const u of alive(0))drawOrderBadge(u);
  if(phase==='fire'&&!fireRunning){g.save();g.strokeStyle='rgba(255,140,40,.85)';g.lineWidth=.06;g.setLineDash([.18,.12]);for(const[a,t]of firePlan){if(a.side||!a.hp||!t.hp)continue;g.beginPath();g.moveTo(...POS[a.at]);g.lineTo(...POS[t.at]);g.stroke();g.beginPath();g.arc(...POS[t.at],.62,0,7);g.stroke()}g.restore()}
   if(phase==='fire'&&shooter){
   if(!shooter.side||visible(shooter)){const[sx,sy]=POS[shooter.at],pu=.6+.4*Math.sin(performance.now()/160);g.save();g.strokeStyle=`rgba(255,212,84,${pu})`;g.lineWidth=.11;g.strokeRect(sx-.52,sy-.52,1.04,1.04);g.strokeStyle=`rgba(255,212,84,${pu*.55})`;g.lineWidth=.06;g.strokeRect(sx-.66,sy-.66,1.32,1.32);g.restore()} // 当前开火坦克高亮(脉冲金框)
   for(const{t}of targetsOf(shooter)){g.strokeStyle='#d8200c';g.lineWidth=.09;g.beginPath();g.arc(...POS[t.at],.55,0,7);g.stroke()}
   if(pending&&pending.hp&&visible(pending)){const[px,py]=POS[pending.at],pu=.75+.25*Math.sin(performance.now()/160);g.save();g.strokeStyle=`rgba(255,60,30,${pu})`;g.lineWidth=.13;g.beginPath();g.arc(px,py,.68,0,7);g.stroke();g.restore()} // 当前被射目标加重红圈
   const h=pending??hover,u=h!==null&&unitAt(h);if(u&&u.side&&u.hp&&shot(shooter,u)){g.strokeStyle='#d8200c';g.lineWidth=.07;g.setLineDash([.2,.14]);g.beginPath();g.moveTo(...POS[shooter.at]);g.lineTo(...POS[h]);g.stroke();g.setLineDash([])}
  }
  if(phase==='edit')EDITOR?.drawStroke();
  if(phase==='deploy'&&hover!==null&&!busy&&!over)drawDeployGhost(hover);
  if(hover!==null&&!busy){g.strokeStyle='#fffbe0';g.lineWidth=.055;g.strokeRect(col(hover)+.03,row(hover)+.03,.94,.94)}
  const now=performance.now();fx=fx.filter(f=>now-f.t0<f.d);
  for(const f of fx){const k=(now-f.t0)/f.d;
   if(f.k==='tr'){const h=Math.min(1,k),t=Math.max(0,h-.3),P=v=>[f.a[0]+(f.b[0]-f.a[0])*v,f.a[1]+(f.b[1]-f.a[1])*v];g.lineCap='round';g.strokeStyle='rgba(255,180,60,.35)';g.lineWidth=.24;g.beginPath();g.moveTo(...P(t));g.lineTo(...P(h));g.stroke();g.strokeStyle='#fff2a8';g.lineWidth=.1;g.beginPath();g.moveTo(...P(t));g.lineTo(...P(h));g.stroke();continue}
   if(f.k==='mz'){const R=f.r*(1.15-k*.35);g.save();g.translate(f.a[0],f.a[1]);g.rotate(f.ang);g.globalAlpha=1-k;g.fillStyle='rgba(255,190,80,.85)';g.beginPath();g.arc(0,0,R*.55,0,7);g.fill();g.fillStyle='#ffd76a';g.beginPath();g.moveTo(R*1.9,0);g.lineTo(R*.25,-R*.5);g.lineTo(-R*.35,0);g.lineTo(R*.25,R*.5);g.closePath();g.fill();g.strokeStyle='#ffe9a8';g.lineWidth=R*.16;g.beginPath();g.moveTo(0,0);g.lineTo(R*.7,-R*.9);g.moveTo(0,0);g.lineTo(R*.7,R*.9);g.stroke();g.restore();continue}
   const[x,y]=f.xy||POS[f.at];
   if(f.k==='burst'){const el=(now-f.t0)/1000;g.lineCap='round';for(const p of f.parts){const lt=el-p.delay;if(lt<0||lt>p.life)continue;const al=1-lt/p.life,px=x+p.vx*lt,py=y+p.vy*lt+(p.k==='spark'||p.k==='debris'?2.4*lt*lt:p.k==='dust'?.5*lt*lt:p.k==='smoke'?-.5*lt:-.8*lt*lt);if(p.k==='spark'){g.strokeStyle=`rgba(255,${190+60*al|0},120,${al})`;g.lineWidth=.05;g.beginPath();g.moveTo(px,py);g.lineTo(px-p.vx*.045,py-p.vy*.045);g.stroke()}else if(p.k==='fire'){g.fillStyle=`rgba(255,${70+150*al|0},26,${al*.9})`;g.beginPath();g.arc(px,py,p.r*(1+lt*1.6),0,7);g.fill()}else if(p.k==='smoke'){g.fillStyle=`rgba(85,85,92,${al*.42})`;g.beginPath();g.arc(px,py,p.r*(1+lt*2.4),0,7);g.fill()}else if(p.k==='dust'){g.fillStyle=`rgba(183,152,102,${al*.6})`;g.beginPath();g.arc(px,py,p.r*(1+lt*1.8),0,7);g.fill()}else{g.fillStyle=`rgba(38,30,22,${al})`;g.fillRect(px-p.r,py-p.r,p.r*2,p.r*2)}}continue}
   if(f.k==='boom'){g.globalAlpha=1-k;g.fillStyle='#ff9a2e';g.beginPath();g.arc(x,y,f.r*(.3+k),0,7);g.fill();g.globalAlpha=1}
   else if(f.k==='bubble'){if(!f.u||visible(f.u)){g.save();g.translate(x,y-1.0-k*.2);g.scale(1/cam.z,1/cam.z);g.font='700 13px sans-serif';g.textAlign='center';g.textBaseline='middle';const w=g.measureText(f.v).width+18;g.fillStyle='rgba(246,241,222,.96)';g.strokeStyle='#201a12';g.lineWidth=1.5;g.fillRect(-w/2,-21,w,27);g.strokeRect(-w/2,-21,w,27);g.beginPath();g.moveTo(-6,6);g.lineTo(0,13);g.lineTo(6,6);g.closePath();g.fill();g.fillStyle='#201a12';g.fillText(f.v,0,-7);g.restore()}}
   else if(!f.u||visible(f.u)){g.save();g.translate(x,y-.45-k*.7);g.scale(1/cam.z,1/cam.z);g.font='800 14px sans-serif';g.textAlign='center';g.lineWidth=3.5;g.strokeStyle='#201a12';g.strokeText(f.v,0,0);g.fillStyle=f.c;g.fillText(f.v,0,0);g.restore()}
  }
  g.setTransform(d,0,0,d,0,0);
  if(flashT0){const fk=(performance.now()-flashT0)/180;if(fk<1){g.fillStyle=`rgba(255,240,200,${(1-fk)*.35})`;g.fillRect(0,0,W,H)}else flashT0=0} // 击毁闪光(tank_shot 同款, 180ms)
  if(drag?.kind==='box'){g.fillStyle='rgba(255,246,208,.18)';g.strokeStyle='#fff6d0';g.lineWidth=1.5;const x=Math.min(drag.x,drag.x2),y=Math.min(drag.y,drag.y2),w=Math.abs(drag.x2-drag.x),h=Math.abs(drag.y2-drag.y);g.fillRect(x,y,w,h);g.strokeRect(x,y,w,h)}
  if(over){g.fillStyle='rgba(20,18,10,.6)';g.fillRect(0,H/2-45,W,90);g.fillStyle='#ffd45c';g.textAlign='center';g.textBaseline='middle';g.font='bold 52px "PingFang SC","Microsoft YaHei",sans-serif';g.fillText(over==='win'?'胜利':'战败',W/2,H/2);g.textBaseline='alphabetic'}
  updateFoeCard();updateTerrain();
 }catch(e){console.error(e)}
 finally{requestAnimationFrame(frame)}
}
function drawMini(){
 mg.setTransform(3,0,0,3,0,0);const clear=noFog();
 for(let r=0;r<ROWS;r++)for(let c=0;c<COLS;c++){
  const i=idx(c,r),t=map[i];
  mg.fillStyle={road:'#8f7648',bridge:'#8f7648',house:'#8a4a34',bldg:'#9e9278',forest:'#566b33',mount:'#6a5438',bunker:'#55544b',hq:'#c22f1c'}[t]||TER[t]?.f||'#c2ab7c';
  mg.fillRect(c,r,1,1);
  if(zone.has(i)&&(phase==='edit'||phase==='deploy'||alive(0).length===0)){mg.fillStyle='rgba(50,120,230,.45)';mg.fillRect(c,r,1,1)}
  if(!clear&&!vis.has(i)){mg.fillStyle='rgba(25,24,30,.4)';mg.fillRect(c,r,1,1)}
 }
 for(const u of units)if(u.hp&&visible(u)){mg.fillStyle=u.side?'#ff3b1f':'#35ffd0';mg.fillRect(POS[u.at][0]-.9,POS[u.at][1]-.9,1.8,1.8)}
 mg.strokeStyle='#fff';mg.lineWidth=.5;mg.strokeRect(cam.x,cam.y,W/cam.z,H/cam.z);
}

