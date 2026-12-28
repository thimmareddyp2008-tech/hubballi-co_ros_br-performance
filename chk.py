import openpyxl,sys,warnings
warnings.filterwarnings('ignore')
wb=openpyxl.load_workbook(sys.argv[1],data_only=True,read_only=True)
def g(s,rows,cols):
    for i,r in enumerate(wb[s].iter_rows(min_row=1,max_row=max(rows),max_col=cols,values_only=True),1):
        if i in rows: print(s,i,[(j,str(c).replace('\n',' ')[:24]) for j,c in enumerate(r) if c is not None])
g('CO RO Profile',{2,6,7,10,25,26,27,199,200,201,202,220,222,242,243,244,285,287,328,330,371,373,414,416,457,459,500,502,503},22)
g('Neg Branches All',{1,2},88);g('Dec 26 Tgt',{2},25);g('P-N',{1,2},48);g('Sheet2',{2},24);g('RO',{1,2,14},21)
g('RO-Data',{12},31)
