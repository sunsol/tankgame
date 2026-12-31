/* 坦克侧视图生成(自《坦克.html》抽取): window.TankSVG = {TANKS, wrapSVG(tank,flip), byName(name)} */
(() => {
  'use strict';
  const C = {
    // 德军：灰黑(全时期统一, 深浅变化保留迷彩块区分)
    deGray: '#4b5057', deGrayD: '#2f3339', deGrayL: '#686f78',
    deYel: '#454a51', deYelD: '#2b2f34', deYelL: '#5f666f',
    deGreen: '#3b4148', deBrown: '#343a40',
    // 英军：沙黄(全时期统一)
    ukSand: '#bda373', ukSandD: '#8a734b', ukSandL: '#d4bd8e',
    ukGrn: '#bda373', ukGrnD: '#8a734b', ukGrnL: '#d4bd8e',
    // 美军：橄榄绿 OD
    usOd: '#5f6f42', usOdD: '#3f4c2c', usOdL: '#7d8f5c',
    // 履带与金属暗部
    trk: '#1c1d1a', trkRim: '#32342f', steel: '#2e312d',
    dark: '#141612', stroke: '#121410'
  };

  // 基础绘图积木
  const shadow = (cx, rx) => `<ellipse cx="${cx}" cy="88.5" rx="${rx}" ry="3.2" fill="rgba(0,0,0,0.52)"/>`;

  const wheel = (cx, cy, r, rim = '#595f52', hub = '#262923') =>
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#1b1c18" stroke="#0d0e0b" stroke-width="0.9"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${Math.max(1.2, r * 0.72)}" fill="${rim}" stroke="#1c1f1a" stroke-width="0.7"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${Math.max(0.8, r * 0.28)}" fill="${hub}"/>`;

  const sprocket = (cx, cy, r, col = '#4a4f44') =>
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${col}" stroke="#111" stroke-width="1"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${r * 0.5}" fill="#222520"/>` +
    `<circle cx="${cx}" cy="${cy}" r="${r * 0.2}" fill="#707569"/>`;

  const belt = (x1, x2, yTop, yBot = 87.5, r = 6) =>
    `<rect x="${x1}" y="${yTop}" width="${x2 - x1}" height="${yBot - yTop}" rx="${r}" fill="${C.trk}" stroke="${C.dark}" stroke-width="1.4"/>` +
    `<rect x="${x1 + 2}" y="${yTop + 1.5}" width="${x2 - x1 - 4}" height="${yBot - yTop - 3}" rx="${Math.max(2, r - 1.5)}" fill="#262823" opacity="0.5"/>`;

  const barrel = (x, y, len, h, fill = '#4d5248', muzzle = 'none') => {
    let m = '';
    if (muzzle === 'ball') {
      m = `<rect x="${x + len - 1}" y="${y - h * 0.45}" width="5" height="${h * 1.9}" rx="1.6" fill="#2b2e28" stroke="#111" stroke-width="0.9"/>`;
    } else if (muzzle === 'double') {
      m = `<rect x="${x + len - 1}" y="${y - h * 0.42}" width="7" height="${h * 1.84}" rx="1.2" fill="#2a2d27" stroke="#111" stroke-width="0.9"/>` +
          `<line x1="${x + len + 2.5}" y1="${y - h * 0.3}" x2="${x + len + 2.5}" y2="${y + h * 1.3}" stroke="#111" stroke-width="1.2"/>`;
    } else if (muzzle === 'heavy') {
      m = `<rect x="${x + len - 1}" y="${y - h * 0.48}" width="8.5" height="${h * 1.96}" rx="1.4" fill="#262824" stroke="#0d0e0b" stroke-width="1"/>` +
          `<line x1="${x + len + 3.2}" y1="${y - h * 0.35}" x2="${x + len + 3.2}" y2="${y + h * 1.35}" stroke="#0d0e0b" stroke-width="1.3"/>`;
    } else if (muzzle === 'british') {
      m = `<rect x="${x + len - 1}" y="${y - h * 0.48}" width="6.5" height="${h * 1.96}" rx="1.4" fill="#272a24" stroke="#10120e" stroke-width="0.9"/>` +
          `<rect x="${x + len + 1.5}" y="${y - h * 0.25}" width="1.6" height="${h * 1.5}" fill="#111"/>`;
    } else if (muzzle === 'fume') {
      // 百夫长 20 磅抽烟器
      m = `<rect x="${x + len * 0.42}" y="${y - h * 0.4}" width="${len * 0.18}" height="${h * 1.8}" rx="1.4" fill="#3a3f34" stroke="#111" stroke-width="0.8"/>`;
    }
    return `<rect x="${x}" y="${y}" width="${len}" height="${h}" rx="0.6" fill="${fill}" stroke="#121410" stroke-width="0.9"/>` +
           `<rect x="${x + 1}" y="${y + 0.5}" width="${len - 2}" height="${Math.max(0.8, h * 0.3)}" fill="rgba(255,255,255,0.22)"/>` + m;
  };

  // 铁十字（德军简洁几何识别）
  const cross = (x, y, s = 3.2) =>
    `<g transform="translate(${x},${y})">` +
    `<rect x="${-s}" y="${-s}" width="${s * 2}" height="${s * 2}" fill="#111" opacity="0.22"/>` +
    `<rect x="${-s * 0.3}" y="${-s}" width="${s * 0.6}" height="${s * 2}" fill="#f0eee0"/>` +
    `<rect x="${-s}" y="${-s * 0.3}" width="${s * 2}" height="${s * 0.6}" fill="#f0eee0"/>` +
    `<rect x="${-s * 0.16}" y="${-s * 0.86}" width="${s * 0.32}" height="${s * 1.72}" fill="#161616"/>` +
    `<rect x="${-s * 0.86}" y="${-s * 0.16}" width="${s * 1.72}" height="${s * 0.32}" fill="#161616"/>` +
    `</g>`;

  // 美军白星
  const usStar = (x, y, r = 3.6) => {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const ang = -Math.PI / 2 + i * Math.PI / 5;
      const rad = i % 2 === 0 ? r : r * 0.42;
      pts.push(`${(x + Math.cos(ang) * rad).toFixed(1)},${(y + Math.sin(ang) * rad).toFixed(1)}`);
    }
    return `<polygon points="${pts.join(' ')}" fill="#f2efe0" opacity="0.9"/>`;
  };

  // 英军简洁标识（红白红闪烁条）
  const ukFlash = (x, y) =>
    `<rect x="${x}" y="${y}" width="2.4" height="5" fill="#c73c3c"/>` +
    `<rect x="${x + 2.4}" y="${y}" width="2.4" height="5" fill="#f0ece0"/>` +
    `<rect x="${x + 4.8}" y="${y}" width="2.4" height="5" fill="#c73c3c"/>`;

  // 美军 VVSS 双轮转向架
  const vvss = (cx, yBottom = 87.5, rim = '#545d44', scale = 1) => {
    const r = 4.6 * scale;
    const dx = 6.2 * scale;
    return `<polygon points="${cx - dx - 2},${yBottom - r - 6 * scale} ${cx + dx + 2},${yBottom - r - 6 * scale} ${cx + dx - 1},${yBottom - r} ${cx - dx + 1},${yBottom - r}" fill="#32382b" stroke="#111" stroke-width="0.9"/>` +
           wheel(cx - dx, yBottom - r - 0.3, r, rim) +
           wheel(cx + dx, yBottom - r - 0.3, r, rim) +
           `<rect x="${cx - 2.6 * scale}" y="${yBottom - r - 8.5 * scale}" width="${5.2 * scale}" height="${3.8 * scale}" fill="#464f3c" stroke="#111" stroke-width="0.7"/>`;
  };

  // 迷彩斑块
  const camoBand = (pathD, color, op = 0.55) => `<path d="${pathD}" fill="${color}" opacity="${op}"/>`;

  // 35 型坦克完整定义
  const TANKS = [
    /* ===================== 德国（18型） ===================== */
    {
      id: 'pz4d', name: '4号D型', en: 'Panzer IV Ausf. D', nat: 'de', role: 'med',
      gun: '75mm L/24', weight: '20t', year: '1939',
      cue: '短粗 75mm 榴弹炮（无制退器），方正高炮塔带尾箱，8个小负重轮。',
      svg: () => {
        const b = C.deGray, d = C.deGrayD, l = C.deGrayL;
        return shadow(78, 56) +
          belt(24, 132, 68, 87.5, 6) +
          sprocket(125, 74, 5.8, d) + wheel(31, 74, 5, d) +
          [40,51,62,73,84,95,106,116].map(x => wheel(x, 82.8, 4.1, l)).join('') +
          [48,70,92,112].map(x => wheel(x, 71.5, 2.2, d)).join('') +
          `<polygon points="22,68 25,58 122,58 130,63 132,68" fill="${b}" stroke="${C.stroke}" stroke-width="1.3"/>` +
          `<rect x="28" y="61" width="94" height="3.5" fill="${d}" opacity="0.75"/>` +
          // 阶梯式驾驶员前甲
          `<rect x="106" y="54" width="16" height="8" fill="${b}" stroke="${C.stroke}" stroke-width="1.1"/>` +
          `<rect x="52" y="38" width="48" height="20" rx="1.5" fill="${b}" stroke="${C.stroke}" stroke-width="1.3"/>` +
          `<rect x="44" y="42" width="9" height="12" rx="1" fill="${d}" stroke="${C.stroke}" stroke-width="1"/>` +
          `<rect x="61" y="32" width="12" height="6" rx="1" fill="${d}" stroke="${C.stroke}" stroke-width="1"/>` +
          `<rect x="98" y="42" width="8" height="12" fill="${d}" stroke="${C.stroke}" stroke-width="1"/>` +
          cross(38, 63, 2.7) + cross(76, 48, 3) +
          barrel(105, 45.8, 22, 4.2, d, 'none');
      }
    },
    {
      id: 'stug3e', name: '3号突击炮E型', en: 'StuG III Ausf. E', nat: 'de', role: 'td',
      gun: '75mm L/24', weight: '22t', year: '1941',
      cue: '极低矮无炮塔封闭战斗室，早期短粗 75mm L/24 炮，6个中型负重轮。',
      svg: () => {
        const b = C.deGray, d = C.deGrayD, l = C.deGrayL;
        return shadow(78, 55) +
          belt(25, 131, 68, 87.5, 6) +
          sprocket(124, 74, 5.8, d) + wheel(32, 74, 5, d) +
          [44,58,72,86,100,114].map(x => wheel(x, 81.8, 5.2, l)).join('') +
          [53,77,102].map(x => wheel(x, 71.2, 2.1, d)).join('') +
          `<polygon points="24,68 27,59 124,59 131,68" fill="${b}" stroke="${C.stroke}" stroke-width="1.3"/>` +
          // 矮扁战斗室
          `<polygon points="48,59 54,44 106,44 114,59" fill="${b}" stroke="${C.stroke}" stroke-width="1.3"/>` +
          `<polygon points="103,46 112,57 104,57" fill="${d}" opacity="0.6"/>` +
          `<rect x="66" y="40" width="9" height="4" fill="${d}" stroke="${C.stroke}" stroke-width="0.9"/>` +
          `<rect x="108" y="48" width="6" height="8" fill="${d}" stroke="${C.stroke}" stroke-width="0.9"/>` +
          cross(76, 52, 2.8) +
          barrel(113, 49.5, 22, 4.2, d, 'none');
      }
    },
    {
      id: 'pz3g', name: '3号G型', en: 'Panzer III Ausf. G', nat: 'de', role: 'med',
      gun: '50mm L/42', weight: '20.3t', year: '1940',
      cue: '紧凑3号车体（6轮），短 50mm 主炮与内防盾，车长圆塔略高于炮塔顶。',
      svg: () => {
        const b = C.deGray, d = C.deGrayD, l = C.deGrayL;
        return shadow(78, 54) +
          belt(26, 130, 68, 87.5, 6) +
          sprocket(123, 74, 5.7, d) + wheel(33, 74, 4.9, d) +
          [44,58,72,86,100,114].map(x => wheel(x, 81.8, 5.2, l)).join('') +
          [53,77,101].map(x => wheel(x, 71.2, 2.1, d)).join('') +
          `<polygon points="24,68 27,57 122,57 129,68" fill="${b}" stroke="${C.stroke}" stroke-width="1.3"/>` +
          `<rect x="101" y="53" width="16" height="6" fill="${b}" stroke="${C.stroke}" stroke-width="1.1"/>` +
          `<polygon points="56,57 59,39 101,39 104,57" fill="${b}" stroke="${C.stroke}" stroke-width="1.3"/>` +
          `<rect x="63" y="32" width="12" height="7" rx="1.2" fill="${d}" stroke="${C.stroke}" stroke-width="1"/>` +
          `<rect x="100" y="43" width="6" height="10" fill="${d}" stroke="${C.stroke}" stroke-width="0.9"/>` +
          cross(40, 62.5, 2.6) + cross(78, 48, 2.8) +
          barrel(105, 46.5, 34, 3.1, d, 'none');
      }
    },
    {
      id: 'stug3f', name: '3号突击炮F型', en: 'StuG III Ausf. F', nat: 'de', role: 'td',
      gun: '75mm L/43', weight: '23.2t', year: '1942',
      cue: '同3突低矮车体，但换装细长 75mm L/43 主炮并配早期球形制退器。',
      svg: () => {
        const b = C.deGray, d = C.deGrayD, l = C.deGrayL;
        return shadow(78, 55) +
          belt(25, 131, 68, 87.5, 6) +
          sprocket(124, 74, 5.8, d) + wheel(32, 74, 5, d) +
          [44,58,72,86,100,114].map(x => wheel(x, 81.8, 5.2, l)).join('') +
          [53,77,102].map(x => wheel(x, 71.2, 2.1, d)).join('') +
          `<polygon points="24,68 27,59 124,59 131,68" fill="${b}" stroke="${C.stroke}" stroke-width="1.3"/>` +
          `<polygon points="48,59 54,43 107,43 114,59" fill="${b}" stroke="${C.stroke}" stroke-width="1.3"/>` +
          `<rect x="65" y="39" width="10" height="4" fill="${d}" stroke="${C.stroke}" stroke-width="0.9"/>` +
          `<rect x="108" y="47" width="7" height="9" fill="${d}" stroke="${C.stroke}" stroke-width="0.9"/>` +
          cross(76, 51, 2.8) +
          barrel(114, 49.6, 52, 3.2, d, 'ball');
      }
    },
    {
      id: 'pz3j', name: '3号J型', en: 'Panzer III Ausf. J', nat: 'de', role: 'med',
      gun: '50mm L/60', weight: '22.3t', year: '1942',
      cue: '6轮3号底盘，炮盾加厚外凸，换装明显更长的 50mm L/60 细长炮管。',
      svg: () => {
        const b = C.deGray, d = C.deGrayD, l = C.deGrayL;
        return shadow(78, 54) +
          belt(26, 130, 68, 87.5, 6) +
          sprocket(123, 74, 5.7, d) + wheel(33, 74, 4.9, d) +
          [44,58,72,86,100,114].map(x => wheel(x, 81.8, 5.2, l)).join('') +
          [53,77,101].map(x => wheel(x, 71.2, 2.1, d)).join('') +
          `<polygon points="24,68 27,56 123,56 129,68" fill="${b}" stroke="${C.stroke}" stroke-width="1.3"/>` +
          `<rect x="101" y="52" width="17" height="6" fill="${b}" stroke="${C.stroke}" stroke-width="1.1"/>` +
          `<polygon points="54,56 58,38 102,38 106,56" fill="${b}" stroke="${C.stroke}" stroke-width="1.3"/>` +
          `<rect x="47" y="42" width="8" height="10" fill="${d}" stroke="${C.stroke}" stroke-width="1"/>` +
          `<rect x="63" y="31" width="13" height="7" rx="1.2" fill="${d}" stroke="${C.stroke}" stroke-width="1"/>` +
          `<rect x="102" y="42" width="9" height="10" fill="${l}" stroke="${C.stroke}" stroke-width="1"/>` +
          cross(40, 62, 2.6) + cross(78, 47.5, 2.9) +
          barrel(110, 45.8, 47, 3.0, d, 'none');
      }
    },
    {
      id: 'marder2', name: '黄鼠狼II', en: 'Marder II (Sd.Kfz.131)', nat: 'de', role: 'td',
      gun: '75mm PaK 40', weight: '10.8t', year: '1942',
      cue: '娇小 2 号坦克底盘（5 大轮），顶部高耸敞开式薄钢板护盾 + 超长反坦克炮。',
      svg: () => {
        const b = C.deGray, d = C.deGrayD, l = C.deGrayL;
        return shadow(72, 46) +
          belt(32, 118, 70, 87.5, 5.5) +
          sprocket(112, 75, 5.2, d) + wheel(38, 75, 4.4, d) +
          [48,61,74,87,100].map(x => wheel(x, 82.2, 4.7, l)).join('') +
          [53,74,95].map(x => wheel(x, 73, 1.9, d)).join('') +
          `<polygon points="29,70 33,61 114,61 119,70" fill="${b}" stroke="${C.stroke}" stroke-width="1.2"/>` +
          // 敞开式高大战斗室护盾（后敞开）
          `<polygon points="56,61 56,37 64,37 78,28 102,28 106,61" fill="${b}" stroke="${C.stroke}" stroke-width="1.3"/>` +
          `<path d="M56,37 L74,37 L74,56 L56,56 Z" fill="#1e221d" opacity="0.65"/>` +
          // 车内人员剪影示意
          `<circle cx="66" cy="40" r="3" fill="#2c3028"/>` +
          `<rect x="63" y="43" width="6" height="9" fill="#2c3028"/>` +
          `<rect x="94" y="34" width="10" height="8" fill="${d}" stroke="${C.stroke}" stroke-width="0.9"/>` +
          cross(88, 52, 2.7) +
          barrel(101, 36.2, 56, 2.8, d, 'double');
      }
    },
    {
      id: 'pz4f', name: '4号F型', en: 'Panzer IV Ausf. F2', nat: 'de', role: 'med',
      gun: '75mm L/43', weight: '23.6t', year: '1942',
      cue: '8小轮4号车体（无侧裙甲），换装长管 75mm L/43 与球形/双室制退器。',
      svg: () => {
        const b = C.deYel, d = C.deYelD, l = C.deYelL;
        return shadow(78, 56) +
          belt(24, 132, 68, 87.5, 6) +
          sprocket(125, 74, 5.8, d) + wheel(31, 74, 5, d) +
          [40,51,62,73,84,95,106,116].map(x => wheel(x, 82.8, 4.1, l)).join('') +
          [48,70,92,112].map(x => wheel(x, 71.5, 2.2, d)).join('') +
          `<polygon points="22,68 25,58 122,58 130,63 132,68" fill="${b}" stroke="${C.stroke}" stroke-width="1.3"/>` +
          `<rect x="106" y="54" width="16" height="8" fill="${b}" stroke="${C.stroke}" stroke-width="1.1"/>` +
          `<rect x="52" y="38" width="48" height="20" rx="1.5" fill="${b}" stroke="${C.stroke}" stroke-width="1.3"/>` +
          `<rect x="43" y="42" width="10" height="12" rx="1" fill="${d}" stroke="${C.stroke}" stroke-width="1"/>` +
          `<rect x="61" y="32" width="13" height="6" rx="1" fill="${d}" stroke="${C.stroke}" stroke-width="1"/>` +
          `<rect x="98" y="42" width="9" height="12" fill="${d}" stroke="${C.stroke}" stroke-width="1"/>` +
          cross(38, 63, 2.7) + cross(76, 48, 3) +
          barrel(106, 46, 52, 3.3, '#524b35', 'ball');
      }
    },
    {
      id: 'stug3g', name: '3号突击炮G型', en: 'StuG III Ausf. G', nat: 'de', role: 'td',
      gun: '75mm L/48', weight: '23.9t', year: '1943',
      cue: '经典暗黄色带裙甲，猪头形铸造炮盾 + 长 75mm L/48 + 车长塔微凸。',
      svg: () => {
        const b = C.deYel, d = C.deYelD, l = C.deYelL;
        return shadow(78, 56) +
          belt(24, 132, 68, 87.5, 6) +
          sprocket(125, 74, 5.8, d) + wheel(31, 74, 5, d) +
          [44,58,72,86,100,114].map(x => wheel(x, 81.8, 5.2, l)).join('') +
          `<polygon points="24,68 27,59 125,59 131,68" fill="${b}" stroke="${C.stroke}" stroke-width="1.3"/>` +
          // 标志性侧裙甲
          `<rect x="33" y="64" width="88" height="12" fill="${d}" stroke="${C.stroke}" stroke-width="1"/>` +
          camoBand('M40,64 L62,64 L54,76 L34,76 Z', C.deGreen, 0.5) +
          `<line x1="62" y1="64" x2="62" y2="76" stroke="${C.stroke}" stroke-width="0.9"/>` +
          `<line x1="91" y1="64" x2="91" y2="76" stroke="${C.stroke}" stroke-width="0.9"/>` +
          // 战斗室与猪鼻炮盾
          `<polygon points="46,59 53,42 108,42 115,59" fill="${b}" stroke="${C.stroke}" stroke-width="1.3"/>` +
          camoBand('M58,42 L80,42 L74,59 L52,59 Z', C.deBrown, 0.38) +
          `<rect x="64" y="37" width="12" height="5" rx="1" fill="${d}" stroke="${C.stroke}" stroke-width="0.9"/>` +
          `<ellipse cx="111" cy="50.5" rx="5.5" ry="6" fill="${l}" stroke="${C.stroke}" stroke-width="1.1"/>` +
          cross(76, 51, 2.8) +
          barrel(115, 49.0, 56, 3.3, '#524b35', 'double');
      }
    },
    {
      id: 'pz4h', name: '4号H型', en: 'Panzer IV Ausf. H', nat: 'de', role: 'med',
      gun: '75mm L/48', weight: '25t', year: '1943',
      cue: '全身标志性 Schürzen 附加裙甲（车体侧裙甲 + 环绕炮塔附加装甲），L/48 长炮。',
      svg: () => {
        const b = C.deYel, d = C.deYelD, l = C.deYelL;
        return shadow(78, 57) +
          belt(23, 133, 68, 87.5, 6) +
          [40,51,62,73,84,95,106,116].map(x => wheel(x, 82.8, 4.1, l)).join('') +
          `<polygon points="22,68 25,58 124,58 133,68" fill="${b}" stroke="${C.stroke}" stroke-width="1.3"/>` +
          // 车体满排裙甲
          `<rect x="28" y="61" width="98" height="17" fill="${b}" stroke="${C.stroke}" stroke-width="1.2"/>` +
          camoBand('M36,61 L64,61 L58,78 L30,78 Z', C.deGreen, 0.5) +
          camoBand('M88,61 L114,61 L106,78 L80,78 Z', C.deBrown, 0.42) +
          [48,68,88,108].map(x => `<line x1="${x}" y1="61" x2="${x}" y2="78" stroke="${C.stroke}" stroke-width="1"/>`).join('') +
          // 炮塔环绕裙甲
          `<rect x="44" y="37" width="60" height="21" rx="2" fill="${b}" stroke="${C.stroke}" stroke-width="1.3"/>` +
          camoBand('M58,37 L84,37 L78,58 L52,58 Z', C.deGreen, 0.45) +
          `<rect x="61" y="31" width="13" height="6" rx="1" fill="${d}" stroke="${C.stroke}" stroke-width="1"/>` +
          `<rect x="98" y="42" width="9" height="12" fill="${d}" stroke="${C.stroke}" stroke-width="1"/>` +
          cross(76, 69.5, 3) + cross(73, 47.5, 3) +
          barrel(106, 45.8, 56, 3.3, '#504a34', 'double');
      }
    },
    {
      id: 'jpz4l', name: '4号驱逐车', en: 'Jagdpanzer IV/70(V)', nat: 'de', role: 'td',
      gun: '75mm L/70', weight: '25.8t', year: '1944',
      cue: '极低矮流线楔形大倾角车体，极长无制退器 75mm L/70 主炮大幅探出车头！',
      svg: () => {
        const b = C.deYel, d = C.deYelD, l = C.deYelL;
        return shadow(78, 57) +
          belt(24, 132, 68, 87.5, 6) +
          sprocket(125, 74, 5.8, d) + wheel(31, 74, 5, d) +
          [40,51,62,73,84,95,106,116].map(x => wheel(x, 82.8, 4.1, l)).join('') +
          [48,70,92,112].map(x => wheel(x, 71.5, 2.2, d)).join('') +
          // 标志性超矮斜面楔形一体车体
          `<polygon points="22,68 25,52 102,42 132,62 128,68" fill="${b}" stroke="${C.stroke}" stroke-width="1.3"/>` +
          camoBand('M38,50 L72,46 L68,68 L30,68 Z', C.deGreen, 0.52) +
          camoBand('M88,44 L108,46 L118,68 L90,68 Z', C.deBrown, 0.42) +
          `<rect x="64" y="39" width="12" height="4" fill="${d}" stroke="${C.stroke}" stroke-width="0.9"/>` +
          `<ellipse cx="110" cy="52" rx="6" ry="5.2" fill="${d}" stroke="${C.stroke}" stroke-width="1.1"/>` +
          cross(74, 57, 2.9) +
          // 超长无制退器 L/70
          barrel(114, 50.6, 80, 3.1, '#4f4934', 'none');
      }
    },
    {
      id: 'pantherd', name: '豹D型', en: 'Panther Ausf. D', nat: 'de', role: 'med',
      gun: '75mm L/70', weight: '44.8t', year: '1943',
      cue: '经典大倾角豹式车体 + 交错大负重轮 + 早期高耸圆鼓形指挥塔 + 圆弧炮盾。',
      svg: () => {
        const b = C.deYel, d = C.deYelD, l = C.deYelL;
        return shadow(80, 62) +
          belt(20, 140, 66, 87.5, 6.5) +
          sprocket(132, 72, 6.2, d) + wheel(27, 73, 5.2, d) +
          [37,51,65,79,93,107,120].map(x => wheel(x, 80.5, 6.6, l)).join('') +
          [44,58,72,86,100,114].map(x => wheel(x, 79.5, 5.8, d)).join('') +
          `<polygon points="18,67 24,49 116,49 144,67" fill="${b}" stroke="${C.stroke}" stroke-width="1.4"/>` +
          camoBand('M36,49 L68,49 L58,67 L28,67 Z', C.deGreen, 0.45) +
          camoBand('M88,49 L120,49 L132,67 L98,67 Z', C.deBrown, 0.35) +
          // 豹式炮塔 + 早期高鼓形指挥塔
          `<polygon points="50,49 58,31 102,31 108,49" fill="${b}" stroke="${C.stroke}" stroke-width="1.4"/>` +
          `<rect x="59" y="22" width="14" height="9" rx="1.5" fill="${d}" stroke="${C.stroke}" stroke-width="1.1"/>` +
          `<path d="M101,31 Q110,40 105,49 L99,49 L99,31 Z" fill="${l}" stroke="${C.stroke}" stroke-width="1.1"/>` +
          cross(80, 41, 3.1) +
          barrel(107, 38.8, 76, 3.3, '#524b35', 'double');
      }
    },
    {
      id: 'nashorn', name: '犀牛', en: 'Nashorn (Sd.Kfz.164)', nat: 'de', role: 'td',
      gun: '88mm PaK 43/1', weight: '24t', year: '1943',
      cue: '8小轮加长车体，中后部极高大敞开式薄甲战斗室 + 惊人长度的 88mm L/71 巨炮！',
      svg: () => {
        const b = C.deYel, d = C.deYelD, l = C.deYelL;
        return shadow(78, 59) +
          belt(20, 136, 68, 87.5, 6) +
          sprocket(129, 74, 5.8, d) + wheel(27, 74, 5, d) +
          [38,49,60,71,82,93,104,116].map(x => wheel(x, 82.8, 4.1, l)).join('') +
          [46,68,90,112].map(x => wheel(x, 71.5, 2.2, d)).join('') +
          `<polygon points="18,68 23,59 128,59 138,68" fill="${b}" stroke="${C.stroke}" stroke-width="1.3"/>` +
          // 后置超高敞开战斗室
          `<polygon points="24,59 24,27 64,27 78,24 102,29 102,59" fill="${b}" stroke="${C.stroke}" stroke-width="1.3"/>` +
          camoBand('M34,27 L60,27 L52,59 L26,59 Z', C.deGreen, 0.45) +
          `<rect x="27" y="30" width="24" height="19" fill="#1b1e19" opacity="0.62"/>` +
          `<circle cx="40" cy="36" r="3.2" fill="#2d3028"/>` +
          `<rect x="92" y="32" width="12" height="10" fill="${d}" stroke="${C.stroke}" stroke-width="1"/>` +
          cross(76, 46, 3.1) +
          // 超级长 88 L/71
          barrel(102, 34.8, 96, 3.5, '#524b35', 'heavy');
      }
    },
    {
      id: 'pantherg', name: '豹G型', en: 'Panther Ausf. G', nat: 'de', role: 'med',
      gun: '75mm L/70', weight: '44.8t', year: '1944',
      cue: '一体斜侧装甲（加装小侧裙甲），低矮铸造指挥塔 + 带下巴防弹炮盾，伏击迷彩。',
      svg: () => {
        const b = C.deYel, d = C.deYelD, l = C.deYelL;
        return shadow(80, 62) +
          belt(20, 140, 66, 87.5, 6.5) +
          [37,51,65,79,93,107,120].map(x => wheel(x, 80.5, 6.6, l)).join('') +
          [44,58,72,86,100,114].map(x => wheel(x, 79.5, 5.8, d)).join('') +
          // 连续大倾角车体 + 小侧裙
          `<polygon points="18,67 24,47 118,47 145,67" fill="${b}" stroke="${C.stroke}" stroke-width="1.4"/>` +
          `<rect x="28" y="64" width="102" height="9" fill="${d}" stroke="${C.stroke}" stroke-width="0.9"/>` +
          camoBand('M36,47 L72,47 L62,73 L28,73 Z', C.deGreen, 0.58) +
          camoBand('M92,47 L122,47 L134,67 L102,67 Z', C.deBrown, 0.48) +
          // 豹G炮塔 + 低矮指挥塔 + 下巴炮盾
          `<polygon points="49,47 57,29 103,29 109,47" fill="${b}" stroke="${C.stroke}" stroke-width="1.4"/>` +
          camoBand('M62,29 L88,29 L82,47 L58,47 Z', C.deGreen, 0.52) +
          `<rect x="59" y="24" width="14" height="5" rx="1.2" fill="${d}" stroke="${C.stroke}" stroke-width="1"/>` +
          `<path d="M101,29 Q111,38 108,47 L100,47 L100,29 Z" fill="${l}" stroke="${C.stroke}" stroke-width="1.1"/>` +
          cross(80, 39, 3.1) +
          barrel(109, 36.8, 76, 3.3, '#4f4833', 'double');
      }
    },
    {
      id: 'jpanther', name: '猎豹', en: 'Jagdpanther', nat: 'de', role: 'td',
      gun: '88mm PaK 43/3', weight: '45.5t', year: '1944',
      cue: '优雅凶猛的高倾角一体化车体，交错大负重轮，标志性长重 88mm L/71 炮。',
      svg: () => {
        const b = C.deYel, d = C.deYelD, l = C.deYelL;
        return shadow(80, 62) +
          belt(20, 140, 66, 87.5, 6.5) +
          [37,51,65,79,93,107,120].map(x => wheel(x, 80.5, 6.6, l)).join('') +
          [44,58,72,86,100,114].map(x => wheel(x, 79.5, 5.8, d)).join('') +
          // 标志性斜一体化猎豹轮廓
          `<polygon points="18,67 24,49 46,47 50,30 105,30 144,67" fill="${b}" stroke="${C.stroke}" stroke-width="1.4"/>` +
          camoBand('M48,30 L80,30 L72,67 L38,67 Z', C.deGreen, 0.56) +
          camoBand('M96,35 L118,46 L132,67 L106,67 Z', C.deBrown, 0.45) +
          `<ellipse cx="115" cy="46" rx="7" ry="6.2" fill="${l}" stroke="${C.stroke}" stroke-width="1.2"/>` +
          `<rect x="64" y="26" width="10" height="4" fill="${d}" stroke="${C.stroke}" stroke-width="0.9"/>` +
          cross(82, 48, 3.3) +
          barrel(120, 44.2, 82, 3.9, '#4c4632', 'heavy');
      }
    },
    {
      id: 'tiger1', name: '虎I', en: 'Tiger I (Pz.VI Ausf. E)', nat: 'de', role: 'heavy',
      gun: '88mm KwK 36 L/56', weight: '57t', year: '1942',
      cue: '经典方正垂直盒状车体 + 宽马蹄形中央炮塔 + 重叠大负重轮 + 粗壮 88mm 炮。',
      svg: () => {
        const b = C.deYel, d = C.deYelD, l = C.deYelL;
        return shadow(79, 64) +
          belt(18, 140, 64, 87.5, 7) +
          sprocket(132, 71, 6.6, d) + wheel(25, 72, 5.4, d) +
          [35,49,63,77,91,105,119].map(x => wheel(x, 79.4, 7.6, l)).join('') +
          [42,56,70,84,98,112].map(x => wheel(x, 78.2, 6.8, d)).join('') +
          // 垂直厚重盒式车体
          `<rect x="16" y="48" width="126" height="17" rx="1.5" fill="${b}" stroke="${C.stroke}" stroke-width="1.5"/>` +
          camoBand('M32,48 L66,48 L56,65 L24,65 Z', C.deGreen, 0.42) +
          `<rect x="130" y="49" width="12" height="11" fill="${d}" opacity="0.5"/>` +
          // 虎I宽厚炮塔
          `<path d="M46,48 L46,27 L107,27 L111,48 Z" fill="${b}" stroke="${C.stroke}" stroke-width="1.5"/>` +
          camoBand('M62,27 L92,27 L84,48 L56,48 Z', C.deGreen, 0.4) +
          `<rect x="52" y="19" width="16" height="8" rx="1.5" fill="${d}" stroke="${C.stroke}" stroke-width="1.1"/>` +
          `<rect x="103" y="29" width="11" height="17" rx="1.5" fill="${l}" stroke="${C.stroke}" stroke-width="1.2"/>` +
          cross(79, 57, 3.2) +
          `<text x="69" y="40" font-size="8.5" font-weight="900" fill="#f7e9aa" font-family="monospace">007</text>` +
          barrel(114, 34.5, 58, 5.2, '#4d4836', 'heavy');
      }
    },
    {
      id: 'ferdinand', name: '象式', en: 'Ferdinand / Elefant', nat: 'de', role: 'td',
      gun: '88mm PaK 43/2 L/71', weight: '65t', year: '1943',
      cue: '极具辨识度：超高巨大【后置】方形战斗室 + 三对双联保时捷负重轮 + 超长 88 炮！',
      svg: () => {
        const b = C.deYel, d = C.deYelD, l = C.deYelL;
        return shadow(78, 63) +
          belt(18, 138, 66, 87.5, 6.5) +
          sprocket(26, 72, 6, d) + wheel(130, 72, 6, d) +
          // 标志性 3 组双联保时捷负重轮
          [42,54, 72,84, 102,114].map(x => wheel(x, 81.2, 5.8, l)).join('') +
          [48,78,108].map(x => `<rect x="${x - 8}" y="71" width="16" height="6" rx="1" fill="${d}" stroke="${C.stroke}" stroke-width="0.9"/>`).join('') +
          // 低平长车头
          `<rect x="16" y="51" width="124" height="16" rx="1.5" fill="${b}" stroke="${C.stroke}" stroke-width="1.4"/>` +
          // 标志性超厚【后置】方正高耸战斗室
          `<polygon points="18,51 20,23 79,23 88,51" fill="${b}" stroke="${C.stroke}" stroke-width="1.5"/>` +
          camoBand('M32,23 L60,23 L52,51 L26,51 Z', C.deGreen, 0.5) +
          `<rect x="81" y="29" width="10" height="16" rx="1.5" fill="${l}" stroke="${C.stroke}" stroke-width="1.1"/>` +
          cross(53, 39, 3.5) +
          barrel(90, 34.8, 92, 4.1, '#4c4632', 'heavy');
      }
    },
    {
      id: 'tiger2', name: '虎王', en: 'Tiger II (King Tiger)', nat: 'de', role: 'heavy',
      gun: '88mm KwK 43 L/71', weight: '69.8t', year: '1944',
      cue: '硕大倾斜前甲 + 亨舍尔超长斜炮塔 + 9个重叠大轮 + 超长 88 L/71 巨炮。',
      svg: () => {
        const b = C.deYel, d = C.deYelD, l = C.deYelL;
        return shadow(80, 67) +
          belt(14, 145, 64, 87.5, 7) +
          sprocket(137, 71, 6.6, d) + wheel(22, 72, 5.4, d) +
          [32,46,60,74,88,102,116,129].map(x => wheel(x, 79.4, 7.6, l)).join('') +
          [39,53,67,81,95,109,122].map(x => wheel(x, 78.2, 6.6, d)).join('') +
          // 虎王大倾角车体
          `<polygon points="12,65 18,46 124,46 148,65" fill="${b}" stroke="${C.stroke}" stroke-width="1.5"/>` +
          camoBand('M32,46 L68,46 L56,65 L24,65 Z', C.deGreen, 0.55) +
          camoBand('M94,46 L124,46 L136,65 L106,65 Z', C.deBrown, 0.45) +
          // 亨舍尔超长炮塔
          `<polygon points="34,46 42,24 106,24 114,46" fill="${b}" stroke="${C.stroke}" stroke-width="1.5"/>` +
          camoBand('M54,24 L86,24 L78,46 L48,46 Z', C.deGreen, 0.5) +
          `<rect x="49" y="18" width="15" height="6" rx="1.2" fill="${d}" stroke="${C.stroke}" stroke-width="1.1"/>` +
          `<polygon points="104,26 116,28 116,42 104,44" fill="${l}" stroke="${C.stroke}" stroke-width="1.2"/>` +
          cross(76, 56, 3.2) +
          `<text x="64" y="37" font-size="8" font-weight="900" fill="#ffd454" font-family="monospace">KING</text>` +
          barrel(116, 32.5, 86, 4.3, '#4c4632', 'heavy');
      }
    },
    {
      id: 'jagdtiger', name: '猎虎', en: 'Jagdtiger (Sd.Kfz.186)', nat: 'de', role: 'heavy',
      gun: '128mm PaK 44 L/55', weight: '75.2t', year: '1944',
      cue: '全场最庞大重兽：虎王加长底盘 + 巨型方正高战斗室 + 无制退器超粗 128mm 主炮！',
      svg: () => {
        const b = C.deYel, d = C.deYelD, l = C.deYelL;
        return shadow(80, 69) +
          belt(12, 148, 64, 87.5, 7) +
          sprocket(140, 71, 6.7, d) + wheel(20, 72, 5.4, d) +
          [30,44,58,72,86,100,114,128].map(x => wheel(x, 79.4, 7.6, l)).join('') +
          [37,51,65,79,93,107,121].map(x => wheel(x, 78.2, 6.6, d)).join('') +
          `<polygon points="10,65 16,47 126,47 150,65" fill="${b}" stroke="${C.stroke}" stroke-width="1.5"/>` +
          // 巨大高耸中置战斗室
          `<polygon points="24,47 28,18 98,18 109,47" fill="${b}" stroke="${C.stroke}" stroke-width="1.6"/>` +
          camoBand('M38,18 L72,18 L64,47 L30,47 Z', C.deGreen, 0.54) +
          camoBand('M84,18 L99,24 L106,47 L86,47 Z', C.deBrown, 0.45) +
          `<rect x="97" y="24" width="13" height="20" rx="2" fill="${l}" stroke="${C.stroke}" stroke-width="1.2"/>` +
          cross(66, 34, 3.6) +
          // 超粗 128mm 主炮（无制退器）
          barrel(110, 30.8, 86, 6.2, '#474230', 'none');
      }
    },

    /* ===================== 英国（10型） ===================== */
    {
      id: 'crusader1', name: '十字军I', en: 'Crusader Mk. I', nat: 'uk', role: 'med',
      gun: '2磅炮 (40mm)', weight: '19t', year: '1941',
      cue: '极低矮宽长巡洋坦克，5个克里斯蒂大轮，车首有【小机枪副炮塔】+ 短 40mm 炮。',
      svg: () => {
        const b = C.ukSand, d = C.ukSandD, l = C.ukSandL;
        return shadow(78, 57) +
          belt(22, 134, 65, 87.5, 6.5) +
          sprocket(28, 72, 5.5, d) + wheel(128, 72, 4.8, d) +
          [42,60,78,96,114].map(x => wheel(x, 79.4, 7.6, l)).join('') +
          `<polygon points="18,65 24,57 124,57 136,65" fill="${b}" stroke="${C.stroke}" stroke-width="1.3"/>` +
          // 标志性车首副机枪小炮塔
          `<rect x="104" y="48" width="15" height="9" rx="1" fill="${d}" stroke="${C.stroke}" stroke-width="1"/>` +
          `<rect x="119" y="51.5" width="7" height="1.6" fill="#2b2e28"/>` +
          // 低平多面斜角主炮塔
          `<polygon points="48,57 52,41 96,41 104,50 96,57" fill="${b}" stroke="${C.stroke}" stroke-width="1.3"/>` +
          `<rect x="38" y="43" width="11" height="10" fill="${d}" stroke="${C.stroke}" stroke-width="0.9"/>` +
          ukFlash(114, 59.5) +
          barrel(101, 47.2, 26, 2.5, d, 'none');
      }
    },
    {
      id: 'crusader3', name: '十字军III', en: 'Crusader Mk. III', nat: 'uk', role: 'med',
      gun: '6磅炮 (57mm)', weight: '20t', year: '1942',
      cue: '同 5 大轮低矮车体，取消了车首机枪副炮塔，换装明显更长的 6 磅炮。',
      svg: () => {
        const b = C.ukSand, d = C.ukSandD, l = C.ukSandL;
        return shadow(78, 57) +
          belt(22, 134, 65, 87.5, 6.5) +
          sprocket(28, 72, 5.5, d) + wheel(128, 72, 4.8, d) +
          [42,60,78,96,114].map(x => wheel(x, 79.4, 7.6, l)).join('') +
          `<polygon points="18,65 24,57 126,57 136,65" fill="${b}" stroke="${C.stroke}" stroke-width="1.3"/>` +
          `<rect x="30" y="61" width="90" height="4.5" fill="${d}" opacity="0.65"/>` +
          `<polygon points="48,57 52,40 97,40 105,49 97,57" fill="${b}" stroke="${C.stroke}" stroke-width="1.3"/>` +
          `<rect x="37" y="42" width="12" height="11" fill="${d}" stroke="${C.stroke}" stroke-width="0.9"/>` +
          ukFlash(114, 59.5) +
          barrel(102, 46.8, 42, 3.0, d, 'none');
      }
    },
    {
      id: 'valentine8', name: '瓦伦丁VIII', en: 'Valentine Mk. VIII', nat: 'uk', role: 'med',
      gun: '6磅炮 (57mm)', weight: '17t', year: '1942',
      cue: '紧致步兵坦克，标志性【大小不等三联轮组】（大-小-小-小-小-大），小方炮塔配6磅炮。',
      svg: () => {
        const b = C.ukSand, d = C.ukSandD, l = C.ukSandL;
        return shadow(76, 51) +
          belt(28, 124, 66, 87.5, 6) +
          sprocket(35, 73, 5.2, d) + wheel(118, 73, 5.2, d) +
          // 瓦伦丁特征：两大四小不等轮
          wheel(46, 80.5, 6.2, l) + wheel(58, 82.5, 4.2, l) + wheel(68, 82.5, 4.2, l) +
          wheel(82, 82.5, 4.2, l) + wheel(92, 82.5, 4.2, l) + wheel(104, 80.5, 6.2, l) +
          `<polygon points="26,67 30,56 116,56 125,67" fill="${b}" stroke="${C.stroke}" stroke-width="1.3"/>` +
          `<rect x="32" y="52" width="18" height="4" fill="${d}" stroke="${C.stroke}" stroke-width="0.9"/>` +
          `<rect x="64" y="38" width="38" height="18" rx="2" fill="${b}" stroke="${C.stroke}" stroke-width="1.3"/>` +
          `<rect x="52" y="42" width="12" height="11" fill="${d}" stroke="${C.stroke}" stroke-width="0.9"/>` +
          ukFlash(108, 60) +
          barrel(101, 44.8, 40, 3.0, d, 'none');
      }
    },
    {
      id: 'churchill3', name: '丘吉尔III（默认敌坦）', en: 'Churchill Mk. III', nat: 'uk', role: 'heavy', isDefaultEnemy: true,
      gun: '6磅炮 (57mm)', weight: '39t', year: '1942',
      cue: '★默认敌坦：超长重型全包履带 + 11个极小负重轮 + 标志性【焊接方正扁平炮塔】。',
      svg: () => {
        const b = C.ukGrn, d = C.ukGrnD, l = C.ukGrnL;
        return shadow(78, 67) +
          // 超长全包履带
          belt(12, 144, 52, 87.5, 9) +
          `<rect x="18" y="55" width="120" height="21" rx="5" fill="${d}" opacity="0.55"/>` +
          // 11 个极小负重轮
          [26,36,46,56,66,76,86,96,106,116,126].map(x => wheel(x, 83.2, 3.6, l)).join('') +
          // 中央露出车体（前后低）
          `<rect x="28" y="52" width="100" height="15" fill="${b}" stroke="${C.stroke}" stroke-width="1.3"/>` +
          `<rect x="116" y="53" width="14" height="12" fill="${d}" stroke="${C.stroke}" stroke-width="1"/>` +
          // 焊接方正扁平 Mk.III 炮塔
          `<rect x="64" y="29" width="44" height="23" rx="1.5" fill="${b}" stroke="${C.stroke}" stroke-width="1.4"/>` +
          `<rect x="70" y="25" width="12" height="4" fill="${d}" stroke="${C.stroke}" stroke-width="0.9"/>` +
          `<rect x="104" y="34" width="6" height="12" fill="${l}" stroke="${C.stroke}" stroke-width="1"/>` +
          ukFlash(44, 57) +
          barrel(110, 38.2, 42, 3.2, '#3c4232', 'none');
      }
    },
    {
      id: 'cromwell4', name: '克伦威尔IV', en: 'Cromwell Mk. IV', nat: 'uk', role: 'med',
      gun: '75mm QF', weight: '27.6t', year: '1944',
      cue: '5个大克里斯蒂轮 + 典型【垂直直角铆接方盒炮塔】与直角车体 + 短75mm炮带制退器。',
      svg: () => {
        const b = C.ukGrn, d = C.ukGrnD, l = C.ukGrnL;
        return shadow(78, 57) +
          belt(22, 134, 65, 87.5, 6.5) +
          sprocket(28, 72, 5.8, d) + wheel(128, 72, 5.2, d) +
          [42,60,78,96,114].map(x => wheel(x, 79.4, 7.6, l)).join('') +
          `<rect x="20" y="53" width="112" height="13" fill="${b}" stroke="${C.stroke}" stroke-width="1.3"/>` +
          `<rect x="22" y="49" width="18" height="4" fill="${d}" stroke="${C.stroke}" stroke-width="0.9"/>` +
          // 垂直方盒炮塔
          `<rect x="58" y="32" width="46" height="21" rx="1" fill="${b}" stroke="${C.stroke}" stroke-width="1.4"/>` +
          `<rect x="48" y="36" width="10" height="12" fill="${d}" stroke="${C.stroke}" stroke-width="1"/>` +
          `<rect x="64" y="28" width="11" height="4" fill="${d}" stroke="${C.stroke}" stroke-width="0.9"/>` +
          `<rect x="100" y="36" width="7" height="12" fill="${l}" stroke="${C.stroke}" stroke-width="1"/>` +
          ukFlash(114, 57) +
          barrel(107, 40.5, 38, 3.6, '#3d4332', 'british');
      }
    },
    {
      id: 'churchill7', name: '丘吉尔VII', en: 'Churchill Mk. VII', nat: 'uk', role: 'heavy',
      gun: '75mm QF', weight: '40.6t', year: '1944',
      cue: '同11小轮超长履带，但加装上部厚装甲护板，换装圆润矮胖【重铸炮塔】+ 75mm制退炮。',
      svg: () => {
        const b = C.ukGrn, d = C.ukGrnD, l = C.ukGrnL;
        return shadow(78, 67) +
          belt(12, 144, 52, 87.5, 9) +
          // 较厚半包护泥裙
          `<rect x="16" y="52" width="124" height="18" rx="3" fill="${b}" stroke="${C.stroke}" stroke-width="1.3"/>` +
          `<rect x="20" y="69" width="116" height="7" fill="${d}" opacity="0.78"/>` +
          [26,36,46,56,66,76,86,96,106,116,126].map(x => wheel(x, 83.2, 3.6, l)).join('') +
          `<rect x="122" y="50" width="18" height="12" fill="${d}" stroke="${C.stroke}" stroke-width="1.1"/>` +
          // 更低圆润厚重铸造炮塔
          `<path d="M58,52 Q58,31 74,30 L102,30 Q112,31 112,52 Z" fill="${b}" stroke="${C.stroke}" stroke-width="1.5"/>` +
          `<rect x="67" y="25" width="13" height="5" rx="1.5" fill="${d}" stroke="${C.stroke}" stroke-width="1"/>` +
          `<rect x="106" y="34" width="8" height="13" rx="2" fill="${l}" stroke="${C.stroke}" stroke-width="1.1"/>` +
          ukFlash(44, 58) +
          barrel(114, 38.8, 39, 3.8, '#3b4231', 'british');
      }
    },
    {
      id: 'comet', name: '彗星', en: 'Comet I (A34)', nat: 'uk', role: 'med',
      gun: '77mm HV', weight: '33.2t', year: '1944',
      cue: '5 大负重轮外多出【明显托带轮】，斜角面大炮塔 + 长身管 77mm 高速炮带制退器。',
      svg: () => {
        const b = C.ukGrn, d = C.ukGrnD, l = C.ukGrnL;
        return shadow(79, 59) +
          belt(20, 138, 64, 87.5, 6.5) +
          sprocket(27, 72, 6, d) + wheel(131, 72, 5.4, d) +
          [41,60,79,98,117].map(x => wheel(x, 79.4, 7.6, l)).join('') +
          // 彗星独特托带轮
          [50,70,90,110].map(x => wheel(x, 67.2, 2.3, d)).join('') +
          `<polygon points="18,64 23,51 124,51 138,64" fill="${b}" stroke="${C.stroke}" stroke-width="1.4"/>` +
          // 彗星低矮多面炮塔 + 尾箱
          `<polygon points="52,51 56,31 104,31 112,41 106,51" fill="${b}" stroke="${C.stroke}" stroke-width="1.4"/>` +
          `<rect x="40" y="34" width="13" height="12" rx="1" fill="${d}" stroke="${C.stroke}" stroke-width="1"/>` +
          `<rect x="64" y="26" width="12" height="5" rx="1" fill="${d}" stroke="${C.stroke}" stroke-width="0.9"/>` +
          ukFlash(116, 56) +
          barrel(110, 39.2, 58, 3.6, '#394030', 'british');
      }
    },
    {
      id: 'firefly', name: '萤火虫', en: 'Sherman Firefly VC', nat: 'uk', role: 'med',
      gun: '17磅炮 (76.2mm)', weight: '35.3t', year: '1944',
      cue: '高耸谢尔曼车体（3对VVSS轮）+ 炮塔后突出【大无线电铁箱】+ 超长 17磅炮！',
      svg: () => {
        const b = C.ukGrn, d = C.ukGrnD, l = C.ukGrnL;
        return shadow(78, 56) +
          belt(24, 132, 69, 87.5, 6) +
          sprocket(125, 75, 5.4, d) + wheel(30, 75, 5, d) +
          vvss(46, 87.5, l) + vvss(78, 87.5, l) + vvss(110, 87.5, l) +
          // 较高谢尔曼车体
          `<polygon points="22,69 24,52 118,52 135,69" fill="${b}" stroke="${C.stroke}" stroke-width="1.4"/>` +
          // 圆润炮塔 + 标志性尾舱无线电箱
          `<path d="M54,52 Q56,30 78,29 L98,29 Q107,31 107,52 Z" fill="${b}" stroke="${C.stroke}" stroke-width="1.4"/>` +
          `<rect x="37" y="33" width="18" height="14" rx="1" fill="${d}" stroke="${C.stroke}" stroke-width="1.2"/>` +
          `<rect x="65" y="24" width="12" height="5" rx="1.5" fill="${d}" stroke="${C.stroke}" stroke-width="0.9"/>` +
          usStar(82, 42, 3.2) + ukFlash(108, 58) +
          // 极长17磅炮（带反色伪装尖端）
          barrel(106, 38.2, 82, 3.4, '#383f2f', 'british') +
          `<rect x="166" y="38.2" width="18" height="3.4" fill="#c7c3ab" opacity="0.72"/>`;
      }
    },
    {
      id: 'centurion2', name: '百夫长II', en: 'Centurion Mk. II', nat: 'uk', role: 'heavy',
      gun: '17磅炮 (76.2mm)', weight: '49t', year: '1945',
      cue: '现代主战坦克雏形：大倾斜首上 + 6大轮带侧裙甲 + 大型流线炮塔 + 17磅长炮。',
      svg: () => {
        const b = C.ukGrn, d = C.ukGrnD, l = C.ukGrnL;
        return shadow(80, 68) +
          belt(14, 146, 63, 87.5, 6.5) +
          [32,51,70,89,108,127].map(x => wheel(x, 79.4, 7.6, l)).join('') +
          `<polygon points="12,63 18,48 124,48 148,63" fill="${b}" stroke="${C.stroke}" stroke-width="1.4"/>` +
          // 百夫长标志性上侧裙甲
          `<rect x="18" y="61" width="122" height="12" fill="${b}" stroke="${C.stroke}" stroke-width="1.1"/>` +
          [42,66,90,114].map(x => `<line x1="${x}" y1="61" x2="${x}" y2="73" stroke="${C.stroke}" stroke-width="0.9"/>`).join('') +
          // 流线型大铸造炮塔 + 长尾舱
          `<polygon points="36,48 44,27 104,26 116,38 110,48" fill="${b}" stroke="${C.stroke}" stroke-width="1.5"/>` +
          `<rect x="58" y="21" width="14" height="6" rx="1.5" fill="${d}" stroke="${C.stroke}" stroke-width="1"/>` +
          ukFlash(118, 53) +
          barrel(112, 35.5, 68, 3.6, '#394030', 'british');
      }
    },
    {
      id: 'centurion3', name: '百夫长III', en: 'Centurion Mk. III', nat: 'uk', role: 'heavy',
      gun: '20磅炮 (84mm)', weight: '51t', year: '1948',
      cue: '同百夫长侧裙6大轮现代车体，换装无大型制退器、中段带【抽烟装置】的更长 20 磅炮！',
      svg: () => {
        const b = C.ukGrn, d = C.ukGrnD, l = C.ukGrnL;
        return shadow(80, 68) +
          belt(14, 146, 63, 87.5, 6.5) +
          [32,51,70,89,108,127].map(x => wheel(x, 79.4, 7.6, l)).join('') +
          `<polygon points="12,63 18,48 124,48 148,63" fill="${b}" stroke="${C.stroke}" stroke-width="1.4"/>` +
          `<rect x="18" y="61" width="122" height="12" fill="${b}" stroke="${C.stroke}" stroke-width="1.1"/>` +
          [42,66,90,114].map(x => `<line x1="${x}" y1="61" x2="${x}" y2="73" stroke="${C.stroke}" stroke-width="0.9"/>`).join('') +
          `<polygon points="34,48 42,26 105,25 117,38 111,48" fill="${b}" stroke="${C.stroke}" stroke-width="1.5"/>` +
          `<rect x="57" y="20" width="15" height="6" rx="1.5" fill="${d}" stroke="${C.stroke}" stroke-width="1"/>` +
          ukFlash(118, 53) +
          barrel(113, 35.2, 82, 4.1, '#394030', 'fume');
      }
    },

    /* ===================== 美国（7型） ===================== */
    {
      id: 'm3stuart', name: 'M3斯图亚特', en: 'M3 Stuart Light Tank', nat: 'us', role: 'light',
      gun: '37mm M6', weight: '12.7t', year: '1941',
      cue: '小巧高挑轻坦：4个小轮 + 标志性【接地的大号后诱导轮】 + 高小方圆炮塔 + 短 37mm。',
      svg: () => {
        const b = C.usOd, d = C.usOdD, l = C.usOdL;
        return shadow(75, 44) +
          belt(34, 118, 69, 87.5, 5.8) +
          sprocket(111, 74, 5.2, d) +
          // 斯图亚特经典接地大尾诱导轮
          wheel(42, 80.2, 6.9, l) +
          vvss(63, 87.5, l, 0.85) + vvss(90, 87.5, l, 0.85) +
          `<polygon points="34,69 36,53 108,53 118,69" fill="${b}" stroke="${C.stroke}" stroke-width="1.3"/>` +
          `<rect x="56" y="34" width="32" height="19" rx="2.5" fill="${b}" stroke="${C.stroke}" stroke-width="1.3"/>` +
          `<rect x="61" y="29" width="11" height="5" rx="1" fill="${d}" stroke="${C.stroke}" stroke-width="0.9"/>` +
          usStar(72, 44, 3.0) +
          barrel(88, 41.8, 28, 2.6, d, 'none');
      }
    },
    {
      id: 'm3lee', name: 'M3李', en: 'M3 Lee Medium Tank', nat: 'us', role: 'med',
      gun: '车体75mm + 炮塔37mm', weight: '27.9t', year: '1941',
      cue: '超高耸多层轮廓！右侧【车体耳座 75mm 炮】+ 顶部【偏置圆塔 37mm 炮】。',
      svg: () => {
        const b = C.usOd, d = C.usOdD, l = C.usOdL;
        return shadow(78, 55) +
          belt(25, 131, 69, 87.5, 6) +
          sprocket(124, 75, 5.4, d) + wheel(31, 75, 5, d) +
          vvss(47, 87.5, l) + vvss(78, 87.5, l) + vvss(109, 87.5, l) +
          // 标志性高耸双层车体
          `<polygon points="23,69 27,42 118,42 133,69" fill="${b}" stroke="${C.stroke}" stroke-width="1.4"/>` +
          // 车体右侧75mm副耳座炮
          `<rect x="108" y="45" width="14" height="14" rx="2" fill="${d}" stroke="${C.stroke}" stroke-width="1.1"/>` +
          barrel(120, 50.5, 32, 3.5, '#3b432f', 'none') +
          // 顶部高炮塔 + 小车长塔 + 37mm炮
          `<path d="M58,42 Q60,21 78,21 Q96,21 96,42 Z" fill="${b}" stroke="${C.stroke}" stroke-width="1.4"/>` +
          `<rect x="65" y="13" width="14" height="8" rx="3" fill="${d}" stroke="${C.stroke}" stroke-width="1"/>` +
          usStar(76, 56, 3.6) +
          barrel(94, 30.2, 26, 2.3, '#3b432f', 'none');
      }
    },
    {
      id: 'm4_75', name: 'M4/75', en: 'M4 Sherman (75mm)', nat: 'us', role: 'med',
      gun: '75mm M3', weight: '30.3t', year: '1942',
      cue: '经典高圆润谢尔曼车体 + 3对VVSS轮 + 小巧圆炮塔 + 短管无制退器 75mm。',
      svg: () => {
        const b = C.usOd, d = C.usOdD, l = C.usOdL;
        return shadow(78, 56) +
          belt(24, 132, 69, 87.5, 6) +
          sprocket(125, 75, 5.4, d) + wheel(30, 75, 5, d) +
          vvss(46, 87.5, l) + vvss(78, 87.5, l) + vvss(110, 87.5, l) +
          `<polygon points="22,69 24,51 118,51 135,69" fill="${b}" stroke="${C.stroke}" stroke-width="1.4"/>` +
          `<path d="M56,51 Q57,29 79,29 Q101,29 102,51 Z" fill="${b}" stroke="${C.stroke}" stroke-width="1.4"/>` +
          `<rect x="65" y="24" width="13" height="5" rx="1.5" fill="${d}" stroke="${C.stroke}" stroke-width="0.9"/>` +
          `<rect x="97" y="34" width="7" height="12" rx="1.5" fill="${l}" stroke="${C.stroke}" stroke-width="1"/>` +
          usStar(79, 59, 3.6) +
          barrel(104, 38.2, 34, 3.5, '#3b432f', 'none');
      }
    },
    {
      id: 'm4_76', name: 'M4/76', en: 'M4A3(76)W / Easy Eight', nat: 'us', role: 'med',
      gun: '76mm M1A2', weight: '33.6t', year: '1944',
      cue: '加宽大号 T23 长尾炮塔 + 明显更长 76mm 炮带制退器（HVSS感加宽悬挂）。',
      svg: () => {
        const b = C.usOd, d = C.usOdD, l = C.usOdL;
        return shadow(78, 57) +
          belt(23, 133, 68, 87.5, 6.2) +
          sprocket(126, 74, 5.6, d) + wheel(29, 74, 5.2, d) +
          // 宽版 HVSS 视觉区分
          [42,52, 72,82, 102,112].map(x => wheel(x, 82, 4.9, l)).join('') +
          [47,77,107].map(x => `<rect x="${x - 8}" y="73" width="16" height="5" rx="1" fill="${d}" stroke="${C.stroke}" stroke-width="0.8"/>`).join('') +
          `<polygon points="21,68 24,50 120,50 136,68" fill="${b}" stroke="${C.stroke}" stroke-width="1.4"/>` +
          // 标志性大型 T23 炮塔带长尾舱
          `<polygon points="44,50 48,30 100,28 109,41 104,50" fill="${b}" stroke="${C.stroke}" stroke-width="1.4"/>` +
          `<rect x="61" y="23" width="13" height="6" rx="1.5" fill="${d}" stroke="${C.stroke}" stroke-width="1"/>` +
          usStar(79, 59, 3.6) +
          barrel(108, 36.8, 58, 3.5, '#3b432f', 'double');
      }
    },
    {
      id: 'm36', name: 'M36', en: 'M36 Jackson Tank Destroyer', nat: 'us', role: 'td',
      gun: '90mm M3', weight: '28.5t', year: '1944',
      cue: '斜甲 M10/谢尔曼车体 + 超宽大敞开式【厚重尾舱配重炮塔】 + 重型 90mm 长炮。',
      svg: () => {
        const b = C.usOd, d = C.usOdD, l = C.usOdL;
        return shadow(78, 57) +
          belt(24, 132, 69, 87.5, 6) +
          sprocket(125, 75, 5.4, d) + wheel(30, 75, 5, d) +
          vvss(46, 87.5, l) + vvss(78, 87.5, l) + vvss(110, 87.5, l) +
          // 斜面 M10 车体特征
          `<polygon points="20,69 26,53 122,53 136,69" fill="${b}" stroke="${C.stroke}" stroke-width="1.4"/>` +
          // 标志性宽大敞开式带大尾舱配重炮塔
          `<polygon points="34,53 38,31 104,31 112,42 106,53" fill="${b}" stroke="${C.stroke}" stroke-width="1.4"/>` +
          `<rect x="36" y="34" width="22" height="14" fill="${d}" opacity="0.6"/>` +
          `<circle cx="52" cy="28" r="2.8" fill="#3a422f"/>` +
          usStar(79, 60, 3.5) +
          barrel(110, 38.8, 66, 4.3, '#38402d', 'double');
      }
    },
    {
      id: 'm26', name: 'M26', en: 'M26 Pershing', nat: 'us', role: 'heavy',
      gun: '90mm M3', weight: '41.9t', year: '1945',
      cue: '低矮宽阔战后构型 + 6个独立扭杆大负重轮 + 大型流线长尾铸造炮塔 + 90mm炮。',
      svg: () => {
        const b = C.usOd, d = C.usOdD, l = C.usOdL;
        return shadow(80, 64) +
          belt(18, 142, 66, 87.5, 6.2) +
          sprocket(26, 73, 5.8, d) + wheel(134, 73, 5.5, d) +
          [39,55,71,87,103,119].map(x => wheel(x, 81.2, 5.8, l)).join('') +
          [49,69,89,109,124].map(x => wheel(x, 69.5, 2.0, d)).join('') +
          `<polygon points="16,66 22,52 122,52 146,66" fill="${b}" stroke="${C.stroke}" stroke-width="1.4"/>` +
          // 大型长尾低矮圆润铸造炮塔
          `<path d="M36,52 Q38,31 62,30 L102,30 Q114,33 113,52 Z" fill="${b}" stroke="${C.stroke}" stroke-width="1.5"/>` +
          `<rect x="64" y="24" width="13" height="6" rx="1.5" fill="${d}" stroke="${C.stroke}" stroke-width="1"/>` +
          `<rect x="106" y="34" width="9" height="14" rx="2" fill="${l}" stroke="${C.stroke}" stroke-width="1.1"/>` +
          usStar(79, 59, 3.6) +
          barrel(115, 38.6, 66, 4.3, '#38402d', 'heavy');
      }
    },
    {
      id: 'm26e4', name: 'M26E4', en: 'T26E4 Super Pershing', nat: 'us', role: 'heavy',
      gun: '90mm T15E1 L/73', weight: '50.5t', year: '1945',
      cue: '超级潘兴辨识标志：车首焊死【双层附加锅炉钢板】+ 炮塔顶【双平衡弹簧筒】+ 极长90mm炮！',
      svg: () => {
        const b = C.usOd, d = C.usOdD, l = C.usOdL;
        return shadow(80, 65) +
          belt(18, 142, 66, 87.5, 6.2) +
          sprocket(26, 73, 5.8, d) + wheel(134, 73, 5.5, d) +
          [39,55,71,87,103,119].map(x => wheel(x, 81.2, 5.8, l)).join('') +
          [49,69,89,109,124].map(x => wheel(x, 69.5, 2.0, d)).join('') +
          `<polygon points="16,66 22,52 122,52 146,66" fill="${b}" stroke="${C.stroke}" stroke-width="1.4"/>` +
          // 标志性车体前附加锅炉钢板
          `<polygon points="122,49 127,48 150,64 146,66" fill="#3a3d38" stroke="#111" stroke-width="1.1"/>` +
          // 炮塔 + 标志性后配重箱
          `<path d="M32,52 Q35,31 60,30 L102,30 Q114,33 113,52 Z" fill="${b}" stroke="${C.stroke}" stroke-width="1.5"/>` +
          `<rect x="23" y="34" width="14" height="15" fill="#474c41" stroke="#111" stroke-width="1"/>` +
          // 标志性炮盾前厚黑板 + 炮塔顶双平衡弹簧筒
          `<rect x="108" y="30" width="8" height="21" rx="1" fill="#30332e" stroke="#0d0e0b" stroke-width="1.2"/>` +
          `<rect x="86" y="21" width="29" height="5.5" rx="2" fill="#40453c" stroke="#111" stroke-width="1"/>` +
          `<rect x="88" y="22" width="24" height="1.5" fill="#707869"/>` +
          `<rect x="64" y="24" width="12" height="6" rx="1.5" fill="${d}" stroke="${C.stroke}" stroke-width="1"/>` +
          usStar(79, 59, 3.6) +
          // 超长 T15E1 巨炮
          barrel(116, 38.4, 90, 4.4, '#363d2b', 'heavy');
      }
    }
  ];

  const VB = {pz4d:'17.0 27.5 120.5 68.0',stug3e:'19.0 35.5 120.0 60.0',pz3g:'19.0 27.5 124.0 68.0',stug3f:'19.0 34.5 155.0 61.0',pz3j:'19.0 26.5 142.0 69.0',marder2:'22.0 23.0 145.0 72.5',pz4f:'17.0 27.5 149.0 68.0',stug3g:'18.0 32.5 163.0 63.0',pz4h:'17.0 26.5 155.0 69.0',jpz4l:'17.0 34.5 181.0 61.0',pantherd:'13.0 17.5 180.0 78.0',nashorn:'13.0 19.0 196.5 76.5',pantherg:'13.0 19.5 182.0 76.0',jpanther:'13.0 21.5 200.5 74.0',tiger1:'11.0 14.5 172.5 81.0',ferdinand:'11.0 18.0 182.5 77.5',tiger2:'7.0 13.5 206.5 82.0',jagdtiger:'5.0 13.0 195.0 82.5',crusader1:'12.5 36.0 129.0 59.5',crusader3:'12.5 35.0 135.5 60.5',valentine8:'21.0 33.0 124.0 62.5',churchill3:'7.0 20.5 149.0 75.0',cromwell4:'15.0 23.5 139.5 72.0',churchill7:'7.0 20.5 155.5 75.0',comet:'13.0 21.5 164.5 74.0',firefly:'17.0 19.5 180.5 76.0',centurion2:'7.0 16.5 182.5 79.0',centurion3:'7.0 15.5 192.0 80.0',m3stuart:'27.0 24.5 96.0 71.0',m3lee:'18.0 8.5 138.0 87.0',m4_75:'17.0 19.5 125.0 76.0',m4_76:'16.0 18.5 160.0 77.0',m36:'15.0 21.0 171.0 74.5',m26:'11.0 19.5 181.5 76.0',m26e4:'11.0 16.5 206.5 79.0',}; // 每型实测包围盒viewBox(同宽下填满画布, 消除德军偏小)
  /* ===== 坦克瓦片图(assets/tanks/<id>.png, 统一朝左, 150x60规格切图) ===== */
  const SPRITE_SIZE = {pz4d:[146,70],stug3e:[136,54],pz3g:[142,70],stug3f:[154,56],pz3j:[144,70],marder2:[142,64],pz4f:[145,70],stug3g:[155,57],pz4h:[160,69],jpz4l:[168,53],pantherd:[167,68],nashorn:[163,67],pantherg:[168,67],jpanther:[169,62],tiger1:[163,68],ferdinand:[162,70],tiger2:[170,67],jagdtiger:[168,66],crusader1:[144,58],crusader3:[144,58],valentine8:[137,58],churchill3:[164,61],cromwell4:[144,59],churchill7:[163,61],comet:[156,62],firefly:[157,67],centurion2:[168,66],centurion3:[166,65],m3stuart:[112,66],m3lee:[131,76],m4_75:[134,69],m4_76:[144,77],m36:[159,75],m26:[167,71],m26e4:[168,73]};
  const SPRITE_DIR = 'assets/tanks/';
  function wrapSVG(tank, flip, widthPx) {
    if (widthPx !== undefined && widthPx < 100) return ''; // 小于100px不绘制(无分辨度)
    const sp = SPRITE_SIZE[tank.id];
    if (sp) {
      // 瓦片图里所有坦克都朝左: 德军默认翻转朝右(我方), 英美保持朝左(敌方)
      const f = flip !== undefined ? flip : tank.nat === 'de';
      const [w, h] = sp;
      return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg"><image href="${SPRITE_DIR}${tank.id}.png" width="${w}" height="${h}"${f ? ` transform="translate(${w} 0) scale(-1 1)"` : ''}/></svg>`;
    }
    const f = flip !== undefined ? flip : tank.nat !== 'de'; // 默认: 德军面向右(我方), 英美面向左(敌军), 显式传参可覆盖
    const vb = (VB[tank.id] || '0 0 220 100').split(' ').map(Number);
    const cx = vb[0] + vb[2] / 2;
    return `<svg viewBox="${vb.join(' ')}" xmlns="http://www.w3.org/2000/svg"><g ${f ? `transform="translate(${2 * cx} 0) scale(-1 1)"` : ''}>${tank.svg()}</g></svg>`;
  }
  function byName(name) {
    const norm = s => String(s == null ? '' : s).replace(/[（(].*?[）)]/g, '').trim();
    return TANKS.find(t => t.name === name) || TANKS.find(t => norm(t.name) === norm(name));
  }
  // 不分敌我一律车头朝右(坦克数据卡用); 瓦片原图朝左需翻转, 矢量后备图原本朝右
  const faceRight = (tank, widthPx) => wrapSVG(tank, !!SPRITE_SIZE[tank.id], widthPx);
  window.TankSVG = { TANKS, wrapSVG, faceRight, byName };
})();
