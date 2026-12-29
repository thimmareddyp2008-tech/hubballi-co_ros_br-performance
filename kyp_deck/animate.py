"""Usage: python3 animate.py raw.pptx out.pptx. Adds the fade transition, the ring glide and the entrances build.js asked for."""
import json, re, sys, zipfile
from lxml import etree
P = 'http://schemas.openxmlformats.org/presentationml/2006/main'; A = 'http://schemas.openxmlformats.org/drawingml/2006/main'
POS = json.load(open('rings.json')); W, H = 13.333, 7.5
GLIDE = 8500                                   # ms the rings take to drift to their new place
class Ids:
    n = 2
    def __call__(s): s.n += 1; return s.n
def effect(i, cls, pid, sub, delay, body, grp=0):
    ease = ' accel="50000" decel="50000"' if cls in ('path', 'emph') else ''
    return (f'<p:par><p:cTn id="{i()}" presetID="{pid}" presetClass="{cls}" presetSubtype="{sub}"{ease} fill="hold" {"" if cls in ("path","emph") else f"""grpId="{grp}" """}nodeType="withEffect">'
            f'<p:stCondLst><p:cond delay="{delay}"/></p:stCondLst><p:childTnLst>{body}</p:childTnLst></p:cTn></p:par>')
def show(i, tgt): return (f'<p:set><p:cBhvr><p:cTn id="{i()}" dur="1" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn>{tgt}'
                          '<p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set>')
def filt(i, tgt, f, d): return f'<p:animEffect transition="in" filter="{f}"><p:cBhvr><p:cTn id="{i()}" dur="{d}"/>{tgt}</p:cBhvr></p:animEffect>'
def grow(i, tgt, attr, d): return (f'<p:anim calcmode="lin" valueType="num"><p:cBhvr><p:cTn id="{i()}" dur="{d}" fill="hold"/>{tgt}<p:attrNameLst><p:attrName>{attr}</p:attrName></p:attrNameLst></p:cBhvr>'
    f'<p:tavLst><p:tav tm="0"><p:val><p:fltVal val="0"/></p:val></p:tav><p:tav tm="100000"><p:val><p:strVal val="#{attr}"/></p:val></p:tav></p:tavLst></p:anim>')
def drift(i, tgt, attr, off, t0, t1, d):         # from an offset to the real place, moving only between t0 and t1 of the time, eased at both ends
    def left(q): u = min(1, max(0, (q - t0) / (t1 - t0))); return off * (1 - u ** 3 * (10 - 15 * u + 6 * u * u))
    tav = ''.join(f'<p:tav tm="{q * 2000}"><p:val><p:strVal val="#{attr}{left(q / 50):+.5f}"/></p:val></p:tav>' for q in range(50)) + f'<p:tav tm="100000"><p:val><p:strVal val="#{attr}"/></p:val></p:tav>'
    return f'<p:anim calcmode="lin" valueType="num"><p:cBhvr additive="base"><p:cTn id="{i()}" dur="{d}" fill="hold"/>{tgt}<p:attrNameLst><p:attrName>{attr}</p:attrName></p:attrNameLst></p:cBhvr><p:tavLst>{tav}</p:tavLst></p:anim>'
def ncats(z, slide, rid):
    rels = z.read(f'ppt/slides/_rels/{slide}.rels').decode(); t = re.search(rf'<Relationship [^>]*Id="{rid}"[^>]*>', rels)[0]
    x = z.read('ppt/' + re.search(r'Target="(?:\.\./|/ppt/)([^"]+)"', t)[1]).decode(); return int(re.search(r'<c:cat>.*?<c:ptCount val="(\d+)"', x, re.S)[1])
def build(z, name, xml, k):
    root = etree.fromstring(xml); i = Ids(); fx = []; bld = []
    for num, el in enumerate(root.iter(f'{{{P}}}cNvPr'), 1): el.set('id', str(num))   # pptxgenjs repeats ids; animations need unique ones
    ends = [int(d) + int(t) for d, t in re.findall(r'"@(\d+)\|join[^|]*\|(\d+)\|', xml.decode())]; glide = max(ends, default=GLIDE)   # on a slide with a join, the rings stop with it
    for el in root.iter(f'{{{P}}}cNvPr'):
        n, sid = el.get('name'), el.get('id'); tgt = f'<p:tgtEl><p:spTgt spid="{sid}"/></p:tgtEl>'
        if n.startswith('ring_'):
            q = n[5:]; (x0, y0, r0), (x1, y1, r1) = POS[k][q], POS[k + 1][q]; dx, dy = (x1 - x0) / W, (y1 - y0) / H
            bow = .12                          # bend the path a little so the drift is an arc
            c1 = (dx * .33 - dy * bow, dy * .33 + dx * bow); c2 = (dx * .67 - dy * bow, dy * .67 + dx * bow)
            path = f'M 0 0 C {c1[0]:.5f} {c1[1]:.5f} {c2[0]:.5f} {c2[1]:.5f} {dx:.5f} {dy:.5f}'
            fx.append(effect(i, 'path', 0, 0, 0, f'<p:animMotion origin="layout" path="{path}" pathEditMode="relative" ptsTypes="AA"><p:cBhvr><p:cTn id="{i()}" dur="{glide}" fill="hold"/>{tgt}<p:attrNameLst><p:attrName>ppt_x</p:attrName><p:attrName>ppt_y</p:attrName></p:attrNameLst></p:cBhvr></p:animMotion>'))
            fx.append(effect(i, 'emph', 8, 0, 0, f'<p:animRot by="{round((r1 - r0) * 60000)}"><p:cBhvr><p:cTn id="{i()}" dur="{glide}" fill="hold"/>{tgt}<p:attrNameLst><p:attrName>r</p:attrName></p:attrNameLst></p:cBhvr></p:animRot>'))
            el.set('name', q.capitalize() + ' ring'); continue
        if not n.startswith('@'): continue
        delay, kind, dur, nice = n[1:].split('|', 3); el.set('name', nice); delay = int(delay)
        chart = el.getparent().getparent().find(f'.//{{http://schemas.openxmlformats.org/drawingml/2006/chart}}chart')
        if kind == 'chartcat':
            rid = chart.get('{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id')
            for c in range(-1, ncats(z, name, rid)):
                a = f'seriesIdx="-3" categoryIdx="{c if c >= 0 else -3}" bldStep="{"category" if c >= 0 else "gridLegend"}"'
                t = f'<p:tgtEl><p:spTgt spid="{sid}"><p:graphicEl><a:chart {a}/></p:graphicEl></p:spTgt></p:tgtEl>'
                fx.append(effect(i, 'entr', 22 if c >= 0 else 10, 4 if c >= 0 else 0, delay + max(c, 0) * int(int(dur) * .45), show(i, t) + filt(i, t, 'wipe(down)' if c >= 0 else 'fade', dur)))
            bld.append(f'<p:bldGraphic spid="{sid}" grpId="0"><p:bldSub><a:bldChart bld="category"/></p:bldSub></p:bldGraphic>'); continue
        body = show(i, tgt)
        if kind == 'wheel': fx.append(effect(i, 'entr', 21, 1, delay, body + filt(i, tgt, 'wheel(1)', dur)))
        elif kind == 'zoom': fx.append(effect(i, 'entr', 53, 16, delay, body + grow(i, tgt, 'ppt_w', dur) + grow(i, tgt, 'ppt_h', dur) + filt(i, tgt, 'fade', dur)))
        elif kind.startswith('join'):          # join:dx,dy in inches: come across first, then settle the last bit into place
            dx, dy = map(float, kind[5:].split(',')); fx.append(effect(i, 'entr', 2, 2 if dx > 0 else 8, delay, body + drift(i, tgt, 'ppt_x', dx / W, 0, .72, dur) + drift(i, tgt, 'ppt_y', dy / H, .45, 1, dur) + filt(i, tgt, 'fade', 1200)))
        elif kind == 'glide':                  # drift in from the left, slowing to a stop, while fading up
            fx.append(effect(i, 'entr', 2, 8, delay, body + f'<p:anim calcmode="lin" valueType="num"><p:cBhvr additive="base"><p:cTn id="{i()}" dur="{dur}" decel="100000" fill="hold"/>{tgt}<p:attrNameLst><p:attrName>ppt_x</p:attrName></p:attrNameLst></p:cBhvr>'
                '<p:tavLst><p:tav tm="0"><p:val><p:strVal val="#ppt_x-0.08"/></p:val></p:tav><p:tav tm="100000"><p:val><p:strVal val="#ppt_x"/></p:val></p:tav></p:tavLst></p:anim>' + filt(i, tgt, 'fade', dur)))
        else: fx.append(effect(i, 'entr', 10, 0, delay, body + filt(i, tgt, 'fade', dur)))
        if el.getparent().tag == f'{{{P}}}nvPicPr': continue   # pictures have no build entry
        bld.append(f'<p:bldGraphic spid="{sid}" grpId="0"><p:bldAsOne/></p:bldGraphic>' if chart is not None else f'<p:bldP spid="{sid}" grpId="0" animBg="1"/>' if el.getparent().find(f'{{{P}}}cNvSpPr').get('txBox') != '1' else f'<p:bldP spid="{sid}" grpId="0"/>')
    a, b, c = i(), i(), i()
    timing = (f'<p:timing xmlns:p="{P}" xmlns:a="{A}"><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst><p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>'
        f'<p:par><p:cTn id="{a}" fill="hold"><p:stCondLst><p:cond delay="indefinite"/><p:cond evt="onBegin" delay="0"><p:tn val="2"/></p:cond></p:stCondLst><p:childTnLst><p:par><p:cTn id="{b}" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>'
        + ''.join(fx) + '</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn><p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst><p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq></p:childTnLst></p:cTn></p:par></p:tnLst>'
        + (f'<p:bldLst>{"".join(bld)}</p:bldLst>' if bld else '') + '</p:timing>')
    trans = (f'<mc:AlternateContent xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006" xmlns:p="{P}"><mc:Choice xmlns:p14="http://schemas.microsoft.com/office/powerpoint/2010/main" Requires="p14"><p:transition spd="slow" p14:dur="1500"><p:fade/></p:transition></mc:Choice>'
             '<mc:Fallback><p:transition spd="slow"><p:fade/></p:transition></mc:Fallback></mc:AlternateContent>')
    at = root.find(f'{{{P}}}clrMapOvr')
    if at is None: at = root.find(f'{{{P}}}cSld')
    at.addnext(etree.fromstring(trans)); at.getnext().addnext(etree.fromstring(timing))
    return etree.tostring(root, xml_declaration=True, encoding='UTF-8', standalone=True)
def tidy(x):
    """Correct what pptxgenjs writes for 3-D charts: side-by-side grouping, real point fills, schema order, clear walls."""
    x = x.decode().replace('<c:roundedCorners val="1"/>', '<c:roundedCorners val="0"/>')
    if '<c:bar3DChart>' not in x: return x.encode()
    x = x.replace('<c:grouping val="standard"/>', '<c:grouping val="clustered"/>'); x = re.sub(r'<c:gapDepth val="\d+"/>', '<c:gapDepth val="50"/>', x)
    x = re.sub(r'<c:serAx>.*?</c:serAx>', '', x, flags=re.S); x = re.sub(r'(<c:axId val="\d+"/>\s*<c:axId val="\d+"/>\s*)<c:axId val="\d+"/>(\s*</c:bar3DChart>)', r'\1<c:axId val="0"/>\2', x)
    wall = '<c:thickness val="0"/><c:spPr><a:noFill/><a:ln><a:noFill/></a:ln></c:spPr>'
    x = x.replace('</c:view3D>', '</c:view3D>' + ''.join(f'<c:{w}>{wall}</c:{w}>' for w in ('floor', 'sideWall', 'backWall')), 1)
    def ser(m):
        t = m[0]; pts = re.findall(r'<c:dPt>.*?</c:dPt>', t, re.S)
        if not pts: return t
        t = re.sub(r'<c:dPt>.*?</c:dPt>', '', t, flags=re.S)
        new = ''.join(f'<c:dPt><c:idx val="{re.search(r"<c:idx val=.(\d+)", p)[1]}"/><c:invertIfNegative val="0"/><c:bubble3D val="0"/><c:spPr><a:solidFill><a:srgbClr val="{re.search(r"srgbClr val=.(\w{6})", p)[1]}"/></a:solidFill></c:spPr></c:dPt>' for p in pts)
        return t.replace('<c:dLbls>', new + '<c:dLbls>', 1)
    return re.sub(r'<c:ser>.*?</c:ser>', ser, x, flags=re.S).encode()
src = zipfile.ZipFile(sys.argv[1])
with zipfile.ZipFile(sys.argv[2], 'w', zipfile.ZIP_DEFLATED) as out:
    for f in src.infolist():
        d = src.read(f); m = re.fullmatch(r'ppt/slides/(slide(\d+)\.xml)', f.filename)
        out.writestr(f, build(src, m[1], d, int(m[2]) - 1) if m else tidy(d) if re.fullmatch(r'ppt/charts/chart\d+\.xml', f.filename) else d)
print('wrote', sys.argv[2])
