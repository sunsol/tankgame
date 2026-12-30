/* 本文件由原 game.html 按编号分区机械拆出，加载顺序见 battle.html；共享全局作用域，勿单独改名变量。 */
/**
 * ================ 7. AI（敌军与“参谋代劳”共用） ================
 */
function presetCommand(u,combat=false){
 if(!u.presetEnabled||!Array.isArray(u.presetOrders)||!u.presetOrders.length)return null;
 while(u.presetIndex<u.presetOrders.length){
  const i=u.presetIndex,o=u.presetOrders[i];
  if(!o||!Number.isInteger(o.x)||!Number.isInteger(o.y)||o.x<0||o.y<0||o.x>=COLS||o.y>=ROWS){
   u.presetIndex++;u.presetWaitIndex=-1;u.presetWaitLeft=0;continue;
  }
  const raw=idx(o.x,o.y);
  // 路点落在不可通行地形上时固定映射到最近可通行格，避免坦克占住该格后目标每回合跳到另一格。
  if(u.presetTargetIndex!==i||!Number.isInteger(u.presetTarget)){
   const occupant=unitAt(raw);
   u.presetTargetIndex=i;
   u.presetTarget=TER[map[raw]].c<99&&(!occupant||occupant===u)?raw:nearestFree(raw);
  }
  let target=u.presetTarget;
  const targetOccupant=unitAt(target);
  if(targetOccupant&&targetOccupant!==u){target=nearestFree(raw);u.presetTarget=target;}
  // 到达路线点后进入停留阶段；若上一回合是快速档，先按速度规则减速，不提前消耗停留回合。
  if(u.presetWaitIndex===i){
   // 接敌时可能离开驻点；战斗结束后先回到原路线节点，再继续计算停留时间。
   if(u.at!==target)return{goal:target,hold:false,order:o};
   if(u.presetWaitLeft>0){if(!combat&&u.prevMode!=='fast')u.presetWaitLeft--;return{goal:target,hold:!combat,order:o}}
   if(i<u.presetOrders.length-1){u.presetIndex++;u.presetWaitIndex=-1;u.presetWaitLeft=0;continue}
   return{goal:target,hold:!combat,order:o,final:true};
  }
  if(u.at!==target)return{goal:target,hold:false,order:o}
  u.presetWaitIndex=i;u.presetWaitLeft=Math.max(0,Math.min(99,o.turns|0));
  if(u.presetWaitLeft>0){if(!combat&&u.prevMode!=='fast')u.presetWaitLeft--;return{goal:u.at,hold:!combat,order:o}}
  if(i<u.presetOrders.length-1){u.presetIndex++;u.presetWaitIndex=-1;u.presetWaitLeft=0;continue}
  return{goal:u.at,hold:!combat,order:o,final:true};
 }
 return null;
}

function isDefenseAssault(u){return !!(u?.side&&hqIdx>=0&&CAMPAIGN&&Campaign.stage(CAMPAIGN.battle.stage).type==='defense')}
function assaultTargetPriority(t){
 const T=TANKS[t.type],d=hqIdx>=0?dist(t.at,hqIdx):20;
 const pressure=Math.max(0,12-d)/12;
 const gun=(Math.min(9,T?.rg||0)/9)*.18+(Math.max(0,T?.pen?.[0]||0)/200)*.18;
 return 1+pressure*.32+gun+(t.at===hqIdx?.45:0);
}
function bestEnemyTarget(u){
 if(!isDefenseAssault(u))return bestTarget(u);
 return targetsOf(u).reduce((best,x)=>{
  const v=x.s.ev*assaultTargetPriority(x.t)+x.s.hit/2000;
  return !best||v>best.v?{...x,v}:best;
 },null);
}

/* 防守关进攻车连续 2 回合没有靠近总部、又没有可射击目标时视为停滞(躲在掩体里不敢走, 或反复撞车) */
function assaultStalled(u,f){
 if(u.stallBest===undefined||f[u.at]<u.stallBest-2){u.stallBest=f[u.at];u.stall=0}
 else if(targetsOf(u).length)u.stall=0;
 else u.stall++;
 return u.stall>=2;
}
/* 本回合可能让开的友车: 上回合撞车的(只能停)和已决定原地不动的不算, 寻路时当障碍绕开 */
const aiMovers=u=>new Set(alive(u.side).filter(o=>o.prevMode!=='crash'&&!(o.planned&&!o.order?.path)));
function setRoute(u,md,path){
 const end=path.at(-1);
 u.order={mode:md,path,plan:[{turn:1,at:end.at,face:end.face,path,mode:md,via:[]}],targets:[end.at]};u.planned=true;
}
/* 原地不动: 能转向且最近敌车偏离车头较多就转过去; 快速车停不下来时只能记为受阻 */
function idleOrder(u){
 const foes=alive(1-u.side).filter(t=>teamSees(u.side,t.at));
 const near=foes.length?foes.reduce((a,b)=>dist(u.at,a.at)<dist(u.at,b.at)?a:b):null;
 if(near&&canShift(u.prevMode,'turn')&&offAngle(u.at,near.at,u.face)>(TANKS[u.type].fixed?20:45))u.order={mode:'turn',face:headTo(u.at,near.at)};
 else u.order={mode:canShift(u.prevMode,'stop')?'stop':'slow'};
 u.planned=true;
}
/* --- 敌军防撞: 下完命令后用正式的移动解算器预演一遍 --- */
function ownBumps(){
 const movers=[];
 for(const u of units)if(u.side&&u.hp>0&&u.order?.path?.length>1)movers.push({u,path:u.order.path,i:1,pos:u.at,keys:[{t:0,at:u.at,face:u.face}],done:false,bump:false});
 // 只用敌军掌握的信息: 己方车、残骸、看得见的我方车, 不偷看玩家本回合的命令
 const occ=new Map(units.filter(u=>u.side||!u.hp||teamSees(1,u.at)).map(u=>[u.at,u]));
 resolveMoves(movers,occ);
 return movers.filter(m=>m.bump&&m.blocker?.side&&m.blocker.hp>0).sort((a,b)=>a.bumpT-b.bumpT);
}
/* 停在撞车点后面: 路径截到预演中实际走到的那一步 */
function stopBehind(m){
 const path=m.path.slice(0,m.i).map(s=>({...s}));
 if(path.length<2)return idleOrder(m.u);
 const total=Math.max(moveSpec(m.u.type,m.u.order.mode).budget,path.at(-1).cost,1);for(const s of path)s.t=s.cost/total;
 setRoute(m.u,m.u.order.mode,path);
}
/* 会撞己方车的: 先按评分从高到低换路线, 没有合适的就停在后面 */
function deconflict(){
 let hits=ownBumps();
 for(let n=0;hits.length&&n<60;n++){
  const m=hits[0],u=m.u,cur=u.order;
  const ends=new Set(units.filter(o=>o!==u&&o.side&&o.hp>0).map(o=>o.order?.path?.length>1?o.order.path.at(-1).at:o.at));
  let found=false,tried=0;
  for(const c of u.alt||[]){
   if(c.md==='stop')idleOrder(u);
   else{if(ends.has(c.h))continue;setRoute(u,c.md,pathOf(c.p,c.e))}
   const next=ownBumps();
   if(next.length<hits.length&&!next.some(x=>x.u===u)){found=true;break}
   if(++tried>=80)break;
  }
  if(!found){u.order=cur;stopBehind(m)}
  hits=ownBumps();
 }
 while(hits.length){hits.forEach(stopBehind);hits=ownBumps()} // 兜底: 路径只缩短, 必然收敛
}
function aiPlan(u,taken,preset=null){
 const foes=alive(1-u.side).filter(t=>teamSees(u.side,t.at));u.order=null;u.goals=[];u.squad=null;u.gather=null;u.planned=false;
 const nearest=foes.length?foes.reduce((a,b)=>dist(u.at,a.at)<dist(u.at,b.at)?a:b):null;
 const assault=isDefenseAssault(u);
 const goal=preset?.goal??(assault?hqIdx:nearest?nearest.at:known[u.side]??(u.side?zoneCenter():idx(Math.round(col(u.at)*.6+COLS*.2),Math.min(18,ROWS-1))));
 const f=field(goal);let best=null,bs=-1e9;const alt=[];
 const stalled=assault&&assaultStalled(u,f);
 const modes=preset?.hold?(canShift(u.prevMode,'stop')?['stop']:['slow']):stalled?['slow','normal','fast']:['stop','slow','normal','fast','rev'];
 for(const md of modes){
  if(!canShift(u.prevMode,md))continue;
  if(md==='rev'&&!nearest)continue;
  const p=md==='stop'?{ends:new Map([[u.at,{cost:0}]])}:reach(u,md,blockedFor(u,aiMovers(u)));
  for(const [h,e] of p.ends){
   if(taken.has(h)||(md!=='stop'&&h===u.at))continue;
   const face=md==='stop'?u.face:e.key&7,was=u.mode;u.mode=md;
   const support=assault&&u.assaultRole==='support';
   let s=-f[h]*(preset?.hold ? .62 : assault ? (support?.42:.76) : nearest ? .12 : .62);
   if(nearest||assault){
    let top=0,danger=0;
    for(const t of foes){
     const x=shot(u,t,h,face);if(x){const value=x.ev*(assault?assaultTargetPriority(t):1);if(value>top)top=value}
     if(assault){
      // 按真实射击规则估算玩家在候选位置对该车的击毁概率, 考虑穿深、射界和候选车体朝向。
      const incoming=shot(t,u,t.at,t.face,h,face);if(incoming)danger+=incoming.ev;
     }else if(dist(h,t.at)<=TANKS[t.type].rg+.01&&shotLOS(t.at,h)){
      const o=offAngle(h,t.at,face);danger+=o<=60?.5:o<=120?1.2:1.8;
     }
    }
    const coverBonus=map[h]==='bunker'?10:['forest','house','hq','grass'].includes(map[h])?7:0;
    s+=top*(assault?(support?96:84):80)-danger*(assault?(support?48:40):(u.side?5:8))+coverBonus;
    if(assault&&u.assaultLaneDistance){const laneGap=u.assaultLaneDistance[h];s-=Math.min(8,laneGap)*1.7}
    if(support){const hqDistance=dist(h,hqIdx);if(hqDistance<5)s-=(5-hqDistance)*3.2;if(top>0)s+=2}
    if(!top&&!assault)s-=f[h]*.3;
   }else{if(md==='fast')s-=2;if(md==='stop')s-=6}
   if(preset?.hold&&md!=='stop'&&preset.order?.radius>0&&Number.isInteger(preset.order.cx)&&Number.isInteger(preset.order.cy)){
    const outside=Math.max(0,Math.hypot(col(h)-preset.order.cx,row(h)-preset.order.cy)-preset.order.radius);
    s-=outside*24;
   }
   if(stalled)s=-f[h]*1.5+Math.random()*10; // 停滞: 不再权衡危险与掩体, 向总部推进(随机项用于打破反复互撞)
   s+=Math.random()*2;u.mode=was;alt.push({md,h,e,p,s});
   if(s>bs){bs=s;best={md,h,e,p}}
  }
 }
 u.alt=alt.sort((a,b)=>b.s-a.s);
 if(!best){if(u.prevMode==='fast'){coast(u,taken);return}u.order={mode:'stop'};u.planned=true;taken.add(u.at);return}
 taken.add(best.h);u.planned=true;
 if(best.md==='stop'){
  const aim=assault?(bestEnemyTarget(u)?.t||nearest):nearest;
  if(aim&&!shot(u,aim)&&offAngle(u.at,aim.at,u.face)>(TANKS[u.type].fixed?20:45)&&canShift(u.prevMode,'turn'))u.order={mode:'turn',face:headTo(u.at,aim.at)};
  else if(preset?.hold&&Number.isInteger(preset.order?.cx)&&Number.isInteger(preset.order?.cy)){
   const focus=idx(Math.max(0,Math.min(COLS-1,preset.order.cx)),Math.max(0,Math.min(ROWS-1,preset.order.cy)));
   if(focus!==u.at&&u.face!==headTo(u.at,focus)&&canShift(u.prevMode,'turn'))u.order={mode:'turn',face:headTo(u.at,focus)};
   else u.order={mode:'stop'};
  }else u.order={mode:'stop'};
 }else{
  const path=pathOf(best.p,best.e);
  u.order={mode:best.md,path,plan:[{turn:1,at:best.h,face:best.e.key&7,path,mode:best.md,via:[]}],targets:[best.h]};
 }
}
/* 撤退: 不接敌, 只朝最近的地图边缘跑 */
const isEdge=i=>col(i)===0||row(i)===0||col(i)===COLS-1||row(i)===ROWS-1;
function retreatPlan(u,f,taken){
 u.order=null;u.goals=[];u.squad=null;u.gather=null;u.planned=false;
 const blocked=blockedFor(u,aiMovers(u)),alt=[];
 if(hqIdx>=0&&u.at!==hqIdx)blocked.add(hqIdx);
 if(u.fleeBest===undefined||f[u.at]<u.fleeBest){u.fleeBest=f[u.at];u.fleeStall=0}else u.fleeStall++;
 const noise=u.prevMode==='crash'||u.fleeStall>=2?12:.5; // 撞车或连续两回合没靠近边缘: 加大随机, 换条路走
 let best=null,bs=-1e9;
 for(const md of ['fast','normal','slow']){
  if(!canShift(u.prevMode,md))continue;
  const p=reach(u,md,blocked);
  for(const[h,e]of p.ends){
   if(h===u.at||taken.has(h))continue;
   const s=-f[h]+Math.random()*noise;alt.push({md,h,e,p,s});
   if(s>bs){bs=s;best={md,h,e,p}}
  }
 }
 u.planned=true;u.alt=alt.sort((a,b)=>b.s-a.s);
 if(!best){if(u.prevMode==='fast'){coast(u,taken);return}u.order={mode:'stop'};taken.add(u.at);return}
 taken.add(best.h);
 const path=pathOf(best.p,best.e);
 u.order={mode:best.md,path,plan:[{turn:1,at:best.h,face:best.e.key&7,path,mode:best.md,via:[]}],targets:[best.h]};
}
/* ---- 进攻关的防守敌军: 进了掩体就守住只转车头, 在开阔地受威胁才转移去掩体, 任何时候都不出击 ---- */
const isDefender=u=>!!(u.side&&CAMPAIGN&&Campaign.stage(CAMPAIGN.battle.stage).type==='attack');
const inCover=h=>map[h]==='bunker'||map[h]==='hq'||TER[map[h]].cover<1;
/* 威胁: 己方看得见的敌车, 加上 3 回合内向自己或身边友车开过火的车(挨打就知道来向, 不受车头视角限制) */
function threatsTo(u){
 const list=alive(0).filter(t=>teamSees(1,t.at));
 const a=u.alert;
 if(a&&turn-a.turn<=3&&a.by.hp>0&&!list.includes(a.by))list.push(a.by);
 return list;
}
function defendPlan(u,foes,taken){
 u.order=null;u.goals=[];u.squad=null;u.gather=null;u.planned=false;
 const near=foes.length?foes.reduce((a,b)=>dist(u.at,a.at)<dist(u.at,b.at)?a:b):null;
 const hold=()=>{
  const off=near&&offAngle(u.at,near.at,u.face)>(TANKS[u.type].fixed?20:45);
  if(u.prevMode==='fast'&&!canShift(u.prevMode,'stop')){coast(u,taken);return}
  u.order=off&&canShift(u.prevMode,'turn')?{mode:'turn',face:headTo(u.at,near.at)}:{mode:'stop'};
  u.planned=true;taken.add(u.at);
 };
 if(!near||inCover(u.at))return hold();
 /* 8 格内最合适的空掩体: 走过去要近, 尽量不靠近来敌 */
 const here=field(u.at);let goal=null,bs=1e9;
 for(let h=0;h<CELLS;h++){
  if(!inCover(h)||TER[map[h]].c>=99||dist(u.at,h)>8||taken.has(h)||unitAt(h))continue;
  if(dist(h,near.at)<dist(u.at,near.at)-2)continue; // 不往来敌方向冲
  const s=here[h]+Math.max(0,dist(u.at,near.at)-dist(h,near.at))*3;
  if(s<bs){bs=s;goal=h}
 }
 if(goal===null)return hold();
 const f=field(goal),blocked=blockedFor(u,aiMovers(u)),alt=[];
 let best=null,bv=f[u.at];
 for(const md of ['slow','normal']){
  if(!canShift(u.prevMode,md))continue;
  const p=reach(u,md,blocked);
  for(const[h,e]of p.ends){if(h===u.at||taken.has(h))continue;if(f[h]<f[u.at])alt.push({md,h,e,p,s:-f[h]});if(f[h]<bv){bv=f[h];best={md,h,e,p}}}
 }
 if(!best)return hold();
 u.alt=alt.sort((a,b)=>b.s-a.s);
 taken.add(best.h);u.planned=true;
 const path=pathOf(best.p,best.e);
 u.order={mode:best.md,path,plan:[{turn:1,at:best.h,face:best.e.key&7,path,mode:best.md,via:[]}],targets:[best.h]};
}
function aiSide(list){
 planSide(list);
 if(list.some(u=>u.side))deconflict();
 for(const u of list)u.alt=null;
}
function planSide(list){
 const taken=new Set();
 for(const u of list)u.alt=[];
 if(retreating&&list.some(u=>u.side)){
  const edges=[];for(let i=0;i<CELLS;i++)if(isEdge(i)&&TER[map[i]].c<99)edges.push(i);
  const f=field(edges);
  for(const u of [...list].sort((a,b)=>f[a.at]-f[b.at]))retreatPlan(u,f,taken); // 靠边的先走, 给后车让路
  return;
 }
 list.forEach((u,i)=>{
  if(isDefender(u)){
   const th=threatsTo(u);
   // 只有还没发现敌人、又不在掩体里时, 才按预设路线进入阵位
   const p=!th.length&&!inCover(u.at)&&u.presetEnabled?presetCommand(u,false):null;
   if(p)aiPlan(u,taken,p);else defendPlan(u,th,taken);
   return;
  }
  const foes=alive(1-u.side).filter(t=>teamSees(u.side,t.at));
  if(u.side&&u.presetEnabled){
   // 接敌时仍以预设路线作为行动意图，但不再强制停留；射击收益和威胁评分可让坦克临机偏离。
   const p=presetCommand(u,foes.length>0);
   if(p){aiPlan(u,taken,p);return}
  }
  // 普通遭遇战保留旧的分批接敌节奏; 战役防守关的多路进攻部队必须同时推进, 不再按单位序号随机停等。
  const hold=!u.presetEnabled&&u.side&&!isDefenseAssault(u)&&known[1]===null&&turn<4&&i%2===1&&canShift(u.prevMode,'stop');
  if(hold){u.order={mode:'stop'};u.planned=true;taken.add(u.at)}else aiPlan(u,taken);
 });
}
