import json
from collections import defaultdict
L=lambda d,n:json.load(open(f'{d}/{n}.json'))['rows']
O,N=L('old','offices'),L('new','offices');k=lambda r:(r['office'],r['metric'])
o={k(r):r for r in O};n={k(r):r for r in N}
print('prev(new) vs cur(old), static fields changed:')
for q in n:
    d=n[q]['prev'],o[q]['cur']
    ch=[(f,o[q][f],n[q][f]) for f in('mar25','mar26','nov26','target','mar27') if o[q][f]!=n[q][f] and abs((o[q][f] or 0)-(n[q][f] or 0))>.02]
    if ch: print(q,ch)
BR={r['dp']:r for r in L('new','branches')};BO={r['dp']:r for r in L('old','branches')}
print('branch list changes',set(BR)^set(BO),[ (d,BO[d],BR[d]) for d in BR if d in BO and BR[d]!=BO[d]][:9])
s=defaultdict(lambda:[0,0,0,0])
for r in L('new','branch_values'):
    for i,f in enumerate(('mar26','prev','cur','target')): s[BR[r['dp']]['ro'],r['metric']][i]+=r[f] or 0
print('branch sums vs RO blocks, diff>1:')
for q in s:
    if q not in n: print('missing',q); continue
    d=[round(s[q][i]-(n[q][f] or 0),2) for i,f in enumerate(('mar26','prev','cur','target'))]
    if any(abs(x)>1 for x in d[1:]): print(q,'mar,prev,cur,tgt',d)
ov={(r['dp'],r['metric']):r for r in L('old','branch_values')}
print('branch mar/target changed',[(q,ov[q][f],r[f]) for r in L('new','branch_values') for q in[(r['dp'],r['metric'])] for f in('mar26','target') if q in ov and abs((ov[q][f] or 0)-(r[f] or 0))>.02][:10])
for m in dict.fromkeys(r['metric'] for r in N):
    r=n['Circle',m];rs=sum(n[q]['cur'] or 0 for q in n if q[1]==m and q[0]!='Circle')
    print(m,'22Dec',r['prev'],'23Dec',r['cur'],'21Dec',o['Circle',m]['cur'],'tgt',r['target'],'ROsum',round(rs,2))
nul=[q for q in n if n[q]['cur'] is None or n[q]['prev'] is None];print('nulls',nul)
big=sorted(((abs(r['cur']-r['prev']),BR[r['dp']]['branch'],r['metric'],r['prev'],r['cur']) for r in L('new','branch_values')),reverse=True)[:8];print(big)
