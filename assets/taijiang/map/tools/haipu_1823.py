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
# neon 2026-12-05 查核（D:\claude\neon_台江史料查核結果_20261205.md 第一項）：
B_REGION=[(120.20543,23.11069),(120.21121,23.10925),(120.21396,23.10768),(120.21943,23.10261),(120.22267,23.09858),(120.2216,23.0985),(120.2204,23.0934),(120.2187,23.0879),(120.213,23.0895),(120.206,23.0935),(120.202,23.0995),(120.20146,23.10929)]
C_REGION=[(120.202,23.0995),(120.206,23.0935),(120.213,23.0895),(120.2187,23.0879),(120.2176,23.0843),(120.2126,23.0813),(120.2083,23.0785),(120.2084,23.0753),(120.2015,23.0732),(120.195,23.0748),(120.191,23.0795),(120.192,23.0865),(120.1965,23.094)]
B_NAME='港西海埔（管寮南側，1814 年已生芒草；南界與西界示意）'
B_SRC='李文良 2019 頁 5（嘉慶 19 年合約「爭割伊等港西海埔發生芉草」）、頁 20（竿寮港水域同時陸化）。範圍依 neon 2026-12-05 查核，南界與西界無四至，誤差約 0.5–1 公里。'
C_NAME='蘆竹崙一帶（公親寮、新吉附近；有請墾海埔的紀錄，1823 年前哪裡露出水面待考）'
C_SRC='陳素雯 2005 頁 13 註 2（海坪：退潮時露出、漲潮時淹沒）、頁 131 附錄二道光 7 年 9 月示諭「海坪各塭沙泛壅積成浮埔」；李文良 2019 頁 26。範圍依 neon 2026-12-05 查核，南西外緣誤差約 0.5–1 公里。2026-12-06 依 Astra 核實改成「位置待考」：嘉慶年間四姓請墾見戴文鋒、楊家祈〈台江洪氾祭典拜溪墘之研究〉（國家公園學報論文選集・文化資產篇頁 45），屬後人追述，原呈與四至查不到，不能認定公親寮今址當年每天隨潮露出。'
# Astra 2026-12-06（scratchpad astra_潮灘_20261205.md 第一項）：洲仔尾庄西側潮灘。《臺灣采訪冊》〈鹿耳門港〉記低處產蠣、蟹、蛤、蟶；
# 沿李文良 2019 圖一岸形取 250 公尺顯示帶（製圖寬度，不是歷史灘寬）。
T_REGION=[(120.2289,23.0440),(120.2265,23.0440),(120.2236,23.0423),(120.2219,23.0393),(120.2205,23.0374),(120.2192,23.0332),(120.2217,23.0332),(120.2229,23.0374),(120.2244,23.0393),(120.2260,23.0423)]
T_NAME='洲仔尾庄西側潮灘（退潮露出，可採貝；寬度示意）'
T_SRC='《臺灣采訪冊》〈鹿耳門港〉（低處產蠣、蟹、蛤、蟶）；李文良 2019 頁 3 圖一岸形、頁 20–21。Astra 2026-12-06 整理：沿岸取 250 公尺顯示帶，寬度與兩端都不是潮位線。'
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
old+=[f for f in D['features'] if f['properties']['era']=='1823' and f['properties']['kind'] in ('haiping','uncertain','tidal_flat')]
if old:W=union_all([W]+[set_precision(shape(f['geometry']),GRID) for f in old],grid_size=GRID)  # 重跑時先還原
reg=set_precision(Polygon(REGION),GRID)
H=clean(intersection(W,reg,grid_size=GRID))
rb=set_precision(Polygon(B_REGION),GRID);rc=set_precision(Polygon(C_REGION),GRID)
HB=clean(difference(intersection(W,rb,grid_size=GRID),H,grid_size=GRID))
HC=clean(difference(difference(intersection(W,rc,grid_size=GRID),H,grid_size=GRID),HB,grid_size=GRID))
rt=set_precision(Polygon(T_REGION),GRID)
HT=clean(difference(difference(difference(intersection(W,rt,grid_size=GRID),H,grid_size=GRID),HB,grid_size=GRID),HC,grid_size=GRID))
Wn=clean(difference(difference(difference(difference(W,H,grid_size=GRID),HB,grid_size=GRID),HC,grid_size=GRID),HT,grid_size=GRID))
km=lambda g:g.area*102500*110570/1e6
print('海埔A %.2f 港西海埔B %.2f 待考C %.2f 潮灘T %.2f km2'%(km(H),km(HB),km(HC),km(HT)))
wf['geometry']=gj(Wn)
D['features']=[f for f in D['features'] if not (f['properties']['era']=='1823' and f['properties']['kind'] in ('newland','haiping','uncertain','tidal_flat'))]
D['features'].append({'type':'Feature','properties':{'era':'1823','kind':'newland','name':NAME,'source':SRC,'accuracy':'範圍示意（0.1–0.25 公里）'},'geometry':gj(H)})
D['features'].append({'type':'Feature','properties':{'era':'1823','kind':'newland','name':B_NAME,'source':B_SRC,'accuracy':'範圍示意（0.5–1 公里）'},'geometry':gj(HB)})
D['features'].append({'type':'Feature','properties':{'era':'1823','kind':'uncertain','name':C_NAME,'source':C_SRC,'accuracy':'只表示大約在這一帶；水陸與地界都未定'},'geometry':gj(HC)})
D['features'].append({'type':'Feature','properties':{'era':'1823','kind':'tidal_flat','name':T_NAME,'source':T_SRC,'accuracy':'潮灘存在的把握高；寬度與兩端示意（約 0.25 公里）'},'geometry':gj(HT)})
json.dump(D,open(M+'taijiang_eras.geojson','w'),ensure_ascii=False)
s=open(M+'map_1823.svg').read()
od=getd(s,'water-0');s=s.replace(od,dpx(Wn))
s=re.sub(r'<path id="(haipu|haipu-b|haiping|tidalflat)-1823"[^>]*/>','',s)
for pid in ('pat-haiping','pat-uncertain','pat-tidalflat'):s=re.sub(r'<pattern id="%s".*?</pattern>'%pid,'',s,flags=re.S)
# 圖例：舊的海坪列、待考列、潮灘列先拿掉，外框跟著縮（neon_fix post() 會重加）
for row in ('haiping','uncertain','tidalflat'):
    m=re.search(r'<g transform="translate\(38, \d+\)" data-row="%s">.*?</g>'%row,s)
    if m:
        s=s[:m.start()]+s[m.end():]
        s=re.sub(r'(<rect x="24" y="106" width="\d+" height=")(\d+)(")',lambda mm:mm.group(1)+str(int(mm.group(2))-24)+mm.group(3),s,count=1)
i=s.index('<pattern id="pat-newland"')
# 位置待考：淡藍灰底加灰點；潮灘：淡藍底加沙點（Astra 圖例建議）
s=s[:i]+('<pattern id="pat-uncertain" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="#DDE5EA"/><circle cx="3" cy="3" r="1.2" fill="#64748B" opacity="0.6"/><circle cx="9" cy="9" r="1.2" fill="#64748B" opacity="0.6"/></pattern>'
        '<pattern id="pat-tidalflat" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#D3E6EE"/><circle cx="2.5" cy="3" r="1" fill="#A88A4A" opacity="0.75"/><circle cx="7.5" cy="7.5" r="1" fill="#A88A4A" opacity="0.75"/><circle cx="7" cy="2" r="0.7" fill="#A88A4A" opacity="0.5"/></pattern>')+s[i:]
hp='<path id="haipu-1823" class="newland" data-name="%s" d="%s" fill="url(#pat-newland)" stroke="#2A6F68" stroke-width="1.6" stroke-dasharray="5 3" stroke-linejoin="round"/>'%(NAME,dpx(H))
hp+='<path id="haipu-b-1823" class="newland" data-name="%s" d="%s" fill="url(#pat-newland)" stroke="#2A6F68" stroke-width="1.6" stroke-dasharray="5 3" stroke-linejoin="round"/>'%(B_NAME,dpx(HB))
hp='<path id="haiping-1823" class="uncertain" data-name="%s" d="%s" fill="url(#pat-uncertain)" stroke="none"/>'%(C_NAME,dpx(HC))+'<path id="tidalflat-1823" class="tidalflat" data-name="%s" d="%s" fill="url(#pat-tidalflat)" stroke="none"/>'%(T_NAME,dpx(HT))+hp
i=s.index('<g id="newland"');j=s.index('>',i)+1;s=s[:j]+hp+s[j:]
# 公親寮：1823 年以前沒有直接的請墾紀錄，改成今址參照；註明東鄰港口海埔
s=re.sub(r'<g data-name="公親寮" class="record">.*?</g>',
 '<g data-name="公親寮" class="pending"><circle cx="668.5" cy="340.5" r="6" fill="#FAF7F2" fill-opacity="0.6" stroke="#475569" stroke-width="1.8" stroke-dasharray="3 2.5"/><text x="678.5" y="346.5" text-anchor="start" class="liao-label-ghost">公親寮</text></g>',s,flags=re.S)
s=re.sub(r'<g data-neon="haipu-label">.*?</g>','',s)
lab='<g data-neon="haipu-label"><text x="812" y="292" text-anchor="middle" class="port-label" fill="#2A6F68" style="fill:#2A6F68">港口一帶海埔</text><text x="812" y="310" text-anchor="middle" class="port-note">1814 年已積泥成埔，長芒草</text><text x="742" y="176" text-anchor="middle" class="port-label" style="fill:#2A6F68">港西海埔</text><text x="742" y="193" text-anchor="middle" class="port-note">1814 年已長芒草</text><text x="640" y="262" text-anchor="middle" class="port-label" style="fill:#475569">蘆竹崙一帶</text><text x="640" y="279" text-anchor="middle" class="port-note">相傳嘉慶年間有人請墾</text><text x="640" y="295" text-anchor="middle" class="port-note">哪裡露出水面還不清楚</text><text x="868" y="624" text-anchor="start" class="port-label" style="fill:#205E86">潮灘</text><text x="868" y="641" text-anchor="start" class="port-note">退潮露出，可採貝</text></g>'
i=s.index('<g id="label">')+len('<g id="label">');s=s[:i]+lab+s[i:]
# 圖例：1823 已沒有橘色圓圈，換成海埔
s=re.sub(r'<g transform="translate\(38, (\d+)\)"><circle[^>]*stroke="#D95D39"[^>]*/><text[^>]*>區內有早期生產或拓墾紀錄</text></g>',
 lambda m:'<g transform="translate(38, %s)"><rect x="0" y="1" width="22" height="15" rx="3" fill="url(#pat-newland)" stroke="#2A6F68" stroke-width="1.2" stroke-dasharray="4 2"/><text x="32" y="13" font-size="14" font-weight="500" fill="#1E242B">已積泥成埔的海埔</text></g>'%m.group(1),s)
s=s.replace('>已積泥成埔的海埔（1814）</text>','>已積泥成埔的海埔</text>')
open(M+'map_1823.svg','w').write(s)
print('ok')
