# 依 Astra 審圖 #15：寮分三種符號（當年文獻已見／有拓墾紀錄／後來的聚落位置），並改港口說明
import re
R='/home/claude/haidian-games/assets/taijiang/map/'
ALL=['中洲寮','五塊寮','公親寮','和順寮','南路寮','陳卿寮','溪頂寮','草湖寮','布袋嘴寮','新寮','總頭寮','學甲寮','溪南寮','溪心寮','本淵寮','海尾寮']
# 依據見 astra_審圖報告.md「十六寮開墾年代表」
ST={
 1823:{'公親寮':'rec'},
 1830:{'公親寮':'rec','本淵寮':'rec','海尾寮':'rec','和順寮':'rec','南路寮':'rec','陳卿寮':'rec','新寮':'rec'},
 1866:{'中洲寮':'doc','和順寮':'doc','新寮':'doc','本淵寮':'doc','海尾寮':'doc','總頭寮':'doc','溪心寮':'doc',
       '公親寮':'rec','南路寮':'rec','陳卿寮':'rec','五塊寮':'rec','學甲寮':'rec','溪南寮':'rec','溪頂寮':'rec','布袋嘴寮':'rec'},
}
NOTE={1823:{'公親寮':'嘉慶年間已有人請墾這片海埔'},1830:{'公親寮':'1827 再墾','和順寮':'入墾年代有異說','海尾寮':'早期漁業活動，位置推定','新寮':'早期墾區，年代推定'},1866:{'布袋嘴寮':'同治冊引本不一','公親寮':'屬溪北西港仔堡','學甲寮':'屬溪北西港仔堡'}}
def sym(name,cx,cy,tattr,kind,note):
    if kind=='doc':
        c='<circle cx="%s" cy="%s" r="6.5" fill="#D95D39" stroke="#FAF7F2" stroke-width="2.2"/><circle cx="%s" cy="%s" r="7.5" fill="none" stroke="#1E242B" stroke-width="0.9" opacity="0.45"/>'%(cx,cy,cx,cy);cl='liao-label'
    elif kind=='rec':
        c='<circle cx="%s" cy="%s" r="6" fill="#FAF7F2" stroke="#D95D39" stroke-width="2.6"/>'%(cx,cy);cl='liao-label'
    else:
        c='<circle cx="%s" cy="%s" r="6" fill="#FAF7F2" fill-opacity="0.6" stroke="#475569" stroke-width="1.8" stroke-dasharray="3 2.5"/>'%(cx,cy);cl='liao-label-ghost'
    t='<text %sclass="%s">%s</text>'%(tattr,cl,name)
    if note:
        m=re.search(r'x="([\d.]+)" y="([\d.]+)"',tattr);anc=re.search(r'text-anchor="(\w+)"',tattr)
        t+='<text x="%s" y="%.1f" %sclass="port-note">%s</text>'%(m.group(1),float(m.group(2))+15,('text-anchor="%s" '%anc.group(1)) if anc else '',note)
    cls={'doc':'','rec':' class="record"','later':' class="pending"'}[kind]
    return '<g data-name="%s"%s>%s%s</g>'%(name,cls,c,t)
def restyle(s,yr):
    def f(m):
        name=m.group(1);inner=m.group(3)
        cc=re.search(r'<circle cx="([\d.]+)" cy="([\d.]+)"',inner);t=re.search(r'<text ([^>]*)class="liao-label[^"]*">',inner)
        return sym(name,cc.group(1),cc.group(2),t.group(1),ST[yr].get(name,'later'),NOTE.get(yr,{}).get(name))
    return re.sub(r'<g data-name="([^"]+寮)"( class="[a-z]+")?>(.*?)</g>(?=\s*(?:<g data-name|</g>))',f,s,flags=re.S)
LEG='<g transform="translate(38, %d)"><circle cx="11" cy="9" r="5.5" fill="#D95D39" stroke="#FAF7F2" stroke-width="1.5"/><text x="32" y="13" font-size="14" font-weight="500" fill="#1E242B">本圖採用的同治里冊可核名</text></g>'
LEG2='<g transform="translate(38, %d)"><circle cx="11" cy="9" r="5.5" fill="#FAF7F2" stroke="#D95D39" stroke-width="2.4"/><text x="32" y="13" font-size="14" font-weight="500" fill="#1E242B">區內有早期生產或拓墾紀錄</text></g>'
LEG3='<g transform="translate(38, %d)"><circle cx="11" cy="9" r="5.5" fill="#FAF7F2" stroke="#475569" stroke-width="1.8" stroke-dasharray="3 2"/><text x="32" y="13" font-size="14" font-weight="500" fill="#1E242B">今址參照，本年庄況待考</text></g>'
def legend(s,rows):
    m=re.search(r'<g id="legend">(.*?)\n\s*</g>\s*(?=\n\s*<g id=|\n\s*<!--|$)',s,re.S)
    body=m.group(1)
    # 去掉舊的寮列
    body=re.sub(r'<g transform="translate\(38, \d+\)"><circle[^>]*/><text[^>]*>[^<]*</text></g>','',body)
    ys=[int(y) for y in re.findall(r'translate\(38, (\d+)\)',body)];y=max(ys)+24
    add=''.join(r%(y+24*i) for i,r in enumerate(rows))
    body=body.rstrip()+'\n      '+add
    body=re.sub(r'(<rect x="24" y="106" width="234" height=")(\d+)(")',lambda mm:mm.group(1)+str(y+24*len(rows)-106+10)+mm.group(3),body,1)
    return s[:m.start(1)]+body+s[m.end(1):]
# 1823 圖例與寮符號已在 2026-12-05 直接改進 map_1823.svg
# ---- 1830、1866（由底圖產生）----
for yr,title,sub,src in [(1830,'1830 年・改道後七年','菅仔埔新浮地初墾・本年只見早期拓墾與漁業紀錄','map_1830s.svg'),(1866,'1866 年・官方庄名單上的寮','實心點：同治《臺灣府輿圖纂要》武定里有名的庄・地形示意','map_1866_base.svg')]:
    s=open(R+src).read()
    s=restyle(s,yr)
    s=s.replace('>1820–40 年代・改道後<','>%s<'%title).replace('<title>改道後 1820–40 年代（台江十六寮底圖）</title>','<title>%s（台江十六寮底圖）</title>'%title)
    s=s.replace('>曾文溪改道・菅仔埔新浮地拓墾<','>%s<'%sub)
    rows=[LEG2,LEG3] if yr==1830 else [LEG,LEG2,LEG3]
    s=legend(s,rows)
    if yr==1830:
        s=s.replace('>古鹿耳門・顯宮說（淤淺）<','>古鹿耳門・顯宮說<')
        s=s.replace('>1840 年：小船亦難出入<','>港內淤淺，往來船隻改泊外港<')
        s=s.replace('>四草湖口（大港）<','>大港（安平側）<').replace('>大商船停泊<','>小船可進出<')
        s=s.replace('>往國賽港<','>往國賽港（今七股三股一帶）<').replace('>1823 年後新港口<','>道光年間漸成泊地<')
        s=s.replace('<g id="label">','<g id="label"><text x="990" y="628" text-anchor="end" class="port-note">舊新港溪上游</text><text x="990" y="644" text-anchor="end" class="port-note">經三崁店前合柴頭港溪</text>',1)
        # 1830 圖上有柴頭港溪，主圖例虛線同時代表曾文溪分流與柴頭港溪；用文字定位，不靠列的 y
        s=s.replace('<text x="32" y="13" font-size="14" font-weight="500" fill="#1E242B">曾文溪分流（示意）</text>','<text x="32" y="13" font-size="14" font-weight="500" fill="#1E242B">分流、溪流（示意）</text>')
    else:
        s=s.replace('>古鹿耳門・顯宮說（1841 年填塞）<','>古鹿耳門・顯宮說<')
        s=s.replace('>1840 年廢口，次年填石封港<','>1840 年小船也難進出，河水仍出海<')
        s=s.replace('>四草湖口（大港）<','>安平大港<').replace('>大商船停泊<','>水深一丈一、二尺（1840 年記錄）<')
        s=s.replace('>往國賽港<','>往國賽港（今七股三股一帶）<').replace('>1823 年後新港口<','>道光年間泊地，1840 年記水深二丈餘<')
        # #20 三鯤鯓新港：圖外箭頭（今漁光島方向）
        arr='<g data-port="三鯤鯓新港"><path d="M470 962 L456 998 M456 998 L453 986 M456 998 L466 991" stroke="#205E86" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><text x="480" y="944" class="port-label">往三鯤鯓新港</text><text x="480" y="961" class="port-note">1842 年奏報記戰時封堵</text></g>'
        s=s.replace('<g id="label">','<g id="label">'+arr,1)
        s=s.replace('<g id="label">','<g id="label"><text x="14" y="680" class="port-note">港外虛線：舊港道方向，航行狀況待考</text><text x="262" y="704" text-anchor="end" class="port-note">四草外側：大商船泊地（道光末）</text>',1)
    open(R+'map_%d.svg'%yr,'w').write(s)
    print(yr,'record',s.count('class="record"'),'pending',s.count('class="pending"'))
# ---- 1904 ----
s=open(R+'map_1904.svg').read()
s=re.sub(r'<g data-port="國賽港" transform="translate\(176,-146\)">.*?</g>','<g data-port="國賽港"><path d="M262 292 L236 262 M236 262 L238 275 M236 262 L249 263" stroke="#205E86" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/><text x="272" y="262" class="port-label">北支經三股往國賽港</text><text x="272" y="279" class="port-note">往西北出圖</text></g>',s,flags=re.S)
s=s.replace('>台江十六寮（堡圖上有名）</text>','>十六寮位置參照</text>')
open(R+'map_1904.svg','w').write(s)

# ---- 鹿耳門一帶小圖例（Astra 第二輪：口外水底沙線、口內出水沙線、港道分三種符號）----
def inset(s,yr):
    s=re.sub(r'<g id="luermen-key">.*?</g><!--/luermen-key-->','',s,flags=re.S)
    ln={1823:('stroke-width="2.2"','港道（線位示意）'),1830:('stroke-width="1.6" stroke-dasharray="3 4"','淤淺港道（示意）'),1866:('stroke-width="1.4" stroke-opacity="0.55" stroke-dasharray="2 5"','舊港道方向')}[yr]
    T='<text x="32" y="13" font-size="14" font-weight="500" fill="#1E242B">%s</text>'
    rows=['<rect x="0" y="1" width="22" height="15" rx="3" fill="url(#pat-tidal)" stroke="#205E86" stroke-width="1.2" stroke-dasharray="3 2"/>'+T%'口外水底沙線',
          '<rect x="0" y="1" width="22" height="15" rx="3" fill="#E8D7A8" stroke="#9C7A2E" stroke-width="1.2"/>'+T%'口內出水沙線',
          '<line x1="0" y1="9" x2="22" y2="9" stroke="#205E86" %s stroke-linecap="round"/>'%ln[0]+T%ln[1]]
    if yr==1823:rows.append('<line x1="6" y1="17" x2="6" y2="1" stroke="#5C4318" stroke-width="1.6"/><path d="M6 1 l7 2.5 l-7 2.5 z" fill="#1E242B" stroke="#1E242B" stroke-width="0.8"/><line x1="16" y1="17" x2="16" y2="3" stroke="#5C4318" stroke-width="1.6"/><path d="M16 3 l7 2.5 l-7 2.5 z" fill="#FAF7F2" stroke="#1E242B" stroke-width="0.8"/>'+T%'竹標：北黑南白')
    h=34+22*len(rows)
    g='<g id="luermen-key"><rect x="14" y="740" width="164" height="%d" rx="10" fill="#FAF7F2" fill-opacity="0.94" stroke="#E3DED7" stroke-width="1.4"/><text x="26" y="762" font-size="14" font-weight="700" fill="#1E242B">鹿耳門一帶</text>'%h
    g+=''.join('<g transform="translate(26, %d)">%s</g>'%(772+22*i,r) for i,r in enumerate(rows))+'</g><!--/luermen-key-->'
    i=s.index('<g id="legend">');return s[:i]+g+s[i:]
for yr,fn in ((1823,'map_1823.svg'),(1830,'map_1830.svg'),(1866,'map_1866.svg')):
    s=open(R+fn).read();open(R+fn,'w').write(inset(s,yr))

# ---- neon 審圖（2026-12-05）版面修正 ----
import os,importlib.util as _iu
_sp=_iu.spec_from_file_location('neon_fix',os.path.join(os.path.dirname(os.path.abspath(__file__)),'neon_fix_20261205.py'));_nf=_iu.module_from_spec(_sp);_sp.loader.exec_module(_nf)
for yr,fn in ((1823,'map_1823.svg'),(1830,'map_1830.svg'),(1866,'map_1866.svg'),(1904,'map_1904.svg')):
    s=open(R+fn).read();open(R+fn,'w').write(_nf.post(s,yr))
