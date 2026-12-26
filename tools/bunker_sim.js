#!/usr/bin/env node
/* 阵地效果模拟: 用 src/ 真实公式 (globals+data+grid+combat) 计算单发击毁率,
   并用带种子的蒙特卡洛复现 fire() 的掷骰(命中->部位->穿深浮动)做交叉验证。
   用法: node tools/bunker_sim.js */
const fs = require('fs'), vm = require('vm'), path = require('path');

const ctxProxy = new Proxy({}, { get: () => () => {}, set: () => true });
const sandbox = {
  console, Math, JSON, Set, Map, Int32Array, Array, Object, Number, String, Boolean, Promise,
  document: { getElementById: () => ({ getContext: () => ctxProxy, style: {}, classList: { add(){}, toggle(){} } }) },
  matchMedia: () => ({ matches: false }),
  requestAnimationFrame: () => {}, performance, setTimeout, clearTimeout,
};
sandbox.window = sandbox; sandbox.globalThis = sandbox;
vm.createContext(sandbox);
for (const f of ['globals.js', 'data.js', 'grid.js', 'combat.js'])
  vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'src', f), 'utf8'), sandbox, { filename: f });

vm.runInContext(`setSize(64,64); map=Array(CELLS).fill('plain'); map.links=[]; units=[];`, sandbox);

function mulberry32(seed) {
  return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}

// 几何: 攻击方在 (20,32) 朝东; 目标在正东 dist 格。目标朝向: 正面=朝西(4), 侧面=朝南(2), 背面=朝东(0, 被打后部)
function evalShot(attType, defType, dist, defFace, terrain) {
  return vm.runInContext(`{
    map.fill('plain'); const di=idx(${20 + dist},32); map[di]='${terrain}';
    shot({type:'${attType}',at:idx(20,32),face:0,mode:'stop',skill:50},
         {type:'${defType}',at:di,face:${defFace},mode:'stop',skill:50});
  }`, sandbox);
}
function monteCarlo(attType, defType, dist, defFace, terrain, n = 30000) {
  const s = evalShot(attType, defType, dist, defFace, terrain);
  const rnd = mulberry32(42);
  let kills = 0;
  for (let i = 0; i < n; i++) {
    if (rnd() * 100 >= s.hit) continue;
    let r = rnd(), pt = s.parts[s.parts.length - 1];
    for (const p of s.parts) { if (r <= p.prob) { pt = p; break; } r -= p.prob; }
    if (pt.bunker) continue;
    const rolled = s.nomPen * (0.7 + rnd() * 0.6);
    if (rolled >= pt.def) kills++;
  }
  return kills / n;
}
const pct = p => (p * 100).toFixed(1) + '%';
const FACE = { '正面': 4, '侧面': 2, '背面': 0 };

console.log('== 判定单发击毁率 (解析值): 目标地形 平地 vs 阵地 vs 森林, 距离6格, 停车射击 skill=50 ==');
console.log('攻击方\t目标方\t角度\t平地\t阵地\t森林\t阵地/平地');
const ATT = ['3号G型', '4号F型', '虎王', '猎虎'];
const DEF = ['4号D型', '虎I', '虎王', '3号突击炮G型'];
let ratios = [];
for (const a of ATT) for (const d of DEF) for (const ang of ['正面', '侧面']) {
  const p = evalShot(a, d, 6, FACE[ang], 'plain').ev;
  const b = evalShot(a, d, 6, FACE[ang], 'bunker').ev;
  const f = evalShot(a, d, 6, FACE[ang], 'forest').ev;
  if (p > 0.005) ratios.push(b / p);
  console.log(`${a}\t${d}\t${ang}\t${pct(p)}\t${pct(b)}\t${pct(f)}\t${p > 0 ? (b / p).toFixed(2) : '-'}`);
}
const avg = ratios.reduce((s, x) => s + x, 0) / ratios.length;
console.log(`\n阵地/平地 击毁率比: 平均 ${avg.toFixed(2)}, 最低 ${Math.min(...ratios).toFixed(2)}, 最高 ${Math.max(...ratios).toFixed(2)} (共 ${ratios.length} 组)`);

console.log('\n== 距离4格补充 (近战) ==');
for (const [a, d, ang] of [['4号F型', '4号D型', '正面'], ['4号F型', '4号D型', '侧面'], ['虎王', '虎王', '正面'], ['3号G型', '虎王', '侧面']]) {
  const p = evalShot(a, d, 4, FACE[ang], 'plain').ev, b = evalShot(a, d, 4, FACE[ang], 'bunker').ev;
  console.log(`${a} vs ${d} ${ang} 4格: 平地 ${pct(p)} 阵地 ${pct(b)} 比 ${(b / p).toFixed(2)}`);
}

console.log('\n== 蒙特卡洛交叉验证 (30000 发, 种子42) ==');
for (const [a, d, dist, ang, ter] of [
  ['4号F型', '4号D型', 6, '侧面', 'plain'], ['4号F型', '4号D型', 6, '侧面', 'bunker'],
  ['虎王', '虎王', 4, '正面', 'bunker'], ['3号G型', '虎王', 6, '侧面', 'bunker']]) {
  const ana = evalShot(a, d, dist, FACE[ang], ter).ev;
  console.log(`${a} vs ${d} ${ang} ${dist}格 ${ter}: 解析 ${pct(ana)} 蒙卡 ${pct(monteCarlo(a, d, dist, FACE[ang], ter))}`);
}

console.log('\n== 期望开火次数 (1/单发击毁率), 距离6侧面 ==');
for (const [a, d] of [['4号F型', '4号D型'], ['虎王', '虎王'], ['3号G型', '虎王']]) {
  const p = evalShot(a, d, 6, FACE['侧面'], 'plain').ev, b = evalShot(a, d, 6, FACE['侧面'], 'bunker').ev;
  const shots = x => x > 0 ? (1 / x).toFixed(1) + ' 发' : '打不穿(∞)';
  console.log(`${a} vs ${d}: 平地 ${shots(p)}, 阵地 ${shots(b)}; 阵地车连吃3发存活率 ${(Math.pow(1 - b, 3) * 100).toFixed(1)}% (平地 ${(Math.pow(1 - p, 3) * 100).toFixed(1)}%)`);
}
