/* 战场自动存档: 把当前战局写进战役存档的 battle.snap, 重新进入本场时原样恢复。
   存档时机: 点“开始战斗 / 执行移动 / 开始开火”时、移动与开火结算完毕时、离开页面时。
   地图、敌我编成、乘员都能由 battle.seed 和队员名单重建, 这里只存会随战斗变化的部分。
   加载于 campaign-battle.js 之后、boot.js 之前。 */
const SNAP_KEYS=['at','face','hp','cmdr','tp','mode','prevMode','order','planned','goals','goalMode','goalStraight','squad','gather','fired','turretAng','deadTurn','bump','lastSquad','presetEnabled','presetIndex','presetWaitIndex','presetWaitLeft','presetTargetIndex','presetTarget','fleeBest','fleeStall','stall','stallBest'];

/* 给单位编号(开局时调用一次): 敌车按地图顺序, 我方按出战名单顺序 */
function tagUnits(){units.forEach((u,i)=>u.sid='e'+i);roster.forEach((u,i)=>u.sid='m'+i)}

function packUnit(u){
 const o={sid:u.sid};
 for(const k of SNAP_KEYS)if(u[k]!==undefined)o[k]=u[k];
 if(u.alert)o.alert={turn:u.alert.turn,by:u.alert.by.sid};
 return o;
}
function packBattle(){
 const bunkers=[];map.forEach((t,i)=>{if(t==='bunker')bunkers.push(i)});
 return{v:1,size:[COLS,ROWS],foes:allUnits().filter(u=>u.side).length,me:roster.length,
  phase,turn,retreating,retreatTurn,known:[...known],squadSeq,shots:[...battleShots],bunkers,
  units:units.map(packUnit),gone:gone.map(packUnit),
  plan:[...firePlan].map(([a,t])=>[a.sid,t.sid]),
  log:eventLog.slice(-80)};
}
function saveBattle(){
 if(!CAMPAIGN||over||campaignDone||busy||phase==='deploy'||phase==='edit')return;
 const s=Campaign.load();
 // 只写回同一场战斗, 避免旧页面覆盖别处开的新战役
 if(!s||s.page!=='battle'||!s.battle||s.battle.seed!==CAMPAIGN.battle.seed||s.battle.stage!==CAMPAIGN.battle.stage)return;
 s.battle.snap=packBattle();Campaign.save(s);
}
/* 在刚开好的同一场战斗上套用存档; 存档与当前地图/编成对不上时返回 false, 按新开局处理 */
function restoreBattle(p){
 if(!p||p.v!==1||p.size[0]!==COLS||p.size[1]!==ROWS||p.foes!==alive(1).length||p.me!==roster.length)return false;
 const byId=new Map([...units,...roster].map(u=>[u.sid,u]));
 const saved=[...p.units,...p.gone];
 if(!saved.every(o=>byId.has(o.sid)&&o.at>=-1&&o.at<CELLS))return false;
 for(const i of p.bunkers)map[i]='bunker';
 for(const o of saved){
  const u=byId.get(o.sid);
  for(const k of SNAP_KEYS)if(k in o)u[k]=o[k];
  u.alert=o.alert?{turn:o.alert.turn,by:byId.get(o.alert.by)}:undefined;
 }
 units=p.units.map(o=>byId.get(o.sid));gone=p.gone.map(o=>byId.get(o.sid));
 ({phase,turn,retreating,retreatTurn,squadSeq}=p);
 known=[...p.known];battleShots=[...p.shots];eventLog=p.log||[];
 dep.bunkers=0;dep.next=null;dep.log=[];
 firePlan=new Map(p.plan.map(([a,t])=>[byId.get(a),byId.get(t)]));
 busy=false;fireRunning=false;pending=null;shooter=null;sel=new Set();clearCaches();refresh();
 const first=phase==='fire'?alive(0).find(u=>targetsOf(u).length):alive(0)[0];
 if(first){sel=new Set([first]);if(phase==='fire')shooter=first}
 if(phase==='plan'){mode='normal';ensureValidMode();predictFriendlyBlocks()}else mode='stop';
 msg=`已读取自动存档：第 ${turn} 回合${phase==='fire'?'开火规划，检查目标后点“开始开火”。':'移动阶段，检查命令后点“执行移动”。'}`;
 home();ui();
 return true;
}
addEventListener('pagehide',()=>{if(!busy)saveBattle()});
