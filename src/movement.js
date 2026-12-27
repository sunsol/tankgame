/* 本文件由原 game.html 按编号分区机械拆出，加载顺序见 index.html；共享全局作用域，勿单独改名变量。 */
/**
 * ================ 5. 寻路、道路弯道、多回合途经点与统一冲突解算 ================
 */
const stepCost=(t,diag)=>diag?Math.round(TER[t].c*2.8284):Math.round(TER[t].c*2);
function reach(u,md,blocked,startAt=u.at,startFace=u.face,budgetOverride=null){
 const startKey=(startAt<<3)|startFace,spec=moveSpec(u.type,md);
 const none={ends:new Map([[startAt,{cost:0,key:startKey}]]),prev:new Int32Array(CELLS*8).fill(-1),budget:1,spec};
 if(!spec)return none;
 const budget=budgetOverride!==null?budgetOverride:spec.budget,allowOvershoot=budgetOverride===null;
 const best=new Int32Array(CELLS*8).fill(999999),prev=new Int32Array(CELLS*8).fill(-1);
 best[startKey]=0;
 const ends=new Map([[startAt,{cost:0,key:startKey}]]),buckets=[[startKey]];
 for(let c=0;c<=budget;c++)for(const key of buckets[c]||[]){
  if(best[key]!==c)continue;const a=key>>3,h=key&7;
  for(let d=0;d<8;d++){
   const b=NB[a][d];if(b<0||TER[map[b]].c>=99||blocked.has(b)||cornerBlocked(a,d))continue;
   const onRoad=isRoad(map[a])&&isRoad(map[b]);
   if(onRoad){
    if(md==='rev'){if(turnDiff(d,(h+4)&7)>3)continue}
    else{if(turnDiff(d,h)>3)continue}
   }else{
    if(spec.kind==='line'){const targetDir=md==='rev'?((h+4)&7):h;if(d!==targetDir)continue}
    else if(md==='rev'){if(turnDiff(d,(h+4)&7)>1)continue}
    else{if(turnDiff(d,h)>MODES[md].turn)continue;if(!inSectorAngle(startAt,startFace,b,spec.halfDeg))continue}
   }
   let n=c+stepCost(map[b],d&1);
   if(n>budget){if(!allowOvershoot||c>0)continue;n=budget}
   const nk=(b<<3)|(md==='rev'?(d+4)&7:d);if(n>=best[nk])continue;
   best[nk]=n;prev[nk]=key;(buckets[n]||(buckets[n]=[])).push(nk);
   const e=ends.get(b);if(!e||n<e.cost)ends.set(b,{cost:n,key:nk});
  }
 }
 return{ends,prev,budget:spec.budget,spec};
}
function pathOf(p,end,denom=p.budget){
 const out=[];let k=end.key;const seq=[k];while(p.prev[k]>=0){k=p.prev[k];seq.unshift(k)}
 let c=0;const costs=[0];
 for(let i=1;i<seq.length;i++){const at=seq[i]>>3,pa=seq[i-1]>>3,diag=col(at)!==col(pa)&&row(at)!==row(pa);c+=stepCost(map[at],diag);costs.push(c)}
 const total=Math.max(denom,c,1);
 seq.forEach((s,i)=>out.push({at:s>>3,face:s&7,cost:costs[i],t:costs[i]/total}));
 return out;
}
function mergePaths(p1,p2,budget){
 const out=p1.map(s=>({...s}));let c=out.at(-1).cost||0;
 for(let i=1;i<p2.length;i++){
  const prev=out.at(-1).at,cur=p2[i].at,diag=col(cur)!==col(prev)&&row(cur)!==row(prev);
  c+=stepCost(map[cur],diag);out.push({at:cur,face:p2[i].face,cost:c,t:0});
 }
 const total=Math.max(budget,c,1);for(const s of out)s.t=s.cost/total;return out;
}
function field(target){
 const d=new Int32Array(CELLS).fill(99999),b=[[target]];d[target]=0;
 for(let c=0;c<b.length;c++)for(const a of b[c]||[]){if(d[a]!==c)continue;
  for(let dir=0;dir<8;dir++){const n=NB[a][dir];if(n<0||TER[map[n]].c>=99||cornerBlocked(a,dir))continue;
   const w=TER[map[a]].c>=99?4:stepCost(map[a],dir&1);if(c+w<d[n]){d[n]=c+w;(b[c+w]||(b[c+w]=[])).push(n)}}}
 return d;
}
function blockedFor(u,movers){
 const s=new Set();
 for(const o of units){if(o===u)continue;
  if(o.hp<=0||(o.side!==u.side&&teamSees(u.side,o.at))||(o.side===u.side&&!movers.has(o)&&!o.order?.path))s.add(o.at)}
 return s;
}
function staticBlockedFor(u){
 const s=new Set();
 for(const o of units){if(o===u)continue;if(o.hp<=0||(o.side!==u.side&&teamSees(u.side,o.at)))s.add(o.at)}
 return s;
}

/**
 * 统一的同时移动冲突解算器（execute 与 predictFriendlyBlocks 共用）：
 * - 按各步时间戳 t 升序推进；同阵营前车尚未完成移动时，后车先等待让位而不是直接判堵
 *   （彻底消除单列依序沿道路直行或过弯道时因直/斜耗费差或车速差造成的假堵塞！）
 * - 遇到静止单位、残骸、敌车、已结束移动的车，或最终陷入互等/对撞死锁时才判定为受阻
 */
function resolveMoves(movers,occ){
 const moverByUnit=new Map(movers.map(m=>[m.u,m]));
 const times=[...new Set(movers.flatMap(m=>m.path.slice(1).map(s=>s.t)))].sort((a,b)=>a-b);
 let lastT=0;
 // 主循环：按预定时间戳推进，同时间点内允许多轮连锁让位
 for(const t of times){
  lastT=t;
  const movedAtT=new Set();
  let progress=true;
  while(progress){
   progress=false;
   for(const m of movers){
    if(m.done||movedAtT.has(m))continue;
    const s=m.path[m.i];if(!s||s.t>t)continue;
    if(!occ.has(s.at)){
     occ.delete(m.pos);occ.set(s.at,m.u);m.pos=s.at;
     m.keys.push({t,at:s.at,face:s.face});
     m.i++;movedAtT.add(m);progress=true;
     if(m.i>=m.path.length)m.done=true;
    }else{
     const blocker=occ.get(s.at),bm=blocker&&moverByUnit.get(blocker);
     if(!bm||bm.done||bm.u.side!==m.u.side){
      m.done=true;m.bump=true;m.hitAt=s.at;m.blocker=blocker;m.bumpT=t;
     }
    }
   }
  }
 }
 // 尾队列排水：处理因前车让位顺延到最后才空出来的跟随步
 let drainRound=0;
 while(movers.some(m=>!m.done)){
  drainRound++;
  const dt=Math.max(0.05,0.06);
  const tickT=lastT+drainRound*dt;
  const movedTick=new Set();
  let anyMoved=false,progress=true;
  while(progress){
   progress=false;
   for(const m of movers){
    if(m.done||movedTick.has(m))continue;
    const s=m.path[m.i];if(!s)continue;
    if(!occ.has(s.at)){
     occ.delete(m.pos);occ.set(s.at,m.u);m.pos=s.at;
     m.keys.push({t:tickT,at:s.at,face:s.face});
     m.i++;movedTick.add(m);anyMoved=true;progress=true;
     if(m.i>=m.path.length)m.done=true;
    }else{
     const blocker=occ.get(s.at),bm=blocker&&moverByUnit.get(blocker);
     if(!bm||bm.done||bm.u.side!==m.u.side){
      m.done=true;m.bump=true;m.hitAt=s.at;m.blocker=blocker;m.bumpT=tickT;
     }
    }
   }
  }
  if(!anyMoved)break; // 剩余未完成车辆属于对撞/互等死锁
 }
 // 标记最终死锁车辆
 for(const m of movers){
  if(!m.done){
   const s=m.path[m.i];
   m.done=true;m.bump=true;m.hitAt=s.at;m.blocker=occ.get(s.at);m.bumpT=s.t;
  }
 }
 // 若因顺延产生了大于 1 的时间戳，统一按最大 t 归一化到 [0,1] 便于平滑播放动画
 let maxT=1;
 for(const m of movers)for(const k of m.keys)if(k.t>maxT)maxT=k.t;
 if(maxT>1)for(const m of movers)for(const k of m.keys)k.t/=maxT;
}

function predictFriendlyBlocks(){
 blockWarnings=[];blockedUnits=new Map();if(phase!=='plan')return;
 const movers=[];
 for(const u of alive(0)){
  if(u.order?.path&&u.order.path.length>1)movers.push({u,path:u.order.path,i:1,pos:u.at,keys:[{t:0,at:u.at,face:u.face}],done:false,bump:false});
 }
 if(!movers.length)return;
 const occ=new Map();for(const u of units)if(u.side===0||!u.hp||vis.has(u.at))occ.set(u.at,u);
 resolveMoves(movers,occ);
 for(const m of movers){
  if(m.bump&&m.blocker&&m.blocker.side===0&&m.blocker.hp>0){
   const w={u:m.u,blocker:m.blocker,at:m.pos,hitAt:m.hitAt,t:m.bumpT};
   blockWarnings.push(w);blockedUnits.set(m.u,w);
  }
 }
}
function blockWarningHTML(){
 if(!blockWarnings.length)return'';
 const items=blockWarnings.slice(0,3).map(w=>`${w.u.name}→${w.blocker.name}`).join('、');
 return`<br><span style="color:#ffd45c">⚠ 预测己方互堵：${items}${blockWarnings.length>3?` 等 ${blockWarnings.length} 处`:''}。</span>`;
}
/* 直线段(途经/Shift下令时): 沿起点->目标的直线格序列逐格校验, 与 reach() 相同的移动规则;
   返回 {path,reached,cost,face,reason}。reason='rule' 表示首步即违反档位规则(可回落普通寻路),
   'blocked' 表示被不可通行格/占用/墙角挡住(停在最后合格格), 'budget' 表示预算耗尽(停在已走格)。 */
function straightSeg(u,md,from,fromFace,to,blocked,budgetLimit,allowOvershootStep){
 const spec=moveSpec(u.type,md);if(!spec)return{path:[{at:from,face:fromFace,cost:0,t:0}],reached:from===to,cost:0,face:fromFace,reason:'rule'};
 const seq=[from,...lineCells(from,to),to].filter((v,i,a)=>i===0||v!==a[i-1]);
 const steps=[{at:from,face:fromFace,cost:0,t:0}];
 let h=fromFace,cost=0,reason='budget';
 for(let i=1;i<seq.length;i++){
  const a=seq[i-1],b=seq[i],d=headTo(a,b);
  if(TER[map[b]].c>=99||blocked.has(b)||cornerBlocked(a,d)){reason='blocked';break}
  const onRoad=isRoad(map[a])&&isRoad(map[b]);
  let ok=true;
  if(onRoad){ok=md==='rev'?turnDiff(d,(h+4)&7)<=3:turnDiff(d,h)<=3}
  else if(spec.kind==='line'){ok=d===(md==='rev'?((h+4)&7):h)}
  else if(md==='rev'){ok=turnDiff(d,(h+4)&7)<=1}
  else{ok=turnDiff(d,h)<=(MODES[md].turn||0)&&inSectorAngle(from,fromFace,b,spec.halfDeg)}
  if(!ok){reason='rule';break}
  const sc=stepCost(map[b],d&1);
  if(cost+sc>budgetLimit){
   if(!(allowOvershootStep&&steps.length===1)){reason='budget';break}
   cost=budgetLimit; // 与 reach() 一致：首步超预算时按预算封顶放行
  }else cost+=sc;
  h=md==='rev'?(d+4)&7:d;steps.push({at:b,face:h,cost,t:0});
  if(b===to){reason='';break}
 }
 const total=Math.max(spec.budget,cost,1);for(const s of steps)s.t=s.cost/total;
 return{path:steps,reached:steps.at(-1).at===to,cost,face:h,reason};
}
function planViaWaypoints(u,targets,md,fields,blk1,taken1,straight=false){
 const spec=moveSpec(u.type,md);if(!spec||!targets.length)return{wps:[],merged:false};
 const blkRest=staticBlockedFor(u),wps=[];
 let curAt=u.at,curFace=u.face,wi=0,merged=false;
 for(let k=1;k<=12&&wi<targets.length;k++){
  const blk=k===1?blk1:blkRest;let rem=spec.budget,turnPath=null,turnVia=[],turnAt=curAt,turnFace=curFace;
  while(wi<targets.length&&rem>0){
    const tgt=targets[wi],f=fields.get(tgt),isFirstSeg=turnPath===null;
    const okFirst=h=>!(k===1&&isFirstSeg&&taken1.has(h))&&!(k===1&&isFirstSeg&&unitAt(h)&&unitAt(h)!==u&&unitAt(h).side===u.side&&!(unitAt(h).order?.path));
    if(straight){
     const ss=straightSeg(u,md,turnAt,turnFace,tgt,blk,isFirstSeg?spec.budget:rem,isFirstSeg);
     if(ss.path.length>1){
      if(ss.reached&&okFirst(tgt)){
       if(isFirstSeg)turnPath=ss.path;else{turnPath=mergePaths(turnPath,ss.path,spec.budget);merged=true}
       rem-=ss.cost;turnAt=tgt;turnFace=ss.face;
       if(wi<targets.length-1)turnVia.push(tgt);wi++;continue;
      }
      if(!isFirstSeg)break;
      const part=ss.reached?ss.path.slice(0,-1):ss.path; // 目标格被占用/不可达时停在前一格
      if(part.length>1){turnPath=part;turnAt=part.at(-1).at;turnFace=part.at(-1).face}
      break;
     }
     if(ss.reason!=='rule')break; // 首步被挡: 本段无进展, 不绕行
     // 首步违反档位规则(如快速档要求直线向前但目标在侧后方): 回落下方普通寻路
    }
    const p=reach(u,md,blk,turnAt,turnFace,isFirstSeg?null:rem);
    const tgtEnd=p.ends.get(tgt);
    if(tgtEnd&&tgt!==turnAt&&okFirst(tgt)){
     const seg=pathOf(p,tgtEnd,spec.budget);
     if(isFirstSeg)turnPath=seg;else{turnPath=mergePaths(turnPath,seg,spec.budget);merged=true}
     rem-=tgtEnd.cost;turnAt=tgt;turnFace=tgtEnd.key&7;
     if(wi<targets.length-1)turnVia.push(tgt);wi++;continue;
    }
    if(!isFirstSeg)break;
    const startScore=f[turnAt]*2.5+dist(turnAt,tgt)*3;
    let best=null,bs=k===1?1e9:startScore-.1;
    for(const [h,e] of p.ends){if(h===turnAt||!okFirst(h))continue;const s=f[h]*2.5+dist(h,tgt)*3+e.cost*.02;if(s<bs){bs=s;best=[h,e]}}
    if(!best)break;
    if(k===1&&f[best[0]]>=f[turnAt]&&dist(best[0],tgt)>=dist(turnAt,tgt)-.05)break;
    turnPath=pathOf(p,best[1],spec.budget);turnAt=best[0];turnFace=best[1].key&7;break;
  }
  if(!turnPath)break;
  if(turnVia.length&&turnVia.at(-1)===turnAt)turnVia.pop();
  wps.push({turn:k,at:turnAt,face:turnFace,path:turnPath,mode:md,via:turnVia});
  curAt=turnAt;curFace=turnFace;
 }
 return{wps,merged};
}
function orderMove(list,targets,md,opts={}){
 const straight=!!opts.straight; // 途经/Shift下令: 走直线段(不绕道路近路), 框选队形平移同样适用
 const tArr=Array.isArray(targets)?targets:[targets];
 const eligible=list.filter(u=>TANKS[u.type].fast&&canShift(u.prevMode,md));
 const skipped=list.length-eligible.length;
 if(!eligible.length||!tArr.length)return{ok:0,skipped,maxTurns:0,merged:false,formation:false,straight};
 const mset=new Set(eligible),fields=new Map();for(const t of tArr)if(!fields.has(t))fields.set(t,field(t));
 const fFirst=fields.get(tArr[0]),taken=new Set();
 // 集体移动(多车+单击目标): 以队伍形心为锚点做平移, 每辆车终点=自身位置+平移量, 保持相对队形(不再全体汇聚到同一点)
 const formation=eligible.length>1&&tArr.length===1;
 const unitTargets=new Map();
 if(formation){
  const ac=Math.round(eligible.reduce((s,u)=>s+col(u.at),0)/eligible.length),ar=Math.round(eligible.reduce((s,u)=>s+row(u.at),0)/eligible.length);
  const dc=col(tArr[0])-ac,dr=row(tArr[0])-ar;
  for(const u of eligible){
   const ti=idx(Math.max(0,Math.min(COLS-1,col(u.at)+dc)),Math.max(0,Math.min(ROWS-1,row(u.at)+dr)));
   unitTargets.set(u,[ti]);if(!fields.has(ti))fields.set(ti,field(ti));
  }
 }
 for(const u of eligible){u.order=null;u.planned=false}
 for(const u of units)if(u.order?.path&&u.side===eligible[0]?.side)taken.add(u.order.path.at(-1).at);
 eligible.sort((a,b)=>formation?fields.get(unitTargets.get(a)[0])[a.at]-fields.get(unitTargets.get(b)[0])[b.at]:fFirst[a.at]-fFirst[b.at]);
 let maxTurns=0,anyMerged=false;
 for(const u of eligible){
  const myT=unitTargets.get(u)||tArr;
  const{wps,merged}=planViaWaypoints(u,myT,md,fields,blockedFor(u,mset),taken,straight);
  if(!wps.length){u.order=null;u.goals=[];u.goalStraight=false;taken.add(u.at);continue}
  taken.add(wps[0].at);u.order={mode:md,path:wps[0].path,plan:wps,targets:[...myT],straight};
  u.planned=true;u.goals=wps.length>1?[...myT]:[];u.goalMode=md;u.goalStraight=straight&&u.goals.length>0;
  if(wps.length>maxTurns)maxTurns=wps.length;if(merged)anyMerged=true;
 }
 reachCache.key='';predictFriendlyBlocks();
 return{ok:eligible.filter(u=>u.order?.path).length,skipped,maxTurns,merged:anyMerged,formation};
}
function orderTurn(list,target){
 let ok=0,skipped=0;
 for(const u of list){if(!canShift(u.prevMode,'turn')){skipped++;continue}u.goals=[];u.order=u.at===target?{mode:'stop'}:{mode:'turn',face:headTo(u.at,target)};u.planned=true;ok++}
 reachCache.key='';predictFriendlyBlocks();return{ok,skipped};
}

