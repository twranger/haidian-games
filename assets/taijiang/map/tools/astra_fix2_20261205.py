# 依 Astra 核實（2026-12-05）第二輪：水陸共用同一條邊、1904 南框不再封出假海岸、鹿耳門沙線與港道同步進 GeoJSON
import os,json;os.chdir(os.path.dirname(os.path.abspath(__file__)));src=open('fable_fix.py').read();exec(src.split('FRAME=')[0])
from shapely import set_precision,wkt
from shapely.geometry import shape,mapping
from shapely.ops import transform
M=R
S={n:open(M+n).read() for n in ['map_1823.svg','map_1830s.svg','map_1866_base.svg','map_1904.svg']}
toLL=lambda g:transform(lambda x,y,z=None:INV(x,y),g)
toPX=lambda g:transform(lambda x,y,z=None:P(x,y),g)
GRID=1e-5
def ll(d):return set_precision(toLL(poly_of(d)).simplify(0.00002),GRID)
W23=ll(getd(S['map_1823.svg'],'water-0'))
def nl(s):return set_precision(unary_union([ll(getd(s,'newland-2')),ll(getd(s,'newland-3'))]),GRID)
N30=nl(S['map_1830s.svg']);N66=nl(S['map_1866_base.svg'])
W30=set_precision(ll(getd(S['map_1830s.svg'],'water-1')).intersection(W23).difference(N30),GRID)
W66=set_precision(ll(getd(S['map_1866_base.svg'],'water-1')).intersection(W23).difference(N66),GRID)
def clean(g,minA=3e-7):
    ps=[p for p in (g.geoms if hasattr(g,'geoms') else [g]) if p.geom_type=='Polygon' and p.area>=minA]
    return unary_union(ps)
W30=clean(W30);W66=clean(W66)
m2=lambda g:g.area*(111320*math.cos(math.radians(23.05)))*110570
print('overlap 1830 m2 %.1f, 1866 m2 %.1f'%(m2(W30.intersection(N30)),m2(W66.intersection(N66))))
print('outside 1823 m2 %.1f %.1f'%(m2(W30.difference(W23)),m2(W66.difference(W23))))
def dpx(g):
    out=[]
    for p in (g.geoms if hasattr(g,'geoms') else [g]):
        for r in [p.exterior]+list(p.interiors):out.append('M'+' L'.join('%.1f,%.1f'%P(*q) for q in list(r.coords)[:-1])+' Z')
    return ' '.join(out)
S['map_1830s.svg']=setd(S['map_1830s.svg'],'water-1',dpx(W30))
S['map_1866_base.svg']=setd(S['map_1866_base.svg'],'water-1',dpx(W66))
# 1904 外海：海岸線最南點以南直直往下封，不再斜切出假海岸
D=json.load(open(M+'taijiang_eras.geojson'))
coast=[f for f in D['features'] if f['properties']['kind']=='coastline'][0]['geometry']['coordinates']
lo0,la0=coast[-1];la1=coast[0][1]
SEA04=Polygon(coast+[[lo0,la0-0.03],[120.03,la0-0.03],[120.03,la1+0.02]]).buffer(0)
S['map_1904.svg']=setd(S['map_1904.svg'],'sea-1904',d_of(toPX(SEA04).intersection(box(-20,-20,1020,1041)),0.3))
for n,t in S.items():open(M+n,'w').write(t)
LG=json.load(open('/tmp/luermen_geom.json'))
def gj(g):
    def ring(r):return [[round(x,5),round(y,5)] for x,y in r.coords]
    ps=list(g.geoms) if hasattr(g,'geoms') else [g]
    if len(ps)==1:return {'type':'Polygon','coordinates':[ring(ps[0].exterior)]+[ring(i) for i in ps[0].interiors]}
    return {'type':'MultiPolygon','coordinates':[[ring(p.exterior)]+[ring(i) for i in p.interiors] for p in ps]}
NOTE=' 2026-12-05 依 Astra 核實：幾何由同名 SVG 換算到 0.00001 度格點，水域扣掉同一組浮地，兩者共用同一條邊。'
F=[]
for f in D['features']:
    p=f['properties'];e,kd=p['era'],p['kind']
    if kd in('newland','tidal','sandbar','channel') and e in('1830s','1866','1823'):continue   # 下面重新加
    if (e,kd)==('1823','water'):f['geometry']=gj(W23)
    if (e,kd)==('1830s','water'):f['geometry']=gj(W30);p['source']=p.get('source','').split(' 2026-12-05')[0]+NOTE
    if (e,kd)==('1866','water'):f['geometry']=gj(W66);p['source']=p.get('source','').split(' 2026-12-05')[0]+NOTE
    if (e,kd)==('1904','sea'):f['geometry']=gj(SEA04);p['source']=p['source'].split(' 2026-12-05')[0]+' 2026-12-05：以 1904 海岸線（kind coastline）圍成；海岸線只描到北緯 22.9786，以南直接往南封，不另畫岸線。'
    if kd=='port' and e in('1823','1830s') and '鹿耳門' in p['name']:
        p['note']='點位為顯宮說今址參照（120.1245, 23.0372），不是圖上港道的口門；1823 港槽位置查不到（Astra 核實）。'
    F.append(f)
def addnl(era,s,label):
    for pid,nm in (('newland-2','菅仔埔'),('newland-3','學甲寮一帶浮埔')):
        F.append({'type':'Feature','properties':{'era':era,'kind':'newland','name':'%s（%s，示意）'%(nm,label),'source':'幾何由 %s 換算（2026-12-05）。'%('map_1830s.svg' if era=='1830s' else 'map_1866_base.svg')},'geometry':gj(set_precision(ll(getd(s,pid)),GRID))})
addnl('1830s',S['map_1830s.svg'],'1830 年代');addnl('1866',S['map_1866_base.svg'],'1866')
for era,key in (('1823','1823'),('1830s','1830'),('1866','1866')):
    o=toLL(wkt.loads(LG[key]['outer']));i=toLL(wkt.loads(LG[key]['inner']))
    F.append({'type':'Feature','properties':{'era':era,'kind':'tidal','name':'鹿耳門口外水底沙線（示意）','source':'《東槎紀略》1824 議文：口外水底沙線。條數、形狀為示意（tools/luermen.py）。'},'geometry':gj(set_precision(o,GRID))})
    F.append({'type':'Feature','properties':{'era':era,'kind':'sandbar','name':'鹿耳門口內出水沙線（北線尾、海翁隙一帶，示意）','source':'《東槎紀略》1824 議文：口內出水沙線，南道北線尾、北道海翁隙。形狀為示意。'},'geometry':gj(set_precision(i,GRID))})
ch=toLL(wkt.loads(LG['channel']))
F.append({'type':'Feature','properties':{'era':'1823','kind':'channel','name':'鹿耳門港道（示意）','source':'港路紆迴、插竹為招（南白北黑）：尹士俍《臺灣志略》1738、王必昌《重修臺灣縣志》1752、《東槎紀略》1824 議文。線位與竹標數量為示意。'},'geometry':{'type':'LineString','coordinates':[[round(x,5),round(y,5)] for x,y in ch.coords]}})
F.append({'type':'Feature','properties':{'era':'1866','kind':'channel','name':'鹿耳門舊港道方向（航行狀況待考）','source':'1830、1866 的港槽位置查不到，沿用 1823 示意線；只表示方向。'},'geometry':{'type':'LineString','coordinates':[[round(x,5),round(y,5)] for x,y in ch.coords]}})
for f in F:
    if f['properties'].get('kind')=='river' and '柴頭港' in f['properties']['name']:
        f['properties'].pop('accuracy_m',None);f['properties']['accuracy']='線位示意'
        f['properties']['name']='舊新港溪上游，經三崁店前合柴頭港溪入台江（示意）'
D['features']=F
json.dump(D,open(M+'taijiang_eras.geojson','w'),ensure_ascii=False)
print('features',len(F))
