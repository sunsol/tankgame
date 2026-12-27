#!/usr/bin/env python3
"""把 map.zip 里的 12 张 .bin 地图 + scenario.json 转成游戏用的 maps.json。

规则（见 maptran.txt / doc.txt / map.zip 内《地图格式说明.md》）:
- .bin: 64x64, 每字节低7位为地形编号, 按行存放。
- 地形编号 -> 游戏 JSON 代码 (doc.txt 第四节, 房屋 n / 建筑 h 已对调):
    0 平地 p, 1 荒地 w, 2 沙漠 d, 3 道路 r, 4 桥梁 b, 5 湿地 s(游戏内兼容为平地),
    6 水 a, 7 总部 q, 8 灌木 g, 9 森林 f, 10 房屋 n, 11 岩山 m, 12 建筑 h,
    13/14/15 拼合阵地(数据中不存在), 17 阵地 k
- scenario.json 每图: deploy 矩形布阵区, hq 坐标, variants[]
  (地图0~10共4个变体, 地图11共2个)。每个变体输出一张地图条目,
  命名 "NNN.V" (如 000.1), 以便现有地图下拉按图号分组。
- 变体 positions (阵地坐标): 开战时该格地形变为阵地 -> 直接烤入 cells 为 'k'。
- 变体 enemies[].start: 敌人统一用默认敌坦(丘吉尔III) —— 原版敌军车种数据尚未取得,
  t 填 "heavy" 走现有 resolveEnemyTank 默认值; face 朝总部方向(原版做法)。
- enemies[].orders(预设路线: x,y 目标点 / cx,cy 判定中心 / radius 半径 / turns 停留回合):
  原样存入地图数据, 游戏 AI 暂不消费(先存数据, 实现待定, 见 PLAN.md)。
- links 不导出: 游戏在读取时按道路/桥梁自动重建。
用法: python3 tools/bin2json.py [map.zip路径] [maps.json输出路径]
"""
import json, math, sys, zipfile

BIN2CODE = {0:'p',1:'w',2:'d',3:'r',4:'b',5:'s',6:'a',7:'q',8:'g',9:'f',10:'n',11:'m',12:'h',13:'k',14:'k',15:'k',17:'k'}

# 敌军乘员射击能力按地图固定 (2026-12-26 定案): 地图0(教学)与地图1~11 依次 10,10,20,30,30,30,40,40,50,60,70,90
ESKILL = {0: 10, 1: 10, 2: 20, 3: 30, 4: 30, 5: 30, 6: 40, 7: 40, 8: 50, 9: 60, 10: 70, 11: 90}

def face_toward(x, y, tx, ty):
    return round(math.atan2(ty - y, tx - x) / (math.pi / 4)) % 8

def main():
    src = sys.argv[1] if len(sys.argv) > 1 else 'map.zip'
    dst = sys.argv[2] if len(sys.argv) > 2 else 'maps.json'
    z = zipfile.ZipFile(src)
    scenario = json.loads(z.read('scenario.json'))
    out = []
    for sc in scenario:
        n = sc['map']
        data = z.read(f'map{n:02d}.bin')
        assert len(data) == 4096, f'map{n:02d}.bin 长度 {len(data)}'
        base_cells = [BIN2CODE[v & 0x7F] for v in data]
        unknown = sorted({v & 0x7F for v in data} - BIN2CODE.keys())
        assert not unknown, f'map{n:02d} 未知地形编号 {unknown}'
        hx, hy = sc['hq']
        hq_idx = hy * 64 + hx
        assert base_cells[hq_idx] == 'q', f'map{n:02d} 总部格地形应为 q, 实际 {base_cells[hq_idx]}'
        zone = [y * 64 + x for y in range(sc['deploy']['y'][0], sc['deploy']['y'][1] + 1)
                for x in range(sc['deploy']['x'][0], sc['deploy']['x'][1] + 1)]
        for vi, var in enumerate(sc['variants']):
            cells = list(base_cells)
            for px, py in var.get('positions', []):
                cells[py * 64 + px] = 'k'  # 阵地: 开战时置为阵地
            enemies = []
            for e in var['enemies']:
                ex, ey = e['start']
                enemies.append({'t': 'heavy', 'at': ey * 64 + ex, 'face': face_toward(ex, ey, hx, hy),
                                'orders': e.get('orders', [])})
            assert len(enemies) == sc['enemy_count'], f'map{n:02d} 变体{vi} 敌军数 {len(enemies)} != {sc["enemy_count"]}'
            out.append({
                'name': f'{n:03d}.{vi + 1}',
                'w': 64, 'h': 64,
                'cells': ''.join(cells),
                'links': [],
                'enemies': enemies,
                'zone': zone,
                'hq': hq_idx,
                'eskill': ESKILL[n],
            })
    with open(dst, 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False)
    print(f'生成 {dst}: {len(out)} 张条目 (12 图变体展开)')

if __name__ == '__main__':
    main()
