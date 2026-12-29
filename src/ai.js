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

function aiPlan(u,taken,preset=null){
 const foes=alive(1-u.side).filter(t=>teamSees(u.side,t.at));u.order=null;u.goals=[];u.squad=null;u.gather=null;u.planned=false;
 const nearest=foes.length?foes.reduce((a,b)=>dist(u.at,a.at)<dist(u.at,b.at)?a:b):null;
 const assault=isDefenseAssault(u);
 const goal=preset?.goal??(assault?hqIdx:nearest?nearest.at:known[u.side]??(u.side?zoneCenter():idx(Math.round(col(u.at)*.6+COLS*.2),Math.min(18,ROWS-1))));
 const f=field(goal);let best=null,bs=-1e9;
 const modes=preset?.hold?(canShift(u.prevMode,'stop')?['stop']:['slow']):['stop','slow','normal','fast','rev'];
 for(const md of modes){
  if(!canShift(u.prevMode,md))continue;
  if(md==='rev'&&!nearest)continue;
  const p=md==='stop'?{ends:new Map([[u.at,{cost:0}]])}:reach(u,md,blockedFor(u,new Set(alive(u.side))));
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
   s+=Math.random()*2;u.mode=was;
   if(s>bs){bs=s;best={md,h,e,p}}
  }
 }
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
function aiSide(list){
 const taken=new Set();
 list.forEach((u,i)=>{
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
