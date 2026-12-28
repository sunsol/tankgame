/* 本文件由原 game.html 按编号分区机械拆出，加载顺序见 index.html；共享全局作用域，勿单独改名变量。 */
/**
 * ================ 12. 启动（同目录 HTTP 环境自动尝试载入 ./maps.json） ================
 */
new ResizeObserver(()=>{if($('board').clientWidth!==W)resize()}).observe($('board'));addEventListener('resize',resize);
let saved=null;try{const v=localStorage.getItem('shahai2-mission');const all0=loadMaps();saved=v&&all0[v]?v:(Object.keys(all0).sort()[0]||null)}catch(e){}
setSize(64,64);resize();swatches();start(saved);frame();
if(location.protocol.startsWith('http')){
 fetch('./maps.json').then(r=>r.ok?r.json():null).then(arr=>{
  if(!Array.isArray(arr))return;
  const all=loadMaps();let added=0;
  for(const item of arr){const d=checkDef(item);if(d&&!all[d.name]){all[d.name]=d;added++}}
  if(added){storeMaps(all);fillMissions();if(!mission){const fn=Object.keys(all).sort()[0];if(fn)start(fn)}msg=`已自动载入 maps.json（${added} 张地图）。`;ui()}
 }).catch(()=>{});
}
window.__t={ed:()=>({name:ed.name,w:COLS,h:ROWS,foe:ed.enemies.length,me:ed.me.length,zone:zone.size,msg}),tanks:()=>TANK_NAMES.length,shot,auto:act,go,state:()=>({turn,phase,over,busy,me:alive(0).length,foe:alive(1).length,w:COLS,h:ROWS,blocks:blockWarnings.length,firePlan:firePlan.size,fireRunning}),resolveEnemyTank,checkDef,resolveMoves,canShift,moveSpec,los,shotLOS,visionPenalty,predictFriendlyBlocks,checkHQWin,units:()=>units,hq:()=>hqIdx,fireOrder,firePlan:()=>firePlan,orderMove,describe};