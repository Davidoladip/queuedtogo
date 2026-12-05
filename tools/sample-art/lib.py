import math, random
def svg(w,h,body,defs=""):
    return f"<svg xmlns='http://www.w3.org/2000/svg' width='{w}' height='{h}' viewBox='0 0 {w} {h}'><defs>{defs}</defs>{body}</svg>"
def rg(id,stops,cx=".5",cy=".5",r=".5",fx=None,fy=None):
    f=f" fx='{fx}' fy='{fy}'" if fx else ""
    return f"<radialGradient id='{id}' cx='{cx}' cy='{cy}' r='{r}'{f}>"+"".join(f"<stop offset='{o}' stop-color='{c}'"+(f" stop-opacity='{a}'" if a is not None else "")+"/>" for o,c,a in [(s+(None,))[:3] for s in stops])+"</radialGradient>"
def lg(id,stops,x1=0,y1=0,x2=1,y2=1):
    return f"<linearGradient id='{id}' x1='{x1}' y1='{y1}' x2='{x2}' y2='{y2}'>"+"".join(f"<stop offset='{o}' stop-color='{c}'"+(f" stop-opacity='{a}'" if a is not None else "")+"/>" for o,c,a in [(s+(None,))[:3] for s in stops])+"</linearGradient>"
def flower(x,y,r,petal,center,n=6,rot=0,op=1,grad=None):
    out=[f"<g transform='translate({x} {y}) rotate({rot})' opacity='{op}'>"]
    for i in range(n):
        a=360/n*i
        out.append(f"<ellipse cx='0' cy='{-r*0.55}' rx='{r*0.42}' ry='{r*0.62}' fill='{grad or petal}' transform='rotate({a})'/>")
    out.append(f"<circle r='{r*0.28}' fill='{center}'/></g>")
    return "".join(out)
def rose(x,y,r,cols,rot=0):
    # layered spiral of petals: cols = [outer, mid, inner]
    out=[f"<g transform='translate({x} {y}) rotate({rot})'>"]
    for k,(rr,c) in enumerate([(r,cols[0]),(r*0.78,cols[1]),(r*0.56,cols[2]),(r*0.34,cols[1])]):
        n=7-k
        for i in range(n):
            a=360/n*i+k*17
            out.append(f"<ellipse cx='0' cy='{-rr*0.45}' rx='{rr*0.5}' ry='{rr*0.55}' fill='{c}' opacity='.92' transform='rotate({a})'/>")
    out.append(f"<circle r='{r*0.16}' fill='{cols[2]}'/></g>")
    return "".join(out)
def leaf(x,y,l,w,rot,fill,vein=None):
    s=f"<g transform='translate({x} {y}) rotate({rot})'><path d='M0 0 C {w} {-l*0.3}, {w} {-l*0.7}, 0 {-l} C {-w} {-l*0.7}, {-w} {-l*0.3}, 0 0Z' fill='{fill}'/>"
    if vein: s+=f"<path d='M0 0 L0 {-l*0.95}' stroke='{vein}' stroke-width='{max(1,w*0.08)}' opacity='.5'/>"
    return s+"</g>"
def stem(points,stroke,width):
    d="M"+" ".join(f"{x} {y}" for x,y in points[:1])+" "+" ".join(f"Q {points[i][0]} {points[i][1]} {(points[i][0]+points[i+1][0])/2} {(points[i][1]+points[i+1][1])/2}" for i in range(1,len(points)-1))+f" L {points[-1][0]} {points[-1][1]}"
    return f"<path d='{d}' fill='none' stroke='{stroke}' stroke-width='{width}' stroke-linecap='round'/>"
def eucalyptus(x,y,length,rot,fill,stroke,n=7,size=18):
    out=[f"<g transform='translate({x} {y}) rotate({rot})'><path d='M0 0 Q {length*0.1} {-length*0.5} 0 {-length}' fill='none' stroke='{stroke}' stroke-width='2.5'/>"]
    for i in range(n):
        t=(i+0.5)/n; yy=-length*t; s=size*(1-t*0.45); side=1 if i%2 else -1
        out.append(f"<ellipse cx='{side*s*0.9}' cy='{yy}' rx='{s}' ry='{s*0.8}' fill='{fill}' opacity='.9'/>")
    out.append("</g>"); return "".join(out)
WATERCOLOR="<filter id='wc' x='-20%' y='-20%' width='140%' height='140%'><feTurbulence type='fractalNoise' baseFrequency='.035' numOctaves='3' seed='4'/><feDisplacementMap in='SourceGraphic' scale='9'/><feGaussianBlur stdDeviation='.6'/></filter>"
SOFT="<filter id='soft'><feGaussianBlur stdDeviation='18'/></filter>"
SHADOW="<filter id='sh' x='-30%' y='-30%' width='160%' height='170%'><feDropShadow dx='0' dy='14' stdDeviation='14' flood-color='#000' flood-opacity='.28'/></filter>"
GRAIN="<filter id='grain'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' seed='2'/><feColorMatrix values='0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .08 0'/><feComposite in2='SourceGraphic' operator='in'/></filter>"
