# 依 Astra 第二輪核實（2026-12-05，核 6f660f1）：
# 水面扣掉口內出水沙線、水面／新浮地／出水沙線在 SVG 與 GeoJSON 都用同一串頂點；
# 1904 海面只填色、海岸線另描且停在堡圖描線南端；補 1830 港道；港點改名；新浮地來源補回。
import os,json,math
os.chdir(os.path.dirname(os.path.abspath(__file__)));exec(open('fable_fix.py').read().split('FRAME=')[0])
from shapely import set_precision,wkt,intersection,difference,union_all
from shapely.geometry import shape
from shapely.ops import transform
M=R;GRID=1e-5
toLL=lambda g:transform(lambda x,y,z=None:INV(x,y),g)
D=json.load(open(M+'taijiang_eras.geojson'));LG=json.load(open('/tmp/luermen_geom.json'))
def clean(g,minA=3e-7):
    ps=[p for p in (g.geoms if hasattr(g,'geoms') else [g]) if p.geom_type=='Polygon' and p.area>=minA]
    return union_all(ps)
def feats(era,kind):return [f for f in D['features'] if f['properties']['era']==era and f['properties']['kind']==kind]
def geo(era,kind):return set_precision(union_all([shape(f['geometry']) for f in feats(era,kind)]),GRID)
def gj(g):
    ring=lambda r:[[round(x,5),round(y,5)] for x,y in r.coords]
    ps=[p for p in (g.geoms if hasattr(g,'geoms') else [g]) if p.geom_type=='Polygon']
    if len(ps)==1:return {'type':'Polygon','coordinates':[ring(ps[0].exterior)]+[ring(i) for i in ps[0].interiors]}
    return {'type':'MultiPolygon','coordinates':[[ring(p.exterior)]+[ring(i) for i in p.interiors] for p in ps]}
def dpx(g):
    out=[]
    for p in (g.geoms if hasattr(g,'geoms') else [g]):
        if p.geom_type!='Polygon':continue
        for r in [p.exterior]+list(p.interiors):out.append('M'+' L'.join('%.2f,%.2f'%P(*q) for q in list(r.coords)[:-1])+' Z')
    return ' '.join(out)
m2=lambda g:g.area*(111320*math.cos(math.radians(23.05)))*110570
KEY={'1823':'1823','1830s':'1830','1866':'1866'}
from shapely import polygonize,get_parts,boundary
from shapely.prepared import prep
# 原料：第一次跑時從 SVG 換算、之後從 GeoJSON 讀回（水面加回沙線＝沙線出水前的水面範圍）
SB0={e:set_precision(toLL(wkt.loads(LG[kk]['inner'])),GRID) for e,kk in KEY.items()}
SBFULL=dict(SB0)
# 2026-12-05 neon 審圖：曾文溪主流改道後從鹿耳門出海，口內出水沙線讓出河道（河線兩側各 5 像素）
import re as _re
from shapely.geometry import LineString as _LS
def _river_px(fn,rid='river-4'):
    d=_re.search(r'<path id="%s"[^>]*\sd="([^"]*)"'%rid,open(M+fn).read()).group(1)
    tok=_re.findall(r'[MLC]|-?[\d.]+,-?[\d.]+',d);pts=[];cur=None;i=0
    while i<len(tok):
        t=tok[i]
        if t in 'ML':cur=tuple(map(float,tok[i+1].split(',')));pts.append(cur);i+=2
        elif t=='C':
            c1,c2,p3=[tuple(map(float,tok[i+j].split(','))) for j in (1,2,3)]
            for n in range(1,13):
                u=n/12;pts.append(tuple((1-u)**3*cur[q]+3*(1-u)**2*u*c1[q]+3*(1-u)*u*u*c2[q]+u**3*p3[q] for q in (0,1)))
            cur=p3;i+=4
        else:i+=1
    return _LS(pts)
for e,fn in (('1830s','map_1830s.svg'),('1866','map_1866_base.svg')):
    rb=_river_px(fn).buffer(5)
    SB0[e]=set_precision(toLL(clean(wkt.loads(LG[KEY[e]]['inner']).difference(rb),0)),GRID)
# 1823 的海埔、海坪（haipu_1823.py）算在當年內海範圍裡：後來的新浮地可以長在上面，但不是 1823 的水面
L23=[shape(f['geometry']) for f in D['features'] if f['properties']['era']=='1823' and f['properties']['kind'] in ('newland','haiping','uncertain')]
# 1823 潮灘（tidal_flat）：當年不是水面，但後來的年代照原本的水面處理（不併進新浮地）
T23=[shape(f['geometry']) for f in D['features'] if f['properties']['era']=='1823' and f['properties']['kind']=='tidal_flat']
T23=set_precision(union_all(T23),GRID) if T23 else Polygon()
L23=set_precision(union_all(L23),GRID) if L23 else Polygon()
RAW={'W23':union_all([geo('1823','water'),SB0['1823'],L23,T23]),'SB23':SB0['1823'],'L23':L23,'T23':T23}
NLF={}
for e in ('1830s','1866'):
    RAW['W'+e]=union_all([geo(e,'water'),SBFULL[e]]);RAW['SB'+e]=SB0[e]
    for f in feats(e,'newland'):NLF[(e,f['properties']['name'])]=set_precision(shape(f['geometry']),GRID)
# 所有邊界放在同一個格點上打結、圍成小面，再依小面屬於誰分類：相鄰的兩種東西必定共用同一串頂點
lines=[boundary(g) for g in list(RAW.values())+list(NLF.values())]
noded=union_all(lines,grid_size=GRID)
faces=[f for f in get_parts(polygonize(get_parts(noded))) if f.area>0]
print('faces',len(faces))
PR={kk:prep(v) for kk,v in RAW.items()};PN={kk:prep(v) for kk,v in NLF.items()}
inn=lambda pr,f:pr.contains(f.representative_point())
W={};SB={};NL={}
def U(fs):return union_all(fs) if fs else Polygon()
w23=[f for f in faces if inn(PR['W23'],f) and not inn(PR['SB23'],f) and not inn(PR['L23'],f) and not inn(PR['T23'],f)];W['1823']=U(w23);SB['1823']=U([f for f in faces if inn(PR['SB23'],f)])
for e in ('1830s','1866'):
    ks=[kk for kk in NLF if kk[0]==e]
    # 新浮地只能出現在 1823 年的內海範圍裡（neon 審圖：菅寮一帶原本就是陸地）
    for kk in ks:NL[kk]=U([f for f in faces if inn(PN[kk],f) and inn(PR['W23'],f)])
    innl=lambda f:any(inn(PN[kk],f) for kk in ks)
    SB[e]=U([f for f in faces if inn(PR['SB'+e],f) and not innl(f)])
    W[e]=U([f for f in faces if inn(PR['W'+e],f) and inn(PR['W23'],f) and not inn(PR['SB23'],f) and not inn(PR['L23'],f) and not innl(f) and not inn(PR['SB'+e],f)])
    # 1830、1866：內海範圍裡沒被分類的小面（來源圖層的縫）和很小的殘水，併進相鄰最長的那塊新浮地
    if ks:
        wfs=[f for f in faces if inn(PR['W'+e],f) and inn(PR['W23'],f) and not inn(PR['SB23'],f) and not inn(PR['L23'],f) and not innl(f) and not inn(PR['SB'+e],f)]
        wU=U(wfs);small=set()
        for g in getattr(wU,'geoms',[wU]):
            if g.area<2e-6:small.add(g.representative_point().wkt)
        for f in faces:
            if not inn(PR['W23'],f):continue
            inW=f in wfs;inN=innl(f);inS=inn(PR['SB'+e],f) or inn(PR['SB23'],f)
            if inS or inN:continue
            if inW:
                host=[g for g in getattr(wU,'geoms',[wU]) if g.contains(f.representative_point())]
                if not host or host[0].area>=2e-6:continue
            best=max(ks,key=lambda kk:f.exterior.intersection(NL[kk].boundary).length if not NL[kk].is_empty else 0)
            if NL[best].is_empty or f.exterior.intersection(NL[best].boundary).length==0:continue
            NL[best]=union_all([NL[best],f])
            if inW:wfs.remove(f)
        W[e]=U(wfs)
    NL[e]=union_all([NL[kk] for kk in ks])
W={kk:clean(v) for kk,v in W.items()}
for e in KEY:
    nl=NL.get(e)
    print(e,'water∩sandbar %.1f'%m2(W[e].intersection(SB[e])),'water∩newland %.1f'%(m2(W[e].intersection(nl)) if nl else 0),
          'outside1823 %.1f'%m2(W[e].difference(W['1823'])) if e!='1823' else '')
# ---- GeoJSON ----
OLD=json.load(open('/tmp/geo_0566080.json'))
oldsrc={(f['properties']['era'],f['properties']['name']):f['properties'].get('source','') for f in OLD['features'] if f['properties']['kind']=='newland'}
SRC30=oldsrc[('1830s','菅仔埔（1823 年後浮覆）')].replace('不再為寮址外推（寮依成庄年代分回合出現，見 SOURCES.md）；','已撤銷寮址周圍 300 公尺人工外推；')
NOTE='2026-12-05 依 Astra 核實：幾何換算到 0.00001 度格點，和同期水面、出水沙線共用同一串頂點。'
for f in D['features']:
    p=f['properties'];e,kd=p['era'],p['kind']
    if kd=='water' and e in W:
        f['geometry']=gj(W[e]);p['source']=p.get('source','').split(' 2026-12-05')[0]+' 2026-12-05：扣掉同期口內出水沙線（kind sandbar）；口外水底沙線仍算水面。'
    if kd=='sandbar' and e in SB:f['geometry']=gj(SB[e])
    if kd=='newland' and e!='1823':
        f['geometry']=gj(NL[(e,p['name'])])
        if e=='1830s':p['source']=SRC30+'。'+NOTE
        elif '菅仔埔' in p['name']:p['source']=oldsrc.get(('1866','菅仔埔（1866，示意）'),'')+'；底圖同 1830 年代（中研院臺史所〈十九世紀臺灣西南部海岸線〉，depositar rf04，CC BY-NC-SA 4.0，TWD67 近似換算），1866 範圍為示意推定。'+NOTE
        else:p['source']='底圖同 1830 年代學甲寮一帶浮埔（中研院臺史所〈十九世紀臺灣西南部海岸線〉，depositar rf04，CC BY-NC-SA 4.0，TWD67 近似換算），1866 範圍為示意推定。'+NOTE
    if kd=='port' and e=='1830s' and p['name']=='四草湖口（大港）':
        p['name']='大港（安平側）';p['former_name']='四草湖口（大港）'
    if kd=='channel' and e=='1823':ch=f
D['features']=[f for f in D['features'] if not (f['properties']['kind']=='channel' and f['properties']['era']=='1830s')]
D['features'].append({'type':'Feature','properties':{'era':'1830s','kind':'channel','name':'鹿耳門港道（港槽線位示意、港內淤淺）','source':'1830 年代港槽位置查不到，沿用 1823 示意線；《臺灣采訪冊》〈鹿耳門港〉記港內淤淺，往來船隻改泊外港。'},'geometry':ch['geometry']})
json.dump(D,open(M+'taijiang_eras.geojson','w'),ensure_ascii=False)
# ---- SVG：水面、新浮地、出水沙線用同一串頂點寫回 ----
for e,fn,wid in (('1823','map_1823.svg','water-0'),('1830s','map_1830s.svg','water-1'),('1866','map_1866_base.svg','water-1')):
    s=open(M+fn).read()
    s=setd(s,wid,dpx(W[e]));s=setd(s,'sandbar-luermen',dpx(SB[e]))
    if e!='1823':
        for pid,nm in (('newland-2','菅仔埔'),('newland-3','學甲寮')):
            g=union_all([v for kk,v in NL.items() if isinstance(kk,tuple) and kk[0]==e and nm in kk[1]])
            s=setd(s,pid,dpx(g))
    open(M+fn,'w').write(s)
# ---- 1904：海面只填色，海岸線另描（停在堡圖描線南端 22.9786） ----
s=open(M+'map_1904.svg').read()
if 'shore-1904' not in s:
    s=s.replace('class="sea" data-name="台灣海峽" d=','class="sea" data-name="台灣海峽" stroke="none" d=',1) if 'data-name="台灣海峽" stroke="none"' not in s else s
    import re
    s=re.sub(r'(<path id="sea-1904"[^>]*?) fill="#8FBAD3" stroke="#205E86" stroke-width="2" stroke-linejoin="round"/>',r'\1 fill="#8FBAD3"/>',s)
    s=s.replace(' stroke="none" d=',' d=',1)
    coast=[f for f in D['features'] if f['properties']['kind']=='coastline'][0]['geometry']['coordinates']
    cl='<path id="coast-1904" class="coastline" data-name="1904 堡圖海岸線（描到北緯 22.9786 為止）" d="M'+' L'.join('%.1f,%.1f'%P(*q) for q in coast)+'" fill="none" stroke="#205E86" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>'
    s=re.sub(r'<path id="coast-1904"[^>]*/>','',s)
    i=s.index('id="sea-1904"');j=s.index('/>',i)+2;s=s[:j]+cl+s[j:]
open(M+'map_1904.svg','w').write(s)
print('done')
