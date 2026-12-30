const DEF = {office: 'Circle', dp: '', branch: '', metric: 'Business', basis: 'target', pop: '', cat: ''};
const P = () => ({...DEF, ...dash.params()});
const LABEL = {Business: 'Total business', Deposits: 'Deposits', Advances: 'Advances', CASA: 'CASA', CA: 'Current account', SB: 'Savings bank', 'SB Ind': 'SB individual', 'SB Inst': 'SB institutional', RTD: 'Retail term deposits', Agri: 'Agriculture', Gold: 'Gold loans', MSME: 'MSME', Retail: 'Retail credit', HL: 'Housing loan', VL: 'Vehicle loan', PL: 'Personal loan', EL: 'Education loan', NPA: 'NPA'};
const BASIS = {target: 'Dec-26 target', mar26: 'Mar-26', prev: 'the previous day'};
const POP = {R: 'Rural', SU: 'Semi-urban', U: 'Urban'};
const nf = (v, d) => v.toLocaleString('en-IN', {minimumFractionDigits: d, maximumFractionDigits: d});
const dec = (v) => (Math.abs(v) >= 1000 ? 0 : Math.abs(v) >= 100 ? 1 : 2);
const amt = (v) => (v == null ? '—' : (v < 0 ? '−' : '') + nf(Math.abs(v), dec(v)));
const sgn = (v) => (v == null ? '—' : (v < 0 ? '−' : '+') + nf(Math.abs(v), dec(v)));
const pct = (v) => (v == null ? '—' : nf(v, 1) + '%');
const good = (metric, v) => (metric === 'NPA' ? v <= 0 : v >= 0);

// Values worked out from the workbook files
dash.calc('kpi', {title: 'Selected office or branch', description: 'Balance, change since Mar-26 and Dec-26 target position of the office or branch picked in the filters.', inputs: ['offices', 'branch_values'],
  fn: (offices, values) => {
    const p = dash.params(), office = p.office || 'Circle';
    const rows = p.dp ? values.filter((r) => String(r.dp) === String(p.dp)) : offices.filter((r) => r.office === office);
    return rows.map((r) => ({metric: r.metric, cur: r.cur, target: r.target,
      change: r.cur == null || r.mar26 == null || r.metric === 'Fee income' ? null : r.cur - r.mar26,
      gap: r.cur == null || r.target == null ? null : r.cur - r.target,
      ach: !r.target || !r.cur ? null : 100 * (r.metric === 'NPA' ? r.target / r.cur : r.cur / r.target)}));
  }});
dash.calc('weakest', {title: 'Weakest line against target', description: 'Lowest achievement among CASA, retail term deposits, agriculture, gold, MSME and retail credit.', inputs: ['kpi'],
  fn: (kpi) => {
    const names = {CASA: 'CASA', RTD: 'retail term deposits', Agri: 'agriculture', Gold: 'gold loans', MSME: 'MSME', Retail: 'retail credit'};
    return kpi.filter((r) => names[r.metric] && r.ach != null).sort((a, b) => a.ach - b.ach).slice(0, 1).map((r) => ({label: names[r.metric], ach: r.ach}));
  }});
dash.calc('standout', {title: 'Branch furthest above target', description: 'The branch with the largest business surplus over its own target, and the Circle without it.', inputs: ['offices', 'branches', 'branch_values'],
  fn: (offices, branches, values) => {
    const biz = values.filter((r) => r.metric === 'Business').sort((a, b) => (b.cur - b.target) - (a.cur - a.target))[0];
    const circle = offices.find((r) => r.office === 'Circle' && r.metric === 'Business');
    if (!biz || !circle) return [];
    const of = (m) => values.find((r) => r.dp === biz.dp && r.metric === m), casa = of('CASA');
    return [{branch: branches.find((b) => b.dp === biz.dp).branch, own: biz.cur - biz.target, rest: circle.cur - circle.target - (biz.cur - biz.target),
      bulk: of('Deposits').cur - casa.cur - of('RTD').cur, casa: casa.cur - casa.mar26}];
  }});
dash.calc('ro_view', {title: 'Regional offices compared', description: 'The chosen parameter in each regional office against the chosen comparison.', inputs: ['offices'],
  fn: (offices) => {
    const p = dash.params(), metric = p.metric || 'Business', basis = p.basis || 'target';
    return offices.filter((r) => r.metric === metric && r.office !== 'Circle').map((r) => ({office: r.office, cur: r.cur, base: r[basis], diff: r.cur - r[basis], diff_pct: r[basis] ? 100 * (r.cur - r[basis]) / r[basis] : null}));
  }});
dash.calc('trend', {title: 'Parameter over time', description: 'Actuals at each reporting date, then the targets.', inputs: ['offices', 'branch_values'],
  fn: (offices, values) => {
    const p = dash.params(), metric = p.metric || 'Business', office = p.office || 'Circle';
    const r = p.dp ? values.find((x) => String(x.dp) === String(p.dp) && x.metric === metric) : offices.find((x) => x.office === office && x.metric === metric);
    if (!r) return [];
    return [['Mar-25', 'mar25', 'actual'], ['29 Dec-25', 'dec25', 'actual'], ['Mar-26', 'mar26', 'actual'], ['30 Nov-26', 'nov26', 'actual'], ['29 Dec-26', 'cur', 'actual'], ['Dec-26 target', 'target', 'target'], ['Mar-27 target', 'mar27', 'target']]
      .filter((x) => r[x[1]] != null).map((x) => ({point: x[0], kind: x[2], value: r[x[1]]}));
  }});
dash.calc('scorecard', {title: 'Target achievement by office', description: 'Balance as a percent of the Dec-26 target. NPA is target as a percent of balance.', inputs: ['offices'],
  fn: (offices) => offices.filter((r) => !['Fee income', 'Cash recovery'].includes(r.metric)).map((r) => ({office: r.office, metric: r.metric, cur: r.cur, target: r.target, gap: r.cur - r.target, ach: 100 * (r.metric === 'NPA' ? r.target / r.cur : r.cur / r.target)}))});
dash.calc('mix', {title: 'Deposit and advances mix', description: 'Parts of deposits and of advances. The other part is the total less the named ones.', inputs: ['offices', 'branch_values'],
  fn: (offices, values) => {
    const p = dash.params(), office = p.office || 'Circle';
    const rows = p.dp ? values.filter((r) => String(r.dp) === String(p.dp)) : offices.filter((r) => r.office === office);
    const v = Object.fromEntries(rows.map((r) => [r.metric, r.cur || 0]));
    const build = (total, parts, rest) => { const named = parts.reduce((s, x) => s + v[x[0]], 0);
      return [...parts.map((x) => [x[1], v[x[0]]]), [rest, Math.max(0, v[total] - named)]].map((x) => ({group: total, part: x[0], value: x[1], share: v[total] ? 100 * x[1] / v[total] : 0})); };
    return rows.length ? [...build('Deposits', [['CA', 'Current account'], ['SB', 'Savings bank'], ['RTD', 'Retail term deposits']], 'Other deposits'),
      ...build('Advances', [['Agri', 'Agriculture'], ['Gold', 'Gold loans'], ['MSME', 'MSME'], ['Retail', 'Retail credit']], 'Other advances')] : [];
  }});
dash.calc('negatives', {title: 'Branches below March', description: 'Branches whose balance has fallen since Mar-26 (risen, for NPA), and by how much in total.', inputs: ['branches', 'branch_values'],
  fn: (branches, values) => {
    const p = dash.params(), office = p.office || 'Circle';
    const keep = new Set(branches.filter((b) => (office === 'Circle' || b.ro === office) && (!p.pop || b.pop === p.pop) && (!p.cat || b.cat === p.cat)).map((b) => b.dp));
    const out = {};
    for (const r of values) { if (!keep.has(r.dp)) continue;
      const o = out[r.metric] ||= {metric: r.metric, branches: 0, below: 0, amount: 0}, d = r.cur - r.mar26;
      o.branches++; if (r.metric === 'NPA' ? d > 0 : d < 0) { o.below++; o.amount += d; } }
    return Object.values(out).map((o) => ({...o, share: 100 * o.below / o.branches}));
  }});
dash.calc('branch_view', {title: 'Branches, chosen parameter', description: 'Each branch in the chosen office, population group and category.', inputs: ['branches', 'branch_values'],
  fn: (branches, values) => {
    const p = dash.params(), office = p.office || 'Circle', metric = p.metric || 'Business', basis = p.basis || 'target';
    const v = new Map(values.filter((r) => r.metric === metric).map((r) => [r.dp, r]));
    return branches.filter((b) => (office === 'Circle' || b.ro === office) && (!p.pop || b.pop === p.pop) && (!p.cat || b.cat === p.cat)).map((b) => { const r = v.get(b.dp);
      return {dp: b.dp, branch: b.branch, ro: b.ro, cat: b.cat, pop: b.pop, mar26: r.mar26, cur: r.cur, change: r.cur - r.mar26, target: r.target, gap: r.cur - r.target,
        ach: r.target && r.cur ? 100 * (metric === 'NPA' ? r.target / r.cur : r.cur / r.target) : null, diff: r.cur - r[basis]}; });
  }});

// Helpers used inside drawings
const get = (el, id) => { const s = dash.data(id); if (s.status !== 'loading') el.classList.remove('dash-skeleton'); else el.classList.add('dash-skeleton');
  if (s.status === 'ok') return s.data; el.replaceChildren(s.status === 'error' ? 'This part could not load its data.' : '—'); return null; };
const mk = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const tips = (el) => { const tip = mk('div', 'hc-tip'); tip.hidden = true; el.append(tip);
  el.onpointerleave = () => { tip.hidden = true; };
  el.onpointermove = el.onpointerdown = (ev) => { const t = ev.target.closest('[data-tip]'); if (!t) { tip.hidden = true; return; }
    tip.textContent = t.dataset.tip; tip.hidden = false; const b = el.getBoundingClientRect();
    const x = ev.clientX - b.left + el.scrollLeft, y = ev.clientY - b.top;
    tip.style.left = Math.max(0, Math.min(x + 14, el.scrollLeft + el.clientWidth - tip.offsetWidth - 4)) + 'px';
    tip.style.top = (y > tip.offsetHeight + 16 ? y - tip.offsetHeight - 12 : y + 18) + 'px'; }; };
const row0 = (id) => { const s = dash.data(id); return s.status === 'ok' ? s.data[0] : null; };

dash.draw('kv', (el) => { const rows = get(el, 'kpi'); if (!rows) return; const m = el.dataset.where.split('=')[1], f = el.dataset.field, r = rows.find((x) => x.metric === m);
  const v = r ? r[f] : null; el.textContent = f === 'ach' ? pct(v) : f === 'cur' ? (v == null ? '—' : '₹' + amt(v) + ' cr') : (f === 'change' && v != null ? (v < 0 ? '▼ ' : '▲ ') : '') + sgn(v); });
dash.draw('track', (el) => { const s = dash.data('kpi'), r = s.status === 'ok' ? s.data.find((x) => x.metric === el.dataset.m) : null; el.style.width = r && r.ach != null ? Math.min(100, r.ach) + '%' : '0'; });
dash.draw('weak', (el) => { el.textContent = row0('weakest')?.label ?? '—'; });
dash.draw('weakv', (el) => { el.textContent = pct(row0('weakest')?.ach); });
dash.draw('so', (el) => { const r = row0('standout'), f = el.dataset.field; el.textContent = !r ? '—' : f === 'branch' ? r.branch : f === 'own' || f === 'bulk' ? '₹' + amt(r[f]) + ' crore' : (r[f] < 0 ? '−' : '+') + '₹' + nf(Math.abs(r[f]), dec(r[f])) + ' crore'; });
const officeName = (o) => (o === 'Circle' ? 'Hubballi Circle' : o + ' RO');
dash.draw('scope', (el) => { const p = P(), s = dash.data('branches'), b = p.dp && s.status === 'ok' ? s.data.find((x) => String(x.dp) === String(p.dp)) : null; el.textContent = b ? b.branch + ' branch' : officeName(p.office); });
dash.draw('wide', (el) => { el.textContent = officeName(P().office); });
dash.draw('mname', (el) => { el.textContent = LABEL[P().metric]; });
dash.draw('bname', (el) => { el.textContent = BASIS[P().basis]; });

// Dropdowns
const RO = ['Bagalkot', 'Ballari', 'Belagavi', 'Chikodi', 'Hubballi', 'Kalaburgi', 'Raichur', 'Vijayapura'];
dash.draw('office', (sel) => { sel.replaceChildren(new Option('Entire Circle', 'Circle'), ...RO.map((o) => new Option(o + ' RO', o))); sel.value = P().office;
  sel.onchange = () => dash.setParams({office: sel.value, dp: ''}); });
const pickBranch = (dp) => { const s = dash.data('branches'), b = s.status === 'ok' ? s.data.find((x) => String(x.dp) === String(dp)) : null; dash.setParams(b ? {dp: String(dp), office: b.ro} : {dp: ''}); };
const each = (q, fn) => document.querySelectorAll(q).forEach(fn);
for (const [id, name] of [['#f-metric', 'metric'], ['#f-basis', 'basis'], ['#f-pop', 'pop'], ['#f-cat', 'cat']]) each(id, (s) => s.addEventListener('change', () => dash.setParams({[name]: s.value})));
each('#f-reset', (b) => b.addEventListener('click', () => dash.setParams({...DEF})));
each('[data-pick]', (b) => b.addEventListener('click', () => dash.setParams({metric: b.dataset.pick})));
each('#f-find', (i) => i.addEventListener('input', () => dash.draw('rows')));
each('#f-sort', (i) => i.addEventListener('change', () => dash.draw('rows')));
dash.onData(() => { const p = P();
  for (const [id, name] of [['#f-metric', 'metric'], ['#f-basis', 'basis'], ['#f-pop', 'pop'], ['#f-cat', 'cat']]) each(id, (s) => { s.value = p[name]; });
  each('[data-pick]', (b) => b.setAttribute('aria-pressed', String(b.dataset.pick === p.metric)));
  each('#branch-hist', (e) => { e.hidden = !p.dp; }); });

// Diverging bars, shared by the office and branch charts
const bars = (el, items, metric) => { const lo = Math.min(0, d3.min(items, (d) => d.v) ?? 0), hi = Math.max(0, d3.max(items, (d) => d.v) ?? 0), span = hi - lo || 1, zero = -lo / span * 100;
  el.replaceChildren(...items.map((d) => { const b = mk(d.still ? 'div' : 'button', 'hc-bar' + (d.on ? ' on' : '') + (d.still ? ' still' : '')); if (!d.still) b.type = 'button'; b.dataset.tip = d.tip; b.onclick = d.go;
    const n = mk('span', 'n', d.name); if (d.sub) n.append(mk('small', '', d.sub));
    const t = mk('span', 't'), i = mk('i'), u = mk('u'), w = Math.abs(d.v) / span * 100; i.style.cssText = `left:${d.v < 0 ? zero - w : zero}%;width:${w}%;background:${good(metric, d.v) ? '#00a888' : '#e5605c'}`; u.style.left = zero + '%'; t.append(i, u);
    b.append(n, t, mk('span', 'v ' + (good(metric, d.v) ? 'up' : 'dn'), sgn(d.v))); return b; })); };
dash.draw('robars', (el) => { const rows = get(el, 'ro_view'); if (!rows) return; const p = P();
  bars(el, rows.slice().sort((a, b) => (p.metric === 'NPA' ? a.diff - b.diff : b.diff - a.diff)).map((r) => ({name: r.office, v: r.diff, on: r.office === p.office, go: () => { openTab(r.office.toLowerCase(), true); each('#top', (h) => h.scrollIntoView({block: 'start'})); },
    tip: `${r.office} RO\n29 Dec-26: ₹${amt(r.cur)} cr\n${BASIS[p.basis]}: ₹${amt(r.base)} cr\nDifference: ${sgn(r.diff)} cr (${sgn(r.diff_pct)}%)`})), p.metric); tips(el); });
dash.draw('movers', (el) => { const rows = get(el, 'branch_view'); if (!rows) return; const p = P(), up = el.dataset.side === 'top', s = p.metric === 'NPA' ? -1 : 1;
  const list = rows.slice().sort((a, b) => (up ? b.diff - a.diff : a.diff - b.diff) * s).slice(0, 10); if (!list.length) { el.replaceChildren('No branches match these filters.'); return; }
  bars(el, list.map((r) => ({name: r.branch, sub: `${r.ro}, ${r.dp}`, v: r.diff, on: String(r.dp) === String(p.dp), go: () => pickBranch(r.dp),
    tip: `${r.branch} (${r.dp}), ${r.ro}\n29 Dec-26: ₹${amt(r.cur)} cr\nMar-26: ₹${amt(r.mar26)} cr\nDec-26 target: ₹${amt(r.target)} cr`})), p.metric); tips(el); });
dash.draw('trend', (el) => { const rows = get(el, 'trend'); if (rows) columns(el, rows); });
const columns = (el, rows) => { el.replaceChildren(); const W = el.clientWidth, slim = W < 420, foot = slim ? 64 : 48, H = 330, x = d3.scaleBand(rows.map((r) => r.point), [0, W]).paddingInner(0.28).paddingOuter(slim ? 0.25 : 0.05), y = d3.scaleLinear([0, d3.max(rows, (r) => r.value) || 1], [H - foot, 28]);
  const svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', LABEL[P().metric] + ': ' + rows.map((r) => `${r.point} ${amt(r.value)}`).join(', '));
  const g = svg.selectAll('g').data(rows).join('g').attr('data-tip', (r) => `${r.point}\n₹${amt(r.value)} cr`), c = (r) => x(r.point) + x.bandwidth() / 2;
  g.append('rect').attr('x', (r) => x(r.point)).attr('y', 0).attr('width', x.bandwidth()).attr('height', H).style('fill', 'transparent');
  g.append('rect').attr('x', (r) => x(r.point) + 1).attr('width', Math.max(1, x.bandwidth() - 2)).attr('y', (r) => y(Math.max(0, r.value))).attr('height', (r) => Math.max(1, y(0) - y(Math.max(0, r.value)))).attr('rx', 4)
    .style('fill', (r) => (r.kind === 'target' ? '#d28e0522' : r.point === '29 Dec-26' ? '#e24d8b' : '#338ced')).style('stroke', (r) => (r.kind === 'target' ? '#ffc64a' : 'none')).style('stroke-width', 2).style('stroke-dasharray', '5 4');
  g.append('text').attr('x', c).attr('y', (r) => y(Math.max(0, r.value)) - 8).attr('text-anchor', 'middle').text((r) => (r.value >= 10000 && W < 520 ? nf(r.value / 1000, 1) + 'k' : amt(r.value)));
  g.each(function (r) { const w = r.point.split(slim ? /[ -]/ : ' '), t = d3.select(this).append('text').attr('text-anchor', 'middle').attr('y', H - foot + 22); w.forEach((s, i) => t.append('tspan').attr('x', c(r)).attr('dy', i ? 16 : 0).text(slim && s === 'target' ? 'tgt' : s)); });
  tips(el); };
const heatColor = d3.scaleLinear([85, 99.99, 100, 115], ['#bb2f3c', '#5a2f55', '#24525f', '#078069']).clamp(true);
dash.draw('heat', (el) => { const rows = get(el, 'scorecard'); if (!rows) return; const p = P(), ms = Object.keys(LABEL), by = new Map(rows.map((r) => [r.office + '|' + r.metric, r])), g = mk('div', 'hc-heat'); g.style.gridTemplateColumns = `96px repeat(${ms.length},minmax(46px,1fr))`;
  g.append(mk('span', 'o', ''), ...ms.map((m) => mk('span', '', m)));
  for (const o of ['Circle', ...RO]) { g.append(mk('span', 'o', o)); for (const m of ms) { const r = by.get(o + '|' + m), b = mk('button', o === p.office && m === p.metric ? 'on' : '', r ? nf(r.ach, 0) : '—'); b.type = 'button';
    if (r) { b.style.background = heatColor(r.ach); b.dataset.tip = `${o}, ${LABEL[m]}\n${pct(r.ach)} of target\n29 Dec-26: ₹${amt(r.cur)} cr\nTarget: ₹${amt(r.target)} cr\nGap: ${sgn(r.gap)} cr`; b.setAttribute('aria-label', `${o} ${LABEL[m]} ${pct(r.ach)}`); b.onclick = () => dash.setParams({office: o, dp: '', metric: m}); } g.append(b); } }
  el.replaceChildren(g); tips(el); });
const MIXC = ['#338ced', '#e76624', '#00a888', '#d28e05', '#e24d8b'];
dash.draw('mixd', (el) => { const all = get(el, 'mix'); if (all) donut(el, all.filter((r) => r.group === el.dataset.g)); });
const donut = (el, rows) => { const total = d3.sum(rows, (r) => r.value), box = mk('div', 'hc-mix'), pic = mk('div'), ul = mk('ul');
  const tip = (r) => `${r.part}\n₹${amt(r.value)} cr\n${pct(r.share)} of ${r.group.toLowerCase()}`;
  const svg = d3.select(pic).append('svg').attr('viewBox', '0 0 200 200').style('max-width', '220px').attr('role', 'img').attr('aria-label', rows.map((r) => `${r.part} ${pct(r.share)}`).join(', ')), g = svg.append('g').attr('transform', 'translate(100,100)');
  g.selectAll('path').data(d3.pie().sort(null).value((r) => r.value)(rows)).join('path').attr('d', d3.arc().innerRadius(60).outerRadius(96).cornerRadius(3)).style('fill', (d, i) => MIXC[i]).style('stroke', '#1d1940').style('stroke-width', 2).attr('data-tip', (d) => tip(d.data));
  g.append('text').attr('text-anchor', 'middle').attr('y', 2).style('font-size', '21px').style('font-weight', 600).text(amt(total)); g.append('text').attr('text-anchor', 'middle').attr('y', 21).text('₹ crore');
  rows.forEach((r, i) => { const li = mk('li'), k = mk('i'); k.style.background = MIXC[i]; li.dataset.tip = tip(r); li.append(k, mk('span', '', r.part), mk('b', '', amt(r.value)), mk('em', '', pct(r.share))); ul.append(li); });
  box.append(pic, ul); el.replaceChildren(box); tips(el); };
dash.draw('neg', (el) => { const rows = get(el, 'negatives'); if (!rows) return; el.replaceChildren(); if (!rows.length) { el.textContent = 'No branches match these filters.'; return; }
  const W = el.clientWidth, side = W < 700, data = rows.slice().sort((a, b) => b.share - a.share), tip = (r) => `${LABEL[r.metric]}\n${r.below} of ${r.branches} branches (${pct(r.share)})\nCombined movement: ${sgn(r.amount)} cr`;
  const label = LABEL[data[0].metric], fill = (r) => (r.metric === P().metric ? '#ffc64a' : r.share >= 50 ? '#e76624' : '#338ced');
  const H = side ? data.length * 30 + 6 : 300, svg = d3.select(el).append('svg').attr('width', W).attr('height', H).attr('role', 'img').attr('aria-label', 'Highest: ' + label + ', ' + data[0].below + ' branches');
  const g = svg.selectAll('g').data(data).join('g').attr('data-tip', tip).style('cursor', 'pointer').on('click', (e, r) => dash.setParams({metric: r.metric}));
  if (side) { const x = d3.scaleLinear([0, 100], [0, W - 210]); g.attr('transform', (r, i) => `translate(0,${i * 30})`); g.append('rect').attr('width', W).attr('height', 30).style('fill', 'transparent'); g.append('text').attr('y', 19).text((r) => LABEL[r.metric]);
    g.append('rect').attr('x', 138).attr('y', 6).attr('height', 18).attr('rx', 3).attr('width', (r) => Math.max(1, x(r.share))).style('fill', fill); g.append('text').attr('x', (r) => 144 + x(r.share)).attr('y', 19).text((r) => `${r.below}`);
  } else { const x = d3.scaleBand(data.map((r) => r.metric), [0, W]).padding(0.25), y = d3.scaleLinear([0, Math.max(60, data[0].share)], [H - 34, 42]), c = (r) => x(r.metric) + x.bandwidth() / 2;
    g.append('rect').attr('x', (r) => x(r.metric)).attr('width', x.bandwidth()).attr('height', H).style('fill', 'transparent');
    g.append('rect').attr('x', (r) => x(r.metric)).attr('width', x.bandwidth()).attr('y', (r) => y(r.share)).attr('height', (r) => y(0) - y(r.share)).attr('rx', 4).style('fill', fill);
    g.append('text').attr('text-anchor', 'middle').attr('x', c).attr('y', (r) => y(r.share) - 22).style('font-weight', 600).text((r) => r.below); g.append('text').attr('text-anchor', 'middle').attr('x', c).attr('y', (r) => y(r.share) - 6).style('fill', '#bdb7dc').text((r) => nf(r.share, 0) + '%');
    g.append('text').attr('text-anchor', 'middle').attr('x', c).attr('y', H - 12).text((r) => r.metric); }
  tips(el); });
const shown = () => { const s = dash.data('branch_view'); if (s.status !== 'ok') return null; let q = '', o = 'gap-asc'; each('#f-find', (i) => { q = i.value.trim().toLowerCase(); }); each('#f-sort', (i) => { o = i.value; });
  const [k, d] = o.split('-'), flip = P().metric === 'NPA' && (k === 'gap' || k === 'change') ? -1 : 1;
  return s.data.filter((r) => !q || r.branch.toLowerCase().includes(q) || String(r.dp).includes(q)).sort((a, b) => (k === 'branch' ? a.branch.localeCompare(b.branch) : (a[k] - b[k]) * (d === 'asc' ? 1 : -1) * flip)); };
dash.draw('rows', (el) => { const rows = shown(); if (!rows) { el.replaceChildren(); return; } const m = P().metric;
  el.replaceChildren(...rows.map((r) => { const tr = mk('tr'); tr.dataset.key = r.dp; tr.onclick = () => pickBranch(r.dp); const cls = (v) => 'r ' + (good(m, v) ? 'up' : 'dn');
    tr.append(mk('td', '', r.dp), mk('td', '', r.branch), mk('td', '', r.ro), mk('td', '', r.cat ?? ''), mk('td', '', POP[r.pop] ?? ''), mk('td', 'r', amt(r.mar26)), mk('td', 'r', amt(r.cur)), mk('td', cls(r.change), sgn(r.change)), mk('td', 'r', amt(r.target)), mk('td', cls(r.gap), sgn(r.gap)), mk('td', 'r', pct(r.ach))); return tr; }));
  dash.draw('count'); });
dash.draw('count', (el) => { const r = shown(); el.textContent = r ? String(r.length) : '—'; });

// ---------- Regional office tabs ----------
dash.calc('ro_detail', {title: 'Regional office parameters in detail', description: 'Every parameter of every regional office: changes, growth, target position, pace still needed, rank among the eight offices and branch counts.', inputs: ['offices', 'branches', 'branch_values'],
  fn: (offices, branches, values) => {
    const DAYS_LEFT = 2; // 29 to 31 December 2026
    const ro = new Map(branches.map((b) => [b.dp, b.ro])), tally = {};
    for (const v of values) { const t = tally[ro.get(v.dp) + '|' + v.metric] ||= {n: 0, below: 0, met: 0}, npa = v.metric === 'NPA';
      t.n++; if (npa ? v.cur > v.mar26 : v.cur < v.mar26) t.below++; if (npa ? v.cur <= v.target : v.cur >= v.target) t.met++; }
    const sub = (a, b) => (a == null || b == null ? null : a - b), rate = (a, b) => (a == null || !b ? null : 100 * (a - b) / b);
    const rows = offices.filter((r) => r.office !== 'Circle').map((r) => { const npa = r.metric === 'NPA', flow = r.metric === 'Fee income' || r.metric === 'Cash recovery', t = tally[r.office + '|' + r.metric] || {}, gap = sub(r.cur, r.target);
      const short = gap == null ? null : Math.max(0, npa ? gap : -gap);
      return {office: r.office, metric: r.metric, mar25: flow ? null : r.mar25, dec25: r.dec25, mar26: flow ? null : r.mar26, nov26: r.nov26, prev: r.prev, cur: r.cur, day: sub(r.cur, r.prev), change: flow ? null : sub(r.cur, r.mar26), growth: flow ? null : rate(r.cur, r.mar26), yoy: rate(r.cur, r.dec25), target: r.target, gap,
        ach: r.target && r.cur ? 100 * (npa ? r.target / r.cur : r.cur / r.target) : null, pace: short == null ? null : short / DAYS_LEFT, branches: t.n ?? null, below: t.below ?? null, met: t.met ?? null}; });
    for (const r of rows) r.rank = r.ach == null ? null : 1 + rows.filter((x) => x.metric === r.metric && x.ach > r.ach).length;
    return rows;
  }});
dash.calc('ro_story', {title: 'Regional office summary', description: 'Strongest and weakest lines, ratios and branch counts for each regional office.', inputs: ['ro_detail', 'branches'],
  fn: (detail, branches) => {
    const names = {CA: 'current account', 'SB Ind': 'SB individual', 'SB Inst': 'SB institutional', RTD: 'retail term deposits', Agri: 'agriculture', Gold: 'gold loans', MSME: 'MSME', HL: 'housing loans', VL: 'vehicle loans', PL: 'personal loans', EL: 'education loans'};
    return [...new Set(detail.map((r) => r.office))].map((office) => { const g = Object.fromEntries(detail.filter((r) => r.office === office).map((r) => [r.metric, r]));
      const lines = Object.keys(names).map((m) => ({name: names[m], ach: g[m].ach})).sort((a, b) => b.ach - a.ach), last = lines.length - 1;
      const own = branches.filter((b) => b.ro === office);
      return {office, best1: lines[0].name, best1_ach: lines[0].ach, best2: lines[1].name, best2_ach: lines[1].ach, worst1: lines[last].name, worst1_ach: lines[last].ach, worst2: lines[last - 1].name, worst2_ach: lines[last - 1].ach,
        casa_ratio: 100 * g.CASA.cur / g.Deposits.cur, casa_ratio_mar: 100 * g.CASA.mar26 / g.Deposits.mar26, npa_ratio: 100 * g.NPA.cur / g.Advances.cur, npa_ratio_mar: 100 * g.NPA.mar26 / g.Advances.mar26, cd_ratio: 100 * g.Advances.cur / g.Deposits.cur,
        branches: own.length, opened: own.filter((b) => b.opened === 'This FY').length}; });
  }});
dash.calc('ro_growth', {title: 'Where growth since March came from', description: 'Change since Mar-26 in each part of deposits and advances. Other parts are the total less the named ones.', inputs: ['ro_detail'],
  fn: (detail) => [...new Set(detail.map((r) => r.office))].flatMap((office) => { const c = Object.fromEntries(detail.filter((r) => r.office === office).map((r) => [r.metric, r.change]));
    return [['Current account', c.CA], ['Savings bank', c.SB], ['Retail term deposits', c.RTD], ['Other deposits', c.Deposits - c.CASA - c.RTD], ['Agriculture', c.Agri], ['Gold loans', c.Gold], ['MSME', c.MSME], ['Retail credit', c.Retail], ['Other advances', c.Advances - c.Agri - c.Gold - c.MSME - c.Retail]].map((x) => ({office, part: x[0], change: x[1]})); })});
dash.calc('ro_mix', {title: 'Deposit and advances mix by regional office', description: 'Parts of deposits and of advances on 29 December 2026.', inputs: ['offices'],
  fn: (offices) => [...new Set(offices.map((r) => r.office))].filter((o) => o !== 'Circle').flatMap((office) => { const v = Object.fromEntries(offices.filter((r) => r.office === office).map((r) => [r.metric, r.cur]));
    const build = (group, parts, rest) => [...parts, [rest, Math.max(0, v[group] - parts.reduce((s, x) => s + x[1], 0))]].map((x) => ({office, group, part: x[0], value: x[1], share: 100 * x[1] / v[group]}));
    return [...build('Deposits', [['Current account', v.CA], ['Savings bank', v.SB], ['Retail term deposits', v.RTD]], 'Other deposits'), ...build('Advances', [['Agriculture', v.Agri], ['Gold loans', v.Gold], ['MSME', v.MSME], ['Retail credit', v.Retail]], 'Other advances')]; })});
dash.calc('branch_lines', {title: 'Every branch and parameter', description: 'Each branch and parameter with its changes, target gap and achievement.', inputs: ['branches', 'branch_values'],
  fn: (branches, values) => { const by = new Map(branches.map((b) => [b.dp, b])); return values.map((r) => { const b = by.get(r.dp); return {dp: r.dp, branch: b.branch, ro: b.ro, metric: r.metric, mar26: r.mar26, prev: r.prev, cur: r.cur, day: r.cur - r.prev, change: r.cur - r.mar26, target: r.target, gap: r.cur - r.target, ach: r.target && r.cur ? 100 * (r.metric === 'NPA' ? r.target / r.cur : r.cur / r.target) : null}; }); }});
dash.calc('branch_health', {title: 'Branch health', description: 'For each branch, how many of the 18 parameters are worse than in March and how many miss the Dec-26 target.', inputs: ['branches', 'branch_values'],
  fn: (branches, values) => { const t = new Map(branches.map((b) => [b.dp, {dp: b.dp, branch: b.branch, ro: b.ro, below_march: 0, missed: 0, casa: 0, gap: 0}]));
    for (const v of values) { const o = t.get(v.dp), npa = v.metric === 'NPA'; if (npa ? v.cur > v.mar26 : v.cur < v.mar26) o.below_march++; if (npa ? v.cur > v.target : v.cur < v.target) o.missed++; if (v.metric === 'CASA') o.casa = v.cur - v.mar26; if (v.metric === 'Business') o.gap = v.cur - v.target; }
    return [...t.values()]; }});
dash.calc('ro_segments', {title: 'Branch groups by regional office', description: 'Branches grouped by population group and by category.', inputs: ['branches', 'branch_values'],
  fn: (branches, values) => { const by = new Map(branches.map((b) => [b.dp, b])), out = {}, pop = {R: 'Rural', SU: 'Semi-urban', U: 'Urban'}, cat = {ELB: 'Exceptionally large', VLB: 'Very large', LB: 'Large', MB: 'Medium', SB: 'Small'};
    const row = (office, group) => (out[office + '|' + group] ||= {office, group, branches: 0, met: 0, business: 0, target: 0, base: 0, casa_change: 0, npa: 0});
    for (const v of values) { const b = by.get(v.dp); for (const g of [pop[b.pop] || 'Unclassified', b.cat ? cat[b.cat] : null]) { if (!g) continue; const o = row(b.ro, g);
      if (v.metric === 'Business') { o.branches++; o.business += v.cur; o.target += v.target; o.base += v.mar26; if (v.cur >= v.target) o.met++; } if (v.metric === 'CASA') o.casa_change += v.cur - v.mar26; if (v.metric === 'NPA') o.npa += v.cur; } }
    return Object.values(out).map((o) => ({office: o.office, group: o.group, branches: o.branches, met: o.met, business: o.business, change: o.business - o.base, ach: 100 * o.business / o.target, casa_change: o.casa_change, npa: o.npa})); }});

const own = (el) => el.closest('[data-o]')?.dataset.o;
const LONG = {...LABEL, 'Fee income': 'Fee income', 'Cash recovery': 'Cash recovery'};
const FMT = {amt: (v) => (v == null ? '—' : '₹' + amt(v) + ' cr'), sgn: (v) => (v == null ? '—' : (v < 0 ? '−' : '+') + '₹' + amt(Math.abs(v)) + ' cr'), arrow: (v) => (v == null ? '—' : (v < 0 ? '▼ ' : '▲ ') + sgn(v)), num: sgn, pct, spct: (v) => (v == null ? '—' : (v < 0 ? '−' : '+') + nf(Math.abs(v), 1) + '%'), int: (v) => (v == null ? '—' : String(v)), text: (v) => v ?? '—'};
dash.draw('cell', (el) => { const rows = get(el, el.dataset.source); if (!rows) return; const w = [...new URLSearchParams(el.dataset.where)], r = rows.find((x) => w.every(([k, v]) => String(x[k]) === v)); el.textContent = r ? FMT[el.dataset.fmt](r[el.dataset.field]) : '—'; });
dash.draw('rotrack', (el) => { const s = dash.data('ro_detail'), r = s.status === 'ok' ? s.data.find((x) => x.office === own(el) && x.metric === el.dataset.m) : null; el.style.width = r && r.ach != null ? Math.min(100, r.ach) + '%' : '0'; });
dash.draw('rotable', (el) => { const s = dash.data('ro_detail'); if (s.status !== 'ok') { el.replaceChildren(); return; } const key = P().metric;
  el.replaceChildren(...s.data.filter((r) => r.office === own(el)).map((r) => { const tr = mk('tr', r.metric === key ? 'on' : ''); tr.dataset.key = `${r.office},${encodeURIComponent(r.metric)}`; const c = (v) => 'r ' + (v == null ? '' : good(r.metric, v) ? 'up' : 'dn');
    if (LABEL[r.metric]) tr.onclick = () => dash.setParams({metric: r.metric});
    const cells = [['', LONG[r.metric]], ['r', amt(r.mar25)], ['r', amt(r.dec25)], ['r', amt(r.mar26)], ['r', amt(r.nov26)], ['r b', amt(r.cur)], [c(r.day), sgn(r.day)], [c(r.change), sgn(r.change)], [c(r.growth), FMT.spct(r.growth)], [c(r.yoy), FMT.spct(r.yoy)], ['r', amt(r.target)], [c(r.gap), sgn(r.gap)], ['r', pct(r.ach)], ['r', r.pace == null ? '—' : r.pace === 0 ? 'Met' : amt(r.pace)], ['r', r.rank ?? '—'], ['r', r.below ?? '—'], ['r', r.met ?? '—']];
    tr.append(...cells.map(([k, t]) => mk('td', k, String(t)))); return tr; })); });
dash.draw('growth', (el) => { const rows = get(el, 'ro_growth'); if (!rows) return; bars(el, rows.filter((r) => r.office === own(el)).map((r) => ({name: r.part, v: r.change, tip: `${r.part}\n${sgn(r.change)} cr since Mar-26`, still: true})), ''); tips(el); });
dash.draw('versus', (el) => { const rows = get(el, 'scorecard'); if (!rows) return; const o = own(el), p = P(), by = new Map(rows.map((r) => [r.office + '|' + r.metric, r])), lo = 70, hi = 140, at = (v) => (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo) * 100;
  el.replaceChildren(...Object.keys(LABEL).map((m) => { const r = by.get(o + '|' + m), c = by.get('Circle|' + m), b = mk('button', 'hc-bar' + (m === p.metric ? ' on' : '')); b.type = 'button'; b.onclick = () => dash.setParams({metric: m});
    b.dataset.tip = `${LABEL[m]}\n${o}: ${pct(r.ach)}\nCircle: ${pct(c.ach)}\nGap: ${sgn(r.gap)} cr`; const t = mk('span', 't'), i = mk('i'), u = mk('u'), k = mk('s'), a = at(r.ach), z = at(100);
    i.style.cssText = `left:${Math.min(a, z)}%;width:${Math.abs(a - z)}%;background:${r.ach >= 100 ? '#00a888' : '#e5605c'}`; u.style.left = z + '%'; k.style.left = at(c.ach) + '%'; t.append(i, u, k);
    b.append(mk('span', 'n', LABEL[m]), t, mk('span', 'v ' + (r.ach >= 100 ? 'up' : 'dn'), pct(r.ach))); return b; })); tips(el); });
dash.draw('rotrend', (el) => { const rows = get(el, 'ro_detail'); if (!rows) return; const m = P().metric, r = rows.find((x) => x.office === own(el) && x.metric === m); if (!r) return;
  columns(el, [['Mar-25', r.mar25], ['29 Dec-25', r.dec25], ['Mar-26', r.mar26], ['30 Nov-26', r.nov26], ['29 Dec-26', r.cur], ['Dec-26 target', r.target]].filter((x) => x[1] != null).map((x) => ({point: x[0], value: x[1], kind: x[0].endsWith('target') ? 'target' : 'actual'}))); });
dash.draw('romix', (el) => { const rows = get(el, 'ro_mix'); if (rows) donut(el, rows.filter((r) => r.office === own(el) && r.group === el.dataset.g)); });
dash.draw('romovers', (el) => { const rows = get(el, 'branch_lines'); if (!rows) return; const p = P(), f = {target: 'gap', mar26: 'change', prev: 'day'}[p.basis], up = el.dataset.side === 'top', s = p.metric === 'NPA' ? -1 : 1, o = own(el);
  bars(el, rows.filter((r) => r.ro === o && r.metric === p.metric).sort((a, b) => (up ? b[f] - a[f] : a[f] - b[f]) * s).slice(0, 10).map((r) => ({name: r.branch, sub: String(r.dp), v: r[f], go: () => profile(r.dp, o),
    tip: `${r.branch} (${r.dp})\n29 Dec-26: ₹${amt(r.cur)} cr\nMar-26: ₹${amt(r.mar26)} cr\nDec-26 target: ₹${amt(r.target)} cr`})), p.metric); tips(el); });
dash.draw('segments', (el) => { const s = dash.data('ro_segments'); if (s.status !== 'ok') { el.replaceChildren(); return; } const o = own(el), order = ['Rural', 'Semi-urban', 'Urban', 'Unclassified', 'Exceptionally large', 'Very large', 'Large', 'Medium', 'Small'];
  el.replaceChildren(...s.data.filter((r) => r.office === o).sort((a, b) => order.indexOf(a.group) - order.indexOf(b.group)).map((r) => { const tr = mk('tr'); tr.dataset.key = `${r.office},${encodeURIComponent(r.group)}`; const c = (v) => 'r ' + (v >= 0 ? 'up' : 'dn');
    tr.append(mk('td', '', r.group), mk('td', 'r', String(r.branches)), mk('td', 'r', amt(r.business)), mk('td', c(r.change), sgn(r.change)), mk('td', 'r', pct(r.ach)), mk('td', 'r', String(r.met)), mk('td', c(r.casa_change), sgn(r.casa_change)), mk('td', 'r', amt(r.npa))); return tr; })); });
dash.draw('attention', (el) => { const s = dash.data('branch_health'); if (s.status !== 'ok') { el.replaceChildren(); return; } const o = own(el);
  el.replaceChildren(...s.data.filter((r) => r.ro === o).sort((a, b) => b.missed - a.missed || b.below_march - a.below_march || a.gap - b.gap).slice(0, 10).map((r) => { const tr = mk('tr'); tr.dataset.key = r.dp; tr.onclick = () => profile(r.dp, o); const c = (v) => 'r ' + (v >= 0 ? 'up' : 'dn');
    tr.append(mk('td', '', r.dp), mk('td', '', r.branch), mk('td', 'r b', String(r.missed)), mk('td', 'r', String(r.below_march)), mk('td', c(r.gap), sgn(r.gap)), mk('td', c(r.casa), sgn(r.casa))); return tr; })); });
const lines = (o) => { const s = dash.data('branch_lines'); if (s.status !== 'ok') return null; const m = new Map(); for (const r of s.data) if (r.ro === o) { if (!m.has(r.dp)) m.set(r.dp, {dp: r.dp, branch: r.branch, m: {}}); m.get(r.dp).m[r.metric] = r; } return [...m.values()]; };
dash.draw('matrix', (el) => { if (!get(el, 'branch_lines')) return; const key = P().metric, list = lines(own(el)), ms = Object.keys(LABEL), g = mk('div', 'hc-heat hc-mx'); g.style.gridTemplateColumns = `170px repeat(${ms.length},minmax(50px,1fr))`;
  list.sort((a, b) => (a.m[key].ach ?? 1e9) - (b.m[key].ach ?? 1e9)); g.append(mk('span', 'o h', 'Branch'), ...ms.map((m) => mk('span', 'h' + (m === key ? ' k' : ''), m)));
  for (const b of list) { g.append(mk('span', 'o', b.branch)); for (const m of ms) { const r = b.m[m], c = mk('button', '', r.ach == null ? '—' : r.ach > 999 ? '>999' : nf(r.ach, 0)); c.type = 'button'; c.tabIndex = -1; c.style.background = r.ach == null ? '#2b2554' : heatColor(r.ach);
    c.dataset.tip = `${b.branch}, ${LABEL[m]}\n${r.ach == null ? 'No balance or no target' : pct(r.ach) + ' of target'}\n29 Dec-26: ₹${amt(r.cur)} cr\nTarget: ₹${amt(r.target)} cr\nSince Mar-26: ${sgn(r.change)} cr`; c.onclick = () => profile(b.dp, own(el)); g.append(c); } }
  el.replaceChildren(g); tips(el); });
const chosen = (o) => { const list = lines(o); if (!list || !list.length) return null; return list.find((b) => String(b.dp) === String(dash.params().branch ?? '')) || list.sort((a, b) => a.m.Business.gap - b.m.Business.gap)[0]; };
const profile = (dp, o) => { dash.setParams({branch: String(dp)}); each(`#${o.toLowerCase()}-branch`, (e) => e.scrollIntoView({block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'})); };
dash.draw('profile', (el) => { const b = chosen(own(el)); if (!b) { el.replaceChildren(); return; }
  el.replaceChildren(...Object.keys(LABEL).map((m) => { const r = b.m[m], tr = mk('tr'); tr.dataset.key = `${b.dp},${encodeURIComponent(m)}`; const c = (v) => 'r ' + (good(m, v) ? 'up' : 'dn');
    tr.append(mk('td', '', LABEL[m]), mk('td', 'r', amt(r.mar26)), mk('td', 'r', amt(r.prev)), mk('td', 'r b', amt(r.cur)), mk('td', c(r.day), sgn(r.day)), mk('td', c(r.change), sgn(r.change)), mk('td', 'r', amt(r.target)), mk('td', c(r.gap), sgn(r.gap)), mk('td', 'r', pct(r.ach))); return tr; })); });

// Branch search: type a name or DP code, then pick from the list
const comboRO = (box) => own(box) || null;
const comboOf = (el) => el.closest('[data-combo]');
const nameOf = (b) => `${b.branch} (${b.dp})`;
const found = (box) => { const s = dash.data('branches'); if (s.status !== 'ok') return []; const o = comboRO(box), office = o || P().office, q = box.dataset.q || '';
  const hit = s.data.filter((b) => (o ? b.ro === o : q || office === 'Circle' || b.ro === office) && (!q || b.branch.toLowerCase().includes(q) || String(b.dp).startsWith(q)));
  const first = (b) => (b.branch.toLowerCase().startsWith(q) ? 0 : 1);
  return [...(o || q ? [] : [null]), ...hit.sort((a, b) => first(a) - first(b) || a.branch.localeCompare(b.branch))]; };
const choose = (box, b) => { const o = comboRO(box); box.querySelectorAll('input').forEach((i) => i.blur()); shut(box); if (o) dash.setParams({branch: String(b.dp)}); else pickBranch(b ? b.dp : ''); syncCombos(); };
const shut = (box) => { box.dataset.q = ''; box.dataset.at = '0'; box.querySelectorAll('.hc-opts').forEach((l) => { l.hidden = true; }); box.querySelectorAll('input').forEach((i) => { i.setAttribute('aria-expanded', 'false'); i.removeAttribute('aria-activedescendant'); }); };
const show = (box) => { box.querySelectorAll('.hc-opts').forEach((l) => { l.hidden = false; }); box.querySelectorAll('input').forEach((i) => i.setAttribute('aria-expanded', 'true')); dash.draw('bopts'); };
dash.draw('bopts', (el) => { const box = comboOf(el); if (!box || el.hidden) return; const list = found(box), at = Math.min(Number(box.dataset.at || 0), list.length - 1), o = comboRO(box); el.onmousedown = (e) => e.preventDefault();
  if (!list.length) { el.replaceChildren(mk('p', '', o ? `No branch of ${o} RO matches.` : 'No branch matches.')); return; }
  el.replaceChildren(...list.map((b, i) => { const d = mk('div', i === at ? 'on' : '', b ? b.branch : 'All branches'); d.setAttribute('role', 'option'); d.id = `${el.id}-${i}`; d.setAttribute('aria-selected', String(i === at)); d.append(mk('small', '', b ? (o ? String(b.dp) : `${b.ro}, ${b.dp}`) : 'Clear the branch')); d.onclick = () => choose(box, b); return d; }));
  const on = el.children[at]; box.querySelectorAll('input').forEach((i) => i.setAttribute('aria-activedescendant', on.id)); if (on.offsetTop < el.scrollTop) el.scrollTop = on.offsetTop; else if (on.offsetTop + on.offsetHeight > el.scrollTop + el.clientHeight) el.scrollTop = on.offsetTop + on.offsetHeight - el.clientHeight; });
const syncCombos = () => each('[data-combo]', (box) => { if (box.closest('[hidden]')) return; const o = comboRO(box), s = dash.data('branches'), b = o ? chosen(o) : s.status === 'ok' ? s.data.find((x) => String(x.dp) === String(P().dp)) : null;
  box.querySelectorAll('input').forEach((i) => { if (document.activeElement !== i) i.value = b ? nameOf(b) : ''; }); });
each('[data-combo]', (box) => box.querySelectorAll('input').forEach((i) => {
  i.addEventListener('focus', () => { i.select(); box.dataset.q = ''; box.dataset.at = '0'; show(box); });
  i.addEventListener('click', () => show(box));
  i.addEventListener('input', () => { box.dataset.q = i.value.trim().toLowerCase(); box.dataset.at = '0'; box.querySelectorAll('.hc-opts').forEach((l) => { l.scrollTop = 0; }); show(box); });
  i.addEventListener('blur', () => { shut(box); syncCombos(); });
  i.addEventListener('keydown', (e) => { const list = found(box), at = Number(box.dataset.at || 0), step = {ArrowDown: 1, ArrowUp: -1}[e.key];
    if (step) { e.preventDefault(); box.dataset.at = String(Math.max(0, Math.min(list.length - 1, at + step))); show(box); } else if (e.key === 'Enter') { e.preventDefault(); if (list.length) choose(box, list[at]); } else if (e.key === 'Escape') i.blur(); }); }));
dash.onData(syncCombos);

// Tabs: one section each, opened by its button or by the link's #name
const TABS = ['overview', ...RO.map((o) => o.toLowerCase())];
const openTab = (id, link) => { if (!TABS.includes(id)) return; each('[data-tab]', (b) => { const on = b.dataset.tab === id; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; if (on && link) b.scrollIntoView({block: 'nearest', inline: 'nearest'}); });
  each('[data-panel]', (s) => { s.hidden = s.dataset.panel !== id; }); each('[data-only]', (e) => { e.hidden = id !== 'overview'; }); if (link) dash.setLink(id); syncCombos();
  requestAnimationFrame(() => requestAnimationFrame(() => { const late = new Set(); each(`[data-panel="${id}"] [data-draw]`, (e) => { if (!e.childElementCount && ['', '—'].includes(e.textContent)) late.add(e.dataset.draw); }); late.forEach((n) => dash.draw(n)); })); };
each('[data-tab]', (b) => { b.addEventListener('click', () => { openTab(b.dataset.tab, true); each('#top', (h) => h.scrollIntoView({block: 'start'})); });
  b.addEventListener('keydown', (e) => { const d = {ArrowRight: 1, ArrowLeft: -1}[e.key]; if (!d) return; e.preventDefault(); const id = TABS[(TABS.indexOf(b.dataset.tab) + d + TABS.length) % TABS.length]; openTab(id, true); each(`[data-tab="${id}"]`, (x) => x.focus()); }); });
const fromHash = () => { const h = location.hash.slice(1), id = TABS.find((t) => h === t || h.startsWith(t + '-')); if (id) openTab(id, false); };
addEventListener('hashchange', fromHash); fromHash();
let before = null;
addEventListener('beforeprint', () => { if (before) return; each('[data-tab][aria-selected=true]', (b) => { before = b.dataset.tab; }); each('[data-panel],[data-only]', (s) => { s.hidden = false; }); });
addEventListener('afterprint', () => { if (before) openTab(before, false); before = null; });
