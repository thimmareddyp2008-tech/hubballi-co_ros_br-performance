// Usage: node build.js  (needs kyp.json, ../offices.json and the ring PNGs) -> raw.pptx, rings.json
// Shapes named "@delay|effect|duration|Name" get that entrance; animate.py reads and strips the prefix.
const fs = require("fs"), path = require("path"), pptxgen = require("pptxgenjs");
const { applyTheme } = require(process.env.PPTX_SKILL + "/scripts/apply_theme.js");
const K = JSON.parse(fs.readFileSync("kyp.json")), OFF = JSON.parse(fs.readFileSync("../offices.json")).rows;
const O = Object.fromEntries(OFF.filter(r => r.office === "Kalaburgi").map(r => [r.metric, r]));
const B = K.branches, RO = K.ro, CNT = K.sum, N = B.length;
const ACH = CNT["NO OF BRANCHES ACH"], NEG = CNT["TODAYS NO OF BRANCHES NEG"], MID = CNT["NO OF BRANCHES ABOVE MAR 2026"];
const f0 = x => Math.round(x).toLocaleString("en-IN"), f2 = x => x.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const cr = l => f2(l / 100), pct = (a, b) => a / b * 100;
// The headlines are written for this day's figures: stop if a new day's data no longer supports one
const claim = (ok, text) => { if (!ok) throw Error("Data no longer supports: " + text); return text; };
const falls = p => B.filter(b => b[p] !== "ACH" && b[p] < 0).map(b => [b.name, -b[p]]).sort((a, b) => b[1] - a[1]);
const gaps = p => B.filter(b => b[p] !== "ACH" && b[p] > 0).map(b => [b.name, b[p]]).sort((a, b) => b[1] - a[1]);
const sum = a => a.reduce((s, x) => s + x[1], 0);

const THEME = { name: "Blue and Yellow Night", headFontFace: "Calibri", bodyFontFace: "Calibri",
  colors: { dk1: "F4F7FF", lt1: "050A1C", dk2: "A9BBDD", lt2: "0E1B3D", accent1: "2B7BFF", accent2: "FFC72E", accent3: "7FB6FF", accent4: "1B3F8F", accent5: "FFE08A", accent6: "3A5C9E", hlink: "7FB6FF", folHlink: "FFE08A" } };
const X = THEME.colors, p = new pptxgen(), C = p.SchemeColor;
const DATE = "28 December 2026", BAL = "27 December 2026";   // DATE: the KYP sheet. BAL: offices.json and branch_values.json
p.layout = "LAYOUT_WIDE"; p.title = `Know Your Position: Kalaburgi Region, ${DATE}`; p.author = "Kalaburgi Regional Office";
p.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const ph = (name, type, x, y, w, h, o) => ({ placeholder: { options: { name, type, x, y, w, h, margin: 0, ...o }, text: "" } });
p.defineSlideMaster({ title: "Cover", background: { color: C.background1 }, objects: [
  ph("title", "title", 0.8, 2.25, 8.2, 1.7, { fontSize: 60, bold: true, color: C.text1, align: "left", valign: "bottom" }),
  ph("body", "body", 0.8, 4.15, 5.9, 1.2, { fontSize: 22, color: C.text2, align: "left", valign: "top" })] });
for (const [title, date] of [["Headline", DATE], ["Dated", BAL]]) p.defineSlideMaster({ title, background: { color: C.background1 },
  objects: [ph("title", "title", 0.6, 0.4, 12.1, 0.95, { fontSize: 34, bold: true, color: C.text1, align: "left", valign: "middle" }),
    { text: { text: `Kalaburgi Region  |  Position as on ${date}`, options: { x: 0.6, y: 7.0, w: 8, h: 0.3, margin: 0, fontSize: 11, color: C.text2 } } }],
  slideNumber: { x: 12.1, y: 7.0, w: 0.6, h: 0.3, margin: 0, fontSize: 11, color: C.text2, align: "right" } });

const an = (t, eff, d, name) => `@${t}|${eff}|${d}|${name}`;
// Ring positions (centre x, y in inches, angle). Each slide opens with the rings where the last one left them and glides them on.
const SIZE = { blue: 7.0, yellow: 4.7, thin: 3.0 };
const POS = [
  { blue: [12.6, 7.4, -40], yellow: [8.6, 8.2, 30], thin: [13.6, 1.0, 0] },      // before slide 1
  { blue: [10.6, 3.4, 20], yellow: [9.0, 5.2, -30], thin: [12.0, 6.3, 60] },
  { blue: [12.2, 1.4, 75], yellow: [10.4, 6.9, -80], thin: [1.0, 6.9, 110] },
  { blue: [13.0, 4.0, 102], yellow: [11.8, 7.6, -105], thin: [2.6, 7.2, 135] },
  { blue: [11.6, 6.6, 130], yellow: [12.6, 2.2, -130], thin: [5.0, 7.0, 160] },
  { blue: [6.7, 6.9, 180], yellow: [12.9, 5.4, -180], thin: [7.2, 1.4, 210] },
  { blue: [2.0, 6.6, 235], yellow: [11.6, 6.8, -230], thin: [12.7, 1.6, 260] },
  { blue: [0.8, 3.2, 290], yellow: [7.6, 7.2, -285], thin: [11.8, 3.4, 310] },
  { blue: [4.4, 1.6, 340], yellow: [2.8, 6.8, -335], thin: [10.4, 6.8, 360] },
  { blue: [9.4, 1.2, 395], yellow: [0.6, 4.0, -390], thin: [6.6, 6.6, 410] },
  { blue: [12.6, 4.4, 450], yellow: [3.4, 1.2, -440], thin: [2.0, 6.8, 460] },
  { blue: [10.0, 7.2, 500], yellow: [8.0, 1.0, -495], thin: [1.0, 2.4, 510] },
  { blue: [5.0, 7.0, 555], yellow: [12.6, 1.6, -550], thin: [12.0, 5.8, 560] },
  { blue: [6.67, 4.1, 620], yellow: [6.67, 4.1, -620], thin: [6.67, 4.1, 620] }];
let idx = 0; const END = process.argv.includes("--end");   // --end draws the rings where they finish, for checking
function slide(master, section, title, notes) {
  const s = p.addSlide({ masterName: master, sectionTitle: section }), from = POS[END ? idx + 1 : idx]; idx++;
  for (const k of ["blue", "yellow", "thin"]) { const d = SIZE[k], [x, y, r] = from[k];
    s.addImage({ path: `ring_${k}.png`, x: x - d / 2, y: y - d / 2, w: d, h: d, rotate: ((r % 360) + 360) % 360, transparency: master === "Cover" ? 0 : 35, objectName: "ring_" + k, altText: "Decorative ring" }); }
  s.addText(title, { placeholder: "title" }); s.addNotes(notes); return s;
}
const text = (s, t, x, y, w, h, o, a) => s.addText(t, { x, y, w, h, margin: 0, isTextBox: true, color: C.text1, fontSize: 16, valign: "top", ...o, objectName: a });
const card = (s, x, y, w, h, a, o = {}) => s.addShape(p.ShapeType.roundRect, { x, y, w, h, rectRadius: 0.14, fill: { color: C.background2, transparency: 10 }, line: { color: C.accent4, width: 1 }, objectName: a, ...o });
const FONT = { catAxisLabelColor: C.text2, valAxisLabelColor: C.text2, catAxisLabelFontSize: 13, valAxisLabelFontSize: 11, dataLabelColor: C.text1, dataLabelFontSize: 13, dataLabelFontBold: true,
  catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt", dataLabelFontFace: "+mn-lt", legendFontFace: "+mn-lt", legendColor: C.text1, legendFontSize: 13 };
const cyl = (s, data, x, y, w, h, a, alt, o = {}) => s.addChart(p.ChartType.bar3d, data, { x, y, w, h, bar3DShape: "cylinder", barDir: "col", barGrouping: "clustered", ...FONT, valGridLine: { color: "1B2B55", size: 0.75 }, catGridLine: { style: "none" }, valAxisHidden: true, valAxisMinVal: 0, valAxisLineShow: false,
  v3DRotX: 12, v3DRotY: 14, v3DRAngAx: true, barGapWidthPct: 55, showValue: true, dataLabelFormatCode: "#,##0", showLegend: false, objectName: a, altText: alt, ...o });
const donut = (s, labels, values, x, y, d, colors, a, alt, hole = 68, o = {}) => s.addChart(p.ChartType.doughnut, [{ name: "Share", labels, values }], { x, y, w: d, h: d, holeSize: hole, chartColors: colors, dataBorder: { pt: 1.5, color: X.lt1 }, showPercent: false, showValue: false, showLabel: false, showLegend: false, layout: { x: 0.03, y: 0.03, w: 0.94, h: 0.94 }, objectName: a, altText: alt, ...o });
const gauge = (s, v, x, y, d, col, t, name) => { const q = Math.min(100, v);
  donut(s, ["Achieved", "Remaining"], [q, 100 - q], x, y, d, [col, C.accent4], an(t, "wheel", 1800, name + " ring"), `${name}: ${v.toFixed(1)}% of target`, 80);
};
const legend = (s, items, x, y, t) => items.forEach(([l, c, w], i) => { const xx = x + items.slice(0, i).reduce((q, z) => q + z[2], 0);
  s.addShape(p.ShapeType.ellipse, { x: xx, y: y + 0.07, w: 0.17, h: 0.17, fill: { color: c }, objectName: an(t, "fade", 800, "Key " + l) }); text(s, l, xx + 0.27, y, w - 0.3, 0.32, { fontSize: 14, color: C.text2, valign: "middle" }, an(t, "fade", 800, "Key text " + l)); });

/* 1 */ { p.addSection({ title: "Region" });
  const s = slide("Cover", "Region", "Know Your Position", `Position as on ${DATE}, three days before the December close. Source: Resources Section KYP sheet, Kalaburgi Regional Office. The district and growth slides use Hubballi Circle dashboard balances of ${BAL}, because the KYP sheet gives no amount for a parameter whose target is achieved.`);
  s.addText(`Kalaburgi Region: where 49 branches stand against the December 2026 target, as on ${DATE}`, { placeholder: "body" });
  s.addImage({ path: "canara_logo.png", x: 0.8, y: 0.5, w: 1.682, h: 1.35, objectName: an(400, "glide", 2200, "Canara Bank logo"), altText: "Canara Bank logo" });
  text(s, "Canara Bank", 2.782, 0.52, 4.2, 0.68, { fontSize: 38, bold: true, valign: "middle" }, an(1000, "glide", 2200, "Bank name"));
  text(s, "Kalaburgi RO", 2.782, 1.17, 4.2, 0.62, { fontSize: 32, bold: true, color: C.accent2, valign: "middle" }, an(1600, "glide", 2200, "Office name")); }

// Balance on the KYP date, worked out from the sheet: target less the gap, or March less the fall. null where the sheet only says ACH.
const now = (m, k) => k === "ACH" ? null : k > 0 ? O[m].target - k : O[m].mar26 + k;

/* 2 */ { const s = slide("Headline", "Region", claim(RO.BUS === "ACH" && RO.CASA > 0, `Business target is met, but CASA is ₹${f0(RO.CASA)} crore short`), `Business and deposits have reached the December target. The sheet gives no amount for an achieved target, so their rings are shown full. Advances are ${f2(RO.ADV)} crore short. CASA is back above its March level but has the largest gap to target.`);
  [["Business", "Business", RO.BUS], ["Deposits", "Deposits", RO.DEP], ["Advances", "Advances", RO.ADV], ["CASA", "CASA", RO.CASA]].forEach(([l, m, k], i) => {
    const x = 0.6 + i * 3.075, t = 300 + i * 450, r = O[m], v = now(m, k), a = v === null ? 100 : Math.floor(pct(v, r.target) * 10) / 10, bad = a < 98;
    card(s, x, 1.65, 2.875, 4.95, an(t, "fade", 1200, l + " card"));
    gauge(s, a, x + 0.24, 1.9, 2.4, bad ? C.accent2 : C.accent1, t + 300, l);
    text(s, v === null ? "ACH" : a.toFixed(1) + "%", x + 0.24, 2.7, 2.4, 0.8, { fontSize: 32, bold: true, align: "center", valign: "middle" }, an(t + 900, "zoom", 900, l + " percent"));
    text(s, l, x + 0.2, 4.45, 2.475, 0.4, { fontSize: 20, bold: true, align: "center" }, an(t + 500, "fade", 1000, l + " label"));
    text(s, v === null ? "Achieved" : "₹" + f0(v) + " cr", x + 0.2, 4.87, 2.475, 0.5, { fontSize: 24, bold: true, align: "center", color: bad ? C.accent2 : C.accent3 }, an(t + 700, "fade", 1000, l + " balance"));
    text(s, v === null ? `December target of\n₹${f0(r.target)} cr reached` : `₹${f2(k)} cr short of target` + (v > r.mar26 ? `,\n₹${f2(v - r.mar26)} cr above March` : ""), x + 0.2, 5.55, 2.475, 0.9, { fontSize: 15, align: "center", color: C.text2 }, an(t + 900, "fade", 1000, l + " status")); }); }

const balNote = s => text(s, `Balances as on ${BAL}`, 0.6, 1.27, 5, 0.3, { fontSize: 14, color: C.accent2 }, "Balance date");

/* Districts */ { const G = JSON.parse(fs.readFileSync("districts.json")), V = JSON.parse(fs.readFileSync("../branch_values.json")).rows, inB = new Set(G.bidar);
  const tot = (bs, m, k) => V.filter(r => r.metric === m && bs.has(r.dp)).reduce((q, r) => q + (r[k] || 0), 0), set = f => new Set(B.filter(f).map(b => b.dp));
  const D = [["Kalaburgi", set(b => !inB.has(b.dp)), C.accent1, C.accent3, C.text1, [76.86, 17.22]], ["Bidar", set(b => inB.has(b.dp)), C.accent2, C.accent2, C.background1, [77.24, 18.0]]];
  const all = D.reduce((q, d) => q + tot(d[1], "Business", "cur"), 0); claim(G.bidar.every(d => B.some(b => b.dp === d)) && Math.abs(all - O.Business.cur) < 0.5, "districts add up to the RO");
  const s = slide("Dated", "Region", "District Wise Business of Kalaburgi RO", `Bidar district (${D[1][1].size} branches): ${B.filter(b => inB.has(b.dp)).map(b => b.name).join(", ")}. Kalaburgi (Gulbarga) district (${D[0][1].size} branches): all the others. The split follows the district column of the Retail Mahotsav campaign dashboard. Branch balances are from the Hubballi Circle dashboard of ${BAL} and add up to the RO total.`); balNote(s);
  // one scale for both districts, so their sizes and positions are true to each other
  const all2 = Object.values(G.outlines).flat(2), lon0 = Math.min(...all2.map(q => q[0])), lat1 = Math.max(...all2.map(q => q[1])), lat0 = Math.min(...all2.map(q => q[1])), k = 4.95 / (lat1 - lat0), kx = k * Math.cos(17.6 * Math.PI / 180);
  const X0 = 0.85, Y0 = 1.65, px = q => X0 + (q[0] - lon0) * kx, py = q => Y0 + (lat1 - q[1]) * k;
  // The cards start once Bidar has crossed their area (1950 ms) and finish with the join (300 + 3000 ms)
  D.forEach(([n, bs, col, num, ink, at], i) => { const on = (ms, e, d, name) => an(Math.round(1950 + ms * 0.587), e, Math.round(d * 0.587), name), join = an(300, i ? "join:5.6,-0.28" : "join:-1.6,0.38", 3000, n), R = G.outlines[n], P = R.flat(), x = Math.min(...P.map(px)), y = Math.min(...P.map(py)), w = Math.max(...P.map(px)) - x, h = Math.max(...P.map(py)) - y;
    const biz = tot(bs, "Business", "cur"), sh = pct(biz, all), tg = pct(biz, tot(bs, "Business", "target"));
    s.addShape("custGeom", { x, y, w, h, points: R.flatMap(q => [...q.slice(0, -1).map((z, j) => ({ x: px(z) - x, y: py(z) - y, ...(j ? {} : { moveTo: true }) })), { close: true }]), fill: { color: col }, line: { color: C.background1, width: 2 }, objectName: join + " district map", altText: `Map shape of ${n} district` });
    text(s, n, px(at) - 1.1, py(at) - 0.5, 2.2, 0.42, { fontSize: 20, bold: true, align: "center", valign: "middle", color: ink }, join + " map name"); text(s, sh.toFixed(1) + "%", px(at) - 1.1, py(at) - 0.1, 2.2, 0.55, { fontSize: 30, bold: true, align: "center", valign: "middle", color: ink }, join + " map share");
    const cy = 1.65 + i * 2.6; card(s, 5.9, cy, 6.8, 2.35, on(0, "fade", 1100, n + " card"));
    text(s, (i ? n : "Kalaburgi (Gulbarga)") + " district", 6.2, cy + 0.22, 4.2, 0.4, { fontSize: 20, bold: true }, on(200, "fade", 900, n + " heading")); text(s, "₹" + f0(biz) + " cr", 6.2, cy + 0.62, 3.9, 0.65, { fontSize: 36, bold: true, color: num }, on(400, "glide", 1400, n + " business"));
    text(s, `Deposits ₹${f0(tot(bs, "Deposits", "cur"))} cr, advances ₹${f0(tot(bs, "Advances", "cur"))} cr`, 6.2, cy + 1.35, 4.2, 0.32, { fontSize: 15 }, on(700, "fade", 1000, n + " split")); text(s, `${bs.size} branches, ${(Math.floor(tg * 10) / 10).toFixed(1)}% of Dec-26 target`, 6.2, cy + 1.7, 4.2, 0.32, { fontSize: 15, color: C.text2 }, on(900, "fade", 1000, n + " target"));
    donut(s, [n, "Rest of RO"], [sh, 100 - sh], 10.5, cy + 0.2, 1.95, [col, C.accent4], on(300, "wheel", 2000, n + " share ring"), `${n} district: ${sh.toFixed(1)}% of RO business`, 80);
    text(s, sh.toFixed(1) + "%", 10.5, cy + 0.75, 1.95, 0.5, { fontSize: 26, bold: true, align: "center", valign: "middle" }, on(1000, "zoom", 900, n + " share")); text(s, "of RO business", 10.5, cy + 1.22, 1.95, 0.3, { fontSize: 12, align: "center", color: C.text2 }, on(1100, "fade", 900, n + " share label")); });
  text(s, "Map: © OpenStreetMap contributors", 9.7, 7.0, 2.3, 0.3, { fontSize: 10, color: C.text2, align: "right" }, "Map credit"); }

/* 3 */ { const d = O.Deposits, a = O.Advances, b = O.Business, up = b.cur - b.mar26;
  const s = slide("Dated", "Region", claim(up > 0, `Business has grown ₹${f0(up)} crore since March`), `Deposits and advances were both higher at each date shown. The last pair of cylinders is ${BAL}, the latest date with full balances.`); balNote(s);
  const L = ["Mar-25", "27 Dec-25", "Mar-26", "27 Dec-26"], k = ["mar25", "dec25", "mar26", "cur"];
  cyl(s, [{ name: "Deposits", labels: L, values: k.map(q => d[q]) }, { name: "Advances", labels: L, values: k.map(q => a[q]) }], 0.5, 1.9, 8.4, 4.9, an(500, "chartcat", 1300, "Business growth chart"), "Cylinder chart of deposits and advances, March 2025 to 27 December 2026, in crore", { chartColors: [C.accent1, C.accent2] });
  legend(s, [["Deposits, ₹ crore", C.accent1, 2.1], ["Advances, ₹ crore", C.accent2, 2.1]], 0.7, 1.65, 300);
  [["Deposits since March", d, C.accent3], ["Advances since March", a, C.accent2]].forEach(([l, r, c], i) => { const y = 1.65 + i * 2.55, t = 2600 + i * 700;
    card(s, 9.2, y, 3.5, 2.25, an(t, "fade", 1100, l + " card")); text(s, "+₹" + f0(r.cur - r.mar26) + " cr", 9.45, y + 0.3, 3, 0.75, { fontSize: 36, bold: true, color: c }, an(t + 200, "zoom", 1000, l + " value"));
    text(s, l, 9.45, y + 1.1, 3, 0.35, { fontSize: 16, bold: true }, an(t + 300, "fade", 900, l)); text(s, `${pct(r.cur - r.mar26, r.mar26).toFixed(1)}% growth in nine months`, 9.45, y + 1.5, 3, 0.35, { fontSize: 14, color: C.text2 }, an(t + 400, "fade", 900, l + " growth")); }); }

/* 4 */ { const M = { Ind: O["SB Ind"].mar26, Inst: O["SB Inst"].mar26, CA: O.CA.mar26 }, sb = now("SB", RO.SB), ca = now("CASA", RO.CASA), ind = now("SB Ind", RO["SB IND"]), Q = { Ind: ind, Inst: sb - ind, CA: ca - sb };
  claim(RO["SB INST"] === "ACH" && Q.Inst >= O["SB Inst"].target && RO.CA === "ACH" && Q.CA >= O.CA.target, "worked-out balances agree with the ACH marks");
  const up = ca - O.CASA.mar26, s = slide("Headline", "Region", claim(up > 0 && ind < M.Ind, "CASA is back above March, but SB individual is not"), `CASA is ${f2(up)} crore above March, after being ${f2(O.CASA.mar26 - O.CASA.cur)} crore below it on ${BAL}. Current accounts and institutional savings have reached their targets. SB individual is ${f2(M.Ind - ind)} crore below March. Balances are worked out from the KYP sheet's gaps, the December targets and the March balances.`);
  [["March 2026", M, O.CASA.mar26, 0.8], [DATE, Q, ca, 5.0]].forEach(([l, q, v, x], i) => { const t = 400 + i * 1500;
    donut(s, ["SB individual", "SB institutional", "Current accounts"], [q.Ind, q.Inst, q.CA], x, 2.2, 3.7, [C.accent2, C.accent1, C.accent3], an(t, "wheel", 2200, l + " mix"), `CASA mix, ${l}: SB individual ${f0(q.Ind)}, SB institutional ${f0(q.Inst)}, current accounts ${f0(q.CA)} crore`, 66);
    text(s, "₹" + f0(v) + " cr", x + 0.7, 3.45, 2.3, 0.75, { fontSize: 30, bold: true, align: "center", valign: "middle", color: C.accent2 }, an(t + 900, "zoom", 1000, l + " CASA")); text(s, "CASA", x + 0.8, 4.2, 2.1, 0.35, { fontSize: 15, align: "center", color: C.text2 }, an(t + 1000, "fade", 900, l + " CASA label"));
    text(s, l, x, 6.05, 3.7, 0.4, { fontSize: 18, bold: true, align: "center" }, an(t, "fade", 1000, l)); });
  legend(s, [["SB individual", C.accent2, 1.8], ["SB institutional", C.accent1, 2.0], ["Current accounts", C.accent3, 2]], 0.8, 1.6, 300);
  card(s, 9.2, 1.65, 3.5, 4.95, an(3000, "fade", 1100, "Change card")); text(s, "Change since March", 9.45, 1.9, 3, 0.4, { fontSize: 18, bold: true }, an(3200, "fade", 900, "Change heading"));
  [["Current accounts", Q.CA - M.CA, C.accent3], ["SB institutional", Q.Inst - M.Inst, C.accent3], ["SB individual", Q.Ind - M.Ind, C.accent2]].forEach(([l, v, c], i) => { const y = 2.6 + i * 1.3;
    text(s, (v < 0 ? "−" : "+") + "₹" + f2(Math.abs(v)) + " cr", 9.45, y, 3, 0.55, { fontSize: 28, bold: true, color: c }, an(3400 + i * 400, "fade", 1000, l + " change")); text(s, l, 9.45, y + 0.55, 3, 0.35, { fontSize: 15, color: C.text2 }, an(3500 + i * 400, "fade", 1000, l + " change label")); }); }

/* 5 */ { p.addSection({ title: "Branches" });
  const P = [["Gold", "GOLD"], ["RTD", "RTD"], ["Advances", "ADV"], ["Business", "BUS"], ["Deposits", "DEP"], ["Retail", "RETAIL"], ["Agri", "AGRI"], ["MSME", "MSME"], ["NPA", "NPA"], ["CASA", "CASA"], ["SB Inst", "SB INST"], ["SB Ind", "SB IND"]], L = P.map(q => q[0]);
  const s = slide("Headline", "Branches", claim(NEG["SB IND"] > N / 2 && NEG.CASA > N / 2, `Most branches are below March in savings and CASA`), "Each cylinder is all 49 branches. Yellow is below the March 2026 level. For NPA, yellow means NPA has risen above March. RTD and gold loans are the strongest parameters.");
  legend(s, [["Target achieved", C.accent1, 2], ["Above March, short of target", C.accent3, 3], ["Worse than March", C.accent2, 2]], 0.7, 1.5, 300);
  cyl(s, [["Target achieved", ACH], ["Above March, short of target", MID], ["Worse than March", NEG]].map(([n, q]) => ({ name: n, labels: L, values: P.map(z => q[z[1]]) })), 0.5, 1.9, 12.3, 4.55, an(500, "chartcat", 700, "Branch status chart"), "Stacked cylinders: number of branches by status for 12 parameters", { barGrouping: "stacked", chartColors: [C.accent1, C.accent3, C.accent2], dataLabelColor: X.lt1, dataLabelFormatCode: "0", barGapWidthPct: 45, valAxisMaxVal: 49 });
  text(s, `Number of branches out of ${N}. Only ${ACH["SB IND"]} branches have achieved the SB individual target.`, 0.7, 6.45, 12, 0.35, { fontSize: 15, color: C.text2 }, an(6000, "fade", 1200, "Reading note")); }

/* 6 */ { const F = falls("CASA"), T = F.slice(0, 8), top3 = pct(sum(F.slice(0, 3)), sum(F));
  const s = slide("Headline", "Branches", claim(top3 > 40, `Three branches account for ${Math.round(top3)}% of the CASA lost since March`), `Bars show how far each branch is below its March 2026 CASA. The share is of the total fall across the ${F.length} branches that are below March, before the gains elsewhere.`);
  cyl(s, [{ name: "CASA below March, ₹ lakh", labels: T.map(q => q[0]), values: T.map(q => q[1]) }], 0.5, 1.9, 8.5, 4.9, an(500, "chartcat", 900, "CASA fall chart"), "Cylinders: eight branches with the largest CASA fall since March, in lakh", { chartColors: T.map((_, i) => i < 3 ? X.accent2 : X.accent1), catAxisLabelFontSize: 12 });
  text(s, "CASA below March 2026, ₹ lakh", 0.7, 1.5, 6, 0.35, { fontSize: 14, color: C.text2 }, an(300, "fade", 800, "Unit"));
  card(s, 9.2, 1.65, 3.5, 4.95, an(3600, "fade", 1100, "Summary card"));
  text(s, "₹" + cr(sum(F.slice(0, 3))) + " cr", 9.45, 1.95, 3, 0.7, { fontSize: 36, bold: true, color: C.accent2 }, an(3800, "zoom", 1000, "Top three total")); text(s, `fall at ${F.slice(0, 3).map(q => q[0]).join(", ").replace(/, ([^,]*)$/, " and $1")}`, 9.45, 2.7, 3, 1.0, { fontSize: 16 }, an(4000, "fade", 1000, "Top three names"));
  text(s, "₹" + cr(sum(F)) + " cr", 9.45, 4.1, 3, 0.7, { fontSize: 36, bold: true, color: C.accent3 }, an(4300, "zoom", 1000, "All falls total")); text(s, `total fall across all ${F.length} branches that are below March`, 9.45, 4.85, 3, 0.8, { fontSize: 16 }, an(4500, "fade", 1000, "All falls label")); }

/* 7 */ { const I = falls("SB INST"), D = falls("SB IND"), q = F => pct(sum(F.slice(0, 4)), sum(F));
  const s = slide("Headline", "Branches", claim(q(I) > 80 && q(D) < 50, `Four branches hold ${Math.round(q(I))}% of the institutional savings lost`), `The region has reached its institutional savings target, but ${I.length} branches are still below March and four of them hold most of that fall. The fall in individual savings is spread across ${D.length} branches, so it needs effort everywhere.`);
  [["SB institutional", I, 0.6, C.accent2], ["SB individual", D, 6.8, C.accent1]].forEach(([l, F, x, c], i) => { const t = 400 + i * 1300;
    card(s, x, 1.65, 5.9, 4.95, an(t, "fade", 1100, l + " card"));
    donut(s, [...F.slice(0, 4).map(z => z[0]), "Other branches"], [...F.slice(0, 4).map(z => z[1]), sum(F.slice(4))], x + 0.25, 2.45, 2.75, i ? [C.accent1, C.accent3, C.accent1, C.accent3, C.accent4] : [C.accent2, C.accent5, C.accent2, C.accent5, C.accent4], an(t + 300, "wheel", 2200, l + " concentration"), `${l}: four branches are ${q(F).toFixed(0)}% of the fall since March`, 66);
    text(s, Math.round(q(F)) + "%", x + 0.75, 3.35, 1.75, 0.65, { fontSize: 34, bold: true, align: "center", valign: "middle", color: i ? C.accent3 : c }, an(t + 1100, "zoom", 900, l + " share")); text(s, "in 4 branches", x + 0.75, 3.98, 1.75, 0.35, { fontSize: 13, align: "center", color: C.text2 }, an(t + 1200, "fade", 900, l + " share label"));
    text(s, l, x + 0.3, 1.85, 5.3, 0.45, { fontSize: 20, bold: true }, an(t + 200, "fade", 900, l));
    text(s, "Largest falls, ₹ lakh", x + 3.2, 2.45, 2.5, 0.3, { fontSize: 13, color: C.text2 }, an(t + 900, "fade", 900, l + " list heading"));
    F.slice(0, 4).forEach((z, j) => { const y = 2.85 + j * 0.62; text(s, z[0], x + 3.2, y, 1.55, 0.4, { fontSize: 15, valign: "middle" }, an(t + 1100 + j * 250, "fade", 900, l + " " + z[0])); text(s, f0(z[1]), x + 4.7, y, 0.95, 0.4, { fontSize: 17, bold: true, align: "right", valign: "middle" }, an(t + 1100 + j * 250, "fade", 900, l + " value " + z[0])); });
    text(s, `₹${cr(sum(F))} cr fall across ${F.length} branches`, x + 0.3, 5.75, 5.3, 0.45, { fontSize: 18, bold: true, color: i ? C.accent3 : c }, an(t + 2200, "fade", 1000, l + " total")); }); }

/* 8 */ { const G = gaps("BUS"), T = G.slice(0, 8), R = falls("BUS");
  const s = slide("Headline", "Branches", claim(G[0][1] > 2 * G[1][1] && R.length === 2, `${G[0][0].replace("Klb.", "Kalaburgi")} has the widest gap to its business target`), "These branches are above March but short of the December target. Two branches are below March: Kalaburgi SBZ and Malkhed. The sheet shows their fall since March, not their gap to target, so they are listed separately.");
  text(s, "Business still needed to reach the Dec-26 target, ₹ lakh", 0.7, 1.5, 7, 0.35, { fontSize: 14, color: C.text2 }, an(300, "fade", 800, "Unit"));
  cyl(s, [{ name: "Gap to target, ₹ lakh", labels: T.map(q => q[0]), values: T.map(q => q[1]) }], 0.5, 1.9, 8.5, 4.9, an(500, "chartcat", 900, "Business gap chart"), "Cylinders: eight largest gaps to the December business target, in lakh", { chartColors: T.map((_, i) => i < 1 ? X.accent2 : X.accent1), catAxisLabelFontSize: 12 });
  card(s, 9.2, 1.65, 3.5, 2.35, an(3500, "fade", 1100, "Status card")); text(s, `${ACH.BUS} of ${N}`, 9.45, 1.9, 3, 0.75, { fontSize: 38, bold: true, color: C.accent3 }, an(3700, "zoom", 1000, "Achieved count")); text(s, "branches have achieved the business target", 9.45, 2.75, 3, 0.8, { fontSize: 16 }, an(3800, "fade", 900, "Achieved label"));
  card(s, 9.2, 4.25, 3.5, 2.35, an(4200, "fade", 1100, "Below March card")); text(s, "Below March, ₹ lakh", 9.45, 4.5, 3, 0.4, { fontSize: 16, bold: true, color: C.accent2 }, an(4400, "fade", 900, "Below March heading"));
  R.forEach((z, j) => { text(s, z[0], 9.45, 5.1 + j * 0.6, 1.6, 0.4, { fontSize: 16, valign: "middle" }, an(4500 + j * 250, "fade", 900, z[0])); text(s, "−" + f0(z[1]), 11.0, 5.1 + j * 0.6, 1.45, 0.4, { fontSize: 20, bold: true, align: "right", valign: "middle" }, an(4500 + j * 250, "fade", 900, "Fall " + z[0])); }); }

/* 9 */ { p.addSection({ title: "Loans and recovery" });
  const V = [["Personal loans", RO.OPL, C.accent2], ["Housing loans", RO.HL, C.accent1], ["Education loans", RO.EL, C.accent3], ["Vehicle loans", RO.VL, C.accent6]], tot = RO.RETAIL, sh = pct(RO.OPL, tot);
  const s = slide("Headline", "Loans and recovery", claim(sh > 45 && sh < 50, `Personal loans are nearly half of the ₹${f0(tot)} crore retail gap`), `Retail is the largest lending gap. Agriculture needs ${f2(RO.AGRI)} crore more. Gold and MSME have reached their targets for the region.`);
  donut(s, V.map(q => q[0]), V.map(q => q[1]), 0.7, 1.75, 4.7, V.map(q => q[2]), an(400, "wheel", 2600, "Retail gap split"), `Retail gap to target: personal ${f2(RO.OPL)}, housing ${f2(RO.HL)}, education ${f2(RO.EL)}, vehicle ${f2(RO.VL)} crore`, 64);
  text(s, "₹" + f2(tot) + " cr", 1.85, 3.55, 2.4, 0.65, { fontSize: 30, bold: true, align: "center", valign: "middle" }, an(1300, "zoom", 1000, "Retail gap")); text(s, "short of target", 1.85, 4.2, 2.4, 0.35, { fontSize: 15, align: "center", color: C.text2 }, an(1500, "fade", 900, "Retail gap label"));
  V.forEach(([l, v, c], i) => { const y = 1.95 + i * 1.13, t = 1400 + i * 350; s.addShape(p.ShapeType.ellipse, { x: 5.8, y: y + 0.14, w: 0.26, h: 0.26, fill: { color: c }, objectName: an(t, "zoom", 700, l + " key") });
    text(s, "₹" + f2(v) + " cr", 6.25, y - 0.05, 2.6, 0.5, { fontSize: 26, bold: true }, an(t, "fade", 900, l + " gap")); text(s, l, 6.25, y + 0.45, 2.6, 0.35, { fontSize: 15, color: C.text2 }, an(t + 100, "fade", 900, l)); });
  claim(RO.GOLD === "ACH" && RO.MSME === "ACH" && RO.AGRI > 0, "Gold and MSME achieved, agriculture short");
  card(s, 9.2, 1.65, 3.5, 4.95, an(2800, "fade", 1100, "Other loans card")); text(s, "Other loan lines", 9.45, 1.9, 3, 0.4, { fontSize: 18, bold: true }, an(3000, "fade", 900, "Other loans heading"));
  [["Achieved", "Gold loans", C.accent3], ["Achieved", "MSME", C.accent3], ["₹" + f2(RO.AGRI) + " cr", "Agriculture, still needed", C.accent2]].forEach(([v, l, c], i) => { const y = 2.6 + i * 1.3; text(s, v, 9.45, y, 3, 0.55, { fontSize: 28, bold: true, color: c }, an(3200 + i * 350, "fade", 1000, l + " status")); text(s, l, 9.45, y + 0.55, 3, 0.35, { fontSize: 15, color: C.text2 }, an(3300 + i * 350, "fade", 1000, l)); }); }

/* 10 */ { const F = falls("NPA"), T = F.slice(0, 8), sh = pct(F[0][1], sum(F));
  const s = slide("Headline", "Loans and recovery", claim(F[0][0] === "Afzalpur" && sh > 25 && F[0][1] > 3 * F[1][1], `Afzalpur alone holds ${Math.round(sh)}% of the rise in NPA`), `Cylinders show how far NPA has risen above March 2026. The share is of the total rise across the ${F.length} branches where NPA is up, before reductions elsewhere.`);
  text(s, "NPA above March 2026, ₹ lakh", 0.7, 1.5, 7, 0.35, { fontSize: 14, color: C.text2 }, an(300, "fade", 800, "Unit"));
  cyl(s, [{ name: "NPA above March, ₹ lakh", labels: T.map(q => q[0]), values: T.map(q => q[1]) }], 0.5, 1.9, 8.5, 4.9, an(500, "chartcat", 900, "NPA rise chart"), "Cylinders: eight branches with the largest NPA rise since March, in lakh", { chartColors: T.map((_, i) => i < 1 ? X.accent2 : X.accent1), catAxisLabelFontSize: 12 });
  card(s, 9.2, 1.65, 3.5, 4.95, an(3500, "fade", 1100, "NPA card"));
  gauge(s, pct(NEG.NPA, N), 9.85, 1.9, 2.2, C.accent2, 3800, "Branches with higher NPA");
  text(s, `${NEG.NPA}`, 9.85, 2.55, 2.2, 0.6, { fontSize: 36, bold: true, align: "center", valign: "middle" }, an(4300, "zoom", 900, "NPA branch count")); text(s, `of ${N}`, 9.85, 3.1, 2.2, 0.35, { fontSize: 15, align: "center", color: C.text2 }, an(4400, "fade", 900, "NPA of total"));
  text(s, "branches have more NPA than in March", 9.45, 4.25, 3, 0.65, { fontSize: 16, align: "center" }, an(4500, "fade", 900, "NPA branch label"));
  text(s, `Region: ₹${f2(-RO.NPA)} cr above March`, 9.45, 5.3, 3, 0.7, { fontSize: 18, bold: true, align: "center", color: C.accent2 }, an(4900, "fade", 1000, "Region NPA")); }

/* 11 */ { const E = ["AGM", "PK", "MM", "RB"], n = e => B.filter(b => b.ex === e).length, share = (e, q) => pct(B.filter(b => b.ex === e && (b[q] === "ACH" || b[q] >= 0)).length, n(e));
  const s = slide("Headline", "Loans and recovery", "Executive Wise Branches Performance", "Branches are grouped by the executive named on the KYP sheet. Taller is better: each cylinder is the share of the group's branches that have held or improved on their March 2026 level. Shares are used because the groups are of different sizes. For NPA, the share is branches where NPA has not risen above March.");
  cyl(s, [["SB individual", "SB IND"], ["CASA", "CASA"], ["NPA", "NPA"]].map(([l, q]) => ({ name: l, labels: E.map(e => `${e} (${n(e)} branches)`), values: E.map(e => share(e, q) / 100) })), 0.5, 1.95, 12.3, 4.5, an(500, "chartcat", 1300, "Executive group chart"), "Cylinders: share of branches at or better than March by executive group for SB individual, CASA and NPA", { chartColors: [C.accent2, C.accent1, C.accent3], dataLabelFormatCode: "0%", valAxisMinVal: 0, valAxisMaxVal: 1 });
  legend(s, [["SB individual", C.accent2, 1.7], ["CASA", C.accent1, 1.1], ["NPA", C.accent3, 1]], 0.7, 1.5, 300);
  text(s, "Taller is better: share of each executive’s branches at or above March 2026 level (for NPA, at or below March)", 0.7, 6.5, 12, 0.35, { fontSize: 15, color: C.text2 }, an(4500, "fade", 1200, "Reading note")); }

/* 12 */ { const c = falls("CASA"), i = falls("SB INST"), r = falls("NPA"), g = gaps("BUS"); p.addSection({ title: "Next steps" });
  const s = slide("Headline", "Next steps", "Four moves for the last three days of December", "Suggested priorities drawn from the figures on the earlier slides. Three days remain after 28 December.");
  [["Win back large SB accounts", "₹" + cr(sum(i.slice(0, 4))) + " cr", `Fall since March at ${i.slice(0, 4).map(z => z[0]).join(", ").replace(/, ([^,]*)$/, " and $1")}. Meet these depositors`, C.accent2],
   ["Run an SB individual drive", NEG["SB IND"] + " branches", `Ask every branch below March for daily SB balances. The region is ₹${f2(-RO["SB IND"])} cr below March`, C.accent3],
   ["Push personal and housing loans", "₹" + f2(RO.OPL + RO.HL) + " cr", "Disburse sanctioned cases first. These two products are three quarters of the retail gap", C.accent3],
   ["Recover at Afzalpur first", "₹" + cr(r[0][1]) + " cr", `NPA rise since March. Then ${r.slice(1, 4).map(z => z[0]).join(", ").replace(/, ([^,]*)$/, " and $1")}`, C.accent2]].forEach(([h, v, b, col], j) => { const x = 0.6 + (j % 2) * 6.2, y = 1.65 + (j >> 1) * 2.6, t = 500 + j * 700;
    card(s, x, y, 5.9, 2.35, an(t, "fade", 1200, h + " card")); text(s, h, x + 0.3, y + 0.22, 5.3, 0.4, { fontSize: 20, bold: true }, an(t + 200, "fade", 1000, h)); text(s, v, x + 0.3, y + 0.65, 5.3, 0.65, { fontSize: 34, bold: true, color: col }, an(t + 350, "zoom", 1000, h + " figure")); text(s, b, x + 0.3, y + 1.38, 5.3, 0.75, { fontSize: 16, color: C.text2 }, an(t + 500, "fade", 1000, h + " detail")); });
  claim(Math.abs((RO.OPL + RO.HL) / RO.RETAIL - .75) < .01, "personal and housing are three quarters of the retail gap"); }

fs.writeFileSync("rings.json", JSON.stringify(POS));
p.writeFile({ fileName: "raw.pptx" }).then(() => applyTheme("raw.pptx", THEME)).then(() => console.log("slides", idx));
