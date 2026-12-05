# 1830、1866 圖的曾文溪主流改照 1904 堡圖「西港仔堡／安定里東堡・外武定里」界線（王超國 2009 頁 79：
# 外武定里在 1823 年後以曾文溪河道劃界，1871 年溪再改道但行政界沒跟著改）。界線 56 點由 neon 2026-12-05
# 在 baotu1904.jpg 實描（D:\claude\neon_台江史料查核結果_20261205.md 第四項）；只取到第 47 點（120.1282, 23.0480，
# 舊河道接上 1904 鹿耳門溪處），再接 1830 年代的鹿耳門口。
# 舊畫法的水帶（沿舊河道、介於學甲寮浮埔與菅仔埔之間）在新河道北側，改成新浮地（併進學甲寮一帶浮埔）。
# 只改底圖與 GeoJSON；之後要重跑 astra_fix3_20261205.py 與 variants.py。可重跑（已改過就跳過）。
import os,re,json
os.chdir(os.path.dirname(os.path.abspath(__file__)));exec(open('fable_fix.py').read().split('FRAME=')[0])
from shapely import set_precision,union_all,difference,intersection
from shapely.geometry import Polygon,shape,LineString
from shapely.ops import transform
M=R;GRID=1e-5
B=[(120.234,23.1253),(120.23,23.1238),(120.2298,23.1205),(120.2283,23.118),(120.2275,23.116),(120.2266,23.114),(120.2266,23.1105),(120.2252,23.106),(120.2241,23.102),(120.2234,23.0987),(120.2195,23.0993),(120.2188,23.0915),(120.2171,23.0848),(120.2127,23.0837),(120.2098,23.0806),(120.2063,23.0782),(120.2018,23.075),(120.198,23.0721),(120.1965,23.0709),(120.1935,23.068),(120.186,23.0677),(120.18,23.0676),(120.1763,23.0675),(120.1748,23.0684),(120.174,23.0692),(120.17,23.0696),(120.1669,23.0699),(120.1658,23.0715),(120.165,23.0717),(120.1636,23.0704),(120.1625,23.069),(120.1604,23.0672),(120.1597,23.0654),(120.1578,23.0655),(120.156,23.0647),(120.154,23.0626),(120.152,23.0613),(120.1508,23.0596),(120.1495,23.0596),(120.1475,23.0566),(120.145,23.0537),(120.1422,23.0546),(120.14,23.0543),(120.1368,23.0561),(120.1345,23.054),(120.1322,23.052),(120.1282,23.048)]
px=[P(*q) for q in B]
TAIL=[(205.0,556.5),(190.0,560.5),(178.0,562.8),(166.0,565.4),(150.0,569.0)]
pts=[(948.0,10.0)]+px+TAIL   # 北端從圖框外接進來
def cr(P_):
    out='M%.1f,%.1f'%P_[0]
    for i in range(len(P_)-1):
        p0=P_[i-1] if i else P_[i];p1=P_[i];p2=P_[i+1];p3=P_[i+2] if i+2<len(P_) else P_[i+1]
        c1=(p1[0]+(p2[0]-p0[0])/6,p1[1]+(p2[1]-p0[1])/6);c2=(p2[0]-(p3[0]-p1[0])/6,p2[1]-(p3[1]-p1[1])/6)
        out+=' C%.1f,%.1f %.1f,%.1f %.1f,%.1f'%(c1+c2+p2)
    return out
NEWD=cr(pts)
MARK='data-river="baotu1904"'
toLL=lambda g:transform(lambda x,y,z=None:INV(x,y),g)
for fn in ('map_1830s.svg','map_1866_base.svg'):
    s=open(M+fn).read()
    m=re.search(r'<path id="river-4"[^>]*\sd="([^"]*)"',s);old=m.group(1)
    s=s.replace(old,NEWD)  # 白色描邊那條和主線同一個 d
    if MARK in s:
        s=re.sub(r'<text x="\d+" y="\d+" text-anchor="middle" class="river-title" transform="rotate\([^)]*\)">曾文溪主流','<text x="540" y="392" text-anchor="middle" class="river-title" transform="rotate(-4, 540, 392)">曾文溪主流',s)
        open(M+fn,'w').write(s);continue
    s=s.replace('<path id="river-4" class="river" data-name="曾文溪主流（經學甲寮南側入鹿耳門溪）"','<path id="river-4" class="river" %s data-name="曾文溪主流（1823–1871，依 1904 堡圖西港仔堡界線推定）"'%MARK)
    # 南分流改從新河道學甲寮南的折點分出
    s=s.replace('M303.1,447.9 C299.1,472.5 286.2,513.4 284.9,559.8','M%.1f,%.1f C305.0,522.0 288.0,538.0 284.9,559.8'%px[40])
    s=s.replace('<text x="548" y="290" text-anchor="middle" class="river-title" transform="rotate(-34, 548, 290)">曾文溪主流','<text x="540" y="392" text-anchor="middle" class="river-title" transform="rotate(-4, 540, 392)">曾文溪主流')
    open(M+fn,'w').write(s)
# GeoJSON：1830s、1866 水面在新河道北側（舊水帶）的部分 → 學甲寮一帶浮埔；主流線更新
north=Polygon([(948.0,-60.0)]+px[:41]+[(312.0,px[40][1]),(312.0,-60.0)])   # 新河道以北、西邊水帶（x<312）以東
northLL=set_precision(toLL(north),GRID)
D=json.load(open(M+'taijiang_eras.geojson'))
riverLL=[[round(a,5),round(b,5)] for a,b in (INV(x,y) for x,y in pts)]
for e in ('1830s','1866'):
    wf=[f for f in D['features'] if f['properties']['era']==e and f['properties']['kind']=='water'][0]
    xf=[f for f in D['features'] if f['properties']['era']==e and f['properties']['kind']=='newland' and '學甲寮' in f['properties']['name']][0]
    W=set_precision(shape(wf['geometry']),GRID)
    moved=intersection(W,northLL,grid_size=GRID)
    if moved.area<1e-9:print(e,'沒有要搬的水');continue
    W2=difference(W,northLL,grid_size=GRID)
    X2=union_all([set_precision(shape(xf['geometry']),GRID),moved],grid_size=GRID)
    from shapely.geometry import mapping
    wf['geometry']=json.loads(json.dumps(mapping(W2)));xf['geometry']=json.loads(json.dumps(mapping(X2)))
    xf['properties']['name']=xf['properties']['name'].replace('學甲寮一帶浮埔','溪北浮埔（學甲寮、公親寮一帶）')
    xf['properties']['source']=xf['properties'].get('source','')+' 2026-12-05：曾文溪主流改依 1904 堡圖界線後，原沿舊河道的水帶在新河道北側，併入溪北浮埔（示意）。'
    print(e,'搬水 km2 %.2f'%(moved.area*102500*110570/1e6))
for f in D['features']:
    p=f['properties']
    if p['kind']=='river' and p['era']=='1830s' and p['name'].startswith('曾文溪主流'):
        f['geometry']={'type':'LineString','coordinates':riverLL}
        p['name']='曾文溪主流（1823–1871，依 1904 堡圖西港仔堡界線推定）'
        p['source']='王超國 2009 頁 79（圖 4-21）：1904 堡圖外武定里與西港仔堡界線推定為 1823–1871 年曾文溪河道；界線由 neon 2026-12-05 在 baotu1904.jpg 實描，取到舊河道接 1904 鹿耳門溪處，再接 1830 年代鹿耳門口。'
        p['accuracy']='堡圖界線實描約 30–80 公尺；以行政界推定河道'
sideN=set_precision(toLL(Polygon([(948.0,-60.0)]+px+TAIL+[(0.0,569.0),(0.0,-60.0)]).buffer(0)),GRID)
for e in ('1830s','1866'):
    nf=[f for f in D['features'] if f['properties']['era']==e and f['properties']['kind']=='newland']
    xf=[f for f in nf if '學甲寮' in f['properties']['name']][0];gf=[f for f in nf if '菅仔埔' in f['properties']['name']][0]
    N=union_all([set_precision(shape(f['geometry']),GRID) for f in nf],grid_size=GRID)
    from shapely.geometry import mapping
    xf['geometry']=json.loads(json.dumps(mapping(intersection(N,sideN,grid_size=GRID))))
    gf['geometry']=json.loads(json.dumps(mapping(difference(N,sideN,grid_size=GRID))))
json.dump(D,open(M+'taijiang_eras.geojson','w'),ensure_ascii=False)
print('ok')
