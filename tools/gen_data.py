#!/usr/bin/env python3
"""由 data/战役.csv 与 data/maps.json 生成 src/campaign-data.js、src/maps.js。改了数据后运行: python3 tools/gen_data.py"""
import csv, json, re, pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
ALIAS = {'4号驱逐车(Lang)': '4号驱逐车'}

def units(cell):
    out = []
    for part in cell.split('、'):
        name, n = part.strip().split('×')
        out += [name] * int(n)
    return out

def rng(cell):
    m = re.fullmatch(r'(\d+)-(\d+)', (cell or '').strip())
    return [int(m.group(1)), int(m.group(2))] if m else None

stages = []
with open(ROOT / 'data/战役.csv', encoding='utf-8-sig', newline='') as f:
    rows = list(csv.reader(f, delimiter='\t'))
for r in rows[1:]:
    if not r or not r[0].strip():
        continue
    title = r[1].strip()
    stages.append({
        'id': int(r[0]), 'title': title, 'type': 'defense' if title.startswith('防御') else 'attack',
        'place': title[2:],
        'next': [int(x) for x in re.findall(r'\d+', r[2])],
        'uk': units(r[3]), 'us': units(r[4]),
        'de': [ALIAS.get(x.strip(), x.strip()) for x in r[5].split('、')] if '型号' not in r[5] else None,
        # 补充新人属性区间 [hr, ag, st]（第19行空缺, 下方沿用前一行）
        'nr': [rng(r[8]) if len(r) > 8 else None, rng(r[9]) if len(r) > 9 else None, rng(r[10]) if len(r) > 10 else None],
    })
# 第19行备选型号写的是“随战斗次数而不是战场”: 沿用前一行; 新人区间同理
for i, s in enumerate(stages):
    if s['de'] is None:
        s['de'] = stages[i - 1]['de']
    if not all(s['nr']):
        s['nr'] = stages[i - 1]['nr'] if i else [[35, 45], [35, 45], [35, 50]]

maps = json.load(open(ROOT / 'data/maps.json', encoding='utf-8'))
head = '/* 由 tools/gen_data.py 生成, 请勿手改 */\n'
(ROOT / 'src/campaign-data.js').write_text(
    head + 'window.CAMPAIGN_STAGES=' + json.dumps(stages, ensure_ascii=False) + ';\n', encoding='utf-8')
(ROOT / 'src/maps.js').write_text(
    head + 'window.CAMPAIGN_MAPS=' + json.dumps(maps, ensure_ascii=False, separators=(',', ':')) + ';\n', encoding='utf-8')
places = {m.get('place') for m in maps}
for s in stages:
    assert s['place'] in places, '没有对应地图: ' + s['title']
print(len(stages), 'stages,', len(maps), 'maps')
