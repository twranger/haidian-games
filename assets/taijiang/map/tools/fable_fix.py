# 依 Fable 5.2 審圖報告（台江審圖_fable_20261204.md）修正地圖
import re,math,json
from shapely.geometry import Polygon,LineString,Point,box,MultiPolygon,mapping
from shapely.ops import unary_union
R='/home/claude/haidian-games/assets/taijiang/map/'
c=math.cos(math.radians(23.05));X0,X1,Y1=120.09,120.255,23.13;k=1000/((X1-X0)*c)
P=lambda lo,la:((lo-X0)*c*k,(Y1-la)*k)
INV=lambda x,y:(round(x/(c*k)+X0,5),round(Y1-y/k,5))
G=lambda pts:[P(*q) for q in pts]
def parse(d):
    toks=re.findall(r'[MLCZ]|-?[\d.]+',d);rings=[];cur=[];i=0;cmd=None;pos=None
    while i<len(toks):
        t=toks[i]
        if t in 'MLCZ':
            cmd=t;i+=1
            if t=='Z':
                if cur:rings.append(cur);cur=[]
            continue
        if cmd=='M':
            if cur:rings.append(cur)
            pos=(float(toks[i]),float(toks[i+1]));cur=[pos];i+=2;cmd='L'
        elif cmd=='L':
            pos=(float(toks[i]),float(toks[i+1]));cur.append(pos);i+=2
        elif cmd=='C':
            p1=(float(toks[i]),float(toks[i+1]));p2=(float(toks[i+2]),float(toks[i+3]));p3=(float(toks[i+4]),float(toks[i+5]));i+=6
            p0=pos
            for s in range(1,9):
                t_=s/8;a=(1-t_)**3;b=3*(1-t_)**2*t_;cc=3*(1-t_)*t_**2;dd=t_**3
                cur.append((a*p0[0]+b*p1[0]+cc*p2[0]+dd*p3[0],a*p0[1]+b*p1[1]+cc*p2[1]+dd*p3[1]))
            pos=p3
    if cur:rings.append(cur)
    return rings
def poly_of(d):
    polys=[Polygon(r).buffer(0) for r in parse(d) if len(r)>2]
    # 外環與內洞以 evenodd：依面積排序做 symmetric difference
    g=None
    for p in sorted(polys,key=lambda p:-p.area):
        g=p if g is None else g.symmetric_difference(p)
    return g.buffer(0)
def d_of(g,tol=0.6):
    g=g.simplify(tol);out=[]
    for p in (g.geoms if g.geom_type=='MultiPolygon' else [g]):
        if p.is_empty:continue
        for r in [p.exterior]+list(p.interiors):out.append('M'+' L'.join('%.1f,%.1f'%q for q in list(r.coords)[:-1])+' Z')
    return ' '.join(out)
def line_d(pts):return 'M'+' L'.join('%.1f,%.1f'%q for q in pts)
def getd(s,pid):return re.search(r'<path id="%s"[^>]*? d="([^"]*)"'%re.escape(pid),s).group(1)
def setd(s,pid,nd):
    od=getd(s,pid);return s.replace('d="'+od+'"','d="'+nd+'"')
def geo(g):
    g=g.simplify(0.6)
    def ring(r):return [list(INV(*q)) for q in r.coords]
    ps=list(g.geoms) if g.geom_type=='MultiPolygon' else [g]
    if len(ps)==1:return {'type':'Polygon','coordinates':[ring(ps[0].exterior)]+[ring(i) for i in ps[0].interiors]}
    return {'type':'MultiPolygon','coordinates':[[ring(p.exterior)]+[ring(i) for i in p.interiors] for p in ps]}
FRAME=box(-200,-200,1200,1250)
# ---- 共用修正形狀（像素座標）----
south_ext=Polygon(G([(120.2120,23.0185),(120.2040,23.0120),(120.1975,23.0050),(120.1945,22.9990),(120.1930,22.9900),(120.1900,22.9800),(120.1880,22.9750),(120.1875,22.9690),
                     (120.1665,22.9690),(120.1660,22.9750),(120.1640,22.9800),(120.1625,22.9880),(120.1640,22.9950),(120.1660,23.0005),(120.1720,23.0045),(120.1800,23.0080),(120.1950,23.0150),(120.2050,23.0200)]))   # #4 1842 年前安平與府城之間是水
ne_cut=Polygon(G([(120.2394,23.0615),(120.2330,23.0800),(120.2290,23.0910),(120.2230,23.0990),(120.2170,23.1050),(120.2120,23.1100),(120.2035,23.1111),(120.2035,23.16),(120.32,23.16),(120.32,23.0615)]))  # #5
nw_sea=Polygon(G([(120.05,23.0951),(120.105,23.0951),(120.105,23.14),(120.05,23.14)]))   # #7 海往北延，不留水平切線
nw_flat=Polygon(G([(120.105,23.085),(120.135,23.085),(120.135,23.14),(120.105,23.14)]))  # #7 沙洲／潮埔（示意）
dagang=Polygon(G([(120.1390,23.0120),(120.1570,23.0040),(120.1560,22.9985),(120.1470,22.9960),(120.1360,23.0010),(120.1330,23.0095)]))  # #8 1830s 大港放寬（示意）
xiding=Polygon(G([(120.2000,23.0360),(120.2050,23.0280),(120.2140,23.0290),(120.2220,23.0340),(120.2250,23.0430),(120.2100,23.0440)]))  # #9 1866 菅仔埔南緣
TIDAL_STYLE='fill="#E4EEF2" stroke="#205E86" stroke-width="1.6" stroke-dasharray="5 4" stroke-linejoin="round"'
SCALE='<g id="scale" transform="translate(40,950)"><rect x="-10" y="-22" width="150" height="44" rx="8" fill="#FAF7F2" fill-opacity="0.92" stroke="#E3DED7"/><path d="M0 6 H119 M0 0 V12 M59.5 3 V9 M119 0 V12" stroke="#1E242B" stroke-width="2" fill="none"/><text x="0" y="-6" font-size="13" font-weight="500" fill="#1E242B">0</text><text x="119" y="-6" text-anchor="middle" font-size="13" font-weight="500" fill="#1E242B">2 公里</text></g>'
def common_labels(s):
    s=s.replace('>鹿耳門（土城）<','>古鹿耳門・土城說<').replace('>鹿耳門（顯宮）<','>古鹿耳門・顯宮說<')
    if 'id="scale"' not in s:s=s.replace('<g id="legend">',SCALE+'\n    <g id="legend">',1)
    return s
def nw_fix(s,sea_id):
    sea=poly_of(getd(s,sea_id));sea2=unary_union([sea,nw_sea]).buffer(0)
    s=setd(s,sea_id,d_of(sea2))
    return s,sea2
out={}
# ---- 1823 ----
s=open(R+'map_1823.svg').read()
s,sea23=nw_fix(s,'sea-1823')
w=poly_of(getd(s,'water-0'));w=unary_union([w,south_ext]).difference(ne_cut).difference(sea23).buffer(0)
s=setd(s,'water-0',d_of(w))
flat=nw_flat.difference(sea23).difference(w)
s=re.sub(r'<g id="tidal">.*?</g>','<g id="tidal"><path class="tidal" data-name="沙洲／潮埔（示意）" d="%s" %s/></g>'%(d_of(flat),TIDAL_STYLE),s,count=1,flags=re.S)
s=common_labels(s).replace('>鹿耳門</text>','>古鹿耳門・顯宮說</text>',1)
open(R+'map_1823.svg','w').write(s);out['1823']={'water':w}
# ---- 1830（基底 map_1830s.svg）與 1866（另存 map_1866_base.svg）----
base=open(R+'map_1830s.svg').read()
base,sea30=nw_fix(base,'sea-1830s')
w30=poly_of(getd(base,'water-1'));n2=poly_of(getd(base,'newland-2'));n3=poly_of(getd(base,'newland-3'))
river=LineString(parse(getd(base,'river-4'))[0]).buffer(14)
ring=w30.intersection(Polygon(G([(120.200,23.045),(120.26,23.045),(120.26,23.105),(120.200,23.105)]))).difference(river)   # #6 東側水圈
ring=unary_union([g for g in (ring.geoms if hasattr(ring,'geoms') else [ring]) if g.area>200])
n2b=unary_union([n2,ring]).buffer(0)
def build(yr):
    s=base
    if yr==1830:
        w=unary_union([w30.difference(ring),south_ext,dagang]).difference(sea30).buffer(0); n=n2b
        tid=getd(s,'tidal-luermen')
    else:
        w=unary_union([w30.difference(ring),dagang]).difference(sea30).difference(xiding).buffer(0); n=unary_union([n2b,xiding]).buffer(0)
        s=re.sub(r'<path id="tidal-luermen"[^>]*/>','',s)
        s=s.replace('>鹿耳門（淤淺）<','>古鹿耳門・顯宮說（1841 年填塞）<').replace('>1840 年：小船亦難出入<','>1840 年廢口，次年填石封港<')
    s=setd(s,'water-1',d_of(w));s=setd(s,'newland-2',d_of(n))
    flat=nw_flat.difference(sea30).difference(w).difference(n).difference(n3)
    s=s.replace('<g id="tidal">','<g id="tidal"><path class="tidal" data-name="沙洲／潮埔（示意）" d="%s" %s/>'%(d_of(flat),TIDAL_STYLE),1)
    s=common_labels(s).replace('>鹿耳門（淤淺）<','>古鹿耳門・顯宮說（淤淺）<')
    out[str(yr)]={'water':w,'newland':n,'newland3':n3}
    return s
open(R+'map_1830s.svg','w').write(build(1830))
open(R+'map_1866_base.svg','w').write(build(1866))
# ---- 1904 ----
s=open(R+'map_1904.svg').read()
zw=[(120.2341,23.1242),(120.2212,23.1207),(120.2168,23.1151),(120.2119,23.1101),(120.2069,23.1045),(120.2036,23.0999),(120.2014,23.0939),(120.2006,23.0898),(120.1995,23.0848),(120.1970,23.0803),(120.1904,23.0777),(120.1822,23.0818),(120.1778,23.0839),(120.1684,23.0852),(120.1651,23.0869),(120.1618,23.0899),(120.1585,23.0925),(120.1541,23.0945),(120.1492,23.0951),(120.1442,23.0941),(120.1393,23.0915),(120.1349,23.0879),(120.1313,23.0849)]
zw_nw=[(120.1313,23.0849),(120.1294,23.0889),(120.1269,23.0920),(120.1234,23.0947),(120.1190,23.0970),(120.1134,23.0986),(120.1068,23.0996),(120.0969,23.0999),(120.0892,23.1003),(120.0749,23.0999)]
# 東段要接上圖幅外：往東北延伸
zw=[(120.262,23.1300)]+zw
s=setd(s,'river-zw-1904',line_d(G(zw+zw_nw[1:])))
bed=LineString(G(zw+zw_nw[1:])).buffer(0.0595*110*1.0,cap_style=2,join_style=1)
s=setd(s,'river-zw-bed-1904',d_of(bed))
ys=[(120.2324,23.0387),(120.2276,23.0339),(120.2221,23.0280),(120.2178,23.0247),(120.2141,23.0229),(120.2099,23.0224),(120.2044,23.0210),(120.1989,23.0199),(120.1940,23.0188),(120.1891,23.0175),(120.1843,23.0157),(120.1806,23.0129),(120.1770,23.0098),(120.1727,23.0075),(120.1672,23.0064)]
s=setd(s,'river-ys-1904',line_d(G(ys)))
lag=[(120.1351,23.0245),(120.1358,23.0270),(120.1353,23.0376),(120.1358,23.0452),(120.1401,23.0475),(120.1450,23.0477),(120.1514,23.0506),(120.1528,23.0430),(120.1583,23.0428),(120.1617,23.0409),(120.1610,23.0376),(120.1564,23.0369),(120.1546,23.0333),(120.1564,23.0304),(120.1610,23.0312),(120.1606,23.0224),(120.1683,23.0220),(120.1702,23.0152),(120.1748,23.0089),(120.1693,23.0068),(120.1610,23.0047),(120.1546,23.0051),(120.1495,23.0009),(120.1450,22.9975),(120.1427,23.0017),(120.1399,23.0110),(120.1372,23.0194)]
lagp=Polygon(G(lag)).buffer(0)
s=setd(s,'water-sicao-1904',d_of(lagp))
s=s.replace('data-name="四草湖（含湖中沙洲）"','data-name="四草湖（水道與潮埔）"')
ch=[(120.1532,23.0051),(120.1500,23.0099),(120.1491,23.0135),(120.1472,23.0194),(120.1463,23.0245),(120.1472,23.0296),(120.1486,23.0346),(120.1491,23.0388),(120.1509,23.0452),(120.1514,23.0506)]
chb=[(120.1463,23.0245),(120.1401,23.0224),(120.1358,23.0258)]
if 'id="sicao-channel"' not in s:
    s=s.replace('<g id="tidal">','<g id="tidal"><path id="sicao-channel" data-name="四草湖主水道" d="%s %s" fill="none" stroke="#205E86" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity="0.85"/>'%(line_d(G(ch)),line_d(G(chb))),1)
s=setd(s,'canal-zf-1904',line_d(G([(120.1364,23.0256),(120.1024,23.0596)])))
s=s.replace('data-name="竹筏港（1904 可見堤岸段）"','data-name="堡圖上的筆直水道（竹筏港一帶）"')
s=s.replace('<path d="M128 302 L104 278 M104 278 L104 292 M104 278 L118 278"','<path d="M130 290 L102 290 M102 290 L112 281 M102 290 L112 299"')
s=common_labels(s).replace('>鹿耳門</text>','>古鹿耳門・顯宮說</text>',1)
open(R+'map_1904.svg','w').write(s)
# ---- GeoJSON ----
GJ=json.load(open(R+'taijiang_eras.geojson'));F=GJ['features']
SRC='依 Fable 5.2 審圖（2026-12-04，台江審圖_fable_20261204.md）修正'
def upd(era,kind,name_sub,g):
    for f in F:
        p=f['properties']
        if p['era']==era and p['kind']==kind and name_sub in p['name']:
            f['geometry']=geo(g);p['source']=p.get('source','')+'；'+SRC;return True
    return False
upd('1823','water','台江內海',out['1823']['water'])
upd('1830s','water','台江殘存水域',out['1830']['water']);upd('1830s','newland','菅仔埔',out['1830']['newland'])
F.append({'type':'Feature','properties':{'era':'1866','kind':'water','name':'台江殘存水域（1866，示意）','source':'沿用 1830s，再依 Fable 審圖：1842 年後府城與安平連陸、菅仔埔南緣南推、大港放寬；'+SRC},'geometry':geo(out['1866']['water'])})
F.append({'type':'Feature','properties':{'era':'1866','kind':'newland','name':'菅仔埔（1866，示意）','source':SRC},'geometry':geo(out['1866']['newland'])})
def lg(pts):return {'type':'LineString','coordinates':[list(q) for q in pts]}
for f in F:
    p=f['properties']
    if p['era']=='1904' and p['kind']=='river' and p['name'].startswith('曾文溪'):f['geometry']=lg(zw+zw_nw[1:]);p['source']+='；'+SRC+'（中段改依堡圖）'
    if p['era']=='1904' and p['kind']=='river' and p['name'].startswith('鹽水溪'):f['geometry']=lg(ys);p['source']+='；'+SRC
    if p['era']=='1904' and p['kind']=='water' and p['name'].startswith('四草湖'):f['geometry']={'type':'Polygon','coordinates':[[list(q) for q in lag+[lag[0]]]]};p['name']='四草湖（水道與潮埔）';p['source']+='；'+SRC+'（含西半邊，刪除誤判的兩個沙洲）'
    if p['era']=='1904' and p['kind']=='canal':f['geometry']=lg([(120.1364,23.0256),(120.1024,23.0596)]);p['name']='堡圖上的筆直水道（竹筏港一帶）'
F[:]=[f for f in F if not (f['properties']['era']=='1904' and f['properties']['kind']=='river_bed')]
json.dump(GJ,open(R+'taijiang_eras.geojson','w'),ensure_ascii=False)
for yr in ['1830','1866']:
    W=out[yr]['water'];N=out[yr]['newland']
    for n,q in [('安平古堡',(120.1606,23.0015)),('接官亭',(120.1957,22.9970)),('溪頂寮',(120.2137,23.0324)),('五塊寮',(120.2270,23.0613))]:
        pt=Point(P(*q));print(yr,n,'水' if W.contains(pt) else ('新浮地' if N.contains(pt) else '陸'))
pt=Point(P(120.2201,23.1074));print('1823 菅寮','水' if out['1823']['water'].contains(pt) else '陸')
