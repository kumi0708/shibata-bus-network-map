"""Build the Niigata prefecture catalog from MLIT 2022 P11/N07 and 2026 N03.
Install shapely 2.x, then run: python scripts/build-prefecture.py [cache-directory].
"""
import gzip, json, sys, urllib.request, zipfile
from collections import defaultdict
from pathlib import Path
from shapely import STRtree, line_merge, make_valid, union_all
from shapely.geometry import GeometryCollection, MultiLineString, shape

BASE = 'https://nlftp.mlit.go.jp/ksj/gml/data/'
SOURCES = dict(stops=BASE+'P11/P11-22/P11-22_15_SHP.zip',
               routes=BASE+'N07/N07-22/N07-22_15_SHP.zip',
               muni=BASE+'N03/N03-2026/N03-20260101_15_GML.zip')
ROOT = Path(__file__).resolve().parents[1]
CACHE = Path(sys.argv[1]) if len(sys.argv)>1 else ROOT/'.source-cache'
def features(key):
    p=CACHE/(key+'.zip')
    if not p.exists():
        CACHE.mkdir(parents=True,exist_ok=True)
        with urllib.request.urlopen(SOURCES[key],timeout=60) as r:
            p.write_bytes(r.read())
    with zipfile.ZipFile(p) as z:
        f=next(n for n in z.namelist() if n.endswith('.geojson'))
        return json.loads(z.read(f))['features']

areas={}
for f in features('muni'):
    p=f['properties']
    if not p['N03_007'] or not p['N03_004']:
        continue
    code='15100' if p['N03_004']=='新潟市' else p['N03_007']
    row=areas.setdefault(code,dict(name=p['N03_004'],part=[]))
    row['part'].append(make_valid(shape(f['geometry'])))
codes=sorted(areas)
assert len(codes)==30 and areas['15206']['name']=='新発田市'
borders=[union_all(areas[c]['part']) for c in codes]
index=STRtree(borders)
near=0
ops=set()
stop_data=defaultdict(list)
seen=set()
for f in features('stops'):
    p=f['properties']; pt=shape(f['geometry'])
    positions=index.query(pt,predicate='intersects')
    if len(positions):
        city=codes[int(positions[0])]
    else:
        i=int(index.nearest(pt))
        # Minor coastline/reference datum differences. Do not guess beyond ~55 m.
        city=codes[i] if borders[i].distance(pt)<=0.0005 else 'outside'
        near+=city!='outside'
    name=p['P11_001'] or '名称なし'; op=p['P11_002'] or '事業者不明';ops.add(op)
    lines=list(dict.fromkeys(v.strip() for k,v in p.items() if k.startswith('P11_003_') and v))
    row=(round(pt.y,5),round(pt.x,5),name,op,tuple(lines))
    if (city,row) not in seen:
        stop_data[city].append(row);seen.add((city,row))

def walk(g):
    if g.geom_type=='LineString' and not g.is_empty: yield g
    elif hasattr(g,'geoms'):
        for x in g.geoms: yield from walk(x)

part_data=defaultdict(lambda: defaultdict(list))
for f in features('routes'):
    op=f['properties'].get('N07_001') or '事業者不明';ops.add(op)
    g=shape(f['geometry'])
    for i in index.query(g,predicate='intersects'):
        for q in walk(g.intersection(borders[int(i)])):
            part_data[codes[int(i)]][op].append(q)
# Keep tiny unmatched islands/coastline offsets and cross-prefectural extensions out of the municipal layers.
operators=sorted(ops)
op_id={k:i for i,k in enumerate(operators)}
routes={}
for code,group in sorted(part_data.items()):
    pairs=[]
    for op,g in sorted(group.items()):
        lines=set()
        for q in walk(line_merge(MultiLineString(g))):
            line=tuple((round(y,5),round(x,5)) for x,y in q.simplify(.00012).coords)
            line=tuple(dict.fromkeys(line)) if len(line)<=2 else line
            if len(line)>1 and line[0]!=line[-1] or len(set(line))>2:
                lines.add(min(line,line[::-1]))
        if lines:
            pairs.append([op_id[op],sorted(lines)])
    routes[code]=pairs
stops={code:[[lat,lon,name,op_id[op],lines] for lat,lon,name,op,lines in sorted(rows)] for code,rows in sorted(stop_data.items())}
cities=[]
for code in codes:
    minx,miny,maxx,maxy=borders[codes.index(code)].bounds
    points=stops.get(code,[])
    pts=[(row[0],row[1]) for row in points]
    if pts:
        # Show the transport area rather than zooming out to uninhabited islands and mountains.
        aa,bb=zip(*pts); extent=[[min(aa),min(bb)],[max(aa),max(bb)]]
        center=[round(sorted(aa)[len(aa)//2],5),round(sorted(bb)[len(bb)//2],5)]
    else:
        extent=[[miny,minx],[maxy,maxx]]
        p=borders[codes.index(code)].representative_point();center=[round(p.y,5),round(p.x,5)]
    cities.append(dict(id=code,name=areas[code]['name'],center=center,bounds=extent,count=len(points)))
out=dict(year=2022,cities=cities,operators=operators,stops=stops,routes=routes,nearBoundary=near)
assert sum(map(len,stops.values()))>8000 and sum(c['count']>0 for c in cities)==30
assert len(stops['15100'])>500 and len(routes['15100'])>=2
payload=json.dumps(out,ensure_ascii=False,separators=(',',':')).encode()
(ROOT/'data'/'prefecture.v1.json.gz').write_bytes(gzip.compress(payload,compresslevel=9,mtime=0))
print('municipalities:',len(cities),'stop records:',sum(map(len,stops.values())),
      'unassigned:',len(stops.get('outside',[])),'near boundaries:',near,'operators:',len(operators),
      'line pieces:',sum(len(lines) for pairs in routes.values() for _,lines in pairs),
      'gzip bytes:',(ROOT/'data'/'prefecture.v1.json.gz').stat().st_size)
print([(x['name'],x['count']) for x in cities])
