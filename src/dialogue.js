/* 本文件由原 game.html 按编号分区机械拆出，加载顺序见 battle.html；共享全局作用域，勿单独改名变量。 */
/**
 * 战斗气泡话语（射击方/被射方各一拍台词，渲染见 render.js 的 fx 'bubble' 分支）
 * 挂点：turn.js fire() —— 开火瞬间射手一句，结果确定后被射方一句（击毁改射手夸耀句）。
 */
const SAY={
 shoot:['开火！','就是现在！','锁定目标！','看准了，一发过去！','装填完毕——放！'],
 /* 以下三类来自 data/未命中.txt、弹飞.txt、击毁.txt, 均由射手说 */
 miss:BATTLE_LINES.miss,
 bunker:BATTLE_LINES.nopen,
 nopen:BATTLE_LINES.nopen,
 wounded:['咳……车长负伤！还能动，继续打！','电台……我还活着！'],
 kill:BATTLE_LINES.kill
};
const pickSay=pool=>pool[(Math.random()*pool.length)|0];
function bubbleSay(u,text){
 if(!u||!text)return;
 fx=fx.filter(f=>!(f.k==='bubble'&&f.u===u)); // 同一辆车只保留最新一句
 fx.push({k:'bubble',at:u.at,v:text,t0:performance.now(),d:2600,c:u.side?'#ffb09a':'#bff3de',u});
}
