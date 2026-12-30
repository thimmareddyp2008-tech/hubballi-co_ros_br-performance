import json
big=[("Business","Total business","#5a3fd6"),("Deposits","Aggregate deposits","#1c62c4"),("Advances","Aggregate advances","#b3286f"),("NPA","NPA","#b5431c")]
small=[("CASA","CASA","#123f63"),("RTD","Retail term deposits","#14504a"),("Retail","Retail credit","#5b2150"),("Agri","Agriculture","#2c4a1c"),("Gold","Gold loans","#5c4210"),("MSME","MSME","#3a2f78"),("Fee income","Fee income","#663018"),("Cash recovery","Cash recovery","#5e1f2f")]
def kv(m,f,extra=''): return f'<span data-draw="kv" data-source="kpi" data-field="{f}" data-where="metric={m}"{extra}>—</span>'
def card(m,l,c,b):
    i=m.lower().replace(' ','-')
    note=' <small>lower is better</small>' if m=="NPA" else ''
    pick = '' if m in("Fee income","Cash recovery") else f' data-pick="{m}"'
    tag='button type="button"' if pick else 'div'
    end='button' if pick else 'div'
    return f'''<{tag} class="hc-card{' hc-big' if b else ''}" id="kpi-{i}" data-embeddable{pick} style="background-color:{c}">
<span class="hc-lab">{l}{note}</span>
<span class="hc-num">{kv(m,"cur")}</span>
<span class="hc-sub">{kv(m,"change")+" since Mar-26" if pick else "Financial year to date"}</span>
<span class="hc-track"><i data-draw="track" data-m="{m}"></i></span>
<span class="hc-sub">{kv(m,"ach")} of Dec-26 target · gap {kv(m,"gap")}</span>
</{end}>'''
cards=''.join(card(*x,1) for x in big)+''.join(card(*x,0) for x in small)
P=[("Business","Total business"),("Deposits","Aggregate deposits"),("Advances","Aggregate advances"),("CASA","CASA"),("CA","Current account"),("SB","Savings bank"),("SB Ind","SB individual"),("SB Inst","SB institutional"),("RTD","Retail term deposits"),("Agri","Agriculture (core)"),("Gold","Gold loans"),("MSME","MSME"),("Retail","Retail credit (core)"),("HL","Housing loan"),("VL","Vehicle loan"),("PL","Personal loan"),("EL","Education loan"),("NPA","NPA")]
opts=''.join(f'<option value="{a}">{b}</option>' for a,b in P)
COLORS={"Bagalkot":"#b3286f","Ballari":"#b5431c","Belagavi":"#1c62c4","Chikodi":"#14695f","Hubballi":"#5a3fd6","Kalaburgi":"#8a5a08","Raichur":"#3d6b1f","Vijayapura":"#9c2f45"}
def esc(x): return x.replace('&','&amp;')
def ro_tab(o):
    i=o.lower()
    c=lambda src,f,fmt,m=None:f'<b data-draw="cell" data-source="{src}" data-field="{f}" data-where="office={o}{"&amp;metric="+m if m else ""}" data-fmt="{fmt}">—</b>'
    k=lambda f,fmt,m:c('ro_detail',f,fmt,m); s=lambda f,fmt:c('ro_story',f,fmt)
    g=lambda part:f'<b data-draw="cell" data-source="ro_growth" data-field="change" data-where="office={o}&amp;part={part}" data-fmt="sgn">—</b>'
    def kc(m,l,col):
        return f'''<button type="button" class="hc-card" id="{i}-kpi-{m.lower()}" data-embeddable data-pick="{m}" style="background-color:{col}"><span class="hc-lab">{l}</span><span class="hc-num">{k("cur","amt",m)}</span><span class="hc-sub">{k("change","arrow",m)} since Mar-26</span><span class="hc-sub">{k("day","num",m)} in the last day</span><span class="hc-track"><i data-draw="rotrack" data-m="{m}"></i></span><span class="hc-sub">{k("ach","pct",m)} of target · rank {k("rank","int",m)} of 8</span></button>'''
    cs=''.join(kc(*x) for x in [("Business","Total business","#5a3fd6"),("Deposits","Deposits","#1c62c4"),("Advances","Advances","#b3286f"),("NPA","NPA","#b5431c"),("CASA","CASA","#123f63"),("RTD","Retail term deposits","#14504a"),("Retail","Retail credit","#5b2150"),("Gold","Gold loans","#5c4210")])
    mn='<span data-draw="mname">—</span>'; bn='<span data-draw="bname">—</span>'
    th=lambda f,t,r=1:f'<th data-field="{f}"{" class=r" if r else ""}>{t}</th>'
    return f'''<section class="hc-sec" id="{i}" data-panel="{i}" data-o="{o}" role="tabpanel" aria-label="{o} RO" hidden>
<div class="hc-hero" id="{i}-summary" style="background-color:{COLORS[o]}"><h2>{o} Regional Office</h2>
<p>{o} holds {k("cur","amt","Business")} of business across {s("branches","int")} branches and units. That is {k("ach","pct","Business")} of its Dec-26 target, rank {k("rank","int","Business")} of the 8 regional offices. Business has moved {k("change","sgn","Business")} since March and {k("yoy","spct","Business")} over 29 December 2025.</p>
<p>Strongest against target: {s("best1","text")} at {s("best1_ach","pct")} and {s("best2","text")} at {s("best2_ach","pct")}. Weakest: {s("worst1","text")} at {s("worst1_ach","pct")} and {s("worst2","text")} at {s("worst2_ach","pct")}.</p></div>
<div class="hc-cards">{cs}</div>
<div class="hc-two">
<section class="hc-panel" id="{i}-story"><h2>What moved the numbers</h2><ul class="hc-story">
<li>Deposits moved {k("change","sgn","Deposits")} since March: CASA {k("change","sgn","CASA")}, retail term deposits {k("change","sgn","RTD")} and other deposits {g("Other deposits")}.</li>
<li>CASA is {s("casa_ratio","pct")} of deposits, against {s("casa_ratio_mar","pct")} in March. {k("below","int","CASA")} of {k("branches","int","CASA")} branches hold less CASA than in March.</li>
<li>SB individual moved {k("change","sgn","SB Ind")} and SB institutional {k("change","sgn","SB Inst")}. The gaps to target are {k("gap","sgn","SB Ind")} and {k("gap","sgn","SB Inst")}.</li>
<li>Advances moved {k("change","sgn","Advances")}: gold loans {k("change","sgn","Gold")}, retail credit {k("change","sgn","Retail")}, MSME {k("change","sgn","MSME")} and agriculture {k("change","sgn","Agri")}.</li>
<li>NPA moved {k("change","sgn","NPA")} to {k("cur","amt","NPA")}. It is {s("npa_ratio","pct")} of advances, against {s("npa_ratio_mar","pct")} in March. Cash recovery is {k("cur","amt","Cash recovery")} against a target of {k("target","amt","Cash recovery")}.</li>
<li>The credit-deposit ratio is {s("cd_ratio","pct")}. Fee income is {k("cur","amt","Fee income")}, {k("ach","pct","Fee income")} of its Dec-26 target.</li>
<li>{k("met","int","Business")} of {k("branches","int","Business")} branches have reached their business target, and {k("met","int","CASA")} have reached their CASA target.</li></ul></section>
<section class="hc-panel" id="{i}-growth" data-embeddable><h2>Where growth since March came from</h2><p class="hc-note">Change since Mar-26 in each part of deposits and advances, ₹ crore.</p><div class="hc-plot" style="min-height:330px" data-draw="growth" data-source="ro_growth"></div></section></div>
<section class="hc-panel" id="{i}-parameters"><h2>Every parameter in detail</h2><p class="hc-note">₹ crore. Needed per day is the shortfall spread over the 2 days from 29 to 31 December. Rank is by target achieved among the 8 offices. Select a row to show it in the charts below.</p><div class="hc-scroll"><table class="wide" data-source="ro_detail" data-row-key="office,metric"><thead><tr>{th("metric","Parameter",0)}{th("mar25","Mar-25")}{th("dec25","29 Dec-25")}{th("mar26","Mar-26")}{th("nov26","30 Nov-26")}{th("cur","29 Dec-26")}{th("day","Last day")}{th("change","Since March")}{th("growth","Growth")}{th("yoy","Over last Dec")}{th("target","Dec-26 target")}{th("gap","Gap")}{th("ach","Achieved")}{th("pace","Needed per day")}{th("rank","Rank")}{th("below","Branches below March")}{th("met","Branches at target")}</tr></thead><tbody data-draw="rotable"></tbody></table></div></section>
<div class="hc-two">
<section class="hc-panel" id="{i}-versus" data-embeddable><h2>Target achieved, {o} against the Circle</h2><p class="hc-note">Bars start at 100% of target. <span class="hc-key"></span>marks the Circle. The scale stops at 70% and 140%.</p><div class="hc-plot" style="min-height:650px" data-draw="versus" data-source="scorecard"></div></section>
<div class="hc-sec" style="align-content:start"><section class="hc-panel" id="{i}-trend" data-embeddable><h2>{mn} over time</h2><p class="hc-note">Follows the Parameter menu. The outlined column is the target.</p><div class="hc-plot" style="min-height:330px" data-draw="rotrend" data-source="ro_detail"></div></section>
<section class="hc-panel" id="{i}-deposits" data-embeddable><h2>Deposit mix</h2><div class="hc-plot" style="min-height:210px" data-draw="romix" data-g="Deposits" data-source="ro_mix"></div></section>
<section class="hc-panel" id="{i}-advances" data-embeddable><h2>Advances mix</h2><div class="hc-plot" style="min-height:210px" data-draw="romix" data-g="Advances" data-source="ro_mix"></div></section></div></div>
<div class="hc-two">
<section class="hc-panel" id="{i}-top" data-embeddable><h2>Strongest 10 branches: {mn}</h2><p class="hc-note">₹ crore against {bn}. Select a branch for its profile.</p><div class="hc-plot" style="min-height:360px" data-draw="romovers" data-side="top" data-source="branch_lines"></div></section>
<section class="hc-panel" id="{i}-bottom" data-embeddable><h2>Weakest 10 branches: {mn}</h2><p class="hc-note">₹ crore against {bn}. Select a branch for its profile.</p><div class="hc-plot" style="min-height:360px" data-draw="romovers" data-side="bottom" data-source="branch_lines"></div></section></div>
<div class="hc-two">
<section class="hc-panel" id="{i}-attention"><h2>Branches needing most attention</h2><p class="hc-note">Ranked by how many of the 18 parameters miss the Dec-26 target.</p><div class="hc-scroll"><table class="sm" data-source="branch_health" data-row-key="dp"><thead><tr>{th("dp","DP code",0)}{th("branch","Branch",0)}{th("missed","Targets missed")}{th("below_march","Below March")}{th("gap","Business gap")}{th("casa","CASA since March")}</tr></thead><tbody data-draw="attention"></tbody></table></div></section>
<section class="hc-panel" id="{i}-groups"><h2>By population group and branch size</h2><p class="hc-note">₹ crore. Each branch is counted once by group and once by size.</p><div class="hc-scroll"><table class="sm" data-source="ro_segments" data-row-key="office,group"><thead><tr>{th("group","Group",0)}{th("branches","Branches")}{th("business","Business")}{th("change","Since March")}{th("ach","Achieved")}{th("met","At target")}{th("casa_change","CASA since March")}{th("npa","NPA")}</tr></thead><tbody data-draw="segments"></tbody></table></div></section></div>
<section class="hc-panel" id="{i}-matrix" data-embeddable><h2>Every branch against every target</h2><p class="hc-note">Percent of Dec-26 target. Teal is at or above target, red is below. Sorted by the chosen parameter, weakest first. Select a cell for the branch profile.</p><div class="hc-scroll hc-tall" style="min-height:400px" data-draw="matrix" data-source="branch_lines"></div></section>
<section class="hc-panel" id="{i}-branch"><h2>Branch profile</h2><p class="hc-note">₹ crore. Opens on the branch furthest below its business target. Type a branch name to choose another.</p><div class="hc-combo hc-pick" data-combo><label for="{i}-pick">Branch</label><input id="{i}-pick" type="text" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="{i}-pick-list" placeholder="Type branch name or DP code" autocomplete="off" spellcheck="false" enterkeyhint="search"><div class="hc-opts" id="{i}-pick-list" role="listbox" aria-label="Branches" data-draw="bopts" data-source="branches" hidden></div></div><div class="hc-scroll"><table data-source="branch_lines" data-row-key="dp,metric"><thead><tr>{th("metric","Parameter",0)}{th("mar26","Mar-26")}{th("prev","28 Dec-26")}{th("cur","29 Dec-26")}{th("day","Last day")}{th("change","Since March")}{th("target","Dec-26 target")}{th("gap","Gap")}{th("ach","Achieved")}</tr></thead><tbody data-draw="profile"></tbody></table></div></section>
</section>'''
tabs='<button type="button" role="tab" data-tab="overview" aria-selected="true">Circle overview</button>'+''.join(f'<button type="button" role="tab" data-tab="{o.lower()}" aria-selected="false" tabindex="-1">{o}</button>' for o in COLORS)
css=open('page.css').read(); js=open('page.js').read()
html=f'''<meta name="dash-one-writer">
<meta name="dash-form" content="dashboard">
<style>{css}</style>
<div class="hc">
<header class="hc-head" id="top"><div class="hc-in">
<h1 id="title">Hubballi Circle performance</h1>
<p class="hc-lede" data-only><b data-draw="scope">—</b> holds <b>{kv("Business","cur")}</b> of business, <b>{kv("Business","ach")}</b> of its Dec-26 target. Of CASA, term deposits and the main loan lines, the weakest against target is <b data-draw="weak" data-source="weakest" data-field="label" data-row="0">—</b>, at <b data-draw="weakv" data-source="weakest" data-field="ach" data-row="0">—</b>.</p>
<p class="hc-asof">Position as on 29 December 2026. Amounts in ₹ crore.</p>
<p class="hc-credit" id="credit">Developed by CBOA Hubballi <span lang="kn">(ಗಂಡು ಮೆಟ್ಟಿದ ನಾಡು)</span></p>
<div class="hc-tabs" role="tablist" aria-label="Circle and regional offices">{tabs}</div>
</div></header>
<div class="hc-filters" id="filters"><div class="hc-in hc-frow">
<label data-only>Regional office<select id="f-office" data-draw="office" data-source="offices"></select></label>
<div class="hc-combo" data-combo data-only><label for="f-branch">Branch</label><input id="f-branch" type="text" role="combobox" aria-expanded="false" aria-autocomplete="list" aria-controls="f-branch-list" placeholder="Type branch name" autocomplete="off" spellcheck="false" enterkeyhint="search"><div class="hc-opts" id="f-branch-list" role="listbox" aria-label="Branches" data-draw="bopts" data-source="branches" hidden></div></div>
<label>Parameter<select id="f-metric">{opts}</select></label>
<label>Compare with<select id="f-basis"><option value="target">Dec-26 target</option><option value="mar26">Mar-26 actual</option><option value="prev">Previous day</option></select></label>
<label data-only>Population group<select id="f-pop"><option value="">All groups</option><option value="R">Rural</option><option value="SU">Semi-urban</option><option value="U">Urban</option></select></label>
<label data-only>Branch category<select id="f-cat"><option value="">All categories</option><option value="ELB">ELB</option><option value="VLB">VLB</option><option value="LB">LB</option><option value="MB">MB</option><option value="SB">SB</option></select></label>
<button type="button" id="f-reset" class="hc-reset">Reset</button>
</div></div>
<main class="hc-in hc-main"><section class="hc-sec" id="overview" data-panel="overview" role="tabpanel" aria-label="Circle overview">
<section class="hc-cards" id="kpis" aria-label="Key figures">{cards}</section>
<section class="hc-call" id="standout" data-embeddable>
<h2>One branch decides whether the Circle is ahead</h2>
<p><b data-draw="so" data-source="standout" data-field="branch" data-row="0">—</b> is <b data-draw="so" data-source="standout" data-field="own" data-row="0">—</b> above its own Dec-26 business target. Set it aside and the rest of the Circle stands at <b data-draw="so" data-source="standout" data-field="rest" data-row="0">—</b> against target. Its deposits outside CASA and retail term deposits stand at <b data-draw="so" data-source="standout" data-field="bulk" data-row="0">—</b>, while its CASA has moved <b data-draw="so" data-source="standout" data-field="casa" data-row="0">—</b> since March.</p>
</section>
<div class="hc-two">
<section class="hc-panel" id="ro-compare" data-embeddable><h2>Regional offices: <span data-draw="mname">—</span> against <span data-draw="bname">—</span></h2><p class="hc-note">Select a bar to open that regional office’s tab.</p><div class="hc-plot" style="min-height:330px" data-draw="robars" data-source="ro_view"></div></section>
<section class="hc-panel" id="over-time" data-embeddable><h2><span data-draw="mname">—</span> over time, <span data-draw="scope">—</span></h2><p class="hc-note">Solid columns are actuals, outlined columns are targets.<span id="branch-hist" hidden> The workbook holds branch balances only from Mar-26.</span></p><div class="hc-plot" style="min-height:330px" data-draw="trend" data-source="trend"></div></section>
</div>
<section class="hc-panel" id="scorecard" data-embeddable><h2>Dec-26 target achieved, every office and parameter</h2><p class="hc-note">Percent of target. Teal is at or above target, red is below. For NPA, above 100% means the balance is inside its limit. Select a cell to drill in.</p><div class="hc-scroll" style="min-height:370px" data-draw="heat" data-source="scorecard"></div></section>
<div class="hc-two">
<section class="hc-panel" id="deposit-mix" data-embeddable><h2>Deposit mix, <span data-draw="scope">—</span></h2><div class="hc-plot" style="min-height:240px" data-draw="mixd" data-g="Deposits" data-source="mix"></div></section>
<section class="hc-panel" id="advance-mix" data-embeddable><h2>Advances mix, <span data-draw="scope">—</span></h2><div class="hc-plot" style="min-height:240px" data-draw="mixd" data-g="Advances" data-source="mix"></div></section>
</div>
<section class="hc-panel" id="negatives" data-embeddable><h2>Branches worse off than in March, by parameter</h2><p class="hc-note">Share of branches in <span data-draw="wide">—</span> whose balance is below Mar-26 (for NPA, above). Population and category filters apply.</p><div class="hc-plot" style="min-height:300px" data-draw="neg" data-source="negatives"></div></section>
<div class="hc-two">
<section class="hc-panel" id="leaders" data-embeddable><h2>Strongest 10 branches: <span data-draw="mname">—</span></h2><p class="hc-note">₹ crore against <span data-draw="bname">—</span>. Select a branch to open it.</p><div class="hc-plot" style="min-height:360px" data-draw="movers" data-side="top" data-source="branch_view"></div></section>
<section class="hc-panel" id="laggards" data-embeddable><h2>Weakest 10 branches: <span data-draw="mname">—</span></h2><p class="hc-note">₹ crore against <span data-draw="bname">—</span>. Select a branch to open it.</p><div class="hc-plot" style="min-height:360px" data-draw="movers" data-side="bottom" data-source="branch_view"></div></section>
</div>
<section class="hc-panel" id="branch-table"><h2>All branches in <span data-draw="wide">—</span>: <span data-draw="mname">—</span></h2>
<div class="hc-tools"><label>Find a branch<input id="f-find" type="search" placeholder="Name or DP code" autocomplete="off"></label><label>Sort by<select id="f-sort"><option value="gap-asc">Gap to target, worst first</option><option value="gap-desc">Gap to target, best first</option><option value="change-asc">Change since Mar-26, worst first</option><option value="change-desc">Change since Mar-26, best first</option><option value="cur-desc">Balance, largest first</option><option value="branch-asc">Branch name</option></select></label><p class="hc-note"><span data-draw="count">—</span> branches shown</p></div>
<div class="hc-scroll hc-tall"><table data-source="branch_view" data-row-key="dp"><thead><tr><th data-field="dp">DP code</th><th data-field="branch">Branch</th><th data-field="ro">Regional office</th><th data-field="cat">Category</th><th data-field="pop">Group</th><th data-field="mar26" class="r">Mar-26</th><th data-field="cur" class="r">29 Dec-26</th><th data-field="change" class="r">Change</th><th data-field="target" class="r">Dec-26 target</th><th data-field="gap" class="r">Gap</th><th data-field="ach" class="r">Achieved</th></tr></thead><tbody data-draw="rows"></tbody></table></div></section>
</section>{"".join(ro_tab(o) for o in COLORS)}
<details class="hc-panel" id="notes"><summary>Definitions and how the figures were put together</summary>
<ul>
<li>Business is aggregate deposits plus aggregate advances. CASA is current plus savings accounts. RTD is retail term deposits. MSME excludes loans against own deposits (VSL).</li>
<li>Gap is the 29 December balance minus the Dec-26 target. For NPA a negative gap is good.</li>
<li>Branches sit under the regional office given in the P-N sheet. Seven units that P-N leaves out are added from the workbook’s own branch sheet: six branches opened this year and the Raichur DBU.</li>
<li>The Circle total also includes the Specialized MCB and the two ARM branches, which report to the Circle Office, so the eight regional offices add up to less than the Circle.</li>
<li>The workbook carries two Circle CASA targets for Dec-26: 18,455 in CO RO Profile and 17,961 in RO-Data. This page uses the first, which agrees with the branch targets.</li>
<li>Needed per day is worked out here over calendar days. The workbook’s regional office strike rates divide by a different number of days, so the two will not match.</li>
<li>The workbook holds two slightly different Mar-26 bases for some regional offices, mainly in NPA: Belagavi’s fall is 22.27 in its RO profile and 14.50 in the variation table. The regional office figures here use the RO profile.</li>
<li>For regional offices, the 29 Dec-25 balance is worked back from the workbook’s growth percentage, and the 30 Nov-26 balance from its variation.</li>
</ul></details>
</main></div>
<script>{js}</script>'''
live=html.replace(f'<style>{css}</style>','<link rel="stylesheet" href="style.css">').replace(f'<script>{js}</script>','<script src="app.js"></script>')
assert css not in live and js not in live
for n,t in (('index',live),('app',js),('style',css)): json.dump({"text":t},open(f'doc_{n}.json','w',encoding='utf-8'),ensure_ascii=False)
open('index_preview.html','w').write(html)
print(len(html))
