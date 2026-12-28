"""Usage: python3 prep.py workbook.xlsm  -> offices.json, branches.json, branch_values.json (amounts in Rs crore)"""
import json, sys, warnings
import openpyxl
warnings.filterwarnings("ignore")
wb = openpyxl.load_workbook(sys.argv[1], data_only=True, read_only=True)
rows = lambda s: [list(r) for r in wb[s].iter_rows(values_only=True)]
isnum = lambda x: isinstance(x, (int, float))
n = lambda x: float(x) if isnum(x) else 0.0
o = lambda x: round(x, 4) if isnum(x) else None

# Offices: the Circle block and the eight RO blocks of 'CO RO Profile'
X = rows("CO RO Profile")
ORDER = ["Business","Deposits","Advances","CASA","CA","SB","SB Ind","SB Inst","RTD","Agri","Gold","MSME","Retail","HL","VL","PL","EL",None,"NPA","Cash recovery","Fee income"]
offices = []
def add(office, metric, *v):
    offices.append(dict(zip(["office","metric","mar25","dec25","mar26","nov26","prev","cur","target","mar27"], [office, metric, *map(o, v)])))
for i, m in enumerate(ORDER):
    if m:
        r = X[6 + i]
        add("Circle", m, r[1], r[12], r[2], r[9], r[4], r[5], r[14], r[19])
for s in (201, 244, 287, 330, 373, 416, 459, 502):
    for i, m in enumerate(ORDER):
        if m:
            r = X[s + i]; cur = r[5]
            # the RO blocks give last year's same-day balance as a growth % and 30-11-26 as a variation
            dec25 = cur / (1 + r[9]) if isnum(r[9]) and isnum(cur) and r[9] > -1 else None
            nov26 = cur - r[8] if isnum(r[8]) and isnum(cur) else None
            add(X[s - 3][0], m, r[2], dec25, r[3], nov26, r[4], cur, r[10], None)

# Branches: RO mapping from 'P-N'; units 'P-N' omits (new branches, Raichur DBU) come from 'Sheet2'
real = lambda r: isnum(r[0]) and r[1] and r[2]
PN = {r[0]: r for r in rows("P-N")[2:] if real(r)}
S2 = {r[0]: r for r in rows("Sheet2")[2:] if real(r)}
BAL = {r[0]: r for r in rows("Neg Branches All")[2:] if isnum(r[0])}
TGT = {r[0]: r for r in rows("Dec 26 Tgt")[2:] if isnum(r[0])}
COL = {"CASA":(4,13,22),"Advances":(5,14,23),"Deposits":(6,15,24),"RTD":(8,17,26),"Gold":(9,18,27),"Agri":(11,20,29),"MSME":(12,21,30),
       "NPA":(51,52,53),"SB Ind":(54,55,56),"SB Inst":(57,58,59),"HL":(60,61,62),"VL":(63,64,65),"PL":(66,67,68),"EL":(69,70,71)}
TC = dict(CA=3,SB=4,CASA=5,RTD=6,Deposits=7,Advances=8,HL=9,VL=10,PL=11,EL=12,NPA=13,Agri=14,MSME=15,Gold=16)
def total(x):
    x["Business"] = x["Deposits"] + x["Advances"]
    x["Retail"] = x["HL"] + x["VL"] + x["PL"] + x["EL"]
    return x
def balances(r, k):
    x = {m: n(r[c[k]]) for m, c in COL.items()}
    if k: x["MSME"] -= n(r[48 + k])          # MSME excludes VSL
    x["SB"] = x["SB Ind"] + x["SB Inst"]; x["CA"] = x["CASA"] - x["SB"]
    return total(x)
def targets(r):
    x = {m: n(r[c]) / 100 for m, c in TC.items()}   # lakh -> crore
    x["SB Ind"] = n(r[18]) / 100; x["SB Inst"] = x["SB"] - x["SB Ind"]
    return total(x)
branches, values = [], []
for dp in list(PN) + sorted(set(S2) - set(PN)):
    r = PN.get(dp) or S2[dp]
    branches.append(dict(dp=int(dp), branch=str(r[2]).strip(), ro=r[1], scale=r[3], cat=r[4], pop=r[5], opened="This FY" if n(BAL[dp][7]) == 0 else "Earlier"))
    b, p, c, t = (*(balances(BAL[dp], k) for k in range(3)), targets(TGT[dp]))
    for m in ORDER[:19]:
        if m: values.append(dict(dp=int(dp), metric=m, mar26=o(b[m]), prev=o(p[m]), cur=o(c[m]), target=o(t[m])))

code = open(__file__).read()
for name, data in (("offices", offices), ("branches", branches), ("branch_values", values)):
    meta = [dict(label="prep.py", value=code, type="code", lang="python"), dict(label="Input", value=__import__('re').sub(r'^[0-9a-f]{8}-','',sys.argv[1].split('/')[-1]))]
    json.dump(dict(rows=data, meta=meta), open(name + ".json", "w"), allow_nan=False, separators=(",", ":"))
    print(name, len(data))
