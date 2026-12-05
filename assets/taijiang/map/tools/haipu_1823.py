# 1823 圖：東北角「港口濕地」在 1823 年以前已積泥成埔（李文良〈積泥成埔〉，《臺灣史研究》26:3，2019）。
# 範圍取自該文圖一「十八世紀晚期的臺江內海及周邊庄社」的虛線墾區，用 港口、六塊寮、中崙、港仔尾、三崁店
# 五個今址做仿射對位（殘差 36–248 公尺），只取落在原本 1823 內海水面裡的部分。可重跑。
import os,re,json
os.chdir(os.path.dirname(os.path.abspath(__file__)));exec(open('fable_fix.py').read().split('FRAME=')[0])
from shapely import set_precision,difference,intersection,union_all
from shapely.geometry import shape,Polygon
GRID=1e-5;M=R
REGION=[(120.2257,23.1045),(120.2286,23.1053),(120.2311,23.1038),(120.2352,23.1017),(120.2354,23.099),(120.2385,23.0968),(120.2395,23.0949),(120.2387,23.0869),(120.2365,23.0822),(120.2351,23.0786),(120.2341,23.0758),(120.2325,23.0712),(120.2263,23.071),(120.2232,23.0727),(120.2212,23.0737),(120.216,23.0733),(120.2126,23.075),(120.2084,23.0753),(120.2083,23.0785),(120.2126,23.0813),(120.2176,23.0843),(120.2187,23.0879),(120.2204,23.0934),(120.2216,23.0985),(120.2254,23.0988)]
NAME='港口一帶海埔（1814 年已積泥成埔，示意）'
SRC=('李文良〈積泥成埔：清代臺江內海「港口濕地」的築塭與認墾〉，《臺灣史研究》26:3（2019），頁 1-37：'
     '嘉慶 19 年（1814）港口、埔尾、油車三庄合約稱原有兩座魚塭「近幸積泥成埔，間有栽種芒草」（頁 5）；'
     '道光 7 年（1827）臺灣道勘丈分墾，園 13 甲、草埔約 56 甲（頁 23-25）。範圍依該文圖一虛線墾區，以五個今址仿射對位，誤差約 0.1-0.25 公里。')
def clean(g):
    ps=[p for p in getattr(g,'geoms',[g]) if p.geom_type=='Polygon' and p.area>3e-7]
    return union_all(ps)
def gj(g):
    ring=lambda r:[[round(x,5),round(y,5)] for x,y in r.coords]
    ps=[p for p in getattr(g,'geoms',[g]) if p.geom_type=='Polygon']
    if len(ps)==1:return {'type':'Polygon','coordinates':[ring(ps[0].exterior)]+[ring(i) for i in ps[0].interiors]}
    return {'type':'MultiPolygon','coordinates':[[ring(p.exterior)]+[ring(i) for i in p.interiors] for p in ps]}
def dpx(g):
    out=[]
    for p in getattr(g,'geoms',[g]):
        if p.geom_type!='Polygon':continue
        for r in [p.exterior]+list(p.interiors):out.append('M'+' L'.join('%.2f,%.2f'%P(*q) for q in list(r.coords)[:-1])+' Z')
    return ' '.join(out)
D=json.load(open(M+'taijiang_eras.geojson'))
wf=[f for f in D['features'] if f['properties']['era']=='1823' and f['properties']['kind']=='water'][0]
old=[f for f in D['features'] if f['properties']['era']=='1823' and f['properties']['kind']=='newland']
W=set_precision(shape(wf['geometry']),GRID)
if old:W=union_all([W]+[set_precision(shape(f['geometry']),GRID) for f in old],grid_size=GRID)  # 重跑時先還原
reg=set_precision(Polygon(REGION),GRID)
H=clean(intersection(W,reg,grid_size=GRID));Wn=clean(difference(W,H,grid_size=GRID))
print('海埔 km2 %.2f'%(H.area*102500*110570/1e6))
wf['geometry']=gj(Wn)
D['features']=[f for f in D['features'] if not (f['properties']['era']=='1823' and f['properties']['kind']=='newland')]
D['features'].append({'type':'Feature','properties':{'era':'1823','kind':'newland','name':NAME,'source':SRC,'accuracy':'範圍示意（0.1–0.25 公里）'},'geometry':gj(H)})
json.dump(D,open(M+'taijiang_eras.geojson','w'),ensure_ascii=False)
s=open(M+'map_1823.svg').read()
od=getd(s,'water-0');s=s.replace(od,dpx(Wn))
s=re.sub(r'<path id="haipu-1823"[^>]*/>','',s)
hp='<path id="haipu-1823" class="newland" data-name="%s" d="%s" fill="url(#pat-newland)" stroke="#2A6F68" stroke-width="1.6" stroke-dasharray="5 3" stroke-linejoin="round"/>'%(NAME,dpx(H))
i=s.index('<g id="newland"');j=s.index('>',i)+1;s=s[:j]+hp+s[j:]
# 公親寮：1823 年以前沒有直接的請墾紀錄，改成今址參照；註明東鄰港口海埔
s=re.sub(r'<g data-name="公親寮" class="record">.*?</g>',
 '<g data-name="公親寮" class="pending"><circle cx="668.5" cy="340.5" r="6" fill="#FAF7F2" fill-opacity="0.6" stroke="#475569" stroke-width="1.8" stroke-dasharray="3 2.5"/><text x="678.5" y="346.5" text-anchor="start" class="liao-label-ghost">公親寮</text></g>',s,flags=re.S)
s=re.sub(r'<g data-neon="haipu-label">.*?</g>','',s)
lab='<g data-neon="haipu-label"><text x="812" y="292" text-anchor="middle" class="port-label" fill="#2A6F68" style="fill:#2A6F68">港口一帶海埔</text><text x="812" y="310" text-anchor="middle" class="port-note">1814 年已積泥成埔，長芒草</text></g>'
i=s.index('<g id="label">')+len('<g id="label">');s=s[:i]+lab+s[i:]
# 圖例：1823 已沒有橘色圓圈，換成海埔
s=re.sub(r'<g transform="translate\(38, (\d+)\)"><circle[^>]*stroke="#D95D39"[^>]*/><text[^>]*>區內有早期生產或拓墾紀錄</text></g>',
 lambda m:'<g transform="translate(38, %s)"><rect x="0" y="1" width="22" height="15" rx="3" fill="url(#pat-newland)" stroke="#2A6F68" stroke-width="1.2" stroke-dasharray="4 2"/><text x="32" y="13" font-size="14" font-weight="500" fill="#1E242B">已積泥成埔的海埔（1814）</text></g>'%m.group(1),s)
open(M+'map_1823.svg','w').write(s)
print('ok')
