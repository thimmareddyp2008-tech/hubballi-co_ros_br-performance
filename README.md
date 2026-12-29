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

## KYP presentation (`kyp_deck/`)

Builds the animated Kalaburgi "Know Your Position" PowerPoint. It needs the KYP PDF, `offices.json` and `branch_values.json` for the same date, plus `pdftotext`, `pptxgenjs`, `lxml`, and `PPTX_SKILL` pointing at the folder that holds `scripts/apply_theme.js`.

1. `python3 parse.py KYP.pdf` writes `kyp.json` and checks it against the sheet's own branch counts.
2. `node build.js` writes `raw.pptx`. It stops if a headline is no longer true for the new figures. Set `DATE` (KYP sheet) and `BAL` (the two balance files) at the top. When they differ, the district and growth slides are dated `BAL`, and the other balances are worked out from the sheet's gaps.
3. `python3 animate.py raw.pptx deck.pptx` adds the ring movement and the entrances. `GLIDE` sets how long the rings take, in milliseconds.

`rings.py` redraws the ring images. `districts.json` holds the Kalaburgi and Bidar map outlines (© OpenStreetMap contributors, ODbL 1.0) and the DP codes of the Bidar branches.
