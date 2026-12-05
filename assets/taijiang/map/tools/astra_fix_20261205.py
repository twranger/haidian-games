# 依 Astra 審圖報告（tj/astra_審圖報告.md）第一批修正：#10 #11 #13 #21 #31（幾何）
src=open('fable_fix.py').read();exec(src.split('FRAME=')[0])
import json
from shapely.geometry import shape
from shapely import transform as stf
M=R
def px(g):return g.area*(111.0*c/(k*c))*(111.0/k)  # km2
def tolonlat(g):return g
S={n:open(M+n).read() for n in ['map_1823.svg','map_1830s.svg','map_1866_base.svg','map_1904.svg']}
W23=poly_of(getd(S['map_1823.svg'],'water-0'))
def nl(s):return unary_union([poly_of(getd(s,'newland-2')),poly_of(getd(s,'newland-3'))]).buffer(0)
N30=nl(S['map_1830s.svg']);N66=nl(S['map_1866_base.svg'])
W30=poly_of(getd(S['map_1830s.svg'],'water-1'));W66=poly_of(getd(S['map_1866_base.svg'],'water-1'))
# #10 #11：後期的水不會超出 1823 的水，也不和同期浮地重疊
W30n=W30.intersection(W23).difference(N30).buffer(0)
W66n=W66.intersection(W23).intersection(W30.buffer(1)).difference(N66).buffer(0)
# 去掉碎屑
def clean(g,minA=30):
    ps=[p for p in (g.geoms if g.geom_type=='MultiPolygon' else [g]) if p.area>=minA]
    return unary_union(ps).buffer(0)
W30n=clean(W30n);W66n=clean(W66n)
print('W30 %.1f -> %.1f km2, overlap N30 %.2f'%(px(W30),px(W30n),px(W30n.intersection(N30))))
print('W66 %.1f -> %.1f km2, overlap N66 %.2f'%(px(W66),px(W66n),px(W66n.intersection(N66))))
S['map_1830s.svg']=setd(S['map_1830s.svg'],'water-1',d_of(W30n,0.4))
S['map_1866_base.svg']=setd(S['map_1866_base.svg'],'water-1',d_of(W66n,0.4))
# #13：三崁店前 → 柴頭港溪 → 台江（1830 年采訪冊；只畫 1830 年代，示意）
D=json.load(open(M+'taijiang_eras.geojson'))
ctrl=[(120.2470,23.0585),(120.2448,23.0545),(120.2400,23.0480),(120.2330,23.0420),(120.2260,23.0330),(120.2190,23.0250),(120.2134,23.0186)]
pts=G(ctrl)
# 接到 1830 殘存水域：柴頭港往西南最近的水面
end=Point(pts[-1]);from shapely.ops import nearest_points
q=nearest_points(end,W30n.buffer(-2))[1];pts.append((q.x,q.y))
def cr(pts,n=6):
    out=[];P_=[pts[0]]+pts+[pts[-1]]
    for i in range(1,len(P_)-2):
        p0,p1,p2,p3=P_[i-1],P_[i],P_[i+1],P_[i+2]
        for s in range(n):
            t=s/n;t2=t*t;t3=t2*t
            out.append(tuple(0.5*((2*p1[j])+(-p0[j]+p2[j])*t+(2*p0[j]-5*p1[j]+4*p2[j]-p3[j])*t2+(-p0[j]+3*p1[j]-3*p2[j]+p3[j])*t3) for j in (0,1)))
    out.append(pts[-1]);return out
sm=cr(pts)
print('chaitou end dist to water px',end.distance(W30n),'len px',LineString(sm).length)
path='<path id="river-chaitou" class="river" data-name="三崁店前、柴頭港溪入台江（1830 采訪冊，示意）" d="%s" fill="none" stroke="#205E86" stroke-width="2.6" stroke-dasharray="5 4" stroke-linecap="round" stroke-linejoin="round"/>'%line_d(sm)
s=S['map_1830s.svg'];i=s.index('<path id="river-branch-south"');s=s[:i]+path+'\n    '+s[i:];S['map_1830s.svg']=s
# #21 #31：1904 外海用同一條海岸線重建
coast=[f for f in D['features'] if f['properties']['kind']=='coastline'][0]['geometry']['coordinates']
lat0,lat1=coast[-1][1],coast[0][1]
sea_ll=Polygon(coast+[[120.03,lat0-0.02],[120.03,lat1+0.02]]).buffer(0)
SEA04=Polygon(G(coast)+[P(120.03,lat0-0.02),P(120.03,lat1+0.02)]).buffer(0).intersection(box(-20,-20,1020,1041))
old=poly_of(getd(S['map_1904.svg'],'sea-1904'))
print('1904 sea old vs new sym diff km2 %.2f'%px(old.symmetric_difference(SEA04)))
S['map_1904.svg']=setd(S['map_1904.svg'],'sea-1904',d_of(SEA04,0.3))
for n,t in S.items():open(M+n,'w').write(t)
# GeoJSON：水、浮地、海一律由 SVG 幾何換算（#31：預覽與資料同一組幾何）
def ll(g):
    gg=stf(g,lambda a:__import__('numpy').array([INV(x,y) for x,y in a]))
    return gg
def gj(g):
    g=g.simplify(0.5)
    def ring(r):return [list(INV(*q)) for q in r.coords]
    ps=list(g.geoms) if g.geom_type=='MultiPolygon' else [g]
    if len(ps)==1:return {'type':'Polygon','coordinates':[ring(ps[0].exterior)]+[ring(i) for i in ps[0].interiors]}
    return {'type':'MultiPolygon','coordinates':[[ring(p.exterior)]+[ring(i) for i in p.interiors] for p in ps]}
SEA23=poly_of(getd(S['map_1823.svg'],'sea-1823'));SEA30=poly_of(getd(S['map_1830s.svg'],'sea-1830s'));SEA66=poly_of(getd(S['map_1866_base.svg'],'sea-1830s'))
note=' 2026-12-05 依 Astra 審圖：幾何由同名 SVG 換算，水域扣除同期浮地、北界不超過 1823 水域。'
F=D['features'];newF=[]
for f in F:
    p=f['properties'];e,kd=p['era'],p['kind']
    if (e,kd)==('1830s','water'):f['geometry']=gj(W30n);p['source']=p.get('source','')+note
    elif (e,kd)==('1866','water'):f['geometry']=gj(W66n);p['source']=p.get('source','')+note
    elif (e,kd)==('1823','sea'):f['geometry']=gj(SEA23);p['source']=p.get('source','')+' 幾何由 map_1823.svg 換算。'
    elif (e,kd)==('1830s','sea'):f['geometry']=gj(SEA30);p['source']=p.get('source','')+' 幾何由 map_1830s.svg 換算。'
    elif (e,kd)==('1904','sea'):f['geometry']={'type':'Polygon','coordinates':[[list(map(lambda v:round(v,5),q)) for q in sea_ll.exterior.coords]]};p['source']=p.get('source','')+' 2026-12-05 依 Astra 審圖 #21：以 1904 海岸線（kind coastline）重建，北到 23.1303、南到 22.9786。'
    newF.append(f)
if not any(f['properties']['era']=='1866' and f['properties']['kind']=='sea' for f in newF):
    newF.append({'type':'Feature','properties':{'era':'1866','kind':'sea','name':'台灣海峽','source':'幾何由 map_1866_base.svg 換算（2026-12-05）。'},'geometry':gj(SEA66)})
newF.append({'type':'Feature','properties':{'era':'1830s','kind':'river','name':'三崁店前、柴頭港溪入台江（示意）','source':'《臺灣采訪冊》（道光十年，1830）：舊新港溪口受沙壓，上源經三崁店前，通柴頭港溪入台江。線位示意，只取三崁店、柴頭港兩個今址當控制點；Astra 審圖 #13。','accuracy_m':800},'geometry':{'type':'LineString','coordinates':[list(INV(*q)) for q in sm[::2]]+[list(INV(*sm[-1]))]}})
D['features']=newF
json.dump(D,open(M+'taijiang_eras.geojson','w'),ensure_ascii=False,indent=1)
# 驗證：十六寮今址在 1830 水面內的數量
L=[f for f in newF if f['properties']['kind']=='liao']
inw=[f['properties']['name'] for f in L if W30n.contains(Point(P(*f['geometry']['coordinates'])))]
print('1830 十六寮落在水面內：',inw)
print('NE pt in W30n',W30n.contains(Point(P(120.2633,23.1460))))
