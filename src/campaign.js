/* 战役系统: 存档、队员、结算、页面流转。无 DOM 依赖, 各页面共用。依赖 src/campaign-data.js */
(() => {
  'use strict';
  const KEY = 'shahai2-campaign';
  const STAGES = window.CAMPAIGN_STAGES;
  const MAX_DEPLOY = 10, MAX_RESERVE = 10, MAX_TOTAL = 40;
  /* 军衔.csv */
  const RANK_TD = [0, 3, 6, 9, 12, 15, 18, 21, 25, 30];
  const RANK_POINTS = [0, 1, 2, 3, 4, 4, 5, 5, 6, 6];
  const NEED_RANK = { '虎I': 6, '虎王': 8 }; // 大校 / 中将
  /* 评级奖励: team=全队随机属性次数, kill=本场有击破者额外次数; 每次 +1 点 */
  const TIERS = {
    attack: { perfect: [2, 1], great: [1, 1], mid: [0, 1], win: [0, 0], lose: [0, 0] },
    defense: { perfect: [1, 1], great: [0, 1], win: [0, 0], lose: [0, 0] }
  };
  const TIER_LABEL = { perfect: '完胜', great: '大胜', mid: '中胜', win: '胜利', lose: '失败' };
  const ATTRS = ['hr', 'ag', 'es'];
  const NAMES = ['李铁山', '王铁柱', '赵大山', '汉斯·穆勒', '奥托·冯·施密特', '埃里希·诺伊曼', '卡尔·布劳恩', '格哈德·蒂默', '瓦尔特·布鲁克', '鲁道夫·哈克',
    '约翰·克鲁格', '维尔纳·基塞尔', '弗里茨·朗格', '米歇尔·魏特曼', '海因茨·古德里安', '库尔特·迈耶', '奥托·卡里乌斯', '保罗·豪塞尔', '埃贡·冯·克鲁格', '格奥尔格·施瓦茨',
    '奥古斯特·雷布', '海因里希·施特拉', '阿尔伯特·凯塞林', '约阿希姆·派普', '恩斯特·巴克曼', '约翰内斯·伯尔特', '弗朗茨·施陶德格', '瓦尔特·克尼普', '阿尔贝特·克尔舍', '赫尔穆特·文多夫',
    '汉斯·伯克尔', '卡尔·布罗曼', '欧根·沃尔夫', '马丁·施罗伊夫', '威廉·克诺特', '保罗·埃格尔', '库尔特·诺尔', '约瑟夫·布兰德纳', '海因茨·克林', '弗里德里希·朗'];

  const randInt = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const rankOf = td => { let r = 0; RANK_TD.forEach((t, i) => { if (td >= t) r = i; }); return r; };
  const clone = o => JSON.parse(JSON.stringify(o));

  /* 存档同时写入 localStorage 和网址 #s=…: 有些浏览器直接打开本地文件时各页面不共享 localStorage */
  let mem = null;
  try { if (location.hash.startsWith('#s=')) mem = JSON.parse(decodeURIComponent(location.hash.slice(3))); } catch (e) {}
  const pack = s => '#s=' + encodeURIComponent(JSON.stringify(s));
  function load() {
    let stored = null;
    try { const v = localStorage.getItem(KEY); if (v) stored = JSON.parse(v); } catch (e) {}
    const best = stored && (!mem || (stored.t || 0) >= (mem.t || 0)) ? stored : mem;
    return best ? clone(best) : null;
  }
  function save(s) {
    s.t = Math.max(Date.now(), (s.t || 0) + 1, ((mem && mem.t) || 0) + 1);
    mem = clone(s);
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
    try { if (new URLSearchParams(location.search).has('c')) history.replaceState(null, '', location.search + pack(s)); } catch (e) {}
    return s;
  }
  function clearSave() {
    mem = null;
    try { localStorage.removeItem(KEY); } catch (e) {}
  }
  const stage = id => STAGES[id - 1];
  /* 德军备选型号: 按累计战斗场数取战役表对应行 */
  const germanList = s => STAGES[Math.max(1, Math.min(STAGES.length, s.battles)) - 1].de;
  const allowed = (p, type) => rankOf(p.td) >= (NEED_RANK[type] || 0);
  const tankOptions = (s, p) => germanList(s).filter(t => allowed(p, t));
  const person = (s, id) => s.crew.find(p => p.id === id);
  const deployed = s => s.deploy.map(id => person(s, id));
  const reserve = s => s.crew.filter(p => p.status === 'ok' && !s.deploy.includes(p.id));
  const available = s => s.crew.filter(p => p.status === 'ok').length;

  function recruit(s) {
    if (s.crew.length >= MAX_TOTAL) return null;
    const p = {
      id: s.crew.length + 1, name: NAMES[s.crew.length] || ('队员' + (s.crew.length + 1)),
      hr: randInt(35, 45), ag: randInt(35, 45), es: randInt(35, 50), td: 0,
      status: 'ok', tank: '4号D型', rookie: true
    };
    if (s.battles > 0) p.tank = tankOptions(s, p)[0] || '4号D型';
    s.crew.push(p);
    return p;
  }
  /* 出战名单: 去掉不能参战者, 先用后备补, 再招新兵补足10人 */
  function fillRoster(s) {
    s.deploy = s.deploy.filter(id => person(s, id).status === 'ok');
    for (const p of reserve(s)) { if (s.deploy.length >= MAX_DEPLOY) break; s.deploy.push(p.id); }
    while (s.deploy.length < MAX_DEPLOY) { const p = recruit(s); if (!p) break; s.deploy.push(p.id); }
    return save(s);
  }

  function newGame() {
    const s = { v: 1, battles: 0, crew: [], deploy: [], options: [1], battle: null, report: null, page: 'cutscene', over: null, lastResult: null };
    for (let i = 0; i < MAX_DEPLOY; i++) { const p = recruit(s); p.rookie = false; s.deploy.push(p.id); }
    return save(s);
  }

  /* 在过场里选定下一关 */
  function chooseStage(id) {
    const s = load();
    if (!s || !s.options.includes(id)) return s;
    s.battle = { stage: id, seed: randInt(1, 0x7ffffffe), faction: pick(['uk', 'us']) };
    s.report = null; s.page = 'battle';
    return save(s);
  }

  function addPoint(p, n) {
    const free = ATTRS.filter(a => p[a] < 100);
    if (!free.length) return null;
    const a = pick(free), add = Math.min(n, 100 - p[a]);
    p[a] += add;
    return [a, add];
  }

  /* 战斗结果 -> 存档。r={win, retreat, hq, enemyNames, destroyed:[idx], crew:[{id,kills,fate:''|'负伤'|'阵亡'}]} */
  function settle(r) {
    const s = load();
    if (!s || !s.battle || s.page !== 'battle') return s;
    const st = stage(s.battle.stage);
    const losses = r.crew.filter(c => c.fate).length;
    const left = r.enemyNames.length - r.destroyed.length;
    let tier = 'lose';
    if (r.win) {
      if (!losses && !left) tier = 'perfect';
      else if (losses < 3 && left < 3 && (st.type === 'defense' || r.hq)) tier = 'great'; // 进攻战大胜/中胜须占领总部
      else if (st.type === 'attack' && losses < 5 && left < 5 && r.hq) tier = 'mid';
      else tier = 'win';
    }
    const [team, killBonus] = TIERS[st.type][tier];
    const fought = new Set(r.crew.map(c => c.id));
    for (const p of s.crew) if (p.status === 'wounded' && !fought.has(p.id)) p.status = 'ok'; // 休息一场后归队

    const cards = [], promotions = [];
    for (const c of r.crew) {
      const p = person(s, c.id);
      const before = clone(p), delta = { hr: 0, ag: 0, es: 0 };
      p.td += c.kills; p.rookie = false;
      if (c.fate === '阵亡') p.status = 'dead';
      else {
        const gain = x => { if (x) delta[x[0]] += x[1]; };
        for (let i = 0; i < team + (c.kills ? killBonus : 0); i++) gain(addPoint(p, 1));
        for (let i = 0; i < c.kills; i++) if (Math.random() < 0.4) gain(addPoint(p, 4));
        if (c.fate === '负伤') p.status = 'wounded';
      }
      cards.push({ person: before, kills: c.kills, delta, fate: c.fate, tank: before.tank });
      const r0 = rankOf(before.td), r1 = rankOf(p.td);
      if (r1 > r0 && p.status !== 'dead') {
        const old = clone(p); old.td = before.td;
        const up = { hr: 0, ag: 0, es: 0 };
        for (let k = r0 + 1; k <= r1; k++) { const x = addPoint(p, RANK_POINTS[k]); if (x) up[x[0]] += x[1]; }
        promotions.push({ old, now: clone(p), up });
      }
    }
    s.deploy = s.deploy.filter(id => person(s, id).status === 'ok');
    s.battles++;

    s.report = { stage: st.id, tier, label: TIER_LABEL[tier], faction: s.battle.faction, enemyNames: r.enemyNames, destroyed: r.destroyed, cards, promotions, retreat: !!r.retreat };
    s.lastResult = r.win ? 'win' : 'lose';
    if (r.win) {
      s.options = st.next.slice();
      if (!s.options.length) s.over = 'victory';
    } else {
      // 进攻失败: 转打本地图防守关(若有); 防守失败: 结束
      s.options = st.type === 'attack' ? st.next.filter(id => stage(id).type === 'defense' && stage(id).place === st.place) : [];
      if (!s.options.length) s.over = 'gameover';
    }
    if (!s.over && available(s) === 0 && s.crew.length >= MAX_TOTAL && !s.crew.some(p => p.status === 'wounded')) s.over = 'gameover';
    s.battle = null; s.page = 'battle-end';
    return save(s);
  }

  /* 页面顺序: battle-end → promote → personnel → driver → cutscene → battle */
  const ORDER = ['battle-end', 'promote', 'personnel', 'driver', 'cutscene'];
  function needs(s, page) {
    if (page === 'cutscene') return true;
    if (s.over === 'gameover') return false;
    if (page === 'promote') return !!s.report && s.report.promotions.length > 0;
    if (s.over) return false;
    if (page === 'personnel') return available(s) > MAX_DEPLOY;
    if (page === 'driver') return s.battles > 1; // 第一场结束后不配车
    return false;
  }
  const url = page => { const s = load(); return page + '.html?c=1' + (s ? pack(s) : ''); };
  function advance(from) {
    const s = load();
    if (!s || s.page !== from) { if (s) location.replace(url(s.page)); return; }
    if (s.over === 'gameover') { clearSave(); location.href = 'start.html'; return; } // 整个战役失败: 清存档并回开始页(胜利/单场失败不走此路)
    if (s.over === 'victory') { clearSave(); location.href = 'victory.html'; return; } // 整个战役胜利: 清存档并去胜利页
    s.page = ORDER.slice(ORDER.indexOf(from) + 1).find(p => needs(s, p)) || 'cutscene';
    save(s);
    location.href = url(s.page);
  }
  /* 页面入口: 带 ?c 时进入战役模式; 页面与存档进度不符则跳到正确页面。返回存档或 null(演示模式) */
  function enter(page) {
    if (!new URLSearchParams(location.search).has('c')) return null;
    const s = load();
    if (!s) { location.replace('battle.html'); throw new Error('无战役存档'); }
    if (s.page === 'index') { s.page = 'battle'; save(s); } // 旧存档页面名迁移(index.html 更名为 battle.html)
    if (s.over === 'gameover' && page !== 'battle-end') { clearSave(); location.replace('start.html'); throw new Error('战役已结束'); }
    if (s.over === 'victory' && page !== 'battle-end') { clearSave(); location.replace('victory.html'); throw new Error('战役胜利'); }
    if (s.page !== page) { location.replace(url(s.page)); throw new Error('跳转到 ' + s.page); }
    return s;
  }

  window.Campaign = { STAGES, MAX_DEPLOY, MAX_RESERVE, MAX_TOTAL, rankOf, load, save, stage, newGame, chooseStage, settle, advance, enter, url, germanList, allowed, tankOptions, person, deployed, reserve, available, fillRoster };
})();
