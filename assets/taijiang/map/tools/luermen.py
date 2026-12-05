# 鹿耳門口外的水底沙線：改成幾條順著海岸的不規則沙線，加一條彎曲港道與竹標（南白北黑）
src=open('fable_fix.py').read();exec(src.split('FRAME=')[0])
import math,re
from shapely import affinity
def bar(cx,cy,L,W,ang,seed,wob=0.18):
    pts=[]
    for i in range(48):
        t=2*math.pi*i/48
        r=1+wob*math.sin(3*t+seed)+0.5*wob*math.sin(5*t+2*seed)
        x=(L/2)*math.cos(t)*r; y=(W/2)*math.sin(t)*r*(1.0-0.35*math.cos(t))  # 一頭粗一頭細
        pts.append((x,y))
    p=Polygon(pts).buffer(0)
    return affinity.translate(affinity.rotate(p,ang,origin=(0,0)),cx,cy)
SETS={
 '1823':[(147,531,50,10,78,1.1),(132,604,46,9,95,2.3),(204,532,26,7,22,0.4),(214,592,30,8,160,3.1),(110,549,22,6,88,1.7)],
 '1830':[(148,530,60,14,78,1.1),(134,604,54,13,95,2.3),(204,533,34,10,22,0.4),(214,592,40,12,160,3.1),(110,549,30,9,88,1.7),(238,560,24,8,10,2.6)],
}
SETS['1866']=[(cx,cy,L*1.12,W*1.15,a,s) for cx,cy,L,W,a,s in SETS['1830']]
CH=[(84,588),(108,580),(128,572),(150,573),(172,563),(196,558),(224,552),(256,556),(284,552)]
def cr(pts,n=8):
    out=[];P_=[pts[0]]+pts+[pts[-1]]
    for i in range(1,len(P_)-2):
        p0,p1,p2,p3=P_[i-1],P_[i],P_[i+1],P_[i+2]
        for s in range(n):
            t=s/n;t2=t*t;t3=t2*t
            out.append(tuple(0.5*((2*p1[j])+(-p0[j]+p2[j])*t+(2*p0[j]-5*p1[j]+4*p2[j]-p3[j])*t2+(-p0[j]+3*p1[j]-3*p2[j]+p3[j])*t3) for j in (0,1)))
    out.append(pts[-1]);return out
ch=cr(CH);L=LineString(ch)
def markers():
    out=[];n=9
    for i in range(1,n):
        d=L.length*i/n;p=L.interpolate(d);q=L.interpolate(min(L.length,d+1));dx,dy=q.x-p.x,q.y-p.y;m=math.hypot(dx,dy) or 1
        nx,ny=-dy/m,dx/m  # 左手邊＝北
        out.append('<circle cx="%.1f" cy="%.1f" r="2.4" fill="#1E242B"/>'%(p.x+nx*-5.5,p.y+ny*-5.5))
        out.append('<circle cx="%.1f" cy="%.1f" r="2.4" fill="#FAF7F2" stroke="#1E242B" stroke-width="1"/>'%(p.x-nx*-5.5,p.y-ny*-5.5))
    return ''.join(out)
for era,fn in [('1823','map_1823.svg'),('1830','map_1830s.svg'),('1866','map_1866_base.svg')]:
    s=open(R+fn).read()
    g=unary_union([bar(*b) for b in SETS[era]])
    assert not g.intersects(L.buffer(3)) or era!='1823', 'channel hits shoal'
    s=setd(s,'tidal-luermen',d_of(g,0.3))
    s=re.sub(r'<g id="luermen-channel">.*?</g></g>','',s,flags=re.S)
    if era=='1823':
        extra='<g id="luermen-channel"><path d="%s" fill="none" stroke="#205E86" stroke-width="2.2" stroke-linecap="round"/><g>%s</g></g>'%(line_d(ch),markers())
    else:
        extra='<g id="luermen-channel"><path d="%s" fill="none" stroke="#205E86" stroke-width="1.6" stroke-dasharray="3 4" stroke-linecap="round"/><g></g></g>'%line_d(ch)
    i=s.index('id="tidal-luermen"');j=s.index('/>',i)+2;s=s[:j]+extra+s[j:]
    s=s.replace('>港路窄、循標候潮<','>港道彎曲，插竹為標、候潮進出<')
    open(R+fn,'w').write(s)
    print(era,'ok',round(g.area))
