/* 本文件由原 game.html 按编号分区机械拆出，加载顺序见 battle.html；共享全局作用域，勿单独改名变量。 */
/**
 * ================ 8. 回合流程（同时移动 + 规划开火） ================
 */
const wait=ms=>new Promise(r=>setTimeout(r,reduce?Math.min(ms,40):ms));
const isDefense=()=>!!CAMPAIGN&&Campaign.stage(CAMPAIGN.battle.stage).type==='defense';
const enemyBeaten=()=>!alive(1).length;
const ownLosses=()=>{const n=c=>allUnits().filter(u=>!u.side&&!u.hp&&u.cmdr===c).length;return{wnd:n('负伤'),kia:n('阵亡')}};
/* 防守关: 敌军打到只剩 2 辆时开始撤退(不再开火, 只向地图边缘跑), 全部撤出或被击毁后结束 */
function checkRetreat(){
 if(retreating||over||!isDefense()||!alive(1).length||alive(1).length>2)return false;
 retreating=true;retreatTurn=turn;
 for(const u of alive(1)){firePlan.delete(u);u.presetEnabled=false}
 return true;
}
function winText(){
 const{wnd,kia}=ownLosses(),out=gone.filter(u=>u.side&&u.hp>0).length;
 return(out?`敌军残部 ${out} 辆撤出战场。`:'')+`胜利！共 ${turn} 回合，损失 ${wnd+kia} 辆（车长负伤 ${wnd}，阵亡 ${kia}）。`;
}
/* 撤退中的敌车开到地图边缘即离场(超过 30 回合仍被堵住的也视为撤出) */
function leaveMap(){
 if(!retreating)return 0;let n=0;
 for(let i=units.length-1;i>=0;i--){const u=units[i];if(u.side&&u.hp>0&&(isEdge(u.at)||turn-retreatTurn>30)){gone.push(...units.splice(i,1));n++}}
 return n;
}
function checkHQWin(){
 if(hqIdx<0||over)return false;
 if(CAMPAIGN&&Campaign.stage(CAMPAIGN.battle.stage).type==='defense'){
  if(retreating||!units.some(u=>u.hp>0&&u.side&&u.at===hqIdx))return false;
  over='lose';phase='plan';busy=false;msg='总部被敌军占领，防守失败。';logEvent(msg);return true;
 }
 const u=units.find(u=>u.hp>0&&!u.side&&u.at===hqIdx);
 if(!u)return false;
 const wnd=allUnits().filter(u=>!u.side&&!u.hp&&u.cmdr==='负伤').length;
 const kia=allUnits().filter(u=>!u.side&&!u.hp&&u.cmdr==='阵亡').length;
 over='win';phase='plan';busy=false;
 msg=`占领总部！${u.name} 已抵达总部格，本场进攻获胜（共 ${turn} 回合，损失 ${wnd+kia} 辆：车长负伤 ${wnd}，阵亡 ${kia}）。`;logEvent(msg);
 return true;
}
async function execute(){
 if(busy||over||phase!=='plan')return;
 if(!alive(0).length||!alive(1).length){msg='当前地图缺少我方或敌方单位，请先在“地图编辑器”中添加。';return ui()}
 const my=gen;busy=true;pending=hover=null;wpMode=false;setWpBtn();blockWarnings=[];blockedUnits=new Map();clearCaches();
 aiSide(alive(1));
 const stuck=new Set([...coastFastUnits(alive(0)),...alive(1).filter(u=>u.prevMode==='fast'&&!(u.order?.path?.length>1))]);
 const movers=[],turners=[];
 for(const u of units){
  u.fired=false;u.mode=u.hp>0&&u.order?u.order.mode:'stop';u.bump=false;u.draw=null;u.drawFace=null;
  if(u.hp>0&&u.order?.path&&u.order.path.length>1)movers.push({u,path:u.order.path,i:1,pos:u.at,keys:[{t:0,at:u.at,face:u.face}],done:false,bump:false});
  else if(u.hp>0&&u.order?.mode==='turn')turners.push({u,from:u.face*Math.PI/4,to:u.order.face*Math.PI/4});
 }
 const occ=new Map(units.map(u=>[u.at,u]));
 resolveMoves(movers,occ);
 for(const m of movers){if(m.bump){m.u.bump=true;m.u.bumpT=m.bumpT}}
 for(const u of stuck){u.bump=true;u.bumpT=0;fx.push({k:'txt',at:u.at,v:'受阻',c:'#fff3c4',t0:performance.now(),d:1200,u})}
 msg='双方同时移动…';ui();
 const stopEngine=movers.some(m=>!m.u.side||visible(m.u))||turners.some(x=>!x.u.side)?startEngine():null;
 const dur=reduce?100:2200,t0=performance.now();let lastVis=0;
 while(my===gen){
  const k=Math.min(1,(performance.now()-t0)/dur);
  for(const m of movers){
   let a=m.keys[0],b=null;for(const q of m.keys){if(q.t<=k)a=q;else{b=q;break}}
   m.u.at=a.at;
   if(b){
    const span=Math.max(1e-6,b.t-a.t),f=Math.max(0,Math.min(1,(k-a.t)/span)),p=POS[a.at],q=POS[b.at];
    m.u.draw=[p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f];
    m.u.drawFace=m.u.mode==='rev'?Math.atan2(p[1]-q[1],p[0]-q[0]):Math.atan2(q[1]-p[1],q[0]-p[0]);
    m.u.face=b.face;
   }else{m.u.draw=null;m.u.drawFace=null;m.u.face=a.face}
  }
  for(const tr of turners){
   let df=tr.to-tr.from;while(df>Math.PI)df-=2*Math.PI;while(df<-Math.PI)df+=2*Math.PI;
   tr.u.drawFace=tr.from+df*Math.min(1,k*2.5);
  }
  if(performance.now()-lastVis>150){refresh();lastVis=performance.now()}
  if(k>=1)break;await wait(16);
 }
 stopEngine?.();
 if(my!==gen)return;
 for(const m of movers){const e=m.keys.at(-1);m.u.at=e.at;m.u.face=e.face;m.u.draw=null;m.u.drawFace=null;if(m.u.bump)fx.push({k:'txt',at:e.at,v:'受阻',c:'#fff3c4',t0:performance.now(),d:1200,u:m.u})}
 for(const tr of turners)tr.u.drawFace=null;
 for(const u of units){
  if(u.order?.mode==='turn')u.face=u.order.face;
  u.order=null;u.planned=false;u.draw=null;u.drawFace=null;u.turretAng=null;u.drawTurret=null;
  u.lastSquad=u.bump?u.squad?.id:null;
  if(u.bump){u.goals=[];u.squad=null}
  else if(u.goals?.length){for(const k of movers.find(m=>m.u===u)?.keys||[])if(k.at===u.goals[0])u.goals.shift()}
 }
 const left=leaveMap();
 refresh();
 if(left&&enemyBeaten()){over='win';phase='plan';busy=false;msg=winText();logEvent(msg);ui();return}
 for(const u of units)if(!u.side&&u.hp&&u.bump)logEvent(`<b>${u.name}</b> 移动受阻。`);
 if(left&&!enemyBeaten())logEvent(`${left} 辆敌车撤出战场。`);
 if(checkHQWin()){ui();return}busy=false;beginFirePlan();
 if(left){msg=`${left} 辆敌车已撤出战场。`+msg;ui()}
}
/* ---- 开火规划阶段：敌方自动分配最优目标，玩家逐车点选分配（未分配=不开火），点“开始开火”后统一执行 ---- */
function beginFirePlan(){
 phase='fire';fireRunning=false;firePlan=new Map();
 boxMode=false;$('box').classList.remove('on');$('box').setAttribute('aria-pressed','false');
 if(!retreating)for(const u of alive(1)){const b=bestEnemyTarget(u);if(b)firePlan.set(u,b.t)}
 if(!firePlan.size&&!alive(0).some(u=>targetsOf(u).length)){endFire();msg+='（双方均无可开火目标，已自动跳过开火阶段。）';ui();return}
 const first=alive(0).find(u=>targetsOf(u).length);
 shooter=first||null;sel=new Set(first?[first]:[]);pending=null;busy=false;clearCaches();
 msg=first?`开火规划（第 ${turn} 回合）：点我方车辆选射手，或拖框(Shift+点车可增减)多选后点同一红圈敌车一并分配；再点同一目标取消分配，未分配的车本回合不开火。全部定好后点“开始开火”。`:'本回合我方没有可射击的目标（无视线或快速移动中）。点“开始开火”跳过我方射击。';
 ui();showGuideTip('红圈标记可射击的敌车，悬停可查看命中率；分配目标后，点击“开始开火”才会射击。');
}
/* 执行次序：按射手反应 ag 从高到低；同 ag 组内两方交替，每方内部随机抽取，起始方随机 */
function fireOrder(list){
 const groups=new Map();
 for(const o of list){const k=o.a.ag??50;if(!groups.has(k))groups.set(k,[]);groups.get(k).push(o)}
 const shuffle=arr=>{for(let i=arr.length-1;i>0;i--){const j=(Math.random()*(i+1))|0;[arr[i],arr[j]]=[arr[j],arr[i]]}return arr};
 const out=[];
 for(const ag of [...groups.keys()].sort((x,y)=>y-x)){
  const g=groups.get(ag),p=shuffle(g.filter(o=>!o.a.side)),e=shuffle(g.filter(o=>o.a.side));
  let side=Math.random()<.5?0:1;
  while(p.length||e.length){
   if(side===0){if(p.length)out.push(p.pop());side=1}
   else{if(e.length)out.push(e.pop());side=0}
  }
 }
 return out;
}
async function startFireExec(){
 if(fireRunning||busy||over||phase!=='fire')return;
 const orders=[...firePlan].map(([a,t])=>({a,t})).filter(o=>o.a.hp>0&&o.t.hp>0);
 const seq=fireOrder(orders),my=gen;
 fireRunning=true;busy=true;sel=new Set();shooter=null;pending=null;clearCaches();
 msg=`开火开始！${seq.length} 辆车按反应顺序依次射击…`;ui();
 for(const o of seq){
  if(my!==gen)return;
  if(over)break;
  if(o.a.hp<=0||(o.a.side&&retreating))continue;
  let target=o.t;
  if(!target||target.hp<=0)continue;
  shooter=o.a;pending=target;focus(o.a.at);ui();
  await wait(300);if(my!==gen)return;
  await fire(o.a,target);
  pending=null;
  if(over)break;
  await wait(700); // 两发之间留间隔(弹窗关闭后不再几乎立即开下一发)
 }
 shooter=null;pending=null;fireRunning=false;busy=false;
 if(my!==gen)return;
 if(over){ui();return}
 endFire();
}
async function fire(a,t){
 const my=gen,s=shot(a,t);a.fired=true;lastSide=a.side;if(!s)return;
 const from=POS[a.at],to=POS[t.at];
 focus(t.at);await wait(120);
  let rotated=false;
 if(!TANKS[a.type].fixed){ // 旋转炮塔开火前转到目标方向(固定炮炮管随车头不变)
  const tAng=Math.atan2(row(t.at)-row(a.at),col(t.at)-col(a.at));
  const sAng=a.drawTurret??a.turretAng??a.face*Math.PI/4;
  let dd=tAng-sAng;while(dd>Math.PI)dd-=2*Math.PI;while(dd<-Math.PI)dd+=2*Math.PI;
  const dur=reduce?0:Math.round(Math.min(1500,Math.max(450,Math.abs(dd)*480))); // 转塔放慢: 小角度至少450ms, 近180°约1.5s
   rotated=dur>0&&Math.abs(dd)>0.001;
  if(dur>0&&Math.abs(dd)>0.001){
   const ft0=performance.now();
   while(my===gen){
    const k=Math.min(1,(performance.now()-ft0)/dur),e=1-Math.pow(1-k,3);
    a.drawTurret=sAng+dd*e;
    if(k>=1)break;
    await wait(16);
   }
   if(my!==gen)return;
  }
  a.turretAng=tAng;a.drawTurret=null;
 }
 if(!rotated){await wait(2000);if(my!==gen)return} // 炮塔无需转动(已对准/固定炮)时先等2秒再开火出动画窗, 拉开开火间隔(2秒为待测试值)
 const hit=Math.random()*100<s.hit,si=a.side?3:0;battleShots[si]++;if(hit)battleShots[si+1]++;
 let ppt=null,proll=0,resKind='miss',resLine=pickSay(SAY.miss); // 出膛前预掷结果/部位/穿深/台词(供我方开火特写弹窗同步参数, 与下文结算共用同一次随机数)
 if(hit){let r=Math.random();ppt=s.parts[s.parts.length-1];for(const p of s.parts){if(r<=p.prob){ppt=p;break}r-=p.prob}
  if(ppt.bunker){resKind='bounce';resLine=pickSay(SAY.bunker)}
  else{proll=s.nomPen*(.7+Math.random()*.6);if(proll<ppt.def){resKind='bounce';resLine=pickSay(SAY.nopen)}else{resKind='kill';resLine=pickSay(SAY.kill)}}}
 const TT=TANKS[a.type];
 const popup=!a.side&&shotAnimOn();
 if(popup){ // 特写窗先播完, 战场上的炮口焰/弹道/爆炸/台词随后才出现
  const TTt=TANKS[t.type],fvx=Math.cos(t.face*Math.PI/4),fvy=Math.sin(t.face*Math.PI/4),tvx=from[0]-to[0],tvy=from[1]-to[1]; // 我方开火: 炮弹出膛后在页面中央弹出 tank_shot 特写窗
  const rel=Math.atan2(fvx*tvy-fvy*tvx,fvx*tvx+fvy*tvy)*180/Math.PI,domF=Math.abs(rel)<=45?0:Math.abs(rel)>=135?4:(rel>0?2:6);
  const posI=domF+((hit&&ppt&&(ppt.label.includes('炮塔')||ppt.bunker))?0:1);
  await showShotPop({angle:Math.round(((rel%360)+360)%360),size:Math.max(45,Math.min(100,Math.round(108-s.d*5.5))),result:resKind,pos:posI,gun:TT.sfx,text:resLine,name:t.name,ts:[TTt.tTS[0],TTt.hTS[0],TTt.tTS[1],TTt.hTS[1],TTt.tTS[2],TTt.hTS[2],TTt.tTS[1],TTt.hTS[1]],def:[TTt.tDef[0],TTt.hDef[0],TTt.tDef[1],TTt.hDef[1],TTt.tDef[2],TTt.hDef[2],TTt.tDef[1],TTt.hDef[1]]});
  if(my!==gen)return;
  await wait(200);if(my!==gen)return;
 }else playSfx(TANKS[a.type].sfx); // 有特写窗时炮声由特写窗播放
 const sAng2=TT.fixed?a.face*Math.PI/4:(a.turretAng??a.face*Math.PI/4);
 const muzzle=muzzleOf(a,sAng2),missPt=[to[0]+.6,to[1]-.4];
 const now0=performance.now();a.recoilT0=now0;a.recoilPow=TT.sfx>=2?1:TT.sfx>=1?.7:.45; // 后坐开始(炮口位置与 render.js 造型一致)
 fx.push({k:'mz',a:muzzle,ang:sAng2,t0:now0,d:150,r:.3+TT.sfx*.13});
 spawnBurst({xy:muzzle,kinds:TT.sfx>=2?[['smoke',7],['dust',6]]:[['smoke',5]],dir:sAng2});
 const trDur=Math.round(Math.min(340,150+Math.hypot(to[0]-from[0],to[1]-from[1])*22));
 fx.push({k:'tr',a:muzzle,b:hit?to:missPt,t0:now0,d:trDur});
 await wait(reduce?200:trDur);
 if(my!==gen)return;
 if(!popup)playImpact(resKind); // 特写窗里已播过命中声
 let v='未命中',c='#eee',detail='未命中';
 if(hit){
  const pt=ppt;
  // 部位选取已前移至出膛前预掷(见上)
  if(pt.bunker){
   bubbleSay(a,resLine);v='掩体阻挡';c='#cfe4ff';detail=`命中${pt.label}，未击穿`;
   fx.push({k:'boom',at:t.at,t0:performance.now(),d:250,r:.32});
   t.hitT0=performance.now();spawnBurst({xy:to,kinds:[['spark',22],['smoke',4]]}); // 掩体挡下: 火花(tank_shot 未击穿同款)
  }else{
   const rolled=proll;
   if(rolled<pt.def){
    bubbleSay(a,resLine);v='未击穿';c='#cfe4ff';detail=`命中${pt.label}未击穿（穿深 ${Math.round(rolled)} / 装甲 ${pt.def}）`;
    fx.push({k:'boom',at:t.at,t0:performance.now(),d:250,r:.32});
    t.hitT0=performance.now();spawnBurst({xy:to,kinds:[['spark',26],['smoke',5]]}); // 未击穿: 火花四溅
   }else{
    t.hp=0;t.deadTurn=turn;a.tp=(a.tp??0)+1;battleShots[si+2]++;c='#ffd45c'; // tp 功勋计数
    if(t.side===0){
     t.cmdr=Math.random()*100<(100-(t.st??50))?'阵亡':'负伤'; // st 强壮 50 时为 50/50
     v=`击毁·车长${t.cmdr}`;
     detail=`${pt.label}被击穿（${Math.round(rolled)} / ${pt.def}），当场击毁，车长<b>${t.cmdr}</b>`;
    }else{
     v='击毁';
     detail=`${pt.label}被击穿（${Math.round(rolled)} / ${pt.def}），当场击毁`;
    }
    fx.push({k:'boom',at:t.at,t0:performance.now(),d:700,r:.95});
    t.hitT0=performance.now();
    spawnBurst({xy:to,kinds:[['fire',34],['spark',26],['smoke',14],['debris',12]]}); // 击毁: 火球+火花+浓烟+碎片
    spawnBurst({xy:to,kinds:[['smoke',10],['fire',6]],delay:[.25,1.5]}); // 残骸续燃
    if(!reduce){shakeT0=performance.now();shakeAmp=4.5+TT.sfx*2;flashT0=shakeT0} // 击毁震屏+闪光
    bubbleSay(a,resLine);if(t.side===0&&t.cmdr==='负伤')bubbleSay(t,pickSay(SAY.wounded)); // 射手夸耀/负伤车长遗言
   }
  }
 }
 if(!hit){bubbleSay(a,resLine);spawnBurst({xy:missPt,kinds:[['dust',16],['smoke',3]]})} // 射手气泡: 射偏; 落点扬尘
 fx.push({k:'txt',at:t.at,v,c,t0:performance.now(),d:1200});
 msg=`${a.name} → ${t.name}：${detail}`;logEvent(msg);
 if(t.side)for(const o of alive(1))if(o===t||dist(o.at,t.at)<=5)o.alert={turn,by:a};
 if(!t.hp){t.goals=[];t.order=null;t.planned=false;sel.delete(t);refresh()}
 if(enemyBeaten()){
  over='win';msg=winText();
 }else if(!alive(0).length){
  const wnd=allUnits().filter(u=>!u.side&&!u.hp&&u.cmdr==='负伤').length;
  const kia=allUnits().filter(u=>!u.side&&!u.hp&&u.cmdr==='阵亡').length;
  over='lose';msg=`全队被击毁（车长负伤 ${wnd}，阵亡 ${kia}）。`+(CAMPAIGN?'':'点“重新开始”。');
 }
 if(over)logEvent(msg);
 if(checkRetreat()){logEvent(`敌军只剩 ${alive(1).length} 辆，开始撤退。`);msg+=`<br><span style="color:#ffd45c">敌军只剩 ${alive(1).length} 辆，开始撤退！</span>`;}
 $('info').innerHTML=msg;if(over){busy=false;ui()}else await wait(620);
 if(over)return;
}
function endFire(){
 phase='plan';shooter=null;pending=null;busy=false;fireRunning=false;firePlan=new Map();turn++;clearCaches();
 /* 残骸保留两个回合后从战场清除(战果统计仍算在 gone 里) */
 for(let i=units.length-1;i>=0;i--){const u=units[i];if(!u.hp&&turn-(u.deadTurn??turn)>2)gone.push(...units.splice(i,1))}
 for(const u of units){u.fired=false;u.prevMode=u.bump?'crash':u.mode;u.planned=false;u.order=null}
 refresh();sel=new Set();mode='normal';
 let n=0,broken=0,shortWarn='';
 for(const u of alive(0))if(u.prevMode==='crash'){u.order={mode:'stop'};u.planned=true;u.goals=[];u.squad=null;u.gather=null}
 /* 编队续走: 整队一起重新规划; 队员因碰撞掉队则整队取消续走(被毁车辆不算) */
 const squads=new Map();
 for(const u of units)if(!u.side&&u.squad){if(!squads.has(u.squad.id))squads.set(u.squad.id,[]);squads.get(u.squad.id).push(u)}
 const lost=new Set(units.filter(u=>!u.side&&u.hp&&u.bump).map(u=>u.lastSquad));
 for(const[id,all]of squads){
  const list=all.filter(u=>u.hp),q=list[0]?.squad;
  for(const u of all)u.squad=null;
  if(!q)continue;
  const mx=col(list[0].at)-col(q.from),my=row(list[0].at)-row(q.from);
  const shifts=q.shifts.map(([x,y])=>[x-mx,y-my]);
  while(shifts.length&&!shifts[0][0]&&!shifts[0][1])shifts.shift();
  if(!shifts.length)continue;
  if(lost.has(id)){broken++;continue}
  const res=list.length>1?orderSquad(list,shifts):{ok:0};
  if(res.ok){n+=res.ok;shortWarn=squadWarn(res)||shortWarn}else broken++;
 }
 const gathering=alive(0).filter(u=>u.gather);
 for(const id of new Set(gathering.map(u=>u.gather.id))){
  const l=gathering.filter(u=>u.gather.id===id);
  const{target,max}=l[0].gather;
  const res=orderGather(l,new Map(l.map(u=>[u,u.goals.slice(0,-1)])),target,max);n+=res.ok+(res.turned||0);
 }
 for(const u of alive(0)){
  if(u.goals?.length&&!u.gather){
   const gm=canShift(u.prevMode,u.goalMode)?u.goalMode:(canShift(u.prevMode,'normal')?'normal':'slow');
   const res=orderMove([u],u.goals,gm,{straight:!!u.goalStraight});if(res.ok)n++;else u.goals=[];
  }
 }
 coastFastUnits(alive(0));
 predictFriendlyBlocks();ensureValidMode();
 msg=(retreating?`敌军撤退中（剩 ${alive(1).length} 辆）。`:'')+`第 ${turn} 回合，下达移动命令。`+(n?`${n} 辆车自动延续多回合途经点。`:'')+(broken?`<br><span style="color:#ffd45c">⚠ ${broken} 个编队无法保持阵型到达目标点，已停止续走，请重新下令。</span>`:'')+shortWarn+blockWarningHTML();ui();
}
async function act(){
 if(busy||over)return;
 if(phase==='plan'){const list=[...sel].length?[...sel]:alive(0);if(!list.length)return;aiSide(list);predictFriendlyBlocks();msg=`参谋已为 ${list.length} 辆车下令，检查后点“执行移动”。`+blockWarningHTML();pending=null;showGuideTip('参谋代劳会自动安排所选坦克的行动；执行前先检查路线，避免把车辆送进狭窄通道。');ui()}
 else if(phase==='fire'&&!fireRunning){let n=0;for(const u of alive(0)){const b=bestTarget(u);if(b){firePlan.set(u,b.t);n++}}msg=`参谋已为 ${n} 辆我方车规划射击目标，检查后点“开始开火”。`;showGuideTip('参谋会自动选择可射击目标；开火前检查分配，避免多辆坦克浪费火力攻击同一目标。');ui()}
}
function go(){
 if(over){if(CAMPAIGN)return Campaign.advanceToReport();return start(mission)}if(busy)return;
 if(phase==='deploy'){
  if(!deployDone()){msg=deployHint();return ui()}
  if(!alive(1).length){msg='这张地图没有敌军，请先在“地图编辑器”中添加敌军。';return ui()}
  phase='plan';mode='normal';sel=new Set();clearCaches();ensureValidMode();msg='第 1 回合，下达移动命令。';saveBattle();showGuideTip('左键先选中我方坦克，再左键确定目的地，双击我方其它坦克切换，右键取消选定。');return ui();
 }
 if(phase==='plan'){saveBattle();execute().then(saveBattle);if(!showGuideOnce('crew-es','坦克手健壮强度越高，坦克被击毁时越有机会负伤生还。'))showGuideTip('确认路线后点击“执行移动”；双方移动结束后，就可以为我方坦克分配射击目标。')}else if(phase==='fire'&&!fireRunning){saveBattle();startFireExec().then(saveBattle);showGuideOnce('crew-ag','坦克手反应速度越高，越容易抢在敌人之前开火、掌握先手。')}
}

