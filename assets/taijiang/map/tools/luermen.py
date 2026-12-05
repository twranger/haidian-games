# 鹿耳門口外的水底沙線：改成幾條順著海岸的不規則沙線，加一條彎曲港道與竹標（南白北黑）
import os;os.chdir(os.path.dirname(os.path.abspath(__file__)));src=open('fable_fix.py').read();exec(src.split('FRAME=')[0])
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
    # 只在兩處轉彎放代表性竹標（北黑南白），數量與位置示意
    out=[]
    for frac in (0.30,0.62):
        d=L.length*frac;p=L.interpolate(d);q=L.interpolate(min(L.length,d+1));dx,dy=q.x-p.x,q.y-p.y;m=math.hypot(dx,dy) or 1
        nx,ny=-dy/m,dx/m
        for sgn,col in ((-1,'#1E242B'),(1,'#FAF7F2')):
            x=p.x+nx*sgn*7;y=p.y+ny*sgn*7
            out.append('<line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" stroke="#5C4318" stroke-width="1.6"/><path d="M%.1f %.1f l7 2.5 l-7 2.5 z" fill="%s" stroke="#1E242B" stroke-width="0.8"/>'%(x,y+6,x,y-9,x,y-9,col))
    return ''.join(out)
OUT={}
for era,fn in [('1823','map_1823.svg'),('1830','map_1830s.svg'),('1866','map_1866_base.svg')]:
    s=open(R+fn).read()
    outer=unary_union([bar(*b) for b in SETS[era] if b[0]<170]);inner=unary_union([bar(*b) for b in SETS[era] if b[0]>=170])
    s=setd(s,'tidal-luermen',d_of(outer,0.3))
    s=re.sub(r'<g id="luermen-channel">.*?</g></g>','',s,flags=re.S)
    s=re.sub(r'<path id="sandbar-luermen"[^>]*/>','',s)
    sb='<path id="sandbar-luermen" class="newland" data-name="口內出水沙線（北線尾、海翁隙一帶，示意）" d="%s" fill="#E8D7A8" stroke="#9C7A2E" stroke-width="1.4" stroke-linejoin="round"/>'%d_of(inner,0.3)
    if era=='1823':
        extra=sb+'<g id="luermen-channel"><path d="%s" fill="none" stroke="#205E86" stroke-width="2.2" stroke-linecap="round"/><g>%s</g></g>'%(line_d(ch),markers())
    elif era=='1830':
        extra=sb+'<g id="luermen-channel"><path d="%s" fill="none" stroke="#205E86" stroke-width="1.6" stroke-dasharray="3 4" stroke-linecap="round"/><g></g></g>'%line_d(ch)
    else:
        extra=sb+'<g id="luermen-channel"><path d="%s" fill="none" stroke="#205E86" stroke-opacity="0.55" stroke-width="1.4" stroke-dasharray="2 5" stroke-linecap="round"/><g></g></g>'%line_d(ch)
    OUT[era]={'outer':outer,'inner':inner}
    i=s.index('id="tidal-luermen"');j=s.index('/>',i)+2;s=s[:j]+extra+s[j:]
    s=s.replace('>港路窄、循標候潮<','>港道彎曲，插竹為標、候潮進出<').replace('>港道彎曲，插竹為標、候潮進出<','>港道彎曲，候潮循竹標進出（竹標數量示意）<')
    open(R+fn,'w').write(s)
    print(era,'ok')

# 匯出 GeoJSON 用（#31）
import json
json.dump({e:{'outer':v['outer'].wkt,'inner':v['inner'].wkt} for e,v in OUT.items()}|{'channel':LineString(ch).wkt},open('/tmp/luermen_geom.json','w'))
