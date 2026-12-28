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
    if(target==='edit'){openDef(d);last=d.name;lastDef=d;cnt++;break}
    all[d.name]=d;last=d.name;lastDef=d;cnt++;
   }
   if(!cnt)errs.push(`${f.name}：未找到有效 JSON 地图`);else loadedCount+=cnt;
  }catch(e){errs.push(`${f.name}：JSON 解析失败`)}
 }
 if(target==='edit'){
  if(last)msg=`已导入“${last}”（${COLS}×${ROWS}，敌军 ${lastDef.enemies.length} 辆，布阵区 ${lastDef.zone.length} 格）。`+(errs.length?errs.join('；'):'');
  else msg=errs.join('；')||'导入失败';
  edUI();return;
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
const mkUnit=(t,s,at,face,n)=>({type:t,side:s,at,hp:1,skill:50,ag:50,st:50,tp:0,cmdr:'正常',face,turretAng:null,drawTurret:null,mode:'stop',prevMode:'stop',order:null,planned:false,goals:[],goalMode:null,fired:false,draw:null,drawFace:null,name:(s?'敌':'')+t+(n>1?n:'')});
let zone=new Set(),custom=null;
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
 gen++;leaveEdit();emptyFx();mode='normal';units=[];hqIdx=-1;const count=[{},{}];
 const add=(t,s,at,face)=>{
  const key=s===1?resolveEnemyTank(t):(Object.hasOwn(TANKS,t)?t:'4号D型');
  count[s][key]=(count[s][key]||0)+1;
  units.push(mkUnit(key,s,at,face,count[s][key]));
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
 def.enemies.forEach(e=>add(e.t,1,e.at,e.face));
 if(Number.isInteger(def.eskill))for(const u of units)if(u.side===1)u.skill=def.eskill; // 敌军乘员射击能力按地图固定
 // 注: def.enemies[].orders 为原版预设路线数据, 已随地图存入 maps.json 并由 checkDef 保留; AI 暂不使用(仍走 aiPlan)
 if(zone.size>0){
  const meList=def.me?.length?def.me:(def.enemies.length>0?defaultMeSquad(def.name):[]);
  const cells=[...zone].sort((a,b)=>row(b)-row(a)||Math.abs(col(a)-col(zoneCenter()))-Math.abs(col(b)-col(zoneCenter()))).filter(i=>TER[map[i]].c<99);
  let k=0;for(const t of meList){while(k<cells.length&&unitAt(cells[k]))k+=2;let at=cells[k]??cells.find(c=>!unitAt(c));k+=2;if(at!==undefined)add(t,0,at,def.enemies.length?headTo(at,def.enemies[0].at):6)}
 }
 const hasMe=alive(0).length>0,hasFoe=alive(1).length>0;
 if(hasMe){
  phase='deploy';mode='stop';
  msg=hasFoe?'布阵：点我方车辆切选，“停止”放到蓝区，“转向”点方向定朝向（按 R 旋转 45°）。':`已加载“${def.name}”（含布阵区 ${zone.size} 格，无敌军）。可在“地图编辑器”中添加敌军。`;
 }else{
  phase='plan';mode='normal';
  msg=`已加载“${def.name}”（${zone.size?`布阵区 ${zone.size} 格`:'无布阵区'}，${hasFoe?`敌军 ${alive(1).length} 辆`:'无敌军'}）。可在“地图编辑器”中完善。`;
 }
 sel=new Set(phase==='plan'?[]:alive(0).slice(0,1));refresh();
 fillMissions();try{if(!given)localStorage.setItem('shahai2-mission',mission)}catch(e){}
 home();ui();
}
function deploy(h){
 const list=[...sel];if(!list.length){msg='先点一辆车。';return ui()}
 if(mode==='turn'){for(const u of list)if(u.at!==h)u.face=headTo(u.at,h);msg='已设定朝向。点其他我方车辆可切选，或按 R 旋转 45°。';clearCaches();refresh();return ui()}
 if(!zone.has(h)||TER[map[h]].c>=99){msg='只能放在蓝色布阵区的可通行格子上。';return ui()}
 if(list.length===1){const u=list[0],o=unitAt(h);if(o&&o.side){msg='那里有坦克。';return ui()}if(o)o.at=u.at;u.at=h}
 else{const free=[...zone].filter(c=>TER[map[c]].c<99&&(!unitAt(c)||sel.has(unitAt(c)))).sort((a,b)=>dist(a,h)-dist(b,h));const spots=[];for(const c of free){if(spots.every(d=>dist(c,d)>1.45))spots.push(c);if(spots.length===list.length)break}list.forEach((u,i)=>u.at=spots[i]??u.at)}
 clearCaches();refresh();msg='放好了。点“转向”可设定方向，完成后点“开始战斗”。';ui();
}
function rotateSelectedDeploy(){
 if(phase!=='deploy'||busy||over)return;
 const list=[...sel].filter(u=>u.hp&&!u.side);if(!list.length){msg='先选一辆车。';return ui()}
 for(const u of list){u.face=(u.face+1)&7;u.turretAng=null;u.drawTurret=null;}
 clearCaches();refresh();msg=`已顺时针旋转 45°（当前 ${list.length===1?FACE_ARROW[list[0].face]:'已同步旋转'}）。`;ui();
}

