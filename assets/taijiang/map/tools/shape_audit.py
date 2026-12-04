# 找出地圖上「太直」「太尖」的邊界
import re,math,sys
src=open('/tmp/claude-0/-home-claude/14ad4f9e-be4d-54b6-992b-6ec6e0e2e853/scratchpad/tools/fable_fix.py').read()
ns={};exec(src.split('out={}')[0],ns)
poly_of,parse=ns['poly_of'],ns['parse']
from PIL import Image,ImageDraw
from shapely.geometry import box
R='/home/claude/haidian-games/assets/taijiang/map/';S='/tmp/claude-0/-home-claude/14ad4f9e-be4d-54b6-992b-6ec6e0e2e853/scratchpad/'
FR=box(3,3,997,1018)
def audit(fn,ids,draw=True):
    s=open(R+fn).read();im=Image.open(S+'shots/v_%s.png'%fn[4:-4].replace('s',''))if False else None
    res=[]
    for pid in ids:
        m=re.search(r'<path id="%s"[^>]*? d="([^"]*)"'%re.escape(pid),s)
        if not m:continue
        g=poly_of(m.group(1))
        for p in (g.geoms if g.geom_type=='MultiPolygon' else [g]):
            for r in [p.exterior]+list(p.interiors):
                q=r.simplify(1.2);pts=list(q.coords)[:-1];n=len(pts)
                for i in range(n):
                    a,b,c=pts[i-1],pts[i],pts[(i+1)%n]
                    if not FR.contains(ns['Point'](b)) if 'Point' in ns else False:continue
                    v1=(a[0]-b[0],a[1]-b[1]);v2=(c[0]-b[0],c[1]-b[1]);l1=math.hypot(*v1);l2=math.hypot(*v2)
                    if l1<2 or l2<2:continue
                    ang=math.degrees(math.acos(max(-1,min(1,(v1[0]*v2[0]+v1[1]*v2[1])/l1/l2))))
                    if ang<55 and 3<b[0]<997 and 3<b[1]<1018:res.append(('尖',pid,b,round(ang)))
                    L=math.dist(b,c)
                    mid=((b[0]+c[0])/2,(b[1]+c[1])/2)
                    if L>45 and all(3<v<997 for v in (b[0],c[0])) and all(3<v<1018 for v in (b[1],c[1])):res.append(('直',pid,mid,round(L)))
    return res
from shapely.geometry import Point
ns['Point']=Point
maps={'map_1823.svg':['sea-1823','water-0','tidal-luermen'],'map_1830.svg':['sea-1830s','water-1','newland-2','newland-3','tidal-luermen'],'map_1866.svg':['sea-1830s','water-1','newland-2','newland-3','tidal-luermen'],
      'map_1904.svg':['sea-1904','water-sicao-1904','water-kunshen-1904','port-anping-1904','river-zw-bed-1904']}
tot=0
for fn,ids in maps.items():
    res=audit(fn,ids);tot+=len(res)
    key=fn[4:-4]
    im=Image.open(S+'shots/v_%s.png'%key).convert('RGB');d=ImageDraw.Draw(im)
    for kind,pid,(x,y),v in res:
        col=(230,0,0) if kind=='尖' else (255,140,0)
        d.ellipse([x-9,y-9,x+9,y+9],outline=col,width=3)
    im.save(S+'shots/audit_%s.png'%key)
    print(fn,'尖',sum(1 for r in res if r[0]=='尖'),'直',sum(1 for r in res if r[0]=='直'))
    for r in res:print('  ',r[0],r[1],tuple(round(v) for v in r[2]),r[3])
