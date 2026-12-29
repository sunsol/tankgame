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
/* 防守关: 我方布阵区在总部周围, 敌军从地图边缘随机一条道路进入 */
function defenseSetup(def, count, rnd){
 const{w,h}=def,hq=def.hq,near=bfsCells(def,hq);
 const zone=near.slice(0,90).map(x=>x[0]);
 const edge=i=>i%w===0||i%w===w-1||i<w||i>=w*(h-1);
 const road=i=>'rb'.includes(def.cells[i]);
 let entries=near.filter(([i,d])=>d>=20&&edge(i)&&road(i));
 if(!entries.length)entries=near.filter(([i])=>edge(i)&&road(i));
 if(!entries.length)entries=near.filter(([i,d])=>edge(i)&&d>=20);
 const entry=entries[Math.floor(rnd()*entries.length)][0];
 const spots=[],from=bfsCells(def,entry).filter(([i])=>i!==hq&&!zone.includes(i));
 from.sort((a,b)=>(a[1]+(road(a[0])?0:3))-(b[1]+(road(b[0])?0:3)));
 for(const[i]of from){if(spots.length>=count)break;spots.push(i)}
 const head=(a,b)=>((Math.round(Math.atan2(((b/w)|0)-((a/w)|0),b%w-a%w)/(Math.PI/4))%8)+8)%8;
 return{zone,enemies:spots.map(at=>({at,face:head(at,hq),orders:[]}))};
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
 start(st.title,def);
 roster.forEach((u,i)=>{const p=crew[i];Object.assign(u,{crewId:p.id,name:p.name,skill:p.hr,ag:p.ag,st:p.es,person:{...p}})});
 /* 敌方乘员: hr/ag 按战役表 ±5 浮动(实际参与命中与开火顺序), es/td 随机(td 随关卡递增) */
 const ri=(a,b)=>a+Math.floor(rnd()*(b-a+1)),clamp100=v=>Math.max(1,Math.min(100,v));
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
}

/* 战斗结束 -> 写入存档并转到结算页 */
function campaignFinish(){
 if(campaignDone)return;campaignDone=true;
 const foes=units.filter(u=>u.side===1),mine=units.filter(u=>u.side===0);
 Campaign.settle({
  win:over==='win',retreat:over==='retreat',hq:units.some(u=>!u.side&&u.hp&&u.at===hqIdx),
  enemyNames:foes.map(u=>u.type),destroyed:foes.map((u,i)=>u.hp?-1:i).filter(i=>i>=0),
  crew:mine.map(u=>({id:u.crewId,kills:u.tp||0,fate:u.hp?'':u.cmdr}))
 });
 setTimeout(()=>Campaign.advanceToReport(),2200);
}
Campaign.advanceToReport=()=>{location.href=Campaign.url('battle-end')};

function retreat(){
 if(!CAMPAIGN||over||busy||phase==='deploy')return;
 if(!confirm('确定撤退？进攻撤退按失败结算。'))return;
 over='retreat';msg='全军撤退，本场进攻失败。';ui();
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
 $('newgame').onclick=()=>{if(Campaign.load()&&!Campaign.load().over&&!confirm('放弃当前战役进度，重新开始？'))return;Campaign.newGame();location.href=Campaign.url('cutscene')};
}
$('retreat').onclick=retreat;
