"""Usage: python3 parse.py KYP.pdf -> kyp.json (needs pdftotext). Prints a check against the sheet's own counts."""
import re,json,subprocess,sys
T=subprocess.run(["pdftotext","-layout",sys.argv[1],"-"],capture_output=True,text=True,check=True).stdout
P="CA,SB,SB IND,SB INST,CASA,RTD,DEP,ADV,BUS,AGRI,GOLD,MSME,RETAIL,HL,VL,OPL,EL,NPA".split(',')
B=[];ro=None;S={}
for l in T.splitlines():
    v=l.split()
    if len(v)>19 and v[0].isdigit():
        vals=[x if x=='ACH' else float(x) for x in v[-18:]]
        if v[0]=='7959': ro=dict(zip(P,vals)); continue
        n=' '.join(v[1:-19]).title()
        for a,b in [('Sbz','SBZ'),('Ii','II'),('Mrmc','MRMC'),('Pda','PDA'),('Msk','MSK'),(' N V ',' NV '),('  ',' '),(' -II','-II'),('(Main)-II','Main-II'),('Kalaburgi','Kalaburagi'),('Eng Col','Engg. College')]: n=n.replace(a,b)
        B.append(dict(dp=int(v[0]),name=n.replace('Kalaburagi ','Klb. '),ex=v[-19],**dict(zip(P,vals))))
    m=re.match(r'\s*(NO OF BRANCHES ACH|TODAYS NO OF BRANCHES NEG|NO OF BRANCHES ABOVE MAR 2026)\s+(.*)',l)
    if m:S[m[1]]=dict(zip(P,map(int,m[2].split())))
print(len(B),ro)
for p in P:
    a=sum(b[p]=='ACH' for b in B);n=sum(b[p]!='ACH' and b[p]<0 for b in B);z=[b['name'] for b in B if b[p]==0]
    s=[S[k][p] for k in S]; print(p,a,n,len(B)-a-n,'sheet',s,'' if [a,n,len(B)-a-n]==s else '<<<',z)
from collections import Counter
print(Counter(b['ex'] for b in B))
json.dump(dict(branches=B,ro=ro,sum=S),open('kyp.json','w'))
