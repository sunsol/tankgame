/* 本文件由原 game.html 按编号分区机械拆出，加载顺序见 battle.html；共享全局作用域，勿单独改名变量。 */
/**
 * ================ 4. 地图生成、JSON 读写与开局 ================
 */
/* 加载 JSON 地图文件（支持单张地图对象或 maps.json 数组格式） */
async function loadMapFiles(files,target){
 const list=[...files].filter(f=>f&&f.size>0);if(!list.length)return;
 const all=loadMaps();let last=null,loadedCount=0,errs=[],lastDef=null;
 for(const f of list){
  try{
   const data=JSON.parse(await f.text());
   const arr=Array.isArray(data)?data:[data];
   let cnt=0;
   for(const item of arr){
    const d=checkDef(item);if(!d)continue;
    if(target==='edit'){EDITOR.openDef(d);last=d.name;lastDef=d;cnt++;break}
    all[d.name]=d;last=d.name;lastDef=d;cnt++;
   }
   if(!cnt)errs.push(`${f.name}：未找到有效 JSON 地图`);else loadedCount+=cnt;
  }catch(e){errs.push(`${f.name}：JSON 解析失败`)}
 }
 if(target==='edit'){
  if(last)msg=`已导入“${last}”（${COLS}×${ROWS}，敌军 ${lastDef.enemies.length} 辆，布阵区 ${lastDef.zone.length} 格）。`+(errs.length?errs.join('；'):'');
  else msg=errs.join('；')||'导入失败';
  EDITOR.ui();return;
 }
 if(last){
  const ok=storeMaps(JSON.parse(JSON.stringify(all)));
  start(last);
  msg=`已加载 ${loadedCount} 张 JSON 地图（当前：<b>${last}</b>）。`+(ok?'':'（浏览器禁用了本地存储）')+(errs.length?'<br>'+errs.join('；'):'');
  ui();
 }else if(errs.length){msg=errs.join('；');ui()}
}

const emptyFx=()=>{fx=[];known=[null,null];pending=hover=shooter=drag=null;busy=false;over=null;turn=1;wpMode=false;blockWarnings=[];blockedUnits=new Map();clearCaches()};
/* 构造单位：hp=1（击穿即毁），skill 默认 50，cmdr 仅我方用于记录阵亡/负伤 */
const mkUnit=(t,s,at,face,n)=>({type:t,side:s,at,hp:1,skill:50,ag:50,st:50,tp:0,cmdr:'正常',face,turretAng:null,drawTurret:null,mode:'stop',prevMode:'stop',order:null,planned:false,goals:[],goalMode:null,fired:false,draw:null,drawFace:null,presetOrders:[],presetEnabled:false,presetIndex:0,presetWaitIndex:-1,presetWaitLeft:0,presetTargetIndex:-1,presetTarget:-1,name:(s?'敌':'')+t+(n>1?n:'')});
let zone=new Set(),custom=null;
/* roster=我方全部车辆(含未布放); 布放后才进入 units。dep=布阵状态 */
let roster=[],dep={bunkers:0,defense:false,rot:0,next:null,log:[]};
function zoneCenter(){const z=[...zone];if(!z.length)return idx(COLS>>1,ROWS>>1);const x=z.reduce((a,i)=>a+col(i),0)/z.length,y=z.reduce((a,i)=>a+row(i),0)/z.length;return idx(Math.round(x),Math.round(y))}
function nearestFree(at){
 let cur=at;const q=[at],seen=new Set(q);let qi=0;
 while((TER[map[cur]].c>=99||unitAt(cur))&&qi<q.length){
  cur=q[qi++];if(TER[map[cur]].c<99&&!unitAt(cur))return cur;
  for(let d=0;d<8;d++){const b=NB[cur][d];if(b>=0&&!seen.has(b)){seen.add(b);q.push(b)}}
 }
 return cur;
}
function start(m,given){
 gen++;hideGuideTip();EDITOR?.leave();emptyFx();mode='normal';units=[];gone=[];retreating=false;eventLog=[];battleShots=[0,0,0,0,0,0];roster=[];dep={bunkers:0,defense:false,rot:0,next:null,log:[]};hqIdx=-1;const count=[{},{}];
 const add=(t,s,at,face,orders=[])=>{
  const key=s===1?resolveEnemyTank(t):(Object.hasOwn(TANKS,t)?t:'4号D型');
  count[s][key]=(count[s][key]||0)+1;
  const u=mkUnit(key,s,at,face,count[s][key]);
  if(s===1)u.presetOrders=Array.isArray(orders)?orders.map(o=>({...o})):[];
  units.push(u);
 };
 const def=given?checkDef(given):loadMaps()[m]?checkDef(loadMaps()[m]):null;
 if(!def){
  const d=blank(64,64);custom=null;mission='';setSize(d.w,d.h);map=[...d.cells].map(c=>DECODE[c]||'plain');
  map.links=[];zone=new Set();phase='plan';sel=new Set();
  msg='未载入地图：请用本地静态服务器打开（自动加载 ./maps.json），或在地图编辑器中新建地图。';
  refresh();fillMissions();home();ui();return;
 }
 custom=m;mission=m;setSize(def.w,def.h);map=[...def.cells].map(c=>DECODE[c]||'plain');
 map.links=def.links?.length?def.links.map(l=>[...l]):rebuildLinks(map,def.w,def.h);
 zone=new Set(def.zone);
 hqIdx=Number.isInteger(def.hq)&&def.hq>=0&&def.hq<def.w*def.h?def.hq:[...def.cells].indexOf('q');
 def.enemies.forEach(e=>add(e.t,1,e.at,e.face,e.orders));
 if(Number.isInteger(def.eskill))for(const u of units)if(u.side===1)u.skill=def.eskill; // 敌军乘员射击能力按地图固定
 // def.enemies[].orders 作为单位预设路线保存在 presetOrders；是否执行由具体战斗类型决定。
 if(zone.size>0){
  const meList=def.me?.length?def.me:(def.enemies.length>0?defaultMeSquad(def.name):[]);
  for(const t of meList){const key=Object.hasOwn(TANKS,t)?t:'4号D型';count[0][key]=(count[0][key]||0)+1;roster.push(mkUnit(key,0,-1,6,count[0][key]))}
 }
 dep.defense=!!CAMPAIGN&&Campaign.stage(CAMPAIGN.battle.stage).type==='defense';
 dep.bunkers=dep.defense&&roster.length?4:0;dep.next=roster[0]||null;
 const hasMe=roster.length>0,hasFoe=alive(1).length>0;
 if(hasMe){
  phase='deploy';mode='stop';
  msg=hasFoe?deployHint():`已加载“${def.name}”（含布阵区 ${zone.size} 格，无敌军）。可在“地图编辑器”中添加敌军。`;
 }else{
  phase='plan';mode='normal';
  msg=`已加载“${def.name}”（${zone.size?`布阵区 ${zone.size} 格`:'无布阵区'}，${hasFoe?`敌军 ${alive(1).length} 辆`:'无敌军'}）。可在“地图编辑器”中完善。`;
 }
 sel=new Set(phase==='plan'?[]:alive(0).slice(0,1));refresh();
 fillMissions();try{if(!given)localStorage.setItem('shahai2-mission',mission)}catch(e){}
 home();ui();
}
/* ---------- 布阵: 逐个手动布放; 防守关先放 4 个阵地 ---------- */
const canPlace=h=>zone.has(h)&&TER[map[h]].c<99&&!unitAt(h);
const canBunker=h=>canPlace(h)&&!['road','bridge','forest','house','bldg','bunker','hq'].includes(map[h]);
const unplaced=()=>roster.filter(u=>!units.includes(u));
const deployDone=()=>!dep.bunkers&&(!unplaced().length||![...zone].some(canPlace));
/* 进攻: 车头指向总部; 防守: 背向总部; rot 为玩家按 R 追加的旋转 */
function deployFace(at){
 const foe=units.find(u=>u.side);
 let f=hqIdx>=0&&at!==hqIdx?(dep.defense?headTo(hqIdx,at):headTo(at,hqIdx)):foe?headTo(at,foe.at):6;
 return(f+dep.rot)&7;
}
function deployHint(){
 if(dep.bunkers)return`布阵：先在蓝区点选放置阵地（还剩 ${dep.bunkers} 个）。右键撤销。`;
 const u=dep.next;
 if(u&&!units.includes(u))return`布阵：在蓝区点选放置 <b>${u.name}</b>（还剩 ${unplaced().length} 辆）。点名单换人，蓝区内右键或 R 旋转，蓝区外右键撤销。`;
 return'布放完毕，点“开始战斗”。点已放的车可拿起重放。';
}
function deploy(h){
 const o=unitAt(h);
 if(dep.bunkers){
  if(!canBunker(h)){msg='阵地只能放在蓝区的空地上（道路、房屋、总部除外）。';return ui()}
  dep.log.push({at:h,was:map[h]});map[h]='bunker';dep.bunkers--;
 }else if(o&&!o.side){ // 拿起已放的车重放
  units.splice(units.indexOf(o),1);dep.log=dep.log.filter(x=>x.u!==o);o.at=-1;dep.next=o;
 }else{
  const u=dep.next;
  if(!u||units.includes(u)){msg=deployHint();return ui()}
  if(!canPlace(h)){msg='只能放在蓝色布阵区的可通行空格上。';return ui()}
  u.at=h;u.face=deployFace(h);units.push(u);dep.log.push({u});dep.rot=0;
  showGuideTip('把坦克放在蓝色布阵区内；利用掩体能减少暴露，部署完成后点击“开始战斗”。');
  const i=roster.indexOf(u);dep.next=[...roster.slice(i+1),...roster.slice(0,i)].find(x=>!units.includes(x))||null;
 }
 clearCaches();refresh();msg=deployHint();ui();
}
function deployUndo(){
 if(phase!=='deploy'||busy||over)return;
 const x=dep.log.pop();if(!x){msg=deployHint();return ui()}
 if(x.u){units.splice(units.indexOf(x.u),1);x.u.at=-1;dep.next=x.u}else{map[x.at]=x.was;dep.bunkers++}
 clearCaches();refresh();msg=deployHint();ui();
}
function rotateSelectedDeploy(){
 if(phase!=='deploy'||busy||over)return;
 dep.rot=(dep.rot+1)&7;msg=`下一辆车的朝向已顺时针转 ${dep.rot*45}°。`;showGuideTip('布阵时可按右键或R调整坦克的朝向，让它面向预计交战方向。');ui();
}

