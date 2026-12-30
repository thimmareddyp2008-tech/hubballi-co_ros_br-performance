# hubballi-co_ros_br-performance

Source for the Hubballi Circle performance dashboard: the Circle, its 8 regional offices and their branches.

The workbooks and the figures extracted from them are not in this repository (see `.gitignore`).

| File | What it does |
|---|---|
| `prep.py` | Reads the daily workbook and writes `offices.json`, `branches.json`, `branch_values.json` |
| `chk.py` | Prints the workbook's headings and dates, to confirm the layout has not changed |
| `cmp.py` | Compares `old/` with `new/` data and reconciles branch totals to regional offices |
| `gen.py`, `page.js`, `page.css` | The page. `gen.py` builds the files to publish and `index_preview.html` |
| `doc_*.json` | Dashboard settings and data source descriptions |
| `shim.js` | Local browser test: `node shim.js path/to/d3.min.js` (needs Playwright; writes screenshots to `shots/`) |

## Daily update

1. Copy the current three data files to `old/`, then run `python3 ../prep.py workbook.xlsm` inside `new/`.
2. Run `python3 cmp.py` and check the totals.
3. Copy the `new/` files to the top folder. Change the dates in `gen.py`, `page.js` and `doc_branch_values.json`, and `DAYS_LEFT` in `page.js`.
4. Run `python3 gen.py`, then the browser test.

## Holidays 2027

`holidays-2027/index.html` is a separate, self-contained page: the 2027 holiday dashboard, transcribed from the bank's Kannada wall calendar. To change a holiday, edit the `H` array in its script; an entry ending in `,1` is a bank day on which branches stay open.
