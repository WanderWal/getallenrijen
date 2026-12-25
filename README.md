# Getallenrijen

Dutch iPad app: lists of number rows (1–99, 3–10 columns) with explanations, a do-it-yourself puzzle, a calculator and a series solver. Plain HTML/JS, no build step, works offline once opened over https.

- `kern.js` calculations and explanations · `app.js` screens · `gegevens.js` the 1,480 lists · `sw.js` offline copy
- Run locally: `python3 -m http.server 8000`
- After any change: `node tools/controleer.mjs` checks every pair in every list and stamps a new version in `sw.js`; without the stamp iPads keep the old copy.
- `tools/gereedschap.json` holds the turning circles per perfect list and the proven-impossible numbers; found with `tools/een-cirkel.cpp` (exhaustive) and `tools/meer-cirkels.cpp`.
- Rebuild the lists: `node tools/bouw.mjs covers.json pak.txt` (inputs described at the top of `tools/bouw.mjs` and `tools/pakking.cpp`).

"Every pair" lists and their minimums: La Jolla Coverings Repository, Daniel M. Gordon, CC-BY-4.0, https://zenodo.org/records/10779737 (March 2024). "No double pair" lists were searched for this app.
