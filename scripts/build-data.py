"""Build factual timetable rows and CC BY stop locations from official sources.
Usage: python scripts/build-data.py /tmp/shibus (or omit cache path to download).
"""
import csv, html, io, json, re, sys, unicodedata, urllib.request, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
CACHE = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / '.source-cache'
CITY = 'https://www.city.shibata.lg.jp/kurashi/kotsu/bus/ayame/'
P11 = 'https://nlftp.mlit.go.jp/ksj/gml/data/P11/P11-22/P11-22_15_SHP.zip'
HOLIDAYS = 'https://www8.cao.go.jp/chosei/shukujitsu/syukujitsu.csv'
ROUTES = [
    ('ci','中央・内回り','おやゆびひめ号','#ba480c','1001443','1001442'),
    ('co','中央・外回り','いっすんぼうし号','#7942c5','1001440','1001439'),
    ('ei','東西・内回り','かぐやひめ号','#007078','1027932','1027936'),
    ('eo','東西・外回り','そんごくう号','#3160bb','1027935','1027933'),
]
def fetch(name, url):
    target = CACHE / name
    if not target.exists():
        CACHE.mkdir(parents=True, exist_ok=True)
        with urllib.request.urlopen(url, timeout=30) as response:
            target.write_bytes(response.read())
    return target.read_bytes()

def clean(s):
    return unicodedata.normalize('NFKC',html.unescape(re.sub(r'<[^>]+>', ' ', s))).strip()

def rows(id):
    page = fetch(id+'.html', CITY+id+'.html').decode('utf-8')
    assert '令和8年4月1日' in page
    out = []
    for a,b in re.findall(r'<dt>(.*?)</dt>\s*<dd>(.*?)</dd>',page,re.S):
        name = clean(a)
        if name == '表示':
            continue
        times = []
        for part,h,m,mark in re.findall(r'(午[前後])\s*(\d{1,2})時\s*(?:(\d{1,2})分)?\s*([*#$]?)',clean(b)):
            h, m = int(h), int(m or 0)
            assert 0 <= h <= 12 and 0 <= m < 60, (id,name,h,m)
            times.append([(h%12+12*(part=='午後'))*60+m,mark])
        assert times, (id,name)
        out.append(dict(stop=name.removesuffix('到着'), times=sorted(times)))
    assert 37 <= len(out) <= 45 and out[0]['stop'] == '新発田営業所', (id,len(out))
    return out

routes, names = [], {}
for key,title,nick,color,weekday,holiday in ROUTES:
    days = dict(weekday=rows(weekday),holiday=rows(holiday))
    for seq in days.values():
        for row in seq:
            names.setdefault(row['stop'], f'S{len(names)+1:02}')
    routes.append(dict(id=key,title=title,nick=nick,color=color,source=dict(weekday=CITY+weekday+'.html',holiday=CITY+holiday+'.html'),days=days))

with zipfile.ZipFile(io.BytesIO(fetch('stops.zip',P11))) as z:
    features = json.loads(z.read(next(n for n in z.namelist() if n.endswith('.geojson'))))['features']
pts = {}
for feature in features:
    p = feature['properties']
    if p.get('P11_002') != '新発田市' or not feature.get('geometry'):
        continue
    lon,lat = feature['geometry']['coordinates']
    raw = clean(p['P11_001'])
    pts.setdefault(raw, []).append((('あやめバス' not in p.values()),round(lat,6),round(lon,6)))
aliases = {'振興局前':'新発田地域振興局前','富塚町1丁目':'富塚町一丁目'}
# The city explicitly reports this stop moved in April 2026. Do not reuse the old pin.
excluded = {'リハビリテーション病院前'}
stops = []
for name,key in names.items():
    coords = sorted(pts.get(aliases.get(name,name),[]))
    if name in excluded or not coords:
        location = None
    else:
        location = list(coords[0][1:])
    stops.append(dict(id=key,name=name,point=location))
for route in routes:
    for seq in route['days'].values():
        for row in seq:
            row['stop'] = names[row['stop']]
    route['total'] = len({r['stop'] for s in route['days'].values() for r in s})
calendar = list(csv.reader(io.StringIO(fetch('holidays.csv',HOLIDAYS).decode('cp932'))))
holidays = []
years = set()
for item in calendar[1:]:
    if len(item)<2 or not re.fullmatch(r'\d{4}/\d{1,2}/\d{1,2}',item[0]):
        continue
    y,m,d = map(int,item[0].split('/'))
    if y >= 2026:
        holidays.append(f'{y:04}-{m:02}-{d:02}')
        years.add(y)
data = dict(effective='2026-04-01',stops=stops,routes=routes,holidays=holidays,holidayYears=sorted(years), sources=dict(timetable=CITY+'1001437.html',guide=CITY+'1001436.html', stops='https://nlftp.mlit.go.jp/ksj/gml/datalist/KsjTmplt-P11-2022.html',holidays='https://www8.cao.go.jp/chosei/shukujitsu/gaiyou.html'))
assert stops[1]['name']=='新発田駅' and stops[1]['point'], stops[:2]
assert len(stops) >= 60 and sum(bool(s['point']) for s in stops) >= 40
assert 2026 in years and len(holidays)>12
(ROOT/'data'/'network.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
print(f"{len(stops)} stops, {sum(bool(s['point']) for s in stops)} plotted, {len(ROUTES)} routes, holiday years {sorted(years)}")
