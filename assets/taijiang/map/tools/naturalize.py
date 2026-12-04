import re,math
src=open('/tmp/claude-0/-home-claude/14ad4f9e-be4d-54b6-992b-6ec6e0e2e853/scratchpad/tools/fable_fix.py').read()
ns={};exec(src.split('out={}')[0],ns)
poly_of,getd,setd,d_of=ns['poly_of'],ns['getd'],ns['setd'],ns['d_of']
from shapely.geometry import Polygon,box
from shapely.ops import unary_union
R='/home/claude/haidian-games/assets/taijiang/map/'
def wob_ring(pts,A,step=3.0):
    pts=pts+[pts[0]];dense=[]
    for a,b in zip(pts[:-1],pts[1:]):
        L=math.dist(a,b);n=max(1,int(L/step))
        for i in range(n):dense.append((a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n))
    out=[];N=len(dense)
    for i,p in enumerate(dense):
        q=dense[(i+1)%N];r=dense[i-1];tx,ty=q[0]-r[0],q[1]-r[1];tl=math.hypot(tx,ty) or 1
        # 圖框邊上不加起伏
        if p[0]<2 or p[0]>998 or p[1]<2 or p[1]>1019: out.append(p);continue
        o=A*(0.45*math.sin(p[0]/67.0+p[1]/89.0+0.7)+0.35*math.sin(p[0]/29.0-p[1]/37.0+2.1)+0.2*math.sin(p[0]/13.0+p[1]/11.0))
        out.append((p[0]-ty/tl*o,p[1]+tx/tl*o))
    for _ in range(2):
        q=[]
        for i in range(len(out)):
            a=out[i];b=out[(i+1)%len(out)];q+=[(0.75*a[0]+0.25*b[0],0.75*a[1]+0.25*b[1]),(0.25*a[0]+0.75*b[0],0.25*a[1]+0.75*b[1])]
        out=q
    return out
def natural(g,r=4.0,A=4.0):
    g=g.buffer(r,join_style=1).buffer(-2*r,join_style=1).buffer(r,join_style=1)   # 磨圓凸角與凹角
    ps=list(g.geoms) if g.geom_type=='MultiPolygon' else [g];res=[]
    for p in ps:
        if p.area<30:continue
        res.append(Polygon(wob_ring(list(p.exterior.coords)[:-1],A),[wob_ring(list(h.coords)[:-1],A) for h in p.interiors if Polygon(h).area>30]).buffer(0))
    return unary_union(res)
def sliver_fix(w,others,sea):
    land=box(0,0,1000,1021).difference(unary_union([sea,w]+others)).buffer(-0.8)
    tiny=[p.buffer(1.6) for p in (land.geoms if land.geom_type=='MultiPolygon' else [land]) if p.area<1500]
    return unary_union([w]+tiny).difference(sea).buffer(0),len(tiny)
jobs=[('map_1823.svg','sea-1823','water-0',[],['tidal-luermen']),('map_1830s.svg','sea-1830s','water-1',['newland-2','newland-3'],['tidal-luermen']),('map_1866_base.svg','sea-1830s','water-1',['newland-2','newland-3'],['tidal-luermen'])]
for fn,sid,wid,nls,tids in jobs:
    s=open(R+fn).read()
    sea=natural(poly_of(getd(s,sid)));nl={n:poly_of(getd(s,n)) for n in nls}
    wf=natural(unary_union([poly_of(getd(s,wid))]+list(nl.values()))).difference(sea).buffer(0)
    wf,nt=sliver_fix(wf,[],sea)
    s=setd(s,sid,d_of(sea,0.25));s=setd(s,wid,d_of(wf,0.25))
    for n,g in nl.items():s=setd(s,n,d_of(natural(g,3.0,3.0).intersection(wf.buffer(1.5)),0.25))
    for t in tids:
        m=re.search(r'<path id="%s"[^>]*? d="([^"]*)"'%t,s)
        if m:s=setd(s,t,d_of(natural(poly_of(m.group(1)),2.0,1.5),0.25))
    open(R+fn,'w').write(s);print(fn,'slivers',nt)
s=open(R+'map_1904.svg').read()
for pid,r,A in [('water-sicao-1904',3,3),('water-kunshen-1904',2,2),('port-anping-1904',2.5,2),('sea-1904',4,4)]:
    s=setd(s,pid,d_of(natural(poly_of(getd(s,pid)),r,A),0.25))
open(R+'map_1904.svg','w').write(s);print('1904 ok')
