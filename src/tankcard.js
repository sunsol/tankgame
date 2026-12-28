/* 坦克数据卡组件: window.TankCard.tankCardHTML(type,width)
   type 需含 {name,tTS,tDef,hTS,hDef,penArr,cls,turret,spd}; 依赖 src/tanksvg.js(TankSVG) 与 styles/tankcard.css
   结构: 上行炮塔后/侧/正 TS/DF(悬停提示面积/防御) -> 坦克图 -> 下行车体后/侧/正 -> 五格穿深 -> 名称大字 -> 三格(车种/炮塔/车速) */
(() => {
  'use strict';
  function tankCardHTML(t, w) {
    var faces = ['正面', '侧面', '后面'];
    function vals(tsArr, dfArr, part) {
      return [2, 1, 0].map(function (i) {
        return '<span class="tc-val" title="' + part + faces[i] + ' 面积' + tsArr[i] + ' / 防御' + dfArr[i] + '">' + tsArr[i] + '/' + dfArr[i] + '</span>';
      }).join('');
    }
    var pen = t.penArr.map(function (v, i) {
      return '<span title="' + [200, 400, 800, 1200, 1600][i] + 'm穿深">' + v + '</span>';
    }).join('');
    var tank = (window.TankSVG && TankSVG.byName(t.name)) || null;
    var img = tank ? TankSVG.wrapSVG(tank, undefined, w) : '';
    return '<div class="tank-card" style="--tw:' + w + 'px">' +
      '<div class="tc-top">' + vals(t.tTS, t.tDef, '炮塔') + '</div>' +
      '<div class="tc-img">' + img + '</div>' +
      '<div class="tc-bottom">' + vals(t.hTS, t.hDef, '车体') + '</div>' +
      '<div class="tc-pen">' + pen + '</div>' +
      '<div class="tc-name">' + t.name + '</div>' +
      '<div class="tc-meta"><span>' + t.cls + '</span><span>' + t.turret + '</span><span>车速 ' + String(t.spd).split('（')[0] + '</span></div>' +
      '</div>';
  }
  window.TankCard = { tankCardHTML };
})();
