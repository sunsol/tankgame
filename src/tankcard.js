/* 坦克数据卡组件: window.TankCard.tankCardHTML(type,width)
   type 需含 {name,tTS,tDef,hTS,hDef,penArr,cls,turret,spd}; 依赖 src/tanksvg.js(TankSVG) 与 styles/tankcard.css
   结构: 上行炮塔后/侧/正 TS/DF(悬停提示面积/防御) -> 坦克图 -> 下行车体后/侧/正 -> 五格穿深 -> 名称大字 -> 三格(车种/炮塔/车速) */
(() => {
  'use strict';
  function cmpArrow(cur, cand, smallerBetter) {
    if (cur == null || cand == null || cand === cur) return '';
    var better = smallerBetter ? cand < cur : cand > cur;
    return better ? '<span class="tc-up">▲</span>' : '<span class="tc-dn">▼</span>';
  }
  function tankCardHTML(t, w, cmp) {
    var faces = ['正面', '侧面', '后面'];
    function vals(tsArr, dfArr, part, cmpTs, cmpDf) {
      return [2, 1, 0].map(function (i) {
        return '<span class="tc-val" title="' + part + faces[i] + ' 面积' + tsArr[i] + ' / 防御' + dfArr[i] + '">' +
          cmpArrow(cmpTs ? cmpTs[i] : null, tsArr[i], true) + tsArr[i] + '/' + dfArr[i] + cmpArrow(cmpDf ? cmpDf[i] : null, dfArr[i], false) + '</span>';
      }).join('');
    }
    var pen = t.penArr.map(function (v, i) {
      return '<span title="' + [200, 400, 800, 1200, 1600][i] + 'm穿深">' + v + (cmp ? cmpArrow(cmp.penArr[i], v, false) : '') + '</span>';
    }).join('');
    var spdNum = parseInt(t.spd, 10), cmpSpd = cmp ? parseInt(cmp.spd, 10) : null;
    var tank = (window.TankSVG && TankSVG.byName(t.name)) || null;
    var img = tank ? TankSVG.wrapSVG(tank, undefined, w) : '';
    return '<div class="tank-card" style="--tw:' + w + 'px">' +
      '<div class="tc-top">' + vals(t.tTS, t.tDef, '炮塔', cmp && cmp.tTS, cmp && cmp.tDef) + '</div>' +
      '<div class="tc-img">' + img + '</div>' +
      '<div class="tc-bottom">' + vals(t.hTS, t.hDef, '车体', cmp && cmp.hTS, cmp && cmp.hDef) + '</div>' +
      '<div class="tc-pen">' + pen + '</div>' +
      '<div class="tc-name">' + t.name + '</div>' +
      '<div class="tc-meta"><span>' + t.cls + '</span><span>' + t.turret + '</span><span>车速 ' + String(t.spd).split('（')[0] + (cmp ? cmpArrow(cmpSpd, spdNum, false) : '') + '</span></div>' +
      '</div>';
  }
  window.TankCard = { tankCardHTML };
})();
