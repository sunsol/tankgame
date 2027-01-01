/* 本文件由原 game.html 按编号分区机械拆出，加载顺序见 battle.html；共享全局作用域，勿单独改名变量。 */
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
 const from=Array.isArray(target)?target:[target],d=new Int32Array(CELLS).fill(99999),b=[[...from]];for(const t of from)d[t]=0;
 for(let c=0;c<b.length;c++)for(const a of b[c]||[]){if(d[a]!==c)continue;
  for(let dir=0;dir<8;dir++){const n=NB[a][dir];if(n<0||TER[map[n]].c>=99||cornerBlocked(a,dir))continue;
   const w=TER[map[a]].c>=99?4:stepCost(map[a],dir&1);if(c+w<d[n]){d[n]=c+w;(b[c+w]||(b[c+w]=[])).push(n)}}}
 return d;
}
/* 玩家点队友所在格当目的地时, 本次规划临时放行这一格(假定队友随后移开) */
let passAt=null;
function blockedFor(u,movers){
 const s=new Set();
 for(const o of units){if(o===u)continue;
  if(o.at===passAt&&o.side===u.side&&o.hp>0)continue;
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
/* 单回合规划: 以 md 档从 (curAt,curFace) 朝第 wi 个目标走一回合; 走不动返回 null */
function planTurn(u,md,k,curAt,curFace,wi,targets,fields,blk,taken1,straight){
 const spec=moveSpec(u.type,md);if(!spec)return null;
  let rem=spec.budget,merged=false,turnPath=null,turnVia=[],turnAt=curAt,turnFace=curFace;
  while(wi<targets.length&&rem>0){
    const tgt=targets[wi],f=fields.get(tgt),isFirstSeg=turnPath===null;
    const okFirst=h=>!(k===1&&isFirstSeg&&taken1.has(h))&&!(k===1&&isFirstSeg&&h!==passAt&&unitAt(h)&&unitAt(h)!==u&&unitAt(h).side===u.side&&!(unitAt(h).order?.path));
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
 if(!turnPath)return null;
 if(turnVia.length&&turnVia.at(-1)===turnAt)turnVia.pop();
 return{wp:{turn:k,at:turnAt,face:turnFace,path:turnPath,mode:md,via:turnVia},wi,merged};
}
/* 固定档位的多回合路线(多车“集中”按档位逐一试算时使用) */
function planViaWaypoints(u,targets,md,fields,blk1,taken1,straight=false){
 if(!moveSpec(u.type,md)||!targets.length)return{wps:[],merged:false};
 const blkRest=staticBlockedFor(u),wps=[];
 let curAt=u.at,curFace=u.face,wi=0,merged=false;
 for(let k=1;k<=12&&wi<targets.length;k++){
  const r=planTurn(u,md,k,curAt,curFace,wi,targets,fields,k===1?blk1:blkRest,taken1,straight);
  if(!r)break;
  wps.push(r.wp);wi=r.wi;merged=merged||r.merged;curAt=r.wp.at;curFace=r.wp.face;
 }
 return{wps,merged};
}
/* 单车限速路线: 每回合在不超过 cap 的档位里选, 回合数尽量少, 回合数相同时尽量用低速(束搜索, 非穷举) */
function planCapped(u,targets,cap,fields,blk1,taken1,straight=false){
 if(!targets.length)return{wps:[],merged:false};
 const modes=speedsUpTo(cap),blkRest=staticBlockedFor(u),tier=md=>modes.indexOf(md);
 const left=s=>{if(s.wi>=targets.length)return 0;let d=fields.get(targets[s.wi])[s.at];for(let i=s.wi+1;i<targets.length;i++)d+=fields.get(targets[i])[targets[i-1]];return d};
 const slower=(a,b)=>(a.prev==='fast')-(b.prev==='fast')||a.cost-b.cost||a.first-b.first; // 末回合尽量不停在快速
 const closer=(a,b)=>b.wi-a.wi||left(a)-left(b)||slower(a,b);
 let states=[{at:u.at,face:u.face,prev:u.prevMode,wi:0,wps:[],merged:false,cost:0,first:0}],best=null;
 for(let k=1;k<=12&&states.length;k++){
  const next=new Map();
  for(const s of states)for(const md of modes){
   if(!canShift(s.prev,md))continue;
   const r=planTurn(u,md,k,s.at,s.face,s.wi,targets,fields,k===1?blk1:blkRest,taken1,straight);if(!r)continue;
   const c={at:r.wp.at,face:r.wp.face,prev:md,wi:r.wi,wps:[...s.wps,r.wp],merged:s.merged||r.merged,cost:s.cost+tier(md),first:k===1?tier(md):s.first};
   const key=`${c.at},${c.face},${md},${c.wi}`,o=next.get(key);
   if(!o||slower(c,o)<0)next.set(key,c);
  }
  const all=[...next.values()],done=all.filter(c=>c.wi>=targets.length);
  if(done.length){best=done.sort(slower)[0];break}
  states=all.sort(closer).slice(0,8);
  // 走不到终点时: 取离目标最近的方案, 同样近取回合少的
  if(states.length&&(!best||states[0].wi>best.wi||(states[0].wi===best.wi&&left(states[0])<left(best))))best=states[0];
 }
 return best?{wps:best.wps,merged:best.merged}:{wps:[],merged:false};
}
/**
 * ---------- 编队移动: 全队执行同一串步伐(刚体平移), 任一时刻相对位置不变, 队内不会互撞 ----------
 * 每一步必须对全队都合法; 步耗取全队最大值, 预算取全队最小值(就慢不就快)。
 */
const offsetCell=(at,dx,dy)=>{const c=col(at)+dx,r=row(at)+dy;return c>=0&&r>=0&&c<COLS&&r<ROWS?idx(c,r):-1};
function stepAllowed(md,spec,a,b,d,h,start,face){
 if(isRoad(map[a])&&isRoad(map[b]))return turnDiff(d,md==='rev'?(h+4)&7:h)<=3;
 if(md==='rev')return spec.kind==='line'?d===((h+4)&7):turnDiff(d,(h+4)&7)<=1;
 return turnDiff(d,h)<=MODES[md].turn&&inSectorAngle(start,face,b,spec.halfDeg);
}
/* 一回合内全队可达的位移。pos=[{u,at,face}], 返回 Map(位移key -> {dx,dy,cost,steps}) */
function squadReach(pos,md,blocked){
 const specs=pos.map(p=>moveSpec(p.u.type,md)),budget=Math.min(...specs.map(s=>s.budget));
 const root={dx:0,dy:0,h:8,cost:0,steps:[]},best=new Map([['0,0,8',0]]),ends=new Map([['0,0',root]]),buckets=[[root]];
 for(let c=0;c<=budget;c++)for(const s of buckets[c]||[]){
  if(best.get(s.dx+','+s.dy+','+s.h)!==c)continue;
  for(let d=0;d<8;d++){
   let sc=0,ok=true;
   for(let i=0;i<pos.length&&ok;i++){
    const p=pos[i],a=offsetCell(p.at,s.dx,s.dy),b=NB[a][d];
    ok=b>=0&&TER[map[b]].c<99&&!blocked.has(b)&&!cornerBlocked(a,d)&&stepAllowed(md,specs[i],a,b,d,s.h===8?p.face:s.h,p.at,p.face);
    if(ok)sc=Math.max(sc,stepCost(map[b],d&1));
   }
   if(!ok)continue;
   let n=c+sc;if(n>budget){if(c>0)continue;n=budget}
   const h=md==='rev'?(d+4)&7:d,dx=s.dx+DIRS[d][0],dy=s.dy+DIRS[d][1],k=dx+','+dy+','+h;
   if(n>=(best.get(k)??1e9))continue;
   const ns={dx,dy,h,cost:n,steps:[...s.steps,{dx,dy,h,cost:n}]};
   best.set(k,n);(buckets[n]||(buckets[n]=[])).push(ns);
   const e=ends.get(dx+','+dy);if(!e||n<e.cost)ends.set(dx+','+dy,ns);
  }
 }
 return{ends,budget};
}
/* shifts: 相对队伍当前位置的途经位移 [[dx,dy],...] */
function planSquad(list,shifts,md){
 const inSquad=new Set(list),blocked=new Set(),taken=new Set();
 for(const o of units){
  if(inSquad.has(o))continue;
  if(o.hp<=0||(o.side!==list[0].side&&teamSees(list[0].side,o.at))||(o.side===list[0].side&&!o.order?.path))blocked.add(o.at);
  else if(o.side===list[0].side)taken.add(o.order.path.at(-1).at);
 }
 let pos=list.map(u=>({u,at:u.at,face:u.face}));
 const rest=shifts.map(s=>[...s]),plans=list.map(()=>[]),fields=new Map();
 const fieldOf=t=>{if(!fields.has(t))fields.set(t,field(t));return fields.get(t)};
 const clampCell=(at,[dx,dy])=>idx(Math.max(0,Math.min(COLS-1,col(at)+dx)),Math.max(0,Math.min(ROWS-1,row(at)+dy)));
 for(let k=1;k<=12&&rest.length;k++){
  const{ends,budget}=squadReach(pos,md,k===1?blocked:new Set(units.filter(o=>!o.hp).map(o=>o.at)));
  const[gx,gy]=rest[0],goals=pos.map(p=>clampCell(p.at,rest[0]));
  const score=e=>pos.reduce((s,p,i)=>s+fieldOf(goals[i])[offsetCell(p.at,e.dx,e.dy)]*2.5,0)/pos.length+Math.hypot(gx-e.dx,gy-e.dy)*3+e.cost*.02;
  const free=e=>k>1||pos.every(p=>!taken.has(offsetCell(p.at,e.dx,e.dy)));
  let end=ends.get(gx+','+gy);
  if(!end||!free(end)){
   const start=ends.get('0,0');let bs=score(start)-.1;end=null;
   for(const e of ends.values()){if(e===start||!free(e))continue;const s=score(e);if(s<bs){bs=s;end=e}}
  }
  if(!end||!end.steps.length)break;
  const total=Math.max(budget,end.cost,1);
  pos=pos.map((p,i)=>{
   const path=[{at:p.at,face:p.face,cost:0,t:0},...end.steps.map(s=>({at:offsetCell(p.at,s.dx,s.dy),face:s.h,cost:s.cost,t:s.cost/total}))];
   plans[i].push({turn:k,at:path.at(-1).at,face:end.h,path,mode:md,via:[]});
   return{u:p.u,at:path.at(-1).at,face:end.h};
  });
  for(const g of rest){g[0]-=end.dx;g[1]-=end.dy}
  while(rest.length&&!rest[0][0]&&!rest[0][1])rest.shift();
 }
 const left=rest.at(-1);
 return{plans,reached:!rest.length,capped:!!left&&plans[0].length>=12,left:left?Math.round(Math.hypot(...left)):0};
}
let squadSeq=0;
const squadWarn=r=>r.reached?'':`<br><span style="color:#ffd45c">⚠ ${r.capped?`目标太远：按当前阵型 12 回合后仍距目标约 ${r.left} 格，无法确认能否保持阵型到达。`:`无法保持阵型到达目标点：按当前阵型走 ${r.maxTurns} 回合后会停在距目标约 ${r.left} 格处。`}</span>`;
function orderSquad(list,shifts){
 const fail=reason=>({ok:0,skipped:0,squad:true,reason});
 const modes=['normal','slow'].filter(md=>list.every(u=>canShift(u.prevMode,md)));
 const bad=list.filter(u=>!canShift(u.prevMode,'normal')&&!canShift(u.prevMode,'slow'));
 if(!modes.length)return fail(`${bad.map(u=>u.name).join('、')} 本回合只能停止，整队未下令（可把它移出框选）。`);
 const backup=list.map(u=>[u.order,u.planned]);
 for(const u of list){u.order=null;u.planned=false}
 let md=modes[0],res=planSquad(list,shifts,md);
 if(modes[1]&&!res.reached){ // 常速到不了时看慢速(扇形更宽)能否做得更好
  const alt=planSquad(list,shifts,modes[1]);
  if(alt.plans[0].length&&(!res.plans[0].length||alt.reached||alt.left<res.left)){md=modes[1];res=alt}
 }
 const{plans,reached,capped,left}=res;
 if(!plans[0].length){
  list.forEach((u,i)=>[u.order,u.planned]=backup[i]);
  return fail('⚠ 无法保持阵型到达目标点：整队朝该方向一步也走不了（地形阻挡，或车头朝向相差过大，可先整队“转向”）。');
 }
 const id=++squadSeq;
 list.forEach((u,i)=>{
  u.order={mode:md,path:plans[i][0].path,plan:plans[i],targets:[],straight:false};
  u.planned=true;u.goals=[];u.goalStraight=false;
  u.gather=null;u.squad={id,shifts:shifts.map(s=>[...s]),from:u.at};
 });
 reachCache.key='';predictFriendlyBlocks();
 return{ok:list.length,skipped:0,squad:true,mode:md,maxTurns:plans[0].length,reached,capped,left};
}
/* ---------- 集中: 只需分散到目标点周围 5×5 内(位置不够扩到 7×7), 进入区域即算到达 ---------- */
const inArea=(h,t,r)=>Math.abs(col(h)-col(t))<=r&&Math.abs(row(h)-row(t))<=r;
/* 返回区域半径和各车的参考落点(尽量彼此分开; 近的车去远侧, 免得堵住后车) */
function gatherArea(list,target){
 const f=field(target),mine=new Set(list);
 const free=h=>TER[map[h]].c<99&&f[h]<99999&&!units.some(o=>o.at===h&&!mine.has(o)&&(!o.side||!o.hp||vis.has(o.at)));
 const cellsOf=r=>{const out=[];for(let h=0;h<CELLS;h++)if(inArea(h,target,r)&&free(h))out.push(h);return out};
 let r=2,cells=cellsOf(r);if(cells.length<list.length){r=3;cells=cellsOf(r)}
 const slots=[];
 while(slots.length<list.length&&cells.length){
  let best=0,bs=-1e9;
  cells.forEach((h,i)=>{const s=slots.length?Math.min(...slots.map(x=>dist(x,h)))*10-dist(h,target):-dist(h,target);if(s>bs){bs=s;best=i}});
  slots.push(cells.splice(best,1)[0]);
 }
 const goals=new Map(),rest=[...slots];
 for(const u of [...list].sort((a,b)=>f[a.at]-f[b.at])){
  if(!rest.length){goals.set(u,target);continue}
  let k=0;for(let i=1;i<rest.length;i++)if(dist(u.at,rest[i])>dist(u.at,rest[k]))k=i;
  goals.set(u,rest.splice(k,1)[0]);
 }
 return{r,goals};
}
/* vias: Map(u -> 途经点[]); max: 玩家设定的最高速度。各车为避免互堵可自动降档 */
const SPEED_LADDER=['slow','normal']; // 多车移动不用快速(不能转弯, 仅限单车手动)
function orderGather(list,vias,target,max='normal'){
 const ladder=SPEED_LADDER.slice(0,SPEED_LADDER.indexOf(max)+1);
 const modesOf=u=>ladder.filter(md=>canShift(u.prevMode,md));
 const able=list.filter(u=>modesOf(u).length),skipped=list.length-able.length;
 const idle=new Map(able.map(u=>[u,u.gather?.idle||0]));
 for(const u of able){u.order=null;u.planned=false;u.squad=null;u.gather=null;u.goals=[]}
 const{r,goals:slots}=gatherArea(able,target),via=u=>vias.get(u)||[];
 const inZone=(u,h)=>!via(u).length&&inArea(h,target,r);
 /* 已在区域内的车不用再动(快速车除外: 按衔接规则仍须行进) */
 const done=able.filter(u=>inZone(u,u.at)&&u.prevMode!=='fast'),eligible=able.filter(u=>!done.includes(u));
 const routes=new Map(eligible.map(u=>[u,[...via(u),slots.get(u)]])),mset=new Set(eligible),fields=new Map();
 if(!eligible.length){reachCache.key='';predictFriendlyBlocks();return{ok:0,skipped,gather:true,stuck:[],maxTurns:0,speeds:'',size:r*2+1,arrived:done.length}}
 for(const u of eligible){for(const t of routes.get(u))if(!fields.has(t))fields.set(t,field(t))}
 const goalOf=u=>routes.get(u).at(-1),left=u=>fields.get(goalOf(u))[u.at];
 const score=(u,h,md)=>inZone(u,h)?(md==='fast'?.5:0):fields.get(goalOf(u))[h]+1;
 const remain=(u,o)=>score(u,o.path.at(-1).at,o.mode);
 const othersEnds=u=>new Set(units.filter(o=>o!==u&&o.side===u.side&&o.order?.path).map(o=>o.order.path.at(-1).at));
 const planAt=(u,md,avoid)=>{
  const blk=blockedFor(u,mset);if(avoid)for(const h of avoid)blk.add(h);
  const{wps}=planViaWaypoints(u,routes.get(u),md,fields,blk,othersEnds(u),false);
  return wps.length?{mode:md,path:wps[0].path,plan:wps,targets:[...routes.get(u)],straight:false}:null;
 };
 eligible.sort((a,b)=>left(a)-left(b));
 const stuck=[],id=++squadSeq;
 for(const u of eligible){
  let best=null;
  for(const md of modesOf(u)){const o=planAt(u,md);if(o&&(!best||remain(u,o)<remain(u,best)))best=o} // 走得一样远时取低速
  if(!best){stuck.push(u);continue}
  u.order=best;u.planned=true;
 }
 const hits=()=>{predictFriendlyBlocks();return blockWarnings.filter(w=>mset.has(w.u)&&w.u.order?.path)};
 const truncate=(u,at)=>{
  const o=u.order,path=o.path.slice(0,o.path.findIndex(s=>s.at===at)+1);
  if(path.length<2){u.order=null;u.planned=false;return}
  const total=Math.max(moveSpec(u.type,o.mode).budget,path.at(-1).cost,1);for(const s of path)s.t=s.cost/total;
  o.path=path;o.plan=[{turn:1,at,face:path.at(-1).face,path,mode:o.mode,via:[]}];
 };
 let hit=hits();
 for(let n=0;n<eligible.length*3&&hit.length;n++){
  const{u,at}=hit[0],cur=u.order;let best=null;
  for(const md of modesOf(u))for(const avoid of[null,othersEnds(u)]){ // 换档或绕开队友终点
   const o=planAt(u,md,avoid);if(!o)continue;
   u.order=o;const h=hits();
   if(h.length<hit.length&&!h.some(w=>w.u===u)&&(!best||remain(u,o)<remain(u,best)))best=o;
  }
  u.order=cur;
  // 换路线不如停在队友身后走得远时, 仍选停在身后
  const behind=score(u,at,cur.mode);
  if(best&&remain(u,best)<=behind)u.order=best;else truncate(u,at);
  hit=hits();
 }
 while(hit.length){for(const{u,at}of hit)if(u.order?.path)truncate(u,at);hit=hits()} // 兜底: 路径只缩短, 必然收敛
 coastFastUnits(eligible.filter(u=>u.prevMode==='fast'&&!u.order));predictFriendlyBlocks();
 const count={};let turned=0,outer=0;
 /* 本回合走不动的车保留集中任务: 车头不对就先原地转向; 连续 4 回合仍无进展才放弃 */
 for(const u of eligible){
  if(u.order?.path)continue;
  const wait=idle.get(u)+1,goal=goalOf(u),face=headTo(u.at,goal);
  // 5×5 入口被队友占住而进不去: 视为位置不够, 停在 7×7 内即算到达
  if(wait>=2&&!via(u).length&&inArea(u.at,target,3)){outer++;continue}
  if(wait>4){if(!stuck.includes(u))stuck.push(u);continue}
  u.gather={id,max,target,idle:wait};u.goals=[...routes.get(u)];u.goalMode=max;
  if(face!==u.face&&canShift(u.prevMode,'turn')){u.order={mode:'turn',face};u.planned=true;turned++}
 }
 predictFriendlyBlocks();
 for(const u of eligible){
  if(!u.order?.path)continue;
  const rest=[...routes.get(u)];
  for(const s of u.order?.path||[{at:u.at}])if(rest.length>1&&s.at===rest[0])rest.shift();
  u.goals=rest;u.goalMode=max;u.goalStraight=false;
  u.gather={id,max,target}; // 下回合确认已进入区域后才结束
  count[u.order.mode]=(count[u.order.mode]||0)+1;
 }
 reachCache.key='';
 const speeds=Object.entries(count).map(([k,v])=>`${MODES[k].n}${v}辆`).join('、');
 return{ok:eligible.filter(u=>u.order?.path).length,skipped,turned,outer,gather:true,stuck:stuck.filter(u=>!u.gather),speeds,size:r*2+1,arrived:done.length,maxTurns:Math.max(0,...eligible.map(u=>u.order?.plan?.length||0))};
}
/* 快速车本回合没有命令时: 按“慢速”尽量直行。返回 false 表示无路可走(视为碰撞) */
function coast(u,taken=new Set()){
 const blocked=new Set(units.filter(o=>o!==u&&(!o.hp||(o.side!==u.side&&teamSees(u.side,o.at)))).map(o=>o.at));
 const p=reach(u,'slow',blocked),[fx0,fy0]=DIRS[u.face],n=Math.hypot(fx0,fy0);
 let best=null,bs=-1e9;
 for(const[h,e]of p.ends){
  if(h===u.at)continue;
  const dx=col(h)-col(u.at),dy=row(h)-row(u.at),ahead=(dx*fx0+dy*fy0)/n,side=Math.abs(dx*fy0-dy*fx0)/n;
  const s=ahead-2*side-(taken.has(h)||unitAt(h)?100:0);
  if(s>bs){bs=s;best=[h,e]}
 }
 u.squad=null;u.gather=null;u.goals=[];u.planned=true;
 if(!best){u.order={mode:'slow'};return false}
 const path=pathOf(p,best[1]);
 u.order={mode:'slow',path,plan:[{turn:1,at:best[0],face:best[1].key&7,path,mode:'slow',via:[]}],targets:[best[0]]};
 taken.add(best[0]);return true;
}
function coastFastUnits(list){
 const taken=new Set(units.filter(u=>u.order?.path).map(u=>u.order.path.at(-1).at)),stuck=[];
 for(const u of list)if(u.hp&&u.prevMode==='fast'&&!(u.order?.path?.length>1)&&!coast(u,taken))stuck.push(u);
 return stuck;
}
function orderMove(list,targets,md,opts={}){
 if(list.length>1){
  const t=Array.isArray(targets)?targets.at(-1):targets;
  if((opts.style||groupStyle)==='gather'){
   const q=list[0].gather,same=opts.append&&q&&list.every(u=>u.gather?.id===q.id);
   const vias=new Map(same?list.map(u=>[u,[...u.goals.slice(0,-1),q.target]]):[]);
   return orderGather(list,vias,t,SPEED_LADDER.includes(md)?md:'normal');
  }
  const ac=Math.round(list.reduce((s,u)=>s+col(u.at),0)/list.length),ar=Math.round(list.reduce((s,u)=>s+row(u.at),0)/list.length);
  const shift=[col(t)-ac,row(t)-ar];
  const q=list[0].squad,same=opts.append&&q&&list.every(u=>u.order&&u.squad?.id===q.id);
  return orderSquad(list,same?[...q.shifts,shift]:[shift]);
 }
 for(const u of list){u.squad=null;u.gather=null}
 const straight=!!opts.straight; // 途经/Shift下令: 走直线段(不绕道路近路), 框选队形平移同样适用
 const tArr=Array.isArray(targets)?targets:[targets];
 const eligible=list.filter(u=>TANKS[u.type].fast&&canUse(u.prevMode,md)); // md 是最高速度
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
  const{wps,merged}=planCapped(u,myT,md,fields,blockedFor(u,mset),taken,straight);
  if(!wps.length){u.order=null;u.goals=[];u.goalStraight=false;taken.add(u.at);continue}
  taken.add(wps[0].at);u.order={mode:wps[0].mode,path:wps[0].path,plan:wps,targets:[...myT],straight};
  u.planned=true;u.goals=wps.length>1?[...myT]:[];u.goalMode=md;u.goalStraight=straight&&u.goals.length>0;
  if(wps.length>maxTurns)maxTurns=wps.length;if(merged)anyMerged=true;
 }
 reachCache.key='';predictFriendlyBlocks();
 return{ok:eligible.filter(u=>u.order?.path).length,skipped,maxTurns,merged:anyMerged,formation};
}
function orderTurn(list,target){
 let ok=0,skipped=0;
 for(const u of list){if(!canShift(u.prevMode,'turn')){skipped++;continue}u.goals=[];u.squad=null;u.gather=null;u.order=u.at===target?{mode:'stop'}:{mode:'turn',face:headTo(u.at,target)};u.planned=true;ok++}
 reachCache.key='';predictFriendlyBlocks();return{ok,skipped};
}

