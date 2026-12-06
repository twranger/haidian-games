# 依 neon（agy Gemini 4 Neon）2026-12-05 獨立審圖修正。
# 第一段 base()：改底圖幾何（海面角落、曾文溪主流出海、柴頭港溪回鉤），只跑一次也可重跑（已改過就跳過）。
# 第二段 post(s, yr)：版面（岸線、標題卡、圖例、註記），由 variants.py 最後呼叫，每次產圖都套。
import os,re,json
HERE=os.path.dirname(os.path.abspath(__file__));M=os.path.join(HERE,'..')+'/'
_src=open(os.path.join(HERE,'fable_fix.py')).read().split('FRAME=')[0]
_g={};exec(_src,_g)
P,INV,poly_of,getd=_g['P'],_g['INV'],_g['poly_of'],_g['getd']
from shapely.geometry import box,LineString,MultiLineString
from shapely import union_all

# ---------------- 第一段：底圖幾何 ----------------
SEA_OLD_TAIL=None
def _fix_sea(s):
    """清代三圖的海面：西南角原本在圖框內轉回，露出一塊假陸地；安平以南岸線在圖底折回。改成直接出框。"""
    m=re.search(r'<path id="(sea-[^"]+)"[^>]*\sd="([^"]*)"',s);sid,d=m.group(1),m.group(2)
    if '-60.0,1050.0' in d:return s
    pts=re.findall(r'-?[\d.]+,-?[\d.]+',d)
    i=pts.index('-9.9,911.4');j=pts.index('433.4,1003.0')
    new=pts[:i+1]+['-60.0,1050.0','450.0,1050.0']+pts[j:]
    nd='M'+' L'.join(new)+' Z'
    return s.replace(d,nd)
RIVER_TAIL_OLD='C235.2,540.0 215.8,566.4 206.1,579.6'
RIVER_TAIL_NEW='C240.0,533.0 222.0,551.0 205.0,556.5 C190.0,560.5 178.0,562.8 166.0,565.4 C160.0,566.6 155.0,567.8 150.0,569.0'
def _fix_river(s):
    """曾文溪主流：原本停在口內沙線前，改成沿港道穿出鹿耳門入海；北端接到圖框外；拿掉中線淺藍虛線（圖例沒有）。"""
    s=s.replace(RIVER_TAIL_OLD,RIVER_TAIL_NEW).replace('M909.1,6.6 C878.8,25.0','M937.0,-10.5 L909.1,6.6 C878.8,25.0')
    s=re.sub(r'\s*<path d="M937\.0,-10\.5[^"]*" fill="none" stroke="#A6CEE3"[^>]*/>','',s)
    return s
def _fix_chaitou(s):
    """柴頭港溪：末端在柴頭港旁回鉤，改成停在台江水邊。"""
    m=re.search(r'<path id="river-chaitou"[^>]*\sd="([^"]*)"',s)
    if not m:return s
    d=m.group(1)
    if d.endswith('768.8,708.1'):return s
    k=d.index('768.8,708.1')+len('768.8,708.1');return s.replace(d,d[:k])
def base():
    for fn in ('map_1823.svg','map_1830s.svg','map_1866_base.svg'):
        s=open(M+fn).read();s=_fix_sea(s)
        if fn!='map_1823.svg':s=_fix_river(s);s=_fix_chaitou(s)
        open(M+fn,'w').write(s)
    # GeoJSON：海面、1830s 主流同步
    D=json.load(open(M+'taijiang_eras.geojson'))
    s30=open(M+'map_1830s.svg').read()
    sea=re.search(r'<path id="sea-[^"]+"[^>]*\sd="([^"]*)"',s30).group(1)
    ring=[list(INV(*map(float,p.split(',')))) for p in re.findall(r'-?[\d.]+,-?[\d.]+',sea)];ring.append(ring[0])
    ring=[[round(a,5),round(b,5)] for a,b in ring]
    rv=_g_river(s30)
    for f in D['features']:
        p=f['properties']
        if p['kind']=='sea' and p['era'] in ('1823','1830s','1866'):f['geometry']={'type':'Polygon','coordinates':[ring]}
        if p['kind']=='river' and p['era']=='1830s' and p['name'].startswith('曾文溪主流'):
            f['geometry']={'type':'LineString','coordinates':[[round(a,5),round(b,5)] for a,b in (INV(x,y) for x,y in rv.coords)]}
            p['name']='曾文溪主流（經學甲寮南側，由鹿耳門出海）'
    json.dump(D,open(M+'taijiang_eras.geojson','w'),ensure_ascii=False)
def _g_river(s,rid='river-4'):
    d=re.search(r'<path id="%s"[^>]*\sd="([^"]*)"'%rid,s).group(1)
    tok=re.findall(r'[MLC]|-?[\d.]+,-?[\d.]+',d);pts=[];cur=None;i=0
    while i<len(tok):
        t=tok[i]
        if t in 'ML':cur=tuple(map(float,tok[i+1].split(',')));pts.append(cur);i+=2
        elif t=='C':
            c1,c2,p3=[tuple(map(float,tok[i+j].split(','))) for j in (1,2,3)]
            for n in range(1,9):
                u=n/8;pts.append(tuple((1-u)**3*cur[q]+3*(1-u)**2*u*c1[q]+3*(1-u)*u*u*c2[q]+u**3*p3[q] for q in (0,1)))
            cur=p3;i+=4
        else:i+=1
    return LineString(pts)

# ---------------- 第二段：版面 ----------------
FRAME=box(0,0,1000,1021)
def _lines_d(g):
    out=[]
    for ln in (g.geoms if hasattr(g,'geoms') else [g]):
        if ln.geom_type!='LineString' or ln.length<1:continue
        out.append('M'+' L'.join('%.2f,%.2f'%c for c in ln.coords))
    return ' '.join(out)
def shore(s,ids,cut=None,sid='shore'):
    """水域只填色；岸線另畫一條＝所有水面聯集的外緣（去掉圖框邊），口門處不再有封口線。"""
    s=re.sub(r'<path id="%s"[^>]*/>'%sid,'',s)
    polys=[]
    for i in ids:
        polys.append(poly_of(getd(s,i)).buffer(0))
        s=re.sub(r'(<path id="%s"[^>]*?) stroke="#205E86" stroke-width="[\d.]+"'%re.escape(i),r'\1 stroke="none"',s)
    raw=union_all(polys)
    u=union_all([p.buffer(4) for p in polys]).buffer(-4)
    gap=u.difference(raw).intersection(FRAME)
    gap=union_all([g for g in getattr(gap,'geoms',[gap]) if g.geom_type=='Polygon' and g.area>0.5]) if not gap.is_empty else gap
    ln=u.boundary.intersection(FRAME.buffer(-0.01)).difference(FRAME.exterior.buffer(0.8))
    if cut is not None:ln=ln.difference(cut)
    s=re.sub(r'<path id="%s-gap"[^>]*/>'%sid,'',s)
    gp=''
    if not gap.is_empty:
        dd=[]
        for g in getattr(gap,'geoms',[gap]):
            dd.append('M'+' L'.join('%.2f,%.2f'%c for c in list(g.exterior.coords)[:-1])+' Z')
        gp='<path id="%s-gap" data-name="口門水面（補縫）" d="%s" fill="#C4DFEE" stroke="none" pointer-events="none"/>'%(sid,' '.join(dd))
    path=gp+'<path id="%s" class="coastline" data-name="岸線（水面外緣，口門不封）" d="%s" fill="none" stroke="#205E86" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" pointer-events="none"/>'%(sid,_lines_d(ln))
    i=s.index('<g id="water"');j=s.index('</g>',i)+4
    return s[:j]+'\n  '+path+s[j:]
DIAMOND_ROW='<g transform="translate(38, %d)" data-row="anchor"><polygon points="11,4 15.5,8.5 11,13 6.5,8.5" fill="#FAF7F2" stroke="#475569" stroke-width="1.6"/><text x="32" y="13" font-size="14" font-weight="500" fill="#1E242B">地名參照（今日地名）</text></g>'
def legend_add(s,row_svg_fmt):
    """在主圖例最後加一列，外框跟著加高。"""
    i=s.index('<g id="legend"')
    end=_legend_end(s,i)
    body=s[i:end]
    if 'data-row="%s"'%row_svg_fmt[1] in body:return s
    ys=[int(y) for y in re.findall(r'translate\(38, (\d+)\)',body)]
    y=max(ys)+24
    row=row_svg_fmt[0]%y
    body2=body[:body.rindex('</g>')]+row+'</g>'
    body2=re.sub(r'(<rect x="24" y="106" width="\d+" height=")(\d+)(")',lambda m:m.group(1)+str(int(m.group(2))+24)+m.group(3),body2,count=1)
    return s[:i]+body2+s[end:]
def _legend_end(s,i):
    depth=0;k=i
    for m in re.finditer(r'<g\b[^>]*?(/?)>|</g>',s[i:]):
        t=m.group(0)
        if t=='</g>':depth-=1
        elif not t.endswith('/>'):depth+=1
        if depth==0:return i+m.end()
    raise ValueError
ATTR={1823:'1904 年《臺灣堡圖》（中研院臺灣百年歷史地圖）繪製；1823 年水域依史料推定。',
      1830:'1904 年《臺灣堡圖》（中研院臺灣百年歷史地圖）繪製；1830 年代水陸依史料示意。',
      1866:'1904 年《臺灣堡圖》（中研院臺灣百年歷史地圖）繪製；1866 年地形為示意。',
      1904:'1904 年《臺灣堡圖》（中研院臺灣百年歷史地圖）繪製；十六寮為今址參照。'}
def attribution(s,yr):
    return re.sub(r'(<g id="attribution">.*?<text[^>]*>[^<]*</text>\s*<text[^>]*>)[^<]*(</text>)',lambda m:m.group(1)+ATTR[yr]+m.group(2),s,count=1,flags=re.S)
def title_width(s):
    m=re.search(r'<g id="title-card">\s*<rect x="24" y="22" width="(\d+)"[^>]*>\s*<text[^>]*>([^<]*)</text>\s*<text[^>]*>([^<]*)</text>',s)
    def w(t,fs):return sum(fs if ord(ch)>0x2e80 else fs*0.55 for ch in t)
    need=int(max(w(m.group(2),22),w(m.group(3),14))+18+22)
    need=max(336,need)
    return s[:m.start(1)]+str(need)+s[m.end(1):]
XIANGONG='<g data-anchor="鹿耳門（顯宮說）" data-neon="1"><path d="M136,642 Q178,636 204,614" fill="none" stroke="#475569" stroke-width="1.2" stroke-dasharray="2 3"/><polygon points="209.1,606.7 213.6,611.2 209.1,615.7 204.6,611.2" fill="#FAF7F2" stroke="#475569" stroke-width="1.6"/></g>'
def xiangong(s):
    s=re.sub(r'<g data-anchor="鹿耳門（顯宮說）" data-neon="1">.*?</g>','',s)
    i=s.index('<g id="label">')+len('<g id="label">');return s[:i]+XIANGONG+s[i:]
def notes_1866(s):
    """1866 鹿耳門四行註記：拆短、拉開行距，都放在海上；四草外側泊地移到四草西側海面。"""
    s=s.replace('<text x="14" y="666" text-anchor="start" class="port-note">1840 年小船也難進出，河水仍出海</text>',
                '<text x="14" y="668" text-anchor="start" class="port-note">1840 年小船也難進出</text><text x="14" y="686" text-anchor="start" class="port-note">河水仍出海</text>')
    s=s.replace('<text x="14" y="680" class="port-note">港外虛線：舊港道方向，航行狀況待考</text>','<text x="14" y="706" class="port-note">港外淡虛線：舊港道</text><text x="14" y="724" class="port-note">航行狀況待考</text>')
    s=s.replace('<text x="262" y="704" text-anchor="end" class="port-note">四草外側：大商船泊地（道光末）</text>','<text x="14" y="744" class="port-note">四草外側：大商船泊地</text><text x="14" y="762" class="port-note">（道光末）</text>')
    s=s.replace('<text x="437.9" y="852.4" text-anchor="start" class="anchor-label">安平（一鯤身）</text>','<text x="437.9" y="874" text-anchor="start" class="anchor-label">安平（一鯤身）</text>')
    s=s.replace('<g id="luermen-key">','<g id="luermen-key" transform="translate(0, 30)">')
    s=s.replace('<text x="108" y="885" text-anchor="middle" font-size="18"','<text x="108" y="902" text-anchor="middle" font-size="18"')
    if 'data-neon="anping-land"' not in s:
        i=s.index('<g id="label">')+len('<g id="label">')
        s=s[:i]+'<text data-neon="anping-land" x="520" y="912" class="port-note">1842 年後淤成陸地</text>'+s[i:]
    return s

CANAL_ROW='<g transform="translate(38, %d)" data-row="canal"><line x1="0" y1="9" x2="22" y2="9" stroke="#2A6F68" stroke-width="2.2" stroke-dasharray="6 4" stroke-linecap="round"/><text x="32" y="13" font-size="14" font-weight="500" fill="#1E242B">竹筏港（人工水道）</text></g>'
def post1904(s):
    # 岸線：海、四草湖、安平港、鯤鯓湖只填色，岸線畫水面聯集外緣；南端只描到堡圖描線止點（22.9786）
    s=re.sub(r'<path id="coast-1904"[^>]*/>','',s)
    s=s.replace('id="port-anping-1904" class="water" data-name="安平港港道" d="','id="port-anping-1904" class="water" data-name="安平港港道（通外海與四草湖）" d="')
    s=re.sub(r'(<path id="port-anping-1904"[^>]*?) fill="#B4D6E8"',r'\1 fill="#C4DFEE"',s)
    s=shore(s,['sea-1904','water-sicao-1904','port-anping-1904','water-kunshen-1904'],cut=box(380,997.3,470,1040),sid='shore-1904')
    s=re.sub(r'(<path id="sicao-channel"[^>]*?) stroke="#205E86" stroke-width="5"([^>]*?) opacity="0.85"',r'\1 stroke="#8FBAD3" stroke-width="4"\2 opacity="1"',s)
    # 圖例：補竹筏港、地名參照，往上挪讓出出處欄
    s=legend_add(s,(CANAL_ROW,'canal'));s=legend_add(s,(DIAMOND_ROW,'anchor'))
    s=re.sub(r'<g id="legend" transform="translate\(736, \d+\)">','<g id="legend" transform="translate(736, 640)">',s)
    # 竹筏港線旁標名；顯宮說文字移開，不壓線
    if 'data-neon="canal-label"' not in s:
        i=s.index('<g id="label">')+len('<g id="label">')
        s=s[:i]+'<text data-neon="canal-label" x="150" y="532" text-anchor="middle" transform="rotate(47.4, 150, 532)" font-size="14" font-weight="700" fill="#2A6F68" paint-order="stroke" stroke="#FAF7F2" stroke-width="4">竹筏港（人工水道）</text>'+s[i:]
    s=s.replace('<text x="199.1" y="616.2" text-anchor="end" class="anchor-label">古鹿耳門・顯宮說</text>','<text x="196" y="642" text-anchor="end" class="anchor-label">古鹿耳門・顯宮說</text>')
    # 補回清代三圖都有的地名參照：古鹿耳門土城說、菅寮、三崁店
    if 'data-anchor="菅寮"' not in s:
        i=s.index('<g id="label">')+len('<g id="label">')
        s=s[:i]+('<g data-anchor="鹿耳門（土城）"><polygon points="222.5,413.1 227.0,417.6 222.5,422.1 218.0,417.6" fill="#FAF7F2" stroke="#475569" stroke-width="1.6"/><text x="212.5" y="423.6" text-anchor="end" class="anchor-label">古鹿耳門・土城說</text></g>'
                 '<g data-anchor="菅寮"><polygon points="788.5,144.3 793.0,148.8 788.5,153.3 784.0,148.8" fill="#FAF7F2" stroke="#475569" stroke-width="1.6"/><text x="798.5" y="154.8" text-anchor="start" class="anchor-label">菅寮</text></g>'
                 '<g data-anchor="三崁店"><polygon points="938.2,492.8 942.7,497.3 938.2,501.8 933.7,497.3" fill="#FAF7F2" stroke="#475569" stroke-width="1.6"/><text x="938.2" y="519.3" text-anchor="middle" class="anchor-label">三崁店</text></g>')+s[i:]
    # 國賽港箭頭：沿北支河道向西指到出框處
    s=s.replace('<path d="M38 214 L1 195.7 M1 195.7 L13 194.6 M1 195.7 L8 205.5"','<path d="M44 196.4 L2 195.7 M2 195.7 L11 190.2 M2 195.7 L11 201.2"')
    s=s.replace('>曾文溪北支在此出圖，往西北<','>北支在此向西出圖，往國賽港出海<').replace('>曾文溪北支在此向西出圖，往國賽港出海<','>北支在此向西出圖，往國賽港出海<')
    # 安平港名字移到港外海面
    s=s.replace('<text x="344" y="846" text-anchor="end" font-size="15"','<text x="296" y="884" text-anchor="end" font-size="15"')
    # 鹽水溪：西端接進四草湖，東端照原方向延伸出圖（堡圖拼接範圍只到東經 120.2344，以東為示意）
    for a,b in (('M863.0,601.3 L','M1000.0,452.0 L863.0,601.3 L'),('L470.5,813.6 L467.9,814.1"','L470.5,813.6 L467.9,814.1 L458.0,813.0"')):
        if b not in s:s=s.replace(a,b)
    return s
HAIPING_ROW='<g transform="translate(38, %d)" data-row="uncertain"><rect x="0" y="1" width="22" height="15" rx="3" fill="url(#pat-uncertain)" stroke="#94A3B8" stroke-width="1.2"/><text x="32" y="13" font-size="14" font-weight="500" fill="#1E242B">有紀錄，位置待考</text></g>'
TIDAL_ROW='<g transform="translate(38, %d)" data-row="tidalflat"><rect x="0" y="1" width="22" height="15" rx="3" fill="url(#pat-tidalflat)" stroke="#8AA9B8" stroke-width="1.2"/><text x="32" y="13" font-size="14" font-weight="500" fill="#1E242B">潮灘（退潮露出）</text></g>'
def post(s,yr):
    if yr in (1823,1830,1866):
        wid={1823:'water-0',1830:'water-1',1866:'water-1'}[yr]
        sid=re.search(r'<path id="(sea-[^"]+)"',s).group(1)
        s=shore(s,[sid,wid])
        s=title_width(s)
        if yr==1823 and 'id="pat-tidalflat"' in s:s=legend_add(s,(TIDAL_ROW,'tidalflat'))
        if yr==1823 and 'id="pat-uncertain"' in s:s=legend_add(s,(HAIPING_ROW,'uncertain'))
        s=legend_add(s,(DIAMOND_ROW,'anchor'))
        s=xiangong(s)
    if yr==1866:s=notes_1866(s)
    if yr==1904:s=post1904(s)
    s=attribution(s,yr)
    return s
if __name__=='__main__':
    base();print('base done')
