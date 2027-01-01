/* 本文件由原 game.html 按编号分区机械拆出，加载顺序见 battle.html；共享全局作用域，勿单独改名变量。 */
/**
 * ================ 12. 启动（同目录 HTTP 环境自动尝试载入 ./maps.json） ================
 */
new ResizeObserver(()=>{if($('board').clientWidth!==W||$('board').clientHeight!==H)resize()}).observe($('board'));addEventListener('resize',resize);
let saved=null;try{const v=localStorage.getItem('shahai2-mission');const all0=loadMaps();saved=v&&all0[v]?v:(Object.keys(all0).sort()[0]||null)}catch(e){}
setSize(64,64);resize();if(CAMPAIGN)startCampaignBattle();else start(saved);frame();
if(!CAMPAIGN){
 const all=loadMaps();let added=0;
 for(const item of window.CAMPAIGN_MAPS||[]){const d=checkDef(item);if(d&&!all[d.name]){all[d.name]=d;added++}}
 if(added){storeMaps(all);fillMissions();if(!mission){const fn=Object.keys(all).sort()[0];if(fn)start(fn)}msg=`已载入 ${added} 张地图。`;ui()}
}
