#!/usr/bin/env python3
"""从 data/ 下的人名表(csv)、台词(未命中/弹飞/击毁.txt)、战役.csv 生成 src/crew-data.js。改了这些表后运行一次。"""
import csv, io, json, pathlib

root = pathlib.Path(__file__).resolve().parent.parent

def rows(name):
    raw = (root / 'data' / name).read_bytes()
    try:
        text = raw.decode('utf-8-sig')
    except UnicodeDecodeError:  # Excel 另存的 CSV 常是 GBK
        text = raw.decode('gbk')
    first = text.split('\n', 1)[0]
    return list(csv.DictReader(io.StringIO(text), delimiter='\t' if '\t' in first else ','))

def names(name):
    return [r['姓名'].strip() for r in rows(name) if r['姓名'].strip()]

def lines(name):
    raw = (root / 'data' / name).read_bytes()
    try:
        text = raw.decode('utf-8-sig')
    except UnicodeDecodeError:
        text = raw.decode('gbk')
    return [x.strip() for x in text.splitlines() if x.strip()]

stats = [[int(r['敌方人员hr']), int(r['敌方人员ag'])] for r in rows('战役.csv')]
js = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':'))
(root / 'src' / 'crew-data.js').write_text(
    '/* 由 tools/gen_crew.py 生成, 请勿手改 */\n'
    f'window.CREW_NAMES={{de:{js(names("德语人名.csv"))},en:{js(names("英语人名.csv"))}}};\n'
    f'window.BATTLE_LINES={{miss:{js(lines("未命中.txt"))},nopen:{js(lines("弹飞.txt"))},kill:{js(lines("击毁.txt"))}}};\n'
    f'window.ENEMY_CREW_STATS={js(stats)}; // 按关卡顺序 [hr, ag]\n', encoding='utf-8')
print('ok:', len(stats), '关')
