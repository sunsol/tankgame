/* 人物头像模板组件(自《头像.html》肖像生成器抽取): CrewAvatar.portraitSVG / crewCardHTML, 需配合 styles/avatar.css */
(() => {
  'use strict';
  let renderSeq = 0;

  const RANKS = [
    { id: 0, name: '列兵', group: 'enlisted', level: 0 },
    { id: 1, name: '少尉', group: 'lt',       level: 1 },
    { id: 2, name: '中尉', group: 'lt',       level: 2 },
    { id: 3, name: '大尉', group: 'lt',       level: 3 },
    { id: 4, name: '少校', group: 'maj',      level: 1 },
    { id: 5, name: '中校', group: 'maj',      level: 2 },
    { id: 6, name: '大校', group: 'maj',      level: 3 },
    { id: 7, name: '少将', group: 'gen',      level: 1 },
    { id: 8, name: '中将', group: 'gen',      level: 2 },
    { id: 9, name: '大将', group: 'gen',      level: 3 }
  ];

  // 纯平柔和渐变背景（已去除圆圈）
  const BACKGROUNDS = [
    ['#364034', '#232a22'],
    ['#333d47', '#20262e'],
    ['#453c30', '#2c261e'],
    ['#3b383d', '#242226'],
    ['#2e3c3b', '#1d2625'],
    ['#423630', '#29211d'],
    ['#3c4031', '#25281f'],
    ['#343740', '#202229']
  ];

  const SKINS = [
    { base: '#f3d4be', shade: '#d4ab90', deep: '#ba8d72', hi: '#fbe7d8', lip: '#c48377' },
    { base: '#efd0b6', shade: '#cea586', deep: '#b38869', hi: '#f9e3cf', lip: '#be7f72' },
    { base: '#ecc4a4', shade: '#c99978', deep: '#ab7b5b', hi: '#f6d8bf', lip: '#b6786b' },
    { base: '#e4b895', shade: '#c18e6b', deep: '#a27050', hi: '#f0cdb0', lip: '#ad7063' },
    { base: '#dba983', shade: '#b5805b', deep: '#956342', hi: '#e8bf9e', lip: '#a3675a' },
    { base: '#e9c1a7', shade: '#c7967a', deep: '#a77459', hi: '#f5d7c3', lip: '#bc756a' }
  ];

  const HAIRS = [
    { main: '#1c1917', dark: '#0e0d0c', hi: '#3a3430' },
    { main: '#33241c', dark: '#1e1510', hi: '#543c2f' },
    { main: '#4f3524', dark: '#301f15', hi: '#735039' },
    { main: '#6b492e', dark: '#472f1d', hi: '#916745' },
    { main: '#8a6642', dark: '#5e442b', hi: '#b0895e' },
    { main: '#b39054', dark: '#806436', hi: '#d4b579' },
    { main: '#cfb16d', dark: '#997f47', hi: '#e8d094' },
    { main: '#8d472b', dark: '#5e2c19', hi: '#b86846' },
    { main: '#7d7b76', dark: '#4f4e4a', hi: '#b3b1aa' }
  ];

  const EYES = ['#355c7d', '#4f7a8f', '#4e6b4f', '#6b5336', '#3d3024', '#636e73', '#7a623c'];

  const UNIFORMS = [
    { name: '野战灰绿', main: '#4d5646', dark: '#2d3328', light: '#67735d', tab: '#232820', trim: '#c9c4b0', shirt: '#d7d4c6', tie: '#242921', btn: '#9ea693' },
    { name: '装甲黑',   main: '#2a2e33', dark: '#16181c', light: '#434952', tab: '#181a1f', trim: '#d45a7c', shirt: '#d8d8d4', tie: '#16181b', btn: '#8e96a0' },
    { name: '橄榄褐',   main: '#595239', dark: '#363222', light: '#756c4d', tab: '#2c281b', trim: '#c7b878', shirt: '#dfd9c4', tie: '#2e291b', btn: '#a89e78' },
    { name: '卡其沙黄', main: '#7d6e4c', dark: '#52472f', light: '#9c8b62', tab: '#423823', trim: '#e0cfa0', shirt: '#e6dfd0', tie: '#3a3120', btn: '#baa87c' },
    { name: '海军蓝',   main: '#314050', dark: '#1c2630', light: '#485d73', tab: '#19222b', trim: '#d8bd66', shirt: '#e2e5e8', tie: '#1a232c', btn: '#c8ae5e' }
  ];

  function pipStar(x, y, r, fill, stroke = '#1a1a1a', sw = 0.35) {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + i * Math.PI / 5;
      const rad = i % 2 === 0 ? r : r * 0.44;
      pts.push(`${(x + Math.cos(a) * rad).toFixed(2)},${(y + Math.sin(a) * rad).toFixed(2)}`);
    }
    return `<polygon points="${pts.join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
  }

  // 小菱形星钉（校官/尉官肩章）
  function pipDiamond(x, y, r, fill, stroke = '#1b1a16') {
    return `<polygon points="${x},${y - r} ${x + r * 0.9},${y} ${x},${y + r} ${x - r * 0.9},${y}" fill="${fill}" stroke="${stroke}" stroke-width="0.35"/>`;
  }

  /* =========================================================
     生成 50 个均衡分布、面部严格不重复的 DNA
     ========================================================= */

  function buildShoulderBoardsSVG(cl, rank) {
    const { group, level } = rank;
    // 近侧肩章主体（沿左肩斜向展开：从左下 (8,108) 到右上 (33,94)）
    let nearBase = '', farBase = '', nearPips = '';

    if (group === 'enlisted') {
      // 新兵：暗底布肩章 + 简洁滚边 + 无星
      nearBase =
        `<polygon points="7,108.5 31,94 35,99.5 11,115.5" fill="${cl.dark}" stroke="#141712" stroke-width="0.9"/>` +
        `<polygon points="8.5,108.2 30.8,94.8 33.8,99.0 11.4,113.8" fill="none" stroke="#9ea393" stroke-width="0.7" opacity="0.75"/>`;
      farBase =
        `<polygon points="83,98 99,108.5 96,114 80,103.5" fill="${cl.dark}" stroke="#141712" stroke-width="0.8"/>` +
        `<line x1="82.5" y1="99.5" x2="97" y2="109" stroke="#9ea393" stroke-width="0.7" opacity="0.7"/>`;
    } else if (group === 'lt') {
      // 尉官（少/中/大尉）：亮银编纹肩章 + 1/2/3 颗银星/钉
      nearBase =
        `<polygon points="7,108.5 31.5,93.8 35.8,99.8 11.4,115.8" fill="#464b4c" stroke="#141712" stroke-width="0.9"/>` +
        `<polygon points="8.6,108.5 31.2,95.0 34.4,99.5 11.8,114.2" fill="#cfd6da" stroke="#5f686e" stroke-width="0.7"/>` +
        `<line x1="11.5" y1="109.5" x2="31.5" y2="97.5" stroke="#8a9399" stroke-width="0.75" stroke-dasharray="1.8 1.2"/>` +
        `<circle cx="31.4" cy="97.2" r="1.4" fill="#e2e8ec" stroke="#2f3538" stroke-width="0.4"/>`;
      farBase =
        `<polygon points="82.5,97.5 99.5,108.5 96,114.5 79,103.5" fill="#cfd6da" stroke="#222628" stroke-width="0.85"/>` +
        `<line x1="81.5" y1="99.5" x2="97" y2="109.5" stroke="#7d878e" stroke-width="0.75" stroke-dasharray="1.8 1.2"/>`;

      const coords = level === 1
        ? [[20.5, 104.2]]
        : level === 2
        ? [[16.2, 106.9], [24.6, 101.8]]
        : [[14.0, 108.2], [20.4, 104.2], [26.8, 100.3]];
      nearPips = coords.map(([x, y]) => pipStar(x, y, 2.35, '#ffffff', '#2d3338', 0.45)).join('');
    } else if (group === 'maj') {
      // 校官（少/中/大校）：加宽亮银双股麻花肩章 + 金色滚边 + 1/2/3 颗金星
      nearBase =
        `<polygon points="6.2,108.5 31.8,93.2 36.6,100.2 11,116.5" fill="#2e312c" stroke="#141712" stroke-width="0.95"/>` +
        `<polygon points="7.8,108.5 31.5,94.4 35.0,99.8 11.4,114.8" fill="#e5e8e2" stroke="#c9a43d" stroke-width="0.9"/>` +
        `<path d="M10.5,110.2 L32.2,97.0" stroke="#7f857b" stroke-width="1.3" stroke-dasharray="2.2 1.2"/>` +
        `<path d="M9.6,108.6 L31.2,95.4" stroke="#f7f9f5" stroke-width="0.8" stroke-dasharray="2.2 1.2"/>` +
        `<circle cx="31.8" cy="96.8" r="1.55" fill="#f5cf5e" stroke="#47350a" stroke-width="0.45"/>`;
      farBase =
        `<polygon points="82,97.2 100,108.8 96.2,115 78.2,103.5" fill="#e5e8e2" stroke="#b89230" stroke-width="0.9"/>` +
        `<line x1="81" y1="99.6" x2="97.5" y2="110.2" stroke="#7d8279" stroke-width="1.1" stroke-dasharray="2 1.2"/>`;

      const coords = level === 1
        ? [[20.5, 104.2]]
        : level === 2
        ? [[16.0, 107.0], [24.8, 101.6]]
        : [[13.5, 108.5], [20.4, 104.2], [27.1, 100.0]];
      nearPips = coords.map(([x, y]) => pipStar(x, y, 2.55, '#ffd454', '#5c4209', 0.45)).join('');
    } else {
      // 将官（少/中/大将）：醒目深红底托 + 金银交编粗肩章 + 1/2/3 颗亮金/银星
      nearBase =
        `<polygon points="5.6,108.4 31.8,92.8 37.2,100.6 11,117.2" fill="#9c2228" stroke="#18080a" stroke-width="0.95"/>` +
        `<polygon points="7.5,108.5 31.5,94.2 35.4,100.0 11.4,115.2" fill="#e8bf4f" stroke="#5e4309" stroke-width="0.7"/>` +
        `<path d="M10.2,110.2 L32.4,96.8" stroke="#fff3be" stroke-width="1.15" stroke-dasharray="2.4 1.3"/>` +
        `<path d="M9.0,108.4 L31.2,95.0" stroke="#9c6f16" stroke-width="1.15" stroke-dasharray="2.4 1.3"/>` +
        `<circle cx="32.0" cy="96.6" r="1.6" fill="#ffe17d" stroke="#473307" stroke-width="0.45"/>`;
      farBase =
        `<polygon points="81.6,96.8 100.6,109 96.6,115.6 77.6,103.4" fill="#9c2228" stroke="#1c080a" stroke-width="0.85"/>` +
        `<polygon points="82.6,98.2 98.8,108.6 96.0,113.2 79.8,102.8" fill="#e8bf4f" stroke="#5e4309" stroke-width="0.5"/>`;

      const coords = level === 1
        ? [[20.5, 104.2]]
        : level === 2
        ? [[15.8, 107.1], [24.8, 101.6]]
        : [[13.2, 108.7], [20.4, 104.2], [27.3, 99.8]];
      nearPips = coords.map(([x, y]) => pipStar(x, y, 2.65, '#fff6cc', '#5a1014', 0.48)).join('');
    }

    return nearBase + farBase + nearPips;
  }

  /* =========================================================
     军衔领章（适配立翻领 tunic 和 军官领带衬衣 officer）
     ========================================================= */

  function buildCollarTabsSVG(cl, rank, style) {
    const { group, level } = rank;

    // 两侧领章多边形坐标
    const nearPts = style === 'officer'
      ? '27.5,101.5 38.2,96.2 41.2,102.2 30.5,107.5'
      : '33.5,94.8 49.0,98.8 47.4,104.8 31.8,100.8';
    const farPts = style === 'officer'
      ? '72.0,98.2 79.6,102.4 76.8,107.8 69.2,103.5'
      : '64.6,98.2 73.6,94.8 74.8,100.4 65.8,103.8';

    // 计算近侧领章中心与方向
    const cx = style === 'officer' ? 34.3 : 40.4;
    const cy = style === 'officer' ? 101.9 : 99.8;

    if (group === 'enlisted') {
      // 新兵：素面暗灰领章 + 单道灰白平纹
      const l1 = style === 'officer'
        ? `<line x1="29.8" y1="103.8" x2="38.8" y2="99.3" stroke="#b9bcb0" stroke-width="1.1"/>`
        : `<line x1="34.2" y1="97.8" x2="46.4" y2="101.0" stroke="#b9bcb0" stroke-width="1.1"/>`;
      const f1 = style === 'officer'
        ? `<line x1="71.2" y1="101.0" x2="77.4" y2="104.5" stroke="#b9bcb0" stroke-width="1"/>`
        : `<line x1="66.0" y1="100.6" x2="73.2" y2="97.8" stroke="#b9bcb0" stroke-width="1"/>`;
      return `<polygon points="${nearPts}" fill="${cl.tab}" stroke="#9ea393" stroke-width="0.65"/>${l1}` +
             `<polygon points="${farPts}" fill="${cl.tab}" stroke="#9ea393" stroke-width="0.6"/>${f1}`;
    }

    if (group === 'lt') {
      // 尉官：银边框 + 1/2/3 道银纹（随级别增加）
      let marks = '';
      if (style === 'officer') {
        const dx = 2.6, dy = -1.3;
        for (let k = 0; k < level; k++) {
          const off = (k - (level - 1) / 2) * 3.0;
          marks += `<circle cx="${(cx + off * 0.88).toFixed(1)}" cy="${(cy + off * -0.44).toFixed(1)}" r="1.25" fill="#e5edf2"/>`;
        }
      } else {
        for (let k = 0; k < level; k++) {
          const off = (k - (level - 1) / 2) * 3.6;
          marks += `<circle cx="${(cx + off * 0.96).toFixed(1)}" cy="${(cy + off * 0.25).toFixed(1)}" r="1.35" fill="#e5edf2"/>`;
        }
      }
      const fLine = style === 'officer'
        ? `<line x1="71" y1="101" x2="77.5" y2="104.5" stroke="#dce4e8" stroke-width="1.3"/>`
        : `<line x1="66.2" y1="100.5" x2="73.2" y2="97.7" stroke="#dce4e8" stroke-width="1.3"/>`;
      return `<polygon points="${nearPts}" fill="#2b3338" stroke="#d5dde2" stroke-width="0.85"/>${marks}` +
             `<polygon points="${farPts}" fill="#2b3338" stroke="#d5dde2" stroke-width="0.75"/>${fLine}`;
    }

    if (group === 'maj') {
      // 校官：深底金银双框 + 1/2/3 颗金钉
      let marks = '';
      if (style === 'officer') {
        for (let k = 0; k < level; k++) {
          const off = (k - (level - 1) / 2) * 3.2;
          marks += pipDiamond(cx + off * 0.88, cy + off * -0.44, 1.55, '#ffd454', '#4d3706');
        }
      } else {
        for (let k = 0; k < level; k++) {
          const off = (k - (level - 1) / 2) * 3.9;
          marks += pipDiamond(cx + off * 0.96, cy + off * 0.25, 1.65, '#ffd454', '#4d3706');
        }
      }
      const fLine = style === 'officer'
        ? `<line x1="70.8" y1="101" x2="77.6" y2="104.6" stroke="#ffd454" stroke-width="1.45"/>`
        : `<line x1="66.2" y1="100.6" x2="73.2" y2="97.8" stroke="#ffd454" stroke-width="1.45"/>`;
      return `<polygon points="${nearPts}" fill="#242921" stroke="#f0c84b" stroke-width="1.0"/>` +
             `<polygon points="${nearPts}" fill="none" stroke="#eef2ed" stroke-width="0.35"/>` + marks +
             `<polygon points="${farPts}" fill="#242921" stroke="#f0c84b" stroke-width="0.85"/>${fLine}`;
    }

    // 将官：鲜明红底 + 金色橡叶阿拉伯藤纹（级越高金纹越繁密，并加金星）
    const leafNear = style === 'officer'
      ? `<path d="M29.8,103.8 Q34.5,98.6 39.2,99.5 M30.8,105.0 Q35.2,101.2 38.6,101.6" fill="none" stroke="#ffd859" stroke-width="1.25" stroke-linecap="round"/>`
      : `<path d="M34.0,97.6 Q40.2,96.2 46.8,100.8 M34.6,99.6 Q40.5,101.6 46.2,102.4" fill="none" stroke="#ffd859" stroke-width="1.3" stroke-linecap="round"/>`;
    const leafFar = style === 'officer'
      ? `<path d="M71.0,101.0 Q74.5,101.5 77.6,104.5" fill="none" stroke="#ffd859" stroke-width="1.2" stroke-linecap="round"/>`
      : `<path d="M66.2,100.8 Q69.8,98.2 73.2,97.6" fill="none" stroke="#ffd859" stroke-width="1.2" stroke-linecap="round"/>`;
    const genStar = level >= 2
      ? pipStar(style === 'officer' ? 35.0 : 40.6, style === 'officer' ? 102.0 : 99.9, level === 3 ? 2.1 : 1.75, '#fff5c2', '#701318', 0.35)
      : '';
    return `<polygon points="${nearPts}" fill="#9e1e26" stroke="#f0c84b" stroke-width="0.9"/>${leafNear}${genStar}` +
           `<polygon points="${farPts}" fill="#9e1e26" stroke="#f0c84b" stroke-width="0.8"/>${leafFar}`;
  }

  /* =========================================================
     统一军服主体（整合肩章与领章）
     ========================================================= */

  function buildMilitaryUniformSVG(cl, style, rank) {
    const boards = buildShoulderBoardsSVG(cl, rank);
    const tabs = buildCollarTabsSVG(cl, rank, style);

    if (style === 'officer') {
      return (
        `<path d="M4,120 C7,102 22,94 40,92 L74,94 C87,98 99,106 104,120 Z" fill="${cl.main}" stroke="#141712" stroke-width="1.2"/>` +
        `<path d="M74,94 C87,98 99,106 104,120 L80,120 L74,94 Z" fill="${cl.dark}" opacity="0.45"/>` +
        `<polygon points="41,91 72,93 64,120 46,120" fill="${cl.shirt}"/>` +
        `<polygon points="55,99 66,99 63.5,105 57.5,105" fill="${cl.tie}" stroke="#111" stroke-width="0.6"/>` +
        `<polygon points="57.5,105 63.5,105 61.5,120 55,120" fill="${cl.tie}"/>` +
        `<polygon points="35,94 45,91 55,101 44,107" fill="${cl.shirt}" stroke="#878375" stroke-width="0.7"/>` +
        `<polygon points="75,94 69,92 65.5,101 73,105" fill="${cl.shirt}" stroke="#878375" stroke-width="0.7"/>` +
        `<polygon points="24,99 38,92 49,120 26,120" fill="${cl.light}" stroke="#161914" stroke-width="1"/>` +
        `<polygon points="85,102 74,93 63,120 82,120" fill="${cl.dark}" stroke="#161914" stroke-width="1"/>` +
        tabs + boards
      );
    }

    return (
      `<path d="M4,120 C7,102 22,94 40,92 L74,94 C87,98 99,106 104,120 Z" fill="${cl.main}" stroke="#141712" stroke-width="1.2"/>` +
      `<path d="M12,118 C16,105 26,98 40,95 L44,118 Z" fill="${cl.light}" opacity="0.28"/>` +
      `<path d="M74,94 C87,98 99,106 104,120 L78,120 L74,94 Z" fill="${cl.dark}" opacity="0.45"/>` +
      `<path d="M58.5,107 L63.5,107 L62,120 L57,120 Z" fill="${cl.dark}" opacity="0.55"/>` +
      `<line x1="60.5" y1="106" x2="59.2" y2="120" stroke="#151813" stroke-width="1"/>` +
      `<circle cx="59.8" cy="112.5" r="2.0" fill="${rank.group === 'gen' ? '#f5cf5e' : cl.btn}" stroke="#161813" stroke-width="0.7"/>` +
      `<path d="M31,90 C32,87 40,92 55,95 C65,96 71,92 73.5,90 L76.5,102.5 C68,109 50,110 27.5,101 Z" fill="${cl.dark}" stroke="#141712" stroke-width="1.1"/>` +
      `<path d="M31,90 L57.5,97 L56,109 L27.5,101 Z" fill="${cl.main}" stroke="#141712" stroke-width="1"/>` +
      `<path d="M73.5,90 L76.5,102.5 L62,108.5 L62.5,96.5 Z" fill="${cl.dark}" stroke="#141712" stroke-width="1"/>` +
      `<line x1="57.5" y1="97" x2="62.5" y2="96.5" stroke="#111" stroke-width="1.2"/>` +
      `<circle cx="60" cy="99.2" r="1.35" fill="${rank.group === 'gen' ? '#f5cf5e' : cl.btn}"/>` +
      `<path d="M32,91 L56.5,97.6 M63.2,97 L73,91" fill="none" stroke="${rank.group === 'gen' ? '#ffd454' : cl.trim}" stroke-width="0.9" opacity="0.88"/>` +
      tabs + boards
    );
  }

  /* =========================================================
     军衔对应军帽（严丝合缝贴合 3/4 颅骨，无穿模）
     ========================================================= */

  function buildMilitaryHatSVG(cl, rank) {
    const { group, level } = rank;

    if (group === 'enlisted') {
      // 新兵：简洁船形野战帽（无檐，军服同色）
      return (
        `<path d="M25,35 C27,23 33,15 44,14 C56,13 70,15 80,21 C82,23 82,28 81,32 C66,28 45,29 27,37 Z" fill="${cl.main}" stroke="#151813" stroke-width="1.15"/>` +
        // 前折褶边
        `<path d="M24,36 C36,28 60,26 82,30 L80.5,35.5 C61,32 39,34 26.5,41 Z" fill="${cl.dark}" stroke="#141712" stroke-width="1.0"/>` +
        // 船形帽顶折痕
        `<path d="M34,19 Q56,16 76,23" fill="none" stroke="${cl.light}" stroke-width="1.4" opacity="0.45"/>` +
        // 简洁圆形帽徽
        `<circle cx="71.5" cy="27.2" r="2.3" fill="#c7c4b4" stroke="#1f231e" stroke-width="0.5"/>` +
        `<circle cx="71.5" cy="27.2" r="0.9" fill="#9c2228"/>`
      );
    }

    if (group === 'lt') {
      // 尉官（少/中/大尉）：银边挺括 M43 有檐野战帽（级别增加显示 1/2/3 道银微杠）
      let levelPip = '';
      for (let i = 0; i < level; i++) {
        levelPip += `<circle cx="${66.5 + i * 3.8}" cy="24.2" r="1.25" fill="#e5eef2" stroke="#222" stroke-width="0.35"/>`;
      }
      return (
        // 帽冠
        `<path d="M25,32 C26,18 41,11 63,13 C75,14 84,19 84,27 L82,32 C64,29 44,30 27,38 Z" fill="${cl.main}" stroke="#141712" stroke-width="1.2"/>` +
        // 银色冠顶滚边（尉官特征）
        `<path d="M26,27 C42,18 65,16 83,22" fill="none" stroke="#dce5ea" stroke-width="1.35" opacity="0.9"/>` +
        // 帽墙折边与双银前扣
        `<path d="M24,33 C42,27 65,26 83,29.5 L82,35.5 C64,33 43,34 26.5,41 Z" fill="${cl.dark}" stroke="#141712" stroke-width="1"/>` +
        `<circle cx="74" cy="30.8" r="1.35" fill="#dce5ea" stroke="#222" stroke-width="0.35"/>` +
        `<circle cx="74" cy="33.8" r="1.35" fill="#dce5ea" stroke="#222" stroke-width="0.35"/>` +
        // 短挺帽檐（3/4 透视向前伸出）
        `<path d="M49,33.5 C64,30 81,30.5 93,36 C86,40 68,40.5 52,37 Z" fill="${cl.dark}" stroke="#111" stroke-width="1.05"/>` +
        `<path d="M54,34 C68,31.5 81,32 90,35.6" fill="none" stroke="${cl.light}" stroke-width="0.9" opacity="0.5"/>` +
        levelPip
      );
    }

    if (group === 'maj') {
      // 校官（少/中/大校）：高顶银金滚边大檐军官帽 + 银白双股帽绳 + 盾形银金帽徽
      let badgeDots = '';
      for (let i = 0; i < level; i++) {
        badgeDots += `<circle cx="${66.5 + i * 3.5}" cy="29.8" r="1.15" fill="#ffd454"/>`;
      }
      return (
        // 挺拔高顶马鞍式帽冠
        `<path d="M19,27 C20,16 32,9 58,9 C78,9 90,14 91,23 C91,26 86,29 82,31 L27,36 C22,34 19,31 19,27 Z" fill="${cl.main}" stroke="#131611" stroke-width="1.2"/>` +
        // 校官银色滚边
        `<path d="M19.5,27 C36,18 66,16 90.5,22" fill="none" stroke="#e8ede9" stroke-width="1.5"/>` +
        `<path d="M23,20 C40,12 68,11 86,16" fill="none" stroke="${cl.light}" stroke-width="1.8" opacity="0.4"/>` +
        // 深色帽墙
        `<path d="M26,33 C45,28 67,27 84,30 L83,36 C65,33 44,34 27,40 Z" fill="${cl.tab}" stroke="#111" stroke-width="1.05"/>` +
        // 亮银双股编织帽绳
        `<path d="M44,34 C58,30.5 72,30 84,32.5" fill="none" stroke="#e5eae7" stroke-width="2.1"/>` +
        `<path d="M44,34 C58,30.5 72,30 84,32.5" fill="none" stroke="#5f6661" stroke-width="1.2" stroke-dasharray="2.2 1.6"/>` +
        // 校官帽徽（金边银盾）
        `<path d="M68,18 L75,18 L74,23.5 L71.5,25.5 L69,23.5 Z" fill="#e5eae7" stroke="#c9a43d" stroke-width="0.9"/>` +
        `<circle cx="71.5" cy="21.2" r="1.2" fill="#9c2228"/>` +
        badgeDots +
        // 亮黑漆皮帽檐
        `<path d="M45,35 C60,30.5 79,30.8 95,36.2 C87,41.2 67,41.5 49,38 Z" fill="#17191c" stroke="#0b0c0e" stroke-width="1.1"/>` +
        `<path d="M51,35.2 C66,32.2 80,32.6 91,36.0" fill="none" stroke="#6c757d" stroke-width="1.0" opacity="0.6"/>`
      );
    }

    // 将官（少/中/大将）：威严红帽箍 + 金线滚边高顶大檐帽 + 金编帽绳 + 金色橡叶帽徽 + 级星
    let gStars = '';
    for (let i = 0; i < level; i++) {
      gStars += pipStar(63.5 + i * 4.5, 29.8, 1.55, '#fff3bf', '#5c4108', 0.35);
    }
    return (
      // 超挺拔高顶帽冠
      `<path d="M17,26 C18,14 32,7 59,7 C80,7 92,13 93,22 C93,26 87,29 82,31 L26,36 C21,34 17,30 17,26 Z" fill="${cl.main}" stroke="#121410" stroke-width="1.2"/>` +
      // 将官金边滚线
      `<path d="M17.8,26 C35,17 67,15 92.2,21" fill="none" stroke="#ffd454" stroke-width="1.8"/>` +
      `<path d="M23,18.5 C42,10.5 69,9.5 87,15" fill="none" stroke="${cl.light}" stroke-width="1.9" opacity="0.4"/>` +
      // 标志性深红将官帽箍
      `<path d="M26,32.5 C45,27.5 67,26.5 84.5,29.5 L83.5,35.8 C65,33 44,34 27,40 Z" fill="#9c1f26" stroke="#24090b" stroke-width="1.05"/>` +
      // 亮金粗编帽绳
      `<path d="M43,33.8 C58,30.0 73,29.5 84.5,32.2" fill="none" stroke="#ffd454" stroke-width="2.5"/>` +
      `<path d="M43,33.8 C58,30.0 73,29.5 84.5,32.2" fill="none" stroke="#7d590a" stroke-width="1.2" stroke-dasharray="2.4 1.6"/>` +
      // 金色橡叶翼形将官帽徽
      `<path d="M62,21 C65,17 70,17 72,18 C75,17 79,17 82,21 C78,24 75,24.5 72,26 C69,24.5 66,24 62,21 Z" fill="#ffd454" stroke="#5e4308" stroke-width="0.7"/>` +
      `<circle cx="72" cy="21" r="2.0" fill="#9c1f26" stroke="#fff2b5" stroke-width="0.5"/>` +
      gStars +
      // 漆皮亮面大檐 + 金檐边装饰
      `<path d="M43,35.2 C59,30.2 80,30.5 97,36.4 C88,41.8 66,42.2 48,38.4 Z" fill="#141619" stroke="#090a0c" stroke-width="1.1"/>` +
      `<path d="M48,37.8 C66,41.0 85,40.8 95,36.6" fill="none" stroke="#e5b83e" stroke-width="0.85" opacity="0.85"/>` +
      `<path d="M51,35.0 C67,31.8 81,32.2 92,35.8" fill="none" stroke="#858f99" stroke-width="1.1" opacity="0.65"/>`
    );
  }

  /* =========================================================
     SVG 四分之三侧脸头像总装（无背景圆圈）
     ========================================================= */

  function buildPortraitSVG(dna, idx, opts = {}) {
    renderSeq++;
    const uid = `p${idx}_${renderSeq}`;
    const bg = BACKGROUNDS[dna.bg];
    const sk = SKINS[dna.skin];
    const hr = HAIRS[dna.hair];
    const cl = UNIFORMS[opts.uniformIdx ?? dna.uniform ?? 0];
    const eyeC = EYES[dna.eye];
    const rank = RANKS[opts.rankId ?? dna.rankId ?? 0];
    const withHat = opts.showHat ?? true;

    const flip = opts.flip !== undefined ? opts.flip : !!dna.randFlip;

    const faceD = [
      'M36,44 C36,24 67,19 79,34 C81,38 82,42 82,46 C84.5,51 85,57 83,63 C81,71 78,80 72.5,85.5 C64,88.5 50,86.5 43,79 C38,73.5 36,65 36,56 Z',
      'M35,44 C35,24 68,19 80,34 C82,38 83,42 83,46 C85.8,51 86,58 84,64 C82.5,72 80,80.5 74,85 C65,88.5 49,87.5 42,81 C37,75 35,66 35,56 Z',
      'M37,44 C37,24 66,19 78,34 C80,38 81,42 81,46 C83.2,51 83,57 81.5,63 C79.5,72 76.5,82 71,87.5 C63,90 50,86.5 44,79 C39,73 37,64 37,56 Z',
      'M35.5,44 C35.5,24 67,19 79.5,34 C81.5,38 82.5,42 82.5,46 C85,51 85.2,57 83.8,63 C82,71 78.5,79.5 72.5,84.5 C63.5,88.5 49,86 42.5,78.5 C37.5,72.5 35.5,65 35.5,56 Z'
    ][dna.face];

    const nosePath = dna.nose === 0
      ? `M73,47 C75.5,52 79,57.5 85,61.5 C86.2,62.3 85.6,64.2 83.5,64.6 L73,66`
      : dna.nose === 1
      ? `M72.8,47 C76.8,51 82.5,55.5 86.2,60.8 C87,62 85.5,64 82.8,64.6 L72.5,66.2`
      : `M73,47 C75,52.5 78.5,58 84,61.8 C85.8,63 85.2,65.2 82.4,65.6 L72,66.5`;

    const noseFill = dna.nose === 1
      ? `M72,47 L73,66 L83,64.6 C85.5,64 87,62 86.2,60.8 C82.5,55.5 76.8,51 72.8,47 Z`
      : `M72,47 L73,66 L83.5,64.6 C85.8,64.2 86.2,62.3 85,61.5 C79,57.5 75.5,52 73,47 Z`;

    const eyeY = 50.8;
    const nearEye = `
      <path d="M49.5,${eyeY + 0.6} Q55.8,${eyeY - 3.6} 62.2,${eyeY + 0.2} Q55.8,${eyeY + 2.8} 49.5,${eyeY + 0.6} Z" fill="#f3f1ea"/>
      <circle cx="57.2" cy="${eyeY + 0.2}" r="2.45" fill="${eyeC}"/>
      <circle cx="57.5" cy="${eyeY + 0.2}" r="1.15" fill="#141414"/>
      <circle cx="56.5" cy="${eyeY - 0.6}" r="0.65" fill="#ffffff" opacity="0.88"/>
      <path d="M48.8,${eyeY + 0.3} Q55.8,${eyeY - 4.0} 62.8,${eyeY}" fill="none" stroke="${hr.dark}" stroke-width="1.35" stroke-linecap="round"/>
    `;
    const farEye = `
      <path d="M71.5,${eyeY - 0.2} Q75.8,${eyeY - 3.2} 79.6,${eyeY - 0.1} Q75.8,${eyeY + 2.1} 71.5,${eyeY - 0.2} Z" fill="#efece4"/>
      <circle cx="76.5" cy="${eyeY - 0.2}" r="2.0" fill="${eyeC}"/>
      <circle cx="76.8" cy="${eyeY - 0.2}" r="0.95" fill="#141414"/>
      <circle cx="75.9" cy="${eyeY - 0.85}" r="0.52" fill="#ffffff" opacity="0.82"/>
      <path d="M71,${eyeY - 0.4} Q75.8,${eyeY - 3.6} 80.1,${eyeY - 0.3}" fill="none" stroke="${hr.dark}" stroke-width="1.25" stroke-linecap="round"/>
    `;

    const browCol = hr.dark;
    const browStroke = dna.brow === 2 ? 2.8 : 2.1;
    let brows = '';
    if (dna.brow === 0) {
      brows = `<path d="M47.5,45.8 Q55.5,43.8 63.5,45.2" fill="none" stroke="${browCol}" stroke-width="${browStroke}" stroke-linecap="round"/>` +
              `<path d="M71.2,45.0 Q76.5,43.4 81.8,45.2" fill="none" stroke="${browCol}" stroke-width="${browStroke * 0.9}" stroke-linecap="round"/>`;
    } else if (dna.brow === 1) {
      brows = `<path d="M47.8,44.2 Q56,44.5 63.8,46.6" fill="none" stroke="${browCol}" stroke-width="${browStroke}" stroke-linecap="round"/>` +
              `<path d="M71.2,46.2 Q76.5,44.2 81.8,44.4" fill="none" stroke="${browCol}" stroke-width="${browStroke * 0.9}" stroke-linecap="round"/>`;
    } else if (dna.brow === 2) {
      brows = `<path d="M47.2,45.4 L63.5,45.0" fill="none" stroke="${browCol}" stroke-width="3.0" stroke-linecap="round"/>` +
              `<path d="M71.2,45.0 L81.8,45.2" fill="none" stroke="${browCol}" stroke-width="2.6" stroke-linecap="round"/>`;
    } else {
      brows = `<path d="M47.8,46.0 Q55,42.5 63.5,44.6" fill="none" stroke="${browCol}" stroke-width="${browStroke}" stroke-linecap="round"/>` +
              `<path d="M71.2,44.4 Q76.5,42.6 81.6,45.6" fill="none" stroke="${browCol}" stroke-width="${browStroke * 0.9}" stroke-linecap="round"/>`;
    }

    let mouth = '';
    if (dna.mouth === 0) {
      mouth = `<path d="M60.5,73.2 Q70,73.5 77.2,72.4" fill="none" stroke="${sk.deep}" stroke-width="1.65" stroke-linecap="round"/>` +
              `<path d="M63,71.8 Q69.5,71.1 75.5,71.6" fill="${sk.lip}" opacity="0.45"/>` +
              `<path d="M65,75.4 Q70.5,76.8 74.5,75.2" fill="${sk.lip}" opacity="0.5"/>`;
    } else if (dna.mouth === 1) {
      mouth = `<path d="M59.8,73.6 L77.6,72.6" fill="none" stroke="${sk.deep}" stroke-width="1.85" stroke-linecap="round"/>` +
              `<path d="M65.5,75.8 Q70,76.6 74,75.5" fill="none" stroke="${sk.shade}" stroke-width="1.0" stroke-linecap="round"/>`;
    } else if (dna.mouth === 2) {
      mouth = `<path d="M60.5,73.2 Q69.5,74.8 78.2,71.0" fill="none" stroke="${sk.deep}" stroke-width="1.6" stroke-linecap="round"/>` +
              `<path d="M64.5,75.6 Q70.2,77.2 75,74.9" fill="${sk.lip}" opacity="0.5"/>`;
    } else if (dna.mouth === 3) {
      mouth = `<path d="M61.2,72.8 Q69.5,73.0 76.8,72.2" fill="none" stroke="${sk.deep}" stroke-width="1.35" stroke-linecap="round"/>` +
              `<path d="M63,71.6 Q69.5,70.5 75.6,71.5 Q70,72.8 63,71.6 Z" fill="${sk.lip}" opacity="0.58"/>` +
              `<path d="M63.5,73.2 Q69.5,76.8 75.5,73.0 Q69.5,74.2 63.5,73.2 Z" fill="${sk.lip}" opacity="0.62"/>`;
    } else {
      mouth = `<path d="M60.8,74.0 Q69.5,71.8 77.2,73.2" fill="none" stroke="${sk.deep}" stroke-width="1.75" stroke-linecap="round"/>` +
              `<path d="M65,76.4 Q70,75.8 74,76.2" fill="none" stroke="${sk.shade}" stroke-width="0.95"/>`;
    }

    let ageLines = '';
    if (dna.age >= 1) {
      ageLines += `<path d="M53,36.5 Q66,35 76,37" fill="none" stroke="${sk.deep}" stroke-width="0.7" opacity="0.34"/>`;
      ageLines += `<path d="M64.5,64.5 Q60.5,68 57.5,73" fill="none" stroke="${sk.deep}" stroke-width="0.85" opacity="0.3"/>`;
    }
    if (dna.age === 2) {
      ageLines += `<path d="M54,32.5 Q65,31.2 75,33" fill="none" stroke="${sk.deep}" stroke-width="0.7" opacity="0.32"/>`;
      ageLines += `<path d="M47,51 L43.5,49.8 M47,52.8 L43.5,53.5" stroke="${sk.deep}" stroke-width="0.65" opacity="0.35"/>`;
      ageLines += `<path d="M51,55.2 Q56,56.5 60.5,55.0" fill="none" stroke="${sk.deep}" stroke-width="0.7" opacity="0.35"/>`;
    }

    let beard = '';
    if (dna.beard === 1) {
      beard = `<path d="M61.5,70.2 Q69.5,66.2 78.2,69.6 Q77.6,72.2 70,71.2 Q63.5,71.8 61.5,70.2 Z" fill="${hr.main}" stroke="${hr.dark}" stroke-width="0.6"/>`;
    } else if (dna.beard === 2) {
      beard = `<path d="M58.5,72.2 Q63,66.4 71,67.2 Q78,66.8 80.2,71.6 Q78.5,73.5 75.5,71.6 Q70.5,70.8 65.5,72.0 Q61.2,74.2 58.5,72.2 Z" fill="${hr.main}" stroke="${hr.dark}" stroke-width="0.7"/>`;
    } else if (dna.beard === 3) {
      beard = `<path d="M42.5,67 C45,74 47,80 56,84.5 C64,87.5 72.5,85.5 76.5,80.5 C79.5,76.5 81.5,71 82.2,66.5 L78,68 C73,66.8 65,67.5 60,70 C54,68.5 48,65.5 42.5,67 Z" fill="${hr.dark}" opacity="0.22"/>`;
    } else if (dna.beard === 4) {
      beard = `<path d="M41.5,65 C43.5,73 46.5,80.5 55.5,85 C64,88 73,86 77.2,80.5 C80,76 82,70 82.8,65.5 L78,67.5 C72.5,66.2 64.5,67.2 59.5,69.8 C53,68.2 46.5,63.5 41.5,65 Z" fill="${hr.dark}" opacity="0.38"/>`;
    } else if (dna.beard === 5) {
      beard = `<path d="M36.5,58 C36,68 38.5,76.5 44.5,81.8 C52.5,88.5 66,90 74.5,85.8 C79.8,83 82.8,76 83.2,67.8 L79.8,67.8 C78,73.2 75.5,75.8 70,76.2 C63.5,76.5 59.5,74.2 58,72 C53,73.5 47.5,71.5 44,66.5 C42,63.5 40.5,60 39.5,56.5 Z" fill="${hr.main}" stroke="${hr.dark}" stroke-width="0.7"/>` +
              `<path d="M60.5,70.2 Q69.5,66.0 78.6,69.2 Q78.4,72.2 70,71.2 Q62.5,72.2 60.5,70.2 Z" fill="${hr.main}"/>` +
              `<path d="M42,74 Q56,85.5 74,83.5" fill="none" stroke="${hr.hi}" stroke-width="1.2" opacity="0.28"/>`;
    } else if (dna.beard === 6) {
      beard = `<path d="M60.8,70.0 Q69.5,66.4 78,69.2 Q77.6,71.6 70,70.8 Q63,71.8 60.8,70.0 Z" fill="${hr.main}"/>` +
              `<path d="M62.5,75.2 Q70.5,77.0 76.2,74.5 C76.6,80.5 75.2,85.2 71.2,87.4 C65.8,87.2 61.5,83.5 62.5,75.2 Z" fill="${hr.main}" stroke="${hr.dark}" stroke-width="0.6"/>`;
    } else if (dna.beard === 7) {
      beard = `<path d="M36.5,52 L42.5,53 C42.8,63 45.2,71 53.5,74.8 L51,78.5 C42.5,75.5 36.8,67.5 36.5,52 Z" fill="${hr.main}" stroke="${hr.dark}" stroke-width="0.6"/>`;
    }

    // 14 种男式发型
    let backHair = '', topHair = '';
    const hs = dna.hs;
    if (hs === 0) {
      backHair = `<path d="M26,56 C23,32 38,15 63,15 C78,16 84,26 83,35 L39,40 L37,58 L31,64 Z" fill="${hr.dark}"/>`;
      topHair = `<path d="M28,55 C25,31 40,16 63,16 C77,17 83,26 81,35 C74,29 60,26 48,31 C40,34 38,44 37,52 L34,54 L33,61 L29,61 Z" fill="${hr.main}" stroke="${hr.dark}" stroke-width="0.8"/><path d="M39,26 Q56,18 75,26" fill="none" stroke="${hr.hi}" stroke-width="2.2" opacity="0.5"/><path d="M51,21 L45,27" stroke="${hr.dark}" stroke-width="1.4"/>`;
    } else if (hs === 1) {
      backHair = `<path d="M28,54 C26,33 41,17 64,17 C77,18 82,27 81,34 L41,38 L37,54 Z" fill="${hr.dark}"/>`;
      topHair = `<path d="M30,51 C28,32 42,18 63,18 C75,19 80,26 79,33 C71,27 56,26 44,31 C39,34 38,42 37,49 Z" fill="${hr.main}" opacity="0.92"/><path d="M36,27 Q55,19 73,26" fill="none" stroke="${hr.hi}" stroke-width="1.6" opacity="0.4"/>`;
    } else if (hs === 2) {
      backHair = `<path d="M25,57 C22,31 38,15 64,15 C78,16 83,25 81,33 L39,38 L35,60 Z" fill="${hr.dark}"/>`;
      topHair = `<path d="M26,56 C23,30 39,15 63,16 C76,16 82,24 80,32 C72,26 57,26 45,30 C39,33 38,42 37,50 L32,60 Z" fill="${hr.main}" stroke="${hr.dark}" stroke-width="0.8"/><path d="M35,28 Q53,18 75,24 M32,35 Q50,24 68,26 M29,43 Q41,34 52,32" fill="none" stroke="${hr.hi}" stroke-width="1.5" opacity="0.55"/>`;
    } else if (hs === 3) {
      backHair = `<path d="M25,56 C21,30 36,14 62,15 C79,15 86,25 83,35 L38,39 L33,63 Z" fill="${hr.dark}"/>`;
      topHair = `<path d="M27,54 C22,36 29,22 44,17 C56,13 72,15 81,24 C85,29 84,36 78,36 C71,29 58,28 48,32 C41,35 38,43 37,52 L31,61 Z" fill="${hr.main}" stroke="${hr.dark}" stroke-width="0.8"/><path d="M38,24 Q46,17 55,21 Q65,16 74,23" fill="none" stroke="${hr.hi}" stroke-width="2" opacity="0.45"/>`;
    } else if (hs === 4) {
      backHair = `<path d="M24,58 C21,29 38,14 65,15 C80,15 86,25 83,34 L38,40 L34,63 Z" fill="${hr.dark}"/>`;
      topHair = `<path d="M26,57 C22,31 37,15 64,14 C79,14 86,23 82,34 C76,27 62,25 48,29 C40,32 37,43 36,52 L31,62 Z" fill="${hr.main}" stroke="${hr.dark}" stroke-width="0.8"/><path d="M40,22 Q60,15 79,23" fill="none" stroke="${hr.hi}" stroke-width="2.4" opacity="0.52"/>`;
    } else if (hs === 5) {
      backHair = `<path d="M27,58 C25,35 38,19 62,19 C75,20 80,26 78,31 L40,37 L36,60 Z" fill="${hr.dark}"/>`;
      topHair = `<path d="M28,57 C26,38 35,23 50,21 C45,28 43,36 42,46 L37,53 L32,60 Z" fill="${hr.main}" stroke="${hr.dark}" stroke-width="0.7"/><path d="M31,42 Q38,34 44,31" fill="none" stroke="${hr.hi}" stroke-width="1.4" opacity="0.4"/>`;
    } else if (hs === 6) {
      backHair = `<path d="M24,55 C21,31 35,15 62,15 C79,15 86,24 83,35 L38,40 L32,63 Z" fill="${hr.dark}"/>`;
      topHair = `<path d="M26,53 L24,41 L29,34 L28,27 L36,21 L44,16 L53,17 L62,14 L72,17 L82,20 L84,28 L81,35 C72,27 59,28 49,33 L42,37 L38,51 L31,61 Z" fill="${hr.main}" stroke="${hr.dark}" stroke-width="0.8"/><path d="M40,23 Q58,16 76,24" fill="none" stroke="${hr.hi}" stroke-width="1.8" opacity="0.45"/>`;
    } else if (hs === 7) {
      backHair = `<path d="M27,54 C25,31 40,16 63,16 C77,17 83,26 81,34 L39,39 L35,58 Z" fill="${hr.dark}"/>`;
      topHair = `<path d="M29,53 C27,32 41,17 63,18 C75,18 81,26 79,33 L73,29 L67,32 L60,29 L53,33 L46,30 L40,38 L37,51 L32,59 Z" fill="${hr.main}" stroke="${hr.dark}" stroke-width="0.75"/><path d="M42,24 Q58,17 73,24" fill="none" stroke="${hr.hi}" stroke-width="1.8" opacity="0.45"/>`;
    } else if (hs === 8) {
      backHair = `<path d="M25,57 C22,32 37,15 63,15 C78,16 84,26 83,35 L39,40 L34,62 Z" fill="${hr.dark}"/>`;
      topHair = `<path d="M27,56 C24,33 38,16 64,16 C78,17 84,26 82,35 C76,28 69,27 65,24 C57,28 45,30 39,37 L36,52 L31,61 Z" fill="${hr.main}" stroke="${hr.dark}" stroke-width="0.8"/><path d="M65,21 L64,29" stroke="${hr.dark}" stroke-width="1.3"/><path d="M36,28 Q49,19 62,22 M68,20 Q76,21 80,28" fill="none" stroke="${hr.hi}" stroke-width="1.7" opacity="0.48"/>`;
    } else if (hs === 9) {
      backHair = `<path d="M30,52 C29,34 42,19 63,19 C76,20 81,27 80,33 L41,37 L37,52 Z" fill="${hr.dark}" opacity="0.72"/>`;
      topHair = `<path d="M32,50 C31,34 43,20 63,20 C75,21 79,27 78,33 C70,27 56,26 45,32 C39,35 37,43 36,49 Z" fill="${hr.main}" opacity="0.75"/><path d="M38,29 Q54,21 71,27" fill="none" stroke="${hr.hi}" stroke-width="1.2" opacity="0.35"/>`;
    } else if (hs === 10) {
      backHair = `<path d="M26,56 C23,31 38,16 63,16 C77,17 83,26 82,34 L38,40 L32,62 Z" fill="${hr.dark}"/>`;
      topHair = `<path d="M28,55 C25,31 39,17 62,17 C76,17 84,23 84,30 C77,25 65,24 53,27 C42,30 39,40 37,51 L31,61 Z" fill="${hr.main}" stroke="${hr.dark}" stroke-width="0.8"/><path d="M38,27 Q58,16 79,24" fill="none" stroke="${hr.hi}" stroke-width="2" opacity="0.5"/>`;
    } else if (hs === 11) {
      backHair = `<path d="M26,58 C24,35 39,18 63,18 C75,19 80,25 79,30 L40,36 L34,62 Z" fill="${hr.dark}"/>`;
      topHair = `<path d="M27,57 C25,37 36,21 55,19 C64,18 73,21 79,28 C71,23 58,23 47,29 C41,33 39,42 37,52 L31,62 Z" fill="${hr.main}" stroke="${hr.dark}" stroke-width="0.8"/><path d="M33,37 Q46,24 67,22" fill="none" stroke="${hr.hi}" stroke-width="1.6" opacity="0.45"/>`;
    } else if (hs === 12) {
      backHair = `<path d="M27,55 C25,32 39,16 63,16 C77,17 82,25 81,34 L39,39 L35,58 Z" fill="${hr.dark}"/>`;
      topHair = `<path d="M28,53 C26,33 40,17 63,17 C76,18 82,25 80,33 C72,28 57,26 45,32 C39,35 37,43 36,51 L33,57 Z" fill="${hr.main}" stroke="${hr.dark}" stroke-width="0.75"/><path d="M30,44 L36,42 M29,48 L35,47 M30,52 L34,51" stroke="${hr.dark}" stroke-width="0.9" opacity="0.5"/><path d="M39,25 Q57,17 75,25" fill="none" stroke="${hr.hi}" stroke-width="1.8" opacity="0.48"/>`;
    } else {
      backHair = `<path d="M24,57 C21,31 36,15 63,15 C79,15 86,25 83,35 L38,40 L32,64 Z" fill="${hr.dark}"/>`;
      topHair = `<path d="M27,56 C23,35 31,20 48,16 C64,13 78,18 83,27 C84,31 82,36 77,35 C70,29 62,32 55,28 C47,33 39,36 37,51 L31,62 Z" fill="${hr.main}" stroke="${hr.dark}" stroke-width="0.8"/><path d="M36,27 Q52,15 74,23" fill="none" stroke="${hr.hi}" stroke-width="2" opacity="0.42"/>`;
    }

    if (dna.templeGrey && dna.hair !== 8) {
      topHair += `<path d="M34,46 L37.5,45 L37.5,56 L33.5,57 Z" fill="#b7b5ae" opacity="0.58"/>`;
    }

    let accSVG = '';
    if (dna.acc === 1) {
      accSVG =
        `<circle cx="56" cy="50.8" r="7.2" fill="rgba(210,235,245,0.08)" stroke="#c7b273" stroke-width="1.2"/>` +
        `<circle cx="76" cy="50.5" r="5.8" fill="rgba(210,235,245,0.08)" stroke="#c7b273" stroke-width="1.15"/>` +
        `<path d="M63.2,50.5 Q66.8,48.8 70.2,50.3" fill="none" stroke="#c7b273" stroke-width="1.15"/>` +
        `<line x1="36" y1="53.5" x2="48.8" y2="50.8" stroke="#c7b273" stroke-width="1.05"/>`;
    } else if (dna.acc === 2) {
      accSVG =
        `<rect x="48.5" y="45" width="15" height="10.5" rx="2.5" fill="rgba(200,225,235,0.08)" stroke="#1f1e1c" stroke-width="1.7"/>` +
        `<rect x="70.2" y="45" width="11.5" height="10" rx="2.5" fill="rgba(200,225,235,0.08)" stroke="#1f1e1c" stroke-width="1.6"/>` +
        `<line x1="63.5" y1="49" x2="70.2" y2="49" stroke="#1f1e1c" stroke-width="1.8"/>` +
        `<line x1="36" y1="53" x2="48.5" y2="48.8" stroke="#1f1e1c" stroke-width="1.7"/>`;
    } else if (dna.acc === 3) {
      accSVG = `<path d="M51,60.5 L57,68.5" stroke="#b56760" stroke-width="1.3" stroke-linecap="round" opacity="0.72"/>` +
               `<path d="M50.5,61 L56.5,69" stroke="${sk.hi}" stroke-width="0.6" stroke-linecap="round" opacity="0.45"/>`;
    }

    const earSVG =
      `<path d="M35.5,50 C30.5,48.5 28.5,56 31.2,63.2 C33,67.5 36.8,67.5 38.2,64" fill="${sk.base}" stroke="${sk.deep}" stroke-width="0.9"/>` +
      `<path d="M34.8,54 C32.2,54.2 31.8,59 34,62" fill="none" stroke="${sk.shade}" stroke-width="1.1" stroke-linecap="round"/>`;

    // 戴帽时自动裁剪发顶，避免任何发型从军帽边缘穿模
    const hairClipAttr = withHat ? ` clip-path="url(#${uid}_uhat)"` : '';
    const hatSVG = withHat ? buildMilitaryHatSVG(cl, rank) : '';

    return `<svg viewBox="0 0 120 120" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="${uid}_bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${bg[0]}"/>
          <stop offset="100%" stop-color="${bg[1]}"/>
        </linearGradient>
        <linearGradient id="${uid}_sk" x1="1" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${sk.hi}"/>
          <stop offset="52%" stop-color="${sk.base}"/>
          <stop offset="100%" stop-color="${sk.shade}"/>
        </linearGradient>
        <linearGradient id="${uid}_nk" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="${sk.deep}"/>
          <stop offset="38%" stop-color="${sk.shade}"/>
          <stop offset="100%" stop-color="${sk.base}"/>
        </linearGradient>
        <clipPath id="${uid}_uhat">
          <path d="M0,38 C28,33 58,31 92,33 L120,35 L120,120 L0,120 Z"/>
        </clipPath>
      </defs>

      <!-- 干净背景（无圆圈） -->
      <g class="layer-bg">
        <rect width="120" height="120" fill="url(#${uid}_bg)"/>
      </g>

      <g ${flip ? 'transform="scale(-1,1) translate(-120,0)"' : ''}>
        <g class="layer-back-hair"${hairClipAttr}>${backHair}</g>

        <g class="layer-neck-collar">
          <path d="M37,71 L69,75 L70,108 L34,108 Z" fill="url(#${uid}_nk)" stroke="${sk.deep}" stroke-width="0.7"/>
          <path d="M39,77 C48,88 64,90 70,84 L70,91 C61,95 45,93 38,83 Z" fill="rgba(35,18,12,0.28)"/>
          ${buildMilitaryUniformSVG(cl, opts.uniformStyle ?? dna.uniformStyle ?? 'tunic', rank)}
        </g>

        <g class="layer-head">
          <path d="${faceD}" fill="url(#${uid}_sk)" stroke="${sk.deep}" stroke-width="0.9"/>
          <path d="M36,46 C36,64 38,73.5 44,79.5 C48,83.5 55,86 61,87 C51,83 45,74 44.5,60 C44,51 45,45 48,40 L37,43 Z" fill="${sk.shade}" opacity="0.34"/>
          <ellipse cx="68" cy="36" rx="11" ry="6" fill="${sk.hi}" opacity="0.34"/>
          <ellipse cx="73" cy="60" rx="6" ry="3.2" fill="${sk.hi}" opacity="0.22"/>
          ${earSVG}
        </g>

        <g class="layer-face">
          ${ageLines}
          ${brows}
          ${nearEye}
          ${farEye}
          <path d="${noseFill}" fill="url(#${uid}_sk)"/>
          <path d="${nosePath}" fill="none" stroke="${sk.deep}" stroke-width="1.15" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M73,65.6 Q79,66.4 83.2,64.8 L74,63.2 Z" fill="${sk.deep}" opacity="0.34"/>
          <ellipse cx="78.8" cy="63.6" rx="1.6" ry="0.9" fill="${sk.deep}" opacity="0.65"/>
          ${mouth}
          ${beard}
          ${accSVG}
        </g>

        <g class="layer-hair"${hairClipAttr}>${topHair}</g>

        <g class="layer-hat-slot">${hatSVG}</g>
      </g>

      <rect x="0.5" y="0.5" width="119" height="119" fill="none" stroke="rgba(0,0,0,0.28)" stroke-width="1"/>
    </svg>`;
  }

  /* =========================================================
     状态与交互控制
     ========================================================= */
  let dnas = [];

  /* ===== 军衔由击破数 td 派生(与 zhanyi.txt 一致: 少尉3/中尉6/大尉9/少校12/中校15/大校18/少将21/中将24/大将27) ===== */
  const TD_THRESHOLDS = [0, 3, 6, 9, 12, 15, 18, 21, 24, 27]; // 与 data/军衔.csv 及 campaign.js RANK_TD 一致
  function rankIdFromTd(td) {
    let id = 0;
    for (let i = 0; i < TD_THRESHOLDS.length; i++) if ((+td || 0) >= TD_THRESHOLDS[i]) id = i;
    return id;
  }
  function rankNameFromTd(td) { return RANKS[rankIdFromTd(td)].name; }

  /* ===== 按姓名/id 种子的确定性 DNA(同一人每次同一张脸) ===== */
  function hashSeed(s) {
    s = String(s == null ? 'crew' : s);
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function crewDNA(seed) {
    const rnd = mulberry32(hashSeed(seed));
    const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
    return {
      bg: ri(0, BACKGROUNDS.length - 1), skin: ri(0, SKINS.length - 1), hair: ri(0, HAIRS.length - 1),
      eye: ri(0, EYES.length - 1), hs: ri(0, 13), beard: ri(0, 7), face: ri(0, 3), nose: ri(0, 2),
      brow: ri(0, 3), mouth: ri(0, 4), age: ri(0, 2),
      acc: rnd() < 0.2 ? ri(1, 3) : 0, templeGrey: rnd() < 0.14, randFlip: rnd() < 0.5,
      uniform: ri(0, UNIFORMS.length - 1), rankId: 0
    };
  }
  const GROUP_UNIFORM = { enlisted: 0, lt: 3, maj: 4, gen: 1 }; // 新兵野战灰绿/尉官卡其沙黄/校官海军蓝/将官装甲黑(UNIFORMS下标)
  function ensureDNA(person) {
    if (!person.dna) person.dna = crewDNA(person.seed ?? person.name ?? 'crew');
    return person.dna;
  }
  function portraitSVG(person, idx) {
    const td = +person.td || 0;
    const dna = person.dna || ensureDNA(person); // 首次渲染即把DNA写回人物对象, 保存时连头像一起存
    const rankId = rankIdFromTd(td);
    return buildPortraitSVG(dna, idx || 0, { rankId, flip: false, uniformIdx: person.uniformIdx ?? GROUP_UNIFORM[RANKS[rankId].group] });
  }

  /* ===== 人物卡片模板: 左头像+姓名/军衔, 右侧上二下二四竖条(hr/ag/es/td), hover 竖条显示中文名+数值 ===== */
  function crewCardHTML(person, widthPx) {
    const td = Math.max(0, Math.round(+person.td || 0));
    const hr = Math.max(0, Math.min(100, Math.round(+person.hr || 0)));
    const ag = Math.max(0, Math.min(100, Math.round(+person.ag || 0)));
    const es = Math.max(0, Math.min(100, Math.round(+person.es || 0)));
    const rank = rankNameFromTd(td);
    const small = (widthPx || 180) < 150; // 小于150px不显示姓名, 改由头像悬停提示
    const bar = (label, cn, val, pct) =>
      `<div class="crew-attr" data-tip="${cn}：${val}"><div class="crew-bar"><i style="height:${Math.max(0, Math.min(100, pct))}%"></i></div><span>${label}</span></div>`;
    return `<div class="crew-card" style="--cw:${widthPx || 180}px">` +
      `<div class="crew-left"><div class="crew-portrait" data-tip="${small ? `${person.name || ''} · 军衔：${rank}` : `军衔：${rank}`}"><span class="crew-face">${portraitSVG(person)}</span></div>` +
      `${small ? '' : `<div class="crew-name" style="font-size:${Math.min(.95, +(5.8 / Math.max(1, [...(person.name || '')].reduce((s, ch) => s + (ch.codePointAt(0) > 255 ? 1 : ch === ' ' ? .3 : .55), 0))).toFixed(2))}em">${person.name || ''}</div>`}</div>` +
      `<div class="crew-attrs">` +
      `<div class="crew-attrrow">${bar('hr', '射击精度', hr, hr)}${bar('ag', '反应速度', ag, ag)}</div>` +
      `<div class="crew-attrrow">${bar('es', '健壮强度', es, es)}${bar('td', '击破数量', td, td / 27 * 100)}</div>` +
      `</div></div>`;
  }

  window.CrewAvatar = { RANKS, rankIdFromTd, rankNameFromTd, crewDNA, ensureDNA, portraitSVG, crewCardHTML };
})();
