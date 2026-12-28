/* 本文件由原 game.html 按编号分区机械拆出，加载顺序见 battle.html；共享全局作用域，勿单独改名变量。 */
/**
 * 战斗气泡话语（射击方/被射方各一拍台词，渲染见 render.js 的 fx 'bubble' 分支）
 * 挂点：turn.js fire() —— 开火瞬间射手一句，结果确定后被射方一句（击毁改射手夸耀句）。
 */
const SAY={
 shoot:['开火！','就是现在！','锁定目标！','看准了，一发过去！','装填完毕——放！'],
 miss:['打偏了！','好险，差点中弹！','嘿嘿，没打中！','炮弹擦着过去了！'],
 bunker:['阵地掩体挡住了！','打在掩体上了，车体没事！','碉堡顶住了！'],
 nopen:['没穿！装甲还顶得住！','跳弹了，没事！','命中了……但没穿！'],
 wounded:['咳……车长负伤！还能动，继续打！','电台……我还活着！'],
 kill:['击毁！确认击毁！','干掉了！','漂亮一发！','目标清除！']
};
const pickSay=pool=>pool[(Math.random()*pool.length)|0];
function bubbleSay(u,text){
 if(!u||!text)return;
 fx.push({k:'bubble',at:u.at,v:text,t0:performance.now(),d:1800,c:u.side?'#ffb09a':'#bff3de',u});
}
