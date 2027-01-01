/* 战役系统: 存档、队员、结算、页面流转与页面内确认弹窗(不依赖浏览器 confirm)。各页面共用。依赖 src/campaign-data.js */
(() => {
  'use strict';
  const KEY = 'shahai2-campaign';
  const REPORT_KEY = 'shahai2-report'; // 战役结束后的统计报告(存档清掉后仍保留)
  const STAGES = window.CAMPAIGN_STAGES;
  const MAX_DEPLOY = 10, MAX_RESERVE = 10, MAX_TOTAL = 40;
  /* 军衔.csv */
  const RANK_TD = [0, 3, 6, 9, 12, 15, 18, 21, 24, 27];
  const RANK_POINTS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
  const NEED_RANK = { '虎I': 6, '虎王': 8 }; // 大校 / 中将
  /* 评级奖励(规范13.5表): team=全队随机属性次数, kill=本场有击破者额外次数; 每次 +1 点 */
  const TIERS = {
    attack: { perfect: [3, 1], great: [2, 1], mid: [1, 1], win: [0, 1], lose: [0, 0] },
    defense: { perfect: [2, 1], great: [1, 1], mid: [0, 1], win: [0, 0], lose: [0, 0] }
  };
  const TIER_LABEL = { perfect: '完胜', great: '大胜', mid: '中胜', win: '胜利', lose: '失败' };
  const ATTRS = ['hr', 'ag', 'es'];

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

  /* 新兵姓名: 从 data/德语人名.csv 里随机取未用过的 */
  function newName(s) {
    const used = new Set(s.crew.map(p => p.name)), free = window.CREW_NAMES.de.filter(n => !used.has(n));
    return free.length ? pick(free) : '队员' + (s.crew.length + 1);
  }
  /* 新人属性区间: 按战役.csv 对应关卡行生成(campaign-data 的 nr); 当前关优先, 否则下一关选项里最小的, 再否则按已完成场数推定 */
  const recruitRanges = s => {
    const id = s.battle ? s.battle.stage : (s.options && s.options.length ? Math.min(...s.options) : (s.battles || 0) + 1);
    const st = STAGES[Math.max(1, Math.min(STAGES.length, id || 1)) - 1];
    return (st && st.nr && st.nr.every(x => x)) ? st.nr : [[35, 45], [35, 45], [35, 50]];
  };
  function recruit(s) {
    if (s.crew.length >= MAX_TOTAL) return null;
    const [[hrLo, hrHi], [agLo, agHi], [esLo, esHi]] = recruitRanges(s);
    const p = {
      id: s.crew.length + 1, name: newName(s),
      hr: randInt(hrLo, hrHi), ag: randInt(agLo, agHi), es: randInt(esLo, esHi), td: 0,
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
    const s = { v: 1, battles: 0, crew: [], deploy: [], options: [1], battle: null, report: null, stats: { battles: [] }, page: 'cutscene', over: null, lastResult: null };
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

  /* 一场战斗的统计摘要(只存汇总数, 控制存档体积) */
  function battleRecord(s, st, r, tier) {
    const bump = (o, k, n) => { o[k] = (o[k] || 0) + (n || 1); };
    const foeTypes = {}, lostTypes = {}, killTypes = {};
    r.destroyed.forEach(i => bump(foeTypes, r.enemyNames[i]));
    for (const c of r.crew) {
      const type = c.type || person(s, c.id).tank;
      if (c.fate) bump(lostTypes, type);
      if (c.kills) bump(killTypes, type, c.kills);
    }
    return { n: s.battles, stage: st.id, tier, retreat: !!r.retreat, hq: !!r.hq, faction: s.battle.faction,
      turns: r.turns || 0, foeN: r.enemyNames.length, foeK: r.destroyed.length, foeTypes, lostTypes, killTypes,
      shots: (r.shots || [0, 0, 0, 0, 0, 0]).slice(), crew: r.crew.map(c => [c.id, c.kills, c.fate]) };
  }
  const finalReport = s => ({
    result: s.over, battles: s.battles, log: (s.stats && s.stats.battles) || [],
    crew: s.crew.map(p => ({ id: p.id, name: p.name, td: p.td, hr: p.hr, ag: p.ag, es: p.es, status: p.status }))
  });
  /* 战役结束: 留下统计报告, 清掉存档, 胜利先放结束影片再看报告, 失败直接看报告 */
  function endCampaign(s) {
    const data = JSON.stringify(finalReport(s));
    try { localStorage.setItem(REPORT_KEY, data); } catch (e) {}
    clearSave();
    location.replace((s.over === 'victory' ? 'victory.html' : 'report.html') + '#r=' + encodeURIComponent(data));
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
      else if (losses < 5 && left < 5 && (st.type === 'defense' || r.hq)) tier = 'mid'; // 进攻战中胜须占领总部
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
        for (let i = 0; i < c.kills; i++) if (Math.random() < 0.5) gain(addPoint(p, 5)); // 规范14.3: 每次击破50%概率+5点随机属性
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
    (s.stats || (s.stats = { battles: [] })).battles.push(battleRecord(s, st, r, tier));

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
    if (s.over) { endCampaign(s); return; } // 整个战役胜利或失败(单场失败不走此路)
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
    if (s.over && page !== 'battle-end') { endCampaign(s); throw new Error('战役已结束'); }
    if (s.page !== page) { location.replace(url(s.page)); throw new Error('跳转到 ' + s.page); }
    return s;
  }

  /* 页面内确认弹窗: 替代浏览器 confirm(), 返回 Promise<boolean> */
  function confirm(message) {
    if (!document.getElementById('cmp-confirm-style')) {
      const style = document.createElement('style');
      style.id = 'cmp-confirm-style';
      style.textContent = '.cmp-confirm-mask{position:fixed;inset:0;z-index:999;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55)}' +
        '.cmp-confirm{background:#1d2420;color:#ece6cf;border:1px solid #e8b23a;border-radius:8px;padding:18px 22px;max-width:min(360px,86vw);box-shadow:0 12px 40px rgba(0,0,0,.6);font:14px/1.6 system-ui,"Microsoft YaHei",sans-serif}' +
        '.cmp-confirm p{margin:0 0 14px}.cmp-confirm .btns{display:flex;justify-content:flex-end;gap:10px}' +
        '.cmp-confirm button{padding:6px 16px;border:1px solid #4d503c;border-radius:4px;background:#323427;color:#ece6cf;cursor:pointer;font:inherit}' +
        '.cmp-confirm button[data-ok="1"]{background:#e8b23a;color:#25261d;border-color:#e8b23a;font-weight:700}';
      document.head.appendChild(style);
    }
    return new Promise(resolve => {
      const mask = document.createElement('div');
      mask.className = 'cmp-confirm-mask';
      const box = document.createElement('div');
      box.className = 'cmp-confirm';
      box.setAttribute('role', 'dialog');
      box.setAttribute('aria-modal', 'true');
      const msg = document.createElement('p');
      msg.textContent = message;
      const btns = document.createElement('div');
      btns.className = 'btns';
      const cancel = document.createElement('button');
      cancel.type = 'button'; cancel.textContent = '取消'; cancel.dataset.ok = '0';
      const ok = document.createElement('button');
      ok.type = 'button'; ok.textContent = '确定'; ok.dataset.ok = '1';
      btns.append(cancel, ok); box.append(msg, btns); mask.append(box);
      document.body.appendChild(mask);
      const done = v => { document.removeEventListener('keydown', onKey); mask.remove(); resolve(v); };
      function onKey(e) { if (e.key === 'Escape') done(false); }
      mask.addEventListener('click', e => done(e.target.dataset.ok === '1'));
      document.addEventListener('keydown', onKey);
      ok.focus();
    });
  }

  window.Campaign = { STAGES, MAX_DEPLOY, MAX_RESERVE, MAX_TOTAL, rankOf, load, save, stage, newGame, chooseStage, settle, advance, enter, url, germanList, allowed, tankOptions, person, deployed, reserve, available, fillRoster, confirm };
})();
