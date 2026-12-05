from lib import *
import random
random.seed(7)
SAGE="#8FA58A"; SAGE2="#6F8B6B"; DEEP="#3E5A47"; BLUSH="#EBC0B5"; BLUSH2="#D99A8C"; PEACH="#F3D6C3"; CREAM="#FBF4EA"; GOLD="#B8925A"
def cluster(x,y,s,rot=0):
    o=[]
    for (dx,dy,l,r) in [(-60,-10,90,-70),(55,-5,95,65),(-30,25,80,-120),(35,30,85,120),(0,-40,100,0)]:
        o.append(eucalyptus(x+dx*s,y+dy*s,l*s,r+rot,SAGE if random.random()>.4 else SAGE2,DEEP,n=7,size=13*s))
    for (dx,dy,l,r) in [(-75,10,70,-95),(80,15,70,95),(-10,-55,60,-15)]:
        o.append(leaf(x+dx*s,y+dy*s,l*s,16*s,r+rot,DEEP,"#9CB59A"))
    o.append(rose(x,y,46*s,[BLUSH,PEACH,BLUSH2],rot))
    o.append(rose(x-50*s,y+20*s,30*s,[PEACH,CREAM,BLUSH],rot+30))
    o.append(rose(x+48*s,y+18*s,28*s,[CREAM,PEACH,BLUSH2],rot-20))
    for (dx,dy) in [(-20,-48),(25,-44),(70,-20),(-78,-18)]:
        o.append(f"<circle cx='{x+dx*s}' cy='{y+dy*s}' r='{5*s}' fill='{GOLD}' opacity='.85'/>")
    return "".join(o)
def cover():
    W,H=1200,760
    defs=WATERCOLOR+rg("wash",[(0,"#F6E4DA"),(.6,"#FBF1EA",.6),(1,"#FBF4EA",0)])+lg("arch",[(0,GOLD),(.5,"#E7D2A6"),(1,GOLD)],0,0,1,0)
    b=[f"<ellipse cx='600' cy='420' rx='520' ry='330' fill='url(#wash)'/>",
       "<g filter='url(#wc)'>",
       f"<path d='M330 720 V380 A270 270 0 0 1 870 380 V720' fill='none' stroke='url(#arch)' stroke-width='5'/>",
       f"<path d='M352 720 V384 A248 248 0 0 1 848 384 V720' fill='none' stroke='{GOLD}' stroke-width='1.5' opacity='.6'/>"]
    # garland along the arch
    for i,t in enumerate([0.12,0.3,0.5,0.7,0.88]):
        a=math.pi*(1-t); x=600+270*math.cos(a); y=380-270*math.sin(a)
        b.append(cluster(x,y,0.9 if i==2 else 0.62,(t-.5)*120))
    b.append(cluster(330,700,0.85,-20)); b.append(cluster(870,700,0.85,20))
    b.append("</g>")
    return svg(W,H,"".join(b),defs)
def sprig():
    W,H=640,220
    defs=WATERCOLOR
    b=["<g filter='url(#wc)'>",eucalyptus(262,138,190,-78,SAGE,DEEP,n=9,size=12),eucalyptus(378,138,190,78,SAGE2,DEEP,n=9,size=12),
       leaf(250,135,70,15,-60,DEEP,"#9CB59A"),leaf(390,135,70,15,60,DEEP,"#9CB59A"),
       rose(320,120,46,[BLUSH,PEACH,BLUSH2]),rose(265,140,26,[PEACH,CREAM,BLUSH],20),rose(375,140,26,[CREAM,PEACH,BLUSH2],-20),
       f"<circle cx='300' cy='70' r='5' fill='{GOLD}'/><circle cx='345' cy='74' r='4' fill='{GOLD}'/>","</g>"]
    return svg(W,H,"".join(b),defs)
def garland():
    W,H=1400,260
    defs=WATERCOLOR
    b=["<g filter='url(#wc)'>",f"<path d='M40 120 Q 700 230 1360 120' fill='none' stroke='{DEEP}' stroke-width='3' opacity='.5'/>"]
    for i in range(9):
        t=i/8; x=40+1320*t; y=120+110*4*t*(1-t)*0.9
        b.append(cluster(x,y,0.55 if i%2 else 0.7,(t-.5)*30))
    b.append("</g>")
    return svg(W,H,"".join(b),defs)
def table():
    W,H=900,520
    defs=WATERCOLOR+lg("card",[(0,"#FFFDF8"),(1,"#F4E9DB")])+SHADOW
    b=[f"<g filter='url(#sh)'><rect x='270' y='70' width='360' height='400' rx='10' fill='url(#card)' stroke='{GOLD}' stroke-width='2'/>",
       f"<rect x='290' y='90' width='320' height='360' rx='6' fill='none' stroke='{GOLD}' stroke-width='1' opacity='.7'/></g>",
       # menu lines
       *[f"<rect x='{450-w/2}' y='{y}' width='{w}' height='6' rx='3' fill='{c}' opacity='.55'/>" for y,w,c in [(200,150,DEEP),(232,210,"#9A8F80"),(250,180,"#9A8F80"),(300,140,DEEP),(332,200,"#9A8F80"),(350,170,"#9A8F80")]],
       f"<path d='M410 160 H490' stroke='{GOLD}' stroke-width='2'/>",
       "<g filter='url(#wc)'>",cluster(290,90,0.7,-30),cluster(610,450,0.7,150),"</g>"]
    return svg(W,H,"".join(b),defs)
ART={"wedding-cover":cover(),"wedding-sprig":sprig(),"wedding-garland":garland(),"wedding-table":table()}
