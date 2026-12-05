from lib import *
import random
random.seed(11)

# ---------- 2. Northlight Makers: winter holiday activation ----------
PINE="#1E4D3A"; PINE2="#2F6B4F"; RED="#C8382E"; RED2="#8F2219"; GOLD="#E2B04A"; CREAM="#FFF6E6"
def bauble(cx,cy,r,c1,c2,cap="#C9A64A",pattern=True,uid="b"):
    d=rg(f"g{uid}",[(0,"#ffffff",.9),(.18,c1),(.75,c2),(1,"#2a0d08")],cx=".35",cy=".32",r=".75")
    s=f"<line x1='{cx}' y1='{cy-r-60}' x2='{cx}' y2='{cy-r-8}' stroke='{cap}' stroke-width='2'/>"
    s+=f"<rect x='{cx-r*0.22}' y='{cy-r-12}' width='{r*0.44}' height='{r*0.2}' rx='3' fill='{cap}'/>"
    s+=f"<circle cx='{cx}' cy='{cy}' r='{r}' fill='url(#g{uid})'/>"
    if pattern:
        s+=f"<path d='M{cx-r*0.92} {cy-r*0.15} Q {cx} {cy+r*0.15} {cx+r*0.92} {cy-r*0.15}' fill='none' stroke='{GOLD}' stroke-width='{r*0.07}' opacity='.9'/>"
        s+=f"<path d='M{cx-r*0.82} {cy+r*0.35} Q {cx} {cy+r*0.62} {cx+r*0.82} {cy+r*0.35}' fill='none' stroke='{CREAM}' stroke-width='{r*0.04}' stroke-dasharray='{r*0.08} {r*0.08}' opacity='.8'/>"
    s+=f"<ellipse cx='{cx-r*0.35}' cy='{cy-r*0.4}' rx='{r*0.18}' ry='{r*0.1}' fill='#fff' opacity='.55' transform='rotate(-35 {cx-r*0.35} {cy-r*0.4})'/>"
    return d,s
def pine_branch(x,y,l,rot,c=PINE,c2=PINE2):
    o=[f"<g transform='translate({x} {y}) rotate({rot})'><path d='M0 0 L0 {-l}' stroke='#5B3B24' stroke-width='4'/>"]
    for i in range(int(l/7)):
        yy=-i*7; s=22*(1-i/(l/7))+8
        o.append(f"<path d='M0 {yy} l{-s} {-s*0.7}' stroke='{c if i%2 else c2}' stroke-width='3' stroke-linecap='round'/><path d='M0 {yy} l{s} {-s*0.7}' stroke='{c2 if i%2 else c}' stroke-width='3' stroke-linecap='round'/>")
    o.append("</g>"); return "".join(o)
def star(cx,cy,r,fill,op=1):
    pts=" ".join(f"{cx+ (r if i%2==0 else r*0.42)*math.sin(math.pi*i/5)},{cy- (r if i%2==0 else r*0.42)*math.cos(math.pi*i/5)}" for i in range(10))
    return f"<polygon points='{pts}' fill='{fill}' opacity='{op}'/>"
def holiday_cover():
    W,H=1200,720; defs=SHADOW+rg("glow",[(0,"#FFE7A8",.55),(1,"#FFE7A8",0)])
    b=[f"<ellipse cx='600' cy='380' rx='420' ry='260' fill='url(#glow)'/>"]
    for x,l,r in [(80,380,150),(260,300,170),(940,300,-170),(1120,380,-150),(600,160,180)]:
        b.append(pine_branch(x,-20,l,r))
    for i,(x,y,r,c1,c2) in enumerate([(300,300,62,"#E0493D",RED2),(470,380,46,GOLD,"#8C6516"),(640,330,70,"#2F8A63","#0E3B28"),(820,390,50,"#E0493D",RED2),(930,280,40,GOLD,"#8C6516")]):
        d,s=bauble(x,y,r,c1,c2,uid=str(i)); defs+=d; b.append(f"<g filter='url(#sh)'>{s}</g>")
    for x,y,r in [(180,520,14),(1040,540,12),(560,560,10),(760,600,16),(380,610,9),(1100,180,10),(110,200,8)]:
        b.append(star(x,y,r,GOLD,.9))
    return svg(W,H,"".join(b),defs)
def holiday_item(kind):
    W,H=400,400; defs=SHADOW+rg("bg",[(0,"#FFF6E6"),(1,"#F6E2C4")])
    b=[f"<circle cx='200' cy='200' r='170' fill='url(#bg)'/>"]
    if kind=="bauble":
        d,s=bauble(200,225,105,"#E0493D",RED2,uid="i"); defs+=d; b.append(f"<g filter='url(#sh)'>{s}</g>")
    elif kind=="stocking":
        defs+=lg("st",[(0,"#E0493D"),(1,RED2)])
        b.append(f"<g filter='url(#sh)'><path d='M150 70 H260 V230 Q260 250 280 262 L300 275 Q345 300 325 345 Q305 380 255 360 L160 315 Q130 300 140 260 L150 230Z' fill='url(#st)'/>"
                 f"<rect x='138' y='58' width='134' height='52' rx='16' fill='{CREAM}'/>"
                 f"<path d='M160 160 H250 M160 190 H250' stroke='{GOLD}' stroke-width='6' stroke-dasharray='10 8'/>{star(205,240,20,GOLD)}</g>")
    elif kind=="mug":
        defs+=lg("mg",[(0,"#FFFDF7"),(1,"#E9DCC6")],0,0,1,0)
        b.append(f"<g filter='url(#sh)'><path d='M265 170 q60 0 60 55 q0 55 -60 55' fill='none' stroke='#E9DCC6' stroke-width='22'/>"
                 f"<rect x='105' y='130' width='170' height='200' rx='22' fill='url(#mg)'/><ellipse cx='190' cy='132' rx='85' ry='16' fill='#5B3B24'/>"
                 f"<rect x='105' y='200' width='170' height='40' fill='{RED}'/>{star(190,220,14,GOLD)}"
                 f"<path d='M160 105 q-12 -22 4 -40 M200 100 q-12 -22 4 -40' stroke='#C9BBA6' stroke-width='5' fill='none' stroke-linecap='round'/></g>")
    return svg(W,H,"".join(b),defs)
def holiday_ribbon():
    W,H=1400,220; defs=SHADOW
    b=[f"<path d='M20 70 Q 700 190 1380 70' fill='none' stroke='{PINE}' stroke-width='26' stroke-linecap='round'/>",f"<path d='M20 70 Q 700 190 1380 70' fill='none' stroke='{PINE2}' stroke-width='10' stroke-dasharray='4 9' stroke-linecap='round'/>"]
    for i in range(11):
        t=(i+0.5)/11; x=20+1360*t; y=70+120*4*t*(1-t)*0.98
        c=[("#E0493D",RED2),(GOLD,"#8C6516"),("#2F8A63","#0E3B28")][i%3]
        d,s=bauble(x,y+40,22 if i%2 else 28,*c,pattern=False,uid=f"r{i}"); defs+=d; b.append(s)
    return svg(W,H,"".join(b),defs)

# ---------- 3. INKRUSH Print Lab: live printing ----------
PINK="#FF3D7F"; YEL="#FFD23F"; INK="#1E1B4B"; CY="#3DDCFF"; PAPER="#FFF8EC"
def halftone(x0,y0,w,h,color,step=18,maxr=7,dirn=1):
    o=[]
    for i in range(int(w/step)):
        for j in range(int(h/step)):
            t=(i/(w/step)) if dirn==1 else 1-(i/(w/step))
            r=maxr*t*(0.6+0.4*((j%2)))
            if r>0.6: o.append(f"<circle cx='{x0+i*step+(j%2)*step/2}' cy='{y0+j*step}' r='{r:.1f}' fill='{color}'/>")
    return "".join(o)
def bolt(x,y,s,fill):
    return f"<path transform='translate({x} {y}) scale({s})' d='M40 0 L0 70 H34 L18 130 L80 45 H44 L62 0Z' fill='{fill}'/>"
def print_banner():
    W,H=1400,620; defs=GRAIN
    b=[f"<rect width='{W}' height='{H}' fill='{INK}'/>",halftone(0,0,700,620,PINK,22,9,1),
       f"<circle cx='980' cy='300' r='230' fill='{YEL}'/>",f"<circle cx='1040' cy='250' r='230' fill='{PINK}' style='mix-blend-mode:multiply'/>",
       f"<rect x='-40' y='420' width='1500' height='90' fill='{CY}' transform='rotate(-6 700 465)'/>",
       f"<rect x='-40' y='440' width='1500' height='14' fill='{INK}' opacity='.35' transform='rotate(-6 700 465)'/>",
       bolt(300,120,2.2,YEL),bolt(1180,80,1.1,CY),
       f"<g fill='none' stroke='{PAPER}' stroke-width='6'><circle cx='560' cy='190' r='60'/><circle cx='560' cy='190' r='34'/></g>",
       f"<path d='M120 560 l60 -60 l60 60 l60 -60 l60 60 l60 -60 l60 60' fill='none' stroke='{YEL}' stroke-width='10' stroke-linejoin='round'/>",
       f"<rect width='{W}' height='{H}' filter='url(#grain)' opacity='.9'/>"]
    return svg(W,H,"".join(b),defs)
def tee(col,graphic):
    return (f"<path d='M120 70 L170 50 Q200 80 230 50 L280 70 L330 130 L290 160 L270 140 V340 H130 V140 L110 160 L70 130Z' fill='{col}' stroke='{INK}' stroke-width='5' stroke-linejoin='round'/>"
            f"<path d='M170 50 Q200 80 230 50' fill='none' stroke='{INK}' stroke-width='5'/>{graphic}")
def print_item(kind):
    W,H=400,400; defs=SHADOW
    b=[f"<rect x='20' y='20' width='360' height='360' rx='40' fill='{PAPER}'/>",halftone(30,30,340,120,"#FFD9E6",16,5,1)]
    if kind=="tee": b.append(f"<g filter='url(#sh)'>{tee('#FFFFFF', bolt(170,150,0.9,PINK))}</g>")
    if kind=="tote":
        b.append(f"<g filter='url(#sh)'><path d='M150 140 Q150 60 200 60 Q250 60 250 140' fill='none' stroke='{INK}' stroke-width='9'/>"
                 f"<path d='M110 130 H290 L305 345 H95Z' fill='#F1E4C8' stroke='{INK}' stroke-width='5' stroke-linejoin='round'/>"
                 f"<circle cx='200' cy='235' r='55' fill='{YEL}'/><circle cx='220' cy='222' r='55' fill='{PINK}' style='mix-blend-mode:multiply'/></g>")
    if kind=="cap":
        b.append(f"<g filter='url(#sh)'><path d='M90 250 Q95 120 200 115 Q305 120 310 250Z' fill='{INK}'/>"
                 f"<path d='M70 250 Q200 225 350 262 Q330 300 230 290 Q140 282 70 250Z' fill='#2D2A66'/>"
                 f"<circle cx='200' cy='118' r='9' fill='{PINK}'/>{bolt(178,160,0.55,YEL)}</g>")
    return svg(W,H,"".join(b),defs)
def print_design(kind):
    W,H=400,400; defs=""
    b=[f"<rect x='20' y='20' width='360' height='360' rx='40' fill='{INK}'/>"]
    if kind=="bolt": b+= [halftone(30,40,340,320,PINK,20,7,0), bolt(140,90,1.7,YEL)]
    if kind=="bloom":
        for i in range(8): b.append(f"<ellipse cx='200' cy='130' rx='38' ry='80' fill='{PINK if i%2 else CY}' opacity='.9' transform='rotate({i*45} 200 200)'/>")
        b.append(f"<circle cx='200' cy='200' r='42' fill='{YEL}'/>")
    if kind=="sun":
        b.append(f"<circle cx='200' cy='210' r='110' fill='{YEL}'/>")
        for i in range(6): b.append(f"<rect x='80' y='{220+i*22}' width='240' height='{6+i*2}' fill='{INK}'/>")
        b.append(f"<path d='M40 330 Q120 300 200 330 T 360 330 V380 H40Z' fill='{PINK}'/>")
    return svg(W,H,"".join(b),defs)

# ---------- 4. Meridian Summit: corporate ----------
NAVY="#0E1B3D"; TEAL="#19B5A5"; ICE="#EAF4F6"; CORAL="#FF7A59"
def corp_logo():
    W,H=420,420; defs=lg("m",[(0,TEAL),(1,"#3A7BFF")])
    b=[f"<rect x='30' y='30' width='360' height='360' rx='96' fill='{NAVY}'/>",
       f"<path d='M110 300 V130 L210 230 L310 130 V300' fill='none' stroke='url(#m)' stroke-width='38' stroke-linejoin='round' stroke-linecap='round'/>",
       f"<circle cx='310' cy='130' r='22' fill='{CORAL}'/>"]
    return svg(W,H,"".join(b),defs)
def corp_stage(W=1200,H=720):
    defs=lg("sky",[(0,"#16285A"),(1,NAVY)],0,0,0,1)+lg("beam",[(0,"#ffffff",.5),(1,"#ffffff",0)],0,0,0,1)+rg("spot",[(0,TEAL,.6),(1,TEAL,0)])
    b=[f"<rect width='{W}' height='{H}' fill='url(#sky)'/>"]
    for i in range(14):
        x=i*W/13; b.append(f"<line x1='{x}' y1='0' x2='{W/2+(x-W/2)*2.2}' y2='{H}' stroke='#ffffff' stroke-opacity='.05'/>")
    for j in range(8):
        y=H*0.55+j*j*7; b.append(f"<line x1='0' y1='{y}' x2='{W}' y2='{y}' stroke='#ffffff' stroke-opacity='.06'/>")
    for x,a in [(W*0.25,-18),(W*0.5,0),(W*0.75,18)]:
        b.append(f"<path d='M{x-18} 0 L{x+18} 0 L{x+150+a*6} {H*0.72} L{x-150+a*6} {H*0.72}Z' fill='url(#beam)' opacity='.5'/>")
    b.append(f"<ellipse cx='{W/2}' cy='{H*0.72}' rx='{W*0.36}' ry='{H*0.08}' fill='url(#spot)'/>")
    b.append(f"<rect x='{W*0.2}' y='{H*0.16}' width='{W*0.6}' height='{H*0.36}' rx='18' fill='#0B1430' stroke='{TEAL}' stroke-opacity='.6' stroke-width='3'/>")
    b.append(f"<path d='M{W*0.3} {H*0.44} C {W*0.4} {H*0.24}, {W*0.5} {H*0.5}, {W*0.6} {H*0.3} S {W*0.68} {H*0.26}, {W*0.72} {H*0.22}' fill='none' stroke='{TEAL}' stroke-width='8' stroke-linecap='round'/>")
    b.append(f"<circle cx='{W*0.72}' cy='{H*0.22}' r='12' fill='{CORAL}'/>")
    b.append(f"<rect x='{W/2-50}' y='{H*0.6}' width='100' height='{H*0.13}' rx='8' fill='#22346B' stroke='{TEAL}' stroke-opacity='.5'/>")
    for k in range(60):
        x=random.uniform(0,W); y=random.uniform(H*0.8,H*0.98); b.append(f"<circle cx='{x:.0f}' cy='{y:.0f}' r='{random.uniform(5,9):.1f}' fill='#ffffff' opacity='{random.uniform(.06,.16):.2f}'/>")
    return svg(W,H,"".join(b),defs)
def corp_side():
    W,H=800,1200; defs=lg("bg",[(0,"#13306B"),(1,NAVY)],0,0,0,1)+lg("t",[(0,TEAL),(1,"#3A7BFF")])
    b=[f"<rect width='{W}' height='{H}' fill='url(#bg)'/>"]
    for i in range(9):
        b.append(f"<circle cx='{W*0.7}' cy='{H*0.3}' r='{60+i*70}' fill='none' stroke='#ffffff' stroke-opacity='{.12-i*.012:.3f}' stroke-width='2'/>")
    b.append(f"<circle cx='{W*0.7}' cy='{H*0.3}' r='120' fill='url(#t)'/>")
    b.append(f"<circle cx='{W*0.7+150}' cy='{H*0.3-130}' r='20' fill='{CORAL}'/>")
    for j in range(6): b.append(f"<rect x='80' y='{H*0.62+j*70}' width='{W*0.5-j*40}' height='14' rx='7' fill='#ffffff' opacity='{.1+j*0.02:.2f}'/>")
    return svg(W,H,"".join(b),defs)

# ---------- 5. Aurum & Oak: engraving ----------
BLK="#141110"; G1="#F3DFA6"; G2="#C9A45C"; G3="#7A5A24"
def metal(id,dark=False):
    return lg(id,[(0,G3),(.22,G1),(.45,G2),(.62,"#FFF3CF"),(.8,G2),(1,G3)],0,0,1,0) if not dark else lg(id,[(0,"#2a2a2a"),(.3,"#9a9a9a"),(.5,"#f4f4f4"),(.7,"#8a8a8a"),(1,"#222")],0,0,1,0)
def flask(x,y,s,id):
    return (f"<g transform='translate({x} {y}) scale({s})'><rect x='-8' y='-200' width='56' height='36' rx='8' fill='url(#{id})'/>"
            f"<path d='M-70 -160 H110 Q140 -160 140 -120 V90 Q140 130 100 130 H-60 Q-100 130 -100 90 V-120 Q-100 -160 -70 -160Z' fill='url(#{id})'/>"
            f"<rect x='-60' y='-110' width='160' height='190' rx='16' fill='none' stroke='{G3}' stroke-width='3' opacity='.6'/>"
            f"<text x='20' y='-2' text-anchor='middle' font-family='Georgia,serif' font-style='italic' font-size='46' fill='{G3}' opacity='.85'>J &amp; M</text></g>")
def pen(x,y,rot,id):
    return (f"<g transform='translate({x} {y}) rotate({rot})'><rect x='-14' y='-220' width='28' height='330' rx='14' fill='{BLK}' stroke='url(#{id})' stroke-width='4'/>"
            f"<rect x='-16' y='-80' width='32' height='16' fill='url(#{id})'/><path d='M-12 110 L0 170 L12 110Z' fill='url(#{id})'/><rect x='10' y='-210' width='6' height='110' rx='3' fill='url(#{id})'/></g>")
def engrave_cover():
    W,H=1200,720; defs=SHADOW+metal("au")+metal("ag",True)+rg("halo",[(0,"#C9A45C",.35),(1,"#C9A45C",0)])+lg("floor",[(0,"#2A211B"),(1,BLK)],0,0,0,1)
    b=[f"<rect width='{W}' height='{H}' fill='{BLK}'/>",f"<ellipse cx='600' cy='330' rx='520' ry='300' fill='url(#halo)'/>",
       f"<rect y='520' width='{W}' height='200' fill='url(#floor)'/>",f"<ellipse cx='600' cy='560' rx='420' ry='40' fill='#000' opacity='.45'/>",
       f"<g filter='url(#sh)'>{flask(560,470,1.05,'au')}{pen(820,440,28,'au')}"
       f"<g transform='translate(330 520)'><ellipse rx='110' ry='30' fill='url(#ag)'/><ellipse cy='-8' rx='86' ry='20' fill='#3a3a3a'/><circle cx='30' cy='-22' r='22' fill='none' stroke='url(#au)' stroke-width='9'/></g></g>"]
    for i in range(16):
        x=random.uniform(100,1100); y=random.uniform(60,480); r=random.uniform(1.5,4)
        b.append(f"<circle cx='{x:.0f}' cy='{y:.0f}' r='{r:.1f}' fill='{G1}' opacity='{random.uniform(.3,.9):.2f}'/>")
    b.append(f"<path d='M0 520 H{W}' stroke='{G2}' stroke-opacity='.35'/>")
    return svg(W,H,"".join(b),defs)
def engrave_item(kind):
    W,H=400,400; defs=SHADOW+metal("au")+metal("ag",True)+rg("bg",[(0,"#2A2420"),(1,BLK)])
    b=[f"<rect x='20' y='20' width='360' height='360' rx='36' fill='url(#bg)'/>",f"<ellipse cx='200' cy='330' rx='120' ry='16' fill='#000' opacity='.5'/>"]
    if kind=="flask": b.append(f"<g filter='url(#sh)'>{flask(180,250,0.62,'au')}</g>")
    if kind=="pen": b.append(f"<g filter='url(#sh)'>{pen(200,210,35,'au')}</g>")
    if kind=="compact":
        b.append(f"<g filter='url(#sh)'><circle cx='200' cy='200' r='110' fill='url(#au)'/><circle cx='200' cy='200' r='88' fill='none' stroke='{G3}' stroke-width='3'/>"
                 f"<text x='200' y='218' text-anchor='middle' font-family='Georgia,serif' font-style='italic' font-size='56' fill='{G3}'>E</text></g>")
    if kind=="dish":
        b.append(f"<g filter='url(#sh)'><ellipse cx='200' cy='230' rx='140' ry='56' fill='url(#ag)'/><ellipse cx='200' cy='220' rx='112' ry='40' fill='#4a4a4a'/>"
                 f"<circle cx='230' cy='205' r='26' fill='none' stroke='url(#au)' stroke-width='10'/><circle cx='180' cy='212' r='20' fill='none' stroke='url(#ag)' stroke-width='8'/></g>")
    return svg(W,H,"".join(b),defs)
def engrave_rule():
    W,H=1200,90; defs=metal("au")
    b=[f"<path d='M60 45 H520 M680 45 H1140' stroke='url(#au)' stroke-width='2'/>",f"<path d='M600 18 L627 45 L600 72 L573 45Z' fill='none' stroke='url(#au)' stroke-width='3'/>",
       f"<circle cx='600' cy='45' r='6' fill='url(#au)'/><circle cx='540' cy='45' r='4' fill='url(#au)'/><circle cx='660' cy='45' r='4' fill='url(#au)'/>"]
    return svg(W,H,"".join(b),defs)

# ---------- 6. Sunwave Festival ----------
OR="#FF6B35"; MAG="#E0218A"; PUR="#5B2A86"; SUN="#FFC93C"; TEALF="#00B3A4"; SAND="#FFE8C7"
def fest_cover():
    W,H=1200,800; defs=lg("sky",[(0,PUR),(.55,MAG),(1,OR)],0,0,0,1)+lg("sun",[(0,"#FFF2B0"),(1,SUN)],0,0,0,1)
    b=[f"<rect width='{W}' height='{H}' fill='url(#sky)'/>",f"<circle cx='600' cy='470' r='250' fill='url(#sun)'/>"]
    for i in range(7): b.append(f"<rect x='300' y='{500+i*30}' width='600' height='{6+i*3}' fill='{MAG}' opacity='.9'/>")
    for i in range(18):
        a=math.pi*i/17; b.append(f"<line x1='{600+290*math.cos(a)}' y1='{470-290*math.sin(a)}' x2='{600+420*math.cos(a)}' y2='{470-420*math.sin(a)}' stroke='{SUN}' stroke-width='10' stroke-linecap='round' opacity='.55'/>")
    for k,c in enumerate([TEALF,"#14897E",PUR]):
        y=640+k*45; b.append(f"<path d='M0 {y} Q 150 {y-40} 300 {y} T 600 {y} T 900 {y} T 1200 {y} V800 H0Z' fill='{c}'/>")
    # palms
    for x,sc,fl in [(150,1,1),(1050,1.1,-1)]:
        b.append(f"<g transform='translate({x} 700) scale({sc*fl} {sc})'><path d='M0 0 Q 20 -150 -10 -300' stroke='#2A1240' stroke-width='16' fill='none'/>"
                 + "".join(f"<path d='M-10 -300 Q {math.cos(a)*90} {-300+math.sin(a)*60-40} {math.cos(a)*170} {-300+math.sin(a)*110}' stroke='#2A1240' stroke-width='14' fill='none' stroke-linecap='round'/>" for a in [-2.8,-2.2,-1.4,-0.6,0])+"</g>")
    for x,y,r,c in [(220,150,16,SUN),(960,120,12,TEALF),(1080,260,9,SUN),(330,300,8,TEALF),(860,330,10,"#fff")]:
        b.append(f"<circle cx='{x}' cy='{y}' r='{r}' fill='{c}'/>")
    return svg(W,H,"".join(b),defs)
def fest_wave():
    W,H=1400,240; defs=""
    b=[]
    for k,c in enumerate([SUN,OR,MAG,PUR,TEALF]):
        y=40+k*36; b.append(f"<path d='M0 {y} Q 175 {y-34} 350 {y} T 700 {y} T 1050 {y} T 1400 {y}' fill='none' stroke='{c}' stroke-width='24' stroke-linecap='round'/>")
    return svg(W,H,"".join(b),defs)
def fest_item(kind):
    W,H=400,400; defs=SHADOW+lg("bg",[(0,SAND),(1,"#FFD39A")],0,0,0,1)
    b=[f"<rect x='20' y='20' width='360' height='360' rx='44' fill='url(#bg)'/>"]
    if kind=="hat":
        b.append(f"<g filter='url(#sh)'><path d='M120 230 Q125 120 200 115 Q275 120 280 230Z' fill='{TEALF}'/><ellipse cx='200' cy='238' rx='140' ry='34' fill='#0E8C80'/>"
                 f"<path d='M128 190 H272' stroke='{SUN}' stroke-width='14'/><circle cx='200' cy='160' r='16' fill='{OR}'/></g>")
    if kind=="tee":
        b.append(f"<g filter='url(#sh)' transform='translate(0 10)'><path d='M120 70 L170 50 Q200 80 230 50 L280 70 L330 130 L290 160 L270 140 V330 H130 V140 L110 160 L70 130Z' fill='{PUR}'/>"
                 f"<circle cx='200' cy='200' r='48' fill='{SUN}'/><rect x='150' y='205' width='100' height='8' fill='{PUR}'/><rect x='150' y='222' width='100' height='10' fill='{PUR}'/></g>")
    if kind=="bottle":
        b.append(f"<g filter='url(#sh)'><rect x='170' y='60' width='60' height='40' rx='10' fill='{MAG}'/><rect x='140' y='95' width='120' height='240' rx='40' fill='{OR}'/>"
                 f"<rect x='140' y='170' width='120' height='70' fill='{SUN}'/><path d='M150 205 q25 -18 50 0 t50 0' stroke='{MAG}' stroke-width='8' fill='none'/></g>")
    return svg(W,H,"".join(b),defs)

ART={
 "holiday-cover":holiday_cover(),"holiday-bauble":holiday_item("bauble"),"holiday-stocking":holiday_item("stocking"),"holiday-mug":holiday_item("mug"),"holiday-ribbon":holiday_ribbon(),
 "print-banner":print_banner(),"print-tee":print_item("tee"),"print-tote":print_item("tote"),"print-cap":print_item("cap"),
 "print-design-bolt":print_design("bolt"),"print-design-bloom":print_design("bloom"),"print-design-sun":print_design("sun"),
 "corp-logo":corp_logo(),"corp-stage":corp_stage(),"corp-side":corp_side(),
 "engrave-cover":engrave_cover(),"engrave-flask":engrave_item("flask"),"engrave-pen":engrave_item("pen"),"engrave-compact":engrave_item("compact"),"engrave-dish":engrave_item("dish"),"engrave-rule":engrave_rule(),
 "fest-cover":fest_cover(),"fest-wave":fest_wave(),"fest-hat":fest_item("hat"),"fest-tee":fest_item("tee"),"fest-bottle":fest_item("bottle"),
}
