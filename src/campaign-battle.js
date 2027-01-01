/* 战役模式的单场战斗: 组装地图与双方单位、撤退、结束后回写存档。加载于 boot.js 之前。 */
const CAMPAIGN = new URLSearchParams(location.search).has('c') ? Campaign.enter('battle') : null;
let campaignDone = false;

function seeded(seed){return()=>{seed=(seed+0x6D2B79F5)|0;let t=Math.imul(seed^(seed>>>15),1|seed);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}

/* 从 from 出发沿可通行格做 BFS, 返回按步数排序的 [格, 步数] */
function bfsCells(def, from){
 const{w,h}=def,pass=i=>TER[DECODE[def.cells[i]]].c<99,out=[[from,0]],seen=new Set([from]);
 for(let q=0;q<out.length;q++){
  const[i,d]=out[q],c=i%w,r=(i/w)|0;
  for(const[dx,dy]of DIRS){const a=c+dx,b=r+dy,j=b*w+a;if(a<0||b<0||a>=w||b>=h||seen.has(j)||!pass(j))continue;seen.add(j);out.push([j,d+1])}
 }
 return out;
}
/* 防守关: 从多个边缘道路入口分路进攻, 避免全军挤在同一条通道。 */
function defenseSetup(def, count, rnd){
 const{w,h}=def,hq=def.hq,near=bfsCells(def,hq),zone=near.slice(0,90).map(x=>x[0]);
 const edge=i=>i%w===0||i%w===w-1||i<w||i>=w*(h-1),road=i=>'rb'.includes(def.cells[i]);
 let entries=near.filter(([i,d])=>d>=20&&edge(i)&&road(i));
 if(!entries.length)entries=near.filter(([i])=>edge(i)&&road(i));
 if(!entries.length)entries=near.filter(([i,d])=>edge(i)&&d>=20);
 if(!entries.length)entries=near.filter(([i])=>edge(i));
 // 优先选择相距较远、尽可能位于不同边缘的入口; 地图只有一条可用通道时自然退化为单路进攻。
 const sideOf=i=>{const x=i%w,y=(i/w)|0,ds=[['W',x],['E',w-1-x],['N',y],['S',h-1-y]];ds.sort((a,b)=>a[1]-b[1]);return ds[0][0]};
 const laneCount=Math.min(entries.length,count>=10?3:count>=6?2:1),chosen=[];
 if(entries.length){
  const first=entries.reduce((a,b)=>a[1]<=b[1]?a:b);chosen.push(first);
  while(chosen.length<laneCount){
   let best=null,bestScore=-1e9;
   for(const e of entries){if(chosen.some(x=>x[0]===e[0]))continue;
    const x=e[0]%w,y=(e[0]/w)|0,spread=Math.min(...chosen.map(z=>Math.hypot(x-z[0]%w,y-((z[0]/w)|0))));
    const freshSide=chosen.some(z=>sideOf(z[0])===sideOf(e[0]))?0:1;
    const score=spread+freshSide*18+Math.min(20,e[1]*.12)+(rnd()-.5)*.25;
    if(score>bestScore){best=e;bestScore=score}
   }
   if(!best)break;chosen.push(best);
  }
 }
 const lanes=chosen.map(x=>x[0]),quotas=lanes.map((_,i)=>Math.floor(count/lanes.length)+(i<count%lanes.length?1:0));
 const used=new Set(),enemies=[],zoneSet=new Set(zone);
 const head=(a,b)=>((Math.round(Math.atan2(((b/w)|0)-((a/w)|0),b%w-a%w)/(Math.PI/4))%8)+8)%8;
 lanes.forEach((entry,lane)=>{
  const from=bfsCells(def,entry).filter(([i])=>i!==hq&&!zoneSet.has(i));
  from.sort((a,b)=>(a[1]+(road(a[0])?0:3))-(b[1]+(road(b[0])?0:3))||a[1]-b[1]);
  let added=0;
  for(const[i]of from){if(added>=quotas[lane])break;if(used.has(i))continue;
   used.add(i);enemies.push({at:i,face:head(i,hq),orders:[],entry,lane,laneCount:lanes.length});added++;
  }
 });
 // 极端地图的通路可能重叠, 若某一路可用格不足, 从任意尚未占用的可通行格补足。
 if(enemies.length<count){
  const all=near.filter(([i])=>!zoneSet.has(i)&&!used.has(i)&&TER[DECODE[def.cells[i]]].c<99).sort((a,b)=>a[1]-b[1]);
  for(const[i]of all){if(enemies.length>=count)break;used.add(i);const lane=enemies.length%Math.max(1,lanes.length),entry=lanes[lane]??i;enemies.push({at:i,face:head(i,hq),orders:[],entry,lane,laneCount:lanes.length})}
 }
 return{zone,enemies,lanes};
}
/* 每个进攻路线上生成一条到总部的通道距离场, 供 AI 保持各自的进攻方向。 */
function assaultLaneDistance(entry){
 const prev=new Int32Array(CELLS).fill(-1),q=[entry];prev[entry]=entry;let end=-1;
 for(let qi=0;qi<q.length;qi++){
  const a=q[qi];if(a===hqIdx){end=a;break}
  for(let d=0;d<8;d++){const b=NB[a][d];if(b<0||prev[b]>=0||TER[map[b]].c>=99||cornerBlocked(a,d))continue;prev[b]=a;q.push(b)}
 }
 const lane=new Int16Array(CELLS).fill(99);if(end<0)return lane;
 const route=[];for(let a=end;;a=prev[a]){route.push(a);if(a===entry||prev[a]===a)break}route.reverse();
 const spread=[...route];for(const a of route)lane[a]=0;
 // 通道两侧也允许少量机动, 但离开本路过远会受到评分惩罚。
 for(let qi=0;qi<spread.length;qi++){
  const a=spread[qi],nd=lane[a]+1;if(nd>6)continue;
  for(let d=0;d<8;d++){const b=NB[a][d];if(b<0||TER[map[b]].c>=99||cornerBlocked(a,d)||lane[b]<=nd)continue;lane[b]=nd;spread.push(b)}
 }
 return lane;
}
function startCampaignBattle(){
 const s=Campaign.fillRoster(CAMPAIGN),b=s.battle,st=Campaign.stage(b.stage),rnd=seeded(b.seed);
 const variants=CAMPAIGN_MAPS.filter(m=>m.place===st.place);
 const def=JSON.parse(JSON.stringify(variants[Math.floor(rnd()*variants.length)]));
 const types=st[b.faction].slice();
 for(let i=types.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[types[i],types[j]]=[types[j],types[i]]}
 if(st.type==='defense'){const d=defenseSetup(def,types.length,rnd);def.zone=d.zone;def.enemies=d.enemies}
 def.enemies=def.enemies.slice(0,types.length).map((e,i)=>({...e,t:types[i]}));
 const crew=Campaign.deployed(s);
 def.me=crew.map(p=>p.tank);def.name=st.title;
 start(st.title,def);tagUnits();
 roster.forEach((u,i)=>{const p=crew[i];Object.assign(u,{crewId:p.id,name:p.name,skill:p.hr,ag:p.ag,st:p.es,person:{...p}})});
 if(st.type==='attack')for(const u of units.filter(u=>u.side)){u.presetEnabled=!!u.presetOrders.length;u.presetIndex=0;u.presetWaitIndex=-1;u.presetWaitLeft=0;}
 if(st.type==='defense'){
  const foes=units.filter(u=>u.side),laneFields=new Map();
  foes.forEach((u,i)=>{
   const plan=def.enemies[i]||{},lane=Number.isInteger(plan.lane)?plan.lane:0,entry=Number.isInteger(plan.entry)?plan.entry:u.at;
   if(!laneFields.has(lane))laneFields.set(lane,assaultLaneDistance(entry));
   u.assaultLane=lane;u.assaultEntry=entry;u.assaultLaneDistance=laneFields.get(lane);
   u.assaultRole=TANKS[u.type]?.fixed?'support':lane===0?'main':'flank';
  });
 }
 /* 敌方乘员: hr/ag 按战役表 ±5 浮动(实际参与命中与开火顺序), es/td 随机(td 随关卡递增) */
 const ri=(a,b)=>a+Math.floor(rnd()*(b-a+1)),clamp100=v=>Math.max(0,Math.min(100,v)) // 属性范围0-100(规范14.1);
 const[hr,ag]=ENEMY_CREW_STATS[st.id-1],pool=CREW_NAMES.en.slice();
 for(const u of units.filter(u=>u.side)){
  const name=pool.splice(ri(0,pool.length-1),1)[0];
  const p={name,hr:clamp100(hr+ri(-5,5)),ag:clamp100(ag+ri(-5,5)),es:ri(20,80),td:Math.max(0,Math.min(30,Math.round((st.id-1)/18*15)+ri(-2,2)))};
  Object.assign(u,{skill:p.hr,ag:p.ag,st:p.es,person:p});
 }
 $('mission').hidden=$('restart').hidden=$('editor').hidden=true;
 // 只有输了还能转打本地防守关时才给撤退按钮(与 campaign.js 结算规则一致)
 $('retreat').hidden=!(st.type==='attack'&&st.next.some(id=>{const n=Campaign.stage(id);return n.type==='defense'&&n.place===st.place}));
 $('menu').hidden=true;
 $('campaign').hidden=true;
 msg=`<b>第 ${s.battles+1} 战 · ${st.title}</b>（敌军：${b.faction==='uk'?'英军':'美军'}）<br>`+
  (st.type==='attack'?'进攻：消灭敌军或占领总部。':'防守：守住总部，消灭全部来犯之敌。')+' '+deployHint();
 sel=new Set(alive(0).slice(0,1));refresh();home();ui();
 if(b.snap&&restoreBattle(b.snap))return;
 if(Number(b.stage)===1)showGuideOnce('tiger-license','战役中，坦克手晋升到大校后，才有资格驾驶虎式坦克。');
}

/* 战斗结束 -> 写入存档并转到结算页 */
function campaignFinish(){
 if(campaignDone)return;campaignDone=true;
 const foes=allUnits().filter(u=>u.side===1),mine=allUnits().filter(u=>u.side===0);
 Campaign.settle({
  win:over==='win',retreat:over==='retreat',turns:turn,shots:battleShots,hq:units.some(u=>!u.side&&u.hp&&u.at===hqIdx),
  enemyNames:foes.map(u=>u.type),destroyed:foes.map((u,i)=>u.hp?-1:i).filter(i=>i>=0),
  crew:mine.map(u=>({id:u.crewId,type:u.type,kills:u.tp||0,fate:u.hp?'':u.cmdr}))
 });
 setTimeout(()=>Campaign.advanceToReport(),2200);
}
Campaign.advanceToReport=()=>{location.href=Campaign.url('battle-end')};

async function retreat(){
 if(!CAMPAIGN||over||busy||phase==='deploy')return;
 if(!await Campaign.confirm('确定撤退？进攻撤退按失败结算。'))return;
 over='retreat';msg='全军撤退，本场进攻失败。';logEvent(msg);ui();
}

/* 测试用: 随机生成一个战果并结束本场 */
function randomResult(){
 if(over||busy)return;
 const mine=units.filter(u=>!u.side),foes=units.filter(u=>u.side);
 if(!mine.length||!foes.length){msg='当前没有可结算的战斗。';return ui()}
 const attack=!CAMPAIGN||Campaign.stage(CAMPAIGN.battle.stage).type==='attack';
 const ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
 const shuffle=a=>{for(let i=a.length-1;i>0;i--){const j=ri(0,i);[a[i],a[j]]=[a[j],a[i]]}return a};
 const tiers=attack?['perfect','great','mid','win','lose']:['perfect','great','win','lose'];
 const tier=tiers[ri(0,tiers.length-1)],n=foes.length;
 let lost,left,hq=false,retreated=false;
 if(tier==='perfect'){lost=0;left=0}
 else if(tier==='great'){lost=ri(1,2);left=attack?ri(0,2):0;hq=attack}
 else if(tier==='mid'){lost=ri(3,4);left=ri(0,4);hq=true}
 else if(tier==='win'){lost=ri(5,7);left=attack?ri(0,n):0;hq=attack}
 else{retreated=attack&&Math.random()<.4;lost=retreated?ri(1,5):mine.length;left=ri(1,n)}
 lost=Math.min(lost,mine.length);left=Math.min(left,n);
 shuffle(mine.slice()).slice(0,lost).forEach(u=>{u.hp=0;u.cmdr=Math.random()<.5?'阵亡':'负伤'});
 const shooters=mine.filter(u=>u.hp),pool=shooters.length?shooters:mine;
 shuffle(foes.slice()).slice(0,n-left).forEach(u=>{u.hp=0;const k=pool[ri(0,pool.length-1)];k.tp=(k.tp||0)+1});
 if(hq&&hqIdx>=0){const u=mine.find(u=>u.hp),o=unitAt(hqIdx);if(u){if(o&&o!==u)o.at=u.at;u.at=hqIdx}}
 over=tier!=='lose'?'win':retreated?'retreat':'lose';
 phase='plan';firePlan=new Map();refresh();
 msg=`随机战果：${{perfect:'完胜',great:'大胜',mid:'中胜',win:'胜利',lose:retreated?'撤退':'失败'}[tier]}（损失 ${lost}，敌军剩余 ${left}）。`;ui();
}
$('randres').onclick=randomResult;

if(CAMPAIGN===null){ // 自由对战页: 提供战役入口
 const s=Campaign.load();
 $('campaign').hidden=false;
 $('cont').hidden=!s||!!s.over;
 $('cont').onclick=()=>{location.href=Campaign.url(Campaign.load().page)};
 $('newgame').onclick=async()=>{if(Campaign.load()&&!Campaign.load().over&&!await Campaign.confirm('放弃当前战役进度，重新开始？'))return;Campaign.newGame();location.href=Campaign.url('cutscene')};
}
$('retreat').onclick=retreat;
